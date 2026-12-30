// Every event is in Bangkok time (UTC+7, no daylight saving).
const OFFSET = 7 * 3600e3;
export const today = (now = Date.now()) => new Date(now + OFFSET).toISOString().slice(0, 10);
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const isDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00Z')) && addDays(d, 0) === d;
export const isTime = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '');
/** Calendar range: a 3 hour slot when there is a time, otherwise the whole day. */
export function calRange(date, time) {
  if (!time) return { allDay: true, start: date.replaceAll('-', ''), end: addDays(date, 1).replaceAll('-', '') };
  const s = Date.parse(`${date}T${time}:00Z`) - OFFSET;
  return { allDay: false, start: stamp(s), end: stamp(s + 3 * 3600e3) };
}
