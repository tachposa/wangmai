import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createApi, toIcs } from '../src/api.js';
import { memStore } from '../src/store-mem.js';
import { d1Store } from '../src/store-d1.js';
import { replyTo } from '../src/bot.js';
import { sendReminders, makeSession, readSession } from '../src/worker.js';
import { STRINGS } from '../public/i18n.js';

// A D1 look-alike on SQLite, so the real SQL runs here.
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  db.exec('DROP TABLE event_chats'); // the live database is older than this table, so the store has to make it
  const wrap = (sql, a = []) => {
    const args = /\?\d/.test(sql) ? [Object.fromEntries(a.map((v, i) => [String(i + 1), v]))] : a;
    return { bind: (...b) => wrap(sql, b), all: async () => ({ results: db.prepare(sql).all(...args) }), first: async () => db.prepare(sql).get(...args) ?? null, run: async () => db.prepare(sql).run(...args) };
  };
  return { prepare: (s) => wrap(s), batch: async (l) => { for (const s of l) await s.run(); } };
}
const NOW = Date.parse('2027-01-04T05:00:00Z'); // Monday noon in Bangkok
const now = () => NOW;
const liffUrl = 'https://liff.line.me/1-x';
const [A, B, C] = ['A', 'B', 'C'].map((id) => ({ id, name: `${id}-name`, picture: null }));
const code = (c) => (e) => e.message === c;

