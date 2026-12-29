// Finished games are played again here (engine.js), and only the server writes what they are worth:
// levels, season LP, the challenge, the record and mission progress.
//   games/s_{uid}  the solo game the player is on or will play next. Every result comes with the next
//                  game, so the page asks for one only when it has none; last = { gid, done }: the game
//                  before, in case its answer got lost
//   games/d_{uid}  today's challenge
//   games/{gid}    an online game: seats, seed and `log`, which the players append to
//                  (firestore.rules: own seat only, never changed) · removed after 3 days
// A game the page started without the server simply isn't judged.
// R: the rules (engine.js) of the version a game is played on; for a while that can be the one before.
import { ENGINES, rulesOfVersion } from "./engines.js";
import { addCounts, addLp, CHALLENGE_LP, dayKey, kstDay, lastSeasonOf, RANK_MAX_LP, seasonOf, weeklyId, winLp } from "./progress.js";
import { challengeSeed } from "./deals.js";
import { emptyWallet } from "./coins.js";
import { gamePath, levelPath, ms, rankPath, seasonPath, scorePath, statsPath, userPath, walletPath } from "./docs.js";
import { eventGame } from "./events.js";
import { fail } from "./fail.js";
import { eventsNow, isRecord, needOn, needUid, readData } from "./input.js";
import { checkedLook, medalsOf, nickOf, STARTER } from "./looks.js";

const DAY_MS = 86400000, MAX_MOVES = 800;
// A turn can't take less than this, whoever or whatever is playing.
const TURN_MS = 300;
// A solo game that may have been on when its player was banned still counts.
const RUNNING_MS = 1800000;

/** now: for a new game; without it, for one that was dealt already. */
function needRules(deps, v, now) {
  const R = rulesOfVersion(v, now, deps.engines);
  if (!R) throw fail("old_app");
  return R;
}
const banPath = (uid) => `bans/${uid}`;
const isBanned = (ban, now) => ms(ban?.until) > now;
async function needNotBanned(deps, uid) {
  if (isBanned(await deps.store.read(banPath(uid)), deps.now())) throw fail("banned");
}
/** The name and character on the boards. */
function shownAs(user) {
  const avatar = user?.progress?.straightDefaultAvatar, name = nickOf(user);
  const ok = typeof avatar === "string" && avatar ? avatar.slice(0, 32) : STARTER;
  return { name: name ?? ok, avatar: ok };
}

/* ---------------- starting ---------------- */
export async function gameStartCall(deps, call) {
  const uid = needUid(call), kind = isRecord(call.data) ? call.data.kind : null;
  if (kind === "solo") return startSolo(deps, uid, call.data);
  if (kind === "daily") return startDaily(deps, uid, call.data);
  if (kind === "online") return startOnline(deps, uid, call.data);
  throw fail("input");
}

/** Dealt ahead of time, so how many play and how hard comes with the result. */
const dealSolo = (deps, uid, v) => ({ kind: "solo", gid: deps.newId(), uid, v, seed: deps.newId(), at: deps.now(), done: null });
async function startSolo(deps, uid, data) {
  const { v } = readData(data, ["kind", "v"]);
  needRules(deps, v, deps.now());
  await needNotBanned(deps, uid);
  const game = dealSolo(deps, uid, v);
  await deps.store.tx(async (t) => { t.set(gamePath(`s_${uid}`), game); });
  return { gid: game.gid, seed: game.seed };
}

const dailyCards = (R, seed) => { const g = R.newGame({ seed, seats: [{}], daily: true }); return JSON.stringify([g.players[0].hand, g.floor, g.centerDeck, g.prismRanks]); };
/** One try a day: starting leaves a "failed" score, finishing fills it in. Everybody gets the same
 *  cards, so the version before plays it only if its rules deal them the same way. */
