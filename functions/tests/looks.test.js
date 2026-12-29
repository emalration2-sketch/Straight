import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkedLook, LOOKS, medalsOf, STARTER } from "../src/looks.js";
import { DAY, rig, T0 } from "./helpers.js";

test("the table matches the page's presets", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  const how = (l) => (/month:\d/.test(l) ? "month" : l.includes("paid:true") ? "paid" : l.includes("member:true") ? "member" : /event:true|mail:true/.test(l) ? "event" : null);
  const page = { border: {}, title: {}, avatar: {}, cheer: {} }, keys = {};
  for (const l of html.split("\n")) {
    const h = how(l), name = /name:"([^"]+)"/.exec(l)?.[1], cls = /cls:"(border-\w+)"/.exec(l)?.[1];
    if (!h || !name) continue;
    if (cls) page.border[cls] = h; else if (l.includes("{ art:")) { page.avatar[name] = h; keys[name] = /[ ,]id:"(\w+)"/.exec(l)?.[1] ?? name; } else if (l.includes("emotes:[")) page.cheer[/id:"(\w+)"/.exec(l)[1]] = h; else if (l.includes('id:"founder"')) page.title[name] = h;
  }
  const mine = Object.fromEntries(Object.entries(LOOKS).map(([k, t]) => [k, Object.fromEntries(Object.entries(t).map(([n, i]) => [n, i.how]))]));
  assert.deepEqual(mine, page);
  assert.deepEqual(Object.fromEntries(Object.entries(LOOKS.avatar).map(([n, i]) => [n, i.key])), Object.fromEntries(Object.entries(keys).map(([n, id]) => [n, `avatar:${id}`])), "avatars go by the id of the shop");
  assert.ok(html.includes(`UNLOCK_STARTER_AVATARS = ["${STARTER}"`));
});

const seat = (over) => ({ uid: "u1", name: "n", characterName: "이거타", border: "border-dragon", title: "라떼는 말이야", vip: true, master: false, medal: 1, lv: "PRISM", ...over });
const shown = (p) => [p.characterName, p.border, p.title, p.vip, p.medal, p.lv];
test("nobody wears what they don't have", async () => {
  const r = rig();
  assert.deepEqual(shown(await checkedLook(r.deps, seat(), {})), [STARTER, null, null, false, 0, "Lv.1"]);
  r.store.put("users/u1", { progress: { straightNickname: "진짜이름" } });
  assert.equal((await checkedLook(r.deps, seat({ name: "운영자" }), {})).name, "진짜이름", "nor somebody else's name");
  assert.deepEqual(shown(await checkedLook(r.deps, seat({ characterName: "캥", border: "border-gold", title: "조커 마니아", vip: false }), {})), ["캥", "border-gold", "조커 마니아", false, 0, "Lv.1"], "achievement items pass");
  r.store.put("wallets/u1", { coins: 0, items: ["border:dragon"], membershipUntil: 0 });
  r.store.put("levels/u1", { lp: 3500 });
  r.store.put("users/u1/mail/c1", { reward: "title:founder" });
  assert.deepEqual(shown(await checkedLook(r.deps, seat(), { u1: 2 })), [STARTER, "border-dragon", "라떼는 말이야", false, 2, "Lv.10"], "bought and mailed");
  r.store.put("wallets/u1", { coins: 0, items: [], membershipUntil: T0 + DAY });
  assert.deepEqual(shown(await checkedLook(r.deps, seat({ characterName: "방해공작", border: "border-heart" }), {})).slice(0, 4), ["방해공작", "border-heart", "라떼는 말이야", true], "membership");
  assert.deepEqual(shown(await checkedLook(r.deps, seat(), {})).slice(0, 2), [STARTER, null], "membership doesn't cover what is sold");
  assert.equal((await checkedLook(r.deps, seat({ border: "border-candy" }), {})).border, null, "membership doesn't cover event items");
  assert.equal((await checkedLook(r.deps, seat({ border: "border-choco" }), {})).border, null, "nor the item of a month");
  assert.deepEqual([(await checkedLook(r.deps, seat({ cheer: "duck" }), {})).cheer, (await checkedLook(r.deps, seat({ cheer: "toString" }), {})).cheer], ["duck", ""], "expressions");
  r.tick(2 * DAY);
  assert.equal((await checkedLook(r.deps, seat({ cheer: "duck" }), {})).cheer, "", "not after it");
  r.store.put("wallets/u1", { coins: 0, items: ["border:choco", "cheer:duck"], membershipUntil: 0 });
  assert.deepEqual([(await checkedLook(r.deps, seat({ border: "border-choco", cheer: "duck" }), {})).border, (await checkedLook(r.deps, seat({ cheer: "duck" }), {})).cheer], ["border-choco", "duck"], "bought");
  r.store.put("wallets/u1", { coins: 0, items: ["avatar:독한놈"], membershipUntil: 0 });
  const sets = async (over) => (await checkedLook(r.deps, seat({ set: "tiger", ...over }), {})).set;
  assert.deepEqual([await sets({ characterName: "독한놈" }), await sets({ characterName: "캥" }), await sets({})], ["scorpion", "", ""], "the entrance is the character's");
  assert.equal((await checkedLook(r.deps, seat(), {})).vip, false, "membership over");
  r.store.put("devAccounts/u1@example.com", { role: "tester" });
  assert.deepEqual(shown(await checkedLook(r.deps, seat({ border: "border-candy" }), {})).slice(0, 4), ["이거타", "border-candy", "라떼는 말이야", true], "tester account");
});
test("medals: last season's best three, by turns then time", async () => {
  const r = rig();
  for (const [id, bestTurns, bestMs] of [["a", 9, 50], ["b", 7, 90], ["c", 7, 80], ["d", 12, 1]]) r.store.put(`seasons/2026-11/players/${id}`, { bestTurns, bestMs });
  assert.deepEqual(await medalsOf(r.deps, "2026-11"), { c: 1, b: 2, a: 3 });
});