for (const [name, make] of [['memory', memStore], ['D1', () => d1Store(fakeD1())]]) {
  const setup = async () => {
    const store = make();
    for (const u of [A, B, C]) await store.saveUser(u);
    const g = await store.upsertGroup({ token: 'tok', lineId: 'C1', name: 'Crew' });
    return { store, g, api: createApi({ store, liffUrl, origin: 'https://x.dev', now }) };
  };
  const plan = { title: ' Hotpot <3 ', cover: 'hotpot', dates: ['2027-01-09', '2027-01-08', '2027-01-08'], time: '19:00', place: 'Ari', g: 'tok' };

  test(`${name}: the host can add days to a sent plan`, async () => {
    const { store, api } = await setup();
    const { event: { id } } = await api('POST', '/events', plan, A);
    await api('PUT', `/events/${id}/votes`, { votes: { '2027-01-08': 'yes' } }, B);
    const add = (dates, u = A) => api('POST', `/events/${id}/dates`, { dates }, u);
    const { event } = await add(['2027-01-20', '2027-01-09', '2027-01-07', '2027-01-20']);
    assert.deepEqual(event.options.map((o) => o.date), ['2027-01-07', '2027-01-08', '2027-01-09', '2027-01-20']);
    assert.deepEqual(event.options.map((o) => o.yes.map((p) => p.id).join('')), ['A', 'AB', 'A', 'A']);
    assert.equal((await store.loadEvent(id)).event.last_date, '2027-01-20');
    await assert.rejects(add(['2027-01-21'], B), code('host_only'));
    await assert.rejects(add(['2027-01-08']), code('need_dates'));
    await assert.rejects(add(['2027-01-03']), code('bad_date'));
    await assert.rejects(add(Array.from({ length: 11 }, (_, i) => `2027-02-${i + 10}`)), code('many_dates'));
    await api('POST', `/events/${id}/pick`, { date: '2027-01-20' }, A);
    await assert.rejects(add(['2027-01-22']), code('poll_closed'));
  });

  test(`${name}: poll to invite to reminder`, async () => {
    const { store, api } = await setup();
    let r = await api('POST', '/events', plan, A);
    const id = r.event.id;
    assert.equal(r.event.title, 'Hotpot <3');
    assert.deepEqual(r.event.options.map((o) => o.date), ['2027-01-08', '2027-01-09']);
    assert.equal(r.event.voters, 1);
    assert.match(JSON.stringify(r.card), /When are you free/);
    await api('PUT', `/events/${id}/votes`, { votes: { '2027-01-08': 'no', '2027-01-09': 'yes' } }, B);
    r = await api('PUT', `/events/${id}/votes`, { votes: { '2027-01-08': 'maybe' } }, C);
    assert.deepEqual(r.event.options.map((o) => o.best), [false, true]);
    r = await api('PUT', `/events/${id}/votes`, { votes: { '2027-01-08': null } }, C);
    assert.deepEqual(r.event.myVotes, {});
    await assert.rejects(api('POST', `/events/${id}/pick`, { date: '2027-01-09' }, B), code('host_only'));
    await assert.rejects(api('PUT', `/events/${id}/rsvp`, { status: 'going' }, B), code('not_set'));
    r = await api('POST', `/events/${id}/pick`, { date: '2027-01-09' }, A);
    assert.equal(r.event.status, 'set');
    assert.deepEqual(r.event.waiting.map((p) => p.id), ['B']);
    await assert.rejects(api('PUT', `/events/${id}/votes`, { votes: {} }, B), code('poll_closed'));
    await api('PUT', `/events/${id}/rsvp`, { status: 'maybe', note: 'late' }, B);
    r = await api('PUT', `/events/${id}/rsvp`, { status: 'going' }, B);
    assert.deepEqual(r.event.guests.map((g) => [g.id, g.status, g.note]), [['A', 'going', ''], ['B', 'going', 'late']]);
    const sent = [];
    const env = { LIFF_ID: '1-x' }, at = Date.parse('2027-01-08T03:00:00Z'), push = async (to, m) => sent.push([to, m]);
    await sendReminders(env, store, NOW, push);
    assert.equal(sent.length, 0);
    await sendReminders(env, store, at, push);
    await sendReminders(env, store, at, push);
    assert.equal(sent.length, 1);
    assert.equal(sent[0][0], 'C1');
    assert.match(sent[0][1][0].text, /Tomorrow at 7pm: Hotpot/);
    r = await api('PATCH', `/events/${id}`, { date: '2027-01-10' }, A);
    assert.deepEqual(r.event.guests.map((g) => g.id), ['A']);
    const ics = toIcs(await store.loadEvent(id), liffUrl, NOW);
    assert.match(ics, /DTSTART:20270110T120000Z/);
    r = await api('POST', `/events/${id}/cancel`, {}, A);
    assert.equal(r.card.type, 'text');
    await assert.rejects(api('PATCH', `/events/${id}`, { title: 'x' }, A), code('cancelled'));
    assert.equal((await api('GET', '/events?g=tok', null, C)).events.length, 0);
  });

  test(`${name}: one date makes an invite, bad input is refused, lists are scoped`, async () => {
    const { api } = await setup();
    const r = await api('POST', '/events', { ...plan, dates: ['2027-01-09'] }, A);
    assert.equal(r.event.status, 'set');
    for (const [p, c] of [[{ title: ' ' }, 'need_title'], [{ dates: [] }, 'need_dates'], [{ dates: ['2027-01-03'] }, 'bad_date'], [{ dates: ['2027-02-30'] }, 'bad_date'], [{ time: '25:00' }, 'bad_time']])
      await assert.rejects(api('POST', '/events', { ...plan, ...p }, A), code(c));
    await assert.rejects(api('GET', '/events/nope', null, A), code('not_found'));
    assert.equal((await api('GET', '/events', null, C)).events.length, 0);
    assert.equal((await api('GET', '/events?g=tok', null, C)).events.length, 1);
    assert.equal((await api('GET', '/events?g=wrong', null, C)).events.length, 0);
  });

  test(`${name}: anyone can suggest a place, even after the host picks one`, async () => {
    const { api } = await setup();
    let r = await api('POST', '/events', { ...plan, place: '' }, A);
    const id = r.event.id, put = (name, on, u) => api('PUT', `/events/${id}/place`, { name, on }, u);
    await put('Ari  "Som" <Tam>', true, B);
    r = await put('ari "som" <tam>', true, C);
    assert.deepEqual(r.event.places.map((p) => [p.name, p.by.map((u) => u.id), p.mine]), [['Ari "Som" <Tam>', ['B', 'C'], true]]);
    r = await put('Siam', true, A);
    assert.deepEqual(r.event.places.map((p) => p.best), [true, false]);
    r = await put('Siam', false, A);
    assert.equal(r.event.places.length, 1);
    await assert.rejects(put(' ', true, A), code('need_place'));
    for (let i = 0; i < 7; i++) await put(`p${i}`, true, A);
    await assert.rejects(put('ninth', true, A), code('many_places'));
    await assert.rejects(api('PATCH', `/events/${id}`, { place: 'Siam' }, B), code('host_only'));
    r = await api('POST', `/events/${id}/pick`, { date: '2027-01-09' }, A);
    assert.match(JSON.stringify(r.card), /Leading place: Ari/);
    r = await api('PATCH', `/events/${id}`, { place: 'Siam' }, A);
    assert.equal(r.event.place, 'Siam');
    r = await put('siam', true, B);
    assert.ok(!r.event.places.some((p) => p.name === 'siam'), 'the chosen place is not suggested again');
    await put('p0', false, A);
    r = await put('Thonglor', true, B);
    assert.ok(r.event.places.some((p) => p.name === 'Thonglor' && p.mine));
    assert.equal(r.event.place, 'Siam', 'a suggestion does not change the place');
    r = await api('PATCH', `/events/${id}`, { place: 'Thonglor' }, A);
    assert.equal(r.event.place, 'Thonglor');
    // The host typed a place when making the plan: friends can still offer others.
    const typed = await api('POST', '/events', plan, A);
    r = await api('PUT', `/events/${typed.event.id}/place`, { name: 'Ekkamai', on: true }, C);
    assert.deepEqual([r.event.place, r.event.places.map((p) => p.name)], ['Ari', ['Ekkamai']]);
    await api('POST', `/events/${id}/cancel`, null, A);
    await assert.rejects(put('Late', true, B), code('cancelled'));
  });

  test(`${name}: a locked plan can have a LINE group, for the people who are in`, async () => {
    const { store, api } = await setup();
    const [D, E] = ['D', 'E'].map((id) => ({ id, name: `${id}-name`, picture: null }));
    for (const u of [D, E]) await store.saveUser(u);
    const { event: { id } } = await api('POST', '/events', { ...plan, place: '' }, A);
    const vote = (u, v) => api('PUT', `/events/${id}/votes`, { votes: { '2027-01-08': v, '2027-01-09': 'yes' } }, u);
    await vote(B, 'yes'); await vote(C, 'maybe'); await vote(D, 'no');
    const put = (link, u = A) => api('PUT', `/events/${id}/chat`, { link }, u);
    const url = 'https://line.me/ti/g/AbC-12_xyz';
    await assert.rejects(put(url), code('not_set'));
    const crew = async (u = A) => (await api('GET', `/events/${id}`, null, u)).event.crew.map((p) => p.id).sort().join('');
    assert.equal(await crew(), '');
    await api('POST', `/events/${id}/pick`, { date: '2027-01-08' }, A); // no place needed
    assert.equal(await crew(), 'BC');

    await assert.rejects(put(url, B), code('host_only'));
    for (const bad of ['https://evil.example/line.me', 'https://line.me/R/ti/p/@652dxmdc', 'https://evilline.me/ti/g/AbC-12_xyz', 'javascript:alert(1)', undefined, 5]) await assert.rejects(put(bad), code('bad_link'), String(bad));
    const r = await put(`Join my group! ${url}?x=1`);
    assert.equal(r.event.chat, url);
    assert.ok(!JSON.stringify([r.card, r.group, r.nudge]).includes('/ti/g/'), 'cards never carry the link');
    const sees = async (u) => (await api('GET', `/events/${id}`, null, u)).event.chat;
    assert.deepEqual([await sees(A), await sees(B), await sees(C), await sees(D), await sees(E)], [url, url, url, '', '']);
    assert.ok(!('group' in (await api('GET', `/events/${id}`, null, B))));

    // A later answer wins over the vote.
    await api('PUT', `/events/${id}/rsvp`, { status: 'no' }, B);
    await api('PUT', `/events/${id}/rsvp`, { status: 'maybe' }, D);
    assert.equal(await crew(), 'CD');
    assert.deepEqual([await sees(B), await sees(D)], ['', url]);
    assert.equal((await put('https://line.me/R/ti/g/Other12345')).event.chat, 'https://line.me/R/ti/g/Other12345');
    assert.equal((await put('')).event.chat, '');
    await put(url);
    await api('POST', `/events/${id}/cancel`, {}, A);
    assert.deepEqual([await sees(A), await sees(C)], ['', '']);
  });

  test(`${name}: past plans can be planned again and the host can nudge`, async () => {
    const { store, api } = await setup();
    const old = createApi({ store, liffUrl, origin: 'https://x.dev', now: () => NOW - 30 * 864e5 });
    const { event: { id } } = await old('POST', '/events', { ...plan, dates: ['2026-12-20'] }, A);
    const newer = await old('POST', '/events', { ...plan, dates: ['2026-12-25'] }, A);
    await store.setRsvp(id, 'B', 'going', '');
    assert.deepEqual((await api('GET', '/events', null, A)).past.map((e) => e.id), [newer.event.id, id]);
    let r = await api('GET', '/events', null, B);
    assert.deepEqual([r.events.length, r.past.map((e) => e.id)], [0, [id]]);
    assert.deepEqual((await api('GET', '/events', null, C)).past, []);
    r = await api('POST', '/events', { title: 'Again', dates: ['2027-01-08', '2027-01-09'], from: id }, B);
    assert.equal((await store.loadEvent(r.event.id)).event.group_token, 'tok');
    assert.equal(r.event.host.id, 'B');
    const asked = r.event.id;
    assert.equal((await api('PUT', `/events/${asked}/votes`, { votes: { '2027-01-08': 'yes' } }, C)).nudge, undefined, 'only the host nudges');
    assert.match(JSON.stringify((await api('GET', `/events/${asked}`, null, B)).nudge), /Answered: B-name, C-name/);
    r = await api('POST', `/events/${asked}/pick`, { date: '2027-01-08' }, B);
    assert.match(JSON.stringify(r.nudge), /Waiting for C-name/);
    assert.equal((await api('POST', `/events/${asked}/cancel`, null, B)).nudge, undefined);
  });

  test(`${name}: in a one-to-one chat the bot lists your own plans, pending ones too`, async () => {
    const { store, api } = await setup();
    const asked = [];
    const ask = (text, userId, member = true) => replyTo({ type: 'message', source: { type: 'user', userId }, message: { type: 'text', text } },
      { store, liffUrl, now, isMember: async (g, u) => { asked.push([g, u]); return member; } });
    const poll = (await api('POST', '/events', { ...plan, title: 'Pollnight' }, A)).event.id;
    const setDay = (await api('POST', '/events', { ...plan, title: 'Setday', dates: ['2027-01-10'] }, A)).event.id;
    await api('POST', '/events', { ...plan, title: 'Secret', g: undefined }, A);
    const off = (await api('POST', '/events', { ...plan, title: 'Calledoff' }, A)).event.id;
    await api('POST', `/events/${off}/cancel`, null, A);

    let r = JSON.stringify(await ask('my plans', 'A'));
    for (const s of ['Pollnight', 'Setday', 'Secret', 'Finding a day', 'Locked in', '1 person has answered', 'Crew']) assert.ok(r.includes(s), s);
    assert.ok(!r.includes('Calledoff'));
    assert.deepEqual(asked, [], 'no need to ask LINE about plans they already joined');

    assert.equal((await ask('my plans', 'B'))[0].type, 'text', 'a stranger sees nothing');
    await api('PUT', `/events/${setDay}/rsvp`, { status: 'maybe' }, B);
    r = JSON.stringify(await ask('ดูนัด', 'B'));
    for (const s of ['Pollnight', 'บอกวันว่างหน่อยน้า', 'อาจจะ']) assert.ok(r.includes(s), s);
    assert.ok(!r.includes('Secret'), 'a plan outside the group stays private');
    assert.deepEqual(asked, [['C1', 'B']]);
    assert.ok(!JSON.stringify(await ask('my plans', 'B', false)).includes('Pollnight'), 'not after leaving the group');

    await api('PUT', `/events/${poll}/votes`, { votes: { '2027-01-08': 'yes' } }, B);
    assert.match(JSON.stringify(await ask('pending?', 'B')), /2 people have answered/);
    await api('POST', `/events/${poll}/pick`, { date: '2027-01-08' }, A);
    assert.match(JSON.stringify(await ask('what are my plans this week?', 'B')), /Answer now/);
    await api('PUT', `/events/${poll}/rsvp`, { status: 'no' }, B);
    assert.ok(!JSON.stringify(await ask('my plans', 'B')).includes('Pollnight'), 'declined plans drop off');

    for (const s of ['My plans?', 'events', '#wangmai my plans', 'เช็คนัด', 'นัดของฉัน', 'มีนัดอะไรบ้าง']) assert.match(JSON.stringify(await ask(s, 'A')), /Setday/, s);
    for (const s of ['plan', 'นัด', 'ว่างไหม?', 'make plans', 'hello', '/plan events night']) assert.match(JSON.stringify(await ask(s, 'A')), /new=1/, s);
    assert.match(JSON.stringify(await ask('hello', 'A')), /"type":"message","label":"Your plans","text":"my plans"/);

    // In the group, the same words show only that group's plans, never someone's private ones.
    const inGroup = (text) => replyTo({ type: 'message', source: { groupId: 'C1', userId: 'A' }, message: { type: 'text', text } }, { store, liffUrl, now });
    r = JSON.stringify(await inGroup('my plans'));
    assert.ok(r.includes('Setday') && !r.includes('Secret'));
    for (const s of ['pending', 'what are your plans tonight', 'มีนัดอะไรบ้าง']) assert.equal(await inGroup(s), null, s);

    for (let i = 0; i < 12; i++) await api('POST', '/events', { ...plan, title: `Extra ${i}` }, A);
    const full = (await ask('my plans', 'A'))[0];
    assert.match(JSON.stringify(full), /\+\d+ more/);
    assert.ok(JSON.stringify(full.contents).length < 30000, 'LINE refuses bubbles over 30 KB');
  });

  test(`${name}: bot speaks only when asked`, async () => {
    const { store, api } = await setup();
    const say = (text, extra = {}) => replyTo({ type: 'message', source: { groupId: 'C1', userId: 'A' }, message: { type: 'text', text, ...extra } }, { store, liffUrl, now });
    for (const s of ['hello', 'plan b is better', 'the events were fun', 'พรุ่งนี้ว่างไหม']) assert.equal(await say(s), null, s);
    assert.match(JSON.stringify(await say('plan')), /g=tok/);
    assert.match(JSON.stringify(await say('ว่างไหม')), /เริ่มนัดเลย/);
    for (const s of ['ว่างไหม?', '#WANGMAI ว่างไหม?', '#wangmai ว่างไหม', 'Plan?']) assert.match(JSON.stringify(await say(s)), /g=tok/, s);
    for (const s of ['#wangmai', '#wangmai สนุกมาก', '?', 'พรุ่งนี้ว่างไหม?']) assert.equal(await say(s), null, s);
    assert.match(JSON.stringify(await say('/plan Ski & snow')), /t=Ski\+%26\+snow/);
    assert.match(JSON.stringify(await say('@Wangmai events', { mention: { mentionees: [{ index: 0, length: 8, isSelf: true }] } })), /Nothing planned/);
    const tag = { mention: { mentionees: [{ index: 0, length: 9, isSelf: true }] } };
    assert.match(JSON.stringify(await say('@Wangmai? dinner friday', tag)), /t=dinner\+friday/);
    assert.doesNotMatch(JSON.stringify(await say('@Wangmai?', tag)), /[?&]t=/);
    await api('POST', '/events', plan, A);
    assert.equal((await say('events'))[0].contents.type, 'carousel');
    const other = await replyTo({ type: 'message', source: { groupId: 'C2', userId: 'A' }, message: { type: 'text', text: 'events' } }, { store, liffUrl, now });
    assert.equal(other[0].type, 'text', 'another group must not see this group\'s plans');
    const hello = await replyTo({ type: 'join', source: { groupId: 'C3' } }, { store, liffUrl, now });
    assert.equal(hello.length, 1);
    assert.match(JSON.stringify(hello), /plan.*นัด.*[?&]g=/);
    assert.equal((await replyTo({ type: 'follow', source: { userId: 'A' } }, { store, liffUrl, now })).length, 1);
  });
}

