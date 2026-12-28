import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { currentSeat, ENGINE_V, isValidEat, LEVELS, newGame, play, replayOnline, replaySolo, VARIANTS } from "../src/engine.js";
import { MISSION_PERIODS, WEEKLY_IDS } from "../src/progress.js";
import { goodMove, playThrough } from "./helpers.js";

const seatsOf = (n) => [{}, ...Array.from({ length: n - 1 }, () => ({ isAI: true }))];
const look = (g) => JSON.stringify([g.players.map((p) => [p.hand, p.score]), g.floor, g.centerDeck, g.turnSeq, g.winnerIndex, g.isDraw]);

test("the page loads this very version", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.equal(/functions\/src\/engine\.js\?v=(\d+)"/.exec(html)?.[1], String(ENGINE_V));
  assert.deepEqual([...html.matchAll(/\{ id:"(\w+)", emo:/g)].map((m) => m[1]), WEEKLY_IDS);
  assert.deepEqual([...WEEKLY_IDS].sort(), [...VARIANTS].sort());
  assert.equal(MISSION_PERIODS.length, 3);
});

test("a solo game replays to the same end, with every setup", () => {
  let bombs = 0, jokers = 0;
  for (let i = 0; i < 240; i++) {
    const setup = { seed: `solo-${i}`, seats: seatsOf(2 + (i % 3)), difficulty: LEVELS[i % 3], variant: [null, ...VARIANTS][i % 5] };
    const { g, moves } = playThrough(setup);
    const r = replaySolo(setup, moves);
    assert.equal(look(r.g), look(g));
    assert.equal(r.g.players.reduce((n, p) => n + p.hand.length + p.score.length, r.g.floor.length + r.g.centerDeck.length), 20 * setup.seats.length + (setup.variant === "jokers4" ? 4 : setup.variant === "nojoker" ? 0 : 2) + setup.seats.length - 1 + (setup.variant === "bombs" ? 2 : 0), "no card is lost or made");
    bombs += r.tally[0]?.bombsUsed ?? 0; jokers += r.tally[0]?.jokersBanked ?? 0;
  }
  assert.ok(bombs > 10 && jokers > 50, `bombs ${bombs}, jokers ${jokers}`);
});

test("moves that aren't allowed", () => {
  const setup = { seed: "x", seats: seatsOf(2) };
  const { moves } = playThrough(setup);
  const g0 = newGame(setup);
  assert.equal(replaySolo(setup, ["c999-1"]), null);
  assert.equal(replaySolo(setup, ["j1", ...moves]), null);
  assert.equal(replaySolo(setup, [...moves, "d"]), null, "nothing after the end");
  assert.equal(replaySolo(setup, ["i"]), null);
  assert.equal(replaySolo(setup, ["f"]), null);
  assert.equal(replaySolo(setup, ["r"]), null);
  assert.equal(replaySolo({ ...setup, seed: "y" }, moves)?.g.gameOver ?? false, false, "the same moves on another deal");
  const mine = g0.players[0].hand, no = mine.flatMap((h) => g0.floor.filter((f) => !h.isJoker && !isValidEat(h, f)).map((f) => `c${h.id}-${f.id}`))[0];
  assert.equal(play({ ...structuredClone({ ...g0, stream: null }), currentTurnPos: g0.turnOrder.indexOf(0) }, 0, no), false, "a card that can't be taken");
});

test("a joker in hand takes any floor card", () => {
  for (let i = 0; ; i++) {
    const g = newGame({ seed: `j${i}`, seats: seatsOf(2) }), joker = g.players[0].hand.find((c) => c.isJoker);
    if (!joker || currentSeat(g) !== 0) continue;
    const got = g.floor[3];
    assert.equal(play(g, 0, `c${joker.id}-${got.id}`), true);
    assert.equal(g.floor[3].id, joker.id);
    break;
  }
});

test("online: turns, time-outs, stand-ins, coming back, giving up", () => {
  const setup = { seed: "o1", seats: [{}, {}] };
  const g = newGame(setup), [a, b] = g.turnOrder;
  const on = { online: true };
  assert.equal(play(g, b, "d", on), false, "not their turn");
  assert.equal(play(g, a, "t", { online: true, waited: 59999 }), false, "too early to call the time");
  assert.equal(play(g, a, "t", { online: true, waited: 60000 }), true);
  assert.equal(play(g, b, "i", on), false, "a person's turn is not the AI's");
  play(g, b, "d", on);
  assert.equal(play(g, a, "t", { online: true, waited: 29999 }), false);
  assert.equal(play(g, a, "t", { online: true, waited: 30000 }), true, "the second time is shorter");
  assert.deepEqual([g.players[a].isAI, g.players[a].aiTakeover], [true, true]);
  play(g, b, "d", on);
  assert.equal(play(g, a, "d", on), false, "the AI holds the seat");
  assert.equal(play(g, a, "i", on), true);
  assert.equal(g.players[a].aiTurns, 1);
  assert.equal(play(g, a, "r", on), true);
  assert.equal(play(g, a, "r", on), false);
  play(g, b, goodMove(g), on);
  assert.equal(play(g, a, "f", on), true);
  assert.deepEqual([g.gameOver, g.winnerIndex, g.players[a].aiTurns], [true, b, 3]);
  assert.equal(play(g, b, "d", on), false, "over");
});

test("online: the log alone gives the same game, whatever junk is in it", () => {
  for (let i = 0; i < 60; i++) {
    const people = 2 + (i % 2), setup = { seed: `log${i}`, seats: Array.from({ length: 3 }, (_, k) => ({ isAI: k >= people })), difficulty: LEVELS[i % 3] };
    const g = newGame(setup), log = [];
    const add = (s, a, w) => { if (!play(g, s, a, { online: true, waited: w })) throw new Error(a); log.push({ s, a, ...(w ? { w } : {}) }); };
    for (let k = 0; !g.gameOver; k++) {
      const s = currentSeat(g);
      if (k % 5 === 0) log.push({ s: 0, a: "c200-201" }, { s: (s + 1) % 3, a: "d" }, { s, a: "t", w: 100 });
      if (k === 11 && people === 3) { add(1, "f"); continue; }
      add(s, g.players[s].isAI ? "i" : goodMove(g));
    }
    assert.equal(look(replayOnline(setup, log).g), look(g));
  }
});
