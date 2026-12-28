// 오늘의 퍼즐: the list of the day with the month's stamps, and the table where a puzzle is played.
// The puzzles come from puzzle-maker.js; what was solved is kept in straightPlays.puz (G.change).
let G, Maker, now = null;   // now: the puzzle on the table { day, level, p, order, spent, usedAt }

export function init(g) {
  G = g;
  // The page writes its usual rules at every press of 규칙; on a puzzle's table mine take their place right after.
  G.$("rulebook-btn").addEventListener("click", () => {
    if (now && G.state.play && G.state.play.kind === "puzzle") G.$("rulebook-panel").innerHTML = rules();
  });
}
/** Fetched with the version this file was asked for, when a puzzle is first needed. */
const maker = () => Maker ? Promise.resolve(Maker) : import("./puzzle-maker.js" + new URL(import.meta.url).search).then((m) => (Maker = m));

const LEVELS = [
  { name: "쉬움", turns: "2턴", task: "두 턴 안에 완성하세요", done: "쉬운 퍼즐을 풀었어요", color: "m-green" },
  { name: "보통", turns: "3턴", task: "세 턴 안에 완성하세요", done: "보통 퍼즐을 풀었어요", color: "m-blue" },
  { name: "어려움", turns: "4턴", task: "네 턴 안에 완성하세요", done: "어려운 퍼즐을 풀었어요", color: "m-pink" },
];
const DAYS_FOR_REWARD = 20;

/* ---------------- what was solved ---------------- */
// puz["202612"]["28"]: a bit for each solved puzzle of that day. A day is its KST day number.
const plain = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
function dateOf(day) {
  const d = new Date(day * 86400000), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
  return { y, m, d: d.getUTCDate(), key: String(y * 100 + m) };
}
const monthOf = (key) => plain(plain(G.plays().puz)[key]);
const solvedOn = (day) => { const t = dateOf(day); return monthOf(t.key)[t.d] & 7; };
const stamped = (key) => { const m = monthOf(key); return Object.keys(m).filter((d) => /^([1-9]|[12]\d|3[01])$/.test(d) && m[d] & 7).map(Number); };
function keep(day, level) {
  const t = dateOf(day);
  if (solvedOn(day) & 1 << level) return;
  G.change((all) => {
    const puz = all.puz = plain(all.puz), month = puz[t.key] = plain(puz[t.key]);
    month[t.d] = month[t.d] & 7 | 1 << level;
  });
}
const rewardKey = () => "puzzle:" + G.kstMonth();
const rewardReady = () => stamped(dateOf(G.kstDay()).key).length >= DAYS_FOR_REWARD && !G.claimed(rewardKey());