test('sessions cannot be forged or outlive a week', async () => {
  const env = { LINE_CHANNEL_SECRET: 's' };
  const tk = await makeSession(env, { ...A, name: 'ทัช' }, NOW);
  assert.equal((await readSession(env, tk, NOW)).name, 'ทัช');
  assert.equal(await readSession(env, tk, NOW + 8 * 864e5), null);
  assert.equal(await readSession({ LINE_CHANNEL_SECRET: 'other' }, tk, NOW), null);
  assert.equal(await readSession(env, 'x.y', NOW), null);
});

test('every text exists in both languages, and cards share cleanly', async () => {
  assert.deepEqual(Object.keys(STRINGS.th).sort(), Object.keys(STRINGS.en).sort());
  const store = memStore();
  await store.saveUser(A);
  const api = createApi({ store, liffUrl, origin: 'https://x.dev', now });
  const r = await api('POST', '/events', { title: 'x'.repeat(80), dates: ['2027-01-09'] }, A);
  const walk = (o) => { if (o && typeof o === 'object') { if (o.action) { assert.equal(o.action.type, 'uri'); assert.ok(o.action.label.length <= 20); } if (o.type === 'text') assert.ok(o.text ?? o.contents); Object.values(o).forEach(walk); } };
  walk(r.card);
});
