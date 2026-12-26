// Video Interview Practice — the site's own Worker API.
// Sign-in (Google OAuth), payments (Stripe; sales are paused at the page
// level but the contract keeps the routes), the contact form, saved question
// sets and practice history. Every table lives in the site's D1 database
// (binding DB, migrations/0001_create_tables.sql).
//
// The Shipsite relay probe is implemented in ./relay.mjs and reached at
// /api/pay/relay; it verifies its own raw body and never touches the DB.

import { fulfillStripeEvent } from "./payments.mjs";
//
// Degraded mode, per backend-contract.md: without GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET the sign-in routes answer the contract's declared
// errors; without a Stripe key the pay routes answer 503 stripe_not_connected.

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
// The platform auth module (lib/shipsite-auth.mjs) owns the session cookie
// name it reads; keep the site's own constant in step with it.
const SESSION_COOKIE = "shipsite_session";

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function errorJson(code, status, message) {
  return json({ error: code, message }, status);
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(/;\s*/)) {
    const [key, ...rest] = part.split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function hashHex(input) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function readerIpHash(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  return hashHex(`${ip}:${env.SHIPSITE_ENVIRONMENT ?? ""}`);
}

// ---- sessions ----

// The session row lives in the platform table shipsite_sessions, written by
// lib/shipsite-auth.mjs: the shipsite_session cookie holds a token whose
// SHA-256 hex is token_hash. Existing rows stay valid.

async function currentSession(env, request) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || !env.DB) return null;
  const tokenHash = await hashHex(token);
  const row = await env.DB.prepare(
    "SELECT id, token_hash, user_sub, user_email, user_name, user_picture, expires_at FROM shipsite_sessions WHERE token_hash = ?"
  ).bind(tokenHash).first();
  if (!row) return null;
  const expiresAt = Date.parse(row.expires_at);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
  return {
    id: row.id,
    google_sub: row.user_sub,
    email: row.user_email,
    name: row.user_name ?? null,
    picture: row.user_picture ?? null,
    expires_at: row.expires_at,
  };
}

async function requireSession(env, request) {
  const session = await currentSession(env, request);
  if (!session) return { response: errorJson("not_signed_in", 401, "Sign in with Google to use saved sets and history.") };
  return { session };
}

async function activePlan(env, session) {
  if (!session) return { tier: "free" };
  const order = await env.DB.prepare(
    "SELECT plan, valid_until FROM orders WHERE google_sub = ? AND status = 'paid' AND valid_until > ? ORDER BY valid_until DESC LIMIT 1"
  ).bind(session.google_sub, Date.now()).first();
  return order ? { tier: order.plan, valid_until: order.valid_until } : { tier: "free" };
}

const PLAN_LIMITS = {
  free: { saved_sets: 0, history_months: 0 },
  pro: { saved_sets: 20, history_months: 12 },
  "pro-annual": { saved_sets: 20, history_months: 12 },
  "season-pass": { saved_sets: 60, history_months: 12 },
  // Legacy tier ids from orders created before the contract rename.
  pro_monthly: { saved_sets: 20, history_months: 12 },
  pro_annual: { saved_sets: 20, history_months: 12 },
  prep_pass: { saved_sets: 20, history_months: 3 },
};

function limitsFor(tier) {
  return PLAN_LIMITS[tier] ?? PLAN_LIMITS.free;
}

// ---- Google sign-in ----

function wantsBrowser(request) {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("text/html");
}

function siteOrigin(request, env) {
  const fromEnv = env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) try { return new URL(fromEnv).origin; } catch { /* fall through */ }
  return new URL(request.url).origin;
}

// /api/auth/me and /api/auth/logout are normally answered by the platform
// mount (lib/shipsite-auth.mjs) before this router; these fallbacks keep the
// routes working against the same shipsite_sessions table.
async function authMe(request, env) {
  const session = await currentSession(env, request);
  if (!session) return json({ signedIn: false }, 401);
  const active = await activePlan(env, session);
  return json({
    signedIn: true,
    user: { email: session.email, name: session.name, picture: session.picture },
    plan: active.tier,
    subscription: Boolean(active.valid_until),
  });
}

