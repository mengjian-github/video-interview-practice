// Video Interview Practice — the site's own Worker API.
// Sign-in (Google OAuth), payments (Stripe; sales are paused at the page
// level but the contract keeps the routes), the contact form, saved question
// sets and practice history. Every table lives in the site's D1 database
// (binding DB, migrations/0001_create_tables.sql).
//
// Degraded mode, per backend-contract.md: without GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET the sign-in routes answer the contract's declared
// errors; without a Stripe key the pay routes answer 503 stripe_not_connected.
//
// Relay (POST /api/pay/relay): a fresh, HMAC-SHA256-signed probe from
// Shipsite's relay verifies this host and project only. It fails closed
// without OWNER_RELAY_SECRET, answers only the probe (never a mutation),
// and leaves every event, entitlement and checkout check below untouched.
import { timingSafeEqual } from "node:crypto";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const SESSION_COOKIE = "vip_session";
const SESSION_DAYS = 30;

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

function sessionCookie(value, maxAge) {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}; Secure`;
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

async function currentSession(env, request) {
  const id = getCookie(request, SESSION_COOKIE);
  if (!id) return null;
  const row = await env.DB.prepare(
    "SELECT s.id, s.google_sub, s.email, s.expires_at FROM sessions s WHERE s.id = ? AND s.expires_at > ?"
  ).bind(id, Date.now()).first();
  return row ?? null;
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
  pro_monthly: { saved_sets: 20, history_months: 12 },
  pro_annual: { saved_sets: 20, history_months: 12 },
  prep_pass: { saved_sets: 20, history_months: 3 },
};

function limitsFor(tier) {
  return PLAN_LIMITS[tier] ?? PLAN_LIMITS.free;
}

// ---- Google sign-in ----

function googleConfigured(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function wantsBrowser(request) {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("text/html");
}

function siteOrigin(request, env) {
  const fromEnv = env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) try { return new URL(fromEnv).origin; } catch { /* fall through */ }
  return new URL(request.url).origin;
}

async function googleStart(request, env) {
  if (!googleConfigured(env)) {
    if (wantsBrowser(request)) return Response.redirect(`${siteOrigin(request, env)}/?sign_in=google_not_configured`, 302);
    return errorJson("google_auth_not_configured", 409, "Google sign-in is not connected yet for this site.");
  }
  const state = crypto.randomUUID() + "." + crypto.randomUUID();
  const redirectUri = `${siteOrigin(request, env)}/api/auth/google/callback`;
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  auth.searchParams.set("redirect_uri", redirectUri);
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", "openid email profile");
  auth.searchParams.set("state", state);
  auth.searchParams.set("prompt", "select_account");
  return new Response(null, {
    status: 302,
    headers: { Location: auth.href, "Set-Cookie": sessionCookie(`oauth_state:${state}`, 600) },
  });
}

async function googleCallback(request, env) {
  const origin = siteOrigin(request, env);
  const url = new URL(request.url);
  if (!googleConfigured(env)) return Response.redirect(`${origin}/?sign_in=google_not_configured`, 302);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return Response.redirect(`${origin}/?sign_in=failed`, 302);
  const expected = getCookie(request, SESSION_COOKIE);
  if (!expected || expected !== `oauth_state:${state}`) return Response.redirect(`${origin}/?sign_in=state_mismatch`, 302);
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/api/auth/google/callback`, grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) return Response.redirect(`${origin}/?sign_in=token_failed`, 302);
    const tokens = await tokenResponse.json();
    const infoResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoResponse.ok) return Response.redirect(`${origin}/?sign_in=profile_failed`, 302);
    const profile = await infoResponse.json();
    const id = crypto.randomUUID();
    const expiresAt = Date.now() + SESSION_DAYS * 86400_000;
    await env.DB.prepare(
      "INSERT INTO sessions (id, google_sub, email, created_at, expires_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, profile.sub, profile.email, Date.now(), expiresAt).run();
    return new Response(null, {
      status: 302,
      headers: { Location: `${origin}/?sign_in=done`, "Set-Cookie": sessionCookie(id, SESSION_DAYS * 86400) },
    });
  } catch {
    return Response.redirect(`${origin}/?sign_in=failed`, 302);
  }
}

// ---- Stripe payments ----

function stripeKey(env) {
  // The preview takes test payments; production charges live keys. Chosen by
  // the environment the Worker runs in, never by which key is present.
  if (env.SHIPSITE_ENVIRONMENT === "production") return env.PAYMENT_SECRET_KEY ?? null;
  return env.PAYMENT_TEST_SECRET_KEY ?? env.PAYMENT_SECRET_KEY ?? null;
}

