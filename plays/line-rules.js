// 한 줄 승부: the rules and the computer players. Pure: no page, no Math.random (every function that
// needs chance is given `rand`), so functions/tests/line.test.js can play thousands of games.
//
// Two cards each and five shared ones, opened three, one and one. After each opening everybody
// chooses at the same time: go, sure (「자신 있어!」) or rest. The longest run out of the seven takes the hand.

export const COLORS = ["PINK", "BLUE", "YELLOW", "GREEN"];
const ACE = 11;                    // as in engine.js; in a run it stands before the 2 or after the 10
export const GOAL = 20;            // points to win the game
export const OPEN = [3, 4, 5];     // shared cards lying open at each choice
export const SURE = [3, 2, 1];     // what 「자신 있어!」 adds to a won hand, by when it was said
export const REST = [2, 1, 0];     // what resting gives; at the last choice there is no resting
export const ALONE = 3;            // everybody else rested
export const SURES = 3;            // 「자신 있어!」 a game
export const LEVELS = ["easy", "normal", "hard"];

/** Four colours of 2..10 and A, and one joker: card ids 0..39 and 40. */
export function deckOf() {
  const deck = [];
  for (const color of COLORS) for (let value = 2; value <= ACE; value++) deck.push({ id: deck.length, color, value, isJoker: false, isPrism: false, isReset: false });
  deck.push({ id: deck.length, color: null, value: null, isJoker: true, isPrism: false, isReset: false });
  return deck;
}
const JOKER = 40;
function shuffled(n, rand) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- the longest run ---------------- */
// The ranks held, as bits: 0 is A before the 2, 1..9 are 2..10, 10 is A after the 10.
const bitsOf = (value) => (value === ACE ? 1 | 1 << 10 : 1 << (value - 1));
// RUN[joker][bits]: length * 16 + the last rank (1..11) of the longest run, the highest of equals.
// A joker fills one gap or makes the run one longer.
const RUN = [0, 1].map((spare) => {
  const best = new Uint8Array(2048);
  for (let bits = 0; bits < 2048; bits++) {
    let top = 0;
    for (let from = 0; from < 11; from++) for (let to = from, gaps = 0; to < 11; to++) {
      if (!(bits & 1 << to) && ++gaps > spare) break;
      top = Math.max(top, (to - from + 1) * 16 + to + 1);
    }
    best[bits] = top;
  }
  return best;
});
/** What these cards (ids) are worth: points * 16 + the last rank, 0 without a run of three. One
 *  colour counts twice, so five of a colour make 10 points and nothing mixed comes near. */
export function strength(ids) {
  let all = 0, spare = 0, best = 0;
  const own = [0, 0, 0, 0];
  for (const id of ids) {
    if (id === JOKER) { spare = 1; continue; }
    const bits = bitsOf(id % 10 + 2);
    all |= bits;
    own[Math.floor(id / 10)] |= bits;
  }
  const mixed = RUN[spare][all];
  if (mixed >> 4 >= 3) best = mixed;
  for (let c = 0; c < 4; c++) {
    const run = RUN[spare][own[c]], len = run >> 4;
    if (len >= 3) best = Math.max(best, len * 2 * 16 + (run & 15));
  }
  return best;
}
const pointsOf = (s) => s >> 4;
/** Five or more of one colour in a row: the game is won on the spot. */
const isStraight = (s) => pointsOf(s) >= 10;

/** The best run to look at: { points, len, color (null: mixed), straight, cards } in order, or null. */
export function bestRun(cards) {
  const worth = strength(cards.map((c) => c.id));
  if (!worth) return null;
  const points = pointsOf(worth), end = worth & 15, joker = cards.find((c) => c.isJoker);
  for (const color of [...COLORS, null]) {
    const len = color ? points / 2 : points;
    if (len !== Math.floor(len) || len < 3) continue;
    const run = [];
    let spare = joker, ok = true;
    for (let rank = end - len + 1; rank <= end; rank++) {
      const value = rank === 1 ? ACE : rank;
      const c = cards.find((x) => !x.isJoker && x.value === value && (!color || x.color === color) && !run.includes(x));
      if (c) run.push(c);
      else if (spare) { run.push(spare); spare = null; }
      else { ok = false; break; }
    }
    if (ok) return { points, len, color, straight: isStraight(worth), cards: run };
  }
  return null;
}