async function authLogout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token && env.DB) {
    const tokenHash = await hashHex(token);
    await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
  const clear = (name) => `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`;
  const setCookies = [clear("shipsite_session"), clear("shipsite_session_hint")];
  if (wantsBrowser(request)) {
    const headers = new Headers({ Location: `${siteOrigin(request, env)}/` });
    for (const cookie of setCookies) headers.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers });
  }
  const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
  for (const cookie of setCookies) headers.append("Set-Cookie", cookie);
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}

// ---- Stripe payments ----

function stripeKey(env) {
  // The preview takes test payments; production charges live keys. Chosen by
  // the environment the Worker runs in, never by which key is present.
  if (env.SHIPSITE_ENVIRONMENT === "production") return env.PAYMENT_SECRET_KEY ?? null;
  return env.PAYMENT_TEST_SECRET_KEY ?? env.PAYMENT_SECRET_KEY ?? null;
}

const PAID_TIERS = ["pro", "pro-annual", "season-pass"];
const TIER_PRICE_VARS = {
  pro: "STRIPE_PRICE_PRO",
  "pro-annual": "STRIPE_PRICE_PRO_ANNUAL",
  "season-pass": "STRIPE_PRICE_SEASON_PASS",
};

const LEGACY_TIERS = { pro_monthly: "pro", pro_annual: "pro-annual", "pro-yearly": "pro-annual", prep_pass: "season-pass" };
function normalizeTier(raw) {
  const plan = String(raw || "").trim().toLowerCase();
  return LEGACY_TIERS[plan] ?? plan;
}
function isBrowserNav(request) {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("text/html") && (request.headers.get("Sec-Fetch-Mode") ?? "navigate") === "navigate";
}

function redirectTo(url, status = 302) {
  return new Response(null, { status, headers: { Location: url, "cache-control": "no-store" } });
}

const priceCache = new Map(); // tier -> { id, at }

async function resolvePrice(env, tier) {
  const cached = priceCache.get(tier);
  if (cached && Date.now() - cached.at < 600_000) return cached.id;
  const fixed = env[TIER_PRICE_VARS[tier]];
  if (fixed) return fixed;
  const key = stripeKey(env);
  if (!key) return null;
  const query = encodeURIComponent(`active:'true' AND metadata['shipsite_tier_id']:'${tier}'`);
  const response = await fetch(`https://api.stripe.com/v1/prices/search?query=${query}&limit=1`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  const data = await response.json().catch(() => null);
  const id = data?.data?.[0]?.id ?? null;
  if (id) priceCache.set(tier, { id, at: Date.now() });
  return id;
}

async function stripeRequest(key, path, params) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  return { ok: response.ok, data: await response.json().catch(() => null) };
}

