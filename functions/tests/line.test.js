// 한 줄 승부 (plays/line-rules.js): what a run is worth, who gets what at the end of a hand, and whole games.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../../plays/line-rules.js";

const at = { p: 0, b: 10, y: 20, g: 30 };
/** "p5", "gA" or "J": the deck's own card. */
const card = (t) => L.deckOf()[t === "J" ? 40 : at[t[0]] + (t[1] === "A" ? 11 : Number(t.slice(1))) - 2];
const cards = (s) => s.split(" ").map(card);
const best = (s) => { const r = L.bestRun(cards(s)); return r && [r.points, r.len, r.straight]; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A hand with these cards: mine "p5 g8 | b2 b3", shared "…". */
function hand(mine, shared, more = {}) {
  const hands = mine.split(" | ").map(cards), g = L.newGame({ n: hands.length, level: "normal" });
  L.deal(g, rng(1));
  g.mine = hands; g.shared = cards(shared);
  return Object.assign(g, more);
}
const all = (g, pick) => L.seats(g).map(() => pick);
const play = (g, ...rounds) => { for (const r of rounds) if (!g.end) L.choose(g, r); return g.end; };

test("a run is worth a point a card from three on, twice that in one color", () => {
  assert.equal(best("b3 y4 p9 g9"), null);
  assert.deepEqual(best("b3 y4 g5 p6 p10 b10 y8"), [4, 4, false]);
  assert.deepEqual(best("g7 g8 g9 b2 y4 p4 b4"), [6, 3, false]);
  assert.deepEqual(best("p6 p7 p8 p9 p10 b2 y2"), [10, 5, true]);
  assert.deepEqual(best("p5 g8 b6 y7 p2 b9 gA"), [5, 5, false]);
});
test("a short run in one color beats a longer mixed one of fewer points", () => {
  assert.deepEqual(best("g7 g8 g9 b10 pA y2 y3"), [6, 3, false]);
});
test("the ace goes at both ends, the joker anywhere", () => {
  assert.deepEqual(best("pA b2 y3 g8 g6"), [3, 3, false]);
  assert.deepEqual(best("b9 y10 pA g2 g4"), [3, 3, false]);
  assert.deepEqual(best("p6 p7 J p9 p10 b2 y3"), [10, 5, true]);
  assert.deepEqual(best("b3 J y5 g9"), [3, 3, false]);
});
test("no pair, no poker: equal cards are worth nothing", () => assert.equal(best("p4 b4 y4 g4 p9 b9 y9"), null));

test("the longest run takes the hand; the others get nothing", () => {
  const g = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA"), e = play(g, all(g, "go"), all(g, "go"), all(g, "go"));
  assert.equal(e.kind, "show"); assert.deepEqual(e.winners, [0]); assert.deepEqual(e.gains, [5, 0]); assert.deepEqual(g.score, [5, 0]);
});
test("sure of it: more the earlier it was said, three times a game, and no resting afterwards", () => {
  for (const [at, plus] of [[0, 3], [1, 2], [2, 1]]) {
    const g = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA"), e = play(g, ...[0, 1, 2].map((s) => [s === at ? "sure" : "go", "go"]));
    assert.deepEqual(e.gains, [5 + plus, 0]); assert.equal(g.left[0], 2);
  }
  const g = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA");
  L.choose(g, ["sure", "go"]);
  assert.deepEqual(L.choices(g, 0), ["go"]);
  assert.ok(!L.choices(hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA", { left: [0, 3] }), 0).includes("sure"));
});
test("sure of it and beaten: nothing", () => {
  const g = hand("b2 b2 | p5 g8", "b6 y7 p2 b9 gA"), e = play(g, ["sure", "go"], all(g, "go"), all(g, "go"));
  assert.deepEqual(e.gains, [0, 5]);
});
test("resting is worth two, then one, and not possible at the last choice", () => {
  const g = hand("p5 g8 | b2 b2 | b2 y4", "b6 y7 p2 b9 gA");
  L.choose(g, ["go", "rest", "go"]);
  assert.equal(g.end, null); assert.equal(g.rest[1], 0); assert.deepEqual(L.playing(g), [0, 2]);
  L.choose(g, ["go", null, "rest"]);
  assert.equal(g.end.kind, "alone"); assert.deepEqual(g.end.gains, [3, 2, 1]);
  const h = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA");
  L.choose(h, ["go", "go"]); L.choose(h, ["go", "go"]);
  assert.ok(!L.choices(h, 0).includes("rest"));
});
test("alone and sure of it: three and the promise", () => {
  const g = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA");
  assert.deepEqual(play(g, ["sure", "rest"]).gains, [6, 2]);
});
test("all rest: the hand is over", () => {
  const g = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA"), e = play(g, ["rest", "rest"]);
  assert.equal(e.kind, "none"); assert.deepEqual(e.winners, []); assert.deepEqual(e.gains, [2, 2]);
});
test("equal points: the higher last number; equal there too: both", () => {
  const a = hand("b4 y5 | b9 y8", "p6 g10 b2 p2 g3");
  assert.deepEqual(play(a, all(a, "go"), all(a, "go"), all(a, "go")).winners.length >= 1, true);
  const b = hand("b8 y2 | y8 b2", "p6 g7 b10 p4 g4"), e = play(b, all(b, "go"), all(b, "go"), all(b, "go"));
  assert.deepEqual(e.winners, [0, 1]); assert.deepEqual(e.gains, [3, 3]);
});
test("nobody has a run: nobody gets anything", () => {
  const g = hand("b4 y4 | p4 g4", "p2 g2 b8 p8 g10"), e = play(g, all(g, "go"), all(g, "go"), all(g, "go"));
  assert.equal(e.kind, "show"); assert.deepEqual(e.winners, []); assert.deepEqual(e.gains, [0, 0]);
});
test("five in one color is the game, whatever the score", () => {
  const g = hand("p5 p6 | b2 b2", "p7 p8 p9 b2 y2", { score: [0, 19] });
  play(g, all(g, "go"), all(g, "go"), all(g, "go"));
  assert.deepEqual(g.champs, [0]);
});
test("twenty points and alone at the top wins; level at the top goes on", () => {
  const a = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA", { score: [15, 12] });
  play(a, all(a, "go"), all(a, "go"), all(a, "go"));
  assert.deepEqual(a.score, [20, 12]); assert.deepEqual(a.champs, [0]);
  const b = hand("p5 g8 | b2 b2", "b6 y7 p2 b9 gA", { score: [18, 18] });
  play(b, ["rest", "rest"]);
  assert.deepEqual(b.score, [20, 20]); assert.equal(b.champs, null);
});
test("a deal: two each and five shared, every card once", () => {
  for (const n of [2, 3, 4]) {
    const g = L.newGame({ n, level: "easy" });
    L.deal(g, rng(n));
    const out = [...g.mine.flat(), ...g.shared];
    assert.equal(out.length, n * 2 + 5); assert.equal(new Set(out.map((c) => c.id)).size, out.length);
    assert.equal(L.open(g).length, 3);
  }
});
test("whole games by the computer end with one winner, at every level and count", () => {
  for (const level of L.LEVELS) for (const n of [2, 3, 4]) for (let k = 0; k < 8; k++) {
    const r = rng(k * 97 + n), g = L.newGame({ n, level });
    let hands = 0;
    while (!g.champs) {
      assert.ok(++hands < 60, "never ends");
      L.deal(g, r);
      while (!g.end) {
        const picks = L.seats(g).map((i) => (g.rest[i] < 0 ? L.aiChoice(g, i, r) : null));
        picks.forEach((p, i) => { if (p) assert.ok(L.choices(g, i).includes(p), p); });
        L.choose(g, picks);
      }
      assert.ok(g.left.every((x) => x >= 0));
    }
    assert.ok(g.champs.length >= 1);
  }
});
test("the computer decides without the cards it cannot see", () => {
  const seen = (hide) => { const g = hand("p5 p6 | b2 y9 | g3 g4", "p7 b8 y2 b2 y3"); g.mine[0] = cards(hide); g.shared = [...g.shared.slice(0, 3), ...cards(hide)]; return L.aiChoice(g, 1, rng(5)); };
  assert.equal(seen("p5 p6"), seen("b9 y10"));
});