/* ---------------- drawings ---------------- */
const INK = 'stroke="#1A1423" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
// A piece of 20 with a knob on some of its sides (0 right, 1 down, 2 left, 3 up).
const square = (c) => `<path d="M0 0H20V20H0Z" fill="${c}" ${INK}/><path d="M3.4 7V3.4H7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
const knob = (c, side) => `<g transform="rotate(${side * 90} 10 10) translate(20 10)"><path d="M0 -2.8C2 -1.6 1.6 -4.6 4.6 -4.6A4.6 4.6 0 0 1 4.6 4.6C1.6 4.6 2 1.6 0 2.8" fill="${c}" ${INK}/><path d="M-1.4 -1.9H1.4V1.9H-1.4Z" fill="${c}"/></g>`;
// [color, x, y, side of the knob or -1, how it lies while the puzzle isn't solved: dx, dy, turn]
const PIECES = [
  [["#17B26A", 0, 0, 0, -3, 2, -9], ["#FFD400", 20, 0, -1, 5, -2, 8]],
  [["#2D7BFF", 0, 0, 0, -5, 0, -9], ["#FFD400", 20, 0, 1, 4, -3, 7], ["#FF4F93", 20, 20, -1, 6, 4, -8]],
  [["#FF4F93", 0, 0, 0, -5, -2, -9], ["#FFD400", 20, 0, 1, 5, -3, 8], ["#17B26A", 20, 20, 2, 5, 3, -7], ["#2D7BFF", 0, 20, 3, -5, 3, 9]],
];
function piecesSVG(level, solved) {
  const list = PIECES[level], w = Math.max(...list.map((x) => x[1])) + 20, h = Math.max(...list.map((x) => x[2])) + 20;
  const lay = ([, x, y, , dx, dy, turn], inner) => `<g transform="translate(${solved ? x : x + dx} ${solved ? y : y + dy})${solved ? "" : ` rotate(${turn} 10 10)`}">${inner}</g>`;
  // Joined: all squares first, the knobs over their neighbours. Apart: each piece whole.
  const art = solved ? list.map((q) => lay(q, square(q[0]))).join("") + list.map((q) => (q[3] < 0 ? "" : lay(q, knob(q[0], q[3])))).join("")
    : list.map((q) => lay(q, square(q[0]) + (q[3] < 0 ? "" : knob(q[0], q[3])))).join("");
  return `<svg viewBox="-9 -8 ${w + 18} ${h + 16}" aria-hidden="true">${art}</svg>`;
}
// The stamp of a day is a piece too; the number is written over it.
const STAMP = ["#FF4F93", "#5B9BFF", "#FFD400", "#2CCB82"];
const stampSVG = (d) => `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(${[-8, 5, -3, 9, -6][d % 5]} 20 20)"><path d="M6 12H13.4C15 12 14 10.4 13.2 9.2A5 5 0 1 1 21.8 9.2C21 10.4 20 12 21.6 12H29V19.4C29 21 30.6 20 31.8 19.2A5 5 0 1 1 31.8 27.8C30.6 27 29 26 29 27.6V35H6Z" fill="${STAMP[d % 4]}" ${INK}/></g></svg>`;
const AGAIN = `<svg class="ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M31.6 14.2A13.2 13.2 0 1 0 33.2 22" fill="none" stroke="#1A1423" stroke-width="8.4" stroke-linecap="round"/><path d="M35.6 5V18H22.6Z" fill="#17B26A" stroke="#1A1423" stroke-width="2.6" stroke-linejoin="round"/><path d="M31.6 14.2A13.2 13.2 0 1 0 33.2 22" fill="none" stroke="#17B26A" stroke-width="3.6" stroke-linecap="round"/></svg>`;

/* ---------------- the list of the day ---------------- */
let clock = 0;
export function open() {
  now = null;
  clearInterval(clock);
  const day = G.kstDay(), today = dateOf(day), bits = solvedOn(day), days = stamped(today.key);
  const body = G.screen({ title: "오늘의 퍼즐", cls: "pz-list", bgm: "puzzle", back() { asked++; clearInterval(clock); G.go("mode"); } });

  body.appendChild(G.el("p", "pz-lead", "정해진 턴 안에 스트레이트를 완성하세요"));
  const tiles = G.el("div", "pz-tiles");
  LEVELS.forEach((L, level) => {
    const solved = !!(bits & 1 << level);
    const b = G.el("button", `pz-tile ${L.color}${solved ? " done" : ""}`,
      `<span class="pz-art">${piecesSVG(level, solved)}</span><b>${L.name}</b><small>${L.turns}</small><em>${solved ? "완료" : "풀지 않음"}</em>`);
    b.addEventListener("click", () => { G.sounds.select(); play(day, level); });
    tiles.appendChild(b);
  });
  body.appendChild(tiles);
  const wait = G.el("p", "pz-wait", `새 문제까지 <b>${untilMidnight()}</b>`);
  body.appendChild(wait);
  body.appendChild(monthCard(today, days));

  clock = setInterval(() => {
    if (!wait.isConnected || !G.screenOpen("play")) { clearInterval(clock); return; }
    if (G.kstDay() !== day) { open(); return; }
    const b = wait.querySelector("b");
    if (b) b.textContent = untilMidnight();
  }, 1000);
}
function untilMidnight() {
  const s = Math.ceil((86400000 - (G.serverNow() + 9 * 3600000) % 86400000) / 1000), two = (n) => String(n).padStart(2, "0");
  return two(Math.floor(s / 3600)) + ":" + two(Math.floor(s % 3600 / 60)) + ":" + two(s % 60);
}
// This month: how many days have a stamp, the reward for twenty of them, and the calendar.
function monthCard(today, days) {
  const n = Math.min(days.length, DAYS_FOR_REWARD), key = rewardKey(), card = G.el("section", "pz-month");
  const head = G.el("div", "pz-head", `<b>이번 달 ${n}/${DAYS_FOR_REWARD}일</b>`);
  if (G.claimed(key)) head.appendChild(G.el("span", "ms-ok", "받음 ✓"));
  else {
    const b = G.el("button", "btn ms-claim" + (n >= DAYS_FOR_REWARD ? " primary" : ""), G.COIN_SVG + G.coins(key));
    b.disabled = n < DAYS_FOR_REWARD;
    b.setAttribute("aria-label", "코인 " + G.coins(key) + "개 받기");
    b.addEventListener("click", () => { G.sounds.select(); G.claim(key, b, open); });
    head.appendChild(b);
  }
  card.appendChild(head);
  card.appendChild(G.el("div", "ms-bar", `<i style="transform:scaleX(${n / DAYS_FOR_REWARD})"></i>`));

  const grid = G.el("div", "pz-days"), first = new Date(Date.UTC(today.y, today.m - 1, 1)).getUTCDay(), last = new Date(Date.UTC(today.y, today.m, 0)).getUTCDate();
  const names = new Intl.DateTimeFormat(document.documentElement.lang || "ko", { weekday: "narrow", timeZone: "UTC" });
  for (let k = 0; k < 7; k++) grid.appendChild(G.el("i", k ? "" : "sun", names.format(new Date(Date.UTC(2023, 0, 1 + k)))));   // a Sunday
  for (let d = 1; d <= last; d++) {
    const has = days.includes(d), cell = G.el("span", (has ? "has" : d > today.d ? "later" : "") + (d === today.d ? " today" : ""), (has ? stampSVG(d) : "") + `<b>${d}</b>`);
    if (d === 1) cell.style.gridColumnStart = first + 1;
    grid.appendChild(cell);
  }
  card.appendChild(grid);
  return card;
}