async function startDaily(deps, uid, data) {
  const { v } = readData(data, ["kind", "v"]), now = deps.now(), day = dayKey(now), seed = challengeSeed(kstDay(now));
  const R = needRules(deps, v, now), { rules } = deps.engines ?? ENGINES;
  if (R !== rules && dailyCards(R, seed) !== dailyCards(rules, seed)) throw fail("old_app");
  await needOn(deps, "daily");
  await needNotBanned(deps, uid);
  const game = { kind: "daily", gid: deps.newId(), uid, v, seed, day, at: now, done: null };
  await deps.store.tx(async (t) => {
    const [score, user] = await Promise.all([t.get(scorePath(day, uid)), t.get(userPath(uid))]);
    if (score) throw fail("played");
    t.set(scorePath(day, uid), { ...shownAs(user), failed: true, at: new Date(now) });
    t.set(gamePath(`d_${uid}`), game);
  });
  return { gid: game.gid, seed: game.seed, day };
}

/** The host starts the lobby's game: AI in the empty seats, the deal written into the room. */
async function startOnline(deps, uid, data) {
  const { v, room: code, difficulty, ai } = readData(data, ["kind", "v", "room", "difficulty", "ai"]), R = needRules(deps, v, deps.now());
  if (typeof code !== "string" || !/^[A-HJ-NP-Z2-9]{5}$/.test(code) || !R.LEVELS.includes(difficulty)
    || !Array.isArray(ai) || ai.length > 3 || !ai.every((n) => typeof n === "string" && /^[\p{L}\p{N} ]{1,16}$/u.test(n))) throw fail("input");
  await needOn(deps, "online");
  const lobbyOf = (room) => {
    const people = room && Array.isArray(room.players) ? room.players : [];
    const host = people.find((p) => p && p.clientId === room.hostClientId);
    if (!room || room.phase !== "lobby" || room.mode === "cup" || !host || host.uid !== uid) throw fail("not_ready");
    if (people.length > room.maxPlayers || ![2, 3, 4].includes(room.maxPlayers) || !people.every((p) => p && p.avatarPicked)
      || !(room.public || people.every((p) => p === host || p.ready))) throw fail("not_ready");
    // Everyone signed in under their own account, on the same version of the game.
    if (!people.every((p) => p.v === v && typeof p.uid === "string" && (room.uids ?? []).includes(p.uid))) throw fail("old_app");
    if (new Set(people.map((p) => p.uid)).size !== people.length) throw fail("not_ready");
    if (people.length + ai.length < room.maxPlayers) throw fail("input");
    return people;
  };
  const who = (people) => people.map((p) => [p.clientId, p.side, p.ab]).join();
  const people = lobbyOf(await deps.store.read(`rooms/${code}`));
  const medals = await medalsOf(deps, lastSeasonOf(deps.now()));
  const looks = await Promise.all(people.map((p) => checkedLook(deps, p, medals)));

  const gid = deps.newId(), seed = deps.newId();
  await deps.store.tx(async (t) => {
    const room = await t.get(`rooms/${code}`);
    if (who(lobbyOf(room)) !== who(people)) throw fail("not_ready");   // somebody came or went just now
    const now = deps.now();
    const team = room.mode === "team", variant = R.VARIANTS.includes(room.variant) ? room.variant : null, round = (Number(room.game) || 0) + 1;
    let seats = looks.map((p) => ({ ...p, isAI: false, ready: false, hand: [], score: [] }));
    for (let i = 0; seats.length < room.maxPlayers; i++) seats.push({ clientId: null, uid: null, name: ai[i], characterName: ai[i], isAI: true });
    if (team) seats = teamSeats(seats);
    // 능력 대결: one of the three the lobby offered, else the first of them.
    seats.forEach((p, i) => {
      const offer = room.ability ? R.abilityChoice(p.isAI ? `${seed}:${i}` : `${code}:${room.game}:${p.clientId}`) : [null];
      p.ab = offer.includes(p.ab) ? p.ab : offer[0];
    });
    const g = R.newGame({ seed, seats, difficulty, variant, team });
    const first = g.players[R.currentSeat(g)];
    t.set(gamePath(gid), {
      kind: "online", gid, v, seed, difficulty, variant, team, room: code, at: now, turnAt: new Date(now), log: [], done: null, expireAt: now + 3 * DAY_MS,
      uids: seats.map((s) => s.uid), abs: seats.map((s) => s.ab),
      seats: seats.map((s) => ({ name: s.name, characterName: s.characterName, title: s.title ?? null, border: s.border ?? null, cheer: s.cheer ?? "", vip: !!s.vip, master: !!s.master, medal: s.medal ?? 0, lv: s.lv ?? null })),
    });
    t.set(`rooms/${code}`, {
      ...room, phase: "playing", game: round, gid, seed, logN: 0, aiDifficulty: difficulty, public: room.public, variant, emote: {},
      players: g.players, floor: g.floor, centerDeck: g.centerDeck, colors: g.colors, prismRanks: g.prismRanks, turnOrder: g.turnOrder,
      currentTurnPos: 0, turnSeq: 0, stagnantTurns: 0, left: g.left, acted: false, again: false, balance: g.balance,
      turnDeadline: now + 3000 + R.turnLimit(first, g), hostIndex: seats.findIndex((s) => s.clientId === room.hostClientId),
      gameOver: false, winnerIndex: null, winnerStraight: null, isDraw: false, fx: [],
      log: [`✨ 이번 게임의 프리즘 숫자: ${g.prismRanks.map((r) => (r === 11 ? "A" : r)).join(", ")}`, `게임을 시작합니다! 선공은 ${first.name}입니다.`],
      updatedAt: now,
    });
  });
  return { gid };
}

