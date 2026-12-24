// POST /api/pay/relay — the Shipsite relay: a signed probe that a runner
// outside this Worker can use to confirm which project and which public
// host a Worker is actually serving.
//
// Contract:
//   - Only a fresh Stripe-Signature (t=<seconds>,v1=<lowercase hex HMAC-SHA256
//     over `seconds + "." + raw UTF-8 body`) made with OWNER_RELAY_SECRET is
//     accepted, verified against the *raw* body with a constant-time compare.
//     Without the secret every request fails closed (503), whatever else it
//     carries: the route never answers on trust.
//   - One payload is honoured: {"type":"shipsite.relay.probe","project":...,
//     "host":...} with no transaction id and no data. It is handled before
//     any transaction/order validation and it never reads or writes orders or
//     any other business row: it is a handshake, not a grant.
//   - project and host are compared against this site's *configured* values —
//     env.SHIPSITE_PROJECT_ID and the hostname of NEXT_PUBLIC_SITE_URL — never
//     against values the probe itself supplies. A mismatch is 403.
//   - Every other signed payload is answered 404 with no side effect: this
//     site implements no relayed transaction events, so nothing here can
//     fulfil, refund or deny anything.
//
// OWNER_RELAY_SECRET is provisioned as a Worker secret only; it is never a
// wrangler var and never appears in wrangler.toml.

const TIMESTAMP_WINDOW_SECONDS = 300;

/** The site's own HTTPS origin from its declared public site URL, or null
 * when it is not a plain https origin. Hostname only — no scheme. */
export function configuredRelayHost(env) {
  const raw = env.NEXT_PUBLIC_SITE_URL;
  if (typeof raw !== "string" || raw.trim() === "") return null;
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" || url.port) return null;
  return url.hostname.toLowerCase();
}

function configuredProject(env) {
  const raw = env.SHIPSITE_PROJECT_ID;
  return typeof raw === "string" && raw.trim() !== "" ? raw.trim() : null;
}

function constantTimeEqual(a, b) {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}

function decodeHex(value) {
  if (typeof value !== "string" || value.length === 0 || value.length % 2 !== 0) return null;
  if (!/^[0-9a-fA-F]+$/.test(value)) return null;
  const bytes = new Uint8Array(value.length / 2);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

/** Raw-body Stripe-Signature verification: `t=<seconds>,v1=<hex>` (one or more
 * v1 values), signed over `${t}.${rawBody}`. Returns the timestamp or null. */
export async function verifyRelaySignature(header, rawBody, secret, nowMs = Date.now()) {
  if (typeof header !== "string" || header.trim() === "") return null;
  const parts = new Map();
  for (const pair of header.split(",")) {
    const index = pair.indexOf("=");
    if (index < 1) continue;
    const key = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (!parts.has(key)) parts.set(key, []);
    parts.get(key).push(value);
  }
  const timestampRaw = parts.get("t")?.[0];
  const signatures = parts.get("v1") ?? [];
  if (!timestampRaw || !/^\d{1,15}$/.test(timestampRaw)) return null;
  const timestamp = Number(timestampRaw);
  const age = Math.floor(nowMs / 1000) - timestamp;
  // Freshness first: an old signature is refused before any crypto work on
  // the payload it would have covered.
  if (age < 0 || age > TIMESTAMP_WINDOW_SECONDS) return null;

  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const expectedBytes = new Uint8Array(await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode(`${timestampRaw}.${rawBody}`),
  ));
  const expected = [...expectedBytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  let matched = false;
  for (const candidate of signatures) {
    const bytes = decodeHex(candidate);
    // Constant-time compare of the decoded digest; a malformed hex value
    // still costs the compare so the branch cannot be timed.
    const theirs = bytes ? [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") : "";
    if (constantTimeEqual(theirs.toLowerCase(), expected)) matched = true;
  }
  return matched ? timestamp : null;
}

function relayResponse(status, headers = {}) {
  return new Response(null, { status, headers: { "cache-control": "no-store", ...headers } });
}

/**
 * Handle POST /api/pay/relay. Never touches env.DB.
 * 503 no secret · 400 missing/malformed signature · 403 stale signature ·
 * 401 bad signature · 403 project or host mismatch · 204 a fresh, matching probe.
 */
export async function payRelay(request, env) {
  const secret = typeof env.OWNER_RELAY_SECRET === "string" && env.OWNER_RELAY_SECRET !== ""
    ? env.OWNER_RELAY_SECRET
    : null;
  // Fail closed: without the signing key the route answers and grants nothing.
  if (!secret) return relayResponse(503, { "X-Shipsite-Relay": "secret_missing" });

  const header = request.headers.get("Stripe-Signature");
  if (!header) return relayResponse(400, { "X-Shipsite-Relay": "signature_missing" });
  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return relayResponse(400, { "X-Shipsite-Relay": "body_unreadable" });
  }

  const timestamp = await verifyRelaySignature(header, rawBody, secret);
  if (timestamp === null) {
    // Distinguish "signed with something else" from "signed, but not fresh":
    // a present v1 that is not fresh is 403, an absent/unparsable one is 400,
    // a present but non-matching one is 401.
    const hasSignature = /(?:^|,)\s*v1\s*=/i.test(header);
    const timestampValid = /(?:^|,)\s*t\s*=\s*\d{1,15}\s*(?:,|$)/i.test(header);
    if (!hasSignature) return relayResponse(400, { "X-Shipsite-Relay": "signature_missing" });
    if (!timestampValid) return relayResponse(403, { "X-Shipsite-Relay": "signature_stale" });
    return relayResponse(401, { "X-Shipsite-Relay": "signature_mismatch" });
  }

  // Fresh signature. Only the probe payload is honoured, handled before any
  // transaction validation; anything else is answered without side effects.
  let payload = null;
  try { payload = JSON.parse(rawBody); } catch { payload = null; }
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      payload.type !== "shipsite.relay.probe" || "id" in payload || "data" in payload) {
    return relayResponse(404, { "X-Shipsite-Relay": "unsupported" });
  }

  // Compare against the configured values, never against what the probe says.
  const project = configuredProject(env);
  const host = configuredRelayHost(env);
  const projectOk = project !== null && typeof payload.project === "string" && constantTimeEqual(payload.project, project);
  const hostOk = host !== null && typeof payload.host === "string" && constantTimeEqual(payload.host.toLowerCase(), host);
  if (!projectOk || !hostOk) return relayResponse(403, { "X-Shipsite-Relay": "mismatch" });

  return relayResponse(204, { "X-Shipsite-Relay-Host": host });
}
