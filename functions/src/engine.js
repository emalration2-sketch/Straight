// The rules of STRAIGHT!: the game page (index.html, plays/*.js) runs on this very file, and a server
// can play a finished game again from its seed and moves. Pure: no DOM, no I/O, no Math.random.
// Every shuffle and AI decision comes from the game's seed, so the same seed and the same moves
// always give the same game.
//
// Bump ENGINE_V (and the ?v= in index.html) when a change here would replay a game differently.
export const ENGINE_V = 2;
export const ALL_COLORS = ["PINK", "BLUE", "YELLOW", "GREEN"];
// Ranks are 2..10 and A, which counts as 11 (the highest card).
export const ACE = 11;
export const LEVELS = ["easy", "normal", "hard"];

/* ---------------- rules ---------------- */
// What a table plays by. A special rule (특별 규칙) changes a field or two of it for everybody;
// a seat's own `mods` (탑의 부적, 대장의 규칙) go on top for that seat only.
const BASE = {
  len: 5,          // cards in a row to win
  rainbow: false,  // any colors make a straight
  upside: false,   // a low card takes a high one
  down: 0,         // floor cards lying face down
  extra: 0,        // more captures in the same turn
  seconds: 0,      // a turn's length (0: the usual clock)
  prisms: 2, jokers: 2, bombs: 0,   // bombs: on top of one less than the players
  draw: 2,         // cards drawn when passing
};
const SPECIAL = {
  prism3: { prisms: 3 }, jokers4: { jokers: 4 }, nojoker: { jokers: 0 }, bombs: { bombs: 2 },
  six: { len: 6 }, rainbow: { rainbow: true }, upside: { upside: true }, down: { down: 2 }, twice: { extra: 1 }, redlight: { seconds: 5 },
};
// A seat's mods: any field of BASE, and
//   startJoker startBomb startPrism startAce startHand startScore   n such cards more at the start
//                (in hand; startScore: already collected), taken from the deck
//   foeHand      the others start with n cards fewer        goFirst   this seat begins
//   prisms       3: the whole table gets three prism ranks (its only shared effect)
//   low [colors] hand cards of these colors take any number of their color
//   reach n      a hand card may be n smaller than the floor card
//   aceHigh      an A in hand takes any number of its color        tenAny  a 10 takes any color, 10 or less
//   jokerBy      any number in hand takes a joker from the floor   prismBy any number takes a prism
//   a2 / ten9    an A also counts as 2 / a 10 also as 9 in the straight
//   mix n        n cards of another color may stand in the straight
//   draw n       cards drawn when passing                prismDraw / twinDraw   n cards for taking a
//                prism / a card of the same number
//   jokerFree    laying a joker down does not end the turn
//   firstExtra n n captures more in the first turn       every n   a second capture every n-th turn
//   bombBack     "game": the first bomb used comes back to the hand, "turn": the first one of each turn
//   foeRest      the others sit out their first turn
//   near n       (대장) draws n cards when somebody else is a card away from winning
//   flip         (대장) the order of play turns round after every round
//   spy n        (대장) every n-th turn it plays knowing the other piles and hands
export const VARIANTS = Object.keys(SPECIAL);
const TABLES = Object.fromEntries(VARIANTS.map((id) => [id, { ...BASE, ...SPECIAL[id] }]));
export const rulesFor = (variant) => TABLES[variant] || BASE;
export function rulesOf(g, seat) {
  const mods = g.players[seat] && g.players[seat].mods, table = rulesFor(g.variant);
  return mods ? { ...table, ...mods } : table;
}

