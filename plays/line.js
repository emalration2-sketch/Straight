// 한 줄 승부: two cards each, five shared ones, and the longest run takes the hand. First to twenty
// points. Against the computer only. The rules and the computer players are in line-rules.js.
const L = await import("./line-rules.js" + new URL(import.meta.url).search);

let G, run = 0, T = null;   // T: the game on the table { g, seats, box, first, fast }; run: which one, so that nothing of an old one still moves
export function init(g) { G = g; }

const KEY = "straightLine";   // what was chosen last, and whether the rules have been shown: { level, n, seen }
function kept() {
  let k = null;
  try { k = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  k = k && typeof k === "object" ? k : {};
  return { level: L.LEVELS.includes(k.level) ? k.level : "normal", n: [2, 3, 4].includes(k.n) ? k.n : 3, seen: !!k.seen, played: !!k.played };
}
const keep = (change) => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...change })); } catch (e) {} };
const LEVEL_NAME = { easy: "쉬움", normal: "보통", hard: "어려움" };
const wins = (level) => { const w = G.plays().line; return Math.max(0, Math.floor(Number(w && w[level]) || 0)); };
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("low-power");

/* ---------------- pictures of cards ---------------- */
const as = (text) => (text === "J" ? { isJoker: true, color: null, value: null } : { color: { p: "PINK", b: "BLUE", y: "YELLOW", g: "GREEN" }[text[0]], value: text[1] === "A" ? 11 : Number(text.slice(1)) });
const small = (card, cls) => G.card(card, { cls: "tiny" + (cls ? " " + cls : "") }).outerHTML;
const strip = (texts, lit = "") => `<span class="ln-strip">${texts.split(" ").map((t) => small(as(t), lit.split(" ").includes(t) ? "ln-lit" : "")).join("")}</span>`;

/* ---------------- how it is played ---------------- */
function rules(done) {
  const row = (cards, text, pts) => `<li><span>${strip(cards)}<small>${text}</small></span><b>${pts}</b></li>`;
  G.modal("한 줄 승부 규칙", `<div class="ln-rules">
<p>내 카드 2장과 함께 쓰는 카드 5장으로 가장 긴 줄을 만드세요.</p>
<div class="ln-how"><span><small>내 카드</small>${strip("p5 g8", "p5 g8")}</span><span><small>함께 쓰는 카드</small>${strip("b6 y7 p2 b9 gA", "b6 y7 b9")}</span></div>
<h3>점수</h3>
<ul class="ln-pts">${row("b3 y4 g5 p6", "세 장부터 한 장에 1점", "4점")}${row("g7 g8 g9", "모두 같은 색이면 두 배", "6점")}${row("p6 p7 p8 p9 p10", "같은 색 다섯 장", "바로 승리")}</ul>
<h3>선택</h3>
<ul class="ln-txt"><li><b>간다</b>: 그대로 계속합니다.</li><li><b>자신 있어!</b>: 이기면 점수를 더 받습니다. 첫 번째 선택은 3점, 두 번째는 2점, 세 번째는 1점. 이번 판은 쉴 수 없고, 한 게임에 3번 쓸 수 있습니다.</li><li><b>쉰다</b>: 첫 번째 선택은 2점, 두 번째는 1점을 받고 이번 판을 마칩니다. 마지막 선택에서는 쉴 수 없습니다.</li><li>모두 쉬고 혼자 남으면 3점을 받습니다.</li></ul>
<h3>승리</h3>
<ul class="ln-txt"><li>가장 긴 줄을 만든 사람만 점수를 받습니다. 점수가 같으면 끝 숫자가 큰 줄이 이깁니다.</li><li>A는 2 앞이나 10 뒤에 놓입니다. 조커는 어떤 카드로든 쓸 수 있습니다.</li><li>먼저 20점을 모으면 승리합니다.</li></ul></div>`,
  [{ label: "확인", primary: true, onClick() { G.sounds.select(); G.closeModal(); if (done) done(); } }]);
}

