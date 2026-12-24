-- Anonymous analytics events written by /api/events (name, page path,
-- small JSON props, optional session id).
CREATE TABLE IF NOT EXISTS shipsite_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '',
  props TEXT NOT NULL DEFAULT '{}',
  sid TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_created_at
  ON shipsite_events (name, created_at);
