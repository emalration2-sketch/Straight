// Run by all.mjs inside the emulators: judged games, over REST like the page.
import { currentSeat, ENGINE_V as v, newGame, play } from "../../functions/src/engine.js";
import { challengeSeed } from "../../functions/src/deals.js";
import { kstDay } from "../../functions/src/progress.js";
import { goodMove, playThrough } from "../../functions/tests/helpers.js";
import { call, del, is, move, owner, read, set, signIn, write } from "./client.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const season = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 7), day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);

export async function main() {
  const [cat, dan, eve] = await Promise.all(["cat", "dan", "eve"].map(signIn));
  for (const u of [cat, dan]) await write(owner, set(`users/${u.uid}`, { progress: { straightNickname: "이름", straightDefaultAvatar: "캥" } }));

  // ---- nobody writes results themselves ----
  const mine = { [`levels/${cat.uid}`]: { lp: 5 }, [`ranks/${season}/players/${cat.uid}`]: { rp: 5, name: "a", avatar: "b" }, [`stats/${cat.uid}`]: { rec: {} },
    [`daily/${day}/scores/${cat.uid}`]: { name: "a", avatar: "b", failed: true }, [`games/s_${cat.uid}`]: { kind: "solo" },
    [`seasons/${season}/players/${cat.uid}`]: { name: "a", avatar: "b", bestTurns: 5, bestMs: 1500, days: 1, lastDay: day } };
  for (const [path, data] of Object.entries(mine)) is(await write(cat, set(path, data)), false, `${path.split("/")[0]}: server only`);

  // ---- solo ----
  const s = await call(cat, "gameStart", { kind: "solo", v }), { g, moves } = playThrough({ seed: s.seed, seats: [{}, { isAI: true }], difficulty: "easy" });
  is(await read(cat, `games/s_${cat.uid}`), 403, "a solo game can't be read");
  const solo = { kind: "solo", v, gid: s.gid, moves, count: 2, difficulty: "easy", variant: null, ability: null };
  is(await call(cat, "gameFinish", solo), { error: "bad_game" }, "too fast");
  await write(owner, set(`games/s_${cat.uid}`, { ...(await read(owner, `games/s_${cat.uid}`)), at: Date.now() - 600000 }));
  const out = await call(cat, "gameFinish", solo);
  is([out.outcome, out.lr?.after], [g.isDraw ? "draw" : g.winnerIndex === 0 ? "win" : "loss", g.winnerIndex === 0 ? 7 : 1], "solo result");
  is([(await read(cat, `levels/${cat.uid}`)).lp, (await read(cat, `stats/${cat.uid}`)).rec.games], [out.lr.after, 1], "written by the server");
  is(await read(dan, `stats/${cat.uid}`), 403, "somebody else's record");
  // the next game came along; asking again gives the same answer
  const twice = await call(cat, "gameFinish", solo);
  is([twice.outcome, twice.lr.after, twice.next.gid], [out.outcome, out.lr.after, out.next.gid], "asked twice");
  const more = playThrough({ seed: out.next.seed, seats: [{}, { isAI: true }], difficulty: "easy" }), again = { ...solo, gid: out.next.gid, moves: more.moves };
  const age = async (ban) => {
    await write(owner, set(`games/s_${cat.uid}`, { ...(await read(owner, `games/s_${cat.uid}`)), at: Date.now() - 600000 }));
    await write(owner, set(`bans/${cat.uid}`, { at: new Date(Date.now() - ban), until: new Date(Date.now() + 3600000) }));
  };
  await age(3600000);
  is(await call(cat, "gameFinish", again), { error: "banned" }, "a game kept from before a ban");
  await age(60000);
  is([(await call(cat, "gameFinish", again)).next, (await read(cat, `stats/${cat.uid}`)).rec.games], [null, 2], "the game that was on counts, and is the last");
  is(await call(cat, "gameStart", { kind: "solo", v }), { error: "banned" }, "no more games");
  await write(owner, del(`bans/${cat.uid}`));

  // ---- challenge ----
  const d = await call(cat, "gameStart", { kind: "daily", v });
  is([d.day, d.seed, (await read(dan, `daily/${day}/scores/${cat.uid}`)).failed], [day, challengeSeed(kstDay(Date.now())), true], "challenge");
  is(await call(cat, "gameStart", { kind: "daily", v }), { error: "played" }, "one try a day");
  is(await write(cat, del(`daily/${day}/scores/${cat.uid}`)), false, "no second try");

  // ---- online ----
  const seat = (u, name, ready) => ({ clientId: `c-${name}`, uid: u.uid, v, name, characterName: "캥", avatarPicked: true, ready, title: null, border: null, vip: false });
  const room = { code: "HJKLM", maxPlayers: 2, hostClientId: "c-cat", phase: "lobby", public: false, players: [seat(cat, "cat", true)], uids: [cat.uid] };
  is(await write(cat, set("rooms/HJKLM", { ...room, gid: "x" })), false, "a room can't name a game itself");
  is(await write(cat, set("rooms/HJKLM", room)), true, "room");
  is(await write(dan, set("rooms/HJKLM", { ...room, players: [...room.players, seat(dan, "dan", true)], uids: [cat.uid, dan.uid] })), true, "dan joins");
  is(await call(dan, "gameStart", { kind: "online", v, room: "HJKLM", difficulty: "easy", ai: [] }), { error: "not_ready" }, "host only");
  const { gid } = await call(cat, "gameStart", { kind: "online", v, room: "HJKLM", difficulty: "easy", ai: [] });
  const path = `games/${gid}`, live = await read(dan, "rooms/HJKLM"), game = await read(dan, path);
  is([live.phase, live.gid, game.uids, game.log], ["playing", gid, [cat.uid, dan.uid], []], "the game is on");
  is(await read(eve, path), 403, "strangers can't look at the deal");
  is(await write(cat, set("rooms/HJKLM", { ...live, gid: "other" })), false, "the game can't be swapped");
  is(await write(cat, set("rooms/HJKLM", { ...live, turnSeq: 1 })), true, "playing on");
  is(await write(cat, set("rooms/HJKLM", live)), true, "and back");

  const o = newGame({ seed: game.seed, seats: [{}, {}], difficulty: "easy" }), users = [cat, dan];
  const [a, b] = [currentSeat(o), 1 - currentSeat(o)];
  let n = 0;
  const say = (u, e, over) => write(u, move(path, { n, ...e }, over));
  is(await say(users[a], { s: b, a: "d" }), false, "somebody else's seat");
  is(await say(eve, { s: a, a: "d" }), false, "a stranger");
  is(await say(users[a], { s: a, a: "win" }), false, "not an action");
  is(await say(users[a], { s: a, a: "f" }, { turnAt: true }), false, "giving up doesn't start the turn's clock again");
  is(await say(users[a], { s: a, a: "d", w: 1 }), false, "no w on one's own move");
  is(await write(users[a], move(path, { n: 1, s: a, a: "d" })), false, "a gap");
  is(await write(users[a], move(path, { n: 0, s: a, a: "d" }, { turnAt: false })), false, "the turn's clock must start again");
  is(await write(users[a], set(path, { ...game, log: [{ n: 0, s: a, a: "d" }] })), false, "turnAt by the server's clock only");
  is(await say(users[b], { s: a, a: "t", w: 60000 }), false, "calling the time too early");
  const act = async (s, text) => {
    if (!play(o, s, text, { online: true })) throw new Error(`illegal ${text}`);
    is(await say(users[s], { s, a: text }), true, `move ${n} ${text}`);
    n++;
  };
  await act(a, goodMove(o));
  is(await write(users[a], set(path, { ...(await read(owner, path)), log: [] })), false, "moves can't be taken back");
  is(await write(users[a], set(path, { ...(await read(owner, path)), done: {} })), false, "nor the result written");
  is(await say(users[b], { s: b, a: "d" }) && (n++, play(o, b, "d", { online: true })), true, "drawing");
  await wait(1100);
  is(await say(users[b], { s: a, a: "t", w: 1000 }), true, "calling the time: the waiting time is the server's");
  n++;   // the judge ignores it: a turn is 60 s
  is(await call(cat, "gameFinish", { kind: "online", v, gid }), { error: "not_over" }, "still going");
  while (!o.gameOver) await act(currentSeat(o), goodMove(o));
  is(await call(cat, "gameFinish", { kind: "online", v, gid }), { error: "bad_game" }, "too fast to be real");
  const long = await read(owner, path);
  await write(owner, set(path, { ...long, at: Date.now() - 600000 }));
  const [r1, r2] = [await call(cat, "gameFinish", { kind: "online", v, gid }), await call(dan, "gameFinish", { kind: "online", v, gid })];
  const want = (i) => (o.isDraw ? "draw" : o.winnerIndex === i ? "win" : "loss");
  is([r1.outcome, r2.outcome, r2.lr.delta], [want(0), want(1), want(1) === "win" ? 15 : 1], "both results");
  is([(await read(cat, `stats/${cat.uid}`)).rec.online.games, (await read(dan, `stats/${dan.uid}`)).rec.games], [1, 1], "both records");
  is(await say(cat, { s: 0, a: "r" }), false, "closed");
  is(await write(cat, set("rooms/HJKLM", { ...live, phase: "lobby", gid: null })), true, "back to the lobby");

  // ---- account deletion ----
  await write(owner, set(`wallets/${cat.uid}`, { coins: 3, items: [], membershipUntil: 0 }));
  is([await write(cat, del(`stats/${cat.uid}`)), await write(cat, del(`games/s_${cat.uid}`), del(`games/d_${cat.uid}`), del(`levels/${cat.uid}`)), await write(cat, del(`stats/${cat.uid}`), del(`wallets/${cat.uid}`))], [false, true, true], "one's own records, the counted wins only with the wallet");
  is(await write(cat, del(`stats/${dan.uid}`)), false, "not somebody else's");
}
