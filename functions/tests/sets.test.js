import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BUNDLES, bundlePrice, bundlesAt, drawsLeft, MEMBER_SETS, memberMonth, partsLeft, setById, setOf, SETS, SHOP_SETS, useDraw } from "../src/sets.js";
import { DAY, T0 } from "./helpers.js";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8").split("\n");
/** { "avatar:hawk": "paid" … } what the presets of the page say */
function presets() {
  const out = {};
  for (const l of html) {
    const kind = l.startsWith("  { art:") ? "avatar" : /cls:"border-/.test(l) ? "border" : null, name = /name:"([^"]+)"/.exec(l)?.[1], id = /[ ,{]id:"([^"]+)"/.exec(l)?.[1];
    if (kind) out[`${kind}:${id ?? name}`] = /month:\d/.test(l) ? "month" : l.includes("paid:true") ? "paid" : l.includes("member:true") ? "member" : "free";
  }
  const from = html.findIndex((l) => l.startsWith("var CARD_BACK_PRESETS")), to = html.findIndex((l, i) => i > from && l.startsWith("];"));
  for (const l of html.slice(from + 1, to)) {
    const id = /id:"([^"]+)"/.exec(l)?.[1];
    if (id) out[`pattern:${id}`] = /month:\d/.test(l) ? "month" : l.includes("paid:true") ? "paid" : l.includes("member:true") ? "member" : "free";
  }
  return out;
}
test("everything that is sold is a part of one set, and the page has it", () => {
  const page = presets(), shop = SHOP_SETS.flatMap((s) => s.parts), member = MEMBER_SETS.flatMap((s) => s.parts);
  assert.equal(shop.length, 96);
  assert.equal(new Set([...shop, ...member]).size, shop.length + member.length, "no part twice");
  assert.equal(new Set(SETS.map((s) => s.id)).size, SETS.length);
  const having = (how) => Object.keys(page).filter((k) => page[k] === how).sort();
  assert.deepEqual(having("paid"), [...shop].sort());
  assert.deepEqual(having("member"), [...member].sort());
  assert.equal(setOf("pattern:framecut"), setById("hawk"));
  assert.equal(setOf("avatar:독한놈").id, "scorpion");
  assert.equal(setOf("pattern:none"), null);
});
test("three bundles a month, every set once before one comes back", () => {
  const month = (i) => bundlesAt(Date.UTC(2027, i, 10)).map((s) => s.id), ids = [];
  for (let i = 0; i < 11; i++) ids.push(...month(i));
  assert.equal(new Set(ids.slice(0, 32)).size, 32);
  assert.equal(ids[32], ids[0]);
  assert.equal(month(0).length, BUNDLES);
  const turn = Date.UTC(2027, 1, 1) - 9 * 3600000;   // midnight in Korea
  assert.deepEqual([bundlesAt(turn - 1).map((s) => s.id), bundlesAt(turn).map((s) => s.id)], [month(0), month(1)]);
  assert.deepEqual(bundlesAt(T0).map((s) => s.id), ["shrimp", "spider", "turtle"], "before the first month too");
});
test("prices", () => {
  const s = setById("hawk"), [a, b, c] = s.parts;
  assert.deepEqual([[], [a], [a, b], ["pattern:other"]].map((o) => bundlePrice(s, new Set(o))), [390, 270, 150, 390]);
  assert.equal(partsLeft(new Set([a, b, c, "border:heart"])).length, 93);
});
test("two free draws for every 30 days of membership", () => {
  const until = T0 + 30 * DAY, used = (n, month = until) => ({ until: month, used: n });
  assert.deepEqual([memberMonth(0, T0), memberMonth(T0, T0), memberMonth(until, T0), memberMonth(until, until - 1)], [0, 0, until, until]);
  assert.deepEqual([drawsLeft(null, until, T0), drawsLeft(used(1), until, T0), drawsLeft(used(2), until, T0), drawsLeft(null, T0, T0)], [2, 1, 0, 0]);
  const more = until + 60 * DAY;   // extended: nothing extra now, two more when the next 30 days begin
  assert.equal(memberMonth(more, T0), until);
  assert.deepEqual([drawsLeft(used(2), more, T0 + DAY), drawsLeft(used(2), more, until + DAY)], [0, 2]);
  assert.equal(memberMonth(until + 600000, T0), until + 600000, "a phone's clock that is ten minutes ahead");
  // A letter of some days, or a recall, moves the end: the same 30 days go on.
  assert.deepEqual([-20, 1, 7, 33].map((d) => drawsLeft(used(2), until + d * DAY, T0 + DAY)), [0, 0, 0, 0]);
  assert.deepEqual([useDraw(null, until, T0), useDraw(used(1), until + DAY, T0), useDraw(used(2), until + DAY, until)], [used(1), used(2), used(1, until + DAY)]);
  const soon = T0 + 1800000;   // the last hour of a membership
  assert.deepEqual([useDraw(null, soon, T0), drawsLeft(used(2, soon), soon, T0)], [used(1, soon), 0]);
});
