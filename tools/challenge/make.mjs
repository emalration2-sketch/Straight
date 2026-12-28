// Writes functions/src/deals.js from the lines scan.mjs found: node make.mjs <file> [<file> ...]
// Kept are deals of one difficulty: a careful player needs 7.5 to 10.5 turns on average and always gets
// there, but seldom in the best 6. Run again only if dealing, drawing or taking cards changes in
// engine.js; days that are over are not needed any more.
import { readFileSync, writeFileSync } from "node:fs";
import { seededRng, shuffle } from "../../functions/src/engine.js";

const DAYS = 3650, FIRST = "2026-12-30";
const rows = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").trim().split("\n")).map((l) => l.split(" ").map(Number));
const good = [...new Set(rows.filter(([, turns, lost, best]) => turns >= 7.5 && turns <= 10.5 && !lost && best <= 6).map(([n]) => n))].sort((a, b) => a - b);
if (good.length < DAYS) throw new Error(`${good.length} of ${DAYS}: scan more`);
const text = shuffle(good, seededRng("challenge")).slice(0, DAYS).map((n) => n.toString(36).padStart(5, "0")).join("");
writeFileSync(new URL("../../functions/src/deals.js", import.meta.url), `// The challenge: one deal a day, the same for everybody. ${DAYS} of them were picked beforehand
// (tools/challenge), all of one difficulty: nobody can win in 5 turns, and 6 can be found by looking at
// the table. So no day of a season is a better one to have played than another.
import { kstDay } from "./progress.js";

const FIRST = kstDay(Date.parse("${FIRST}T00:00:00+09:00"));   // the season played one deal until then
const DEALS = \`
${text.match(/.{1,100}/g).join("\n")}
\`.replace(/\\s/g, "");
export const DEAL_COUNT = DEALS.length / 5;
/** The seed of a day (KST day number). After the last deal the first one comes again. */
export function challengeSeed(day) {
  if (day < FIRST) return \`straight-season-\${new Date(day * 86400000).toISOString().slice(0, 7)}\`;
  const at = (day - FIRST) % DEAL_COUNT * 5;
  return \`straight-daily-\${parseInt(DEALS.slice(at, at + 5), 36)}\`;
}
`);
console.log(`${good.length} good, ${DAYS} written`);
