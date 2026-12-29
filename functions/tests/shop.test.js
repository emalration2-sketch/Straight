import assert from "node:assert/strict";
import { test } from "node:test";
import { SHOP_SETS, setById } from "../src/sets.js";
import { shopCall } from "../src/shop.js";
import { call, DAY, reason, rig, T0 } from "./helpers.js";

const ALL = SHOP_SETS.flatMap((s) => s.parts);
/** Dice that always take the first of what is left, or the numbers given. */
function shop(coins = 1000, more = {}) {
  const r = rig(), rolls = [];
  r.deps.dice = (n) => (rolls.length ? rolls.shift() : 0) % n;
  r.store.put("wallets/u1", { coins, items: [], membershipUntil: 0, attendDay: 1, streak: 1, ...more });
  const ask = (data, uid = "u1") => shopCall(r.deps, call(uid, data));
  return { r, rolls, ask, draw: (free = false) => ask({ act: "draw", free }), pick: (id, i = 0) => ask({ act: "pick", id, i }), buy: (id, price) => ask({ act: "bundle", id, price }), box: () => r.store.peek("boxes/u1"), wallet: () => r.wallet("u1") };
}
test("a draw is paid once, waits for its pick and gives one card", async () => {
  const s = shop(200, { paid: 180 });
  const a = await s.draw();
  assert.deepEqual([a.wallet.coins, a.wallet.paid, a.box.open.cards, a.box.open.left, a.box.open.by], [50, 50, ALL.slice(0, 3), 96, "coins"]);
  assert.deepEqual((await s.draw()).box, a.box, "asked again: the same cards, nothing to pay");
  assert.equal(s.wallet().coins, 50);
  const id = a.box.open.id;
  assert.equal(await reason(s.pick("other")), "no_draw");
  for (const i of [3, -1, 0.5, "0", null]) assert.equal(await reason(s.pick(id, i)), "input", String(i));
  const b = await s.pick(id, 1);
  assert.deepEqual([b.got, b.wallet.items, b.box.open], [ALL[1], [ALL[1]], null]);
  assert.deepEqual((await s.pick(id, 2)).got, ALL[1], "picked already");
  assert.deepEqual(s.wallet().items, [ALL[1]]);
  const log = s.r.store.peek(`draws/${id}`);
  assert.deepEqual([log.uid, log.cards, log.got, log.left, log.by], ["u1", ALL.slice(0, 3), ALL[1], 96, "coins"]);
  assert.ok(log.expireAt > T0 + 5 * 365 * DAY);
  assert.equal(await reason(s.draw()), "coins");
  assert.equal(s.box().open, null);
});
test("what the player has never comes, wherever it is from", async () => {
  const have = ["avatar:tiger", "pattern:tiger", "avatar:hawk", "pattern:framecut"], s = shop(9999, { items: [have[1]] });
  s.r.store.put("users/u1/mail/a", { reward: "avatar:이거타" });
  s.r.store.put("users/u1/mail/b", { reward: "coins:5" });
  s.r.store.put("users/u1/mail/c", { reward: "pattern:framecut" });
  s.r.store.put("entitlements/u1", { items: ["avatar:hawk"] });
  const { box } = await s.draw();
  assert.deepEqual([box.open.left, box.open.cards], [92, ["border:tiger", "border:bolt", "avatar:rabbit"]]);
});
test("no card twice, and fewer cards when fewer are left", async () => {
  const s = shop(9999, { items: ALL.slice(0, 94) });
  s.rolls.push(1, 0);
  const a = await s.draw();
  assert.deepEqual(a.box.open.cards, [ALL[95], ALL[94]]);
  assert.equal(await reason(s.pick(a.box.open.id, 2)), "input");
  await s.pick(a.box.open.id, 0);
  await s.pick((await s.draw()).box.open.id, 0);
  assert.equal(s.wallet().items.length, 96);
  assert.equal(await reason(s.draw()), "all_owned");
  assert.equal(s.wallet().coins, 9999 - 300);
});
test("everything left has the same chance", async () => {
  const s = shop(1), seen = {}, real = (await import("node:crypto")).randomInt;
  s.r.deps.dice = (n) => real(n);
  const items = ALL.slice(0, 90), n = 3000;
  for (let i = 0; i < n; i++) {
    s.r.store.put("wallets/u1", { coins: 150, items }); s.r.store.docs.delete("boxes/u1");
    for (const c of (await s.draw()).box.open.cards) seen[c] = (seen[c] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(seen).sort(), ALL.slice(90).sort());
  for (const c of Object.keys(seen)) assert.ok(Math.abs(seen[c] / n - .5) < .06, `${c} ${seen[c] / n}`);   // 3 of 6
});
test("membership draws: two for 30 days, what they give stays", async () => {
  const s = shop(0, { membershipUntil: T0 + 30 * DAY });
  assert.equal(await reason(s.draw()), "coins");
  for (let i = 0; i < 2; i++) { const d = await s.draw(true); assert.deepEqual([d.box.open.by, d.wallet.coins], ["free", 0]); await s.pick(d.box.open.id); }
  assert.equal(await reason(s.draw(true)), "no_draw");
  assert.deepEqual(s.box().free, { until: T0 + 30 * DAY, used: 2 });
  s.r.store.put("wallets/u1", { ...s.wallet(), membershipUntil: T0 + 60 * DAY });
  assert.equal(await reason(s.draw(true)), "no_draw", "extending gives nothing now");
  s.r.tick(31 * DAY);
  await s.pick((await s.draw(true)).box.open.id);
  assert.deepEqual(s.box().free, { until: T0 + 60 * DAY, used: 1 });
  s.r.tick(60 * DAY);
  assert.equal(await reason(s.draw(true)), "no_draw", "membership over");
  assert.equal(s.wallet().items.length, 3);
});
test("a membership from the console works without a wallet", async () => {
  const s = shop();
  s.r.store.put("entitlements/u2", { membershipUntil: T0 + DAY });
  const d = await s.ask({ act: "draw", free: true }, "u2");
  const p = await s.ask({ act: "pick", id: d.box.open.id, i: 0 }, "u2");
  assert.deepEqual([p.wallet.coins, p.wallet.items], [0, [ALL[0]]]);
  assert.equal(await reason(s.ask({ act: "draw", free: false }, "u3")), "coins", "no wallet");
});
test("a bundle costs less for every part that is there", async () => {
  const s = shop(1000), id = "shrimp", parts = setById(id).parts;   // on sale at T0
  assert.equal(await reason(s.buy("tiger", 390)), "off_sale", "another month's");
  assert.equal(await reason(s.buy("peacock", 390)), "off_sale", "membership only");
  assert.deepEqual([await reason(s.buy(id, 270)), await reason(s.buy(id, 391)), await reason(s.buy(id, "390"))], ["off_sale", "off_sale", "off_sale"], "not at that price");
  assert.deepEqual([(await s.buy(id, 390)).wallet.items, s.wallet().coins, s.wallet().lastBuy], [parts, 610, "bundle:shrimp"]);
  assert.equal(await reason(s.buy(id, 30)), "all_owned");
  s.r.store.put("wallets/u1", { coins: 200, paid: 100, items: ["pattern:spider", "border:shell"], membershipUntil: 0 });
  assert.equal(await reason(s.buy("spider", 390)), "coins", "it costs less than the player saw: 270, not 390");
  assert.equal(await reason(s.buy("spider", 270)), "coins");
  assert.equal(await reason(s.buy("spider", 260)), "off_sale", "the player saw less than it costs");
  s.r.store.put("wallets/u1", { ...s.wallet(), items: ["pattern:spider", "border:spider", "border:shell"] });
  const w = (await s.buy("spider", 150)).wallet;
  assert.deepEqual([w.coins, w.paid, w.items.slice(-1)], [50, 50, ["avatar:spider"]]);
});
test("one thing at a time: an open draw comes first", async () => {
  const s = shop(1000), { box } = await s.draw();
  assert.equal(await reason(s.buy("shrimp", 390)), "open_draw");
  await s.pick(box.open.id);
  assert.equal(await reason(s.buy("shrimp", 390)), "ok");
});
test("two phones at once pay once", async () => {
  const s = shop(150), [a, b] = await Promise.all([s.draw(), s.draw()]);
  assert.deepEqual([a.box.open.id, s.wallet().coins], [b.box.open.id, 0]);
  const got = await Promise.all([s.pick(a.box.open.id, 0), s.pick(a.box.open.id, 1)]);
  assert.deepEqual([got[0].got === got[1].got, s.wallet().items.length], [true, 1]);
});
test("only signed-in players, only these questions", async () => {
  const s = shop();
  assert.equal(await reason(shopCall(s.r.deps, call("u1", { act: "draw", free: false }, "anonymous"))), "login");
  for (const d of [null, {}, { act: "draw" }, { act: "draw", free: 1 }, { act: "toString" }, { act: "draw", free: false, price: 0, more: 1 }, { act: "bundle", id: "shrimp" }, { act: "pick", id: "x" }]) assert.equal(await reason(s.ask(d)), "input", JSON.stringify(d));
});
