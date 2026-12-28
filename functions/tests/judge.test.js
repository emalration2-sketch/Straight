import assert from "node:assert/strict";
import { test } from "node:test";
import { ABILITIES, abilityChoice, currentSeat, ENGINE_V as v, newGame, play, VARIANTS } from "../src/engine.js";
import { gameFinishCall, gameStartCall } from "../src/judge.js";
import { missionClaimCall } from "../src/missions.js";
import { lastSeasonOf, MISSION_PERIODS, periodMissions, WEEKLY_IDS, weeklyId, winLp } from "../src/progress.js";
import { seededRng } from "../src/engine.js";
import { call, DAY, goodMove, playThrough, reason, rig, T0 } from "./helpers.js";

const MIN = 60000;
const user = (r, uid, over = {}) => r.store.put(`users/${uid}`, { progress: { straightNickname: `nick-${uid}`, straightDefaultAvatar: "캥" }, ...over });
const start = (r, uid, data) => gameStartCall(r.deps, call(uid, { v, ...data }));
const finish = (r, uid, data) => gameFinishCall(r.deps, call(uid, { v, ...data }));
const solo = { kind: "solo" }, setup3 = { count: 3, difficulty: "hard", variant: null, ability: null };
const setupOf = (seed, count, difficulty = "hard") => ({ seed, seats: Array.from({ length: count }, (_, i) => ({ isAI: i > 0 })), difficulty });
/** A finished solo game with this outcome, started on the server. */
async function soloGame(r, uid, want) {
  for (;;) {
    const s = await start(r, uid, solo), { g, moves } = playThrough(setupOf(s.seed, 3));
    if ((g.isDraw ? "draw" : g.winnerIndex === 0 ? "win" : "loss") === want) return { ...s, g, data: { kind: "solo", gid: s.gid, moves, ...setup3 } };
  }
}

