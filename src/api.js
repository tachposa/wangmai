// All planning rules live here. No Cloudflare or LINE calls, so the preview runs the same code.
import { today, addDays, isDate, isTime, calRange } from './time.js';
import { nudgeCard, groupCard, pollCard, inviteCard, cancelledMessage } from './cards.js';
import { COVERS } from '../public/covers.js';

export class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
const fail = (status, code) => { throw new ApiError(status, code); };
export const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join('');

const MAX_DATES = 14, MAX_PLACES = 8;
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const cleanTime = (t) => (!t ? '' : isTime(t) ? t : fail(400, 'bad_time'));

/** Turns stored rows into what the app and the cards show. */
export function buildView({ event: e, dates, votes, rsvps, places: placeVotes }, meId) {
  const person = ({ id, name, picture }) => ({ id, name, picture: picture || null });
  const options = dates.map((date) => {
    const by = (v) => votes.filter((x) => x.date === date && x.value === v).map(person);
    return { date, yes: by('yes'), maybe: by('maybe'), no: by('no') };
  });
  // Best day: most people free, then most maybes. Ties share it. None until a second person answers, or if every day ties.
  const score = (o) => o.yes.length * 1000 + o.maybe.length;
  const top = Math.max(0, ...options.map(score));
  const telling = new Set(votes.map((v) => v.id)).size > 1 && options.some((o) => score(o) < top);
  for (const o of options) o.best = telling && o.yes.length > 0 && score(o) === top;
  // A suggested place exists for as long as someone votes for it.
  const places = [...Map.groupBy(placeVotes, (p) => p.place)].map(([name, by]) => ({ name, by: by.map(person), mine: by.some((p) => p.id === meId) }));
  const most = Math.max(0, ...places.map((p) => p.by.length));
  for (const p of places) p.best = p.by.length === most && places.some((o) => o.by.length < most);
  const answered = new Set(rsvps.map((r) => r.id));
  const waiting = [...new Map(votes.filter((v) => !answered.has(v.id)).map((v) => [v.id, person(v)])).values()];
  // Everyone who is in, besides the host: going or maybe, or free or maybe on the chosen day and yet to answer.
  const crew = e.status !== 'set' ? [] : [...new Map([
    ...rsvps.filter((r) => r.status !== 'no'),
    ...votes.filter((v) => v.date === e.date && v.value !== 'no' && !answered.has(v.id)),
  ].filter((p) => p.id !== e.host_id).map((p) => [p.id, person(p)])).values()];
  return {
    id: e.id, title: e.title, cover: e.cover, place: e.place, note: e.note, time: e.time, lang: e.lang,
    status: e.status, date: e.date, origin: e.origin,
    host: { id: e.host_id, name: e.host_name ?? '', picture: e.host_picture || null },
    isHost: e.host_id === meId,
    options,
    voters: new Set(votes.map((v) => v.id)).size,
    myVotes: Object.fromEntries(votes.filter((v) => v.id === meId).map((v) => [v.date, v.value])),
    guests: rsvps.map((r) => ({ ...person(r), status: r.status, note: r.note })),
    waiting: e.status === 'set' ? waiting : [],
    places, crew,
  };
}

export const cardFor = (view, liffUrl) =>
  view.status === 'cancelled' ? cancelledMessage(view) : view.status === 'set' ? inviteCard(view, liffUrl) : pollCard(view, liffUrl);