/* ---------------- randomness ---------------- */
export function seededRng(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
// Online, any device may have to run an AI turn or a bomb, so nothing depends on how many numbers
// were drawn before: each use has its own generator, named by the point in the game.
// The challenge keeps one stream (g.stream): the deal first, then its bombs.
const bombRand = (g) => g.stream || seededRng(`${g.seed}:bomb:${g.balance.bombs}`);
const aiRand = (g) => seededRng(`${g.seed}:ai:${g.turnSeq}:${g.balance.bombs}${g.acted ? ":2" : ""}`);
const abilityRand = (g, seat) => seededRng(`${g.seed}:ability:${g.turnSeq}:${seat}`);

/* ---------------- cards ---------------- */
// Each game picks 2 of the 10 ranks as its prism ranks: one of a prism rank's 2 copies per color is
// a colorless prism instead, so the number of cards per rank stays the same.
export function buildDeck(colors, prismRanks, r = BASE) {
  const deck = [];
  const put = (card) => { deck.push({ id: deck.length, isReset: false, isJoker: false, isPrism: false, color: null, value: null, ...card }); };
  for (const color of colors) {
    for (let value = 2; value <= ACE; value++) {
      put({ color, value });
      put(prismRanks.includes(value) ? { value, isPrism: true } : { color, value });
    }
  }
  for (let i = 0; i < r.jokers; i++) put({ isJoker: true });
  // Bomb cards: one less than the players (2p = 1, 3p = 2, 4p = 3).
  const bombs = colors.length - 1 + r.bombs;
  for (let i = 0; i < bombs; i++) put({ isReset: true });
  return deck;
}
// A captures as 1 (the lowest); only straights also read it as 11.
export const captureValue = (c) => (c.value === ACE ? 1 : c.value);
export const pointValue = (c) => (c.isReset ? 0 : c.isJoker ? 10 : captureValue(c));
/* A hand card takes a floor card when:
   - both have the same number, whatever the color
   - or the color matches (prisms match any) and the hand card is not smaller (거꾸로: not bigger)
   - a joker on the floor falls only to an A
   A joker in hand is the player's choice: any floor card (capture() below), or banked. The AI only
   banks it, so this function, which also lists the AI's options, says no.
   - a bomb never takes from hand (it is used); on the floor any card takes it */
export function isValidEat(hand, floor, r = BASE) {
  if (hand.isJoker || hand.isReset) return false;
  if (floor.isReset) return true;
  if (floor.isJoker) return hand.value === ACE || !!r.jokerBy;
  if (hand.value === floor.value) return true;
  if (floor.isPrism && r.prismBy) return true;
  if (!hand.isPrism && !floor.isPrism && hand.color !== floor.color) return !!r.tenAny && hand.value === 10;
  if (r.low && r.low.includes(hand.color)) return true;
  if (r.aceHigh && hand.value === ACE) return true;
  const gap = captureValue(hand) - captureValue(floor);
  return (r.upside ? -gap : gap) + (r.reach || 0) >= 0;
}
/** Same side: the seat itself, and in a team game the one across the table. */
export const sameSide = (g, a, b) => a === b || (!!g.team && a % 2 === b % 2);
/** 자물쇠: only the one who locked a floor card (and the partner) may take it until their next turn. */
export const isLocked = (g, seat, f) => f.lock !== undefined && f.lock !== null && g.turnSeq < f.till && !sameSide(g, f.lock, seat);
/** May this seat's hand card take this floor card? What lies face down counts by what it is. */
export function canTake(g, seat, hand, floor) {
  return !isLocked(g, seat, floor) && (hand.isJoker || isValidEat(hand, floor, rulesOf(g, seat)));
}

/* ---------------- straights ---------------- */
// Windows run A(1)-2-3-4-5 up to 7-8-9-10-A(11): an A fills both ends.
const lastStart = (r) => ACE + 1 - r.len;
const rank = (v) => (v === 1 ? ACE : v);
/** The colors a straight can be made in: one by one, or all at once (null). */
const kinds = (colors, r) => (r.rainbow ? [null] : colors);
// What a score pile offers one color: how many cards of each rank. other: what is left, for `mix`.
function offer(score, color, r) {
  const n = new Array(ACE + 1).fill(0), other = r.mix ? new Array(ACE + 1).fill(0) : null;
  for (const c of score) {
    if (c.isJoker || c.isReset) continue;
    if (color === null || c.isPrism || c.color === color) n[c.value]++;
    else if (other) other[c.value]++;
  }
  return { n, other };
}
function missingIn({ n, other }, r, start, each) {
  const end = start + r.len - 1;
  let missing = 0, mix = r.mix || 0;
  for (let v = start; v <= end; v++) {
    if (n[rank(v)]) continue;
    // An A read as 2, a 10 read as 9: one card more than the window itself needs.
    if (v === 2 && r.a2 && n[ACE] > (start === 1 ? 1 : 0)) continue;
    if (v === 9 && r.ten9 && n[10] > (end >= 10 ? 1 : 0)) continue;
    if (mix && other[rank(v)]) { mix--; continue; }
    missing++;
    if (each) each(v);
  }
  return missing;
}
const jokersIn = (score) => score.filter((c) => c.isJoker).length;
/** → { color, start, len }, the one that needs the fewest jokers; null without a straight. color null: 무지개. */
export function findStraight(score, colors, r = BASE) {
  const jokers = jokersIn(score);
  let best = null, least = jokers + 1;
  for (const color of kinds(colors, r)) {
    const o = offer(score, color, r);
    for (let start = 1; start <= lastStart(r); start++) {
      const missing = missingIn(o, r, start);
      if (missing < least) { least = missing; best = { color, start, len: r.len }; }
    }
  }
  return best;
}
// Closest a score pile is to a straight, counting jokers as wild. count = len: findStraight succeeds.
export function straightProgress(score, colors, r = BASE) {
  const jokers = jokersIn(score);
  let best = { color: null, count: 0, start: 0, len: r.len };
  for (const color of kinds(colors, r)) {
    const o = offer(score, color, r);
    for (let start = 1; start <= lastStart(r); start++) {
      const count = Math.min(r.len, r.len - missingIn(o, r, start) + jokers);
      if (count > best.count) best = { color, count, start, len: r.len };
    }
  }
  return best;
}
/** The steps of one straight, each with the card that fills it (jokers last) or null. */
export function straightCards(score, s, r = BASE) {
  const used = new Set(), cards = score.filter((c) => !c.isJoker && !c.isReset), steps = [];
  const pick = (v, ok) => {
    const c = cards.find((x) => !used.has(x.id) && x.value === rank(v) && ok(x));
    if (c) used.add(c.id);
    return c || null;
  };
  const own = (c) => !c.isPrism && (s.color === null || c.color === s.color), prism = (c) => c.isPrism;
  for (let v = s.start; v < s.start + s.len; v++) steps.push(pick(v, own) || pick(v, prism));
  const jokers = score.filter((c) => c.isJoker);
  let mix = r.mix || 0;
  return steps.map((c, k) => {
    const v = s.start + k;
    if (!c && v === 2 && r.a2) c = pick(ACE, own) || pick(ACE, prism);
    if (!c && v === 9 && r.ten9) c = pick(10, own) || pick(10, prism);
    if (!c && mix && (c = pick(v, () => true))) mix--;
    return c || jokers.shift() || null;
  });
}
// How many more cards a score pile needs. With `others` (the other players' score piles, which
// everyone sees), windows needing a card whose every copy is already taken are skipped.
export function straightNeed(score, colors, r = BASE, others = null, prismRanks = []) {
  let best = r.len;
  for (const color of kinds(colors, r)) {
    const o = offer(score, color, r);
    for (let start = 1; start <= lastStart(r); start++) {
      let dead = false;
      const missing = missingIn(o, r, start, others && ((v) => { if (!cardStillOut(color, rank(v), colors, others, prismRanks)) dead = true; }));
      if (!dead && missing < best) best = missing;
    }
  }
  return Math.max(0, best - jokersIn(score));
}
// A prism rank has 1 colored copy + 1 prism per color; other ranks have 2 colored copies.
function cardStillOut(color, v, colors, others, prismRanks) {
  const total = color === null ? 2 * colors.length : prismRanks.includes(v) ? 1 + colors.length : 2;
  let taken = 0;
  for (const pile of others) for (const c of pile) if (!c.isJoker && !c.isReset && c.value === v && (color === null || c.color === color || c.isPrism)) taken++;
  return taken < total;
}

/* ---------------- a game ---------------- */
// The game page's `state` has the same fields as the object made here, so the functions below work
// on both. seats = [{ isAI, mods?, ab? }] in table order.
export function newGame({ seed, seats, daily = false, variant = null, difficulty = "normal", team = false }) {
  const colors = ALL_COLORS.slice(0, daily ? 2 : seats.length), r = rulesFor(variant);
  const prisms = Math.max(r.prisms, ...seats.map((s) => (s.mods && s.mods.prisms) || 0));
  const rand = seededRng(daily ? seed : `${seed}:deal`);
  const prismRanks = shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, ACE], rand).slice(0, prisms);
  // Cards a seat starts with are set aside before the deal, so that nobody else is dealt them. Bombs are
  // few: when more seats start with one than the deck has, it gets enough.
  const wanted = seats.reduce((n, s) => n + ((s.mods && s.mods.startBomb) || 0), 0);
  const centerDeck = shuffle(buildDeck(colors, prismRanks, { ...r, bombs: Math.max(r.bombs, wanted - colors.length + 1) }), rand);
  const kept = seats.map((s) => (s.mods ? startCards(centerDeck, s.mods) : []));
  const floor = turnDown(centerDeck.splice(0, 8), r);
  const players = seats.map((s) => ({ ...s, isAI: !!s.isAI, hand: centerDeck.splice(0, 8), score: [] }));
  const dice = seededRng(`${seed}:order`);
  const draws = seats.map(() => 1 + Math.floor(dice() * 10));
  let turnOrder = seats.map((_, i) => i).sort((a, b) => draws[b] - draws[a] || a - b);
  if (team) turnOrder = seats.map((_, i) => (turnOrder[0] + i) % seats.length);   // sides take turns
  const g = {
    seed, stream: daily ? rand : null, daily, variant, team, aiDifficulty: difficulty,
    players, floor, centerDeck, colors, prismRanks, draws, turnOrder,
    currentTurnPos: 0, turnSeq: 0, dir: 1, steps: 0, stagnantTurns: 0, turnTimedOut: false,
    left: 1, acted: false, again: false,
    balance: { jokers: 0, bombs: 0, autoResets: 0 },
    gameOver: false, winnerIndex: null, winnerStraight: null, isDraw: false,
  };
  players.forEach((p, i) => { p.hand.push(...kept[i]); if (p.mods) headStart(g, i, rand); });
  startTurn(g);
  return g;
}
// 뒤집힌 바닥: the last cards of the new floor lie face down, one in each row.
function turnDown(floor, r) {
  for (let i = 0; i < r.down; i++) { const c = floor[i ? 6 : 1]; if (c) c.down = true; }
  return floor;
}
function startCards(deck, m) {
  const cards = [];
  const take = (n, ok) => { for (; n > 0; n--) { const i = deck.findIndex(ok); if (i >= 0) cards.push(deck.splice(i, 1)[0]); } };
  take(m.startJoker || 0, (c) => c.isJoker);
  take(m.startBomb || 0, (c) => c.isReset);
  take(m.startPrism || 0, (c) => c.isPrism);
  take(m.startAce || 0, (c) => c.value === ACE && !c.isPrism);
  take(m.startHand || 0, (c) => !c.isJoker && !c.isReset);
  return cards;
}
// The rest of what a seat's mods give it before the first turn.
function headStart(g, seat, rand) {
  const p = g.players[seat], m = p.mods, deck = g.centerDeck;
  for (let i = 0; i < (m.startScore || 0); i++) { const k = deck.findIndex((c) => !c.isJoker && !c.isReset); if (k >= 0) p.score.push(deck.splice(k, 1)[0]); }
  if (m.foeHand) g.players.forEach((q, i) => { if (i !== seat) deck.push(...shuffle(q.hand, rand).splice(0, m.foeHand)); });
  if (m.goFirst) g.turnOrder = [seat, ...g.turnOrder.filter((i) => i !== seat)];
}
export const currentSeat = (g) => g.turnOrder[g.currentTurnPos];
/** Where a seat's cards go: partners share the pile of the lower seat. */
export const pileOf = (g, seat) => g.players[g.team ? seat % 2 : seat].score;
export const progressOf = (g, seat) => straightProgress(pileOf(g, seat), g.colors, rulesOf(g, seat));
const at = (cards, id) => cards.findIndex((c) => c.id === id);
const roundOf = (g) => Math.floor(g.turnSeq / g.turnOrder.length);