test("solo: a real win counts once", async () => {
  const r = rig();
  user(r, "u1", { record: { games: 5, wins: 2, solo: { games: 5, wins: 2 } } });
  const one = await soloGame(r, "u1", "win");
  assert.equal(await reason(finish(r, "u1", one.data)), "bad_game", "no time has passed");
  r.tick(5 * MIN);
  const out = await finish(r, "u1", one.data);
  assert.equal(out.outcome, "win");
  assert.deepEqual([out.lr.delta, out.lr.before, out.lr.after], [19, 0, 19], "5 + 7 + 7");
  assert.equal(winLp(one.g, 0), 19);
  assert.deepEqual(await finish(r, "u1", one.data), out, "asking again changes nothing");
  assert.equal(r.store.peek("levels/u1").lp, 19);
  const s = r.store.peek("stats/u1");
  assert.deepEqual([s.rec.games, s.rec.wins, s.rec.solo.wins], [6, 3, 3], "the old record goes on");
  assert.deepEqual([s.miss.day.n.games, s.miss.week.n.wins, s.miss.month.n.hardWins], [1, 1, 1]);
});
test("solo: made-up results are refused", async () => {
  const r = rig();
  user(r, "u1"); user(r, "u2");
  const lost = await soloGame(r, "u1", "loss");
  r.tick(5 * MIN);
  const bad = async (over) => reason(finish(r, "u1", { ...lost.data, ...over }));
  assert.equal(await bad({ moves: lost.data.moves.slice(0, -2) }), "bad_game", "not finished");
  assert.equal(await bad({ moves: [] }), "bad_game");
  assert.equal(await bad({ moves: [...lost.data.moves.slice(0, 1), "c1-2", ...lost.data.moves.slice(1)] }), "bad_game", "a move that isn't allowed");
  assert.equal(await bad({ moves: ["win"] }), "input");
  assert.equal(await bad({ count: 5 }), "input");
  assert.equal(await bad({ difficulty: "god" }), "input");
  assert.equal(await bad({ count: 4 }), "bad_game", "a table that wasn't played at");
  assert.equal(await bad({ variant: WEEKLY_IDS.find((x) => x !== weeklyId(r.now())) }), "input", "another week's event");
  assert.equal(await bad({ gid: "other" }), "no_game");
  assert.equal(await bad({ outcome: "win" }), "input", "the outcome can't be sent");
  assert.equal(await reason(finish(r, "u2", lost.data)), "no_game", "someone else's game");
  assert.equal(await reason(finish(r, "u1", { ...lost.data, v: v + 1 })), "old_app");
  const win = await soloGame(r, "u2", "win");
  r.tick(5 * MIN);
  assert.equal(await bad({ gid: lost.gid, moves: win.data.moves }), "bad_game", "somebody else's winning moves");
  assert.equal(r.store.peek("levels/u1"), null);
  assert.deepEqual((await finish(r, "u1", lost.data)).lr.delta, 1, "the honest result still counts");
});
test("solo: starting", async () => {
  const r = rig();
  assert.equal(await reason(gameStartCall(r.deps, { uid: undefined, data: {} })), "login");
  user(r, "u1");
  const week = weeklyId(T0), e = await start(r, "u1", solo), run = playThrough({ ...setupOf(e.seed, 3), variant: week });
  r.tick(8 * DAY);
  assert.equal(await reason(finish(r, "u1", { kind: "solo", gid: e.gid, moves: run.moves, ...setup3, variant: week })), "ok", "the event of the week it began in");
  const first = await soloGame(r, "u1", "win");
  await start(r, "u1", solo);
  r.tick(5 * MIN);
  assert.equal(await reason(finish(r, "u1", first.data)), "no_game", "a new game replaces the old one");
  r.store.put("bans/u1", { until: r.now() + DAY });
  assert.equal(await reason(start(r, "u1", solo)), "banned");
});
test("solo: the next game comes with the result", async () => {
  const r = rig();
  user(r, "u1");
  const one = await soloGame(r, "u1", "win");
  r.tick(5 * MIN);
  const out = await finish(r, "u1", one.data);
  assert.notEqual(out.next.gid, one.gid);
  assert.notEqual(out.next.seed, one.seed);
  assert.deepEqual(await finish(r, "u1", one.data), out, "the answer got lost: the same result and the same next game");
  const { g, moves } = playThrough(setupOf(out.next.seed, 3)), data = { kind: "solo", gid: out.next.gid, moves, ...setup3 };
  assert.equal(await reason(finish(r, "u1", data)), "bad_game", "no time has passed since it was dealt");
  r.tick(5 * MIN);
  const two = await finish(r, "u1", data);
  assert.equal(two.outcome, g.isDraw ? "draw" : g.winnerIndex === 0 ? "win" : "loss");
  assert.deepEqual([r.store.peek("stats/u1").rec.games, two.lr.before], [2, out.lr.after]);
  assert.equal(await reason(finish(r, "u1", one.data)), "no_game", "two games ago");
  assert.equal(r.store.peek("stats/u1").rec.games, 2);
});
test("solo: a ban ends the supply of games", async () => {
  const r = rig();
  user(r, "u1");
  const one = await soloGame(r, "u1", "loss");
  r.tick(5 * MIN);
  const { next } = await finish(r, "u1", one.data), nextData = { kind: "solo", gid: next.gid, moves: playThrough(setupOf(next.seed, 3)).moves, ...setup3 };
  r.store.put("bans/u1", { at: r.now(), until: r.now() + 7 * DAY });
  r.tick(DAY);
  assert.equal(await reason(finish(r, "u1", nextData)), "banned", "a game kept from before the ban");
  r.store.put("bans/u1", { at: r.now() - MIN, until: r.now() + 7 * DAY });
  const out = await finish(r, "u1", nextData);
  assert.deepEqual([r.store.peek("stats/u1").rec.games, out.next], [2, null], "the game that was on when the ban came counts, and is the last");
  assert.deepEqual(await finish(r, "u1", nextData), out);
  r.store.put("bans/u1", { at: r.now() - 9 * DAY, until: r.now() - DAY });
  assert.equal(typeof (await start(r, "u1", solo)).seed, "string", "the ban is over");
});
test("solo: reads and writes cost money", async () => {
  const r = rig(), { tx } = r.store;
  let reads = 0, writes = 0;
  r.store.tx = (fn) => tx((t) => fn({ get: (p) => { reads++; return t.get(p); }, set: (p, d) => { writes++; t.set(p, d); }, del: t.del }));
  const cost = async (lp) => {
    r.store.put("levels/u1", { lp });
    const g = await soloGame(r, "u1", "win");
    r.tick(5 * MIN);
    reads = writes = 0;
    await finish(r, "u1", g.data);
    return [reads, writes];
  };
  user(r, "u1");
  await cost(0);
  assert.deepEqual(await cost(100), [4, 3], "game, ban, level, record");
  assert.deepEqual(await cost(3300), [6, 3], "past Lv.10 also the season's LP and the name for its board");
});
test("levels: past Lv.10 the rest is season LP, and old season docs carry over", async () => {
  const r = rig();
  user(r, "u1"); user(r, "u2");
  r.store.put("levels/u1", { lp: 3195 });
  let g = await soloGame(r, "u1", "win");
  r.tick(5 * MIN);
  const out = await finish(r, "u1", g.data);
  assert.deepEqual([out.lr.after, out.lr.seasonGain, out.lr.up], [3200, 14, true]);
  assert.deepEqual(r.store.peek("ranks/2026-12/players/u1").rp, 14);
  assert.equal(r.store.peek("ranks/2026-12/players/u1").name, "nick-u1");
  r.store.put("ranks/2026-12/players/u2", { rp: 100, name: "x", avatar: "y" });
  g = await soloGame(r, "u2", "loss");
  r.tick(5 * MIN);
  await finish(r, "u2", g.data);
  assert.deepEqual([r.store.peek("levels/u2").lp, r.store.peek("ranks/2026-12/players/u2").rp], [101, 0]);
});

