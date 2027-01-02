// LINE Flex Messages. Every action is a link, because LINE only lets people share cards with link actions.
import { t, fmtDate, fmtDay, fmtTime } from '../public/i18n.js';

const MANGO = '#FFC72C', INK = '#22201C', GREY = '#77726A', PALE = '#F4F1EA', LEAF = '#14804A';
const link = (label, uri) => ({ type: 'uri', label: label.slice(0, 20), uri });
const txt = (text, o = {}) => ({ type: 'text', text: text || ' ', color: INK, size: 'sm', ...o });
const box = (layout, contents, o = {}) => ({ type: 'box', layout, contents, ...o });
const say = (label, text) => ({ type: 'message', label: label.slice(0, 20), text });
const button = (label, uri, fill = MANGO, o = {}) =>
  box('vertical', [txt(label, { weight: 'bold', align: 'center' })], {
    backgroundColor: fill, cornerRadius: '14px', paddingTop: '13px', paddingBottom: '13px', paddingStart: '6px', paddingEnd: '6px', action: uri ? link(label, uri) : undefined, ...o });
const hero = (v, uri) => (v.origin.startsWith('https://') ? {
  hero: { type: 'image', url: `${v.origin}/covers/${v.cover}.png`, size: 'full', aspectRatio: '2:1', aspectMode: 'cover', action: link(v.title, uri) } } : {});
const bubble = (v, uri, contents) => ({
  type: 'bubble', size: 'mega', ...hero(v, uri), body: box('vertical', contents, { paddingAll: '18px', backgroundColor: '#FFFFFF' }) });
const flex = (altText, contents) => ({ type: 'flex', altText: altText.slice(0, 400), contents });
const eventUrl = (liffUrl, v, extra = '') => `${liffUrl}?e=${v.id}${extra}`;

export function pollBubble(v, liffUrl) {
  const L = v.lang, url = eventUrl(liffUrl, v);
  const shown = [...v.options].sort((a, b) => b.yes.length - a.yes.length || b.maybe.length - a.maybe.length || a.date.localeCompare(b.date))
    .slice(0, 4).sort((a, b) => a.date.localeCompare(b.date));
  const max = Math.max(1, v.voters);
  const rows = shown.map((o) => box('horizontal', [
    txt(fmtDate(o.date, L), { flex: 5, weight: o.best ? 'bold' : 'regular' }),
    box('vertical', [box('vertical', [{ type: 'filler' }], {
      width: `${Math.max(4, Math.round((o.yes.length / max) * 100))}%`, height: '10px', cornerRadius: '5px', backgroundColor: o.best ? MANGO : '#D9D3C6' })],
    { flex: 5, height: '10px', cornerRadius: '5px', backgroundColor: PALE }),
    txt(t(L, 'nFree', o.yes.length), { flex: 3, align: 'end', size: 'xs', color: o.best ? INK : GREY }),
  ], { alignItems: 'center', spacing: 'md' }));
  const more = v.options.length - shown.length;
  return bubble(v, url, [
    txt(v.title, { size: 'xl', weight: 'bold', wrap: true }),
    txt(t(L, 'whenFree'), { color: GREY, margin: 'xs' }),
    box('vertical', rows, { spacing: 'md', margin: 'lg' }),
    ...(more > 0 ? [txt(t(L, 'moreDays', more), { size: 'xs', color: GREY, margin: 'md' })] : []),
    button(t(L, 'markFree'), url, MANGO, { margin: 'xl' }),
  ]);
}

