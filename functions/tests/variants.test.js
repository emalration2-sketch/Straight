// The rules file: special rules, 2:2, abilities, charms and bosses.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as R from "../src/engine.js";

const seatsOf = (n, more = {}) => Array.from({ length: n }, (_, i) => ({ isAI: true, ...(i ? {} : more) }));
const cardsIn = (g) => g.players.reduce((n, p) => n + p.hand.length + p.score.length, g.floor.length + g.centerDeck.length);
const C = (id, color, value, more = {}) => ({ id, color, value, isJoker: false, isReset: false, isPrism: false, ...more });
const joker = (id) => C(id, null, null, { isJoker: true });

test("every rule, with 2 to 4 players, comes to an end and keeps its cards", () => {
  for (const variant of [null, ...R.VARIANTS]) for (let i = 0; i < 24; i++) {
    const n = 2 + (i % 3), setup = { seed: `${variant}-${i}`, seats: seatsOf(n), variant, difficulty: R.LEVELS[i % 3] };
    const start = cardsIn(R.newGame(setup)), g = R.autoPlay(setup), again = R.autoPlay(setup), r = R.rulesFor(variant);
    assert.ok(g.gameOver, `${variant} ${i} ends`);
    assert.ok(cardsIn(g) <= start && cardsIn(g) >= start - R.newGame(setup).centerDeck.length, "no card is made");
    assert.deepEqual([g.winnerIndex, g.turnSeq, g.isDraw], [again.winnerIndex, again.turnSeq, again.isDraw], "same seed, same game");
    if (g.isDraw) continue;
    assert.equal(g.winnerStraight.len ?? r.len, r.len);
    assert.equal(R.straightCards(R.pileOf(g, g.winnerIndex), g.winnerStraight, r).length, r.len);
  }
});

test("2:2: sides take turns, share one pile and win together", () => {
  let wins = [0, 0];
  for (let i = 0; i < 40; i++) {
    const g = R.autoPlay({ seed: `t${i}`, seats: seatsOf(4), team: true });
    assert.ok(g.turnOrder.every((s, k) => s % 2 !== g.turnOrder[(k + 1) % 4] % 2));
    assert.deepEqual([g.players[2].score.length, g.players[3].score.length], [0, 0]);
    if (!g.isDraw) {
      wins[g.winnerIndex % 2]++;
      const got = [0, 1, 2, 3].map((s) => R.outcomeOf ? R.sameSide(g, g.winnerIndex, s) : null);
      assert.equal(got.filter(Boolean).length, 2);
    }
  }
  assert.ok(wins[0] > 6 && wins[1] > 6, `wins ${wins}`);
});

test("written down online: a capture that lets the turn go on, and the win over an empty seat", () => {
  const g = R.newGame({ seed: "m", seats: seatsOf(2).map(() => ({ isAI: false })), variant: "twice" }), seat = R.currentSeat(g), o = 1 - seat;
  const free = (left) => { for (const h of g.players[seat].hand) for (const f of g.floor) if (!f.isJoker && !f.isReset && R.canTake(g, seat, h, f)) return `${left > 1 ? "m" : "c"}${h.id}-${f.id}`; return null; };
  const first = free(2);
  assert.ok(first && R.play(g, seat, first, { online: true }) && R.currentSeat(g) === seat);
  const second = free(1);
  if (second) { assert.equal(R.play(g, seat, second.replace("c", "m"), { online: true }), false, "it would end the turn"); assert.ok(R.play(g, seat, second, { online: true })); }
  assert.equal(R.play(g, seat, "v", { online: true }), false, "the other one is there");
  Object.assign(g.players[o], { isAI: true, aiTakeover: true });
  assert.equal(R.play(g, seat, "v"), false, "online only");
  assert.ok(R.play(g, seat, "v", { online: true }));
  assert.deepEqual([g.gameOver, g.winnerIndex, R.hasLeft(g.players[o])], [true, seat, true]);
});

test("special rules: what may be taken and what completes the straight", () => {
  const up = R.rulesFor("upside"), base = R.rulesFor(null);
  assert.deepEqual([R.isValidEat(C(1, "PINK", 3), C(2, "PINK", 8), base), R.isValidEat(C(1, "PINK", 3), C(2, "PINK", 8), up)], [false, true]);
  assert.deepEqual([R.isValidEat(C(1, "PINK", 8), C(2, "PINK", 3), base), R.isValidEat(C(1, "PINK", 8), C(2, "PINK", 3), up)], [true, false]);
  assert.ok(R.isValidEat(C(1, "PINK", 8), C(2, "BLUE", 8), up), "equal numbers, always");
  const run = (vs, colors) => vs.map((v, i) => C(i, colors[i % colors.length], v)), both = ["PINK", "BLUE"];
  assert.equal(R.findStraight(run([4, 5, 6, 7, 8], both), both, base), null);
  assert.equal(R.findStraight(run([4, 5, 6, 7, 8], both), both, R.rulesFor("rainbow")).start, 4);
  assert.equal(R.findStraight(run([4, 5, 6, 7, 8], ["PINK"]), both, R.rulesFor("six")), null);
  assert.equal(R.findStraight(run([4, 5, 6, 7, 8, 9], ["PINK"]), both, R.rulesFor("six")).start, 4);
  assert.equal(R.findStraight([...run([4, 5, 6, 7], ["PINK"]), joker(9)], both, base).color, "PINK");
});