const dailyRun = (seed) => {   // fastest is not needed, only a real one
  const g = newGame({ seed, seats: [{}], daily: true }), moves = [];
  while (!g.gameOver) { moves.push(goodMove({ ...g, aiDifficulty: "normal" })); if (!play(g, 0, moves.at(-1))) throw new Error("illegal"); }
  return { g, moves };
};
test("challenge: one try a day, turns and time from the server", async () => {
  const r = rig();
  user(r, "u1");
  const s = await start(r, "u1", { kind: "daily" });
  assert.deepEqual([s.day, s.seed], ["2026-12-26", "straight-season-2026-12"]);
  assert.equal(r.store.peek("daily/2026-12-26/scores/u1").failed, true);
  assert.equal(await reason(start(r, "u1", { kind: "daily" })), "played");
  const { g, moves } = dailyRun(s.seed);
  assert.equal(g.isDraw, false);
  r.tick(90000);
  assert.equal(await reason(finish(r, "u1", { kind: "daily", gid: s.gid, moves: moves.slice(0, 5), ms: 1500 })), "bad_game", "5 turns without a straight");
  const out = await finish(r, "u1", { kind: "daily", gid: s.gid, moves, ms: 1500 });
  assert.deepEqual([out.outcome, out.turns, out.ms, out.lr.delta], ["win", g.turnSeq + 1, 90000, 6], "a made-up time is replaced");
  const best = r.store.peek("seasons/2026-12/players/u1");
  assert.deepEqual([best.bestTurns, best.bestMs, best.days, best.lastDay, best.name], [out.turns, 90000, 1, "2026-12-26", "nick-u1"]);
  assert.equal(r.store.peek("daily/2026-12-26/scores/u1").turns, out.turns);
  assert.deepEqual([r.store.peek("stats/u1").rec, r.store.peek("stats/u1").miss.day.n], [{}, { challengeClears: 1 }], "the challenge is not in the record");
  r.tick(DAY);
  const s2 = await start(r, "u1", { kind: "daily" });
  r.tick(80000);
  assert.equal((await finish(r, "u1", { kind: "daily", gid: s2.gid, moves, ms: 78000 })).ms, 78000, "the page's own time when it fits");
  assert.deepEqual([r.store.peek("seasons/2026-12/players/u1").bestMs, r.store.peek("seasons/2026-12/players/u1").days], [78000, 2]);
});
test("season keys", () => {
  assert.equal(lastSeasonOf(Date.UTC(2026, 11, 31, 14, 59)), "2026-11");
  assert.equal(lastSeasonOf(Date.UTC(2026, 11, 31, 15, 0)), "2026-12");
});