/* ---------------- a game ---------------- */
// g: { n, level, hands, score[], left[] (「자신 있어!」 each has), trust[] (how much the others believe
//      a seat's), stage 0..2, mine[seat]: two cards, shared: five, sure[seat] and rest[seat]: the
//      stage or -1, end: what settle() said, champs: null or the winners' seats }
export function newGame({ n, level }) {
  const each = (v) => Array(n).fill(v);
  return { n, level, hands: 0, score: each(0), left: each(SURES), trust: each(0.7), champs: null };
}
export function deal(g, rand) {
  const deck = deckOf(), order = shuffled(deck.length, rand).map((i) => deck[i]);
  g.hands++;
  g.stage = 0;
  g.mine = Array.from({ length: g.n }, (_, i) => order.slice(i * 2, i * 2 + 2));
  g.shared = order.slice(g.n * 2, g.n * 2 + 5);
  g.sure = Array(g.n).fill(-1);
  g.rest = Array(g.n).fill(-1);
  g.end = null;
  return g;
}
export const seats = (g) => Array.from({ length: g.n }, (_, i) => i);
export const playing = (g) => seats(g).filter((i) => g.rest[i] < 0);
export const open = (g) => g.shared.slice(0, OPEN[g.stage]);
/** What a seat may choose now. One that said it is sure only goes along. */
export function choices(g, seat) {
  if (g.end || g.rest[seat] >= 0) return [];
  if (g.sure[seat] >= 0) return ["go"];
  return [...(REST[g.stage] ? ["rest"] : []), "go", ...(g.left[seat] ? ["sure"] : [])];
}
/** Everybody's choice of this opening at once (picks[seat]). Opens the next card or ends the hand. */
export function choose(g, picks) {
  for (const i of playing(g)) {
    const pick = choices(g, i).includes(picks[i]) ? picks[i] : "go";
    if (pick === "rest") g.rest[i] = g.stage;
    if (pick === "sure") { g.sure[i] = g.stage; g.left[i]--; }
  }
  if (playing(g).length < 2 || g.stage === 2) settle(g);
  else g.stage++;
  return g;
}
const extra = (g, seat) => (g.sure[seat] < 0 ? 0 : SURE[g.sure[seat]]);
/** The hand is over: end = { kind: "show" | "alone" | "none", winners, gains[], runs[] (shown hands) } */
function settle(g) {
  const left = playing(g), gains = seats(g).map((i) => (g.rest[i] < 0 ? 0 : REST[g.rest[i]]));
  let kind = "none", winners = [], runs = Array(g.n).fill(null);
  if (left.length === 1) {
    kind = "alone";
    winners = left;
    gains[left[0]] = ALONE + extra(g, left[0]);
  } else if (left.length) {
    kind = "show";
    const worth = left.map((i) => strength([...g.mine[i], ...g.shared].map((c) => c.id))), top = Math.max(...worth);
    winners = top ? left.filter((_, k) => worth[k] === top) : [];
    left.forEach((i, k) => {
      runs[i] = bestRun([...g.mine[i], ...g.shared]);
      // Seen by all: was the 「자신 있어!」 worth believing?
      if (g.sure[i] >= 0) g.trust[i] = Math.min(0.95, Math.max(0.2, g.trust[i] + (pointsOf(worth[k]) >= 6 ? 0.1 : -0.2)));
    });
    winners.forEach((i) => { gains[i] = pointsOf(top) + extra(g, i); });
    if (isStraight(top)) g.champs = winners;
  }
  gains.forEach((n, i) => { g.score[i] += n; });
  if (!g.champs) {
    const top = Math.max(...g.score), first = seats(g).filter((i) => g.score[i] === top);
    if (top >= GOAL && first.length === 1) g.champs = first;   // level at the top: one more hand
  }
  g.end = { kind, winners, gains, runs };
}

