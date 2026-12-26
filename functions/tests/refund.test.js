import { test } from "node:test";
import assert from "node:assert/strict";
import { appleNotifyRun, playNotifyRun, refundTx, reverseTx, voidPollRun } from "../src/refund.js";
import { RATIO_FULL } from "../src/coins.js";
import { BUNDLE, buyApple, buyPlay, DAY, ENV, notice, PKG, reason, rig, T0 } from "./helpers.js";

const rtdn = (orderId, refundType = 1, over = {}) => Buffer.from(JSON.stringify({ packageName: PKG, voidedPurchaseNotification: { orderId, productType: 2, refundType, ...over } })).toString("base64");

test("unused pack: all of it comes back, free coins stay", async () => {
  const r = rig();
  await buyPlay(r, "u1", 110, "A");
  r.earn("u1", 40);
  assert.equal(await refundTx(r.deps, "play", "A", RATIO_FULL), "clawed");
  assert.deepEqual([r.wallet("u1").coins, r.wallet("u1").paid], [40, 0]);
  assert.equal(await refundTx(r.deps, "play", "A", RATIO_FULL), "same");
  assert.equal(r.wallet("u1").coins, 40);
  assert.equal(r.short("play", "A"), null);
  assert.equal(await reason(buyPlay(r, "u1", 110, "A")), "store_used");
});
test("spent coins: free ones go first, the rest is recorded as short, later free coins are not taken", async () => {
  const r = rig();
  await buyPlay(r, "u1", 345, "A");
  r.earn("u1", 40);
  r.spend("u1", 330);          // 40 free + 290 bought
  assert.deepEqual([r.wallet("u1").coins, r.wallet("u1").paid], [55, 55]);
  r.earn("u1", 30);
  await refundTx(r.deps, "play", "A", RATIO_FULL);
  assert.deepEqual([r.wallet("u1").coins, r.wallet("u1").paid], [30, 0]);
  const s = r.short("play", "A");
  assert.deepEqual([s.short, s.uid, s.gone, s.closed], [290, "u1", false, false]);
});
test("another purchase is never touched, whichever is refunded", async () => {
  for (const [order, coins, short] of [["A", 605, 250], ["B", 95, 0]]) {
    const r = rig();
    await buyPlay(r, "u1", 345, "A");
    r.tick(1000);
    await buyPlay(r, "u1", 605, "B");
    r.spend("u1", 250);        // all from A, the older one: A 95 left, B 605 left
    await refundTx(r.deps, "play", order, RATIO_FULL);
    assert.deepEqual([r.wallet("u1").coins, r.wallet("u1").paid], [coins, coins], order);
    assert.equal(r.short("play", order)?.short ?? 0, short, order);
  }
});
test("partial refunds add up and never exceed the pack", async () => {
  const r = rig();
  await buyPlay(r, "u1", 110, "A");
  await refundTx(r.deps, "play", "A", 50000);
  assert.equal(r.wallet("u1").coins, 55);
  assert.equal(await refundTx(r.deps, "play", "A", 30000), "same");
  await refundTx(r.deps, "play", "A", 75000);
  assert.equal(r.wallet("u1").coins, 28);
  await refundTx(r.deps, "play", "A", RATIO_FULL);
  assert.equal(r.wallet("u1").coins, 0);
  assert.equal(r.tx("play", "A").clawed, 110);
});
test("a refund before the purchase arrives", async () => {
  const r = rig();
  assert.equal(await refundTx(r.deps, "play", "A", RATIO_FULL), "early");
  assert.equal(await reason(buyPlay(r, "u1", 110, "A")), "store_used");
  assert.equal(r.wallet("u1"), null);
  await refundTx(r.deps, "play", "B", 50000);
  await buyPlay(r, "u1", 110, "B");
  assert.deepEqual([r.wallet("u1").coins, r.wallet("u1").paid], [55, 55]);
});
test("deleted account: nothing is recreated, the shortage is recorded", async () => {
  const r = rig();
  await buyPlay(r, "u1", 110, "A");
  r.store.docs.delete("wallets/u1");
  await refundTx(r.deps, "play", "A", RATIO_FULL);
  assert.equal(r.wallet("u1"), null);
  assert.deepEqual([r.short("play", "A").short, r.short("play", "A").gone], [110, true]);
});
test("Apple: refund, reversal, and late or repeated notices", async () => {
  const r = rig();
  await buyApple(r, "u1", 110, "9");
  r.spend("u1", 30);
  const run = (b) => appleNotifyRun(r.deps, b);
  assert.deepEqual(await run(notice("REFUND", "9", T0 + 10)), { status: 200, note: "clawed" });
  assert.deepEqual([r.wallet("u1").coins, r.short("apple", "9").short], [0, 30]);
  assert.equal((await run(notice("REFUND", "9", T0 + 10))).note, "same");
  assert.equal((await run(notice("REFUND_REVERSED", "9", T0 + 20))).note, "back");
  assert.deepEqual([r.wallet("u1").coins, r.wallet("u1").paid, r.short("apple", "9").closed], [80, 80, true]);
  assert.equal((await run(notice("REFUND", "9", T0 + 15))).note, "stale");
  assert.equal(r.wallet("u1").coins, 80);
  assert.equal((await run(notice("REFUND", "9", T0 + 30, { revocationPercentage: 50000 }))).note, "clawed");
  assert.equal(r.wallet("u1").coins, 25);
});
test("Apple: refuses forged notices, skips others, asks again while off", async () => {
  const r = rig();
  await buyApple(r, "u1", 110, "9");
  assert.equal((await appleNotifyRun(r.deps, { signedPayload: "a.b.c" })).status, 400);
  assert.equal((await appleNotifyRun(r.deps, null)).status, 400);
  assert.equal((await appleNotifyRun(r.deps, notice("REFUND", "9", T0, { bundleId: "x" }))).status, 400);
  assert.equal((await appleNotifyRun(r.deps, notice("REFUND", "9", T0, {}, { bundleId: "x" }))).status, 400);
  assert.equal((await appleNotifyRun(r.deps, notice("DID_RENEW", "9", T0))).note, "skip");
  assert.equal((await appleNotifyRun(r.deps, notice("REFUND", "9", T0, {}, { environment: "Sandbox" }))).note, "skip");
  assert.equal(r.wallet("u1").coins, 110);
  assert.equal((await appleNotifyRun({ ...r.deps, env: { APPLE_BUNDLE_ID: BUNDLE } }, notice("REFUND", "9", T0))).status, 503);
});
test("reversal of something never seen makes an older refund stale", async () => {
  const r = rig();
  await reverseTx(r.deps, "apple", "7", T0 + 50);
  assert.equal(await refundTx(r.deps, "apple", "7", RATIO_FULL, T0 + 40), "stale");
  await buyApple(r, "u1", 110, "7");
  assert.equal(r.wallet("u1").coins, 110);
});
test("Play notices", async () => {
  const r = rig();
  await buyPlay(r, "u1", 110, "A");
  assert.equal(await playNotifyRun(r.deps, rtdn("A", 1, { productType: 1 }), T0), "skip");
  assert.equal(await playNotifyRun(r.deps, "%%%", T0), "skip");
  assert.equal(await playNotifyRun(r.deps, rtdn("A"), T0 - 2 * DAY), "old");
  assert.equal(await playNotifyRun({ ...r.deps, env: {} }, rtdn("A"), T0), "off");
  r.google.orders.set("A", { state: "PARTIALLY_REFUNDED", total: { currencyCode: "KRW", units: "1100" }, orderHistory: { partialRefundEvents: [{ state: "PROCESSED_SUCCESSFULLY", refundDetails: { total: { currencyCode: "KRW", units: "550" } } }, { state: "PENDING", refundDetails: { total: { currencyCode: "KRW", units: "550" } } }] } });
  assert.equal(await playNotifyRun(r.deps, rtdn("A", 2), T0), "clawed");
  assert.equal(r.wallet("u1").coins, 55);
  assert.equal(await playNotifyRun(r.deps, rtdn("A"), T0), "clawed");
  assert.equal(r.wallet("u1").coins, 0);
});
test("daily check: voided list, partial refunds, and one failure doesn't stop the rest", async () => {
  const r = rig();
  await buyPlay(r, "u1", 110, "A");
  await buyPlay(r, "u2", 110, "B");
  await buyPlay(r, "u3", 110, "C");
  r.google.voided = ["A"];
  r.google.orders.set("A", {});
  r.google.orders.set("B", { state: "REFUNDED" });   // C: order lookup fails
  const n = await voidPollRun(r.deps);
  assert.deepEqual([n.voided, n.checked, n.clawed, n.failed], [1, 2, 2, 1]);
  assert.deepEqual([r.wallet("u1").coins, r.wallet("u2").coins, r.wallet("u3").coins], [0, 0, 110]);
  assert.equal(await voidPollRun({ ...r.deps, env: { ...ENV, PAY_STORE: "off" } }), "off");
});