function startTurn(g) {
  const seat = currentSeat(g), r = rulesOf(g, seat), round = roundOf(g);
  g.acted = false;
  g.left = 1 + r.extra + (r.firstExtra && round === 0 ? r.firstExtra : 0) + (r.every && round % r.every === r.every - 1 ? 1 : 0);
  g.bombedBack = false;
  // 하마터면: one card more whenever somebody is a card away from winning.
  if (r.near && g.centerDeck.length && g.players.some((_, i) => !sameSide(g, i, seat) && straightNeed(pileOf(g, i), g.colors, rulesOf(g, i)) <= 1)) {
    g.players[seat].hand.push(...g.centerDeck.splice(0, r.near));
    return "near";
  }
  return null;
}
/** The hand card goes to the captured card's place. → the captured card, or null if not allowed */
export function capture(g, seat, handId, floorId) {
  const p = g.players[seat], hi = at(p.hand, handId), fi = at(g.floor, floorId);
  if (hi < 0 || fi < 0 || g.left < 1 || !canTake(g, seat, p.hand[hi], g.floor[fi])) return null;
  const got = g.floor[fi], mine = p.hand.splice(hi, 1)[0], r = rulesOf(g, seat);
  // 뒤집힌 바닥: what is put there lies face down too.
  g.floor[fi] = got.down ? { ...mine, down: true } : mine;
  delete got.down; delete got.lock; delete got.till;
  (got.isReset ? p.hand : pileOf(g, seat)).push(got);   // a bomb is kept to be used later
  const bonus = (got.isPrism && r.prismDraw || 0) + (got.value !== null && got.value === mine.value && r.twinDraw || 0);
  if (bonus) p.hand.push(...g.centerDeck.splice(0, bonus));
  g.stagnantTurns = 0;
  g.left--;
  g.acted = true;
  return got;
}
/** A face-down card this hand card can't take: it is turned over and the turn is gone. → that card or null */
export function missDown(g, seat, handId, floorId) {
  const hand = g.players[seat].hand.find((c) => c.id === handId), f = g.floor[at(g.floor, floorId)];
  if (!hand || !f || !f.down || canTake(g, seat, hand, f)) return null;
  delete f.down;
  g.stagnantTurns++;
  g.left = 0;
  return f;
}
/** Takes the turn, unless the seat banks for free (가벼운 조커). */
export function bankJoker(g, seat, id) {
  const p = g.players[seat], i = at(p.hand, id);
  if (i < 0 || !p.hand[i].isJoker) return false;
  pileOf(g, seat).push(p.hand.splice(i, 1)[0]);
  g.balance.jokers++;
  if (rulesOf(g, seat).jokerFree) return true;
  g.stagnantTurns++;
  g.left = 0;
  return true;
}
/** Does the turn go on after what was just done? (두 장씩, 가벼운 조커) */
export const turnGoesOn = (g) => !g.gameOver && g.left > 0;
/** How many cards passing brings now: none once something was taken this turn, none on 빨간 불 when the time is up. */
export function drawCount(g, seat, timedOut) {
  const r = rulesOf(g, seat);
  return g.acted || (timedOut && r.seconds) ? 0 : Math.min(r.draw, g.centerDeck.length);
}
/** Passes. → how many cards were drawn */
export function drawTwo(g, seat, timedOut) {
  const drawn = g.centerDeck.splice(0, drawCount(g, seat, timedOut));
  g.players[seat].hand.push(...drawn);
  if (!g.acted) g.stagnantTurns++;
  g.left = 0;
  return drawn.length;
}
// A bomb is a free action: the turn goes on with the new floor. Two halves, because the page shows
// the old floor flying back into the deck in between.
export function lightBomb(g, seat, id) {
  const p = g.players[seat], i = at(p.hand, id);
  if (i < 0 || !p.hand[i].isReset) return null;
  g.balance.bombs++;
  return p.hand.splice(i, 1)[0];
}
/** → the new floor (not yet put on the table). The used bomb goes back into the rest of the deck. */
export function blastFloor(g, bomb) {
  const rand = bombRand(g), seat = currentSeat(g), p = g.players[seat], r = rulesOf(g, seat);
  g.floor.forEach((c) => { delete c.down; delete c.lock; delete c.till; });
  g.centerDeck = shuffle(g.centerDeck.concat(g.floor), rand);
  g.floor = [];
  const fresh = turnDown(g.centerDeck.splice(0, 8), r);
  // bombBack: the first bomb of the game ("game") or of every turn ("turn") returns to the hand.
  if (r.bombBack && !(r.bombBack === "game" ? p.bombedBack : g.bombedBack)) { p.bombedBack = g.bombedBack = true; p.hand.push(bomb); }
  else g.centerDeck.splice(Math.floor(rand() * (g.centerDeck.length + 1)), 0, bomb);
  g.stagnantTurns = 0;
  return fresh;
}
/** Ends the game if this seat's pile has a straight. */
export function checkStraight(g, seat) {
  const straight = findStraight(pileOf(g, seat), g.colors, rulesOf(g, seat));
  if (straight) Object.assign(g, { gameOver: true, isDraw: false, winnerIndex: seat, winnerStraight: straight });
  return straight;
}
/** win | loss | draw, for a seat (partners win together) */
export const outcomeOf = (g, seat) => (g.isDraw ? "draw" : sameSide(g, g.winnerIndex, seat) ? "win" : "loss");
/** Next player, or a draw: a full round without a capture and nothing left to draw. → "near" when the
 *  next seat got a card for it (startTurn) */
