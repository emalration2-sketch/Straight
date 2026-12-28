// 친구 대회: up to eight friends, two by two. docs/2026-12-28-plays.md
//
// The room everybody joined keeps the bracket (`cup`); each match is a room of its own for two and is
// played like any online game. The first player of a pair opens the match room, the second comes in,
// the first deals. Whoever sees a result writes it down; the last result of a round makes the next one.
// Nobody is waited for: a player who doesn't come, leaves or lets the AI take the seat loses.
let G, C = null;

const LEAD = 4000;                              // the bracket is looked at before a match opens
const NO_SHOW = 60000;                          // how long a player waits for the other one
const CODE = /^[A-HJ-NP-Z2-9]{5}$/;

export function init(g) { G = g; }
export function open() {}

/* ---------------- the bracket ---------------- */
const match = (a, b, at) => ({ a, b, w: b === null ? a : null, room: null, at, n: 0 });
export function pairUp(seats, at) {
  const m = [];
  for (let i = 0; i + 1 < seats.length; i += 2) m.push(match(seats[i], seats[i + 1], at));
  if (seats.length % 2) m.push(match(seats[seats.length - 1], null, at));   // waits for the next round
  return m;
}
const lastRound = (cup) => cup.rounds[cup.rounds.length - 1].m;
/** Gives matches to those whose opponent has gone, and opens the next round when one is over. */
export function tidy(cup, now) {
  while (!cup.endedAt) {
    const round = lastRound(cup);
    for (const m of round) if (m.w === null) {
      if (cup.out[m.b]) m.w = m.a;              // both gone: the first goes on, and loses next time
      else if (cup.out[m.a]) m.w = m.b;
    }
    if (round.some((m) => m.w === null)) return;
    if (round.length === 1) {
      cup.endedAt = now;
      cup.champion = cup.out[round[0].w] ? null : round[0].w;
      return;
    }
    // Who had no opponent this time gets one first.
    const free = round.filter((m) => m.b === null), rest = round.filter((m) => m.b !== null);
    cup.rounds.push({ m: pairUp(free.concat(rest).map((m) => m.w), now + 6000) });
  }
}
/** The rounds still to come after one with n winners: how many matches each. */
export function roundsAhead(n) {
  const out = [];
  while (n > 1) out.push(n = Math.ceil(n / 2));
  return out;
}
const roundName = (players) => (players <= 2 ? "결승" : players <= 4 ? "준결승" : "1회전");

/* What comes from the room may have been written by anyone in it. */
export function cleanCup(raw, players) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.rounds)) return null;
  const seat = (v) => (Number.isInteger(v) && players[v] ? v : null);
  const rounds = raw.rounds.slice(0, 3).map((r) => ({
    m: (r && Array.isArray(r.m) ? r.m : []).slice(0, 4).map((m) => {
      const a = seat(m && m.a), b = seat(m && m.b), w = seat(m && m.w);
      return a === null ? null : { a, b, w: w === a || (w !== null && w === b) ? w : null, room: CODE.test(m.room) ? m.room : null, at: Number(m.at) || 0, n: Number(m.n) || 0 };
    }).filter(Boolean),
  })).filter((r) => r.m.length);
  if (!rounds.length) return null;
  const out = {};
  for (const k of Object.keys(raw.out || {})) if (players[k]) out[k] = true;
  return { id: Number(raw.id) || 0, rounds, out, champion: seat(raw.champion), endedAt: Number(raw.endedAt) || 0 };
}
/** Changes the bracket as it is on the server. change(cup) returns false when there is nothing to do. */
function act(change) {
  const { F, db } = G.db(), run = C;
  if (!run) return Promise.resolve();
  const ref = F.doc(db, "rooms", run.code);
  return F.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref), d = snap.exists() ? snap.data() : null;
    const cup = d && d.phase === "playing" ? cleanCup(d.cup, d.players || []) : null;
    if (!cup || cup.endedAt || change(cup) === false) return;
    const now = G.serverNow();
    tidy(cup, now);
    tx.update(ref, { cup, updatedAt: now });
  }).catch((e) => console.error("대회 저장 실패", e));
}
/** A match is decided: the seat that won, once. */
const settle = (code, w, gone) => act((cup) => {
  const m = lastRound(cup).find((x) => x.room === code && x.w === null);
  if (!m) return false;
  m.w = w;
  for (const s of gone || []) cup.out[s] = true;
});
const again = (code) => act((cup) => {   // a draw: the same two once more
  const m = lastRound(cup).find((x) => x.room === code && x.w === null);
  if (!m) return false;
  Object.assign(m, { room: null, n: m.n + 1, at: G.serverNow() + 4000 });
});

