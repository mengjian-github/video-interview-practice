-- Dedupe ledger for Stripe fulfillment (backend/payments.mjs). One row per
-- Stripe event id, so /api/pay/webhook and /api/pay/relay never apply the same
-- order, refund or entitlement twice.
CREATE TABLE IF NOT EXISTS shipsite_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  order_key TEXT,
  effect TEXT,
  processed_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipsite_webhook_events_order_key_effect
  ON shipsite_webhook_events (order_key, effect);
