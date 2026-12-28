// Mock payment provider installed by the offline harness (no network, no spawn).
// The harness runs as its own process, so every Stripe-shaped call is also
// appended to a file the test process can read.
import { appendFile } from "node:fs/promises";

const CALLS_FILE = new URL("./offline-mock-calls.json", import.meta.url);
export const calls = [];

const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  if (target.includes("api.stripe.com")) {
    const entry = { url: target, body: String(init.body ?? "") };
    calls.push(entry);
    try { await appendFile(CALLS_FILE, JSON.stringify(entry) + "\n", "utf8"); } catch {}
    if (target.includes("/v1/checkout/sessions")) {
      // Echo the amount the price id maps to in the approved pricing contract,
      // so the route's amount check behaves like the real provider's.
      const amounts = {
        price_test_pro_monthly: 600,
        price_test_pro_annual: 6000,
        price_test_prep_pass: 1200,
      };
      const price = /line_items%5B0%5D%5Bprice%5D=([^&]+)|line_items[0][price]=([^&]+)/.exec(String(init.body ?? ""));
      const amount = amounts[price?.[1] ?? price?.[2] ?? ""] ?? 0;
      return new Response(JSON.stringify({
        id: "cs_test_offline_1",
        object: "checkout.session",
        url: "https://stripe.test/pay/cs_test_offline_1",
        amount_total: amount,
        currency: "usd",
        metadata: {},
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({ id: "pi_test_offline_1" }), {
      status: 200, headers: { "content-type": "application/json" },
    });
  }
  return originalFetch(url, init);
};
