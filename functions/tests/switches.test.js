import assert from "node:assert/strict";
import { test } from "node:test";
import * as engine from "../src/engine.js";
import { gameFinishCall, gameStartCall } from "../src/judge.js";
import { missionClaimCall } from "../src/missions.js";
import { nickChangeCall } from "../src/nick.js";
import { storeCheckCall } from "../src/purchase.js";
import { shopCall } from "../src/shop.js";
import { PARTS, readApp } from "../src/switches.js";
import { buyPlay, call, DAY, playThrough, reason, rig, T0 } from "./helpers.js";

const MIN = 60000, v = engine.ENGINE_V;
const off = (r, ...parts) => { r.store.put("config/app", { off: Object.fromEntries(parts.map((p) => [p, true])) }); r.tick(MIN); };
const wallet = (r, uid, over = {}) => r.store.put(`wallets/${uid}`, { coins: 1000, paid: 0, lots: [], items: [], membershipUntil: 0, attendDay: 0, streak: 0, ...over });
const user = (r, uid) => r.store.put(`users/${uid}`, { progress: { straightNickname: `nick-${uid}`, straightDefaultAvatar: "캥" } });

/* ---------------- switches ---------------- */
test("config/app: whatever is there, only known parts and whole versions count", () => {
  const none = { off: {}, say: {}, min: { ios: 0, android: 0, web: 0 }, maint: null };
  assert.deepEqual([undefined, null, {}, { off: null, min: 7 }, { off: { shop: "yes", x: true }, min: { ios: "3", android: -1, web: 1.5 } }].map(readApp), Array(5).fill(none));
  assert.deepEqual(readApp({ off: { shop: true, nick: false }, min: { ios: 4 } }), { ...none, off: { shop: true }, min: { ios: 4, android: 0, web: 0 } });
  assert.deepEqual(readApp({ off: { shop: true }, say: { shop: "고치는 중", nick: "이건 열려 있음", x: 1 }, maint: { message: "점검", until: "내일" } }), { ...none, off: { shop: true }, say: { shop: "고치는 중" }, maint: { message: "점검", until: null } });
  assert.deepEqual([{ message: "" }, { until: 5 }, "점검", { message: 7 }].map((maint) => readApp({ maint }).maint), [null, null, null, null]);
  assert.equal(new Set(PARTS.map(([id]) => id)).size, PARTS.length);
});
test("a part that rests doesn't start, and only that part", async () => {
  const r = rig();
  user(r, "u1"); wallet(r, "u1");
  const tries = {
    online: () => gameStartCall(r.deps, call("u1", { kind: "online", v, room: "ABCDE", difficulty: "hard", ai: [] })),
    daily: () => gameStartCall(r.deps, call("u1", { kind: "daily", v })),
    shop: () => shopCall(r.deps, call("u1", { act: "bundle", id: "x", price: 1 })),
    charge: () => storeCheckCall(r.deps, call("u1", { store: "play" })),
    mission: () => missionClaimCall(r.deps, call("u1", { period: "day", slot: 0 })),
    nick: () => nickChangeCall(r.deps, call("u1", { nick: "새이름", ticket: null })),
  };
  for (const part of Object.keys(tries)) {
    off(r, part);
    for (const [k, run] of Object.entries(tries)) if (k === part || k !== "nick") assert.equal(await reason(run()) === "resting", k === part, `${part} off, ${k}`);
  }
  off(r, "shop");
  assert.equal(await reason(shopCall(r.deps, call("u1", { act: "draw", free: false }))), "resting");
  assert.equal(await reason(gameStartCall(r.deps, call("u1", { kind: "solo", v }))), "ok", "혼자하기 can't be turned off");
});
test("점검: 멀티플레이 and 챌린지 don't start, everything else goes on", async () => {
  const r = rig();
  user(r, "u1"); wallet(r, "u1");
  r.store.put("config/app", { maint: { message: "점검 중", until: null } });
  const start = (kind, more) => reason(gameStartCall(r.deps, call("u1", { kind, v, ...more })));
  assert.deepEqual([await start("online", { room: "ABCDE", difficulty: "hard", ai: [] }), await start("daily"), await start("solo"), await reason(shopCall(r.deps, call("u1", { act: "draw", free: false })))], ["resting", "resting", "ok", "ok"]);
});
test("what is paid is still given, and a game that is on still counts", async () => {
  const r = rig();
  user(r, "u1"); wallet(r, "u1");
  const { box } = await shopCall(r.deps, call("u1", { act: "draw", free: false }));
  const s = await gameStartCall(r.deps, call("u1", { kind: "daily", v })), { moves } = playThrough({ seed: s.seed, seats: [{ isAI: false }], daily: true });
  off(r, ...PARTS.map(([id]) => id));
  assert.equal(await reason(shopCall(r.deps, call("u1", { act: "pick", id: box.open.id, i: 0 }))), "ok");
  assert.equal(await reason(buyPlay(r, "u1", 110, "GPA.1")), "ok");
  r.tick(5 * MIN);
  assert.equal(await reason(gameFinishCall(r.deps, call("u1", { kind: "daily", v, gid: s.gid, moves, ms: 5 * MIN }))), "ok");
});
test("the switches are read twice a minute at most, and never in the way", async () => {
  const r = rig(), { read } = r.store;
  let reads = 0, down = false;
  r.store.read = async (p) => { if (p !== "config/app") return read(p); reads++; if (down) throw new Error("down"); return read(p); };
  user(r, "u1"); wallet(r, "u1");
  const claim = () => reason(missionClaimCall(r.deps, call("u1", { period: "day", slot: 0 })));
  down = true;
  assert.equal(await claim(), "not_done", "can't be read: goes on");
  down = false;
  off(r, "mission");
  reads = 0;
  assert.deepEqual([await claim(), await claim(), reads], ["resting", "resting", 1]);
  down = true; r.tick(MIN);
  assert.equal(await claim(), "resting", "the last list goes on");
  down = false; off(r);
  assert.equal(await claim(), "not_done", "on again");
});