export function endTurn(g) {
  const actor = g.players[currentSeat(g)], n = g.turnOrder.length;
  if (!actor.isAI && !g.turnTimedOut) actor.timeoutStreak = 0;
  g.turnTimedOut = false;
  if (g.centerDeck.length === 0 && g.stagnantTurns >= (g.daily ? 3 : n)) {
    Object.assign(g, { gameOver: true, isDraw: true, winnerIndex: null, winnerStraight: null });
    return null;
  }
  const rests = actor.mods && actor.mods.foeRest && !actor.rested;   // 느긋한 상대: the others sit out one turn
  if (rests) actor.rested = true;
  // 그러게: the table turns round after every round, so whoever ended one begins the next. An extra turn
  // is not a step of the round.
  if (!g.again && !rests) {
    const flip = g.players.some((p) => p.mods && p.mods.flip);
    if (flip && ++g.steps % n === 0) g.dir = -g.dir;
    else g.currentTurnPos = (g.currentTurnPos + (flip ? g.dir : 1) + n) % n;
  }
  g.again = false;
  g.turnSeq++;
  return startTurn(g);
}

/* ---------------- 능력 한 장 ---------------- */
// One of these per seat (players[i].ab), used once a game on one's own turn. Free: the turn goes on.
//   swap  a floor card for the top of the deck · peek the top two cards of the deck · again one more
//   turn after this · fresh a whole new hand · prism a hand card becomes a prism · lock a floor card
export const ABILITIES = ["swap", "peek", "again", "fresh", "prism", "lock"];
/** What the ability needs pointed at: "floor", "hand" or nothing. */
export const abilityNeeds = (id) => (id === "swap" || id === "lock" ? "floor" : id === "prism" ? "hand" : "");
/** Three to choose from. */
export const abilityChoice = (seed) => shuffle(ABILITIES.slice(), seededRng(`${seed}:choice`)).slice(0, 3);
/** cardId: the card pointed at. → true when it was used */
export function useAbility(g, seat, cardId) {
  const p = g.players[seat], id = p.ab, rand = abilityRand(g, seat);
  if (!ABILITIES.includes(id) || p.abUsed) return false;
  const cards = abilityNeeds(id) === "floor" ? g.floor : p.hand, i = abilityNeeds(id) ? at(cards, cardId) : -1, card = cards[i];
  if (abilityNeeds(id) && !card) return false;
  if (id === "swap") {
    if (!g.centerDeck.length || isLocked(g, seat, card)) return false;
    g.floor[i] = g.centerDeck.shift();
    delete card.down; delete card.lock; delete card.till;
    g.centerDeck.splice(Math.floor(rand() * (g.centerDeck.length + 1)), 0, card);
  } else if (id === "lock") {
    card.lock = seat;
    card.till = g.turnSeq + g.turnOrder.length;
  } else if (id === "prism") {
    if (card.isJoker || card.isReset || card.isPrism) return false;
    p.hand[i] = { ...card, color: null, isPrism: true };
  } else if (id === "fresh") {
    const n = p.hand.length;
    if (!n) return false;
    g.centerDeck = shuffle(g.centerDeck.concat(p.hand), rand);
    p.hand = g.centerDeck.splice(0, n);
  } else if (id === "again") g.again = true;
  p.abUsed = true;
  return true;
}

