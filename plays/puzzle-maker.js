// 오늘의 퍼즐: the three puzzles of a day, made from the date alone, so everybody gets the same ones
// and no server is needed. Pure: no DOM, no clock, no Math.random; runs in node as well.
//
// A puzzle is solved in exactly n turns and has one answer: one set of moves (which hand card takes
// which floor card, which joker is laid down). The same moves in another order are the same answer.
// The maker lays the moves of the answer first and then adds cards one by one, keeping only those
// with which the answer stays the only one: they are there to lead away from it.
//
// Changing anything here changes the puzzles of every day, past ones included.
import * as Rules from "../functions/src/engine.js?v=2";

const { ALL_COLORS, ACE } = Rules;
export const TURNS = [2, 3, 4];   // easy, normal, hard

/* ---------------- how a level looks ---------------- */
// What an answer is made of. chains: how many cards are taken in each place of the floor, one of them
// at random (in a place with two, the second takes the card the first one put there) · bank: a joker is
// laid down · prism: a prism of the hand takes one of the cards, and it could take others.
const SHAPES = {
  apart: { 2: [[1, 1]], 3: [[1, 1, 1]] },
  chain: { 2: [[2]], 3: [[3]] },
  mixed: { 3: [[2, 1], [1, 2]] },
  "3+1": { 4: [[3, 1], [1, 3]] },
  "2+2": { 4: [[2, 2]] },
  "2+1+1": { 4: [[2, 1, 1], [1, 2, 1]] },
  joker: { bank: true, 2: [[1]], 3: [[1, 1], [2]], 4: [[2, 1], [1, 2]] },
  prism: { prism: true, 2: [[1, 1], [2]], 3: [[1, 1, 1], [2, 1]], 4: [[2, 1, 1], [3, 1], [2, 2]] },
};
// Lists are chosen from at random. spare: how likely a card that is only a step on the way is.
// prism, joker: how likely one is on the table without the answer being about it.
// odds: the chance to win by guessing among the moves that still seem to be in time (measure).
const LEVEL = [
  { shapes: ["apart", "chain", "joker", "prism"], colors: [2], floor: [4, 5], hand: [3, 4], extra: [0, 1], spare: 0.4, prism: 0.2, joker: 0.08, lures: 1, twists: 0, odds: [0.08, 0.34] },
  { shapes: ["apart", "chain", "mixed", "joker", "prism"], colors: [2, 3], floor: [6], hand: [5], extra: [1, 2], spare: 0.5, prism: 0.3, joker: 0.12, lures: 2, twists: 1, odds: [0.01, 0.08] },
  { shapes: ["3+1", "2+2", "2+1+1", "joker", "prism"], colors: [3, 4], floor: [7, 8], hand: [6, 7], extra: [2, 3], spare: 0.5, prism: 0.4, joker: 0.15, lures: 3, twists: 2, odds: [0.001, 0.012] },
];
// Each round makes a plan and tries it until enough deals keep to the rules. The best of them is
// taken when it is close to what the level asks for, or when enough has been looked at: WORK counts
// the moves tried by the search, so that a slow phone stops at the same deal as a fast computer.
const ROUNDS = 40, TRIES = 200, ENOUGH = 5, CLOSE = 1, WORK = [40000, 120000, 250000], LONGEST = 8;

