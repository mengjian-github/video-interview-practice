-- Platform session table written and read by lib/shipsite-auth.mjs:
-- token_hash is the SHA-256 hex of the shipsite_session cookie token.
-- Existing rows stay valid.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_sub TEXT NOT NULL,
  user_email TEXT NOT NULL,
  user_name TEXT,
  user_picture TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipsite_sessions_expires_at
  ON shipsite_sessions (expires_at);