/* ---------------- the table ---------------- */
let asked = 0;
function play(day, level) {
  const mine = ++asked;
  maker().then((m) => {
    if (mine !== asked || !(G.screenOpen("play") || G.screenOpen("win"))) return;   // gone elsewhere meanwhile
    clearInterval(clock);
    now = { day, level, p: m.makePuzzle(day, level), order: null, spent: 0, usedAt: 0 };
    deal();
  }, (e) => {
    console.error("퍼즐을 불러오지 못했습니다", e);
    G.toast("불러오지 못했어요. 인터넷 연결을 확인해 주세요.");
  });
}
/** Puts the puzzle on the table from the beginning. */
function deal() {
  const g = Maker.puzzleGame(now.p, G.mySeat()), order = now.order, over = document.querySelector(".pz-over");
  if (over) over.remove();
  // The hand stays the way it was sorted.
  if (order) g.players[0].hand.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  now.spent = now.usedAt = 0;
  G.startTable(g, {
    kind: "puzzle", noClock: true, noPass: true, alone: true, noIntro: true,
    panel, after, onEnd, result, onQuit: open,
    quitNote: "나중에 처음부터 다시 풀 수 있어요.",
  });
}
/** Turns used up: the one being played counts as soon as its card has moved. */
const spentOf = (g) => g.turnSeq + (g.left < 1 ? 1 : 0);