/* ---------------- cards as small numbers ---------------- */
// A card is one number: color * 16 + rank, color 4 a prism, 5 a joker (rank 0).
const PRISM = 4, JOKER = 5 * 16;
const colorOf = (c) => c >> 4, rankOf = (c) => c & 15;
const low = (c) => (rankOf(c) === ACE ? 1 : rankOf(c));
/** engine.js isValidEat without special rules, and a joker in hand that may take anything. */
function fits(hand, floor) {
  if (hand === JOKER) return true;
  if (floor === JOKER) return rankOf(hand) === ACE;
  if (rankOf(hand) === rankOf(floor)) return true;
  const a = colorOf(hand), b = colorOf(floor);
  return (a === b || a === PRISM || b === PRISM) && low(hand) >= low(floor);
}
const TAKES = new Uint8Array(96 * 96);
for (let h = 0; h < 96; h++) for (let f = 0; f < 96; f++) TAKES[h * 96 + f] = fits(h, f) ? 1 : 0;
const takes = (hand, floor) => TAKES[hand * 96 + floor] === 1;
// The ranks of a color as bits 1 to 11, an A at both ends. MISSING[bits]: cards short of a straight.
const bit = (c) => (rankOf(c) === ACE ? 2 | 1 << ACE : 1 << rankOf(c));
const WINDOWS = [1, 2, 3, 4, 5, 6, 7].map((s) => 31 << s);
const MISSING = new Uint8Array(1 << (ACE + 1));
for (let m = 0; m < MISSING.length; m++) {
  let best = 5;
  for (const w of WINDOWS) { let n = 5; for (let b = m & w; b; b &= b - 1) n--; if (n < best) best = n; }
  MISSING[m] = best;
}

/* ---------------- the search ---------------- */
// Plays every way through a deal { floor, hand, score } (lists of numbers) in up to n turns.
const pile = new Int32Array(5);   // bits of each color, jokers
function collect(c) {
  if (c === JOKER) pile[4]++;
  else if (colorOf(c) === PRISM) for (let k = 0; k < 4; k++) pile[k] |= bit(c);
  else pile[colorOf(c)] |= bit(c);
}
const need = () => Math.min(MISSING[pile[0]], MISSING[pile[1]], MISSING[pile[2]], MISSING[pile[3]]) - pile[4];
function gather(score) { pile.fill(0); score.forEach(collect); }

let work = 0;   // moves tried since the puzzle was begun
/**
 * → { count, early, answer }: answers of exactly n turns (stops at limit), whether fewer turns are
 * enough, and the first answer found as [[hand index, floor place] or [hand index, -1] for laying a joker down].
 *
 * Moves in different places can change places in time without changing anything else. Of all the orders
 * of an answer only one is walked: no move comes after a later-numbered one it could have come before.
 */
function search(deal, n, limit = 2) {
  const floor = deal.floor.slice(), hand = deal.hand, used = new Array(hand.length).fill(false), path = [];
  const out = { count: 0, early: false, answer: null };
  gather(deal.score);
  if (need() <= 0) { out.early = true; return out; }
  const outOfOrder = (h, f) => {
    for (let i = path.length - 1; i >= 0; i--) {
      if (f >= 0 && path[i][1] === f) return false;   // it takes what lies there since then
      if (path[i][0] > h) return true;
    }
    return false;
  };
  const after = (left) => {
    work++;
    const short = need();
    if (short <= 0) {
      if (left > 0) out.early = true;
      out.count++;
      out.answer ??= path.map((m) => m.slice());
    } else if (short <= left) go(left);
  };
  const stop = () => out.early || out.count >= limit;
  function go(left) {
    const a = pile[0], b = pile[1], c = pile[2], d = pile[3], e = pile[4];
    const back = () => { pile[0] = a; pile[1] = b; pile[2] = c; pile[3] = d; pile[4] = e; };
    for (let h = 0; h < hand.length; h++) {
      if (used[h]) continue;
      const mine = hand[h];
      used[h] = true;
      if (mine === JOKER && !outOfOrder(h, -1)) {
        path.push([h, -1]); pile[4]++;
        after(left - 1);
        back(); path.pop();
        if (stop()) return;
      }
      for (let f = 0; f < floor.length; f++) {
        const got = floor[f];
        if (!takes(mine, got) || outOfOrder(h, f)) continue;
        floor[f] = mine; path.push([h, f]); collect(got);
        after(left - 1);
        back(); path.pop(); floor[f] = got;
        if (stop()) return;
      }
      used[h] = false;
    }
  }
  go(n);
  return out;
}
const only = (deal, n) => { const r = search(deal, n); return !r.early && r.count === 1 ? r.answer : null; };

