// Events: when they are open, and what each really pays or costs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ENGINE_V as v } from "../src/engine.js";
import { closesAt, eventGame, EVENTS, liveEvents, openDays, readEvents } from "../src/events.js";
import { gameFinishCall, gameStartCall } from "../src/judge.js";
import { missionClaimCall } from "../src/missions.js";
import { nickChangeCall } from "../src/nick.js";
import { addLp, kstDay, RANK_MAX_LP } from "../src/progress.js";
import { shopCall } from "../src/shop.js";
import { call, DAY, playThrough, reason, rig, T0 } from "./helpers.js";

const MIN = 60000, kst = (s) => Date.parse(`${s}+09:00`), T = kst("2026-12-29T12:00:00");
const on = (r, ...kinds) => { r.store.put("config/events", Object.fromEntries(kinds.map((k) => [k, { id: `e-${k}`, start: T0 - DAY, end: T0 + 30 * DAY, weekend: false }]))); r.tick(MIN); };
function table(uid = "u1", wallet = {}) {
  const r = rig();
  r.store.put(`users/${uid}`, { progress: { straightNickname: "이름" } }); r.store.put("nicknames/이름", { uid, nick: "이름", at: T0, history: [] });
  r.store.put(`wallets/${uid}`, { coins: 1000, items: [], membershipUntil: 0, attendDay: 0, streak: 0, ...wallet });
  return r;
}
/** Plays solo games to the end until one ends like this -> what the server says about it. */
async function game(r, want) {
  for (;;) {
    const s = await gameStartCall(r.deps, call("u1", { kind: "solo", v })), { g, moves } = playThrough({ seed: s.seed, seats: [{ isAI: false }, { isAI: true }, { isAI: true }], difficulty: "hard" });
    if ((!g.isDraw && g.winnerIndex === 0 ? "win" : "other") !== want) continue;
    r.tick(5 * MIN);
    return gameFinishCall(r.deps, call("u1", { kind: "solo", v, gid: s.gid, moves, count: 3, difficulty: "hard", variant: null, ability: null }));
  }
}