export function inviteBubble(v, liffUrl) {
  const L = v.lang, url = eventUrl(liffUrl, v), going = v.guests.filter((g) => g.status === 'going').length;
  const lead = v.places.find((p) => p.best);
  const reply = (label, r, fill) => button(label, eventUrl(liffUrl, v, `&r=${r}`), fill, { flex: 1 });
  return bubble(v, url, [
    txt([fmtDay(v.date, L), fmtTime(v.time, L)].filter(Boolean).join(' · '), { weight: 'bold', color: LEAF }),
    txt(v.title, { size: 'xl', weight: 'bold', wrap: true, margin: 'xs' }),
    txt(v.place || (lead ? t(L, 'placeLead', lead.name) : t(L, 'placeOpen')), { color: GREY, wrap: true, margin: 'xs' }),
    txt(t(L, 'hostedBy', v.host.name) + (going > 1 ? ` · ${t(L, 'nGoing', going)}` : ''), { size: 'xs', color: GREY, margin: 'md', wrap: true }),
    box('horizontal', [reply(t(L, 'going'), 'going', MANGO), reply(t(L, 'maybe'), 'maybe', PALE), reply(t(L, 'cant'), 'no', PALE)],
      { spacing: 'sm', margin: 'xl' }),
  ]);
}

export const pollCard = (v, liffUrl) => flex(t(v.lang, 'altPoll', v.title), pollBubble(v, liffUrl));
export const inviteCard = (v, liffUrl) => flex(t(v.lang, 'altInvite', v.title, fmtDate(v.date, v.lang)), inviteBubble(v, liffUrl));
export const cancelledMessage = (v) => ({ type: 'text', text: t(v.lang, 'cancelledMsg', v.title) });
export const reminderMessages = (v, liffUrl) => [{ type: 'text', text: t(v.lang, 'reminder', v.title, fmtTime(v.time, v.lang)) }, inviteCard(v, liffUrl)];

const smallCard = (alt, contents) => flex(alt, { type: 'bubble', size: 'kilo', body: box('vertical', contents, { paddingAll: '18px', backgroundColor: '#FFFFFF' }) });
const newPlanUrl = (liffUrl, groupToken, title) => `${liffUrl}?${new URLSearchParams({ new: '1', ...(groupToken ? { g: groupToken } : {}), ...(title ? { t: title } : {}) })}`;

// Only in one-to-one chats, where the bot can answer with someone's own plans.
const checkPlans = (L) => button(t(L, 'myPlans'), null, PALE, { margin: 'sm', action: say(t(L, 'myPlans'), t(L, 'sayPlans')) });

export const startCard = (L, liffUrl, groupToken, { title = '' } = {}) => smallCard(t(L, 'startTitle'), [
  txt(t(L, 'startTitle'), { size: 'lg', weight: 'bold', wrap: true }),
  txt(t(L, 'startBody'), { wrap: true, margin: 'sm', color: GREY }),
  button(t(L, 'planSomething'), newPlanUrl(liffUrl, groupToken, title), MANGO, { margin: 'xl' }),
  ...(groupToken ? [] : [checkPlans(L)]),
]);

/** A free reminder the host posts in the chat. LINE doesn't tell us who is in the group, so an open poll names who has answered. */
export function nudgeCard(v, liffUrl) {
  const L = v.lang, set = v.status === 'set', head = t(L, set ? 'nudgeSet' : 'nudgePoll');
  const done = set ? v.guests : [...new Map(v.options.flatMap((o) => [...o.yes, ...o.maybe, ...o.no]).map((p) => [p.id, p])).values()];
  const list = (key, people) => t(L, key, people.slice(0, 6).map((p) => p.name).join(', ') + (people.length > 6 ? ` +${people.length - 6}` : ''));
  const who = v.waiting.length ? list('nudgeWait', v.waiting) : done.length ? list('nudgeDone', done) : '';
  return smallCard(`${v.title}: ${head}`, [
    txt([v.title, set && fmtDate(v.date, L)].filter(Boolean).join(' · '), { color: LEAF, weight: 'bold', wrap: true }),
    txt(head, { size: 'lg', weight: 'bold', wrap: true, margin: 'xs' }),
    ...(who ? [txt(who, { wrap: true, margin: 'sm', color: GREY })] : []),
    button(t(L, set ? 'answer' : 'markFree'), eventUrl(liffUrl, v), MANGO, { margin: 'xl' }),
  ]);
}

