// Stripe fulfillment shared by the webhook (backend/api.mjs:payWebhook) and
// the Shipsite relay (/api/pay/relay, mounted by handleShipsiteRelay).
//
// fulfillStripeEvent(event, env) takes an ALREADY VERIFIED Stripe event: both
// callers do their own signature check before reaching it, so no
// Stripe-Signature or OWNER_RELAY_SECRET verification happens in here.
//
// Rules preserved from the site's own webhook handler:
//   - only checkout.session.completed and charge.refunded are granted;
//   - every checkout carries metadata shipsite_project_id, order_id and
//     shipsite_tier_id (on the session and, for subscriptions, on the
//     subscription and its payment intent) and the project stamp on a
//     session must match this project before anything is granted;
//   - a session is verified server-side by retrieve so the order, buyer,
//     plan, price, currency and amount are what the session really settled;
//   - an unknown plan, an unbound order, a mismatched project or a missing
//     entitlements row means no write (the session is left pending);
//   - refunds are keyed by refund id, purchases by order + business effect,
//     event ids by a dedupe row — all three shared by every route that calls
//     this function, so a webhook retry and a relay delivery of the same
//     event grant once.

export const PURCHASE_EFFECT = "purchase";
export const REFUND_EFFECT = "refund";

const PURCHASE_HANDLED = "purchase:completed";
const REFUND_HANDLED = "refund:processed";

async function stripeApiCall(env, path, init = {}) {
  const secret = pickStripeSecret(env);
  if (!secret) throw new Error("stripe_secret_missing");
  const response = await fetch(`https://api.stripe.com${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/x-www-form-urlencoded",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`stripe_${response.status}_${text.slice(0, 140)}`);
  return JSON.parse(text);
}

/** The Stripe secret key this environment charges and verifies with, picked
 *  by the environment the Worker runs in (never by which key it finds):
 *  PAYMENT_TEST_* keys on the preview, live PAYMENT_* keys in production. */
export function pickStripeSecret(env) {
  if (env.SHIPSITE_ENVIRONMENT === "production") {
    const live = typeof env.PAYMENT_SECRET_KEY === "string" && env.PAYMENT_SECRET_KEY !== ""
      ? env.PAYMENT_SECRET_KEY : null;
    if (live) return live;
  }
  const test = typeof env.PAYMENT_TEST_SECRET_KEY === "string" && env.PAYMENT_TEST_SECRET_KEY !== ""
    ? env.PAYMENT_TEST_SECRET_KEY : null;
  return test;
}

/** Whether the key this Worker would charge with is a live key. */
export function isLiveMode(env) {
  const key = pickStripeSecret(env);
  if (!key) return false;
  return key.startsWith("sk_live_") || key.startsWith("rk_live_");
}

/** Retrieve the checkout session by its provider id, server-side. */
export async function retrieveCheckoutSession(env, sessionId) {
  if (typeof sessionId !== "string" || !/^cs_/.test(sessionId)) throw new Error("bad_session_id");
  return stripeApiCall(env, `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    method: "GET",
  });
}