/* ---- online ---- */
const member = (uid, over = {}) => ({ clientId: `c-${uid}`, uid, v, name: `nick-${uid}`, characterName: "캥", avatarPicked: true, ready: true, title: null, border: null, vip: false, ...over });
const lobby = (uids, max, over = {}) => ({ code: "ABCDE", maxPlayers: max, hostClientId: `c-${uids[0]}`, phase: "lobby", public: false, players: uids.map((u) => member(u)), uids, ...over });
const go = { kind: "online", room: "ABCDE", difficulty: "normal", ai: ["백수", "멍아지", "캥"] };
async function online(r, uids, max, over) {
  uids.forEach((u) => user(r, u));
  r.store.put("rooms/ABCDE", lobby(uids, max, over));
  const { gid } = await start(r, uids[0], go);
  const game = () => r.store.peek(`games/${gid}`), g0 = game();
  const g = newGame({ seed: g0.seed, seats: g0.uids.map((u, i) => ({ isAI: u === null, ab: g0.abs[i] })), difficulty: g0.difficulty, variant: g0.variant, team: g0.team });
  const push = (e) => { const d = game(); d.log.push(e); r.store.put(`games/${gid}`, d); };
  const act = (s, a, w) => { if (!play(g, s, a, { online: true, waited: w })) throw new Error(`illegal ${a}`); push({ n: game().log.length, s, a, ...(w ? { w } : {}) }); r.tick(3000); };
  const playOn = () => { while (!g.gameOver) { const s = currentSeat(g); act(s, g.players[s].isAI ? "i" : goodMove(g)); } };
  return { gid, g, game, push, act, playOn, end: (uid) => finish(r, uid, { kind: "online", gid }) };
}
test("online: the deal goes into the room, the result to every player", async () => {
  const r = rig();
  r.store.put("wallets/u2", { coins: 1, items: [], membershipUntil: 0 });
  const o = await online(r, ["u1", "u2"], 3, { players: [member("u1"), member("u2", { border: "border-dragon", vip: true })] });
  const room = r.store.peek("rooms/ABCDE");
  assert.deepEqual([room.phase, room.gid, room.players.length, room.players[2].isAI, room.players[2].name, room.logN, room.aiDifficulty], ["playing", o.gid, 3, true, "백수", 0, "normal"]);
  assert.deepEqual(room.players.map((p) => p.hand), o.g.players.map((p) => p.hand));
  assert.deepEqual([room.players[1].border, room.players[1].vip, o.game().seats[1].border], [null, false, null], "a paid border that isn't theirs");
  assert.equal(await reason(start(r, "u1", go)), "not_ready", "already playing");
  assert.equal(await reason(o.end("u1")), "not_over");
  assert.equal(await reason(o.end("u3")), "no_game");
  o.push({ n: 0, s: 1, a: "c1-2" });
  o.playOn();
  const outs = [await o.end("u2"), await o.end("u1")], w = o.g.winnerIndex;
  assert.deepEqual(outs.map((x) => x.outcome), [1, 0].map((s) => (o.g.isDraw ? "draw" : w === s ? "win" : "loss")));
  assert.deepEqual(outs.map((x) => x.lr.delta), [1, 0].map((s) => (w === s ? 5 + 10 + 4 : 1)));
  assert.deepEqual([r.store.peek("stats/u1").rec.online.games, r.store.peek("stats/u2").rec.ss.s202612.games], [1, 1]);
  await o.end("u1");
  assert.equal(r.store.peek("stats/u1").rec.games, 1, "once");
});
test("online: who may start", async () => {
  const r = rig();
  const no = async (uid, room, data = go) => { r.store.put("rooms/ABCDE", room); return reason(start(r, uid, data)); };
  assert.equal(await no("u2", lobby(["u1", "u2"], 2)), "not_ready", "host only");
  assert.equal(await no("u1", lobby(["u1", "u2"], 2, { players: [member("u1"), member("u2", { ready: false })] })), "not_ready");
  assert.equal(await no("u1", lobby(["u1", "u2"], 2, { players: [member("u1"), member("u2", { v: undefined })] })), "old_app", "an old page in the room");
  assert.equal(await no("u1", lobby(["u1", "u2"], 2, { players: [member("u1"), member("victim")] })), "old_app", "a name that never joined");
  assert.equal(await no("u1", lobby(["u1"], 2, { players: [member("u1"), member("u1", { clientId: "c2" })] })), "not_ready", "one account in two seats");
  assert.equal(await no("u1", lobby(["u1"], 4), { ...go, ai: ["<b>", "a", "b"] }), "input");
  assert.equal(await no("u1", lobby(["u1"], 4), { ...go, ai: ["a"] }), "input", "not enough AI names");
  assert.equal(await no("u1", lobby(["u1"], 4)), "ok");
});
test("online: leaving", async () => {
  const r = rig();
  let o = await online(r, ["u1", "u2"], 2);
  o.act(0, "f");
  assert.deepEqual([(await o.end("u2")).lr.delta, (await o.end("u1")).left, (await o.end("u1")).lr], [7, true, null], "one on one the other wins");
  assert.deepEqual([r.store.peek("stats/u1").rec.leaves, r.store.peek("stats/u1").rec.ss.s202612.leaves, r.store.peek("stats/u1").miss.day.n], [1, 1, {}]);
  o = await online(r, ["u1", "u2", "u3"], 3);
  o.act(0, "f");
  o.act(1, "f");
  assert.equal(await reason(o.end("u1")), "not_over", "somebody is still playing");
  o.act(2, "f");
  assert.equal((await o.end("u1")).left, true, "everybody gave up");
  assert.equal(r.store.peek("stats/u3").rec.leaves, 1);
});

