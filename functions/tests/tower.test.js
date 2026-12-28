// 탑 오르기 (plays/tower-data.js): the charms are legal, the offers hold, every floor can be finished.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/engine.js";
import * as T from "../../plays/tower-data.js";
T.use(R);

const FLOORS = Array.from({ length: T.TOP }, (_, i) => i + 1);
const AVATARS = Array.from({ length: 40 }, (_, i) => "a" + i).concat(Object.values(T.BOSSES).map((b) => b.id));
// Every mod engine.js knows, by the kind of its value.
const NUMBER = ["reach", "mix", "prisms", "draw", "prismDraw", "twinDraw", "firstExtra", "every", "startJoker", "startBomb", "startPrism", "startAce", "startHand", "startScore", "foeHand", "near", "spy"];
const FLAG = ["a2", "ten9", "aceHigh", "tenAny", "jokerBy", "prismBy", "jokerFree", "goFirst", "foeRest", "flip"];
const legal = (mods) => Object.entries(mods).every(([k, v]) =>
  NUMBER.includes(k) ? Number.isInteger(v) && v > 0 : FLAG.includes(k) ? v === true : k === "bombBack" ? ["game", "turn"].includes(v) : k === "low" && v.every((c) => R.ALL_COLORS.includes(c)));
/** Floors won one after another, the charms taken by `pick`. */
function climb(seed, pick, visit = () => {}) {
  let run = T.newRun("u", seed);
  while (run.floor < T.TOP) {
    run = T.won(run);
    const ids = T.offers(run);
    visit(run, ids);
    run = T.take(run, pick(ids, run));
  }
  return run;
}
const seats = (n, charms) => {
  const f = T.floorOf(n), mine = T.seatOf(charms);
  return [{ mods: mine.mods, ab: mine.ab }].concat(Array.from({ length: f.foes }, (_, i) => (f.boss && !i ? { mods: f.boss.mods, isAI: true } : { isAI: true })));
};

test("twenty floors, a boss on every fifth", () => {
  for (const n of FLOORS) {
    const f = T.floorOf(n);
    assert.ok(["easy", "normal", "hard"].includes(f.level) && f.foes >= 1 && f.foes <= 3, "floor " + n);
    assert.equal(!!f.boss, n % 5 === 0);
    if (f.boss) assert.ok(legal(f.boss.mods) && f.boss.tag && f.boss.rule);
  }
  assert.deepEqual([5, 10, 15, 20].map((n) => T.BOSSES[n].id), ["hippo", "crab", "snake", "rhino"]);
});

test("opponents: the boss first, never the player's own avatar, nobody twice at a table", () => {
  for (let s = 0; s < 40; s++) for (const n of FLOORS) {
    const foes = T.foesOf("seed" + s, n, AVATARS, "a" + s), f = T.floorOf(n);
    assert.equal(foes.length, f.foes);
    assert.equal(new Set(foes).size, foes.length);
    assert.ok(foes.every((k) => AVATARS.includes(k)) && !foes.includes("a" + s));
    assert.deepEqual(foes.filter((k) => Object.values(T.BOSSES).some((b) => b.id === k)), f.boss ? [f.boss.id] : []);
    assert.deepEqual(T.foesOf("seed" + s, n, AVATARS, "a" + s), foes);
  }
});

test("charms: known mods, a name and a sentence, one kind of effect each", () => {
  assert.equal(new Set(T.CHARMS.map((c) => c.id)).size, T.CHARMS.length);
  assert.equal(new Set(T.CHARMS.map((c) => c.name)).size, T.CHARMS.length);
  for (const c of T.CHARMS) {
    assert.ok(c.name && /[.]$/.test(c.desc) && c.tone, c.id);
    assert.equal([c.mods, c.ab, c.special].filter(Boolean).length, 1, c.id);
    if (c.mods) assert.ok(legal(c.mods), c.id);
    if (c.ab) assert.ok(R.ABILITIES.includes(c.ab), c.id);
  }
});

