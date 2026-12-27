-- Orders, checkouts, entitlements and the plan catalog for Stripe
-- fulfillment (backend/payments.mjs). The legacy `orders` table (migration
-- 0001) predates the shared fulfillment module: no sale was ever completed
-- while selling was closed, so it is replaced by the shape fulfillment
-- reads and writes (order_id, stripe_session_id, project_id, livemode,
-- ISO timestamps).
DROP TABLE IF EXISTS orders;
CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  stripe_session_id TEXT NOT NULL UNIQUE,
  project_id TEXT NOT NULL,
  livemode INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  buyer_sub TEXT,
  buyer_email TEXT,
  buyer_name TEXT,
  buyer_picture TEXT,
  plan TEXT NOT NULL,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  entitlement_id TEXT,
  refund_id TEXT,
  refunded_amount_cents INTEGER,
  refunded_at TEXT,
  settled_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders (buyer_sub, status);

CREATE TABLE IF NOT EXISTS checkouts (
  order_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'stripe',
  mode TEXT NOT NULL,
  livemode INTEGER NOT NULL DEFAULT 0,
  plan TEXT NOT NULL,
  price_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  status TEXT NOT NULL DEFAULT 'pending',
  entitlement_id TEXT,
  refunded_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entitlements (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  plan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  provider TEXT NOT NULL DEFAULT 'stripe',
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  order_id TEXT NOT NULL UNIQUE,
  started_at TEXT,
  expires_at TEXT,
  livemode INTEGER NOT NULL DEFAULT 0,
  amount_usd REAL,
  currency TEXT,
  refunded_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_entitlements_user ON entitlements (user_sub, status);

-- Catalog of the plans this project sells, as checkout stamped them.
-- fulfillment (backend/payments.mjs) grants only when the paid plan exists
-- here with the exact price that was charged.
CREATE TABLE IF NOT EXISTS plans (
  plan_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  price_id TEXT NOT NULL,
  period TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  livemode INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (plan_id, project_id, livemode)
);