/**
 * How well a deal hides its answer.
 * lures: first moves that bring a straight closer and lose · twists: steps of the answer that change the color ·
 * odds: the chance to win by always choosing at random among the moves that still seem to be in time.
 */
function measure(deal, n, answer) {
  const floor = deal.floor.slice(), hand = deal.hand.slice(), score = deal.score.slice(), todo = answer.slice();
  let lures = 0, twists = 0, odds = 1;
  for (let turn = 0; turn < n; turn++) {
    gather(score);
    const now = need();
    // Right is every move of the answer that is possible now: the first one left in each place.
    const first = todo.filter(([, f], i) => f < 0 || todo.findIndex((m) => m[1] === f) === i), right = (h, f) => first.some((m) => m[0] === h && m[1] === f);
    let inTime = 0;
    const look = (h, f, c) => {
      gather(score); collect(c);
      const short = need();
      if (short <= n - turn - 1) inTime++;
      if (!turn && short < now && !right(h, f)) lures++;
    };
    hand.forEach((h, i) => {
      if (h === null) return;
      floor.forEach((f, k) => { if (takes(h, f)) look(i, k, f); });
      if (h === JOKER) look(i, -1, JOKER);
    });
    odds *= first.length / inTime;
    const [h, f] = todo.shift();
    if (f < 0) score.push(JOKER);
    else {
      if (colorOf(hand[h]) !== colorOf(floor[f])) twists++;
      score.push(floor[f]); floor[f] = hand[h];
    }
    hand[h] = null;
  }
  return { lures, twists, odds };
}
/** How far a deal is from what its level asks for (0: nothing to wish for). Plain arithmetic only:
 *  Math.log and the like may differ in the last digit from one browser to another, and the puzzles with it. */
function distance(m, L, useful) {
  const [least, most] = L.odds;
  let far = Math.max(0, L.twists - m.twists);
  for (let off = m.odds < least ? least / m.odds : m.odds / most; off > 1; off /= 2) far += 1.5 * Math.min(1, off - 1);
  // With one card missing, the only move that brings the straight closer is the win.
  return far + (useful > 1 ? 2 * Math.max(0, L.lures - m.lures) : 0);
}

/* ---------------- making a deal ---------------- */
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
/** The shape of a day's puzzle: each one once in as many days as there are, so never three days in a row. */
export function shapeOf(day, level) {
  const { shapes } = LEVEL[level], size = shapes.length, round = Math.floor(day / size);
  return Rules.shuffle(shapes.slice(), Rules.seededRng(`puzzle:shape:${level}:${round}`))[day - round * size];
}
/** The straight a day's puzzle is about: every color and every window once in 28 days, the three of a day apart. */
function aimOf(day, level) {
  const round = Math.floor(day / 28), order = Rules.shuffle([...Array(28).keys()], Rules.seededRng(`puzzle:aim:${round}`));
  const k = order[(((day % 28) + 28) % 28 + level * 9) % 28];
  return { color: k % 4, start: 1 + Math.floor(k / 4) };
}
// The cards not on the table yet: two of each, but one colored card and a prism a color for a prism rank.
function stock(colors, prismRanks, jokers) {
  const left = new Map();
  for (const c of colors) for (let v = 2; v <= ACE; v++) left.set(c * 16 + v, prismRanks.includes(v) ? 1 : 2);
  for (const v of prismRanks) left.set(PRISM * 16 + v, colors.length);
  if (jokers) left.set(JOKER, 2);
  return left;
}
const draw = (left, c) => { const n = left.get(c) || 0; if (n) left.set(c, n - 1); return n > 0; };