test("offers: three or four different charms that are of use, the same ones when asked again", () => {
  for (let s = 0; s < 150; s++) {
    const end = climb("offer" + s, (ids, run) => ids[(s + run.floor) % ids.length], (run, ids) => {
      assert.equal(ids.length, run.charms.includes("choice") ? 4 : 3);
      assert.equal(new Set(ids).size, ids.length);
      assert.deepEqual(T.offers(JSON.parse(JSON.stringify(run))), ids);
      const foes = T.floorOf(run.floor + 1).foes;
      for (const id of ids) {
        assert.ok(!run.charms.includes(id), id);
        if (T.charm(id).ab) assert.ok(!run.charms.some((x) => T.charm(x).ab), "a second ability");
        assert.ok(id !== "heart" || run.hearts < T.HEARTS, "a heart when none is missing");
        assert.ok((id !== "yellow" || foes >= 2) && (id !== "green" || foes >= 3), "a colour that is not in the game");
      }
    });
    const mine = T.seatOf(end.charms);
    assert.ok(legal(mine.mods));
    assert.deepEqual(T.cleanRun(JSON.parse(JSON.stringify(end))), end);
  }
});

test("charms held together add up", () => {
  assert.deepEqual(T.seatOf(["pink", "blue", "hand", "first", "swap", "choice"]), { mods: { low: ["PINK", "BLUE"], startHand: 2, goFirst: true }, ab: "swap" });
  assert.deepEqual(T.charm("pink").mods.low, ["PINK"], "the charm itself is left alone");
});

test("hearts, falling back and going on", () => {
  let run = T.newRun("u", "seed0");
  run = T.lost(T.lost(run, "x"), "x");
  assert.deepEqual([run.hearts, run.floor, run.seed], [1, 1, "seed0"]);
  run = T.take(T.won(run), "heart");
  assert.deepEqual([run.hearts, run.floor, run.charms.length], [2, 2, 0]);
  for (const id of ["ace", "hand", "blue", "dash", "reach"]) run = T.take(T.won(run), id);
  assert.deepEqual([run.floor, run.base.floor, run.base.charms.length], [7, 6, 4]);
  run = T.lost(T.lost(run, "next1"), "next1");
  assert.deepEqual([run.floor, run.hearts, run.charms, run.seed, run.at], [6, 3, ["ace", "hand", "blue", "dash"], "next1", "tower"]);
  assert.equal(T.won({ ...run, floor: T.TOP }).at, "top");
});

test("what the device kept is checked", () => {
  const good = T.take(T.won(T.newRun("u", "seed0")), "ace");
  assert.deepEqual(T.cleanRun(good), good);
  for (const bad of [null, 1, "x", [], {}, { ...good, v: 2 }, { ...good, seed: "<b>" }, { ...good, floor: 21 }, { ...good, floor: "2" }, { ...good, hearts: 4 }, { ...good, hearts: 0 }, { ...good, charms: ["nope"] },
    { ...good, charms: ["ace", "hand"] }, { ...good, charms: "ace" }, { ...good, at: "sky" }, { ...good, base: null }, { ...good, base: { floor: 3, charms: [] } }, { ...good, base: { floor: 6, charms: [] } }]) assert.equal(T.cleanRun(bad), null, JSON.stringify(bad));
});

test("cards promised for the start are in the hand", () => {
  for (let s = 0; s < 60; s++) {
    const g = R.newGame({ seed: "start" + s, seats: seats(20, ["joker", "bomb", "ace", "hand"]), difficulty: "hard" }), mine = g.players[0].hand;
    assert.ok(mine.some((c) => c.isJoker) && mine.some((c) => c.isReset) && mine.some((c) => c.value === R.ACE), "start" + s);
    assert.ok(g.players[1].hand.some((c) => c.isReset), "the boss's bomb");
    assert.equal(mine.length, 8 + 5);
  }
});

test("every floor's game ends", () => {
  for (const n of FLOORS) for (let k = 0; k < 12; k++) {
    let charms = [];
    if (n > 1) climb(`play${n}:${k}`, (ids) => ids[k % ids.length], (run) => { if (run.floor === n - 1) charms = run.charms; });
    const g = R.autoPlay({ seed: `floor${n}:${k}`, seats: seats(n, charms), difficulty: T.floorOf(n).level });
    assert.ok(g.gameOver && (g.isDraw || g.winnerIndex !== null), "floor " + n);
  }
});