/* ---------------- away players (online) ---------------- */
export function turnLimit(p, g) {
  if (p && p.isAI) return 20000;
  const r = g && rulesFor(g.variant);
  if (r && r.seconds) return r.seconds * 1000;
  const t = (p && p.timeouts) || 0;
  return t >= 2 ? 15000 : t === 1 ? 30000 : 60000;
}
/** Two in a row online hand the seat to an easy AI (빨간 불: six). → true when that just happened */
export function noteTimeout(g, seat, online) {
  const p = g.players[seat];
  p.timeouts = (p.timeouts || 0) + 1;
  p.timeoutStreak = (p.timeoutStreak || 0) + 1;
  g.turnTimedOut = true;
  if (!online || p.timeoutStreak < (rulesFor(g.variant).seconds ? 6 : 2) || p.aiTakeover) return false;
  p.isAI = p.aiTakeover = true;
  return true;
}
export function takeSeatBack(g, seat) {
  Object.assign(g.players[seat], { isAI: false, aiTakeover: false, timeoutStreak: 0, timeouts: 0 });
}
/** One on one the other player wins on the spot; otherwise an easy AI plays on. */
export function forfeit(g, seat) {
  const p = g.players[seat];
  Object.assign(p, { isAI: true, aiTakeover: true, aiTurns: Math.max(p.aiTurns || 0, LEFT_TURNS), quit: true });
  if (g.turnOrder.length === 2) Object.assign(g, { gameOver: true, isDraw: false, winnerIndex: g.turnOrder.find((i) => i !== seat), winnerStraight: null });
}
// 탈주 패배: the AI played this many turns for a seat — a loss whatever the result.
export const LEFT_TURNS = 3;
export const hasLeft = (p) => (p.aiTurns || 0) >= LEFT_TURNS;
export function countAiTurn(g, seat) {
  const p = g.players[seat];
  if (!p.aiTakeover || p.aiTurnSeq === g.turnSeq) return;
  p.aiTurnSeq = g.turnSeq;
  p.aiTurns = (p.aiTurns || 0) + 1;
}