/* ---------------- the computer players ---------------- */
// Each deals the unknown cards many times over and weighs what its three choices bring. It knows
// only its own two cards, what lies open, and what the others have said out loud.
//   tries: how many deals · blur: how far off its feeling is (points) · rival: how much it minds what
//   the others get · reads: how far it believes 「자신 있어!」 · scare: how often it thinks the others
//   rest when it says so (where the bluffs come from) · keep: what saving one for later is worth
//   eager: how much it likes to play on · nerve: the points it wants to hold before it says so
export const PROFILE = {
  easy: { tries: 24, blur: 5, rival: 0, reads: 0, scare: 0, keep: 3, eager: 1.5, nerve: 5 },
  normal: { tries: 60, blur: 2.5, rival: 0.5, reads: 0.4, scare: 0, keep: 2, eager: 1, nerve: 3 },
  hard: { tries: 220, blur: 0.4, rival: 1, reads: 1, scare: 0.2, keep: 0.5, eager: 0, nerve: 0 },
};
export function aiChoice(g, seat, rand, p = PROFILE[g.level]) {
  const can = choices(g, seat);
  if (can.length < 2) return can[0] || "go";
  const s = g.stage, foes = playing(g).filter((i) => i !== seat);
  const known = [...g.mine[seat], ...open(g)].map((c) => c.id), mine = known.slice(0, 2), seen = known.slice(2);
  const rest = Array.from({ length: 41 }, (_, i) => i).filter((i) => !known.includes(i));
  const need = foes.length * 2 + 5 - seen.length;
  // What a gain is worth to a seat: its points, and a game won on top of them.
  const worth = (i, gain) => gain + (p.rival && g.score[i] + gain >= GOAL ? 8 : 0);
  // The same for everybody at the table: mine less the others' (a rival's points count against me).
  const value = (gainOf) => {
    let others = 0;
    if (p.rival) for (const i of seats(g)) if (i !== seat) others += worth(i, gainOf(i));
    return worth(seat, gainOf(seat)) - p.rival * others / (g.n - 1);
  };
  const rested = (i) => (g.rest[i] < 0 ? 0 : REST[g.rest[i]]);
  let go = 0, sure = 0;
  for (let t = 0; t < p.tries; t++) {
    for (let k = 0; k < need; k++) { const j = k + Math.floor(rand() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
    // Somebody who is sure, or has come this far, more likely has something: poor hands for them are dealt again.
    if (p.reads) foes.forEach((f, k) => {
      const firm = p.reads * (g.sure[f] >= 0 ? g.trust[f] : s ? 0.3 : 0), least = g.sure[f] >= 0 ? 4 : 3;
      for (let again = 0; firm && again < 3; again++) {
        if (pointsOf(strength([rest[k * 2], rest[k * 2 + 1], ...seen])) >= least || rand() > firm) break;
        for (const at of [k * 2, k * 2 + 1]) { const j = need + Math.floor(rand() * (rest.length - need)); [rest[at], rest[j]] = [rest[j], rest[at]]; }
      }
    });
    const shared = [...seen, ...rest.slice(foes.length * 2, need)], me = strength([...mine, ...shared]);
    const theirs = foes.map((_, k) => strength([rest[k * 2], rest[k * 2 + 1], ...shared])), top = Math.max(me, ...theirs), pts = pointsOf(top);
    const gain = (plus) => (i) => {
      if (i === seat) return me === top && pts ? pts + plus : 0;
      const k = foes.indexOf(i);
      return k < 0 ? rested(i) : theirs[k] === top && pts ? pts + extra(g, i) : 0;
    };
    go += value(gain(0));
    sure += value(gain(SURE[s]));
  }
  go = go / p.tries + (REST[s] ? p.eager : 0);
  sure /= p.tries;
  const alone = (who, plus) => value((i) => (i === who ? ALONE + plus : g.rest[i] < 0 ? REST[s] : rested(i)));
  if (REST[s] && p.scare) {
    const all = foes.every((f) => g.sure[f] < 0) ? p.scare ** (1 + (foes.length - 1) * 0.6) : 0;   // all of them rest
    sure = all * alone(seat, SURE[s]) + (1 - all) * sure;
  }
  // Resting: a sure point or two, while the others play on for theirs.
  const calm = value((i) => (i === seat ? REST[s] : g.rest[i] >= 0 ? rested(i) : foes.length === 1 ? ALONE + extra(g, i) : 5.4 / foes.length + extra(g, i) / 2));
  const off = () => (rand() + rand() - 1) * p.blur, late = Math.max(...g.score) >= GOAL - 6 ? 0.4 : 1;   // near the end nothing need be saved
  const say = { rest: calm + off(), go: go + off(), sure: sure - p.keep * late + off() };
  if (pointsOf(strength(known)) < p.nerve) say.sure = -Infinity;
  return can.reduce((a, b) => (say[b] > say[a] ? b : a));
}
