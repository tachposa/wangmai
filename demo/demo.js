// A pretend group chat around the real app, real rules and real bot replies, all in the browser.
import { mount } from '../public/app.js';
import { createApi } from '../src/api.js';
import { memStore } from '../src/store-mem.js';
import { replyTo } from '../src/bot.js';
import { today as day, addDays } from '../src/time.js';
import { drawFlex } from './flex.js';

const $ = (id) => document.getElementById(id);
const LIFF = 'https://liff.line.me/preview', ORIGIN = 'https://preview.invalid';
const P = [['you', 'You', '#FFE7A6'], ['mint', 'Mint', '#CFEBDD'], ['beam', 'Beam', '#D5DDFB'], ['ploy', 'Ploy', '#F9D0DE']].map(([id, name, c]) => ({ id, name, c, picture: null }));
const BOT = { id: 'bot', name: 'Wangmai', c: '#FFC72C' };
const TIPS = { en: ['plan', 'events'], th: ['นัด', 'ดูนัด'] };
let lang = 'en', me = P[0], log = [], store, api, open = null;

const today = day();
const nextDow = (n, week = 0) => { let d = addDays(today, 2); while (new Date(d + 'T00:00Z').getUTCDay() !== n) d = addDays(d, 1); return addDays(d, week * 7); };

async function seed() {
  store = memStore();
  api = createApi({ store, liffUrl: LIFF, origin: ORIGIN });
  for (const p of P) await store.saveUser({ id: p.id, name: p.name, picture: null });
  await store.upsertGroup({ token: 'crew', lineId: 'Ccrew', name: 'crew' });
  const th = lang === 'th', [you, mint, beam, ploy] = P;
  const old = await createApi({ store, liffUrl: LIFF, origin: ORIGIN, now: () => Date.now() - 20 * 864e5 })('POST', '/events', { title: th ? 'คาราโอเกะ' : 'Karaoke', cover: 'karaoke', dates: [addDays(today, -9)], time: '20:00', place: 'Ekkamai', g: 'crew', lang }, you);
  for (const p of [mint, beam]) await store.setRsvp(old.event.id, p.id, 'going', '');
  const bad = await api('POST', '/events', { title: th ? 'ตีแบด' : 'Badminton', cover: 'sport', dates: [nextDow(3)], time: '19:30', place: 'Ari', g: 'crew', lang }, beam);
  await api('PUT', `/events/${bad.event.id}/rsvp`, { status: 'going', note: th ? 'มีลูกแบดแล้ว' : 'I have shuttles' }, ploy);
  const dates = [nextDow(5), nextDow(6), nextDow(0), nextDow(6, 1)];
  const hot = await api('POST', '/events', { title: th ? 'กินชาบูกัน' : 'Hotpot night', cover: 'hotpot', dates, time: '18:30', note: th ? 'ใครกินเผ็ดไม่ได้บอกด้วยนะ' : 'Tell me if you can\'t do spicy', g: 'crew', lang }, mint);
  const v = (u, l) => api('PUT', `/events/${hot.event.id}/votes`, { votes: Object.fromEntries(dates.map((d, i) => [d, l[i]])) }, u);
  await v(mint, ['yes', 'yes', 'maybe', 'yes']);
  await v(beam, ['no', 'yes', 'yes', 'maybe']);
  await v(ploy, ['maybe', 'yes', 'no', 'no']);
  const spot = (u, name) => api('PUT', `/events/${hot.event.id}/place`, { name, on: true }, u);
  await spot(mint, th ? 'สยาม' : 'Siam'); await spot(beam, th ? 'อารีย์' : 'Ari');
  const r = await spot(ploy, th ? 'สยาม' : 'Siam');
  log = [
    { who: ploy, text: th ? 'อยากกินชาบูอะ' : 'craving hotpot' }, { who: beam, text: th ? 'ไปดิ วันไหนดี' : 'yes please. when?' },
    { who: mint, flex: r.card }, { who: mint, text: th ? 'บอกวันว่างกันหน่อย' : 'tap when you\'re free' },
  ];
}

