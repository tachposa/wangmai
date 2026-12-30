// In-memory twin of store-d1.js, used by the clickable preview and the tests.
export function memStore() {
  const groups = new Map(), users = new Map(), events = new Map();
  const who = (id) => users.get(id);
  return {
    async upsertGroup({ token, lineId, name }) {
      const g = groups.get(lineId) ?? { token, line_id: lineId, name: null };
      Object.assign(g, { active: 1, name: name ?? g.name });
      groups.set(lineId, g);
      return g;
    },
    async groupByLine(lineId) { return groups.get(lineId) ?? null; },
    async group(token) { return [...groups.values()].find((g) => g.token === token) ?? null; },
    async leaveGroup(lineId) { const g = groups.get(lineId); if (g) g.active = 0; },
    async saveUser(u) { users.set(u.id, { ...u }); },
    async createEvent(e, dates) { events.set(e.id, { event: { reminded: 0, ...e }, dates: [...dates].sort(), votes: new Map(), rsvps: new Map(), places: [] }); },
    async addDates(id, dates) { const r = events.get(id); r.dates = [...new Set([...r.dates, ...dates])].sort(); },
    async updateEvent(id, patch) { Object.assign(events.get(id).event, patch); },
    async loadEvent(id) {
      const r = events.get(id);
      if (!r) return null;
      const h = who(r.event.host_id);
      return {
        event: { ...r.event, host_name: h?.name, host_picture: h?.picture },
        dates: [...r.dates],
        votes: [...r.votes].map(([k, value]) => { const [uid, date] = k.split('|'); return { date, value, ...who(uid) }; }),
        rsvps: [...r.rsvps].map(([uid, v]) => ({ ...v, ...who(uid) })),
        places: r.places.map((p) => ({ place: p.name, ...who(p.uid) })),
      };
    },
    async setVotes(id, userId, votes) {
      for (const [d, v] of Object.entries(votes)) v ? events.get(id).votes.set(`${userId}|${d}`, v) : events.get(id).votes.delete(`${userId}|${d}`);
    },
    async setRsvp(id, userId, status, note) { events.get(id).rsvps.set(userId, { status, note }); },
    async votePlace(id, uid, name, on) {
      const r = events.get(id), has = r.places.some((p) => p.uid === uid && p.name === name);
      if (on && !has) r.places.push({ uid, name });
      if (!on) r.places = r.places.filter((p) => p.uid !== uid || p.name !== name);
    },
    async clearRsvps(id, keep) { const m = events.get(id).rsvps; for (const k of [...m.keys()]) if (k !== keep) m.delete(k); },
    async listIds({ userId = '', groupToken = '', from, before = '' }) {
      return [...events.values()].filter(({ event: e, votes, rsvps }) => e.status !== 'cancelled' && e.last_date >= from && (!before || e.last_date < before) && (
        (groupToken && e.group_token === groupToken)
        || (userId && (e.host_id === userId || rsvps.has(userId) || [...votes.keys()].some((k) => k.startsWith(userId + '|'))))))
        .sort((a, b) => (a.event.date ?? a.event.last_date).localeCompare(b.event.date ?? b.event.last_date) * (before ? -1 : 1))
        .slice(0, before ? 5 : 20).map((r) => r.event.id);
    },
    async dueReminders(date) {
      const byToken = new Map([...groups.values()].map((g) => [g.token, g]));
      return [...events.values()].map((r) => r.event)
        .filter((e) => e.status === 'set' && e.date === date && !e.reminded && byToken.get(e.group_token)?.active)
        .map((e) => ({ id: e.id, line_id: byToken.get(e.group_token).line_id }));
    },
  };
}