/** What a puzzle is going to be like, decided before any card is dealt: it keeps the days different. */
function planOf(shape, aim, L, n, rand) {
  const S = SHAPES[shape], chains = pick(S[n], rand), bank = !!S.bank, steps = n - (bank ? 1 : 0);
  // Which of the cards gained belong to the straight: the last one of every place, the others by chance.
  const useful = [];
  for (const size of chains) for (let i = 1; i <= size; i++) useful.push(i === size || rand() >= L.spare);
  // One of them may be a joker: from the floor, or put there by the hand and taken by an A.
  const jokerAt = !bank && rand() < L.joker ? Math.floor(rand() * steps) : -1;
  if (jokerAt >= 0) useful[jokerAt] = true;
  const prismAt = S.prism ? Math.floor(rand() * steps) : -1;   // the hand card of this turn is a prism
  return { aim, chains, bank, useful, jokerAt, prismAt: prismAt === jokerAt - 1 ? -2 : prismAt, prism: S.prism || rand() < L.prism,
    colors: pick(L.colors, rand), floor: pick(L.floor, rand), hand: pick(L.hand, rand), extra: pick(L.extra, rand) };
}
/** One try at a deal for the plan, or null when it doesn't work out. */
function compose(plan, n, rand) {
  const { aim, bank, jokerAt } = plan;
  const others = Rules.shuffle([0, 1, 2, 3].filter((c) => c !== aim.color), rand);
  const colors = [aim.color, ...others.slice(0, plan.colors - 1)].sort();
  const ranks = [0, 1, 2, 3, 4].map((k) => (aim.start + k === 1 ? ACE : aim.start + k));
  // One of the prism ranks lies in the straight, or it would hardly matter.
  const prismRanks = plan.prism ? [...new Set([pick(ranks, rand), 2 + Math.floor(rand() * 10)])] : [];
  const left = stock(colors, prismRanks, bank || jokerAt >= 0);

  // The answer, place by place: a floor card, the card that takes it, the one that takes that ...
  const lack = plan.useful.filter(Boolean).length + (bank ? 1 : 0);
  const missing = Rules.shuffle(ranks.slice(), rand).slice(0, lack);
  const todo = missing.slice(bank || jokerAt >= 0 ? 1 : 0);   // a joker stands for one of them
  const deal = { colors, prismRanks, floor: [], hand: bank ? [JOKER] : [], score: [] };
  let turn = 0;
  for (const size of plan.chains) {
    let over = null;
    for (let i = 0; i <= size; i++) {
      // Card i is gained in turn + i, unless it is the last one, and takes the one before in turn + i - 1.
      const gained = i < size, byHand = i > 0, inStraight = gained && plan.useful[turn + i];
      let from;
      if (gained && turn + i === jokerAt) from = [JOKER];
      else {
        from = inStraight ? todo.flatMap((v) => [aim.color * 16 + v, PRISM * 16 + v])
          : [...left.keys()].filter((c) => c !== JOKER && !((colorOf(c) === aim.color || colorOf(c) === PRISM) && missing.includes(rankOf(c))));
        from = from.filter((c) => left.get(c) > 0 && (over === null || takes(c, over)) && (!byHand || (colorOf(c) === PRISM) === (turn + i - 1 === plan.prismAt)));
        // A card that is only a step in between rather changes the color.
        const turned = inStraight || !byHand || over === JOKER ? [] : from.filter((c) => colorOf(c) !== colorOf(over));
        if (turned.length && rand() < 0.6) from = turned;
      }
      if (!from.length) return null;
      const c = pick(from, rand);
      if (!draw(left, c)) return null;
      if (inStraight && c !== JOKER) todo.splice(todo.indexOf(rankOf(c)), 1);
      (byHand ? deal.hand : deal.floor).push(c);
      over = c;
    }
    turn += size;
  }
  for (const v of ranks.filter((r) => !missing.includes(r))) {
    const c = rand() < 0.4 && left.get(PRISM * 16 + v) ? PRISM * 16 + v : aim.color * 16 + v;
    if (!draw(left, c)) return null;
    deal.score.push(c);
  }
  if (!only(deal, n)) return null;

  // The rest of the table. Each card is tried with the search and stays when the answer stays alone.
  const add = (list, size, choices) => {
    for (let tries = 0; list.length < size && tries < 40; tries++) {
      const from = choices();
      if (!from.length) return false;
      const c = pick(from, rand);
      if (!(left.get(c) > 0)) continue;
      list.push(c);
      if (only(deal, n)) draw(left, c); else list.pop();
    }
    return list.length >= size;
  };
  const free = (ok) => [...left.keys()].filter((c) => left.get(c) > 0 && c !== JOKER && ok(c));
  // Collected cards of another color, close together: a second straight that seems within reach.
  const side = pick(colors.filter((c) => c !== aim.color), rand), sideStart = 2 + Math.floor(rand() * 5);
  const inSide = (c) => colorOf(c) === side && rankOf(c) >= sideStart && rankOf(c) < sideStart + 5;
  if (!add(deal.score, deal.score.length + plan.extra, () => free((c) => inSide(c) && !deal.score.includes(c)))) return null;
  // Floor cards that would help one of the two straights, and some with a number out of the hand.
  const helps = (c) => { gather(deal.score); const now = MISSING[pile[aim.color]] + MISSING[pile[side]]; collect(c); return MISSING[pile[aim.color]] + MISSING[pile[side]] < now; };
  const reach = (c) => deal.hand.some((h) => takes(h, c));
  if (!add(deal.floor, plan.floor, () => { const r = rand(); return free((c) => !deal.floor.includes(c) && (r < 0.55 ? helps(c) && reach(c) : r < 0.7 ? helps(c) : reach(c))); })) return null;
  // Hand cards that can do something from the start.
  if (!add(deal.hand, plan.hand, () => { const r = rand(); return free((c) => !deal.hand.includes(c) && deal.floor.some((f) => takes(c, f) && (r > 0.6 || helps(f)))); })) return null;
  // No card lies there for nothing: with the whole hand known, all but one of the floor can be taken.
  if (deal.floor.filter((f) => !reach(f)).length > 1) return null;
  // A prism to think about: it could take another card that helps.
  if (plan.prismAt >= 0 && deal.floor.filter((f) => helps(f) && deal.hand.some((h) => colorOf(h) === PRISM && takes(h, f))).length < 2) return null;
  return deal;
}