/* ---------------- AI ---------------- */
// Difficulty is how well the AI plays:
// - easy: sometimes passes up captures, often grabs a random one, doesn't always bank jokers
// - normal: always takes the capture that moves its own straight forward most
// - hard: also blocks opponents close to a straight (peeking at their hands), avoids leaving them
//   the card they need, and wipes the floor with a bomb when someone is one card away.
export const AI_PROFILES = {
  easy: { skipCapture: 0.35, randomPick: 0.75, bankJoker: 0.35, useReset: 0.3, progressW: 8, deny: false, placeCost: false, countCards: false },
  normal: { skipCapture: 0, randomPick: 0.1, bankJoker: 1, useReset: 1, progressW: 20, deny: false, placeCost: false, countCards: false },
  hard: { skipCapture: 0, randomPick: 0, bankJoker: 1, useReset: 1, progressW: 30, deny: true, placeCost: true, countCards: true },
};
// A seat may carry its own way of playing (players[i].prof, 모험의 버릇): { base: level, …the fields
// above to change } and
//   min / max   only takes floor cards of that rank or higher / lower (A = 1), unless it wins
//   fond        { high, low, PINK, BLUE, YELLOW, GREEN, prism, bomb, twin }: points added for a floor
//               card by its rank (times high or 11-rank times low), color or kind (twin: same number)
//   holdJoker   keeps jokers in hand until one wins the game
//   shy         passes instead when it holds fewer cards than this
function profileOf(g, seat) {
  const p = g.players[seat];
  // A seat taken over from a player who left plays at 쉬움.
  if (p.aiTakeover) return AI_PROFILES.easy;
  const prof = p.prof ? { ...(AI_PROFILES[p.prof.base] || AI_PROFILES.normal), ...p.prof } : AI_PROFILES[g.aiDifficulty] || AI_PROFILES.normal;
  // 뱀파이어: every second turn it looks at what the others have collected and gets in the way.
  return spying(g, seat) ? { ...prof, deny: true, placeCost: true } : prof;
}
export const spying = (g, seat) => { const m = g.players[seat].mods; return !!(m && m.spy && roundOf(g) % m.spy === m.spy - 1); };
function fondness(fond, hand, floor) {
  const v = captureValue(floor);
  return (fond.high || 0) * v + (fond.low || 0) * (11 - v) + ((floor.color && fond[floor.color]) || 0)
    + (floor.isPrism ? fond.prism || 0 : 0) + (floor.isReset ? fond.bomb || 0 : 0) + (floor.value === hand.value ? fond.twin || 0 : 0);
}
function scoreCapture(g, seat, hand, floor, foes, prof, r) {
  const colors = g.colors, others = prof.countCards ? foes.map((f) => f.score) : null, mine = pileOf(g, seat);
  const need = (score, rules, piles) => straightNeed(score, colors, rules, piles, g.prismRanks);
  let s = 0;
  if (floor.isReset) s += 6;
  else {
    const next = mine.concat([floor]);
    if (need(next, r) === 0) return 1000;
    s += (need(mine, r, others) - need(next, r, others)) * prof.progressW;
    s += pointValue(floor) * 0.3;
    if (floor.isPrism) s += 3;
  }
  if (prof.fond) s += fondness(prof.fond, hand, floor);
  if (!prof.deny && !prof.placeCost) return s - pointValue(hand) * 0.05;
  for (const foe of foes) {
    const foeNeed = need(foe.score, foe.r);
    // What the opponent would still need with this card, or -1 if it is no use to them.
    const helps = (card) => {
      if (card.isReset) return -1;
      const na = need(foe.score.concat([card]), foe.r);
      return na < foeNeed && foe.hand.some((h) => isValidEat(h, card, foe.r)) ? na : -1;
    };
    if (prof.deny) {
      const taken = helps(floor);
      if (taken === 0) s += 200; else if (taken > 0) s += foeNeed <= 2 ? 25 : 8;
    }
    if (prof.placeCost) {
      const left = helps(hand);   // the hand card stays on the floor in the captured card's place
      if (left === 0) s -= 150; else if (left > 0) s -= foeNeed <= 2 ? 20 : 6;
    }
  }
  return s - pointValue(hand) * 0.05;
}
/** What the AI does next: { type: "capture", hand, floor } | "bomb" | "joker" { id } | "ability" { id: card or undefined } | "draw". */
export function aiMove(g, seat) {
  const me = g.players[seat], rand = aiRand(g), prof = profileOf(g, seat), r = rulesOf(g, seat), mine = pileOf(g, seat);
  const foes = g.players.map((p, i) => ({ score: pileOf(g, i), hand: p.hand, r: rulesOf(g, i), seat: i })).filter((f) => !sameSide(g, f.seat, seat));
  const hand = me.hand.slice().sort((a, b) => a.id - b.id);   // a player may have sorted this hand
  const bomb = g.centerDeck.length > 0 ? hand.find((c) => c.isReset) : null;
  const useBomb = () => ({ type: "bomb", id: bomb.id });

  let pick = null;
  const options = [];
  for (const h of hand) for (const f of g.floor) if (!f.down && !isLocked(g, seat, f) && isValidEat(h, f, r)) options.push({ h, f });
  if (options.length && !(rand() < prof.skipCapture)) {
    let scored = options.map((o) => ({ ...o, s: scoreCapture(g, seat, o.h, o.f, foes, prof, r) }));
    if (prof.min || prof.max) scored = scored.filter((o) => o.s >= 1000 || o.f.isReset || o.f.isJoker || (captureValue(o.f) >= (prof.min || 0) && captureValue(o.f) <= (prof.max || 99)));
    if (prof.shy && hand.length < prof.shy) scored = scored.filter((o) => o.s >= 1000);
    scored.sort((a, b) => b.s - a.s);
    if (scored.length) pick = scored[0].s < 1000 && rand() < prof.randomPick ? scored[Math.floor(rand() * scored.length)] : scored[0];
  }
  const ability = me.ab && !me.abUsed && !g.acted ? aiAbility(g, seat, pick, hand, foes, prof, r, rand) : null;
  if (ability) return ability;
  // 코뿔났소: the first bomb of a turn costs nothing, so it is lit whenever the floor is no help.
  if (bomb && r.bombBack === "turn" && !g.bombedBack && (!pick || pick.s < prof.progressW)) return useBomb();
  if (prof.deny && bomb) {
    const threat = Math.min(...foes.map((f) => straightNeed(f.score, g.colors, f.r)));
    if (threat <= 1 && (!pick || pick.s < 30)) return useBomb();
  }
  // Hard won't hand an opponent their winning card just to make a capture.
  if (pick && !(prof.placeCost && pick.s < -50 && g.centerDeck.length > 0)) return { type: "capture", hand: pick.h.id, floor: pick.f.id };
  if (bomb && rand() < prof.useReset) return useBomb();
  const joker = hand.find((c) => c.isJoker);
  if (joker && (straightNeed(mine, g.colors, r) <= 1 || (!prof.holdJoker && rand() < prof.bankJoker))) return { type: "joker", id: joker.id };
  // 뒤집힌 바닥: nothing better to do, so now and then it tries its luck.
  const down = g.floor.filter((f) => f.down), tries = hand.filter((c) => !c.isJoker && !c.isReset);
  if (down.length && tries.length && rand() < 0.35) return { type: "capture", hand: tries[Math.floor(rand() * tries.length)].id, floor: down[Math.floor(rand() * down.length)].id };
  return { type: "draw" };
}
// When its ability helps: an easy AI only gets round to it now and then.
function aiAbility(g, seat, pick, hand, foes, prof, r, rand) {
  if (prof.skipCapture && rand() < 0.6) return null;
  const mine = pileOf(g, seat), need = (score, rules = r) => straightNeed(score, g.colors, rules);
  const now = need(mine), won = !!pick && pick.s >= 1000, gains = !!pick && !pick.f.isReset && need(mine.concat([pick.f])) < now;
  const winsFor = (f, card) => !card.isReset && need(f.score.concat([card]), f.r) === 0 && f.hand.some((h) => isValidEat(h, card, f.r));
  const danger = g.floor.find((c) => !c.down && !isLocked(g, seat, c) && c !== (pick && pick.f) && foes.some((f) => winsFor(f, c)));
  if (won) return null;
  switch (g.players[seat].ab) {
    case "again": return gains && now <= 3 ? { type: "ability" } : null;
    case "fresh": return !pick && hand.length >= 5 ? { type: "ability" } : null;
    case "swap": return g.centerDeck.length && (danger || !gains) ? { type: "ability", id: (danger || g.floor.find((c) => !c.down && !isLocked(g, seat, c)) || {}).id } : null;
    case "lock": return danger ? { type: "ability", id: danger.id } : null;
    case "prism": {
      if (gains) return null;
      const c = hand.find((h) => !h.isJoker && !h.isReset && !h.isPrism && g.floor.some((f) => !f.down && !f.isReset && !isLocked(g, seat, f)
        && isValidEat({ ...h, color: null, isPrism: true }, f, r) && need(mine.concat([f])) < now));
      return c ? { type: "ability", id: c.id } : null;
    }
    default: return null;
  }
}

