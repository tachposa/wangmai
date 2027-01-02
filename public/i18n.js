// All words, for the app and for the bot's cards. Functions take the values they show.
const en = {
  // cards and bot
  nFree: (n) => `${n} free`, nGoing: (n) => `${n} going`, whenFree: 'When are you free?', markFree: "Mark when I'm free",
  moreDays: (n) => `+${n} more ${n === 1 ? 'day' : 'days'}`, going: 'Going', maybe: 'Maybe', cant: "Can't", hostedBy: (n) => `Hosted by ${n}`,
  altPoll: (x) => `${x}: when are you free?`, altInvite: (x, d) => `You're invited: ${x}, ${d}`,
  cancelledMsg: (x) => `${x} is called off. Another time!`, reminder: (x, tm) => `Tomorrow${tm ? ` at ${tm}` : ''}: ${x}. Still in?`,
  welcomeTitle: 'Hi!', welcomeBody: 'Type "plan" and I\'ll help find a day everyone is free.', welcomeGo: 'Plan',
  startTitle: 'What are we doing?', startBody: 'Pick a few days and everyone marks when they are free.', planSomething: 'Plan something',
  comingUp: 'Coming up', nothingYet: 'Nothing planned yet. Type "plan" to start something.',
  lockedIn: 'Locked in', morePlans: (n) => `+${n} more`, openApp: 'Open Wangmai', sayPlans: 'my plans',
  groupReady: 'We have a group chat', groupWho: 'For everyone going or maybe.', joinGroup: 'Join the group',
  // app
  myPlans: 'Your plans', emptyTitle: 'Nothing planned yet', emptyBody: 'Pick a few days, share it, and see when everyone is free.',
  newPlan: 'New plan', whatDoing: 'What are you planning?', titleHint: 'Hotpot night', whichDays: 'Which days could work?',
  daysHint: 'Tap every day that works. Pick just one if the date is set.', thisWeekend: 'This weekend', nextWeekend: 'Next weekend', clear: 'Clear',
  time: 'Time', timeHint: 'Optional', place: 'Place', placeHint: 'Add a place, or decide later', note: 'Note', noteHint: 'Anything people should know',
  askFriends: (n) => `Ask about ${n} days`, makeInvite: 'Create the invite', pickDay: 'Pick a day to continue', addTitle: 'Give it a name first', tooMany: 'Up to 14 days at a time', addDays: 'Add another day', addNDays: (n) => `Add ${n} ${n === 1 ? 'day' : 'days'}`,
  tapFree: 'When are you free?', saved: 'Saved', seeWho: 'Tap a day to see who.', free: 'Free', best: 'Best day', nobody: 'No one yet', answered: (n) => `${n} ${n === 1 ? 'person has' : 'people have'} answered`,
  allFree: 'Free on all', lockDay: 'Lock in a day', lockTitle: 'Which day is it?', lockBody: 'This closes the poll and creates the invite.',
  areYouIn: 'Are you in?', addNote: 'Add a note for the group', noteEx: 'Bringing dessert', save: 'Save', addCal: 'Add to calendar', gcal: 'Google Calendar', ics: 'Apple or other calendar', map: 'Open map',
  waiting: 'Yet to answer', you: 'you', edit: 'Edit details', cancelPlan: 'Call it off', cancelAsk: 'Call this off?', cancelBody: 'Everyone will see that it is cancelled.', keep: 'Keep it',
  cancelled: 'This one is called off', share: 'Share to chat', sent: 'Posted to the chat', shared: 'Shared', shareFail: 'Could not post it. Tap share to try again.',
  date: 'Date', dateChange: 'Changing the date asks everyone to answer again.', saveChanges: 'Save changes', back: 'Back', close: 'Close', done: 'Done', loading: 'Loading',
  oops: 'Something went wrong. Please try again.', notFound: 'We could not find that plan.', closed: 'The day was just decided. Here is the latest.', retry: 'Try again',
  whereTo: 'Where to?', whereElse: 'Somewhere else?', placeEx: 'Suggest a place', add: 'Add', usePlace: 'Use this', placeOpen: 'Place not decided yet', placeLead: (x) => `Leading place: ${x}`, manyPlaces: 'Up to 8 places at a time', nVotes: (n) => `${n} ${n === 1 ? 'vote' : 'votes'}`,
  polling: 'Finding a day', cover: 'Cover', any: 'Any time', prev: 'Previous month', next: 'Next month', more: 'More', pastDay: 'That day has passed',
  again: 'Plan it again', pastPlans: 'Past plans', noDay: 'No day was picked', nudge: 'Nudge the chat', nudgePoll: 'Still need your days', nudgeSet: 'Are you coming?', nudgeDone: (x) => `Answered: ${x}`, nudgeWait: (x) => `Waiting for ${x}`, answer: 'Answer now',
  makeGroup: 'Make a group chat', groupFor: 'Who to add', groupSteps: ['Make a new group in LINE and pick these people. Turn on "Members join automatically" and they are in straight away.', 'Not LINE friends with someone? In the group, open the menu, then Invite, Invite link, Copy link.', 'Paste the link here, and the rest can join with one tap.'], openChats: 'Open LINE chats', groupLink: 'Group invite link', badLink: "That doesn't look like a LINE group link", groupEdit: 'Change the group link', groupOff: 'Remove the link',
};
const th = {
  nFree: (n) => `ว่าง ${n}`, nGoing: (n) => `ไป ${n} คน`, whenFree: 'ว่างวันไหนบ้าง', markFree: 'บอกวันว่าง',
  moreDays: (n) => `อีก ${n} วัน`, going: 'ไป', maybe: 'อาจจะ', cant: 'ไม่ไป', hostedBy: (n) => `ชวนโดย ${n}`,
  altPoll: (x) => `${x}: ว่างวันไหนบ้าง`, altInvite: (x, d) => `ชวนไป ${x} ${d}`,
  cancelledMsg: (x) => `ยกเลิก ${x} แล้วนะ ไว้นัดกันใหม่`, reminder: (x, tm) => `พรุ่งนี้${tm ? ` ${tm} น.` : ''} มีนัด ${x} ยังไปกันอยู่ไหม`,
  welcomeTitle: 'หวัดดี', welcomeBody: 'พิมพ์ "นัด" แล้วเราจะช่วยหาวันที่ทุกคนว่างตรงกัน', welcomeGo: 'นัดเลย',
  startTitle: 'ไปทำอะไรกันดี', startBody: 'เลือกวันไว้สักสองสามวัน แล้วให้เพื่อนบอกว่าว่างวันไหน', planSomething: 'เริ่มนัดเลย',
  comingUp: 'นัดที่จะถึง', nothingYet: 'ยังไม่มีนัดเลย พิมพ์ "นัด" เพื่อเริ่มได้',
  lockedIn: 'ได้วันแล้ว', morePlans: (n) => `อีก ${n} นัด`, openApp: 'เปิด Wangmai', sayPlans: 'ดูนัด',
  groupReady: 'มีกลุ่มของนัดนี้แล้วนะ', groupWho: 'สำหรับคนที่ไปหรืออาจจะไป', joinGroup: 'เข้ากลุ่ม',
  myPlans: 'นัดของคุณ', emptyTitle: 'ยังไม่มีนัดเลย', emptyBody: 'เลือกวันไว้สักสองสามวัน แชร์ให้เพื่อน แล้วดูว่าว่างตรงกันวันไหน',
  newPlan: 'นัดใหม่', whatDoing: 'จะไปทำอะไรกัน', titleHint: 'กินชาบู', whichDays: 'วันไหนได้บ้าง',
  daysHint: 'แตะทุกวันที่ได้ ถ้ารู้วันแล้วเลือกวันเดียวได้เลย', thisWeekend: 'เสาร์อาทิตย์นี้', nextWeekend: 'เสาร์อาทิตย์หน้า', clear: 'ล้าง',
  time: 'เวลา', timeHint: 'ไม่ใส่ก็ได้', place: 'สถานที่', placeHint: 'ใส่ตอนนี้ หรือค่อยคิดทีหลัง', note: 'รายละเอียด', noteHint: 'เรื่องที่อยากบอกเพื่อน ๆ',
  askFriends: (n) => `ถามเพื่อน ${n} วันนี้`, makeInvite: 'สร้างคำชวน', pickDay: 'เลือกวันก่อนนะ', addTitle: 'ตั้งชื่อนัดก่อนนะ', tooMany: 'เลือกได้ไม่เกิน 14 วัน', addDays: 'เพิ่มวันอื่น', addNDays: (n) => `เพิ่ม ${n} วัน`,
  tapFree: 'ว่างวันไหนบ้าง', saved: 'บันทึกแล้ว', seeWho: 'แตะที่วันเพื่อดูว่าใครว่างบ้าง', free: 'ว่าง', best: 'ว่างตรงกันสุด', nobody: 'ยังไม่มีใคร', answered: (n) => `ตอบแล้ว ${n} คน`,
  allFree: 'ว่างทุกวัน', lockDay: 'เลือกวันจริง', lockTitle: 'เอาวันไหนดี', lockBody: 'ปิดโหวตแล้วสร้างคำชวนให้เลย',
  areYouIn: 'ไปด้วยกันไหม', addNote: 'ฝากข้อความถึงเพื่อน ๆ', noteEx: 'เดี๋ยวเอาขนมไป', save: 'บันทึก', addCal: 'เพิ่มลงปฏิทิน', gcal: 'Google Calendar', ics: 'ปฏิทิน Apple หรืออื่น ๆ', map: 'เปิดแผนที่',
  waiting: 'ยังไม่ตอบ', you: 'คุณ', edit: 'แก้รายละเอียด', cancelPlan: 'ยกเลิกนัด', cancelAsk: 'ยกเลิกนัดนี้ไหม', cancelBody: 'ทุกคนจะเห็นว่านัดนี้ยกเลิกแล้ว', keep: 'ไม่ยกเลิก',
  cancelled: 'นัดนี้ยกเลิกแล้ว', share: 'แชร์ลงแชต', sent: 'ส่งลงแชตแล้ว', shared: 'แชร์แล้ว', shareFail: 'ส่งไม่สำเร็จ แตะแชร์เพื่อลองอีกครั้ง',
  date: 'วันที่', dateChange: 'ถ้าเปลี่ยนวัน ทุกคนจะต้องตอบใหม่', saveChanges: 'บันทึก', back: 'กลับ', close: 'ปิด', done: 'เสร็จแล้ว', loading: 'กำลังโหลด',
  oops: 'มีบางอย่างผิดพลาด ลองอีกครั้งนะ', notFound: 'หานัดนี้ไม่เจอ', closed: 'เพิ่งได้วันแล้ว นี่คือข้อมูลล่าสุด', retry: 'ลองอีกครั้ง',
  whereTo: 'ไปที่ไหนดี', whereElse: 'มีที่อื่นเสนอไหม', placeEx: 'เสนอสถานที่', add: 'เพิ่ม', usePlace: 'เอาที่นี่', placeOpen: 'ยังไม่ได้เลือกสถานที่', placeLead: (x) => `ที่นำอยู่: ${x}`, manyPlaces: 'เสนอได้ไม่เกิน 8 ที่', nVotes: (n) => `${n} โหวต`,
  polling: 'กำลังหาวัน', cover: 'ภาพปก', any: 'ไม่ระบุ', prev: 'เดือนก่อน', next: 'เดือนถัดไป', more: 'เพิ่มเติม', pastDay: 'วันนี้ผ่านไปแล้ว',
  again: 'นัดแบบนี้อีก', pastPlans: 'นัดที่ผ่านมา', noDay: 'ไม่ได้เลือกวัน', nudge: 'สะกิดเพื่อนในแชต', nudgePoll: 'บอกวันว่างหน่อยน้า', nudgeSet: 'ไปกันไหม ตอบหน่อย', nudgeDone: (x) => `ตอบแล้ว: ${x}`, nudgeWait: (x) => `รอ ${x} อยู่นะ`, answer: 'ตอบเลย',
  makeGroup: 'ตั้งกลุ่มไลน์', groupFor: 'คนที่จะอยู่ในกลุ่ม', groupSteps: ['สร้างกลุ่มใหม่ในไลน์แล้วเลือกคนเหล่านี้ เปิดให้สมาชิกเข้ากลุ่มอัตโนมัติ เพื่อนจะเข้ากลุ่มทันที', 'ใครยังไม่ได้เป็นเพื่อนกันในไลน์ ให้เปิดเมนูในกลุ่ม กดเชิญ ลิงก์คำเชิญ แล้วคัดลอกลิงก์', 'วางลิงก์ตรงนี้ คนที่เหลือจะกดเข้ากลุ่มเองได้'], openChats: 'เปิดแชตไลน์', groupLink: 'ลิงก์เชิญเข้ากลุ่ม', badLink: 'ลิงก์นี้ไม่ใช่ลิงก์กลุ่มไลน์นะ', groupEdit: 'เปลี่ยนลิงก์กลุ่ม', groupOff: 'เอาลิงก์ออก',
};
export const STRINGS = { en, th };
export function t(lang, key, ...args) {
  const v = (STRINGS[lang] ?? en)[key];
  if (v === undefined) throw new Error(`Missing text: ${key}`);
  return typeof v === 'function' ? v(...args) : v;
}
const D = (d) => new Date(d + 'T00:00:00Z');
const f = (lang, o) => new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'UTC', ...o });
const part = (d, lang, o) => f(lang, o).format(D(d));
export const weekday = (d, lang) => part(d, lang, { weekday: 'short' });
export const month = (d, lang) => part(d, lang, { month: 'short' });
export const monthLong = (d, lang) => part(d, lang, { month: 'long' });
export const dayNum = (d) => String(D(d).getUTCDate());
export const fmtDate = (d, lang) => `${weekday(d, lang)} ${dayNum(d)} ${month(d, lang)}`;
export const fmtDay = (d, lang) => `${part(d, lang, { weekday: 'long' })} ${dayNum(d)} ${month(d, lang)}`;
export function fmtTime(time, lang) {
  if (!time) return '';
  if (lang === 'th') return time;
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`;
}