/* ---------------- a puzzle ---------------- */
const cardOf = (c, id) => ({ id, isReset: false, isJoker: c === JOKER, isPrism: colorOf(c) === PRISM, color: c === JOKER || colorOf(c) === PRISM ? null : ALL_COLORS[colorOf(c)], value: c === JOKER ? null : rankOf(c) });

function finish(deal, n, rand) {
  const mix = (list) => Rules.shuffle(list.slice(), rand);
  const d = { floor: mix(deal.floor), hand: mix(deal.hand), score: mix(deal.score) }, way = only(d, n);
  let id = 0;
  const cards = (list) => list.map((c) => cardOf(c, id++));
  const p = { n, colors: deal.colors.map((c) => ALL_COLORS[c]), prismRanks: [], floor: cards(d.floor), hand: cards(d.hand), score: cards(d.score), answer: [] };
  p.prismRanks = [...new Set([...p.floor, ...p.hand, ...p.score].filter((c) => c.isPrism).map((c) => c.value))].sort((a, b) => a - b);
  const lying = p.floor.map((c) => c.id);
  p.answer = way.map(([h, f]) => {
    if (f < 0) return { type: "joker", id: p.hand[h].id };
    const m = { type: "capture", hand: p.hand[h].id, floor: lying[f] };
    lying[f] = m.hand;
    return m;
  });
  return solves(p, p.answer) ? p : null;
}

