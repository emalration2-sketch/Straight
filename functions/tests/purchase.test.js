import { test } from "node:test";
import assert from "node:assert/strict";
import { appleAccountToken, playAccountTag } from "../src/billing.js";
import { storeCheckCall, storePurchaseCall } from "../src/purchase.js";
import { makeChain, makeJws } from "../../tools/pay-test/appleCert.mjs";
import { appleReceipt, appleTx, buyApple, buyPlay, call, chain, ENV, pid, playReceipt, reason, rig, T0 } from "./helpers.js";

test("Play: pays out once, consumes, and creates a wallet the client rules accept", async () => {
  const r = rig();
  const a = await buyPlay(r, "u1", 605, "GPA.1");
  assert.equal(a.coins, 605);
  assert.equal(a.replay, false);
  const w = r.wallet("u1");
  assert.deepEqual([w.coins, w.paid, w.items, w.membershipUntil, w.attendDay, w.streak], [605, 605, [], 0, 0, 0]);
  assert.deepEqual(r.google.consumed, ["playtoken-GPA.1"]);
  const b = await buyPlay(r, "u1", 605, "GPA.1", { consumptionState: 1 });
  assert.equal(b.replay, true);
  assert.equal(r.wallet("u1").coins, 605);
  const tx = r.tx("play", "GPA.1");
  assert.deepEqual([tx.uid, tx.given, tx.state, tx.product], ["u1", 605, "granted", pid(605)]);
});
test("keeps everything else in an existing wallet", async () => {
  const r = rig();
  r.store.put("wallets/u1", { coins: 40, items: ["theme:neon"], membershipUntil: 9, attendDay: 20800, streak: 3, claimed: ["first:win1"], missionDay: 20800, missionDone: [1] });
  await buyPlay(r, "u1", 110, "A");
  const w = r.wallet("u1");
  assert.equal(w.coins, 150);
  assert.equal(w.paid, 110);
  assert.deepEqual([w.items, w.streak, w.claimed, w.missionDone], [["theme:neon"], 3, ["first:win1"], [1]]);
});
test("two copies of the same receipt at once pay out once", async () => {
  const r = rig();
  const inp = playReceipt(r, "u1", 110, "A");
  const out = await Promise.all([1, 2, 3].map(() => storePurchaseCall(r.deps, call("u1", inp))));
  assert.equal(out.filter((o) => !o.replay).length, 1);
  assert.equal(r.wallet("u1").coins, 110);
});
test("Play: refuses what should not be paid out", async () => {
  const cases = {
    pending: [{ purchaseState: 2 }, "store_pending"], cancelled: [{ purchaseState: 1 }, "store_fail"],
    "another account": [{ obfuscatedExternalAccountId: playAccountTag("u2") }, "store_fail"],
    "another product": [{ productId: pid(6875) }, "store_fail"], "test purchase": [{ purchaseType: 0 }, "store_fail"],
    "two at once": [{ quantity: 2 }, "store_fail"], "no order id": [{ orderId: "" }, "store_fail"],
    "already consumed elsewhere": [{ consumptionState: 1 }, "store_used"],
  };
  for (const [name, [over, why]] of Object.entries(cases)) {
    const r = rig();
    assert.equal(await reason(buyPlay(r, "u1", 110, "A", over)), why, name);
    assert.equal(r.store.docs.size, 0, name);
  }
});
test("Play: a missing account tag is accepted, but still only once", async () => {
  const r = rig();
  await buyPlay(r, "u1", 110, "A", { obfuscatedExternalAccountId: undefined });
  assert.equal(r.wallet("u1").coins, 110);
  assert.equal(await reason(buyPlay(r, "u2", 110, "A", { obfuscatedExternalAccountId: undefined, consumptionState: 1 })), "store_used");
  assert.equal(r.wallet("u2"), null);
});
test("test purchases only with the switch", async () => {
  const r = rig({ ...ENV, PLAY_TEST: "on", APPLE_SANDBOX: "on" });
  await buyPlay(r, "u1", 110, "A", { purchaseType: 0 });
  await buyApple(r, "u1", 110, "1", { environment: "Sandbox" });
  assert.equal(r.wallet("u1").coins, 220);
  assert.equal(r.tx("play", "A").test, true);
});
test("Apple: pays out a valid transaction, refuses the rest", async () => {
  const r = rig();
  assert.equal((await buyApple(r, "u1", 1265, "2000")).coins, 1265);
  const bad = {
    bundle: { bundleId: "x" }, product: { productId: pid(110) }, env: { environment: "Sandbox" }, type: { type: "Auto-Renewable Subscription" },
    quantity: { quantity: 3 }, account: { appAccountToken: appleAccountToken("u2") }, noTag: { appAccountToken: undefined },
  };
  for (const [k, over] of Object.entries(bad)) assert.equal(await reason(buyApple(r, "u1", 1265, "3000", over)), "store_fail", k);
  assert.equal(await reason(buyApple(r, "u1", 1265, "3001", { revocationDate: T0 })), "store_used", "refunded");
  const other = makeChain(T0);
  const forged = { store: "apple", productId: pid(6875), token: makeJws(other.certs, appleTx("u1", 6875, "4000")) };
  assert.equal(await reason(storePurchaseCall(r.deps, call("u1", forged))), "store_fail", "another root");
  const swapped = appleReceipt("u1", 110, "5000");
  const [h, , s] = swapped.token.split(".");
  swapped.token = `${h}.${Buffer.from(JSON.stringify(appleTx("u1", 110, "5001"))).toString("base64url")}.${s}`;
  assert.equal(await reason(storePurchaseCall(r.deps, call("u1", swapped))), "store_fail", "edited body");
  const wrongKey = { store: "apple", productId: pid(110), token: makeJws(chain.certs, appleTx("u1", 110, "6000"), { key: other.certs[0].key }) };
  assert.equal(await reason(storePurchaseCall(r.deps, call("u1", wrongKey))), "store_fail", "wrong key");
  assert.equal(r.wallet("u1").coins, 1265);
});
test("sign-in, input and the main switch", async () => {
  const r = rig();
  const ok = playReceipt(r, "u1", 110, "A");
  assert.equal(await reason(storePurchaseCall(r.deps, call(undefined, ok))), "login");
  assert.equal(await reason(storePurchaseCall(r.deps, call("u1", ok, "anonymous"))), "login");
  for (const bad of [null, {}, { ...ok, coins: 9999 }, { ...ok, store: "web" }, { ...ok, productId: "straight.coins_1" }, { ...ok, productId: "toString" }, { ...ok, token: "../../x/y/z/1" }, { ...ok, token: 5 }]) {
    assert.equal(await reason(storePurchaseCall(r.deps, call("u1", bad))), "input", JSON.stringify(bad));
  }
  for (const env of [{}, { ...ENV, PAY_STORE: "true" }, { ...ENV, PLAY_PACKAGE: "" }]) {
    const off = rig(env);
    assert.equal(await reason(storePurchaseCall(off.deps, call("u1", ok))), "pay_off");
    assert.equal(await reason(storeCheckCall(off.deps, call("u1", { store: "play" }))), "pay_off");
    assert.equal(off.google.calls, 0);
  }
  assert.deepEqual(await storeCheckCall(r.deps, call("u1", { store: "play" })), { ok: true });
  assert.equal(await reason(storeCheckCall(r.deps, call("u1", { store: "toss" }))), "input");
});
test("a store outage or missing console access is retryable and pays out later", async () => {
  const r = rig();
  const inp = playReceipt(r, "u1", 110, "A");
  for (const status of [500, 429, 401, 403]) {
    r.google.status = status;
    assert.equal(await reason(storePurchaseCall(r.deps, call("u1", inp))), "unavailable", `${status}`);
  }
  r.google.status = 404;
  assert.equal(await reason(storePurchaseCall(r.deps, call("u1", inp))), "store_fail");
  r.google.status = 0;
  r.google.consumeFails = true;
  assert.equal((await storePurchaseCall(r.deps, call("u1", inp))).replay, false);
  r.google.consumeFails = false;
  assert.equal((await storePurchaseCall(r.deps, call("u1", inp))).replay, true);
  assert.deepEqual(r.google.consumed, ["playtoken-A"]);
  assert.equal(r.wallet("u1").coins, 110);
});
