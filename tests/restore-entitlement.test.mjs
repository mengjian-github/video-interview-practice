// Offline fixture test: a guest who paid with their email recovers the same
// entitlement after signing in on another device (restorePaidOrdersForEmail).
// No network, no provider, no real order rows — plain in-memory fixtures.
import test from "node:test";
import assert from "node:assert/strict";
import { restorePaidOrdersForEmail } from "../backend/payments.mjs";

function memoryDb(seedOrders, seedEntitlements) {
  const orders = [...seedOrders];
  const entitlements = [...seedEntitlements];
  const update = (table, set, where) => {
    const rows = table === "orders" ? orders : entitlements;
    for (const row of rows) if (where(row)) Object.assign(row, set);
  };
  return {
    _orders: orders,
    _entitlements: entitlements,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async all() {
              if (/FROM orders o JOIN entitlements e/.test(sql)) {
                const email = args[0];
                const results = [];
                for (const o of orders) {
                  if (String(o.buyer_email).toLowerCase() !== email) continue;
                  if (!["paid", "settled", "granted", "active"].includes(o.status)) continue;
                  const e = entitlements.find((e) => e.order_id === o.order_id);
                  if (e) results.push({ order_id: o.order_id, plan: e.plan, ent_user_sub: e.user_sub });
                }
                return { results };
              }
              return { results: [] };
            },
            async run() {
              if (/UPDATE entitlements SET user_sub/.test(sql)) {
                const [sub, , orderId, notSub] = args;
                update("entitlements", { user_sub: sub, updated_at: Date.now() },
                  (r) => r.order_id === orderId && r.user_sub !== notSub);
              } else if (/UPDATE orders SET buyer_sub/.test(sql)) {
                const [sub, , orderId] = args;
                update("orders", { buyer_sub: sub, updated_at: Date.now() }, (r) => r.order_id === orderId);
              }
              return {};
            },
          };
        },
      };
    },
  };
}

const PAID = [{ order_id: "ord_test_1", buyer_email: "Guest@Example.com", status: "paid", buyer_sub: null }];
const ENT = [{ order_id: "ord_test_1", plan: "pro", user_sub: "guest-device-sub-1" }];

test("paid guest email matches a new verified sign-in and restores the same entitlement", async () => {
  const db = memoryDb(PAID, ENT);
  const result = await restorePaidOrdersForEmail({ DB: db }, { buyerEmail: "guest@example.com", userSub: "google-sub-other-device" });
  assert.equal(result.restored, 1);
  assert.deepEqual(result.plans, ["pro"]);
  assert.equal(db._entitlements[0].user_sub, "google-sub-other-device");
  assert.equal(db._orders[0].buyer_sub, "google-sub-other-device");
});

test("second restore on the same device is a no-op (already bound)", async () => {
  const db = memoryDb(PAID, ENT);
  await restorePaidOrdersForEmail({ DB: db }, { buyerEmail: "guest@example.com", userSub: "google-sub-other-device" });
  const again = await restorePaidOrdersForEmail({ DB: db }, { buyerEmail: "guest@example.com", userSub: "google-sub-other-device" });
  assert.equal(again.restored, 0);
});

test("unpaid, unmatched or input-less calls restore nothing", async () => {
  const db = memoryDb([{ order_id: "o2", buyer_email: "other@x.com", status: "pending" }], [{ order_id: "o2", plan: "pro", user_sub: "s1" }]);
  const unmatched = await restorePaidOrdersForEmail({ DB: db }, { buyerEmail: "guest@example.com", userSub: "s2" });
  assert.equal(unmatched.restored, 0);
  const noInput = await restorePaidOrdersForEmail({ DB: db }, {});
  assert.deepEqual(noInput, { restored: 0, plans: [] });
});