// Not needed so far; a day must not be without its puzzles whatever happens. Colors turn with the day.
const LAST = [
  { floor: [43, 11, 37, 38], hand: [11, 4, 40], score: [7, 36, 35, 34] },
  { floor: [51, 54, 53, 50, 11, 55], hand: [55, 52, 5, 6, 3], score: [53, 54, 7, 8] },
  { floor: [6, 58, 8, 7, 18, 52, 5, 51], hand: [10, 4, 18, 52, 21, 19], score: [22, 6, 19, 21, 3] },
];
export function lastResort(day, level, rand = Rules.seededRng(`puzzle:last:${day}:${level}`)) {
  const turn = day % 4, turned = (c) => ((colorOf(c) + turn) % 4) * 16 + rankOf(c), L = LAST[level];
  const deal = { floor: L.floor.map(turned), hand: L.hand.map(turned), score: L.score.map(turned) };
  deal.colors = [...new Set([...deal.floor, ...deal.hand, ...deal.score].map(colorOf))].sort();
  return finish(deal, TURNS[level], rand);
}

/**
 * The puzzle of a day (KST day number) and level (0 easy, 1 normal, 2 hard):
 * { n, colors, prismRanks, floor, hand, score, answer: [{ type: "capture", hand, floor } or { type: "joker", id }] }
 */
export function makePuzzle(day, level) {
  const rand = Rules.seededRng(`puzzle:${day}:${level}`), L = LEVEL[level], n = TURNS[level], aim = aimOf(day, level), shape = shapeOf(day, level);
  let best = null, least = Infinity;
  work = 0;
  const enough = () => (best ? least <= CLOSE || work > WORK[level] : work > WORK[level] * LONGEST);
  for (let round = 0; round < ROUNDS && !enough(); round++) {
    const plan = planOf(shape, aim, L, n, rand);
    if (plan.prismAt === -2) continue;
    for (let t = 0, found = 0; t < TRIES && found < ENOUGH && !enough(); t++) {
      const deal = compose(plan, n, rand);
      if (!deal) continue;
      found++;
      const far = distance(measure(deal, n, only(deal, n)), L, plan.useful.filter(Boolean).length + (plan.bank ? 1 : 0));
      if (far < least) { least = far; best = deal; }
    }
  }
  return (best && finish(best, n, rand)) || lastResort(day, level, rand);
}

/** A game for the table, as Rules.newGame would return it: one seat, nothing to draw. */
export function puzzleGame(p, seat = {}) {
  const copy = (list) => list.map((c) => ({ ...c }));
  return {
    seed: "", stream: null, daily: false, variant: null, team: false, aiDifficulty: "normal",
    players: [{ ...seat, isAI: false, hand: copy(p.hand), score: copy(p.score) }], floor: copy(p.floor), centerDeck: [], colors: p.colors.slice(), prismRanks: p.prismRanks.slice(),
    draws: [1], turnOrder: [0], currentTurnPos: 0, turnSeq: 0, stagnantTurns: 0, turnTimedOut: false,
    left: 1, acted: false, again: false,
    balance: { jokers: 0, bombs: 0, autoResets: 0 },
    gameOver: false, winnerIndex: null, winnerStraight: null, isDraw: false,
  };
}
/** The next turn of the same seat. */
export function nextTurn(g) { g.left = 1; g.acted = false; g.turnSeq++; }
/** Is there anything left to do? */
export const canMove = (g) => g.players[0].hand.some((h) => h.isJoker || g.floor.some((f) => Rules.canTake(g, 0, h, f)));
/** Plays the moves by the real rules: do they win with the last one and not before? */
export function solves(p, moves) {
  const g = puzzleGame(p);
  return moves.length === p.n && moves.every((m, i) => {
    if (i) nextTurn(g);
    const done = m.type === "joker" ? Rules.bankJoker(g, 0, m.id) : Rules.capture(g, 0, m.hand, m.floor);
    return !!done && !!Rules.checkStraight(g, 0) === (i === moves.length - 1);
  });
}