function priceIdFor(env, plan) {
  const names = { pro_monthly: "STRIPE_PRICE_PRO_MONTHLY", pro_annual: "STRIPE_PRICE_PRO_ANNUAL", prep_pass: "STRIPE_PRICE_PREP_PASS" };
  return env[names[plan]] ?? null;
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
  const plan = new URL(request.url).searchParams.get("plan") ?? "";
  const price = priceIdFor(env, plan);
  if (!price) return errorJson("plan_not_priced", 400, "This plan has no active price.");
  const session = await currentSession(env, request);
  const origin = siteOrigin(request, env);
  const params = {
    mode: plan === "prep_pass" ? "payment" : "subscription",
    "line_items[0][price]": price,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/?checkout=cancelled`,
    "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID ?? "unset",
    "metadata[shipsite_tier_id]": plan,
    "metadata[google_sub]": session?.google_sub ?? "",
  };
  if (session) params.customer_email = session.email;
  const { ok, data } = await stripeRequest(stripeKey(env), "checkout/sessions", params);
  if (!ok || !data?.url) return errorJson("checkout_failed", 502, "Checkout could not be created.");
  await env.DB.prepare(
    "INSERT INTO orders (id, stripe_checkout_session, google_sub, plan, amount_usd, currency, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)"
  ).bind(data.id, data.id, session?.google_sub ?? null, plan,
    ((data.amount_total ?? 0) / 100).toFixed(2), (data.currency ?? "usd").toUpperCase(), Date.now()).run();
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
      const validDays = row.plan === "prep_pass" ? 30 : row.plan === "pro_annual" ? 365 : 31;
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
  const type = event?.type ?? "";
  const object = event?.data?.object ?? {};
  if (type === "checkout.session.completed") {
    const orderId = object.id;
    const plan = object.metadata?.shipsite_tier_id ?? "pro_monthly";
    const validDays = plan === "prep_pass" ? 30 : plan === "pro_annual" ? 365 : 31;
    await env.DB.prepare(
      "UPDATE orders SET status = 'paid', paid_at = ?, valid_until = ?, google_sub = COALESCE(google_sub, ?), stripe_customer_id = COALESCE(stripe_customer_id, ?) WHERE id = ? AND status != 'paid'"
    ).bind(Date.now(), Date.now() + validDays * 86400_000, object.metadata?.google_sub ?? null,
      object.customer ?? null, orderId).run();
  } else if (type === "charge.refunded") {
    await env.DB.prepare(
      "UPDATE orders SET status = 'refunded' WHERE stripe_checkout_session = ? AND status = 'paid'"
    ).bind(object.checkout_session ?? object.id ?? "").run();
  }
  return json({ received: true });
}

// ---- Shipsite relay (POST /api/pay/relay) ----
// Shipsite's relay reaches this Worker to verify that this host and this
// project belong together before it opens a real relay. It verifies a fresh
// Stripe-Signature over the raw body with OWNER_RELAY_SECRET, then answers
// the one probe type it carries — never a mutation. It fails closed when
// the secret is not on the Worker, and it never touches orders, entitlements
// or checkout. Real event validation stays in the webhook below, unchanged.
const RELAY_PROBE_TYPE = "shipsite.relay.probe";
const RELAY_EXPECTED_PROJECT = "prj_ab25c2bd-330";
const RELAY_EXPECTED_HOST = "videointerviewpractice.com";
const RELAY_SIGNATURE_MAX_AGE_S = 300;

function hexEqual(a, b) {
  const left = Buffer.from(String(a), "utf8");
  const right = Buffer.from(String(b), "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

async function relaySignatureValid(request, env, rawBody) {
  // Fail closed: no secret, no relay — a probe can never verify by luck.
  const secret = env.OWNER_RELAY_SECRET;
  if (typeof secret !== "string" || secret.length === 0) return false;
  const header = request.headers.get("Stripe-Signature") ?? "";
  const parts = new Map();
  for (const piece of header.split(",")) {
    const idx = piece.indexOf("=");
    if (idx > 0) parts.set(piece.slice(0, idx).trim(), piece.slice(idx + 1).trim());
  }
  const t = parts.get("t") ?? "";
  const v1 = (parts.get("v1") ?? "").toLowerCase();
  if (!/^\d{1,15}$/.test(t) || !/^[0-9a-f]{64}$/.test(v1)) return false;
  // Freshness first: a signature outside the freshness window is refused
  // before any digest is computed or compared.
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(t));
  if (age > RELAY_SIGNATURE_MAX_AGE_S) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${rawBody}`));
  const digest = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hexEqual(digest, v1);
}

