// Mock payment provider installed by the offline harness (no network, no spawn).
export const calls = [];

const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  if (target.includes("api.stripe.com")) {
    calls.push({ url: target, body: String(init.body ?? "") });
    if (target.includes("/v1/checkout/sessions")) {
      return new Response(JSON.stringify({
        id: "cs_test_offline_1",
        object: "checkout.session",
        url: "https://stripe.test/pay/cs_test_offline_1",
        amount_total: 0,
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
