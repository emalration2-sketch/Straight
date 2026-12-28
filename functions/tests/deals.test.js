// The challenge's deals (src/deals.js): a new one every day, the same for everybody, all alike in difficulty.
import assert from "node:assert/strict";
import { test } from "node:test";
import { challengeSeed, DEAL_COUNT } from "../src/deals.js";
import { ENGINE_V as v, replaySolo } from "../src/engine.js";
import { gameStartCall } from "../src/judge.js";
import { kstDay } from "../src/progress.js";
import { dealOf, solve } from "../../tools/challenge/measure.mjs";
import { call, DAY, rig, T0 } from "./helpers.js";

const FIRST = kstDay(Date.parse("2026-12-30T00:00:00+09:00"));

test("ten years without the same deal twice", () => {
  const seeds = Array.from({ length: DEAL_COUNT }, (_, i) => challengeSeed(FIRST + i));
  assert.ok(DEAL_COUNT >= 3650);
  assert.equal(new Set(seeds).size, DEAL_COUNT);
  seeds.forEach((s) => assert.match(s, /^straight-daily-\d+$/));
  assert.equal(challengeSeed(FIRST + DEAL_COUNT), seeds[0]);
});
test("the last days of the old way", () => {
  assert.equal(challengeSeed(FIRST - 1), "straight-season-2026-12");
});
test("everybody gets the deal of the Korean day, and another one after midnight", async () => {
  const r = rig(), start = (uid) => gameStartCall(r.deps, call(uid, { v, kind: "daily" }));
  r.tick(Date.parse("2027-01-05T00:00:00+09:00") - T0);
  const morning = await start("u1");
  r.tick(DAY - 1000);
  const night = await start("u2");
  assert.deepEqual([morning.day, night.day, night.seed], ["2027-01-05", "2027-01-05", morning.seed]);
  r.tick(1000);
  const next = await start("u1");
  assert.equal(next.day, "2027-01-06");
  assert.notEqual(next.seed, morning.seed);
});
test("6 turns are the best on every day, and can be found by looking at the table", () => {
  for (let i = 0; i < DEAL_COUNT; i += 12) {
    const seed = challengeSeed(FIRST + i), g = dealOf(seed);
    assert.ok(!g.players[0].hand.some((c) => c.isReset), seed);
    assert.equal(solve(g, 5), null, seed);
    const way = solve(g, 6, false), r = replaySolo({ seed, seats: [{}], daily: true }, way.moves);
    assert.deepEqual([r.g.winnerIndex, r.g.turnSeq + 1], [0, 6], seed);
  }
});