test("뒤집힌 바닥: a wrong guess shows the card and ends the turn, and the place stays face down", () => {
  let seen = 0;
  for (let i = 0; i < 200 && seen < 5; i++) {
    const g = R.newGame({ seed: `d${i}`, seats: [{}, {}], variant: "down" }), seat = R.currentSeat(g), hand = g.players[seat].hand;
    const down = g.floor.filter((f) => f.down);
    assert.equal(down.length, 2);
    const no = down.flatMap((f) => hand.filter((h) => !h.isReset && !R.canTake(g, seat, h, f)).map((h) => [h, f]))[0];
    const yes = down.flatMap((f) => hand.filter((h) => !h.isReset && R.canTake(g, seat, h, f)).map((h) => [h, f]))[0];
    if (!no || !yes) continue;
    seen++;
    const g2 = structuredClone({ ...g, stream: null });
    assert.equal(R.missDown(g, seat, no[0].id, no[1].id).id, no[1].id);
    assert.deepEqual([!!no[1].down, g.left, g.players[seat].hand.length], [false, 0, hand.length]);
    assert.equal(R.missDown(g2, seat, yes[0].id, yes[1].id), null);
    const got = R.capture(g2, seat, yes[0].id, yes[1].id);
    assert.deepEqual([got.id, !!got.down, g2.floor.find((f) => f.id === yes[0].id).down], [yes[1].id, false, true]);
  }
  assert.equal(seen, 5);
});

test("두 장씩: two captures a turn", () => {
  const g = R.newGame({ seed: "tw", seats: [{}, {}], variant: "twice" });
  assert.equal(g.left, 2);
});

test("abilities: once a game, offered by the seed", () => {
  const offer = R.abilityChoice("abc");
  assert.equal(new Set(offer).size, 3);
  assert.deepEqual(offer, R.abilityChoice("abc"));
  assert.ok(offer.every((id) => R.ABILITIES.includes(id)));
  for (const ab of R.ABILITIES) for (let i = 0; i < 12; i++) {
    const g = R.autoPlay({ seed: `ab-${ab}-${i}`, seats: seatsOf(2 + (i % 3), { ab }) });
    assert.ok(g.gameOver, ab);
  }
  const g = R.newGame({ seed: "again", seats: [{ ab: "again" }, { ab: "again" }] }), seat = R.currentSeat(g);
  assert.ok(R.useAbility(g, seat));
  R.drawTwo(g, seat);
  R.endTurn(g);
  assert.equal(R.currentSeat(g), seat, "the turn comes again");
  assert.ok(!R.useAbility(g, seat), "not twice");
  R.drawTwo(g, seat);
  R.endTurn(g);
  assert.notEqual(R.currentSeat(g), seat);
});

test("bosses and charms change only their own seat", () => {
  const boss = (mods, i) => R.autoPlay({ seed: `boss-${i}`, seats: [{ isAI: true }, { isAI: true, mods }], difficulty: "hard" });
  for (const mods of [{ near: 1 }, { flip: true }, { spy: 2 }, { startBomb: 1, bombBack: "turn" }]) for (let i = 0; i < 12; i++) assert.ok(boss(mods, i).gameOver, JSON.stringify(mods));
  const mods = { low: ["PINK"], a2: true }, g = R.newGame({ seed: "m", seats: [{ mods }, {}] });
  g.floor[0] = C(900, "PINK", 9);
  assert.deepEqual([R.canTake(g, 0, C(901, "PINK", 2), g.floor[0]), R.canTake(g, 1, C(901, "PINK", 2), g.floor[0])], [true, false]);
  assert.ok(R.findStraight([11, 3, 4, 5, 6].map((v, i) => C(i, "PINK", v)), ["PINK"], R.rulesOf(g, 0)));
  assert.equal(R.findStraight([11, 3, 4, 5, 6].map((v, i) => C(i, "PINK", v)), ["PINK"], R.rulesOf(g, 1)), null);
  const armed = R.newGame({ seed: "n", seats: [{ mods: { startJoker: 1, startHand: 2 } }, {}] });
  assert.deepEqual([armed.players[0].hand.length, armed.players[1].hand.length], [11, 8]);
  assert.ok(armed.players[0].hand.some((c) => c.isJoker));
});
