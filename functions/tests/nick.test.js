import assert from "node:assert/strict";
import test from "node:test";
import { nickChangeCall, nickKey, nickSanctionCall } from "../src/nick.js";
import { call, DAY, reason, rig } from "./helpers.js";

const player = (r, uid, nick, coins = 0) => {
  r.store.put(`users/${uid}`, { progress: { straightNickname: nick, straightStats: "{}" }, consent: { version: "x" } });
  r.store.put(`nicknames/${nickKey(nick)}`, { uid, nick, at: r.now() });
  r.store.put(`wallets/${uid}`, { coins, items: [], paid: Math.min(coins, 500) });
};
const change = (r, uid, nick, ticket = null) => nickChangeCall(r.deps, call(uid, { nick, ticket }));
const boss = (r) => r.store.put("devAccounts/op@example.com", { role: "dev" });
const punish = (r, uid, nick, severe = false, more = {}) => nickSanctionCall(r.deps, call("op", { uid, nick, severe, memo: "", report: null, ...more }));
const nameOf = (r, uid) => r.store.peek(`users/${uid}`).progress.straightNickname;

test("a change is paid, gives the old name back and keeps everything else", async () => {
  const r = rig();
  player(r, "u1", "처음 이름", 600); player(r, "u2", "남의것");
  assert.equal(await reason(change(r, "u1", "남의 것")), "taken");
  assert.deepEqual(await change(r, "u1", "새 이름"), { nick: "새 이름", wallet: { coins: 110, items: [], paid: 110, lastBuy: `nick:${r.now()}` }, paid: "coins" });
  assert.deepEqual(r.store.peek("users/u1"), { progress: { straightNickname: "새 이름", straightStats: "{}" }, consent: { version: "x" } });
  assert.deepEqual(r.store.peek("nicknames/새이름").history, [{ nick: "처음 이름", until: r.now() }]);
  assert.equal(r.store.peek("nicknames/처음이름"), null);
  assert.equal(await reason(change(r, "u1", "또 새 이름")), "coins");
  for (const bad of ["", "새이름", " 새것", "<b>", "가나다라마바사아자", "a/b", "a\\b", "가\u200b나", "..", "__a__", 5]) assert.equal(await reason(change(r, "u1", bad)), "input", String(bad));
  assert.equal(await reason(change(r, "nobody", "아무개")), "input");
});
test("a name taken before names were unique is replaced for free", async () => {
  const r = rig();
  player(r, "u1", "같은이름"); player(r, "u2", "같은이름");
  assert.equal((await change(r, "u1", "다른이름")).paid, "free");
  assert.equal(r.store.peek("nicknames/같은이름").uid, "u2");
});
test("an event ticket is used once, in time, by who has it", async () => {
  const r = rig();
  player(r, "u1", "가");
  r.store.put("campaigns/ev1", { rewardKind: "nickchange", rewardId: "nickchange:1", claimUntil: r.now() + DAY });
  assert.equal(await reason(change(r, "u1", "나", "ev1")), "input", "not a participant");
  r.store.put("campaigns/ev1/entries/u1", { at: r.now() });
  r.store.put("campaigns/ev1", { ...r.store.peek("campaigns/ev1"), start: r.now() + 1 });
  assert.equal(await reason(change(r, "u1", "나", "ev1")), "input", "on the list, and not open yet");
  r.store.put("campaigns/ev1", { ...r.store.peek("campaigns/ev1"), start: r.now() });
  assert.equal((await change(r, "u1", "나", "ev1")).paid, "ticket");
  assert.equal(r.store.peek("users/u1/mail/ev1").reward, "nickchange:1");
  assert.equal(await reason(change(r, "u1", "다", "ev1")), "input", "used");
  r.store.put("campaigns/ev2", { rewardKind: "coins", rewardId: "coins:5", claimUntil: r.now() + DAY });
  r.store.put("campaigns/ev2/entries/u1", { at: r.now() });
  assert.equal(await reason(change(r, "u1", "다", "ev2")), "input", "another reward");
  r.store.put("campaigns/ev3", { rewardKind: "nickchange", rewardId: "nickchange:1", keepUntil: r.now() - 1 });
  r.store.put("campaigns/ev3/entries/u1", { at: r.now() });
  assert.equal(await reason(change(r, "u1", "다", "ev3")), "input", "too late");
});
test("first a warning with a free change, then a default name and paid changes", async () => {
  const r = rig();
  boss(r); player(r, "u1", "나쁜이름", 100);
  r.store.put("reports/r1", { target: "u1", reason: "불편한 닉네임" });
  assert.deepEqual(await punish(r, "u1", "나쁜이름", false, { report: "r1", memo: "메모" }), { renamed: false, nth: 1, free: true, nick: "나쁜이름" });
  assert.deepEqual([r.store.peek("reports/r1").status, r.store.peek("reports/r1").result], ["done", "경고"]);
  assert.equal(nameOf(r, "u1"), "나쁜이름");
  assert.equal((await change(r, "u1", "또나쁨")).paid, "free");
  assert.deepEqual([r.store.peek("nicknames/나쁜이름").uid, r.store.peek("wallets/u1").coins], ["", 100], "nobody gets a sanctioned name");
  assert.equal(await reason(punish(r, "u1", "나쁜이름")), "renamed", "about a name that is gone");
  r.store.put("seasons/2026-12/players/u1", { name: "또나쁨", bestTurns: 9 });
  r.store.put("presence/u1", { nick: "또나쁨", online: true });
  const two = await punish(r, "u1", "또 나쁨");
  assert.deepEqual([two.renamed, two.nth, two.free], [true, 2, false]);
  assert.match(two.nick, /^플레이어\d+$/);
  assert.deepEqual([nameOf(r, "u1"), r.store.peek("seasons/2026-12/players/u1"), r.store.peek("presence/u1").nick], [two.nick, { name: two.nick, bestTurns: 9 }, two.nick]);
  assert.equal(await reason(change(r, "u1", "착한이름")), "coins", "no second free change");
  const kept = [...r.store.docs.keys()].filter((p) => p.startsWith("sanctions/")).map(r.store.peek);
  assert.deepEqual(kept.map((s) => [s.action, s.nth, s.cat, s.by]), [["warn", 1, "nick", "op"], ["rename", 2, "nick", "op"]]);
});
test("hate, impersonation or personal details: a default name at once, with the one free change", async () => {
  const r = rig();
  boss(r); player(r, "u1", "운영자사칭"); player(r, "u2", "플레이어1");
  const one = await punish(r, "u1", "운영자사칭", true);
  assert.deepEqual([one.renamed, one.nth, one.free], [true, 1, true]);
  assert.notEqual(one.nick, "플레이어1", "a default name someone has is skipped");
  assert.equal(await reason(change(r, "u2", "운영자 사칭")), "taken");
  assert.equal((await change(r, "u1", "괜찮은이름")).paid, "free");
  assert.deepEqual([(await punish(r, "u1", "괜찮은이름", true)).free, r.store.peek("nickRecords/u1").count], [false, 2]);
});
test("a free change that was never used goes with the second sanction", async () => {
  const r = rig();
  boss(r); player(r, "u1", "나쁜이름", 100);
  assert.equal((await punish(r, "u1", "나쁜이름")).free, true);
  const two = await punish(r, "u1", "나쁜이름");
  assert.deepEqual([two.renamed, two.free, r.store.peek("nickRecords/u1").free, await reason(change(r, "u1", "착한이름"))], [true, false, false, "coins"]);
});
test("only operators sanction", async () => {
  const r = rig();
  boss(r); player(r, "u1", "이름");
  const as = (uid) => reason(nickSanctionCall(r.deps, call(uid, { uid: "u1", nick: "이름", severe: true, memo: "", report: null })));
  assert.equal(await as("u1"), "operator");
  r.store.put("devAccounts/t@example.com", { role: "tester" });
  assert.equal(await as("t"), "operator");
  assert.equal(await reason(punish(r, "u1/x", "이름")), "input");
  assert.equal(await reason(punish(r, "u9", "이름")), "renamed");
});