async function payCheckout(request, env) {
  if (!stripeKey(env)) return errorJson("stripe_not_connected", 503, "Checkout is not connected yet.");
  const plan = normalizeTier(new URL(request.url).searchParams.get("plan") ?? "");
  if (!PAID_TIERS.includes(plan)) {
    if (isBrowserNav(request)) return redirectTo("/pricing/?checkout=unavailable");
    return errorJson("unknown_plan", 400, "Unknown plan.");
  }
  const price = await resolvePrice(env, plan);
  if (!price) {
    // A link a visitor opened by clicking must never answer raw JSON.
    if (isBrowserNav(request)) return redirectTo("/pricing/?checkout=unavailable");
    return errorJson("plan_not_priced", 400, "This plan has no active price yet.");
  }
  const session = await currentSession(env, request);
  const orderId = crypto.randomUUID();
  const origin = siteOrigin(request, env);
  const params = {
    mode: plan === "season-pass" ? "payment" : "subscription",
    "line_items[0][price]": price,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/?checkout=cancelled`,
    // Buyer-side metadata (checkout session object).
    "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID ?? "unset",
    "metadata[shipsite_tier_id]": plan,
    "metadata[order_id]": orderId,
    "metadata[google_sub]": session?.google_sub ?? "",
  };
  if (session) params.customer_email = session.email;
  // Fulfillment-side metadata on the subscription / payment_intent object.
  const objectMetadata = {
    shipsite_project_id: env.SHIPSITE_PROJECT_ID ?? "unset",
    shipsite_tier_id: plan,
    order_id: orderId,
    google_sub: session?.google_sub ?? "",
  };
  const metadataBase = plan === "season-pass" ? "payment_intent_data" : "subscription_data";
  for (const [k, v] of Object.entries(objectMetadata)) params[`${metadataBase}[metadata][${k}]`] = v;
  const { ok, data } = await stripeRequest(stripeKey(env), "checkout/sessions", params);
  if (!ok || !data?.url) return errorJson("checkout_failed", 502, "Checkout could not be created.");
  await env.DB.prepare(
    "INSERT INTO orders (id, stripe_checkout_session, google_sub, plan, amount_usd, currency, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)"
  ).bind(orderId, data.id, session?.google_sub ?? null, plan,
    ((data.amount_total ?? 0) / 100).toFixed(2), (data.currency ?? "usd").toUpperCase(), Date.now()).run();
  if (isBrowserNav(request)) return redirectTo(data.url);
  return json({ url: data.url });
}

async function payReturn(request, env) {
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId) return errorJson("missing_session", 400, "No checkout session was given.");
  const key = stripeKey(env);
  const row = await env.DB.prepare(
    "SELECT id, plan, status FROM orders WHERE stripe_checkout_session = ?"
  ).bind(sessionId).first();
  if (!row) return errorJson("unknown_order", 404, "No saved order for this checkout session.");
  if (key) {
    const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data?.payment_status === "paid") {
      const tier = normalizeTier(row.plan ?? "");
      const validDays = tier === "season-pass" ? 30 : tier === "pro-annual" ? 365 : 31;
      await env.DB.prepare(
        "UPDATE orders SET status = 'paid', paid_at = ?, valid_until = ?, stripe_customer_id = ? WHERE id = ? AND status != 'paid'"
      ).bind(Date.now(), Date.now() + validDays * 86400_000, data.customer ?? null, row.id).run();
    }
  }
  const after = await env.DB.prepare("SELECT status, plan, valid_until FROM orders WHERE id = ?").bind(row.id).first();
  return json({ ok: true, status: after?.status ?? row.status, plan: after?.plan ?? row.plan, valid_until: after?.valid_until ?? null });
}

async function verifyStripeSignature(request, env, payload) {
  const secret = env.PAYMENT_WEBHOOK_SECRET ?? env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return false;
  const header = request.headers.get("Stripe-Signature") ?? "";
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const digest = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return digest === signature;
}

async function payWebhook(request, env) {
  const payload = await request.text();
  if (!(await verifyStripeSignature(request, env, payload))) return errorJson("bad_signature", 400, "Webhook signature did not verify.");
  let event;
  try { event = JSON.parse(payload); } catch { return errorJson("bad_payload", 400, "Unreadable webhook payload."); }
  // Only here is the event verified. Fulfillment is the shared
  // fulfillStripeEvent (backend/payments.mjs), also called by the relay mount.
  try {
    const outcome = await fulfillStripeEvent(event, env);
    if (outcome === false) return errorJson("fulfillment_failed", 500, "Order could not be recorded.");
    if (outcome && typeof outcome === "object" && outcome.error) return json({ received: false, error: outcome.error }, 500);
    return json({ received: true });
  } catch {
    return errorJson("fulfillment_failed", 500, "Order could not be recorded.");
  }
}

async function payRelay(request, env) {
  // Unreachable in the running Worker: worker.mjs mounts handleShipsiteRelay
  // before handleApi, and that module owns signature verification for the
  // OWNER_RELAY_SECRET key. Kept only so the module still resolves.
  void request; void env;
  return errorJson("relay_mounted", 503, "Use the mounted relay receiver.");
}

async function payStatus(request, env) {
  const key = stripeKey(env);
  const mode = key && /^sk_live_|^rk_live_/.test(key) ? "live" : key ? "test" : "setup";
  const project = env.SHIPSITE_PROJECT_ID || "";
  const products = [];
  for (const tier of PAID_TIERS) {
    const price = await resolvePrice(env, tier);
    if (price) products.push(price);
  }
  return json({ keysBound: Boolean(key), mode, project, products });
}

async function payPlan(request, env) {
  const session = await currentSession(env, request);
  const active = await activePlan(env, session);
  const key = stripeKey(env);
  const ready = key
    ? await Promise.all(PAID_TIERS.map(async (tier) => ({ tier, ready: Boolean(await resolvePrice(env, tier)) })))
    : PAID_TIERS.map((tier) => ({ tier, ready: false }));
  return json({
    keysBound: Boolean(key),
    salesOpen: ready.every((r) => r.ready),
    tier: active.tier,
    limits: limitsFor(active.tier),
    plans: [
      { id: "free", name: "Free", price_usd: 0, limits: PLAN_LIMITS.free, entitlements: ["unlimited sessions", "all question sets", "camera + text answer"] },
      { id: "pro", name: "Pro", price_usd: 6.99, limits: PLAN_LIMITS.pro, entitlements: ["20 saved question sets", "12 months of history", "starred questions"] },
      { id: "pro-annual", name: "Pro (annual)", price_usd: 69, limits: PLAN_LIMITS["pro-annual"], entitlements: ["20 saved question sets", "12 months of history", "starred questions"] },
      { id: "season-pass", name: "Season Pass (one-time)", price_usd: 12, limits: PLAN_LIMITS["season-pass"], entitlements: ["60 practice sets for 30 days", "12 months of history"] },
    ],
  });
}

async function payPortal(request, env) {
  const { session, response } = await requireSession(env, request);
  if (response) return response;
  const key = stripeKey(env);
  if (!key) {
    if (isBrowserNav(request)) return redirectTo("/pricing/?portal=unavailable");
    return errorJson("stripe_not_connected", 503, "Billing portal is not connected yet.");
  }
  const customer = await env.DB.prepare(
    "SELECT stripe_customer_id FROM orders WHERE google_sub = ? AND stripe_customer_id IS NOT NULL LIMIT 1"
  ).bind(session.google_sub).first();
  if (!customer) {
    if (isBrowserNav(request)) return redirectTo("/pricing/?portal=sign-in");
    return errorJson("no_billing", 404, "No billing record for this account yet.");
  }
  const origin = siteOrigin(request, env);
  const { ok, data } = await stripeRequest(key, "billing_portal/sessions", {
    customer: customer.stripe_customer_id, return_url: `${origin}/pricing/`,
  });
  if (!ok || !data?.url) {
    if (isBrowserNav(request)) return redirectTo("/pricing/?portal=unavailable");
    return errorJson("portal_failed", 502, "Billing portal could not be created.");
  }
  if (isBrowserNav(request)) return redirectTo(data.url);
  return json({ url: data.url });
}

// ---- contact ----

async function contact(request, env) {
  if (request.method !== "POST") return errorJson("method_not_allowed", 405, "Send a POST with a JSON body.");
  let body;
  try { body = await request.json(); } catch { return errorJson("bad_json", 400, "Send JSON."); }
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return errorJson("bad_email", 400, "A reply address is required.");
  if (message.length < 2 || message.length > 5000) return errorJson("bad_message", 400, "Write a message of 2–5000 characters.");
  const ipHash = await readerIpHash(request, env);
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM contact_messages WHERE ip_hash = ? AND created_at > ?"
  ).bind(ipHash, Date.now() - 3600_000).first();
  if ((recent?.n ?? 0) >= 5) return errorJson("rate_limited", 429, "Too many messages this hour. Try again later.");
  const name = String(body.name ?? "").trim().slice(0, 200);
  const path = String(body.path ?? "/contact/").slice(0, 300) || "/contact/";
  const id = "msg_" + Array.from(crypto.getRandomValues(new Uint8Array(8)))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const payload = JSON.stringify({ name, email: email.slice(0, 200), message });
  // QA reads the owner's inbox queue from shipsite_contact_messages: id,
  // path, payload JSON (name, email, message), created_at (unix ms).
  await env.DB.prepare(
    "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)"
  ).bind(id, path, payload, Date.now()).run();
  // contact_messages keeps the legacy rows and the hourly rate-limit count.
  await env.DB.prepare(
    "INSERT INTO contact_messages (id, email, message, ip_hash, created_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(crypto.randomUUID(), email.slice(0, 200), message, ipHash, Date.now()).run();
  return json({ ok: true });
}

// ---- saved sets and history ----

async function requirePro(env, session) {
  const active = await activePlan(env, session);
  if (active.tier === "free") {
    return { response: errorJson("pro_required", 402, "Saving sets and history needs a paid plan. Free practice stays unlimited.") };
  }
  return {};
}

async function setsRoute(request, env) {
  const { session, response } = await requireSession(env, request);
  if (response) return response;
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, name, role, question_count, starred, created_at, updated_at FROM saved_sets WHERE google_sub = ? ORDER BY updated_at DESC"
    ).bind(session.google_sub).all();
    return json({ sets: results });
  }
  if (request.method === "POST") {
    const gate = await requirePro(env, session);
    if (gate.response) return gate.response;
    let body;
    try { body = await request.json(); } catch { return errorJson("bad_json", 400, "Send JSON."); }
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM saved_sets WHERE google_sub = ?").bind(session.google_sub).first();
    const active = await activePlan(env, session);
    const limit = limitsFor(active.tier).saved_sets;
    if ((count?.n ?? 0) >= limit) return errorJson("limit_reached", 402, `Your plan keeps ${limit} sets. Delete one to save another.`);
    const id = crypto.randomUUID();
    const now = Date.now();
    const name = String(body.name ?? "Question set").slice(0, 120);
    const role = String(body.role ?? "general").slice(0, 60);
    const questions = Array.isArray(body.questions) ? body.questions.slice(0, 100) : [];
    await env.DB.prepare(
      "INSERT INTO saved_sets (id, google_sub, name, role, questions_json, question_count, starred, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)"
    ).bind(id, session.google_sub, name, role, JSON.stringify(questions), questions.length, now, now).run();
    return json({ ok: true, id });
  }
  return errorJson("method_not_allowed", 405, "Use GET or POST.");
}

async function historyRoute(request, env) {
  const { session, response } = await requireSession(env, request);
  if (response) return response;
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, role, question, rating, starred, created_at FROM practice_history WHERE google_sub = ? ORDER BY created_at DESC LIMIT 200"
    ).bind(session.google_sub).all();
    return json({ entries: results });
  }
  if (request.method === "POST") {
    const gate = await requirePro(env, session);
    if (gate.response) return gate.response;
    let body;
    try { body = await request.json(); } catch { return errorJson("bad_json", 400, "Send JSON."); }
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO practice_history (id, google_sub, role, question, answer_preview, rating, starred, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, session.google_sub, String(body.role ?? "general").slice(0, 60), String(body.question ?? "").slice(0, 500),
      String(body.answer_preview ?? "").slice(0, 2000), Number(body.rating ?? 0), body.starred ? 1 : 0, Date.now()).run();
    return json({ ok: true, id });
  }
  return errorJson("method_not_allowed", 405, "Use GET or POST.");
}

// ---- analytics events ----
// POST /api/_site/events accepts the kit's single {name, path, props, sid}
// payload, empty sid included (aggregate mode). Only consented session
// events carry sid; attempt_id and checkout references are never retained.

async function eventsRoute(request, env) {
  if (request.method !== "POST") return errorJson("method_not_allowed", 405, "Send a POST with a JSON body.");
  if (!env.DB) return errorJson("storage_unavailable", 503, "Analytics storage is not connected yet.");
  let body;
  try { body = await request.json(); } catch { return errorJson("bad_json", 400, "Send JSON."); }
  const name = String(body.name ?? "").slice(0, 64);
  if (!name) return errorJson("bad_name", 400, "An event name is required.");
  const path = String(body.path ?? "/").slice(0, 300);
  const rawProps = body.props && typeof body.props === "object" ? body.props : {};
  const props = { ...rawProps };
  delete props.attempt_id;
  delete props.checkout;
  delete props.checkout_session;
  delete props.checkout_ref;
  if (props.site_version_id === undefined && env.SHIPSITE_EVENT_VERSION) {
    props.site_version_id = env.SHIPSITE_EVENT_VERSION;
  }
  const sid = typeof body.sid === "string" && body.sid.length > 0 && body.sid.length <= 128 ? body.sid : null;
  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_events (name, path, props, sid, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(name, path, JSON.stringify(props), sid, Date.now()).run();
  } catch (err) {
    console.error(`api-error:events:${err?.message ?? err}`);
    return errorJson("storage_error", 500, "The event could not be stored.");
  }
  return json({ ok: true });
}

// ---- router ----

// TEMPORARY one-off setup: creates this project's Stripe products/prices for
// the three contract tiers and reports their price ids, so they can be pinned
// in wrangler.toml. Removed immediately after the ids are captured.
async function paySetupPrices(request, env) {
  if (new URL(request.url).searchParams.get("token") !== env.SHIPSITE_PROJECT_ID) {
    return errorJson("forbidden", 403, "No.");
  }
  const key = stripeKey(env);
  if (!key) return errorJson("stripe_not_connected", 503, "No Stripe key.");
  const specs = [
    { tier: "pro", name: "Video Interview Practice — Pro (monthly)", unit: 699, recurring: { interval: "month" } },
    { tier: "pro-annual", name: "Video Interview Practice — Pro (annual)", unit: 6900, recurring: { interval: "year" } },
    { tier: "season-pass", name: "Video Interview Practice — Season Pass (30 days)", unit: 1200, recurring: null },
  ];
  const out = {};
  for (const spec of specs) {
    const q = encodeURIComponent(`active:'true' AND metadata['shipsite_tier_id']:'${spec.tier}' AND metadata['shipsite_project_id']:'${env.SHIPSITE_PROJECT_ID}'`);
    const search = await fetch(`https://api.stripe.com/v1/prices/search?query=${q}&limit=1`, { headers: { Authorization: `Bearer ${key}` } });
    const found = (await search.json().catch(() => null))?.data?.[0];
    if (found) { out[spec.tier] = found.id; continue; }
    const product = await stripeRequest(key, "products", {
      name: spec.name,
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID,
      "metadata[shipsite_tier_id]": spec.tier,
    });
    if (!product.ok) { out[spec.tier] = `product_error:${JSON.stringify(product.data)}`; continue; }
    const priceParams = {
      product: product.data.id,
      currency: "usd",
      unit_amount: String(spec.unit),
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID,
      "metadata[shipsite_tier_id]": spec.tier,
    };
    if (spec.recurring) priceParams["recurring[interval]"] = spec.recurring.interval;
    const price = await stripeRequest(key, "prices", priceParams);
    out[spec.tier] = price.ok ? price.data.id : `price_error:${JSON.stringify(price.data)}`;
  }
  return json({ project: env.SHIPSITE_PROJECT_ID, prices: out });
}

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/api";
  try {
    switch (path) {
      case "/api/auth/me":
        // Fallback for direct reachability (the worker's auth mount answers
        // this first). Reads the platform session table shipsite_sessions.
        return authMe(request, env);
      case "/api/auth/logout":
        // Fallback for direct reachability; revokes the shipsite_sessions row
        // and clears both platform cookies. The mount answers it first.
        return authLogout(request, env);
      case "/api/pay/checkout":
        return payCheckout(request, env);
      case "/api/pay/return":
        return payReturn(request, env);
      case "/api/pay/webhook":
        return payWebhook(request, env);
      case "/api/pay/relay":
        return payRelay(request, env);
      case "/api/pay/plan":
        return payPlan(request, env);
      case "/api/pay/status":
        return payStatus(request, env);
      case "/api/pay/portal":
        return payPortal(request, env);
      case "/api/pay/setup-prices":
        return paySetupPrices(request, env);
      case "/api/_site/contact":
        return contact(request, env);
      case "/api/_site/events":
        return eventsRoute(request, env);
      case "/api/sets":
        return setsRoute(request, env);
      case "/api/history":
        return historyRoute(request, env);
      default:
        return errorJson("not_found", 404, "No API route at this address.");
    }
  } catch (err) {
    console.error(`api-error:${path}:${err?.message ?? err}`);
    return errorJson("server_error", 500, "The server hit an unexpected error.");
  }
}
