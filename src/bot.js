// Decides what the bot says. It stays silent unless someone uses one of its words or tags it.
import { today } from './time.js';
import { buildView, newId } from './api.js';
import { startCard, welcomeCard, listCard, myPlansCard } from './cards.js';
import { t } from '../public/i18n.js';

const PLAN = /^(?:\/?plan|\/plan\s+(.{1,60})|\/?นัด|\/?นัดกัน|ว่างไหม|ว่างมั้ย|\/นัด\s+(.{1,60}))$/i;
const LIST = /^(?:\/?events|\/?(?:my )?plans|นัดไหนบ้าง|ดูนัด|เช็[คก]นัด|นัดของ(?:ฉัน|ผม|เรา|หนู))$/i;
// In a one-to-one chat the bot answers everything anyway, so there it also spots these words inside a sentence.
const ASKS = /\b(?:plans|events|pending|upcoming|schedule|calendar)\b|(?:ดู|เช็[คก]|มี)นัด|นัด(?:ของ|ไหน|อะไร|ค้าง|วันไหน)|ตารางนัด/i;
const STARTS = /\b(?:make|new|start|create)\b|นัดใหม่/i;
const isThai = (s) => /[\u0E00-\u0E7F]/.test(s);

/** A person's coming plans. Ones they have not touched yet show only if LINE says they are still in that group. */
async function myPlans(store, userId, from, isMember) {
  const rows = (await store.upcoming(userId, from)).filter((p) => p.hosting || p.rsvp !== 'no');
  const groups = [...new Set(rows.filter((p) => !p.joined && p.active).map((p) => p.line_id))];
  const inside = new Set((await Promise.all(groups.map(async (id) => ((await isMember(id, userId)) ? id : null)))).filter(Boolean));
  return rows.filter((p) => p.joined || inside.has(p.line_id));
}

/** Returns the reply messages for one webhook event, or null to stay quiet. */
export async function replyTo(ev, { store, liffUrl, now = Date.now, groupName = async () => null, isMember = async () => false }) {
  const lineId = ev.source?.groupId ?? ev.source?.roomId ?? null;
  const joinGroup = async () => {
    if (!lineId) return null;
    return (await store.groupByLine(lineId)) ?? store.upsertGroup({ token: newId(), lineId, name: await groupName(lineId) });
  };

  if (ev.type === 'join') {
    const g = await store.upsertGroup({ token: newId(), lineId, name: await groupName(lineId) });
    return [welcomeCard(liffUrl, g.token)];
  }
  if (ev.type === 'leave') { await store.leaveGroup(lineId); return null; }
  if (ev.type === 'follow') return [welcomeCard(liffUrl)];
  if (ev.type !== 'message' || ev.message?.type !== 'text') return null;

  const tagged = ev.message.mention?.mentionees?.some((m) => m.isSelf);
  let said = ev.message.text;
  if (tagged) for (const m of [...ev.message.mention.mentionees].sort((a, b) => b.index - a.index)) said = said.slice(0, m.index) + said.slice(m.index + m.length);
  said = said.trim();
  const L = isThai(said) ? 'th' : 'en';

  // The posts say "#WANGMAI ว่างไหม?", so a leading #wangmai and a trailing "?" are fine too.
  const word = said.replace(/^#wangmai\s*/i, '').replace(/\s*[?？]+$/, '');
  const m = word.match(PLAN);

  // Someone's own plans only ever show in their one-to-one chat. In a group, the same words list that group's plans.
  if (!lineId && !m && (LIST.test(word) || (ASKS.test(word) && !STARTS.test(word)))) {
    const plans = await myPlans(store, ev.source?.userId ?? '', today(now()), isMember);
    return [plans.length ? myPlansCard(L, plans, liffUrl) : { type: 'text', text: t(L, 'nothingYet') }];
  }
  if (LIST.test(word)) {
    const g = await joinGroup();
    const ids = await store.listIds({ groupToken: g.token, from: today(now()) });
    if (!ids.length) return [{ type: 'text', text: t(L, 'nothingYet') }];
    return [listCard(L, await Promise.all(ids.slice(0, 10).map(async (i) => buildView(await store.loadEvent(i)))), liffUrl)];
  }
  if (m || tagged || !lineId) {
    const g = await joinGroup();
    // "@Wangmai? dinner friday" starts a plan with that title. In a one-to-one chat, other words just get the card.
    const title = m ? m[1] ?? m[2] ?? '' : tagged ? said.slice(0, 60) : '';
    return [startCard(L, liffUrl, g?.token, { title: title.trim() })];
  }
  return null;
}