// Where the opponents sit in a game: what to do, the turns left and 처음부터.
function panel(row) {
  const g = G.state, L = LEVELS[now.level], n = now.p.n, spent = spentOf(g);
  if (!spent && !g.animating) now.order = g.players[0].hand.map((c) => c.id);
  if (spent > now.spent) now.usedAt = Date.now();
  now.spent = spent;
  const fresh = Date.now() - now.usedAt < 300;   // the table is drawn more than once after a move
  const box = G.el("div", "pz-task"), left = n - spent;
  box.appendChild(G.el("p", "pz-level", `<span class="${L.color}">${L.name}</span>`));
  box.appendChild(G.el("h2", "", L.task));
  const turns = G.el("div", "pz-turns");
  for (let k = 0; k < n; k++) turns.appendChild(G.el("i", k < spent ? "used" + (fresh && k === spent - 1 ? " now" : "") : k === spent ? "next" : "", k < spent ? "" : G.Art.sticker("s-star")));
  turns.appendChild(G.el("span", "", left + "턴 남음"));
  box.appendChild(turns);
  const again = G.el("button", "rd s pz-again", `<b>${AGAIN}</b><span>처음부터</span>`);
  again.addEventListener("click", restart);
  box.appendChild(again);
  row.appendChild(box);
}
function restart() {
  if (!now || G.state.ceremonyPlaying || G.state.winnerStraight) return;
  G.sounds.select();
  deal();
}
/** After a move that didn't win: the next turn, or the end of this try. */
function after() {
  const g = G.state;
  if (spentOf(g) < now.p.n && Maker.canMove(g)) { Maker.nextTurn(g); G.render(); return true; }
  const out = spentOf(g) >= now.p.n, prog = G.Rules.progressOf(g, 0);
  g.gameOver = true;   // the cards rest; nothing is recorded
  G.render();
  G.$("instruction-bar").textContent = out ? "턴을 모두 사용했습니다" : "가져올 수 있는 카드가 없습니다";
  G.sounds.invalid();
  const over = G.el("div", "pz-over", `<span class="pz-apart">${piecesSVG(now.level, false)}</span><h2>다시 도전하세요</h2><p>카드 ${prog.len - prog.count}장이 부족했습니다</p>`), acts = G.el("div", "pz-acts");
  [["목록으로", "btn", () => { G.sounds.select(); G.leaveTable(); over.remove(); open(); }], ["처음부터", "btn primary", restart]].forEach(([label, cls, run]) => {
    const b = G.el("button", cls, label);
    b.addEventListener("click", run);
    acts.appendChild(b);
  });
  over.appendChild(acts);
  document.querySelector("#screen-game .bottom-area").appendChild(over);
  return true;
}
// The rules window: a puzzle has no drawing, bombs or other players, so it says less than usual.
function rules() {
  const all = [...now.p.floor, ...now.p.hand, ...now.p.score];
  return "<h2>📖 게임 규칙 요약</h2>" +
    "<ul class=\"rule-own\">" +
    "<li><b>오늘의 퍼즐</b>: 정해진 턴 안에 스트레이트를 완성하세요. 상대와 시간 제한이 없고, 카드를 뽑을 수 없습니다.</li>" +
    "<li><b>턴</b>: 카드를 한 장 가져오면 한 턴이 지나갑니다. 조커를 모은 카드에 내려놓아도 한 턴이 지나갑니다.</li>" +
    "</ul><ul>" +
    "<li><b>숫자</b>: A, 2~10. A는 스트레이트에서 1과 11로 판정됩니다. 예) 7-8-9-10-A</li>" +
    "<li><b>가져오기</b>: 손패 카드가 바닥 카드와 같은 색상이면서 숫자가 같거나 높으면 획득할 수 있습니다. 이때 A는 1로 계산합니다.</li>" +
    "<li><b>숫자 일치 예외</b>: 숫자가 정확히 같으면 색상이 달라도 가져올 수 있습니다.</li>" +
    "<li><b>놓인 카드</b>: 사용한 손패 카드는 가져온 카드의 자리에 놓이며, 다음 턴에 다시 가져올 수 있습니다.</li>" +
    (all.some((c) => c.isPrism) ? "<li><b>프리즘 카드</b>: 색 상관없이 가져오거나 다른 카드를 가져올 수 있고, 모은 카드에서는 어느 색으로든 인정됩니다.</li>" : "") +
    (all.some((c) => c.isJoker) ? "<li><b>바닥 조커</b>: 바닥에 놓인 조커는 손패의 A 또는 조커로만 가져올 수 있습니다.</li>" +
      "<li><b>조커</b>: 손패의 조커를 누르면 둘 중 하나의 행동을 할 수 있습니다. ① 바닥 카드 아무거나 하나 가져오기 ② 모은 카드에 내려놓기(턴 사용) — 스트레이트의 빈 자리를 색·숫자 상관없이 채워줍니다.</li>" : "") +
    "<li><b>스트레이트</b>: 모은 카드에서 같은 색 숫자 5개가 이어지면 완성입니다.</li></ul>";
}

/* ---------------- solved ---------------- */
let said = "";
function onEnd(outcome) {
  if (outcome !== "win") return;
  const before = solvedOn(now.day);
  keep(now.day, now.level);
  const bits = solvedOn(now.day);
  said = G.account() && rewardReady() ? "이번 달 보상을 받을 수 있어요"
    : bits === 7 && before !== 7 ? "오늘의 퍼즐을 모두 풀었어요"
    : !before ? "오늘 날짜에 도장을 찍었어요" : LEVELS[now.level].done;
}
function result() {
  const { day, level } = now, bits = solvedOn(day);
  // The next one of the same day, the harder ones first; past midnight the list has new ones.
  const next = day === G.kstDay() ? [1, 2].map((k) => (level + k) % 3).find((k) => !(bits & 1 << k)) : undefined;
  const list = { label: "목록으로", primary: next === undefined, onClick() { G.leaveTable(); open(); } };
  return { say: said, acts: next === undefined ? [list] : [list, { label: "다음 문제", primary: true, onClick() { play(day, next); } }] };
}