async function payRelay(request, env) {
  if (request.method !== "POST") return errorJson("method_not_allowed", 405, "Send a POST.");
  const rawBody = await request.text();
  if (!(await relaySignatureValid(request, env, rawBody))) {
    return errorJson("bad_signature", 403, "Relay signature did not verify.");
  }
  let payload;
  try { payload = JSON.parse(rawBody); } catch { return errorJson("bad_payload", 403, "Relay body is not JSON."); }
  // Only the signed probe is accepted here, and only the probe's type, project
  // and host — never a transaction id or data. Every other shape is refused
  // before any transaction validation, with no business data touched.
  if (payload?.type !== RELAY_PROBE_TYPE) {
    return errorJson("unsupported_relay_type", 403, "Only the relay probe is accepted here.");
  }
  // Compare against this site's configured project and hostname, never values
  // inferred from the probe itself.
  const configuredHost = String(env.SHIPSITE_SITE_DOMAIN ?? RELAY_EXPECTED_HOST).split(",")[0].trim().toLowerCase() || RELAY_EXPECTED_HOST;
  const configuredProject = String(env.SHIPSITE_PROJECT_ID ?? RELAY_EXPECTED_PROJECT).trim() || RELAY_EXPECTED_PROJECT;
  const probeProject = typeof payload.project === "string" ? payload.project : "";
  const probeHost = typeof payload.host === "string" ? payload.host.trim().toLowerCase() : "";
  if (probeProject !== configuredProject || probeHost !== configuredHost) {
    return errorJson("relay_mismatch", 403, "Relay project or host did not match this site.");
  }
  // 204 carries no body, so no probe detail is echoed back.
  return new Response(null, { status: 204, headers: { "X-Shipsite-Relay-Host": configuredHost } });
}

async function payPlan(request, env) {
  const session = await currentSession(env, request);
  const active = await activePlan(env, session);
  return json({
    keysBound: Boolean(stripeKey(env)),
    salesOpen: false,
    tier: active.tier,
    limits: limitsFor(active.tier),
    plans: [
      { id: "free", name: "Free", price_usd: 0, limits: PLAN_LIMITS.free, entitlements: ["unlimited sessions", "all question sets", "camera + text answer"] },
      { id: "pro_monthly", name: "Pro (monthly)", price_usd: 6, limits: PLAN_LIMITS.pro_monthly, entitlements: ["20 saved question sets", "12 months of history", "starred questions"] },
      { id: "pro_annual", name: "Pro (annual)", price_usd: 60, limits: PLAN_LIMITS.pro_annual, entitlements: ["20 saved question sets", "12 months of history", "starred questions"] },
      { id: "prep_pass", name: "Prep Pass (one-time)", price_usd: 12, limits: PLAN_LIMITS.prep_pass, entitlements: ["20 saved question sets", "1 month of history"] },
    ],
  });
}

async function payPortal(request, env) {
  const { session, response } = await requireSession(env, request);
  if (response) return response;
  const key = stripeKey(env);
  if (!key) return errorJson("stripe_not_connected", 503, "Billing portal is not connected yet.");
  const customer = await env.DB.prepare(
    "SELECT stripe_customer_id FROM orders WHERE google_sub = ? AND stripe_customer_id IS NOT NULL LIMIT 1"
  ).bind(session.google_sub).first();
  if (!customer) return errorJson("no_billing", 404, "No billing record for this account yet.");
  const origin = siteOrigin(request, env);
  const { ok, data } = await stripeRequest(key, "billing_portal/sessions", {
    customer: customer.stripe_customer_id, return_url: `${origin}/pricing/`,
  });
  if (!ok || !data?.url) return errorJson("portal_failed", 502, "Billing portal could not be created.");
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

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/api";
  try {
    switch (path) {
      case "/api/auth/config":
        return json({
          sign_in_ready: googleConfigured(env),
          pay_ready: Boolean(stripeKey(env)),
          salesOpen: false,
        });
      case "/api/auth/google/start":
        return googleStart(request, env);
      case "/api/auth/google/callback":
        return googleCallback(request, env);
      case "/api/auth/me": {
        const session = await currentSession(env, request);
        if (!session) return errorJson("not_signed_in", 401, "Not signed in.");
        const active = await activePlan(env, session);
        return json({ email: session.email, tier: active.tier, limits: limitsFor(active.tier), valid_until: active.valid_until ?? null });
      }
      case "/api/auth/logout": {
        const id = getCookie(request, SESSION_COOKIE);
        if (id && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(id).run();
        return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
      }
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
      case "/api/pay/portal":
        return payPortal(request, env);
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