/* ---------------- the version before ---------------- */
// An older set of rules: the deck comes out in another order, so its games can't be judged by the new ones.
const old = { ...engine, ENGINE_V: v - 1, newGame: (o) => engine.newGame({ ...o, seed: `old:${o.seed}` }), replaySolo: (o, m) => engine.replaySolo({ ...o, seed: `old:${o.seed}` }, m), replayOnline: (o, l) => engine.replayOnline({ ...o, seed: `old:${o.seed}` }, l) };
const both = () => { const r = rig(); r.deps.engines = { rules: engine, kept: [{ rules: old, until: T0 + 7 * DAY }] }; user(r, "u1"); user(r, "u2"); return r; };
const solo = (r, ver) => gameStartCall(r.deps, call("u1", { kind: "solo", v: ver }));
const done = (r, s, ver, moves) => gameFinishCall(r.deps, call("u1", { kind: "solo", v: ver, gid: s.gid, moves, count: 2, difficulty: "easy", variant: null, ability: null }));
const table = (seed) => ({ seed, seats: [{ isAI: false }, { isAI: true }], difficulty: "easy" });

test("the version before goes on for a while, judged by its own rules", async () => {
  const r = both(), s = await solo(r, v - 1), { moves } = playThrough(table(`old:${s.seed}`));
  r.tick(5 * MIN);
  assert.equal(await reason(done(r, s, v, moves)), "old_app", "not by the rules of another version");
  const out = await done(r, s, v - 1, moves);
  assert.equal(typeof out.outcome, "string");
  assert.equal(r.store.peek("games/s_u1").v, v - 1, "the next one is dealt for the same version");
  const again = playThrough(table(`old:${out.next.seed}`));
  r.tick(8 * DAY);
  assert.equal(await reason(done(r, out.next, v - 1, again.moves)), "ok", "dealt before the end: still counts");
  assert.equal(await reason(solo(r, v - 1)), "old_app", "no new ones after it");
  assert.equal(await reason(solo(r, v - 2)), "old_app");
  assert.equal(await reason(solo(r, v)), "ok");
});
test("after its last day a result brings no next game of that version", async () => {
  const r = both(), s = await solo(r, v - 1), { moves } = playThrough(table(`old:${s.seed}`));
  r.tick(8 * DAY);
  const out = await done(r, s, v - 1, moves);
  assert.equal(out.next, null);
  assert.deepEqual(await done(r, s, v - 1, moves), out);
});
test("online: a table is of one version", async () => {
  const r = both(), seat = (uid, ver) => ({ clientId: `c-${uid}`, uid, v: ver, name: uid, characterName: "캥", avatarPicked: true, ready: true });
  const start = async (a, b, by) => {
    r.store.put("rooms/ABCDE", { code: "ABCDE", phase: "lobby", mode: "solo", hostClientId: "c-u1", maxPlayers: 2, public: false, players: [seat("u1", a), seat("u2", b)], uids: ["u1", "u2"] });
    return gameStartCall(r.deps, call("u1", { kind: "online", v: by, room: "ABCDE", difficulty: "hard", ai: [] }));
  };
  assert.deepEqual([await reason(start(v - 1, v, v - 1)), await reason(start(v - 1, v, v)), await reason(start(v, v, v))], ["old_app", "old_app", "ok"]);
  const { gid } = await start(v - 1, v - 1, v - 1), game = r.store.peek(`games/${gid}`), room = r.store.peek("rooms/ABCDE");
  assert.equal(game.v, v - 1);
  assert.deepEqual(room.prismRanks, engine.newGame({ seed: `old:${game.seed}`, seats: [{}, {}], difficulty: "hard" }).prismRanks, "dealt by its own rules");
  r.store.put(`games/${gid}`, { ...game, log: [{ n: 0, s: 0, a: "f" }] });
  r.tick(MIN);
  const end = (ver) => reason(gameFinishCall(r.deps, call("u1", { kind: "online", v: ver, gid })));
  assert.deepEqual([await end(v), await end(v - 1)], ["old_app", "ok"]);
});
test("the challenge is the same for everybody: an older version plays it only when its cards are the same", async () => {
  const r = both(), daily = (uid, ver) => reason(gameStartCall(r.deps, call(uid, { kind: "daily", v: ver })));
  assert.equal(await daily("u1", v - 1), "old_app");
  r.deps.engines.kept[0].rules = { ...engine, ENGINE_V: v - 1 };
  assert.deepEqual([await daily("u1", v - 1), await daily("u2", v)], ["ok", "ok"]);
  assert.equal(r.store.peek("games/d_u1").seed, r.store.peek("games/d_u2").seed);
});
