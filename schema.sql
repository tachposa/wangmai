CREATE TABLE IF NOT EXISTS chat_groups (
  token TEXT PRIMARY KEY, line_id TEXT NOT NULL UNIQUE, name TEXT, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, picture TEXT);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, group_token TEXT, host_id TEXT NOT NULL, title TEXT NOT NULL, cover TEXT NOT NULL,
  place TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', time TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'en', status TEXT NOT NULL, date TEXT, last_date TEXT NOT NULL,
  reminded INTEGER NOT NULL DEFAULT 0, origin TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS events_group ON events (group_token, last_date);
CREATE INDEX IF NOT EXISTS events_host ON events (host_id, last_date);
CREATE INDEX IF NOT EXISTS events_due ON events (status, date);
CREATE TABLE IF NOT EXISTS event_dates (
  event_id TEXT NOT NULL, date TEXT NOT NULL, PRIMARY KEY (event_id, date));
CREATE TABLE IF NOT EXISTS votes (
  event_id TEXT NOT NULL, user_id TEXT NOT NULL, date TEXT NOT NULL, value TEXT NOT NULL,
  PRIMARY KEY (event_id, user_id, date));
CREATE INDEX IF NOT EXISTS votes_user ON votes (user_id);
CREATE TABLE IF NOT EXISTS rsvps (
  event_id TEXT NOT NULL, user_id TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (event_id, user_id));
CREATE INDEX IF NOT EXISTS rsvps_user ON rsvps (user_id);
CREATE TABLE IF NOT EXISTS place_votes (
  event_id TEXT NOT NULL, name TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (event_id, name, user_id));
-- The LINE group made for one plan. Kept apart from events, and only ever sent to people who are in.
CREATE TABLE IF NOT EXISTS event_chats (event_id TEXT PRIMARY KEY, link TEXT NOT NULL);