/** 2:2: the sides sit alternately, two and two; AI seats go where there is room. */
function teamSeats(seats) {
  const sides = [[], []], rest = [];
  for (const p of seats) {
    const s = sides[p.side === 1 ? 1 : 0];
    if (!p.isAI && s.length < 2) s.push(p); else rest.push(p);
  }
  for (const p of rest) {
    p.side = sides[0].length <= sides[1].length ? 0 : 1;
    sides[p.side].push(p);
  }
  return [sides[0][0], sides[1][0], sides[0][1], sides[1][1]];
}

/* ---------------- finishing ---------------- */
export async function gameFinishCall(deps, call) {
  const uid = needUid(call), kind = isRecord(call.data) ? call.data.kind : null;
  if (kind === "solo" || kind === "daily") return finishAlone(deps, uid, kind, call.data);
  if (kind === "online") return finishOnline(deps, uid, call.data);
  throw fail("input");
}

/** Everything award() needs to know about a player, read before the first write. */
async function player(t, uid, live) {
  const [level, stats, wallet] = await Promise.all([t.get(levelPath(uid)), t.get(statsPath(uid)), live.win || live.stamp ? t.get(walletPath(uid)) : null]);
  return { uid, level, stats, wallet, live, user: null, rank: null };
}
/** The rest, once the gain is known: season LP only past Lv.10 or from before permanent levels, the
 *  name only for a board (named: the caller needs it) or an old record. */
