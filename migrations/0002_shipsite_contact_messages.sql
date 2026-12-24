-- QA reads every sent message from shipsite_contact_messages: id (msg_ + 16 hex),
-- path, payload JSON holding name, email and message, created_at (unix ms).
-- contact_messages (0001) keeps the legacy rows and the hourly rate-limit count.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_shipsite_contact_messages_created_at
  ON shipsite_contact_messages (created_at);
