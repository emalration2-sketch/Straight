// How hard a challenge deal is, by the real deal of functions/src/engine.js.
//   best   the fewest turns anybody could need, knowing every card (bombs left out)
//   seen   the fewest turns with nothing but the cards on the table and in hand at the start, or 0
//   player the turns a careful player needs on average, who takes what brings a straight closest
import * as Rules from "../../functions/src/engine.js";

const BLANK = { isJoker: false, isReset: false, isPrism: false };
const seatOf = (g) => g.players[0];
export const dealOf = (seed) => Rules.newGame({ seed, seats: [{}], daily: true });

/* ---------------- the search ---------------- */
// Piles as bits: a rank bit for each of the two colors (an A at both ends), a prism in both.
const { ACE } = Rules, bit = (v) => (v === ACE ? 2 | 1 << ACE : 1 << v), MISSING = new Uint8Array(1 << (ACE + 1));
for (let m = 0; m < MISSING.length; m++) {
  let best = 5;
  for (let s = 1; s <= 7; s++) { let n = 5; for (let b = m & 31 << s; b; b &= b - 1) n--; if (n < best) best = n; }
  MISSING[m] = best;
}
/** → { turns, moves } or null: the first way to win in at most `most` turns. draws: may cards be drawn? */
export function solve(g, most, draws = true) {
  const cards = [...g.floor, ...seatOf(g).hand, ...g.centerDeck].sort((a, b) => a.id - b.id), N = cards.length;
  const takes = new Uint8Array(N * N), add = cards.map((c) => (c.isJoker || c.isReset ? [0, 0] : [c.isPrism || c.color === g.colors[0] ? bit(c.value) : 0, c.isPrism || c.color === g.colors[1] ? bit(c.value) : 0]));
  for (const h of cards) for (const f of cards) if (!h.isReset && !f.isReset && Rules.canTake(g, 0, h, f)) takes[h.id * N + f.id] = 1;
  const floor = g.floor.map((c) => c.id), hand = seatOf(g).hand.map((c) => c.id), deck = g.centerDeck.map((c) => c.id), path = [];
  let a = 0, b = 0, jokers = 0, out = null, seen;
  const need = () => Math.min(MISSING[a], MISSING[b]) - jokers;
  const key = () => `${hand.slice().sort((x, y) => x - y)}|${floor}|${a},${b},${jokers}`;
  function go(left, drawn) {
    const k = key();
    if ((seen.get(k) || 0) >= left) return false;
    seen.set(k, left);
    const slack = left - need(), step = (move) => {
      path.push(move);
      if (need() <= 0) { out = { turns: path.length, moves: path.slice() }; return true; }
      if (need() < left && go(left - 1, drawn)) return true;
      path.pop();
      return false;
    };
    for (let i = 0; i < hand.length; i++) {
      const h = hand[i], card = cards[h];
      if (card.isReset) continue;
      hand.splice(i, 1);
      if (card.isJoker) { jokers++; if (step(`j${h}`)) return true; jokers--; }
      for (let p = 0; p < floor.length; p++) {
        const f = floor[p];
        if (!takes[h * N + f]) continue;
        const a0 = a, b0 = b, j0 = jokers, before = need();
        a |= add[f][0]; b |= add[f][1]; if (cards[f].isJoker) jokers++;
        if (need() < before || slack > 0) { floor[p] = h; if (step(`c${h}-${f}`)) return true; floor[p] = f; }
        a = a0; b = b0; jokers = j0;
      }
      hand.splice(i, 0, h);
    }
    if (draws && slack > 0 && drawn < deck.length) {
      const got = deck.slice(drawn, drawn + 2);
      hand.push(...got); drawn += got.length; path.push("d");
      if (need() < left && go(left - 1, drawn)) return true;
      path.pop(); hand.length -= got.length;
    }
    return false;
  }
  for (let n = 5; n <= most && !out; n++) { seen = new Map(); path.length = 0; go(n, 0); }
  return out;
}

/* ---------------- a player ---------------- */
const needOf = (g, score) => Rules.straightNeed(score, g.colors);
/** Plays one game by what can be seen; chance only decides between moves that look alike. → turns, 0 for no straight */
export function playOnce(seed, dice) {
  const g = dealOf(seed), me = seatOf(g);
  for (let guard = 0; !g.gameOver && guard < 120; guard++) {
    const now = needOf(g, me.score), list = [];
    for (const h of me.hand) for (const f of g.floor) if (!h.isJoker && Rules.canTake(g, 0, h, f)) {
      const next = f.isReset ? now : needOf(g, me.score.concat([f]));
      // What the card put there and the rest of the hand can still reach counts a little.
      const rest = me.hand.filter((c) => c !== h), open = g.floor.map((c) => (c === f ? h : c)).filter((c) => !c.isReset && rest.some((r) => Rules.isValidEat(r, c)));
      const ahead = f.isReset ? 0 : Math.max(0, ...open.map((c) => next - needOf(g, me.score.concat([f, c]))));
      list.push({ a: `c${h.id}-${f.id}`, s: next === 0 ? 100 : (now - next) * 10 + ahead * 3 + (f.isJoker ? 4 : 0) + (f.isPrism ? 1 : 0) - Rules.captureValue(h.isJoker ? BLANK : h) * 0.05 + dice() * 1.5 });
    }
    const joker = me.hand.find((c) => c.isJoker), bomb = me.hand.find((c) => c.isReset);
    if (joker) list.push({ a: `j${joker.id}`, s: 9.5 + dice() * 1.5 });
    list.sort((x, y) => y.s - x.s);
    const best = list[0];
    const move = best && best.s >= 5 ? best.a : bomb ? `b${bomb.id}` : g.centerDeck.length ? "d" : best ? best.a : "d";
    if (!Rules.play(g, 0, move)) throw new Error(`${seed}: ${move}`);
  }
  return g.isDraw || !g.gameOver ? 0 : g.turnSeq + 1;
}
export function measure(seed, games = 12, most = 7) {
  const g = dealOf(seed), best = solve(g, most), seen = solve(g, most, false), dice = Rules.seededRng(`player:${seed}`);
  const turns = Array.from({ length: games }, () => playOnce(seed, dice)), done = turns.filter(Boolean);
  return { seed, best, seen: seen ? seen.turns : 0, turns, player: done.length ? done.reduce((x, y) => x + y) / done.length : 99, lost: games - done.length };
}