test("config/events: only known kinds with a real period; a weekend one opens on Saturdays and Sundays", () => {
  const e = (more) => ({ id: "a", start: T, end: T + 9 * DAY, weekend: false, ...more });
  assert.deepEqual([null, {}, { x: e() }, { mission: e({ id: 5 }) }, { mission: e({ end: T }) }, { mission: e({ start: "1" }) }, { mission: null }].map(readEvents), Array(7).fill({}));
  const events = readEvents({ mission: e({ weekend: true, more: 1 }), win: e({ start: T + 1 }) }), open = (s) => Object.keys(liveEvents(events, kst(s)));
  assert.deepEqual(events.mission, { id: "a", start: T, end: T + 9 * DAY, weekend: true });
  assert.deepEqual(["2026-12-29T12:00:00", "2026-12-29T12:00:01", "2027-01-01T23:59:59", "2027-01-02T00:00:00", "2027-01-03T23:59:59", "2027-01-04T00:00:00", "2027-01-07T12:00:00"].map(open), [[], ["win"], ["win"], ["mission", "win"], ["mission", "win"], ["win"], []]);
  assert.deepEqual([closesAt(events.mission, kst("2027-01-02T10:00:00")), closesAt(events.mission, kst("2027-01-03T10:00:00")), closesAt(events.win, T + 5)], [kst("2027-01-04T00:00:00"), kst("2027-01-04T00:00:00"), T + 9 * DAY]);
  assert.deepEqual([openDays(e()), openDays(e({ weekend: true })), openDays({ start: kst("2027-01-02T00:00:00"), end: kst("2027-01-04T00:00:00"), weekend: true })], [10, 2, 2]);
  assert.equal(new Set(EVENTS.map((x) => x.id)).size, 9);
});
test("미션 코인 두 배", async () => {
  const claim = async (r) => (await missionClaimCall(r.deps, call("u1", { period: "day", slot: 0 }))).coins, done = { d: { k: kstDay(T0), c: { games: 9 } } };
  const one = table(), two = table();
  for (const r of [one, two]) { r.store.put("stats/u1", { miss: {} }); }
  for (const r of [one, two]) for (let i = 0; i < 5; i++) await game(r, "other");
  on(two, "mission");
  assert.deepEqual([await claim(one), await claim(two), await claim(two), done.d.c.games], [1, 2, 0, 9]);
});
test("레벨 점수 두 배: up to Lv.10, season points stay as they are", async () => {
  assert.deepEqual(addLp({ lp: 10, srp: 0 }, 8, true), { delta: 16, before: 10, after: 26, seasonGain: 0, seasonLp: 0, up: false, extra: 8 });
  const near = addLp({ lp: RANK_MAX_LP - 5, srp: 3 }, 8, true), top = addLp({ lp: RANK_MAX_LP, srp: 3 }, 8, true);
  assert.deepEqual([near.after, near.seasonLp, near.extra, top.delta, top.seasonLp, "extra" in top], [RANK_MAX_LP, 6, undefined, 8, 11, false]);
  const r = table(); on(r, "level");
  const out = await game(r, "win");
  assert.deepEqual([out.lr.extra * 2, r.store.peek("levels/u1").lp], [out.lr.delta, out.lr.after]);
});
test("승리 보너스: one coin for each win, three a day", async () => {
  const r = table(); on(r, "win");
  const told = []; for (let i = 0; i < 4; i++) told.push((await game(r, "win")).ev?.win?.n ?? null);
  assert.deepEqual([told, r.wallet("u1").coins, (await game(r, "other")).ev?.win ?? null], [[1, 2, 3, null], 1003, null]);
  r.tick(DAY);
  assert.deepEqual([(await game(r, "win")).ev.win, r.wallet("u1").coins], [{ n: 1, coins: 1 }, 1004]);
});
test("도장 모으기: one a day, coins at 3, 5 and 7, another event starts anew", async () => {
  const r = table("u1", {}); on(r, "stamp");
  const told = [];
  for (let day = 0; day < 9; day++) { told.push((await game(r, "other")).ev?.stamp?.coins ?? null); if (!day) assert.equal((await game(r, "other")).ev?.stamp, undefined, "once a day"); r.tick(DAY); }
  assert.deepEqual([told, r.wallet("u1").coins], [[0, 0, 3, 0, 5, 0, 10, null, null], 1018]);
  assert.equal(eventGame(r.store.peek("stats/u1").ev, { stamp: { id: "new" } }, 99999, false).told.stamp.n, 1);
});
test("a first game brings a wallet, and without events nothing is told", async () => {
  const r = table(); r.store.docs.delete("wallets/u1");
  assert.equal((await game(r, "win")).ev, undefined);
  assert.equal(r.wallet("u1"), null);
  on(r, "win"); await game(r, "win");
  assert.equal(r.wallet("u1").coins, 1);
});
test("상자 · 묶음 할인: never more than the player saw", async () => {
  const r = table(), ask = (d) => shopCall(r.deps, call("u1", d));
  const draw = async (more) => { const { box, wallet } = await ask({ act: "draw", free: false, ...more }); await ask({ act: "pick", id: box.open.id, i: 0 }); return wallet.coins; };
  assert.equal(await draw({ price: 150 }), 850);
  assert.equal(await reason(ask({ act: "draw", free: false, price: 120 })), "off_sale", "it was over before the player pressed");
  on(r, "box", "bundle");
  assert.deepEqual([await draw({ price: 150 }), await draw({ price: 120 }), await draw()], [730, 610, 490], "a page that didn't know yet pays less too");
  const { wallet } = await ask({ act: "bundle", id: "shrimp", price: 350 });
  assert.ok(wallet.coins >= 140);
});
test("무료 뽑기: once for each account, before the membership's own", async () => {
  const r = table("u1", { membershipUntil: T0 + 20 * DAY }), ask = (d) => shopCall(r.deps, call("u1", d)), by = async () => { const { box } = await ask({ act: "draw", free: true }); await ask({ act: "pick", id: box.open.id, i: 0 }); return box.open.by; };
  on(r, "draw");
  assert.deepEqual([await by(), await by(), await by(), await reason(by())], ["event", "free", "free", "no_draw"]);
  assert.equal(r.wallet("u1").coins, 1000);
  const poor = table("u1", { coins: 0 });
  assert.equal(await reason(shopCall(poor.deps, call("u1", { act: "draw", free: true }))), "no_draw", "no event");
});
test("닉네임 변경 할인", async () => {
  const r = table(), change = (nick, price) => nickChangeCall(r.deps, call("u1", { nick, ticket: null, ...(price ? { price } : {}) }));
  assert.equal(await reason(change("새이름", 245)), "off_sale");
  on(r, "nick");
  assert.deepEqual([(await change("새이름", 245)).wallet.coins, (await change("또새이름")).wallet.coins], [755, 510]);
});
test("events that can't be read are no events, and never in the way", async () => {
  const r = table(), { read } = r.store; on(r, "win");
  r.store.read = async (p) => { if (p === "config/events") throw new Error("down"); return read(p); };
  assert.equal((await game(r, "win")).ev, undefined);
});