/** Tells the chat that the plan has its own group. It opens the plan, which shows the group's link only to people who are in. */
export function groupCard(v, liffUrl) {
  const L = v.lang;
  return smallCard(`${v.title}: ${t(L, 'groupReady')}`, [
    txt([v.title, fmtDate(v.date, L)].join(' · '), { color: LEAF, weight: 'bold', wrap: true }),
    txt(t(L, 'groupReady'), { size: 'lg', weight: 'bold', wrap: true, margin: 'xs' }),
    txt(t(L, 'groupWho'), { wrap: true, margin: 'sm', color: GREY }),
    button(t(L, 'joinGroup'), eventUrl(liffUrl, v), MANGO, { margin: 'xl' }),
  ]);
}

/** One hello for everyone, in both languages, because the bot can't know which one a new group speaks. */
export const welcomeCard = (liffUrl, groupToken) => smallCard(`${t('en', 'welcomeTitle')} ${t('th', 'welcomeTitle')}`, [
  txt(`${t('en', 'welcomeTitle')} ${t('th', 'welcomeTitle')}`, { size: 'lg', weight: 'bold', wrap: true }),
  txt(t('en', 'welcomeBody'), { wrap: true, margin: 'sm', color: GREY }),
  txt(t('th', 'welcomeBody'), { wrap: true, margin: 'sm', color: GREY }),
  button(`${t('en', 'welcomeGo')} · ${t('th', 'welcomeGo')}`, newPlanUrl(liffUrl, groupToken), MANGO, { margin: 'xl' }),
  ...(groupToken ? [] : [checkPlans('th')]),
]);

export function listCard(L, views, liffUrl) {
  return flex(t(L, 'comingUp'), { type: 'carousel', contents: views.slice(0, 10).map((v) => (v.status === 'set' ? inviteBubble : pollBubble)(v, liffUrl)) });
}

/** One person's plans: days still being picked first, because those may need an answer. */
export function myPlansCard(L, plans, liffUrl) {
  const shown = plans.slice(0, 10), more = plans.length - shown.length;
  const row = (p) => {
    const todo = p.status === 'set' ? !p.rsvp : !p.voted;
    const state = p.status === 'set' ? t(L, todo ? 'answer' : p.rsvp) : t(L, todo ? 'nudgePoll' : 'answered', p.voters);
    const when = p.status === 'set' ? [fmtDate(p.date, L), fmtTime(p.time, L)].filter(Boolean).join(' · ') : '';
    return box('vertical', [
      ...(when ? [txt(when, { size: 'xs', weight: 'bold', color: LEAF })] : []),
      txt(p.title, { size: 'md', weight: 'bold' }),
      txt([state, p.group_name].filter(Boolean).join(' · '), { size: 'xs', color: todo ? INK : GREY, weight: todo ? 'bold' : 'regular' }),
    ], { backgroundColor: todo ? '#FFF3D1' : PALE, cornerRadius: '12px', paddingAll: '12px', spacing: 'xs', action: link(p.title, eventUrl(liffUrl, p)) });
  };
  const part = (head, status) => {
    const rows = shown.filter((p) => p.status === status);
    return rows.length ? [txt(t(L, head), { size: 'xs', color: GREY, margin: 'lg' }), box('vertical', rows.map(row), { spacing: 'sm', margin: 'sm' })] : [];
  };
  return flex(t(L, 'myPlans'), { type: 'bubble', size: 'mega', body: box('vertical', [
    txt(t(L, 'myPlans'), { size: 'xl', weight: 'bold' }),
    ...part('polling', 'polling'), ...part('lockedIn', 'set'),
    ...(more > 0 ? [txt(t(L, 'morePlans', more), { size: 'xs', color: GREY, margin: 'md' })] : []),
    button(t(L, 'openApp'), liffUrl, MANGO, { margin: 'xl' }),
  ], { paddingAll: '18px', backgroundColor: '#FFFFFF' }) });
}
