// 오늘의 퍼즐: two years of puzzles from plays/puzzle-maker.js, looked at again with nothing but the
// real rules. The maker has a fast search of its own, so everything here goes through engine.js.
import test from "node:test";
import assert from "node:assert/strict";
import * as Rules from "../src/engine.js";
import { lastResort, makePuzzle, nextTurn, puzzleGame, shapeOf, solves, TURNS } from "../../plays/puzzle-maker.js";

const FIRST = Date.UTC(2026, 11, 28) / 86400000, DAYS = 730;
const NAMES = ["easy", "normal", "hard"];

const name = (m) => (m.type === "joker" ? `J${m.id}` : `${m.hand}>${m.floor}`);
/** What a list of moves comes down to when their order doesn't count. */
const answerOf = (moves) => moves.map(name).sort().join(" ");
const play = (g, m) => (m.type === "joker" ? Rules.bankJoker(g, 0, m.id) : Rules.capture(g, 0, m.hand, m.floor));

/** Every answer of up to n turns, by trying all moves in all orders on copies of the game. → Map of answer → moves */
function allAnswers(p, n = p.n) {
  const answers = new Map(), been = new Set();
  const copy = (g) => ({ ...g, floor: g.floor.slice(), players: g.players.map((q) => ({ ...q, hand: q.hand.slice(), score: q.score.slice() })) });
  const step = (g, path) => {
    // The same moves in another order lead to the same table: it is looked at once.
    const here = answerOf(path), left = n - path.length;
    if (been.has(here)) return;
    been.add(here);
    // One card a turn: a straight that lacks more cards than there are turns can't be finished.
    if (!left || Rules.straightNeed(g.players[0].score, g.colors) > left) return;
    const go = (move) => {
      const h = copy(g), way = path.concat([move]);
      assert.ok(play(h, move));
      if (Rules.checkStraight(h, 0)) answers.set(answerOf(way), way);
      else { nextTurn(h); step(h, way); }
    };
    for (const c of g.players[0].hand) {
      if (c.isJoker) go({ type: "joker", id: c.id });
      for (const f of g.floor) if (Rules.canTake(g, 0, c, f)) go({ type: "capture", hand: c.id, floor: f.id });
    }
  };
  step(puzzleGame(p), []);
  return answers;
}
/** How many cards the answer takes in each place it uses, most first. */
function sizesOf(p) {
  const place = new Map(p.floor.map((c, i) => [c.id, i])), taken = new Map();
  for (const m of p.answer) if (m.type !== "joker") { const at = place.get(m.floor); place.set(m.hand, at); taken.set(at, (taken.get(at) || 0) + 1); }
  return [...taken.values()].sort((a, b) => b - a);
}
/** The shape of an answer, read off its moves: how many cards go in each place, a joker laid down, a prism used. */
function shapeRead(p) {
  if (p.answer.some((m) => m.type === "joker")) return "joker";
  if (p.answer.some((m) => p.hand.find((c) => c.id === m.hand).isPrism)) return "prism";
  const sizes = sizesOf(p);
  return p.n === 4 ? sizes.join("+") : sizes[0] === 1 ? "apart" : sizes.length === 1 ? "chain" : "mixed";
}
const text = (c) => (c.isJoker ? "J" : c.isPrism ? `*${c.value}` : c.color + c.value);
const layout = (p) => [p.floor, p.hand, p.score].map((l) => l.map(text).sort().join()).join("|");

const SHAPES = ["apart", "chain", "mixed", "2+1+1", "2+2", "3+1", "joker", "prism"];
const made = [], times = [[], [], []];
test("a puzzle of every level on every day, in time", () => {
  makePuzzle(1, 2);   // the first one also warms the code up
  for (let d = 0; d < DAYS; d++) for (let level = 0; level < 3; level++) {
    const t = performance.now(), p = makePuzzle(FIRST + d, level);
    times[level].push(performance.now() - t);
    made.push({ d, level, p });
  }
  times.forEach((l, k) => {
    const s = l.slice().sort((a, b) => a - b), mean = s.reduce((a, b) => a + b) / s.length;
    console.log(`${NAMES[k]}: mean ${mean.toFixed(1)} ms, 95% ${s[Math.floor(s.length * 0.95)].toFixed(1)} ms, worst ${s.at(-1).toFixed(1)} ms`);
    assert.ok(mean < 60);
  });
});

