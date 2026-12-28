// 친구 대회: the bracket (plays/cup.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanCup, pairUp, roundsAhead, tidy } from "../../plays/cup.js";

const start = (n) => ({ id: 1, rounds: [{ m: pairUp(Array.from({ length: n }, (_, i) => i), 0) }], out: {}, champion: null, endedAt: 0 });
const last = (c) => c.rounds.at(-1).m;

test("every size ends with one winner, and nobody waits twice in a row", () => {
  for (let n = 3; n <= 8; n++) for (let run = 0; run < 40; run++) {
    const c = start(n), ahead = roundsAhead(last(c).length);
    let games = 0;
    while (!c.endedAt) {
      const m = last(c).find((x) => x.w === null);
      m.w = Math.random() < 0.5 ? m.a : m.b;
      games++;
      tidy(c, 1);
    }
    assert.equal(games, n - 1);
    assert.deepEqual(c.rounds.slice(1).map((r) => r.m.length), ahead);
    assert.ok(c.champion !== null && c.rounds.length <= 3);
    c.rounds.forEach((r, i) => { const f = r.m.find((x) => x.b === null); if (f && i) assert.ok(!c.rounds[i - 1].m.some((x) => x.b === null && x.a === f.a)); });
  }
});

test("those who leave lose, now and in the rounds to come", () => {
  const c = start(5);
  c.out[4] = true;                       // the one waiting for the next round
  last(c)[0].w = 0;
  tidy(c, 1);
  assert.equal(c.rounds.length, 1);
  last(c)[1].w = 2;
  tidy(c, 1);
  assert.equal(c.rounds.length, 3);      // 4 is out: 0 goes through, 2 waited
  assert.deepEqual(last(c).map((m) => [m.a, m.b].sort()), [[0, 2]]);
  c.out[0] = true;
  tidy(c, 9);
  assert.deepEqual([c.champion, c.endedAt], [2, 9]);
  const gone = start(3);
  for (const i of [0, 1, 2]) gone.out[i] = true;
  tidy(gone, 5);
  assert.deepEqual([gone.champion, gone.endedAt], [null, 5]);
});

test("a bracket somebody tampered with", () => {
  const players = [{}, {}, {}];
  assert.equal(cleanCup(null, players), null);
  assert.equal(cleanCup({ rounds: [{ m: "x" }] }, players), null);
  const c = cleanCup({ id: "7", rounds: [{ m: [{ a: 0, b: 1, w: 2, room: "<b>", at: "x" }, { a: 9, b: 1 }, { a: 2, b: null, w: 2 }] }], out: { 1: 1, 77: 1 }, champion: 5 }, players);
  assert.deepEqual(c, { id: 7, rounds: [{ m: [{ a: 0, b: 1, w: null, room: null, at: 0, n: 0 }, { a: 2, b: null, w: 2, room: null, at: 0, n: 0 }] }], out: { 1: true }, champion: null, endedAt: 0 });
});
