// 모험: the table of stages, and that every stage can be played and won.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as R from "../src/engine.js";
import { foesOf, HABITS, isOpen, REGIONS, STAGES, STARS, starsAt } from "../../plays/adventure-data.js";

const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

test("six regions of eight, 144 stars, every opponent is a character of the game and comes first once", () => {
  assert.equal(REGIONS.length, 6);
  assert.ok(REGIONS.every((r, i) => r.id === i + 1 && r.stages.length === STAGES));
  assert.equal(REGIONS.length * STAGES * STARS.length, 144);
  const arts = new Set([...page.matchAll(/\{ art:"(\w+)",/g)].map((m) => m[1])), faces = REGIONS.flatMap((r) => r.stages.map((s) => s[0][0]));
  for (const r of REGIONS) for (const s of r.stages) {
    assert.ok(s.length <= 3);
    for (const [art, level, ...habits] of s) assert.ok(arts.has(art) && R.LEVELS.includes(level) && habits.length && habits.every((h) => HABITS[h]), art);
    // 옐로우 comes with three players, 그린 with four
    if (s.length < 2) assert.ok(!s.some((f) => f.includes("yellow")));
    if (s.length < 3) assert.ok(!s.some((f) => f.includes("green")));
  }
  assert.equal(new Set(faces).size, 48);
});

test("each stage opens with the one before it", () => {
  assert.deepEqual([isOpen({}, 1, 1), isOpen({}, 1, 2), isOpen({}, 2, 1)], [true, false, false]);
  const adv = { 1: [1, 3, 5, 7, 1, 1, 1, 1] };
  assert.deepEqual([isOpen(adv, 1, 8), isOpen(adv, 2, 1), isOpen(adv, 2, 2), isOpen({ 1: [6] }, 1, 2)], [true, true, false, false]);
  assert.deepEqual([starsAt(adv, 1, 3), starsAt(adv, 4, 3), starsAt({ 1: 5 }, 1, 1)], [5, 0, 0]);
});

test("a player who only plays well wins every stage now and then", () => {
  for (const r of REGIONS) for (let s = 1; s <= STAGES; s++) {
    const foes = foesOf(r.id, s);
    let wins = 0;
    for (let i = 0; i < 24 && wins < 3; i++) {
      const g = R.autoPlay({ seed: `adv${r.id}-${s}-${i}`, seats: [{ isAI: true, prof: { base: "hard" } }, ...foes.map((f) => ({ isAI: true, prof: f.prof }))] });
      assert.ok(g.gameOver);
      if (!g.isDraw && g.winnerIndex === 0) wins++;
    }
    assert.ok(wins >= 3, `${r.id}-${s}: ${wins}`);
  }
});
