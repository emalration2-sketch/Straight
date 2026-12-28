// Looks for challenge deals that are alike in difficulty: node scan.mjs <from> <to> <file> [seconds]
// Writes a line for each: number, turns a careful player needs on average, games lost of 24, winning color.
import { appendFileSync, writeFileSync } from "node:fs";
import { dealOf, playOnce, solve } from "./measure.mjs";
import { seededRng } from "../../functions/src/engine.js";

const [from, to, file, seconds = "50"] = process.argv.slice(2), end = Date.now() + seconds * 1000;
writeFileSync(file, "");
let n = +from, kept = 0;
for (; n < +to && Date.now() < end; n++) {
  const seed = `straight-daily-${n}`, g = dealOf(seed);
  // A bomb in hand is a free new floor, which the search leaves out.
  if (g.players[0].hand.some((c) => c.isReset)) continue;
  // Nobody can win in 5, and 6 can be found by looking at the table.
  if (solve(g, 5) || !solve(g, 6, false)) continue;
  const dice = seededRng(`player:${seed}`), some = (k) => Array.from({ length: k }, () => playOnce(seed, dice)), first = some(6), rough = first.reduce((a, b) => a + b) / 6;
  if (!first.every(Boolean) || rough < 6.5 || rough > 11.5) continue;   // far from what make.mjs keeps
  const turns = first.concat(some(18)), done = turns.filter(Boolean);
  appendFileSync(file, `${n} ${(done.reduce((a, b) => a + b) / done.length).toFixed(2)} ${24 - done.length} ${turns.filter((t) => t === 6).length}\n`);
  kept++;
}
console.log(`${from}..${n}: ${kept} kept`);