const av = (p) => { const a = document.createElement('span'); a.className = 'av'; a.style.background = p.c; a.textContent = p.name[0]; return a; };
function draw() {
  $('people').innerHTML = P.map((p) => `<button data-p="${p.id}" aria-pressed="${p === me}">${p.name}</button>`).join('');
  document.querySelectorAll('[data-l]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === lang));
  $('gname').textContent = lang === 'th' ? 'แก๊งวันศุกร์' : 'Friday crew';
  $('gsub').textContent = lang === 'th' ? `กำลังดูในมุมของ ${me === P[0] ? 'คุณ' : me.name}` : `Seen by ${me === P[0] ? 'you' : me.name}`;
  $('msg').placeholder = lang === 'th' ? 'พิมพ์ข้อความ' : 'Type a message';
  $('tips').innerHTML = TIPS[lang].map((x) => `<button>${x}</button>`).join('');
  $('log').replaceChildren(...log.map((m) => {
    const d = document.createElement('div'), col = document.createElement('div'), w = document.createElement('div');
    d.className = `m${m.who === me ? ' me' : ''}`;
    col.className = 'col'; w.className = 'who'; w.textContent = m.who.name;
    let b;
    if (m.flex) b = drawFlex(m.flex); else { b = document.createElement('div'); b.className = 'bub'; b.textContent = m.text; }
    col.append(w, b);
    d.append(...(m.who === me ? [] : [av(m.who)]), col);
    return d;
  }));
  $('log').scrollTop = $('log').scrollHeight;
}
const add = (who, m) => { log.push(m.type === 'flex' ? { who, flex: m } : { who, text: m.text }); draw(); };

async function say(text) {
  add(me, { text });
  const out = await replyTo({ type: 'message', source: { groupId: 'Ccrew', userId: me.id }, message: { type: 'text', text } }, { store, liffUrl: LIFF });
  for (const m of out ?? []) setTimeout(() => add(BOT, m), 450);
}
function shut() { open?.destroy(); open = null; $('veil').hidden = true; }
function openApp(uri) {
  shut();
  const who = me;
  $('veil').hidden = false;
  open = mount($('app'), {
    api: async (m, p, b) => { try { return structuredClone(await api(m, p, b && structuredClone({ ...b }), who)); } catch (e) { e.code = e.message; throw e; } },
    chat: { post: async (card) => { add(who, card); return 'sent'; }, close: shut },
    params: new URLSearchParams(uri.split('?')[1]), lang, today, origin: ORIGIN,
  });
}
const uriOf = (e) => e.target.closest('[data-uri]')?.dataset.uri;
$('log').onclick = (e) => { const u = uriOf(e); if (u) openApp(u); };
$('log').onkeydown = (e) => { const u = uriOf(e); if (u && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openApp(u); } };
$('veil').onclick = (e) => { if (e.target === $('veil')) shut(); };
// The preview has no server, so there is no calendar file to open here.
$('app').addEventListener('click', (e) => { const a = e.target.closest('a[href*="/calendar/"][href^="https://preview"]'); if (a) { e.preventDefault(); a.textContent = lang === 'th' ? 'ใช้ได้ในแอปจริง' : 'Works in the live app'; } }, true);
$('compose').onsubmit = (e) => { e.preventDefault(); const v = $('msg').value.trim(); if (v) { $('msg').value = ''; say(v); } };
$('tips').onclick = (e) => { if (e.target.tagName === 'BUTTON') say(e.target.textContent); };
$('people').onclick = (e) => { const p = P.find((x) => x.id === e.target.dataset.p); if (p) { me = p; shut(); draw(); } };
const restart = async () => { shut(); await seed(); draw(); };
$('langs').onclick = (e) => { if (e.target.dataset.l) { lang = e.target.dataset.l; restart(); } };
$('reset').onclick = restart;
restart();