/* ---------------- playing a game again ---------------- */
// One action as text: c<hand>-<floor> capture (or a try at a face-down card) · m<hand>-<floor> a
// capture after which the turn goes on (두 장씩) · j<card> bank a joker · b<card> bomb · x or x<card>
// the ability · d pass (drawing two) · t time ran out. Online only: r seat taken back · f forfeit ·
// v the win, when an AI is all that is left of the one opponent · i the AI's whole turn.
export const ACTION = /^(?:[cm](\d{1,3})-(\d{1,3})|([jb])(\d{1,3})|x(\d{1,3})?|([dtrfvi]))$/;

function finishAction(g, seat) { if (!checkStraight(g, seat) && !turnGoesOn(g)) endTurn(g); }
function playAi(g) {
  const seat = currentSeat(g), seq = g.turnSeq;
  countAiTurn(g, seat);
  while (!g.gameOver && g.turnSeq === seq) {
    const m = aiMove(g, seat);
    if (m.type === "bomb") { g.floor = blastFloor(g, lightBomb(g, seat, m.id)); continue; }
    if (m.type === "ability" && useAbility(g, seat, m.id)) continue;
    if (m.type === "capture") { if (!capture(g, seat, m.hand, m.floor)) missDown(g, seat, m.hand, m.floor); }
    else if (m.type === "joker") bankJoker(g, seat, m.id);
    else drawTwo(g, seat);
    finishAction(g, seat);
  }
}
/**
 * Applies one action; false (and nothing changes) if the rules don't allow it here.
 * waited: set when somebody else called this seat's time — how long the turn had been running.
 * tally[seat] counts what the player did by hand (missions).
 */