test("dealt from a real deck, small enough for the screen, nothing solved at the start", () => {
  for (const { level, p } of made) {
    const cards = [...p.floor, ...p.hand, ...p.score], seen = {};
    assert.equal(p.n, TURNS[level]);
    assert.ok(p.floor.length <= 8 && p.hand.length <= 8 && p.score.length <= 8 && p.hand.length >= p.n);
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
    assert.equal(p.colors.length, new Set(p.colors).size);
    for (const c of cards) {
      assert.ok(!c.isReset && (c.isJoker || (c.value >= 2 && c.value <= Rules.ACE)));
      assert.ok(c.isJoker || c.isPrism ? c.color === null : p.colors.includes(c.color));
      seen[text(c)] = (seen[text(c)] || 0) + 1;
    }
    assert.deepEqual(p.prismRanks, [...new Set(cards.filter((c) => c.isPrism).map((c) => c.value))].sort((a, b) => a - b));
    assert.ok(p.prismRanks.length <= 2);
    // As in buildDeck: two of a card, one and a prism a color for a prism rank, two jokers.
    for (const [k, n] of Object.entries(seen)) assert.ok(n <= (k[0] === "*" ? p.colors.length : p.prismRanks.some((v) => k === `${p.colors.find((c) => k.startsWith(c))}${v}`) ? 1 : 2), k);
    assert.equal(Rules.findStraight(p.score, p.colors), null);
  }
});

test("one answer and only one, not a turn sooner", () => {
  for (const { d, level, p } of made) {
    assert.ok(solves(p, p.answer));
    // Wins in fewer turns would be answers too, so exactly this one means neither exists.
    assert.deepEqual([...allAnswers(p).keys()], [answerOf(p.answer)], `${NAMES[level]} of day ${d}`);
  }
});

test("the shapes take turns: evenly, and never three days in a row", () => {
  for (let level = 0; level < 3; level++) {
    const shapes = made.filter((m) => m.level === level).map(({ d, p }) => { const s = shapeRead(p); assert.equal(s, shapeOf(FIRST + d, level)); return s; });
    const kinds = SHAPES.filter((s) => shapes.includes(s)), count = kinds.map((k) => shapes.filter((s) => s === k).length);
    console.log(`${NAMES[level]}: ${kinds.map((k, i) => `${k} ${(count[i] / DAYS * 100).toFixed(1)}%`).join(", ")}`);
    assert.equal(kinds.length, level ? 5 : 4);
    assert.ok(Math.max(...count) - Math.min(...count) <= 3);
    assert.ok(!shapes.some((s, i) => s === shapes[i - 1] && s === shapes[i - 2]));
  }
  // Hard ones always take back a card just put down, and use more than one place.
  for (const { level, p } of made) if (level === 2) { const sizes = sizesOf(p); assert.ok(sizes[0] > 1 && sizes.length > 1); }
});

test("wrong ways tempt: first moves that bring the straight closer and can't win any more", () => {
  const near = [0, 0, 0], all = [0, 0, 0];
  for (const { level, p } of made) {
    const g = puzzleGame(p), now = Rules.straightNeed(p.score, g.colors), right = new Set(p.answer.map(name));
    if (now < 2) continue;   // one card missing: only the win brings the straight closer
    // Any first move outside the only answer has lost already.
    const wrong = p.hand.flatMap((h) => p.floor.filter((f) => Rules.canTake(g, 0, h, f) && !right.has(`${h.id}>${f.id}`) && Rules.straightNeed(p.score.concat([f]), g.colors) < now));
    all[level]++;
    if (wrong.length >= [1, 1, 2][level]) near[level]++;
  }
  console.log(`tempting first moves: ${NAMES.map((n, i) => `${n} ${near[i]}/${all[i]}`).join(", ")}`);
  near.forEach((n, i) => assert.ok(n > all[i] * 0.95));
});

test("the same day gives the same puzzle, and no two in a year are alike", () => {
  for (let d = 0; d < DAYS; d += 37) for (let level = 0; level < 3; level++) assert.deepEqual(makePuzzle(FIRST + d, level), made[d * 3 + level].p);
  const last = new Map();
  for (const { d, p } of made) {
    const k = layout(p);
    assert.ok(!(last.has(k) && d - last.get(k) <= 366), `day ${d} repeats`);
    last.set(k, d);
  }
});

test("straights and colors change from day to day", () => {
  for (let level = 0; level < 3; level++) {
    const kinds = made.filter((m) => m.level === level).map(({ p }) => {
      const g = puzzleGame(p);
      p.answer.forEach((m, i) => { if (i) nextTurn(g); play(g, m); });
      const s = Rules.checkStraight(g, 0);
      return s.color + s.start;
    });
    assert.equal(new Set(kinds.slice(0, 84)).size >= 24, true, `${NAMES[level]}: ${new Set(kinds.slice(0, 84)).size} kinds in twelve weeks`);
    assert.ok(kinds.filter((k, i) => k === kinds[i - 1]).length < DAYS * 0.06);
  }
});

test("the last resort is a proper puzzle too", () => {
  for (let day = 0; day < 4; day++) for (let level = 0; level < 3; level++) {
    const p = lastResort(day, level);
    assert.deepEqual([...allAnswers(p).keys()], [answerOf(p.answer)]);
  }
});
