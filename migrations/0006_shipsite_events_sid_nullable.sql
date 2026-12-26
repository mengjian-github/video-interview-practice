-- Aggregate-mode measurement sends no visit id: sid is empty, and the events
-- route binds NULL. The column's NOT NULL made every such page_view insert
-- fail (storage_error 500), so no visit, task or export was ever recorded.
-- Recreate the table with a nullable sid (SQLite cannot ALTER a column).
CREATE TABLE shipsite_events_new (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  sid TEXT,
  created_at INTEGER NOT NULL
);
INSERT INTO shipsite_events_new (id, name, path, props, sid, created_at)
  SELECT id, name, path, props, sid, created_at FROM shipsite_events;
DROP TABLE shipsite_events;
ALTER TABLE shipsite_events_new RENAME TO shipsite_events;
CREATE INDEX IF NOT EXISTS idx_shipsite_events_created_at ON shipsite_events(created_at);