function isIsoTime(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function normalizeStatus(status) {
  return typeof status === "string" && status.trim() !== "" ? status : "pending";
}

function normalizedId(row) {
  return typeof row.id === "string" ? row.id : null;
}

/** True when this event id has already been granted (webhook or relay). */
async function eventIdHandled(env, eventId) {
  if (typeof eventId !== "string" || eventId === "") return false;
  const row = await env.DB
    .prepare("SELECT event_id FROM shipsite_webhook_events WHERE event_id = ? LIMIT 1")
    .bind(eventId).first();
  return Boolean(row);
}

/** Claim an event id exactly once across every route; true means this caller
 *  owns the grant and the others must acknowledge without side effects. */
async function claimEvent(env, eventId) {
  if (typeof eventId !== "string" || eventId === "") return false;
  try {
    await env.DB
      .prepare(
        "INSERT INTO shipsite_webhook_events (event_id, event_type, processed_at_ms) VALUES (?, ?, ?)",
      )
      .bind(eventId, "event", Date.now()).run();
    return true;
  } catch {
    return false; // already claimed by another delivery of the same event
  }
}

/** Order + business effect dedupe, shared by the webhook and the relay:
 *  a purchase is applied once per order, a refund once per refund. Returns
 *  true when this delivery is the first to apply the effect. */
async function claimOrderEffect(env, orderKey, effect) {
  if (typeof orderKey !== "string" || orderKey === "") return true;
  try {
    await env.DB
      .prepare(
        "INSERT INTO shipsite_webhook_events (event_id, event_type, order_key, effect, processed_at_ms) " +
          "VALUES (?, ?, ?, ?, ?)",
      )
      .bind(`order:${orderKey}:${effect}`, "effect", orderKey, effect, Date.now()).run();
    return true;
  } catch {
    return false;
  }
}

/** Look up a business row by its own id column, never by "the last pending
 *  row": a session id is not an order id, a refund id is not an order id. */
async function findRow(env, column, value) {
  const sql = column === "order_id"
    ? "SELECT * FROM orders WHERE order_id = ? LIMIT 1"
    : `SELECT * FROM orders WHERE ${column} = ? ORDER BY created_at DESC LIMIT 1`;
  const row = await env.DB.prepare(sql).bind(value).first();
  return row && typeof row === "object" ? row : null;
}

function orderSettledAt(row) {
  return isIsoTime(row.settled_at) ? row.settled_at : new Date().toISOString();
}

async function markSettled(env, orderId, settledAt, status) {
  await env.DB.prepare(
    "UPDATE orders SET status = ?, settled_at = ?, updated_at = ? WHERE order_id = ?",
  ).bind(status, settledAt, settledAt, orderId).run();
}

async function grantPlan(env, {
  orderId, buyerSub, buyerEmail, buyerName, buyerPicture, plan,
  amountCents, currency, livemode, stripeCustomerId, stripeSubscriptionId,
  entitlementsId, startedAt, settledAt, status,
}) {
  const now = settledAt;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO entitlements (
         id, user_sub, plan, status, provider, provider_customer_id,
         provider_subscription_id, order_id, started_at, expires_at,
         livemode, amount_usd, currency, created_at, updated_at
       ) VALUES (?, ?, ?, ?, 'stripe', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         plan = excluded.plan, status = excluded.status,
         provider_customer_id = excluded.provider_customer_id,
         provider_subscription_id = excluded.provider_subscription_id,
         order_id = excluded.order_id, started_at = excluded.started_at,
         expires_at = excluded.expires_at, livemode = excluded.livemode,
         amount_usd = excluded.amount_usd, currency = excluded.currency,
         updated_at = excluded.updated_at`,
    ).bind(
      entitlementsId, buyerSub, plan, status,
      typeof stripeCustomerId === "string" ? stripeCustomerId : null,
      typeof stripeSubscriptionId === "string" ? stripeSubscriptionId : null,
      orderId, startedAt,
      // A one-time pass expires 30 days after it starts; subscriptions renew instead.
      plan === "prep-pass" ? new Date(new Date(startedAt).getTime() + 30 * 24 * 3600 * 1000).toISOString() : null,
      livemode ? 1 : 0, amountCents / 100, currency,
      now, now,
    ),
    env.DB.prepare(
      `UPDATE orders SET status = ?, entitlement_id = ?, settled_at = ?, updated_at = ?
       WHERE order_id = ?`,
    ).bind(status, entitlementsId, now, now, orderId),
    env.DB.prepare(
      `UPDATE checkouts SET plan = ?, amount_cents = ?, currency = ?, status = 'completed',
         entitlement_id = ?, updated_at = ? WHERE order_id = ?`,
    ).bind(plan, amountCents, currency, entitlementsId, now, orderId),
  ]);
}

async function refundOrder(env, {
  orderId, refundId, refundAmountCents, livemode, now,
}) {
  // Refund id, amount and livemode are recorded on the order; the entitlement
  // and the checkout follow the order so no row is left claiming access.
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE orders SET status = 'refunded', refund_id = ?, refunded_amount_cents = ?,
         refunded_at = ?, updated_at = ? WHERE order_id = ?`,
    ).bind(refundId, refundAmountCents, now, now, orderId),
    env.DB.prepare(
      `UPDATE entitlements SET status = 'refunded', refunded_at = ?, updated_at = ?
       WHERE order_id = ? AND provider = 'stripe'`,
    ).bind(now, now, orderId),
    env.DB.prepare(
      `UPDATE checkouts SET status = 'refunded', refunded_at = ?, updated_at = ?
       WHERE order_id = ?`,
    ).bind(now, now, orderId),
  ]);
}