export function play(g, seat, text, { online = false, waited, tally } = {}) {
  const m = ACTION.exec(text), p = g.players[seat];
  if (!m || !p || g.gameOver) return false;
  const kind = m[6] || m[3] || (text[0] === "x" ? "x" : "c"), mine = seat === currentSeat(g);
  const count = (k) => { if (tally) (tally[seat] ??= { jokersBanked: 0, prismBanked: 0, bombsUsed: 0 })[k]++; };
  if (kind === "r") {
    if (!online || !p.aiTakeover) return false;
    takeSeatBack(g, seat);
    return true;
  }
  if (kind === "f") {
    if (!online || p.quit || (p.isAI && !p.aiTakeover)) return false;
    forfeit(g, seat);
    return true;
  }
  if (kind === "v") {
    const other = g.turnOrder.find((i) => i !== seat);
    if (!online || p.isAI || g.turnOrder.length !== 2 || !g.players[other].aiTakeover) return false;
    forfeit(g, other);
    return true;
  }
  if (!mine) return false;
  if (kind === "i") {
    if (!online || !p.isAI) return false;
    playAi(g);
    return true;
  }
  if (p.isAI) return false;
  if (kind === "x") return useAbility(g, seat, m[5] === undefined ? undefined : Number(m[5]));   // the turn goes on
  if (text[0] === "m" && !(g.left > 1)) return false;
  if (kind === "c") {
    const got = capture(g, seat, Number(m[1]), Number(m[2]));
    if (!got && !missDown(g, seat, Number(m[1]), Number(m[2]))) return false;
    if (got && got.isPrism) count("prismBanked");
  } else if (kind === "j") {
    if (!bankJoker(g, seat, Number(m[4]))) return false;
    count("jokersBanked");
  } else if (kind === "b") {
    const bomb = lightBomb(g, seat, Number(m[4]));
    if (!bomb) return false;
    g.floor = blastFloor(g, bomb);
    count("bombsUsed");
    return true;   // the turn goes on
  } else {
    if (kind === "t") {
      if (g.daily || (waited !== undefined && waited < turnLimit(p, g))) return false;
      noteTimeout(g, seat, online);
    }
    drawTwo(g, seat, kind === "t");
  }
  finishAction(g, seat);
  return true;
}
/** Solo and challenge: seat 0 is the player, the AI seats play by themselves. null = not a real game. */
export function replaySolo(setup, moves) {
  const g = newGame(setup), tally = [];
  const runAi = () => { while (!g.gameOver && g.players[currentSeat(g)].isAI) playAi(g); };
  runAi();
  for (const text of moves) {
    if (!play(g, 0, text, { tally })) return null;
    runAi();
  }
  return { g, tally };
}
/** Online: log = [{ s: seat, a: action, w?: waited }]. An action the rules don't allow is skipped. */
export function replayOnline(setup, log) {
  const g = newGame(setup), tally = [];
  for (const e of log) play(g, e.s, e.a, { online: true, waited: e.w, tally });
  return { g, tally };
}
/** Every seat played by the AI, to the end: for looking at how long games last and who wins. */
export function autoPlay(setup, maxTurns = 600) {
  const g = newGame({ ...setup, seats: setup.seats.map((s) => ({ ...s, isAI: true })) });
  while (!g.gameOver && g.turnSeq < maxTurns) playAi(g);
  return g;
}