async function playerMore(t, who, season, gain, named = false) {
  const ranked = !who.level || who.level.lp + gain > RANK_MAX_LP;
  [who.user, who.rank] = await Promise.all([
    named || ranked || !who.stats ? t.get(userPath(who.uid)) : null, ranked ? t.get(rankPath(season, who.uid)) : null]);
}
/** r = { outcome: win|draw|loss, left, online, gain, counts } -> what the player's screen shows. */
function award(t, who, now, r) {
  const { uid } = who, season = seasonOf(now), out = { outcome: r.outcome, left: !!r.left, lr: null };
  // From before permanent levels: that season's doc held what is now level LP.
  const lp = who.level?.lp ?? who.rank?.rp ?? 0;
  const srp = who.level ? who.rank?.rp ?? 0 : Math.max(0, lp - RANK_MAX_LP);
  if (r.gain > 0) {
    out.lr = addLp({ lp, srp }, r.gain, !!who.live.level);
    if (!who.level || out.lr.after !== lp) t.set(levelPath(uid), { lp: out.lr.after, at: new Date(now) });
    if (out.lr.seasonGain > 0 || (!who.level && who.rank)) t.set(rankPath(season, uid), { ...shownAs(who.user), rp: out.lr.seasonLp, at: new Date(now) });
  }
  const rec = who.stats?.rec ?? who.user?.record ?? {};   // the record used to live in users/{uid}
  out.miss = addCounts(who.stats?.miss, now, r.counts);
  // 승리 보너스, 도장 모으기: a game that was left counts for neither.
  const e = eventGame(who.stats?.ev, r.left ? {} : who.live, kstDay(now), r.counts.wins > 0);
  if (e.coins) {
    const w = who.wallet ?? emptyWallet();
    t.set(walletPath(uid), { ...w, coins: w.coins + e.coins });
  }
  if (Object.keys(e.told).length) out.ev = { ...e.told, coins: e.coins };
  t.set(statsPath(uid), { rec: r.outcome === null ? rec : addRecord(rec, r, `s${season.replace("-", "")}`), miss: out.miss, ...(Object.keys(e.ev).length ? { ev: e.ev } : {}), at: new Date(now) });
  return out;
}
/** rec = { games, wins, losses, draws, leaves, solo: {same}, online: {same}, ss: { s202612: { games, leaves } } } */
function addRecord(rec, r, ssKey) {
  const field = r.outcome === "win" ? "wins" : r.outcome === "draw" ? "draws" : "losses", mode = r.online ? "online" : "solo";
  const plus = (o, keys) => ({ ...o, ...Object.fromEntries(keys.map((k) => [k, (o?.[k] ?? 0) + 1])) });
  const keys = ["games", field, ...(r.left ? ["leaves"] : [])];
  const next = { ...plus(rec, keys), [mode]: plus(rec[mode], keys) };
  if (r.online) next.ss = { ...rec.ss, [ssKey]: plus(rec.ss?.[ssKey], r.left ? ["games", "leaves"] : ["games"]) };
  return next;
}
function countsOf(R, g, seat, tally) {
  const won = R.outcomeOf(g, seat) === "win";
  const hard = g.aiDifficulty === "hard" && g.players.some((p, i) => !R.sameSide(g, i, seat) && p.isAI && !p.aiTakeover);
  return { games: 1, wins: won ? 1 : 0, hardWins: won && hard ? 1 : 0, ...tally[seat] };
}

async function finishAlone(deps, uid, kind, data) {
  const daily = kind === "daily", now = deps.now();
  const { v, gid, moves, ms: playMs, count, difficulty, variant, ability } = readData(data, ["kind", "v", "gid", "moves", ...(daily ? ["ms"] : ["count", "difficulty", "variant", "ability"])]), R = needRules(deps, v);
  if (typeof gid !== "string" || !Array.isArray(moves) || moves.length > MAX_MOVES || !moves.every((m) => typeof m === "string" && R.ACTION.test(m))) throw fail("input");
  if (daily ? !Number.isSafeInteger(playMs) : ![2, 3, 4].includes(count) || !R.LEVELS.includes(difficulty) || !(ability === null || R.ABILITIES.includes(ability))) throw fail("input");
  const path = gamePath(`${daily ? "d" : "s"}_${uid}`), live = await eventsNow(deps);
  return deps.store.tx(async (t) => {
    const [game, ban, who] = await Promise.all([t.get(path), daily ? null : t.get(banPath(uid)), player(t, uid, live)]);
    const nextOf = (g) => (g.done ? null : { gid: g.gid, seed: g.seed });
    if (game?.last?.gid === gid) return { ...game.last.done, next: nextOf(game) };
    if (!game || game.gid !== gid) throw fail("no_game");
    if (game.done) return daily ? game.done : { ...game.done, next: null };
    if (game.v !== v) throw fail("old_app");
    const banned = isBanned(ban, now);
    if (banned && now - ms(ban.at) > RUNNING_MS) throw fail("banned");
    // An event game: that of the week it was started or finished in.
    if (!daily && variant !== null && variant !== weeklyId(game.at) && variant !== weeklyId(now)) throw fail("input");
    // 능력 대결: the AI seats get theirs from the seed.
    const seats = Array.from({ length: daily ? 1 : count }, (_, i) => ({ isAI: i > 0, ...(!daily && ability ? { ab: i ? R.abilityChoice(`${game.seed}:${i}`)[0] : ability } : {}) }));
    const r = R.replaySolo({ seed: game.seed, seats, daily, variant: daily ? null : variant, difficulty }, moves);
    if (!r || !r.g.gameOver) throw fail("bad_game");
    const { g } = r, turns = g.turnSeq + 1, took = now - game.at;
    if (took < turns * TURN_MS) throw fail("bad_game");
    const outcome = R.outcomeOf(g, 0), won = outcome === "win";
    if (!daily) {
      const gain = won ? winLp(g, 0) : 1;
      await playerMore(t, who, seasonOf(now), gain);
      const done = award(t, who, now, { outcome, gain, counts: countsOf(R, g, 0, r.tally) });
      const next = banned || !rulesOfVersion(v, now, deps.engines) ? { ...game, done } : { ...dealSolo(deps, uid, v), last: { gid, done } };
      t.set(path, next);
      return { ...done, next: nextOf(next) };
    }
    const season = game.day.slice(0, 7), gain = won ? CHALLENGE_LP : 0;
    const [score, best] = await Promise.all(won ? [t.get(scorePath(game.day, uid)), t.get(seasonPath(season, uid)), playerMore(t, who, seasonOf(now), gain, true)]
      : [null, null, playerMore(t, who, seasonOf(now), gain)]);
    // The page's own time, unless it doesn't fit the server's (5 s for the way here and a cold start).
    const time = playMs >= took - 5000 && playMs <= took ? playMs : took;
    const done = { ...award(t, who, now, { outcome: null, gain, counts: { challengeClears: won ? 1 : 0 } }), outcome, turns, ms: time };
    if (won) {
      const me = shownAs(who.user);
      t.set(scorePath(game.day, uid), { ...score, ...me, failed: false, turns, ms: time });
      const better = !best || turns < best.bestTurns || (turns === best.bestTurns && (!best.bestMs || time < best.bestMs));
      t.set(seasonPath(season, uid), {
        ...me, bestTurns: better ? turns : best.bestTurns, bestMs: better ? time : best.bestMs ?? 0,
        days: (best?.days ?? 0) + 1, lastDay: game.day, updatedAt: now,
      });
    }
    t.set(path, { ...game, done });
    return done;
  });
}