/* ---------------- before a game ---------------- */
export function open() {
  run++;
  T = null;
  let { level, n, seen } = kept();
  const body = G.screen({ title: "한 줄 승부", cls: "ln-set", bgm: "line", back: () => G.go("mode"), main: { label: "게임 시작", onClick: () => start(level, n) } });
  body.appendChild(G.el("div", "ln-hero", `<div class="ln-arc" aria-hidden="true">${["p4", "p5", "b6", "y7", "g8", "b9", "g10"].map((t, i) => { const d = G.card(as(t)); d.style.setProperty("--i", i); return d.outerHTML; }).join("")}</div><p>가운데 카드를 함께 쓰고, 가장 긴 줄을 만들면 이겨요</p>`));
  const block = G.el("div", "setup-block");
  const choice = (label, list, now, pick, cls) => {
    const row = G.el("div", "count-row");
    list.forEach(([value, text]) => {
      const b = G.el("button", "count-btn" + cls + (value === now ? " selected" : ""), text);
      b.setAttribute("aria-pressed", String(value === now));
      b.addEventListener("click", () => {
        G.sounds.select();
        row.querySelectorAll("button").forEach((x) => { x.classList.toggle("selected", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        pick(value);
      });
      row.appendChild(b);
    });
    block.append(G.el("p", "setup-label", label), row);
  };
  const record = G.el("p", "ln-record"), tell = () => { record.innerHTML = wins(level) ? `${LEVEL_NAME[level]} 승리 ${wins(level)}회` : "아직 승리 기록이 없어요"; };
  choice("AI 난이도", L.LEVELS.map((x) => [x, LEVEL_NAME[x]]), level, (x) => { level = x; keep({ level }); tell(); }, " diff-btn");
  choice("플레이 인원", [2, 3, 4].map((x) => [x, String(x)]), n, (x) => { n = x; keep({ n }); }, "");
  tell();
  block.appendChild(record);
  body.appendChild(block);
  const how = G.el("button", "btn ln-help", "규칙 보기");
  how.addEventListener("click", () => { G.sounds.select(); rules(); });
  body.appendChild(how);
  if (!seen) { keep({ seen: true }); rules(); }
}

function start(level, n) {
  const me = G.mySeat(), all = G.avatars.filter((c) => !c.event && !c.month && c.name !== me.characterName);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  T = { g: L.newGame({ n, level }), seats: [me, ...all.slice(0, n - 1).map((c) => G.aiSeat(c))], first: !kept().played };
  T.box = G.ownTable({ kind: "line", quitNote: "이번 게임은 기록에 남지 않아요.", onQuit: open });
  keep({ played: true });
  lay();
  hand();
}

/* ---------------- the table ---------------- */
const $ = (sel) => T.box.querySelector(sel);
const foe = (i) => $(`.ln-foe[data-seat="${i}"]`);
const ROUND = (icon, word, cls) => `<button class="rd s ${cls}"><b><svg class="ic" aria-hidden="true"><use href="#b-i-${icon}"/></svg></b><span>${word}</span></button>`;
function lay() {
  const { g, seats, box } = T;
  box.innerHTML = `<div class="topbar">${ROUND("book", "규칙", "ln-book")}<div class="turn-chip ln-chip"></div>${ROUND("gear", "설정", "ln-gear")}</div>
<div class="opponents-row ln-foes ${["one", "many three", "many"][g.n - 2]}">${seats.slice(1).map((p, k) => `<div class="opponent-card ln-foe" data-seat="${k + 1}"><div class="opp-head-row"><span class="opp-seat">${G.tag(p, "compact")}</span><em class="pg"></em></div><div class="ln-hand"></div><p class="ln-say"></p></div>`).join("")}</div>
<div class="board-row ln-board"><p class="ln-cap">함께 쓰는 카드</p><div class="ln-shared"></div><div class="ln-top"></div></div>
<div class="score-area ln-mine"><div class="my-tag-bar">${G.tag(seats[0])}</div><em class="pg"></em><div class="ln-hand"></div><div class="ln-run"></div></div>
<div class="ln-picks"></div>
<div class="status-panel"><div class="instruction-bar" role="status"></div></div>`;
  $(".ln-book").addEventListener("click", () => { G.sounds.select(); rules(); });
  $(".ln-gear").addEventListener("click", () => G.settings());
  scores();
  G.fitTags(box);
}
function scores(gains) {
  T.g.score.forEach((now, i) => {
    const card = i ? foe(i) : $(".ln-mine"), pg = card.querySelector(".pg");
    pg.textContent = now + "/" + L.GOAL;
    if (gains && gains[i]) {
      const up = G.el("span", "ln-up", "+" + gains[i]);
      card.appendChild(up);
      setTimeout(() => up.remove(), 1500);
    }
  });
}
const say = (text) => { $(".instruction-bar").textContent = text; };
const face = (card, cls) => { const d = G.card(card); if (cls) d.classList.add(...cls.split(" ")); return d; };
const back = () => G.card({}, { faceDown: true });
/** A card turns over where it lies. */
function flip(slot, card) {
  if (still()) { slot.replaceChildren(face(card)); return; }
  slot.classList.add("ln-out");
  setTimeout(() => { slot.replaceChildren(face(card)); slot.classList.replace("ln-out", "ln-in"); setTimeout(() => slot.classList.remove("ln-in"), 160); }, 110);
}
/** What my cards make with those lying open, under my name; its cards are marked on the table. */
function myRun() {
  const { g } = T, best = L.bestRun([...g.mine[0], ...L.open(g)]);
  $(".ln-run").innerHTML = best ? `<b>${runName(best)}</b><span class="ln-strip">${best.cards.map((c) => small(c)).join("")}</span>` : "<b>아직 줄이 없습니다</b>";
  mark(best, 0);
}
const runName = (r) => (r.color ? `같은 색 ${r.len}장 · ${r.points}점` : `${r.len}장 · ${r.points}점`);
function mark(best, ...seats) {
  const ids = best ? best.cards.map((c) => String(c.id)) : [];
  T.box.querySelectorAll(".card.ln-lit").forEach((c) => c.classList.remove("ln-lit"));
  if (!ids.length) return;
  [".ln-shared", ...seats.map((i) => (i ? `.ln-foe[data-seat="${i}"]` : ".ln-mine .ln-hand"))].forEach((where) => $(where).querySelectorAll(".card").forEach((c) => { if (ids.includes(c.dataset.cid)) c.classList.add("ln-lit"); }));
}
/** What a rival said, in its box. */
function word(i, kind) {
  const p = foe(i).querySelector(".ln-say"), g = T.g;
  p.className = "ln-say" + (kind ? " " + kind : "");
  p.textContent = !kind ? "" : kind === "rest" ? `쉰다 +${L.REST[g.rest[i]]}` : kind === "sure" ? "자신 있어!" : "간다";
  foe(i).classList.toggle("ln-off", kind === "rest");
}

/* ---------------- a hand ---------------- */
// Goes on only while its table is still there; a table put away leaves its hand waiting for ever.
const alive = (id) => id === run && T && T.box.isConnected && G.screenOpen("game");
const wait = (ms) => { const id = run; return new Promise((go) => setTimeout(() => { if (alive(id)) go(); }, T.fast ? ms * 0.15 : ms)); };

async function hand() {
  const { g } = T;
  run++;
  T.fast = false;
  L.deal(g, Math.random);
  $(".ln-chip").innerHTML = "";
  $(".ln-picks").innerHTML = "";
  $(".ln-top").innerHTML = "";
  $(".ln-mine").classList.remove("ln-off", "ln-won");
  $(".ln-run").innerHTML = "";
  $(".ln-shared").replaceChildren(...g.shared.map(() => { const s = G.el("span", "ln-slot"); s.appendChild(back()); return s; }));
  for (let i = 1; i < g.n; i++) {
    foe(i).classList.remove("ln-off", "ln-won");
    word(i, "");
    foe(i).querySelector(".ln-hand").replaceChildren(...g.mine[i].map(() => { const s = G.el("span", "ln-slot"); s.appendChild(back()); return s; }));
  }
  $(".ln-mine .ln-hand").replaceChildren(...g.mine[0].map((c) => { const s = G.el("span", "ln-slot ln-deal"); s.appendChild(face(c)); return s; }));
  say(`${g.hands}번째 판을 시작합니다`);
  G.sounds.select();
  await wait(750);
  await turnUp(0, 3);
  while (!g.end) {
    // The computers make up their minds before I do: they never know what I chose.
    const picks = L.seats(g).map((i) => (i && g.rest[i] < 0 ? L.aiChoice(g, i, Math.random) : null)), can = L.choices(g, 0), was = L.playing(g).filter((i) => L.choices(g, i).length > 1);
    if (can.length > 1) {
      picks[0] = await ask(can);
      if (picks[0] === "sure") sureNote(g.stage);
    }
    else { choicesGone(); picks[0] = can[0] || null; await wait(g.rest[0] < 0 ? 500 : 350); }
    const from = L.OPEN[g.stage];
    L.choose(g, picks);
    await tell(picks, was);
    if (g.end) break;
    await wait(550);
    for (let i = 1; i < g.n; i++) if (g.rest[i] < 0) word(i, g.sure[i] >= 0 ? "sure" : "");
    await turnUp(from, L.OPEN[g.stage]);
  }
  await close();
}
async function turnUp(from, to) {
  const slots = $(".ln-shared").children;
  for (let k = from; k < to; k++) {
    flip(slots[k], T.g.shared[k]);
    G.sounds.reveal();
    await wait(k === to - 1 ? 330 : 190);
  }
  if (T.g.rest[0] < 0) myRun();
}

/** The three buttons and ten seconds; without an answer I go along. The very first game has no clock. */
function ask(can) {
  const { g } = T, s = g.stage, id = run, box = $(".ln-picks");
  say(["처음 세 장을 보고 선택하세요", "네 번째 카드를 보고 선택하세요", "마지막 카드입니다. 선택하세요"][s]);
  return new Promise((done) => {
    let clock = 0, left = 10000, last = Date.now(), shown = 0;
    const answer = (pick) => {
      if (!clock || !alive(id)) return;
      clearInterval(clock);
      clock = 0;
      $(".ln-chip").innerHTML = "";
      $(".ln-chip").classList.remove("warn");
      box.querySelectorAll("button").forEach((b) => { b.disabled = true; b.classList.toggle("on", b.dataset.pick === pick); });
      done(pick);
    };
    const button = (pick, name, note) => {
      const b = G.el("button", "btn ln-pick " + pick, `<b>${name}</b><small>${note}</small>`);
      b.dataset.pick = pick;
      b.disabled = !can.includes(pick);
      b.addEventListener("click", () => { if (pick === "sure") G.sounds.ready(); else G.sounds.select(); answer(pick); });
      return b;
    };
    box.replaceChildren(
      button("rest", "쉰다", can.includes("rest") ? `${L.REST[s]}점 받기` : "이제 없음"),
      button("go", "간다", "계속"),
      button("sure", "자신 있어!", g.left[0] ? `이기면 +${L.SURE[s]}점` : "모두 사용함"));
    if (g.left[0]) box.lastChild.appendChild(G.el("em", "ln-left", `${g.left[0]}번 남음`));
    const tick = () => {
      if (!alive(id)) { clearInterval(clock); return; }
      const now = Date.now(), busy = document.hidden || !!document.getElementById("tooltip-layer").firstChild;   // a window over the table holds the clock
      if (!busy) left -= Math.min(500, now - last);
      last = now;
      if (T.first) return;
      const sec = Math.max(0, Math.ceil(left / 1000));
      if (sec !== shown) {
        shown = sec;
        $(".ln-chip").innerHTML = `<span class="tt-name jag"><b>선택</b></span><span class="tt-clock"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5" fill="#fff" stroke="#1A1423" stroke-width="3"/><circle cx="22" cy="22" r="16.5" fill="none" stroke="#FF3B30" stroke-width="5" stroke-dasharray="${(10.37 * sec).toFixed(1)} 104" transform="rotate(-90 22 22)"/></svg><em class="tt-num">${sec}</em></span>`;
        $(".ln-chip").classList.toggle("warn", sec <= 3);
        if (sec && sec <= 3 && !busy) G.sounds.tick();
      }
      if (left <= 0) { say("시간이 지나 계속합니다"); answer("go"); }
    };
    clock = setInterval(tick, 200);
    tick();
  });
}
const sureNote = (stage) => { $(".ln-picks").innerHTML = `<p class="ln-note">자신 있어! 이기면 +${L.SURE[stage]}점</p>`; };
/** Nothing of mine to choose: I am sure already, or rest and look on. */
function choicesGone() {
  const { g } = T, box = $(".ln-picks");
  if (g.rest[0] < 0) {
    if (g.sure[0] < 0) box.innerHTML = "";
    return;
  }
  if (box.querySelector(".ln-skip")) return;
  const b = G.el("button", "btn ln-skip", "결과 보기");
  b.addEventListener("click", () => { G.sounds.select(); b.disabled = true; T.fast = true; });
  box.replaceChildren(b);
}
/** The others' choices come out one by one. */
async function tell(picks, was) {
  const { g } = T;
  if (picks[0] === "rest") { $(".ln-mine").classList.add("ln-off"); mark(null); say(`${L.REST[g.rest[0]]}점을 받고 쉽니다`); }
  for (const i of was) {
    if (!i) continue;
    await wait(300);
    word(i, picks[i]);
    if (picks[i] === "sure") G.sounds.joker(); else G.sounds.select();
  }
  await wait(450);
}

/* ---------------- the end of a hand ---------------- */
async function close() {
  const { g, seats } = T, { kind, winners, gains, runs } = g.end, name = (i) => seats[i].name, mine = winners.includes(0);
  T.fast = false;
  if (kind === "show") {
    say("카드를 공개합니다");
    if (g.rest[0] < 0) mark(null);
    for (const i of L.playing(g)) {
      if (!i) continue;
      const slots = foe(i).querySelectorAll(".ln-hand .ln-slot");
      slots.forEach((s, k) => flip(s, g.mine[i][k]));
      G.sounds.reveal();
      await wait(260);
      const p = foe(i).querySelector(".ln-say");
      p.className = "ln-say show";
      p.textContent = !runs[i] ? "줄 없음" : g.n > 3 ? `${runs[i].points}점` : runName(runs[i]);
      await wait(520);
    }
  } else await wait(250);
  winners.forEach((i) => (i ? foe(i) : $(".ln-mine")).classList.add("ln-won"));
  const top = winners.length ? runs[winners[0]] : null, plus = winners.length === 1 && g.sure[winners[0]] >= 0 ? L.SURE[g.sure[winners[0]]] : 0;
  if (top) mark(top, ...winners);
  if (top && winners.length === 1) $(".ln-top").innerHTML = `<p><b>${name(winners[0])}</b> <span>${runName(top)}</span></p><span class="ln-strip">${top.cards.map((c) => small(c)).join("")}</span>`;
  say(kind === "none" ? "모두 쉬어서 판이 끝났습니다"
    : kind === "alone" ? (mine ? (plus ? `혼자 남아 ${L.ALONE}점을 받습니다. 추가 점수 ${plus}점` : `혼자 남아 ${L.ALONE}점을 받습니다`) : `${G.josa(name(winners[0]), "이", "가")} 혼자 남았습니다`)
    : !winners.length ? "줄을 만든 사람이 없습니다"
    : winners.length > 1 ? `가장 긴 줄이 같아 ${top.points}점씩 받습니다`
    : mine ? (plus ? `내 줄이 가장 깁니다. ${top.points}점, 추가 점수 ${plus}점` : `내 줄이 가장 깁니다. ${top.points}점`) : `${name(winners[0])}의 줄이 가장 깁니다`);
  scores(gains);
  if (mine) G.sounds.capture(); else G.sounds.select();
  await wait(500);
  const b = G.el("button", "btn primary big ln-next", g.champs ? "결과 보기" : "다음 판");
  b.addEventListener("click", () => { b.disabled = true; G.sounds.select(); if (g.champs) result(); else hand(); });
  $(".ln-picks").replaceChildren(b);
}

function result() {
  const { g, seats } = T, won = g.champs.includes(0), hero = seats[won ? 0 : g.champs[0]], best = g.end.runs[g.champs[0]], straight = !!(best && best.straight);
  if (won) G.change((p) => { p.line = { ...(p.line && typeof p.line === "object" ? p.line : {}) }; p.line[g.level] = wins(g.level) + 1; });
  if (won) G.sounds.win(); else G.sounds.lose();
  run++;
  const { level, n } = g, order = L.seats(g).sort((a, b) => g.champs.includes(b) - g.champs.includes(a) || g.score[b] - g.score[a]);
  T = null;
  G.result({
    kind: "line", look: won ? "win" : "lose", hero, plate: won ? (straight ? G.LOGO : "승리") : "패배",
    say: straight ? "같은 색 다섯 장으로 바로 승리" : hero.name + " 승리",
    cards: straight ? best.cards.slice(0, 5) : [],
    rows: order.map((i) => ({ p: seats[i], note: g.score[i] + "점", won: g.champs.includes(i) })),
    acts: [{ label: "목록으로", onClick() { G.leaveTable(); open(); } }, { label: "한 판 더", primary: true, onClick() { start(level, n); } }],
  });
}
