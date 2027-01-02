// Storage on Cloudflare D1. store-mem.js has the same methods for the preview.
const EVENT_COLS = ['title', 'cover', 'place', 'note', 'time', 'status', 'date', 'last_date', 'reminded'];

export function d1Store(db) {
  const all = async (sql, ...a) => (await db.prepare(sql).bind(...a).all()).results;
  const first = (sql, ...a) => db.prepare(sql).bind(...a).first();
  const run = (sql, ...a) => db.prepare(sql).bind(...a).run();
  return {
    async upsertGroup({ token, lineId, name }) {
      await run(`INSERT INTO chat_groups (token, line_id, name) VALUES (?, ?, ?)
        ON CONFLICT (line_id) DO UPDATE SET active = 1, name = COALESCE(excluded.name, name)`, token, lineId, name ?? null);
      return this.groupByLine(lineId);
    },
    groupByLine: (lineId) => first('SELECT * FROM chat_groups WHERE line_id = ?', lineId),
    group: (token) => first('SELECT * FROM chat_groups WHERE token = ?', token),
    leaveGroup: (lineId) => run('UPDATE chat_groups SET active = 0 WHERE line_id = ?', lineId),

    saveUser: (u) => run(`INSERT INTO users (id, name, picture) VALUES (?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET name = excluded.name, picture = excluded.picture`, u.id, u.name, u.picture ?? null),

    async createEvent(e, dates) {
      await db.batch([
        db.prepare(`INSERT INTO events (id, group_token, host_id, title, cover, place, note, time, lang, status, date, last_date, origin, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(e.id, e.group_token, e.host_id, e.title, e.cover, e.place, e.note, e.time, e.lang, e.status, e.date, e.last_date, e.origin, e.created_at),
        ...dates.map((d) => db.prepare('INSERT INTO event_dates (event_id, date) VALUES (?, ?)').bind(e.id, d)),
      ]);
    },
    addDates: (id, dates) => db.batch(dates.map((d) => db.prepare('INSERT OR IGNORE INTO event_dates (event_id, date) VALUES (?, ?)').bind(id, d))),
    async updateEvent(id, patch) {
      const keys = Object.keys(patch).filter((k) => EVENT_COLS.includes(k));
      if (keys.length) await run(`UPDATE events SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...keys.map((k) => patch[k]), id);
    },
    async loadEvent(id) {
      const event = await first(`SELECT e.*, u.name AS host_name, u.picture AS host_picture
        FROM events e LEFT JOIN users u ON u.id = e.host_id WHERE e.id = ?`, id);
      if (!event) return null;
      const [dates, votes, rsvps, places] = await Promise.all([
        all('SELECT date FROM event_dates WHERE event_id = ? ORDER BY date', id),
        all('SELECT v.date, v.value, u.id, u.name, u.picture FROM votes v JOIN users u ON u.id = v.user_id WHERE v.event_id = ? ORDER BY v.rowid', id),
        all('SELECT r.status, r.note, u.id, u.name, u.picture FROM rsvps r JOIN users u ON u.id = r.user_id WHERE r.event_id = ? ORDER BY r.rowid', id),
        all('SELECT p.name AS place, u.id, u.name, u.picture FROM place_votes p JOIN users u ON u.id = p.user_id WHERE p.event_id = ? ORDER BY p.rowid', id),
      ]);
      return { event, dates: dates.map((d) => d.date), votes, rsvps, places };
    },
    async setVotes(id, userId, votes) {
      const list = Object.entries(votes);
      if (list.length) await db.batch(list.map(([date, value]) => value
        ? db.prepare(`INSERT INTO votes (event_id, user_id, date, value) VALUES (?, ?, ?, ?)
            ON CONFLICT (event_id, user_id, date) DO UPDATE SET value = excluded.value`).bind(id, userId, date, value)
        : db.prepare('DELETE FROM votes WHERE event_id = ? AND user_id = ? AND date = ?').bind(id, userId, date)));
    },
    setRsvp: (id, userId, status, note) => run(`INSERT INTO rsvps (event_id, user_id, status, note) VALUES (?, ?, ?, ?)
      ON CONFLICT (event_id, user_id) DO UPDATE SET status = excluded.status, note = excluded.note`, id, userId, status, note),
    votePlace: (id, userId, name, on) => run(on
      ? 'INSERT OR IGNORE INTO place_votes (event_id, name, user_id) VALUES (?, ?, ?)'
      : 'DELETE FROM place_votes WHERE event_id = ? AND name = ? AND user_id = ?', id, name, userId),
    clearRsvps: (id, keepUser) => run('DELETE FROM rsvps WHERE event_id = ? AND user_id <> ?', id, keepUser),

    // The table came after launch, so the first link saved creates it. Until then, no plan has one.
    chatLink: (id) => first('SELECT link FROM event_chats WHERE event_id = ?', id).then((r) => r?.link ?? '', (e) => {
      if (/no such table/.test(e.message)) return '';
      throw e;
    }),
    async setChatLink(id, link) {
      await run('CREATE TABLE IF NOT EXISTS event_chats (event_id TEXT PRIMARY KEY, link TEXT NOT NULL)');
      await run('INSERT INTO event_chats (event_id, link) VALUES (?, ?) ON CONFLICT (event_id) DO UPDATE SET link = excluded.link', id, link);
    },

    async listIds({ userId = '', groupToken = '', from, before = '' }) { // with before: the latest past plans, newest first
      return (await all(`SELECT id FROM events WHERE status <> 'cancelled' AND last_date >= ?1 AND (?4 = '' OR last_date < ?4) AND (
          (?2 <> '' AND group_token = ?2)
          OR (?3 <> '' AND (host_id = ?3
            OR id IN (SELECT event_id FROM votes WHERE user_id = ?3)
            OR id IN (SELECT event_id FROM rsvps WHERE user_id = ?3))))
        ORDER BY COALESCE(date, last_date) ${before ? 'DESC LIMIT 5' : 'LIMIT 20'}`, from, groupToken, userId, before)).map((r) => r.id);
    },
    /** Everything coming up for one person, in one query: plans they are part of, and open ones in groups where they have joined a plan before. */
    upcoming: (userId, from) => all(`WITH mine AS (SELECT id FROM events WHERE host_id = ?1
          UNION SELECT event_id FROM votes WHERE user_id = ?1 UNION SELECT event_id FROM rsvps WHERE user_id = ?1)
      SELECT e.id, e.title, e.status, e.date, e.time, g.line_id, g.active, g.name AS group_name,
        e.id IN (SELECT id FROM mine) AS joined, e.host_id = ?1 AS hosting,
        EXISTS (SELECT 1 FROM votes v WHERE v.event_id = e.id AND v.user_id = ?1) AS voted,
        (SELECT r.status FROM rsvps r WHERE r.event_id = e.id AND r.user_id = ?1) AS rsvp,
        (SELECT COUNT(DISTINCT v.user_id) FROM votes v WHERE v.event_id = e.id) AS voters
      FROM events e LEFT JOIN chat_groups g ON g.token = e.group_token
      WHERE e.status <> 'cancelled' AND e.last_date >= ?2 AND (e.id IN (SELECT id FROM mine)
        OR e.group_token IN (SELECT group_token FROM events WHERE id IN (SELECT id FROM mine) AND group_token IS NOT NULL))
      ORDER BY COALESCE(e.date, e.last_date), e.created_at LIMIT 30`, userId, from),
    dueReminders: (date) => all(`SELECT e.id, g.line_id FROM events e JOIN chat_groups g ON g.token = e.group_token
      WHERE e.status = 'set' AND e.date = ? AND e.reminded = 0 AND g.active = 1`, date),
  };
}