/* ---------------- start, follow, leave ---------------- */
/** 대회 시작, by the host in the waiting room. */
export function start() {
  const { F, db } = G.db(), code = G.state.mpRoomCode, ref = F.doc(db, "rooms", code), button = G.$("lobby-start-btn");
  button.disabled = true;
  return F.runTransaction(db, async (tx) => {
    const d = (await tx.get(ref)).data(), n = d && d.players ? d.players.length : 0;
    if (!d || d.phase !== "lobby" || d.mode !== "cup" || d.hostClientId !== G.clientId || n < 3) return;
    const now = G.serverNow(), seats = d.players.map((_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    tx.update(ref, { phase: "playing", cup: { id: now, rounds: [{ m: pairUp(seats, now) }], out: {}, champion: null, endedAt: 0 }, updatedAt: now });
  }).catch((e) => { console.error("대회 시작 실패", e); button.disabled = false; G.toast("대회를 시작하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); });
}

/** Every snapshot of the room this device listens to, while a cup is on. true: nothing more to do with it. */
export function room(code, data) {
  if (!C) { begin(code, data); return true; }
  if (code !== C.follow) return true;
  if (data.phase !== "playing") { if (!G.state.watch) waitingRoom(code, data); return true; }
  if (data.gameOver) {
    if (!C.verdict || C.verdict.code !== code) { C.verdict = { code, w: data.isDraw ? null : C.pair[data.winnerIndex], next: 0 }; report(); }
    return false;
  }
  if (G.state.watch) return false;
  const mine = data.players.findIndex((p) => p.clientId === G.clientId);
  if (mine < 0) {   // back on another device, or after a reload
    const uid = G.account() && G.account().uid, seat = data.players.findIndex((p) => p.uid && p.uid === uid);
    if (seat >= 0 && C.reclaimed !== code) { C.reclaimed = code; const { F, db } = G.db(); G.online.reclaim(F.doc(db, "rooms", code), seat).catch((e) => console.error("자리 되찾기 실패", e)); }
    return true;
  }
  C.started = code;
  // The other one is gone and the AI sits there: nobody waits for that.
  const other = data.players[1 - mine];
  if (other && other.aiTakeover && !data.players[mine].aiTakeover && C.gave !== code) {
    C.gave = code;
    G.state.cup.away = true;
    const { F, db } = G.db();
    F.updateDoc(F.doc(db, "rooms", code), { ["quit." + (1 - mine)]: { n: G.serverNow(), g: data.game || 0 }, updatedAt: G.serverNow() }).catch((e) => console.error("기권 처리 실패", e));
  }
  return false;
}
/** The result I saw goes into the bracket; tried again until it is there. */
function report() {
  const v = C.verdict, now = Date.now();
  if (!v || now < v.next || !lastRound(C.cup).some((m) => m.room === v.code && m.w === null)) return;
  v.next = now + 5000;
  if (v.w === null) again(v.code); else settle(v.code, v.w);
}
/** The two of a match meet: once the second is in, the first deals. */
function waitingRoom(code, data) {
  if (data.hostClientId !== G.clientId || C.dealing) return;
  const other = data.players[1], uids = data.uids || [];
  if (!other || !uids.includes(other.uid)) return;
  C.dealing = true;
  G.online.deal().catch((e) => console.error("대회 게임 시작 실패", e)).then(() => { if (C) setTimeout(() => { if (C) C.dealing = false; }, 2000); });
}

function begin(code, data) {
  C = { code, cup: null, players: [], me: -1, follow: null, pair: [], final: false, started: null, busy: "", verdict: null, checked: {}, shown: "" };
  G.state.cup = { kind: "cup", room, result, watched, quit, away: false };
  G.online.unfollow();
  const run = C, { F, db } = G.db();
  take(data);
  if (!C) return;
  C.stop = F.onSnapshot(F.doc(db, "rooms", code), (snap) => { if (C === run && snap.exists()) take(G.online.clean(snap.data())); }, (e) => console.error("대회 구독 실패", e));
  C.timer = setInterval(tick, 1000);
  bracket();
}
function end() {
  if (!C) return;
  if (C.stop) C.stop();
  clearInterval(C.timer);
  C = null;
  G.state.cup = G.state.watch = null;
}
/** The bracket as it is now on the server. */
function take(data) {
  const code = C.code;
  if (data.phase === "lobby") {   // 한 번 더
    const here = data.players.some((p) => p.clientId === G.clientId);
    if (G.state.mpRoomCode) { G.leaveTable(); G.online.unfollow(); }
    end();
    if (here) G.online.lobby(code); else G.go("start");
    return;
  }
  const cup = cleanCup(data.cup, data.players);
  if (!cup) { end(); G.go("start"); G.say("대회를 열지 못했어요", "방을 새로 만들어 주세요."); return; }
  C.cup = cup;
  C.players = data.players;
  C.variant = data.variant;
  C.me = data.players.findIndex((p) => p.clientId === G.clientId);
  if (cup.champion !== null && cup.champion === C.me) crown(cup);
  if (onBracket()) draw();
}
/** Winning wears a crown for a day; counted once. */
function crown(cup) {
  try {
    if (localStorage.getItem("straightCupWon") === String(cup.id)) return;
    localStorage.setItem("straightCupWon", String(cup.id));
  } catch (e) { return; }
  G.change((p) => { p.cup = (p.cup || 0) + 1; p.crown = G.serverNow() + 86400000; });
}

/* ---------------- my match ---------------- */
const onBracket = () => !!C && G.screenOpen("play");
function myMatch() {
  if (!C || !C.cup || C.cup.endedAt || C.me < 0 || C.cup.out[C.me]) return null;
  return lastRound(C.cup).find((m) => m.w === null && (m.a === C.me || m.b === C.me)) || null;
}
function tick() {
  if (!C || !C.cup) return;
  const m = myMatch(), now = G.serverNow();
  if (m && now >= m.at + LEAD) {
    if (G.state.watch) { G.toast("내 차례가 왔습니다"); back(); }
    if (onBracket()) enter(m, now);
  }
  report();
  lookAfter(now);
  if (onBracket()) countdown(now);
}
function enter(m, now) {
  const first = m.a === C.me, key = [C.cup.rounds.length, m.a, m.b, m.n].join(":");
  if (!m.room) {
    if (first) { if (C.busy !== key) { C.busy = key; openMatch(m).catch((e) => { console.error("대회 방 만들기 실패", e); setTimeout(() => { if (C && C.busy === key) C.busy = ""; }, 3000); }); } }
    else if (now > m.at + LEAD + NO_SHOW) act((cup) => win(cup, m, m.b));
    return;
  }
  if (C.follow !== m.room) { C.pair = [m.a, m.b]; C.final = lastRound(C.cup).length === 1; comeIn(m.room); return; }
  if (C.started !== m.room && now > m.at + LEAD + NO_SHOW + (first ? 0 : 15000)) act((cup) => win(cup, m, C.me));
}
/** The other one never came. */
function win(cup, m, w) {
  const x = lastRound(cup).find((y) => y.a === m.a && y.b === m.b && y.n === m.n && y.w === null);
  if (!x) return false;
  x.w = w;
}
async function openMatch(m) {
  const { F, db } = G.db(), code = G.online.newCode(), now = G.serverNow(), run = C;
  const seats = [m.a, m.b].map((i) => Object.assign(G.online.freshSeat(C.players[i]), { ready: true }));
  await F.setDoc(F.doc(db, "rooms", code), {
    code, maxPlayers: 2, hostClientId: G.clientId, phase: "lobby", public: false, colors: [], players: seats, floor: [], centerDeck: [], turnOrder: [], currentTurnPos: 0,
    gameOver: false, log: [], createdAt: now, updatedAt: now, uids: [G.account().uid], v: G.online.V, mode: "solo", variant: C.variant || null, ability: false, cup: C.code,
  });
  if (C !== run) return;
  await act((cup) => {
    const x = lastRound(cup).find((y) => y.a === m.a && y.b === m.b && y.n === m.n && y.w === null);
    if (!x || x.room) return false;
    x.room = code;
  });
}
/** Into a match room: the rules of the database let only those in who are on its list. */
function comeIn(code) {
  const { F, db } = G.db(), ref = F.doc(db, "rooms", code), uid = G.account().uid, run = C;
  C.follow = code;
  G.state.cup.away = false;
  return F.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref), d = snap.exists() ? snap.data() : null;
    if (!d) throw new Error("no room");
    if (!(d.uids || []).includes(uid)) tx.update(ref, { uids: (d.uids || []).concat([uid]), updatedAt: G.serverNow() });
  }).then(() => { if (C === run && C.follow === code) G.online.follow(code); })
    .catch((e) => { console.error("대회 방 들어가기 실패", e); if (C === run && C.follow === code) setTimeout(() => { if (C === run && C.follow === code && !G.state.mpRoomCode) C.follow = null; }, 2000); });
}
/** Matches where nobody is left to write the result: looked at now and then by two of those waiting. */
function lookAfter(now) {
  const alive = C.players.map((_, i) => i).filter((i) => !C.cup.out[i]);
  if (C.cup.endedAt) return;
  for (const m of lastRound(C.cup)) {
    if (m.w !== null || m.a === C.me || m.b === C.me) continue;
    const k = alive.filter((i) => i !== m.a && i !== m.b).indexOf(C.me), key = m.room || m.a + "-" + m.n;
    if (k < 0 || k > 1 || now < m.at + LEAD + NO_SHOW + 30000 + k * 15000 || now < (C.checked[key] || 0) + 60000) continue;
    C.checked[key] = now;
    if (!m.room) { act((cup) => { if (win(cup, m, m.a) === false) return false; cup.out[m.a] = cup.out[m.b] = true; }); continue; }
    const { F, db } = G.db(), code = m.room;
    F.getDoc(F.doc(db, "rooms", code)).then((snap) => {
      if (!C || !snap.exists()) return;
      const d = G.online.clean(snap.data()), pair = [m.a, m.b];
      if (d.gameOver) return d.isDraw ? again(code) : settle(code, pair[d.winnerIndex]);
      if (d.phase !== "playing") return settle(code, m.a, pair);
      if (d.turnDeadline && G.serverNow() > d.turnDeadline + 45000) settle(code, pair[1 - d.turnOrder[d.currentTurnPos]], pair);
    }).catch((e) => console.warn("대회 게임 확인 실패", e));
  }
}

/** The result screen of my match, instead of 한 판 더. */
function result(look) {
  const run = C, code = C && C.follow;
  setTimeout(() => { if (C && C === run && C.follow === code && G.screenOpen("win")) back(); }, 9000);
  return {
    plate: C && C.final && look !== "draw" ? (look === "win" ? "우승" : "준우승") : undefined,
    say: look === "draw" ? "무승부예요. 잠시 뒤 다시 겨룹니다." : undefined,
    acts: [{ label: "대진표로", primary: true, onClick: back }],
  };
}
/** Away from a table, my own or a watched one, to the bracket. */
function back() {
  if (!C) return;
  G.state.watch = null;
  C.follow = null;
  G.leaveTable();
  G.online.unfollow();
  bracket();
}
/** 항복 from the settings: this match is lost, the cup is over for me. */
function quit() {
  G.online.surrender().then(back, back);
}
/** The watched match is over (now: the button). */
function watched(now) {
  const run = C, code = C && C.follow;
  if (now) { back(); return; }
  setTimeout(() => { if (C && C === run && C.follow === code && G.state.watch) back(); }, 1800);
}
function watch(m) {
  const me = C.players[C.me];
  C.pair = [m.a, m.b];
  G.state.watch = { n: C.me, name: me.name, ch: me.characterName, uid: me.uid };
  comeIn(m.room);
}
function leave() {
  const m = myMatch(), over = C.cup.endedAt || C.cup.out[C.me] || (!m && lost(C.me));
  const go = () => {
    const me = C.me;
    if (!C.cup.endedAt && me >= 0) act((cup) => { if (cup.out[me]) return false; cup.out[me] = true; });
    G.state.watch = null;
    end();
    G.go("start");
  };
  if (over) return go();
  G.ask({ title: "대회에서 나갈까요?", body: "남은 게임은 상대가 이긴 것으로 처리돼요.", ok: "나가기", cancel: "계속하기", danger: true }).then((yes) => { if (yes && C) go(); });
}
/** 한 번 더: the room turns back into a waiting room with those still here. */
function oneMore() {
  const { F, db } = G.db(), ref = F.doc(db, "rooms", C.code);
  F.runTransaction(db, async (tx) => {
    const d = (await tx.get(ref)).data(), cup = d && d.phase === "playing" ? cleanCup(d.cup, d.players || []) : null;
    if (!cup || !cup.endedAt) return;
    const mine = (p) => p.clientId === G.clientId;
    const here = d.players.map((p, i) => Object.assign(G.online.freshSeat(p), i === cup.champion ? { crown: cup.endedAt + 86400000 } : {})).filter((_, i) => !cup.out[i]);
    tx.update(ref, { phase: "lobby", hostClientId: G.clientId, players: here.filter(mine).concat(here.filter((p) => !mine(p))), game: (Number(d.game) || 0) + 1, cup: F.deleteField(), updatedAt: G.serverNow() });
  }).catch((e) => { console.error("대회 다시 열기 실패", e); G.toast("인터넷 연결을 확인하고 다시 눌러 주세요."); });
}

/* ---------------- the bracket on the screen ---------------- */
const lost = (i) => C.cup.rounds.some((r) => r.m.some((m) => m.w !== null && m.w !== i && (m.a === i || m.b === i)));
function bracket() {
  C.host = G.screen({ title: "친구 대회", cls: "cup", back: leave });
  draw();
}
function draw() {
  const { cup, players } = C, el = G.el, host = C.host, top = host.scrollTop;
  host.innerHTML = "";
  const news = el("div", "cup-news");
  host.appendChild(news);
  C.news = news;
  if (cup.endedAt) finale(news); else countdown(G.serverNow());
  const list = el("div", "cup-rounds");
  let n = players.length;
  cup.rounds.forEach((r) => { list.appendChild(roundBox(roundName(n), r.m.map(matchCard))); n = r.m.length; });
  let left = lastRound(cup).length;
  for (const k of roundsAhead(left)) {
    list.appendChild(roundBox(roundName(left), Array.from({ length: k }, () => el("div", "cup-match empty", "<span></span><span></span>"))));
    left = k;
  }
  host.appendChild(list);
  const acts = el("div", "cup-acts");
  if (cup.endedAt && C.me >= 0) button(acts, "한 번 더", oneMore, true);
  button(acts, "나가기", leave);
  host.appendChild(acts);
  host.scrollTop = top;
}
function button(host, label, run, primary) {
  const b = G.el("button", "btn" + (primary ? " primary" : ""), label);
  b.addEventListener("click", () => { G.sounds.select(); run(); });
  host.appendChild(b);
}
function roundBox(name, cards) {
  const box = G.el("section", "cup-round", "<h3>" + name + "</h3>");
  for (const c of cards) box.appendChild(c);
  return box;
}
function matchCard(m) {
  const on = m.w === null, playing = on && !!m.room, mine = m.a === C.me || m.b === C.me;
  const row = (i) => {
    if (i === null) return "";
    const p = C.players[i];
    return `<div class="cup-seat${on ? "" : m.w === i ? " won" : " lost"}${i === C.me ? " me" : ""}"><span class="cup-face">${p.avatar || ""}</span><b translate="no">${p.name}</b>${!on && m.w === i && m.b !== null ? G.Art.icon("check") : ""}</div>`;
  };
  const card = G.el("div", "cup-match" + (mine ? " mine" : "") + (playing ? " live" : "") + (m.b === null ? " free" : ""), row(m.a) + row(m.b));
  if (m.b === null) card.appendChild(G.el("span", "cup-state", "부전승"));
  else if (playing && !mine && C.me >= 0) button(card, "관전", () => watch(m));
  else if (on) card.appendChild(G.el("span", "cup-state", playing ? "진행 중" : "준비 중"));
  return card;
}
/** The line at the top: what comes next for me. */
function countdown(now) {
  if (!C.news || C.cup.endedAt) return;
  const m = myMatch(), left = m ? Math.ceil((m.at + LEAD - now) / 1000) : 0;
  let text;
  if (m) {
    const foe = C.players[m.a === C.me ? m.b : m.a].name;
    text = "<b>" + G.josa(foe, "과", "와") + " 겨룹니다</b><span>" + (left > 0 ? left + "초 뒤 시작합니다" : "상대를 기다리는 중입니다") + "</span>";
  } else if (C.me < 0 || C.cup.out[C.me] || lost(C.me)) text = "<b>탈락했습니다</b><span>진행 중인 게임을 관전할 수 있습니다</span>";
  else text = "<b>다음 라운드 진출</b><span>다른 게임이 끝나면 시작합니다</span>";
  if (C.shown === text && C.news.firstChild) return;
  C.shown = text;
  C.news.innerHTML = text;
}
function finale(news) {
  const p = C.players[C.cup.champion];
  C.shown = "";
  news.classList.add("final");
  news.innerHTML = p ? `<span class="cup-hero">${G.Art.icon("cupcrown")}${G.avatarLive(p.avatar)}</span><b translate="no">${p.name}</b><span>우승</span>` : "<b>대회가 끝났습니다</b>";
}
