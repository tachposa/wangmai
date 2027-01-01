import { createApi, ApiError, buildView, toIcs } from './api.js';
import { d1Store } from './store-d1.js';
import { replyTo } from './bot.js';
import { reminderMessages } from './cards.js';
import { today, addDays } from './time.js';

const enc = new TextEncoder();
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const url64 = (s) => s.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const key = (secret) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const sign = async (secret, data) => b64(await crypto.subtle.sign('HMAC', await key(secret), enc.encode(data)));
async function matches(secret, data, signature) {
  let sig;
  try { sig = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)); } catch { return false; }
  return crypto.subtle.verify('HMAC', await key(secret), sig, enc.encode(data));
}
const liffUrl = (env) => `https://liff.line.me/${env.LIFF_ID}`;

async function line(env, path, body) {
  const res = await fetch(`https://api.line.me/v2/bot/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) console.error('LINE', path.split('/')[0], res.status, await res.text());
  return res.ok ? res.json() : null;
}

// ---- Sessions: the app proves who the person is with their LINE access token, once a week.
const sessionKey = (env) => `session:${env.LINE_CHANNEL_SECRET}`;
export async function makeSession(env, user, now = Date.now()) {
  const data = url64(b64(enc.encode(JSON.stringify({ ...user, exp: now + 7 * 864e5 }))));
  return `${data}.${url64(await sign(sessionKey(env), data))}`;
}
export async function readSession(env, token, now = Date.now()) {
  const [data, sig] = (token ?? '').split('.');
  if (!data || !sig) return null;
  const std = (s) => s.replaceAll('-', '+').replaceAll('_', '/');
  if (!(await matches(sessionKey(env), data, std(sig)))) return null;
  const u = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(std(data)), (c) => c.charCodeAt(0))));
  return u.exp > now ? { id: u.id, name: u.name, picture: u.picture } : null;
}
async function login(env, accessToken) {
  if (typeof accessToken !== 'string' || !accessToken) throw new ApiError(401, 'login');
  const check = await fetch(`https://api.line.me/oauth2/v2.1/verify?access_token=${encodeURIComponent(accessToken)}`);
  const info = check.ok ? await check.json() : null;
  // The token must belong to our own channel, or another app's token could be replayed here.
  if (!info || info.client_id !== env.LIFF_ID.split('-')[0] || info.expires_in <= 0) throw new ApiError(401, 'login');
  const res = await fetch('https://api.line.me/v2/profile', { headers: { authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new ApiError(401, 'login');
  const p = await res.json();
  return { id: p.userId, name: String(p.displayName).slice(0, 40), picture: p.pictureUrl ?? null };
}

async function api(request, env, url, store) {
  const path = url.pathname.slice(4) + url.search;
  if (path === '/config') return json({ liffId: env.LIFF_ID });
  const body = ['GET', 'HEAD'].includes(request.method) ? null : await request.json().catch(() => null);
  if (path === '/session' && request.method === 'POST') {
    const user = await login(env, body?.accessToken);
    await store.saveUser(user);
    return json({ token: await makeSession(env, user), user });
  }
  const user = await readSession(env, request.headers.get('authorization')?.replace(/^Bearer /, ''));
  if (!user) throw new ApiError(401, 'login');
  return json(await createApi({ store, liffUrl: liffUrl(env), origin: url.origin })(request.method, path, body, user));
}

async function webhook(request, env, ctx, store) {
  const raw = await request.text();
  if (!(await matches(env.LINE_CHANNEL_SECRET, raw, request.headers.get('x-line-signature') ?? ''))) return json({ error: 'signature' }, 401);
  // The name is only nice to have, so a failed lookup must not stop the reply.
  const groupName = async (id) => (id.startsWith('C') ? (await line(env, `group/${id}/summary`).catch(() => null))?.groupName ?? null : null);
  const isMember = async (id, user) => !!(await line(env, `${id.startsWith('C') ? 'group' : 'room'}/${id}/member/${user}`).catch(() => null));
  ctx.waitUntil(Promise.all((JSON.parse(raw).events ?? []).map(async (ev) => {
    if (ev.mode === 'standby') return;
    try {
      const messages = await replyTo(ev, { store, liffUrl: liffUrl(env), groupName, isMember });
      if (messages && ev.replyToken) await line(env, 'message/reply', { replyToken: ev.replyToken, messages });
    } catch (err) { console.error('webhook', ev.type, err); }
  })));
  return json({});
}

export async function sendReminders(env, store, now = Date.now(), push = (to, messages) => line(env, 'message/push', { to, messages })) {
  for (const { id, line_id: to } of await store.dueReminders(addDays(today(now), 1))) {
    const view = buildView(await store.loadEvent(id));
    if (await push(to, reminderMessages(view, liffUrl(env)))) await store.updateEvent(id, { reminded: 1 });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const store = d1Store(env.DB);
    try {
      // Without the channel secret, sessions and webhook calls could be forged, so refuse them.
      const guarded = url.pathname === '/webhook' || (url.pathname.startsWith('/api/') && url.pathname !== '/api/config');
      if (guarded && !env.LINE_CHANNEL_SECRET) return json({ error: 'not_configured' }, 503);
      if (url.pathname === '/webhook' && request.method === 'POST') return await webhook(request, env, ctx, store);
      if (url.pathname.startsWith('/api/')) return await api(request, env, url, store);
      const ics = url.pathname.match(/^\/calendar\/([a-z0-9]{16})\.ics$/);
      if (ics) {
        const row = await store.loadEvent(ics[1]);
        if (row?.event.status !== 'set') return new Response('Not found', { status: 404 });
        return new Response(toIcs(row, liffUrl(env)), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="event.ics"' } });
      }
      return await env.ASSETS.fetch(request);
    } catch (err) {
      if (err instanceof ApiError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'server' }, 500);
    }
  },
  async scheduled(event, env) { await sendReminders(env, d1Store(env.DB), event.scheduledTime); },
};