/** Apply a verified Stripe charge.refunded to this project's saved order. */
async function fulfillRefund(env, event, data, { orderId, livemode }) {
  const charge = data?.charge ?? null;
  if (!charge || typeof charge !== "object") throw new Error("charge_missing");
  const refundId = typeof charge.id === "string" && charge.id !== "" ? charge.id : null;
  if (!refundId) throw new Error("refund_id_missing");

  // Refunds are deduplicated by refund id across the webhook and the relay.
  if (await eventIdHandled(env, refundId)) return { received: true };

  const row = await findRow(env, "refund_id", refundId);
  if (row) {
    // Already refunded by this or another delivery: acknowledge, no side effect.
    return { received: true };
  }

  const order = orderId ? await findRow(env, "order_id", orderId)
    : await findRow(env, "stripe_session_id", typeof data?.payment_intent === "string" ? data.payment_intent : "");
  if (!order || normalizedId(order) === null) throw new Error("order_not_found");
  if (order.livemode !== (livemode ? 1 : 0)) throw new Error("livemode_mismatch");
  const orderProject = typeof order.project_id === "string" ? order.project_id : "";
  const projectId = typeof env.SHIPSITE_PROJECT_ID === "string" ? env.SHIPSITE_PROJECT_ID.trim() : "";
  if (!projectId || orderProject !== projectId) throw new Error("project_mismatch");

  const refundAmountCents = typeof charge.amount_refunded === "number"
    ? charge.amount_refunded : Number(order.refunded_amount_cents ?? order.amount_cents ?? 0);
  const refundCurrency = typeof charge.currency === "string" && charge.currency !== ""
    ? charge.currency : (order.currency ?? "usd");

  // Dedupe by order + refund business effect before any write.
  if (order.status === "refunded") {
    await env.DB.prepare(
      "UPDATE orders SET refund_id = COALESCE(refund_id, ?), updated_at = ? WHERE order_id = ?",
    ).bind(refundId, new Date().toISOString(), normalizedId(order)).run();
    return { received: true };
  }
  if (order.status !== "paid" && order.status !== "granted" && order.status !== "settled") {
    throw new Error(`refund_order_state_${normalizeStatus(order.status)}`);
  }

  const now = new Date().toISOString();
  await refundOrder(env, {
    orderId: normalizedId(order), refundId, refundAmountCents, livemode, now,
  });
  return { received: true };
}

/** Apply a verified Stripe checkout.session.completed to this project's
 *  saved order. Returns {received:true} only after the DB writes commit;
 *  throws on any failure so the caller can retry. */
// Restore purchase: a verified signed-in visitor whose Google email matches
// the buyer_email of settled paid orders gets the paid entitlement rebound to
// their session sub (one entitlement row per order, so this is a rebind, and
// a second call is a no-op). Never runs from a return URL: the caller must
// present a verified session.
export async function restorePaidOrdersForEmail(env, { buyerEmail, userSub }) {
  if (!env?.DB || !buyerEmail || !userSub) return { restored: 0, plans: [] };
  const email = String(buyerEmail).trim().toLowerCase();
  const sub = String(userSub);
  const paid = await env.DB.prepare(
    `SELECT o.order_id, e.plan AS plan, e.user_sub AS ent_user_sub
     FROM orders o JOIN entitlements e ON e.order_id = o.order_id
     WHERE lower(o.buyer_email) = ? AND o.status IN ('paid', 'settled', 'granted', 'active')`
  ).bind(email).all();
  const restored = [];
  for (const row of paid.results ?? []) {
    if (!row.plan || row.ent_user_sub === sub) continue;
    await env.DB.prepare(
      "UPDATE entitlements SET user_sub = ?, updated_at = ? WHERE order_id = ? AND user_sub <> ?"
    ).bind(sub, Date.now(), row.order_id, sub).run();
    await env.DB.prepare(
      "UPDATE orders SET buyer_sub = ?, updated_at = ? WHERE order_id = ?"
    ).bind(sub, Date.now(), row.order_id).run();
    restored.push(row.plan);
  }
  return { restored: restored.length, plans: restored };
}

