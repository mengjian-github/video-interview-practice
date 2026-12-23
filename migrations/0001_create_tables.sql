-- Video Interview Practice — initial schema.
-- Sessions (Google sign-in), saved question sets and practice history are
-- paid-plan features; contact messages and orders are site records.

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_google_sub ON sessions (google_sub);

CREATE TABLE IF NOT EXISTS saved_sets (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'general',
  questions_json TEXT NOT NULL DEFAULT '[]',
  question_count INTEGER NOT NULL DEFAULT 0,
  starred INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saved_sets_google_sub ON saved_sets (google_sub);

CREATE TABLE IF NOT EXISTS practice_history (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'general',
  question TEXT NOT NULL DEFAULT '',
  answer_preview TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 0,
  starred INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_history_google_sub ON practice_history (google_sub);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_ip ON contact_messages (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  stripe_checkout_session TEXT NOT NULL UNIQUE,
  google_sub TEXT,
  stripe_customer_id TEXT,
  plan TEXT NOT NULL,
  amount_usd TEXT NOT NULL DEFAULT '0',
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending',
  paid_at INTEGER,
  valid_until INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_google_sub ON orders (google_sub, status);