test("solo: 능력 대결, every ability", async () => {
  const r = rig();
  user(r, "u1");
  let used = 0;
  for (const ability of ABILITIES) for (let i = 0; i < 4; i++) {
    const s = await start(r, "u1", solo), set = setupOf(s.seed, 3), seats = set.seats.map((p, n) => ({ ...p, ab: n ? abilityChoice(`${s.seed}:${n}`)[0] : ability }));
    const { g, moves } = playThrough({ ...set, seats });
    used += moves.some((m) => m[0] === "x");
    r.tick(5 * MIN);
    const data = { kind: "solo", gid: s.gid, moves, ...setup3, ability };
    if (moves.some((m) => m[0] === "x")) assert.equal(await reason(finish(r, "u1", { ...data, ability: null })), "bad_game", "an ability nobody had");
    assert.equal((await finish(r, "u1", data)).outcome, g.isDraw ? "draw" : g.winnerIndex === 0 ? "win" : "loss");
  }
  assert.ok(used > 6, `used ${used}`);
  const s = await start(r, "u1", solo);
  assert.equal(await reason(finish(r, "u1", { kind: "solo", gid: s.gid, moves: [], ...setup3, ability: "gold" })), "input");
});
test("online: 2:2, special rules and abilities", async () => {
  const r = rig();
  for (let i = 0; i < 20; i++) {
    const variant = VARIANTS[i % VARIANTS.length], team = i % 2 === 0, ability = i % 3 !== 0, uids = team ? ["u1", "u2", "u3"] : ["u1", "u2"];
    const o = await online(r, uids, team ? 4 : 2, { mode: team ? "team" : "solo", variant, ability, game: i,
      players: uids.map((u, k) => member(u, { side: k ? 1 : 0, ab: ability ? (k ? "nonsense" : abilityChoice(`ABCDE:${i}:${member(u).clientId}`)[2]) : "peek" })) });
    const room = r.store.peek("rooms/ABCDE"), at = (u) => o.game().uids.indexOf(u);
    assert.deepEqual([room.variant, room.game, room.left, o.game().team], [variant, i + 1, o.g.left, team]);
    if (team) assert.deepEqual(["u1", "u2", "u3"].map((u) => at(u) % 2), [0, 1, 1], "the sides they chose");
    assert.equal(room.players[at("u1")].ab, ability ? abilityChoice(`ABCDE:${i}:${member("u1").clientId}`)[2] : null);
    assert.ok(room.players.every((p) => ABILITIES.includes(p.ab) === ability));
    o.playOn();
    const outs = await Promise.all(uids.map((u) => o.end(u)));
    outs.forEach((x, k) => {
      const seat = at(uids[k]), won = !o.g.isDraw && (team ? o.g.winnerIndex % 2 === seat % 2 : o.g.winnerIndex === seat);
      assert.equal(x.outcome, o.g.isDraw ? "draw" : won ? "win" : "loss");
      if (won) assert.equal(x.lr.delta, 5 + (team ? (seat % 2 ? 10 + 4 : 20) : 10), "the other side counts");
    });
  }
});
test("online: the win over an empty seat, and a cup's waiting room", async () => {
  const r = rig(), o = await online(r, ["u1", "u2"], 2);
  o.push({ n: 0, s: 0, a: "v" });
  assert.equal(await reason(o.end("u1")), "not_over", "the other one is there");
  Object.assign(o.g.players[1], { isAI: true, aiTakeover: true });
  assert.ok(play(o.g, 0, "v", { online: true }) && o.g.winnerIndex === 0);
  r.store.put("rooms/ABCDE", lobby(["u1", "u2"], 8, { mode: "cup" }));
  assert.equal(await reason(start(r, "u1", go)), "not_ready");
  r.store.put("rooms/ABCDE", lobby(["u1", "u2"], 2, { hostClientId: member("u2").clientId, players: [member("u1"), member("u2")] }));
  assert.equal(await reason(start(r, "u2", go)), "ok", "a cup's match: whoever came first deals");
  assert.equal(r.store.peek("rooms/ABCDE").hostIndex, 1);
});