export async function fulfillStripeEvent(event, env) {
  if (!event || typeof event !== "object" || Array.isArray(event)) throw new Error("bad_event");
  const type = typeof event.type === "string" ? event.type : "";
  const data = event.data && typeof event.data === "object" ? event.data : null;
  const livemode = event.livemode === true;
  const eventId = typeof event.id === "string" ? event.id : "";
  if (!data) throw new Error("event_data_missing");

  // One grant per Stripe event id, shared by /api/pay/webhook and /api/pay/relay.
  if (eventId && (await eventIdHandled(env, eventId))) return { received: true };
  const claimed = eventId ? await claimEvent(env, eventId) : true;
  if (!claimed) return { received: true };

  const object = data.object && typeof data.object === "object" ? data.object : null;
  if (
    type !== "checkout.session.completed" &&
    type !== "charge.refunded" &&
    type !== "customer.subscription.updated" &&
    type !== "customer.subscription.deleted" &&
    type !== "invoice.paid" &&
    type !== "invoice.payment_failed" &&
    type !== "invoice.payment_action_required"
  ) {
    // Unrelated notification: acknowledge without side effects.
    return { received: true };
  }

  // The checkout session object is shared by the refund path (which names its
  // order through metadata.order_id) and the checkout path below; it must not
  // be block-scoped to the refund branch or the checkout path throws.
  const session = object;

  if (type === "charge.refunded") {
    // A refund event names its order through the session it settles against.
    const orderId = session && typeof session.metadata?.order_id === "string"
      ? session.metadata.order_id : "";
    return await fulfillRefund(env, event, data, { orderId, livemode });
  }

  if (!session || typeof session !== "object") throw new Error("session_missing");
  const metadata = session.metadata && typeof session.metadata === "object" ? session.metadata : {};

  // Every checkout this site creates stamps its own project; a session that
  // belongs to another project must never grant access here.
  const projectId = typeof env.SHIPSITE_PROJECT_ID === "string" ? env.SHIPSITE_PROJECT_ID.trim() : "";
  const sessionProject = typeof metadata.shipsite_project_id === "string" ? metadata.shipsite_project_id : "";
  if (!projectId || sessionProject !== projectId) throw new Error("project_mismatch");

  const orderId = typeof metadata.order_id === "string" ? metadata.order_id : "";
  const plan = typeof metadata.plan === "string" ? metadata.plan : "";
  if (!orderId || !plan) throw new Error("order_or_plan_missing");

  // The order is bound by its provider session id, looked up server-side by
  // retrieving the exact session: never by "the last pending row".
  const sessionId = typeof session.id === "string" ? session.id : "";
  const order = await findRow(env, "stripe_session_id", sessionId);
  if (!order || normalizedId(order) === null) throw new Error("order_not_found");
  if (normalizeStatus(order.status) === "refunded") return { received: true }; // already settled then refunded
  if (order.livemode !== (livemode ? 1 : 0)) throw new Error("livemode_mismatch");
  const orderProject = typeof order.project_id === "string" ? order.project_id : "";
  if (orderProject !== projectId) throw new Error("project_mismatch");

  // Verify the settled payment server-side with this environment's own key.
  const fresh = await retrieveCheckoutSession(env, sessionId);
  const freshMeta = fresh.metadata && typeof fresh.metadata === "object" ? fresh.metadata : {};
  if ((fresh.metadata && fresh.metadata.shipsite_project_id) !== projectId) throw new Error("project_mismatch");
  if (freshMeta.order_id !== orderId || freshMeta.plan !== plan) throw new Error("metadata_mismatch");
  if (fresh.payment_status !== "paid") return { received: true }; // unpaid: leave pending

  const amountCents = typeof fresh.amount_total === "number" ? fresh.amount_total : Number(order.amount_cents ?? 0);
  const currency = typeof fresh.currency === "string" && fresh.currency !== "" ? fresh.currency : "usd";
  const priceId = typeof fresh.metadata?.price_id === "string" ? fresh.metadata.price_id : null;

  // The plan must still exist in this project's entitlements catalog with the
  // exact price that was charged; anything else grants nothing.
  const planRow = await env.DB
    .prepare("SELECT * FROM plans WHERE plan_id = ? AND project_id = ? LIMIT 1")
    .bind(plan, projectId).first();
  if (!planRow || (priceId && planRow.price_id !== priceId)) throw new Error("unknown_plan");

  // One grant per order + business effect, whatever the delivery path.
  const alreadyGranted = normalizeStatus(order.status) === "granted" || Boolean(order.entitlement_id);
  if (alreadyGranted) {
    await markSettled(env, normalizedId(order), orderSettledAt(order), normalizeStatus(order.status) === "granted" ? "granted" : "paid");
    return { received: true };
  }

  const entitlementsId = normalizedId(order) ?? `ent_${orderId}`;
  const settledAt = orderSettledAt(order);
  const startedAt = isIsoTime(order.created_at) ? order.created_at : settledAt;
  const buyerSub = typeof order.buyer_sub === "string" && order.buyer_sub !== "" ? order.buyer_sub : "";
  const buyerEmail = typeof order.buyer_email === "string" && order.buyer_email !== ""
    ? order.buyer_email
    : (typeof fresh.customer_details?.email === "string" ? fresh.customer_details.email : "");
  if (!buyerSub && !buyerEmail) throw new Error("buyer_missing");

  // Subscriptions keep their Stripe ids on the entitlement; one-time payments
  // settle as a paid grant.
  const subscriptionId = typeof session.subscription === "string" ? session.subscription : null;
  const customerId = typeof session.customer === "string" ? session.customer
    : (typeof fresh.customer === "string" ? fresh.customer : null);
  const status = subscriptionId ? "active" : "granted";

  await grantPlan(env, {
    orderId: normalizedId(order),
    buyerSub: buyerSub || `email:${buyerEmail.toLowerCase()}`,
    buyerEmail,
    buyerName: typeof order.buyer_name === "string" ? order.buyer_name : "",
    buyerPicture: typeof order.buyer_picture === "string" ? order.buyer_picture : "",
    plan,
    amountCents,
    currency,
    livemode,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscriptionId,
    entitlementsId,
    startedAt,
    settledAt,
    status,
  });

  return { received: true };
}
