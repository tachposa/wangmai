// Decides what the bot says. It stays silent unless someone uses one of its words or tags it.
import { today } from './time.js';
import { buildView, newId } from './api.js';
import { startCard, welcomeCard, listCard } from './cards.js';
import { t } from '../public/i18n.js';

const PLAN = /^(?:\/?plan|\/plan\s+(.{1,60})|\/?นัด|\/?นัดกัน|ว่างไหม|ว่างมั้ย|\/นัด\s+(.{1,60}))$/i;
const LIST = /^(?:\/?events|\/?plans|นัดไหนบ้าง|ดูนัด)$/i;
const isThai = (s) => /[\u0E00-\u0E7F]/.test(s);

/** Returns the reply messages for one webhook event, or null to stay quiet. */
export async function replyTo(ev, { store, liffUrl, now = Date.now, groupName = async () => null }) {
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

  if (LIST.test(said)) {
    const g = await joinGroup();
    const ids = await store.listIds({ groupToken: g?.token ?? '', userId: g ? '' : ev.source?.userId ?? '', from: today(now()) });
    if (!ids.length) return [{ type: 'text', text: t(L, 'nothingYet') }];
    return [listCard(L, await Promise.all(ids.slice(0, 10).map(async (i) => buildView(await store.loadEvent(i)))), liffUrl)];
  }
  // The posts say "#WANGMAI ว่างไหม?", so a leading #wangmai and a trailing "?" are fine too.
  const m = said.replace(/^#wangmai\s*/i, '').replace(/\s*[?？]+$/, '').match(PLAN);
  if (m || tagged || !lineId) {
    const g = await joinGroup();
    // "@Wangmai? dinner friday" starts a plan with that title. In a one-to-one chat, other words just get the card.
    const title = m ? m[1] ?? m[2] ?? '' : tagged ? said.slice(0, 60) : '';
    return [startCard(L, liffUrl, g?.token, { title: title.trim() })];
  }
  return null;
}