test("missions: paid from what the server counted", async () => {
  const r = rig(), P = MISSION_PERIODS[0], m = periodMissions(P, T0, seededRng)[0];
  const claim = (data = { period: "day", slot: 0 }) => missionClaimCall(r.deps, call("u1", data));
  assert.equal(m.k, "games");
  assert.equal(await reason(claim()), "not_done", "no wallet");
  r.store.put("wallets/u1", { coins: 3, items: [], membershipUntil: 0, attendDay: 0, streak: 0, paid: 1, lots: [{ tx: "a", at: 1, left: 1 }] });
  assert.equal(await reason(claim()), "not_done");
  r.store.put("stats/u1", { rec: {}, miss: { day: { cur: P.cur(T0) - 1, n: { games: 99 } } } });
  assert.equal(await reason(claim()), "not_done", "yesterday's games");
  r.store.put("stats/u1", { rec: {}, miss: { day: { cur: P.cur(T0), n: { games: m.n } } } });
  const out = await claim();
  assert.deepEqual([out.coins, out.wallet.coins, out.wallet.paid, out.wallet.missionDone], [1, 4, 1, [0]]);
  assert.equal((await claim()).coins, 0, "once");
  assert.equal(r.store.peek("wallets/u1").coins, 4);
  assert.equal(await reason(claim({ period: "year", slot: 0 })), "input");
});