/** Whoever asks first settles the game for every seat; the others get their part of the result. */
async function finishOnline(deps, uid, data) {
  const { v, gid } = readData(data, ["kind", "v", "gid"]), R = needRules(deps, v);
  if (typeof gid !== "string" || !/^[0-9a-f-]{36}$/.test(gid)) throw fail("input");
  const now = deps.now(), live = await eventsNow(deps);
  return deps.store.tx(async (t) => {
    const game = await t.get(gamePath(gid));
    const seat = game && game.kind === "online" ? game.uids.indexOf(uid) : -1;
    if (seat < 0) throw fail("no_game");
    if (game.done) return game.done[seat];
    if (game.v !== v) throw fail("old_app");
    const { g, tally } = R.replayOnline({ seed: game.seed, seats: game.uids.map((u, i) => ({ isAI: u === null, ab: game.abs[i] })), difficulty: game.difficulty, variant: game.variant, team: game.team }, game.log);
    const people = game.uids.map((u, i) => ({ uid: u, seat: i })).filter((p) => p.uid !== null);
    // Everybody gave up: nobody is left to play it to the end.
    if (!g.gameOver && !people.every((p) => g.players[p.seat].quit)) throw fail("not_over");
    if (now - game.at < g.turnSeq * TURN_MS) throw fail("bad_game");
    const results = await Promise.all(people.map(async (p) => {
      const left = R.hasLeft(g.players[p.seat]), outcome = left ? "loss" : R.outcomeOf(g, p.seat);
      const gain = left ? 0 : outcome === "win" ? winLp(g, p.seat) : 1, who = await player(t, p.uid, live);
      await playerMore(t, who, seasonOf(now), gain, true);
      return { who, r: { outcome, left, online: true, gain, counts: left ? {} : countsOf(R, g, p.seat, tally) } };
    }));
    const done = {};
    // No users doc: the account was deleted meanwhile.
    people.forEach((p, i) => { done[p.seat] = results[i].who.user ? award(t, results[i].who, now, results[i].r) : null; });
    t.set(gamePath(gid), { ...game, done });
    return done[seat];
  });
}