export function createApi({ store, liffUrl, origin, now = Date.now }) {
  const load = async (id) => (await store.loadEvent(id)) ?? fail(404, 'not_found');
  const result = async (id, user) => {
    const view = buildView(await load(id), user.id);
    // Anyone holding a group's link can join it, so only the host and people who are in get to see it.
    const inside = view.status === 'set' && (view.isHost || view.crew.some((p) => p.id === user.id));
    const chat = inside ? await store.chatLink(id) : '';
    return { event: { ...view, chat }, card: cardFor(view, liffUrl), me: user.id, ...(view.isHost && chat ? { group: groupCard(view, liffUrl) } : {}), ...(view.isHost && view.status !== 'cancelled' ? { nudge: nudgeCard(view, liffUrl) } : {}) };
  };
  const asHost = async (id, user) => {
    const r = await load(id);
    if (r.event.host_id !== user.id) fail(403, 'host_only');
    if (r.event.status === 'cancelled') fail(409, 'cancelled');
    return r;
  };

  return async function handle(method, path, body, user) {
    const [route, query = ''] = path.split('?');
    const [, , id, action] = route.split('/'); // "/events/:id/:action"
    body = body && typeof body === 'object' ? body : {};
    const t0 = today(now());

    if (method === 'GET' && route === '/events') {
      const groupToken = new URLSearchParams(query).get('g') ?? '';
      const list = async (range) => Promise.all((await store.listIds({ userId: user.id, groupToken, ...range })).map(async (i) => buildView(await load(i), user.id)));
      const [events, past] = await Promise.all([list({ from: t0 }), list({ from: addDays(t0, -180), before: t0 })]);
      return { events, past };
    }

    if (method === 'POST' && route === '/events') {
      const title = text(body.title, 60) || fail(400, 'need_title');
      const dates = [...new Set(Array.isArray(body.dates) ? body.dates : [])].sort();
      if (!dates.length || dates.length > MAX_DATES) fail(400, 'need_dates');
      if (!dates.every((d) => isDate(d) && d >= t0 && d <= addDays(t0, 400))) fail(400, 'bad_date');
      // A plan made again belongs to the same group as the first one.
      const token = body.g || (body.from && (await store.loadEvent(String(body.from)))?.event.group_token);
      const group = token ? await store.group(String(token)) : null;
      const set = dates.length === 1;
      const e = {
        id: newId(), group_token: group?.token ?? null, host_id: user.id, title,
        cover: COVERS.includes(body.cover) ? body.cover : COVERS[0],
        place: text(body.place, 120), note: text(body.note, 400), time: cleanTime(body.time),
        lang: body.lang === 'th' ? 'th' : 'en', status: set ? 'set' : 'polling',
        date: set ? dates[0] : null, last_date: dates.at(-1), origin, created_at: now(),
      };
      await store.createEvent(e, dates);
      // The host offered these days, so count them as free (they can change it).
      if (set) await store.setRsvp(e.id, user.id, 'going', '');
      else await store.setVotes(e.id, user.id, Object.fromEntries(dates.map((d) => [d, 'yes'])));
      return result(e.id, user);
    }

    if (route.startsWith('/events/') && id) {
      if (method === 'GET' && !action) return result(id, user);

      if (method === 'PUT' && action === 'votes') {
        const r = await load(id);
        if (r.event.status !== 'polling') fail(409, 'poll_closed');
        const votes = Object.entries(body.votes ?? {});
        if (!votes.every(([d, v]) => r.dates.includes(d) && ['yes', 'maybe', 'no', null].includes(v))) fail(400, 'bad_vote');
        await store.setVotes(id, user.id, Object.fromEntries(votes));
        return result(id, user);
      }

      if (method === 'PUT' && action === 'rsvp') {
        const r = await load(id);
        if (r.event.status !== 'set') fail(409, r.event.status === 'cancelled' ? 'cancelled' : 'not_set');
        if (!['going', 'maybe', 'no'].includes(body.status)) fail(400, 'bad_rsvp');
        const old = r.rsvps.find((x) => x.id === user.id)?.note ?? '';
        await store.setRsvp(id, user.id, body.status, body.note === undefined ? old : text(body.note, 80));
        return result(id, user);
      }

      if (method === 'PUT' && action === 'place') {
        const r = await load(id);
        if (r.event.status === 'cancelled') fail(409, 'cancelled');
        const typed = text(body.name, 120).replace(/\s+/g, ' ') || fail(400, 'need_place');
        if (typed.toLowerCase() === r.event.place.toLowerCase()) return result(id, user); // already the place
        const names = [...new Set(r.places.map((p) => p.place))];
        const name = names.find((n) => n.toLowerCase() === typed.toLowerCase());
        if (!name && body.on && names.length >= MAX_PLACES) fail(400, 'many_places');
        await store.votePlace(id, user.id, name ?? typed, !!body.on);
        return result(id, user);
      }

      if (method === 'POST' && action === 'dates') {
        const r = await asHost(id, user);
        if (r.event.status !== 'polling') fail(409, 'poll_closed');
        const add = [...new Set(Array.isArray(body.dates) ? body.dates : [])].filter((d) => !r.dates.includes(d));
        if (!add.length) fail(400, 'need_dates');
        if (!add.every((d) => isDate(d) && d >= t0 && d <= addDays(t0, 400))) fail(400, 'bad_date');
        if (r.dates.length + add.length > MAX_DATES) fail(400, 'many_dates');
        await store.addDates(id, add);
        await store.updateEvent(id, { last_date: [...r.dates, ...add].sort().at(-1) });
        await store.setVotes(id, user.id, Object.fromEntries(add.map((d) => [d, 'yes'])));
        return result(id, user);
      }

      if (method === 'POST' && action === 'pick') {
        const r = await asHost(id, user);
        if (r.event.status !== 'polling') fail(409, 'poll_closed');
        if (!r.dates.includes(body.date)) fail(400, 'bad_date');
        if (body.date < t0) fail(400, 'past_date');
        await store.updateEvent(id, { status: 'set', date: body.date, last_date: body.date });
        await store.setRsvp(id, user.id, 'going', '');
        return result(id, user);
      }

      if (method === 'PUT' && action === 'chat') {
        const r = await asHost(id, user);
        if (r.event.status !== 'set') fail(409, 'not_set');
        // People often paste LINE's whole invite message, so find the link inside it.
        const link = text(body.link, 600).match(/\bline\.me\/(?:R\/)?ti\/g\/[\w-]{6,80}/);
        if (!link && body.link !== '') fail(400, 'bad_link');
        await store.setChatLink(id, link ? `https://${link[0]}` : '');
        return result(id, user);
      }

      if (method === 'PATCH' && !action) {
        const r = await asHost(id, user);
        const patch = {};
        if ('title' in body) patch.title = text(body.title, 60) || fail(400, 'need_title');
        if ('place' in body) patch.place = text(body.place, 120);
        if ('note' in body) patch.note = text(body.note, 400);
        if ('time' in body) patch.time = cleanTime(body.time);
        if (COVERS.includes(body.cover)) patch.cover = body.cover;
        if (body.date && r.event.status === 'set' && body.date !== r.event.date) {
          if (!isDate(body.date) || body.date < t0) fail(400, 'bad_date');
          Object.assign(patch, { date: body.date, last_date: body.date, reminded: 0 });
          await store.clearRsvps(id, user.id); // a new day needs new answers
        }
        await store.updateEvent(id, patch);
        return result(id, user);
      }

      if (method === 'POST' && action === 'cancel') {
        await asHost(id, user);
        await store.updateEvent(id, { status: 'cancelled' });
        return result(id, user);
      }
    }
    return fail(404, 'not_found');
  };
}

const icsText = (s) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
export function toIcs({ event: e }, liffUrl, now = Date.now()) {
  const r = calRange(e.date, e.time);
  const v = r.allDay ? ';VALUE=DATE' : '';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wangmai//EN', 'BEGIN:VEVENT', `UID:${e.id}@wangmai`,
    `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART${v}:${r.start}`, `DTEND${v}:${r.end}`,
    `SUMMARY:${icsText(e.title)}`, `LOCATION:${icsText(e.place)}`, `DESCRIPTION:${icsText(`${e.note}\n${liffUrl}?e=${e.id}`.trim())}`,
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
