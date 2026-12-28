// 탑 오르기: twenty floors against the AI, a charm after every floor. What is decided without a page
// (floors, charms, the climb) is in tower-data.js, the charms' pictures in art/charms.js.
const V = new URL(import.meta.url).search;   // the ?v= this file was asked for with
const [D] = await Promise.all([import("./tower-data.js"+V), import("../art/charms.js"+V)]);

let G, run = null, live = null;   // live: the play on the table while a floor is being played
export function init(g) { G = g; D.use(G.Rules); }

/* ---------------- the climb on this device ---------------- */
const KEY = "straightTower";
const owner = () => { try { return localStorage.getItem("straightAccountUid") || "guest"; } catch (e) { return "guest"; } };
function save(next) {
  run = next;
  try { localStorage.setItem(KEY, JSON.stringify(run)); } catch (e) {}
}
/** The climb of whoever is playing. A guest who signs in takes theirs along; another account starts anew. */
function load() {
  let kept = null;
  try { kept = D.cleanRun(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const me = owner();
  if (kept && kept.uid !== me && kept.uid === "guest") kept.uid = me;
  run = kept && kept.uid === me ? kept : D.newRun(me, G.newSeed());
}
const best = () => { const n = Number(G.plays().tower); return n > 0 ? Math.min(D.TOP, Math.floor(n)) : 0; };

export function open() {
  load();
  let fall = null;
  if (run.at === "table") { fall = lose(); fall.left = true; }   // the game was closed in the middle of a floor
  if (run.at === "pick") pickCharm();
  else if (run.at === "top") tower({ top:true });
  else tower({ fall });
}
/** A heart is gone. → { floor, fell: all of them were, and the climb goes back } */
function lose() {
  const floor = run.floor, fell = run.hearts === 1;
  save(D.lost(run, G.newSeed()));
  return { floor, fell };
}

/* ---------------- people and charms as pictures ---------------- */
const pool = () => G.avatars.filter((c) => !c.event && !c.month).map((c) => c.art);
const person = (art) => G.avatars.find((c) => c.art === art);
const people = (n) => D.foesOf(run.seed, n, pool(), myArt()).map(person);
const myArt = () => { const name = G.mySeat().characterName, c = G.avatars.find((x) => x.name === name); return c ? c.art : ""; };
const face = (c) => G.Art.fit(c.art, G.avatarHTML(c));   // centred in its box
const charmIcon = (c) => G.Art.icon(c.ab ? "ab-"+c.ab : "ch-"+c.id);
const LEVEL_NAME = { easy:"쉬움", normal:"보통", hard:"어려움" };
const hearts = (n, gone) => `<span class="tw-hearts" role="img" aria-label="하트 ${n}개">${Array.from({ length:D.HEARTS }, (_, i) =>
  `<i class="${i === gone ? "gone" : ""}">${G.Art.icon(i < n ? "heart" : "heart-off")}${i === gone ? G.Art.icon("heart", "was") : ""}</i>`).join("")}</span>`;
/** The charms held, each once with how many: [{ c, n }] */
function held(list) {
  const seen = new Map();
  list.forEach((id) => seen.set(id, (seen.get(id) || 0) + 1));
  return [...seen].map(([id, n]) => ({ c:D.charm(id), n }));
}
const charmRow = ({ c, n }, now) => `<div class="rule-row tw-have${now ? " now" : ""}"><span class="tw-chip ${c.tone}">${charmIcon(c)}</span><span class="rule-text"><b>${c.name}${n > 1 ? ` <em>×${n}</em>` : ""}</b><small>${c.desc}</small></span></div>`;
function showCharms(id) {
  G.sounds.select();
  G.modal("내 부적", `<div class="rule-list">${held(run.charms).map((h) => charmRow(h, h.c.id === id)).join("")}</div>`, [{ label:"확인", primary:true }]);
  const now = document.querySelector(".tw-have.now");
  if (now) now.scrollIntoView({ block:"nearest" });
}
/** My charms as a strip of buttons, the newest first; it fades out where there are more. */
function charmStrip() {
  const strip = G.el("div", "tw-strip"), edge = () => strip.classList.toggle("more", strip.scrollWidth - strip.scrollLeft - strip.clientWidth > 4);
  strip.addEventListener("scroll", edge, { passive:true });
  requestAnimationFrame(edge);
  held(run.charms).reverse().forEach(({ c, n }) => {
    const b = G.el("button", "tw-chip "+c.tone, charmIcon(c)+(n > 1 ? `<em>${n}</em>` : ""));
    b.setAttribute("aria-label", c.name);
    b.addEventListener("click", () => showCharms(c.id));
    strip.appendChild(b);
  });
  return strip;
}

/* ---------------- the tower, drawn ---------------- */
// 340 wide; y grows downwards. ledge[n]: where floor n is stood on, ledge[21]: the roof.
const W = 340, GROUND = 74, ROOF = 158;
const high = (n) => (D.BOSSES[n] ? 98 : 64);
const ledge = [];
const H = (() => {
  let h = ROOF + GROUND;
  for (let n = 1; n <= D.TOP; n++) h += high(n);
  ledge[1] = h - GROUND;
  for (let n = 1; n <= D.TOP; n++) ledge[n+1] = ledge[n] - high(n);
  return h;
})();
const part = (n) => Math.min(3, Math.floor((n - 1) / 5));              // four parts of five floors
const wall = (n) => { const k = part(n); return [76 + k * 6, 264 - k * 6]; };
const onLeft = (n) => n % 2 === 1;                                       // the side one arrives at
const standX = (n) => { const [l, r] = wall(Math.min(n, D.TOP)); return n > D.TOP ? 146 : onLeft(n) ? l + 14 : r - 14; };
const PIP = ["flower","drop","star","leaf"];

function stairs(n) {
  const [l, r] = wall(n), boss = !!D.BOSSES[n], k = boss ? 7 : 5, up = high(n), y = ledge[n];
  const from = 46, to = r - l - (boss ? 74 : 40), sx = (to - from) / k, sy = up / k;
  const X = (d) => (onLeft(n) ? l + d : r - d).toFixed(1);
  let top = `M${X(from)} ${y}`;
  for (let i = 0; i < k; i++) top += `V${(y - sy * (i + 1)).toFixed(1)}H${X(from + sx * (i + 1))}`;
  return `<path class="tw-step" d="${top}V${(y - up + 10).toFixed(1)}L${X(from + 13)} ${y}Z"/>`;
}
function door(n) {
  const [l, r] = wall(n), y = ledge[n], boss = !!D.BOSSES[n], w = boss ? 62 : 28, h = boss ? 74 : 38;
  const x = onLeft(n) ? r - w - (boss ? 7 : 8) : l + (boss ? 7 : 8), a = w / 2;
  return `<path class="tw-door${boss ? " boss" : ""}" d="M${x} ${y}V${y-h+a}A${a} ${a} 0 0 1 ${x+w} ${y-h+a}V${y}Z"/>`+
    (boss ? "" : `<circle class="tw-knob" cx="${onLeft(n) ? x + 7 : x + w - 7}" cy="${y-16}" r="2.4"/>`);
}
function storey(n) {
  const [l, r] = wall(n), y = ledge[n], up = high(n), pip = PIP[part(n)], w = r - l;
  const marks = D.BOSSES[n] ? [[.12,.72,15],[.36,.84,11],[.12,.36,11]] : [[.4,.72,13],[.62,.86,9],[.18,.8,9]];
  const spot = ([a, b, s]) => { const x = onLeft(n) ? l + w * a : r - w * a - s; return `<use href="#b-${pip}" x="${x.toFixed(1)}" y="${(y - up * b).toFixed(1)}" width="${s}" height="${s}"/>`; };
  return `<g class="tw-f p${part(n)}" data-f="${n}"><path class="tw-wall" d="M${l} ${y}V${y-up}H${r}V${y}Z"/>`+
    `<path class="tw-shade" d="M${r-16} ${y}V${y-up}H${r}V${y}Z"/>`+
    `<path class="tw-brick" d="M${l+14} ${y-up*.55}h16M${l+w*.34} ${y-up*.3}h18M${r-52} ${y-up*.82}h16M${l+w*.55} ${y-up*.64}h13"/>`+
    `<g class="tw-on"><path class="tw-paint" d="M${l} ${y}V${y-up}H${r}V${y}Z"/><path class="tw-deep" d="M${r-16} ${y}V${y-up}H${r}V${y}Z"/><g class="tw-pips">${marks.map(spot).join("")}</g></g>`+
    `<path class="tw-edge" d="M${l} ${y}V${y-up}M${r} ${y}V${y-up}"/>${door(n)}</g>`;
}
/** The beam under a floor, stood on; under the first of a part it is a parapet. */
function beam(n) {
  const [l, r] = wall(Math.max(1, n - 1)), y = ledge[n], edge = n > 1 && (n - 1) % 5 === 0;
  if (!edge) return `<path class="tw-beam" d="M${l-15} ${y}H${r+15}V${y+8}H${l-15}Z"/>`;
  const teeth = Array.from({ length:7 }, (_, i) => { const w = (r - l + 36) / 7; return `<path class="tw-beam" d="M${(l-18+w*i+3).toFixed(1)} ${y+9}h${(w-6).toFixed(1)}v8h-${(w-6).toFixed(1)}z"/>`; }).join("");
  return teeth+`<path class="tw-beam" d="M${l-20} ${y}H${r+20}V${y+11}H${l-20}Z"/>`;
}
const cloud = (x, y, s) => `<path class="tw-cloud" transform="translate(${x} ${y}) scale(${s})" d="M12 30C2 30 0 18 10 16C10 6 25 3 30 11C38 5 50 10 48 19C58 20 57 30 48 30Z"/>`;
function roof() {
  const y = ledge[D.TOP+1];   // a flag of the game's own: swallow-tailed, in two of its colours
  return `<path class="tw-pole" d="M196 ${y}V${y-112}"/><g class="tw-flag"><path class="tw-cloth" d="M198 ${y-110}C214 ${y-119} 232 ${y-101} 258 ${y-110}L246 ${y-90}L258 ${y-70}C232 ${y-61} 214 ${y-79} 198 ${y-70}Z"/><path class="tw-mark" d="M199.2 ${y-109.6}C206 ${y-113} 212 ${y-112} 218 ${y-110}V${y-70.6}C212 ${y-72} 206 ${y-73} 199.2 ${y-70.6}Z"/><use href="#b-flower" x="221" y="${y-102}" width="22" height="22" class="tw-pin"/></g><circle class="tw-ball" cx="196" cy="${y-115}" r="5"/>`;
}
function drawing() {
  let s = "";
  for (let y = 150, i = 0; y < H - 160; y += 215, i++) s += cloud(i % 2 ? 284 : -22, y, i % 3 ? 1 : 1.25);
  const g = ledge[1];
  s += `<path class="tw-hill back" d="M-110 ${H}V${g+34}C-30 ${g-2} 60 ${g-10} 130 ${g+16}C190 ${g-16} 340 ${g-14} ${W+110} ${g+24}V${H}Z"/>`;
  for (let n = 1; n <= D.TOP; n++) s += storey(n);
  for (let n = 2; n <= D.TOP + 1; n++) s += beam(n);
  for (let n = 1; n <= D.TOP; n++) s += `<g class="tw-stair p${part(n)}" data-f="${n}">${stairs(n)}</g>`;
  s += roof()+`<path class="tw-hill" d="M-110 ${H+20}V${g+44}C20 ${g+2} 100 ${g-2} 170 ${g}C250 ${g-2} 330 ${g+4} ${W+110} ${g+46}V${H+20}Z"/>`;
  return `<svg class="tw-art" viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}
/** Puts something on the drawing: its bottom middle at x, y, w wide (all in the drawing's units). */
function put(node, x, y, w) {
  node.style.left = (x / W * 100).toFixed(2)+"%";
  node.style.top = (y / H * 100).toFixed(3)+"%";
  if (w) node.style.width = (w / W * 100).toFixed(2)+"%";
  return node;
}

/* ---------------- the tower's screen ---------------- */
// o: { up: just came up from the floor below, fall: what lose() said, top: all twenty are done }
function tower(o) {
  const at = o.top ? D.TOP + 1 : run.floor, from = o.up ? at - 1 : at;
  const body = G.screen({ title:"탑 오르기", cls:"tw", bgm:"tower", back:() => G.go("mode") });
  const view = G.el("div", "tw-view"), art = G.el("div", "tw-tower", drawing());
  art.style.aspectRatio = W+" / "+H;
  const paint = (n) => art.querySelectorAll(`[data-f="${n}"]`).forEach((g) => g.classList.add("done"));
  for (let n = 1; n < from; n++) paint(n);

  for (let n = 1; n <= D.TOP; n++) {
    const boss = D.BOSSES[n], [l] = wall(n);
    art.appendChild(put(G.el("b", "tw-no"+(boss ? " boss" : "")+(n < from ? " done" : n === at ? " now" : ""), String(n)), l / 2 - 5, ledge[n] - high(n) / 2 + 14));
    if (boss) art.appendChild(bossWindow(n, n < at));
    if (G.coins("tower:"+n)) art.appendChild(put(G.el("span", "tw-prize"+(G.claimed("tower:"+n) ? " taken" : best() >= n ? " ready" : ""), G.COIN_SVG+`<b>${G.coins("tower:"+n)}</b>`+(G.claimed("tower:"+n) ? G.Art.icon("check") : "")), 306, ledge[n] - high(n) / 2 + 14));
  }
  if (!o.top && !D.BOSSES[at]) people(at).forEach((c, i) => {
    const [l, r] = wall(at), x = 22 + i * 17;
    const foe = put(G.el("span", "tw-foe", face(c)), onLeft(at) ? r - x : l + x, ledge[at], 30);
    foe.style.zIndex = 5 - i;
    art.appendChild(foe);
  });
  const me = put(G.el("span", "tw-me", G.avatarLive(G.mySeat().avatar)), standX(at), ledge[at] + 2, o.top ? 84 : 54);
  art.appendChild(me);

  view.appendChild(art);
  body.appendChild(view);
  body.appendChild(o.top ? summitDock() : dock(o.fall));
  const look = (n, how) => view.scrollTo({ top:ledge[n] / H * art.offsetHeight - view.clientHeight * (o.top ? .8 : .62), behavior:how });
  look(from, "instant");
  if (from !== at) climb(art, me, from, at, () => look(at, still() ? "instant" : "smooth"), paint);
  if (o.top) confetti(body);
  if (o.fall) tellFall(o.fall);
}
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("low-power");

const summitBorder = () => G.borders.find((b) => b.id === "towertop");
/** What the first win on floor n brings, until it has been taken. */
function firstPrize(n) {
  const coins = G.coins("tower:"+n), border = n === D.TOP && best() < n ? summitBorder() : null;
  if (!coins || G.claimed("tower:"+n)) return "";
  return `<p class="coin-note tw-first"><small>첫 승리 보상</small><span>${G.COIN_SVG}<b>코인 ${coins}개</b></span>${border ? `<b>테두리 「${border.name}」</b>` : ""}</p>`;
}
function bossWindow(n, beaten) {
  const boss = D.BOSSES[n], c = person(boss.id), [l, r] = wall(n);
  const b = G.el("button", "tw-boss"+(beaten ? " beaten" : ""), face(c)+(beaten ? G.Art.icon("check") : ""));
  b.setAttribute("aria-label", c.name);
  b.addEventListener("click", () => {
    G.sounds.select();
    G.modal(c.name, `<div class="tw-who">${face(c)}</div><p class="coin-note"><b>${n}층 대장</b></p><p class="coin-note">${boss.rule}</p>${firstPrize(n)}`, [{ label:"확인", primary:true }]);
  });
  return put(b, onLeft(n) ? r - 38 : l + 38, ledge[n], 58);
}

/** One floor up: the floor below is coloured in, then a hop up the stairs. */
function climb(art, me, from, to, look, paint) {
  if (still() || !me.animate) { paint(from); look(); return; }
  const k = art.offsetWidth / W, dx = (standX(from) - standX(to)) * k, dy = (ledge[from] - ledge[to]) * k, hops = 5, steps = [];
  for (let i = 0; i <= hops; i++) {
    const left = 1 - i / hops;
    steps.push({ transform:`translate(${dx*left}px,${dy*left}px)`, easing:"ease-out" });
    if (i < hops) steps.push({ transform:`translate(${dx*(left-.5/hops)}px,${dy*(left-.8/hops)-9}px)`, easing:"ease-in" });
  }
  me.animate(steps, { duration:1150, delay:650, fill:"backwards" });
  setTimeout(() => paint(from), 180);
  setTimeout(() => { if (art.isConnected) { G.sounds.reveal(); look(); } }, 650);
}

function dock(fall) {
  const f = D.floorOf(run.floor), foes = people(run.floor), box = G.el("div", "tw-dock"), top = best();
  box.appendChild(G.el("div", "tw-line", hearts(run.hearts, fall && !fall.fell ? run.hearts : -1)+(top ? `<span class="tw-best">최고 기록 <b>${top}층</b></span>` : "")));
  box.appendChild(G.el("div", "tw-next"+(f.boss ? " boss" : ""), `<span class="tw-faces">${foes.map((c) => `<i>${face(c)}</i>`).join("")}</span>`+
    `<span class="tw-names"><span>${foes.map((c) => `<b>${c.name}</b>`).join("")}</span><small>${f.boss ? f.boss.rule : LEVEL_NAME[f.level]}</small></span>`));
  if (run.charms.length) box.appendChild(charmStrip());
  else if (!top) box.appendChild(G.el("ul", "tw-help", ["한 층을 통과하면 부적 1개를 선택해요.", "지면 하트가 1개 줄어요.", "모두 잃으면 지난 대장 다음 층부터 시작해요."].map((x) => `<li>${x}</li>`).join("")));
  const prize = prizeRow();
  if (prize) box.appendChild(prize);
  const go = G.el("button", "btn primary big", `${run.floor}층 도전`);
  go.addEventListener("click", () => { go.disabled = true; G.sounds.select(); challenge(); });
  box.appendChild(go);
  if (run.floor > 1) {
    const again = G.el("button", "tw-restart", "처음부터 다시");
    again.addEventListener("click", () => {
      G.sounds.select();
      G.ask({ title:"1층부터 다시 오를까요?", body:"지금 층과 부적이 사라져요. 최고 기록은 남아요.", ok:"처음부터 다시", danger:true }).then((yes) => { if (yes) fresh(); });
    });
    box.appendChild(again);
  }
  return box;
}
function fresh() { save(D.newRun(owner(), G.newSeed())); tower({}); }

/** Coins of a floor reached for the first time, or null when there are none to take. */
function prizeRow() {
  const n = [5, 10, 20].find((x) => best() >= x && !G.claimed("tower:"+x));
  if (!n) return null;
  const row = G.el("div", "tw-gift", `<span>${G.COIN_SVG}<b>${n}층 보상</b><small>코인 ${G.coins("tower:"+n)}개</small></span>`), b = G.el("button", "btn primary", "받기");
  b.addEventListener("click", () => { G.sounds.select(); G.claim("tower:"+n, b, () => { if (row.isConnected) tower({ top:run.at === "top" }); }); });
  row.appendChild(b);
  return row;
}
function tellFall(fall) {
  if (fall.fell) G.say("하트를 모두 잃었어요", `${run.floor}층부터 다시 올라요. 하트는 3개로 돌아왔어요.`);
  else if (fall.left) G.say("하트가 1개 줄었어요", `${fall.floor}층 게임을 끝내지 않아서 패배로 처리되었어요.`);
}

function summitDock() {
  const box = G.el("div", "tw-dock top", "<h2>꼭대기에 올랐어요</h2>"), border = summitBorder(), me = G.mySeat();
  if (border) box.appendChild(G.el("div", "tw-border", G.tag({ avatar:me.avatar, name:border.name, border:border.cls }, "compact")+"<small>수집품에서 쓸 수 있는 테두리예요.</small>"));
  if (run.charms.length) box.appendChild(charmStrip());
  const prize = prizeRow(), again = G.el("button", "btn primary big", "다시 오르기");
  if (prize) box.appendChild(prize);
  again.addEventListener("click", () => { again.disabled = true; G.sounds.select(); fresh(); });
  box.appendChild(again);
  return box;
}
function confetti(body) {
  if (still()) return;
  const rain = G.el("div", "tw-rain");
  rain.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 22; i++) rain.insertAdjacentHTML("beforeend", G.Art.sticker("s-"+PIP[i % 4], "", `left:${Math.round(i * 4.6 + Math.random() * 4 - 2)}%;--d:${(Math.random() * .9).toFixed(2)}s;--q:${Math.round(Math.random() * 400 - 200)}deg;--s:${18 + Math.round(Math.random() * 14)}px`));
  body.appendChild(rain);
  setTimeout(() => rain.remove(), 4200);
}

/* ---------------- choosing a charm ---------------- */
// The offer comes from the climb's seed: closing and coming back shows the same ones.
function pickCharm() {
  const body = G.screen({ title:"부적 선택", cls:"tw-pick", bgm:"tower", back:() => G.go("mode") }), ids = D.offers(run);
  let chosen = null;
  body.appendChild(G.el("div", "tw-won", `<b>${run.floor}층 통과</b>${hearts(run.hearts, -1)}`));
  const list = G.el("div", "tw-offer"), go = G.el("button", "btn primary big", "선택");
  ids.forEach((id, i) => {
    const c = D.charm(id), b = G.el("button", "tw-card "+c.tone, `<span class="tw-pic">${charmIcon(c)}</span><span class="tw-what"><b>${c.name}</b><small>${c.desc}</small></span>`);
    b.style.setProperty("--i", i);
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      chosen = id;
      G.sounds.select();
      list.querySelectorAll(".tw-card").forEach((x) => { x.classList.toggle("selected", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      go.disabled = false;
    });
    list.appendChild(b);
  });
  body.appendChild(list);
  go.disabled = true;
  go.addEventListener("click", () => {
    if (!chosen || run.at !== "pick") return;
    go.disabled = true;
    G.sounds.joker();
    save(D.take(run, chosen));
    tower({ up:true });
  });
  body.appendChild(go);
  if (run.charms.length) {
    const mine = G.el("div", "tw-mine", "<b>내 부적</b>");
    mine.appendChild(charmStrip());
    body.appendChild(mine);
  }
}

/* ---------------- a floor at the table ---------------- */
/** A boss wears its own border; the last one has none and wears the one to be won from it. */
const bossBorder = (id) => (G.borders.find((b) => b.id === id) || summitBorder() || { cls:"" }).cls;
function challenge() {
  const f = D.floorOf(run.floor), foes = people(run.floor), me = G.mySeat(), mine = D.seatOf(run.charms), n = f.n;
  Object.assign(me, { mods:mine.mods, ab:mine.ab });
  const seats = [me].concat(foes.map((c, i) => G.aiSeat(c, f.boss && !i ? { mods:f.boss.mods, border:bossBorder(f.boss.id), set:f.boss.id } : null)));
  save({ ...run, at:"table" });
  let fall = null;
  const play = live = {
    kind:"tower", floor:n,
    intro:`<span>${n}층</span><div class="tw-faces">${foes.map((c) => `<i>${face(c)}</i>`).join("")}</div>`+
      (f.boss ? `<b>${foes[0].name}</b><small>${f.boss.rule}</small>` : `<small>${LEVEL_NAME[f.level]}</small>`),
    rules:(f.boss ? [`<b>${foes[0].name}</b>: ${f.boss.rule}`] : []).concat(held(run.charms).filter((h) => !h.c.special).map(({ c, n:k }) => `<b>${c.name}</b>${k > 1 ? " ×"+k : ""}: ${c.desc}`)),
    note:(seat) => (seat === 1 && f.boss ? bossNote(f.boss, seat) : ""),
    quitNote:"지금 그만하면 하트가 1개 줄어요.",
    onEnd(outcome) {
      if (outcome === "win") {
        save(D.won(run));
        G.change((p) => { p.tower = Math.max(Number(p.tower) || 0, n); });
      } else if (outcome === "loss") fall = lose();
      else save({ ...run, at:"tower" });
    },
    result:(look) => ending(look, n, fall),
    onQuit() { live = null; tower({ fall:lose() }); },
  };
  G.startTable(G.Rules.newGame({ seed:G.newSeed(), seats, difficulty:f.level }), play);
}
/** A boss's rule in a few words, for this very turn where it changes. */
function bossNote(boss, seat) {
  const s = G.state, n = s.turnOrder.length;
  if (boss.mods.spy) return G.Rules.spying(s, seat) ? "지금 엿보는 중" : "다음 턴에 엿보기";
  if (boss.mods.flip) return (s.steps + 1) % n === 0 ? "이 턴 뒤에 뒤집기" : "차례 뒤집기";
  return boss.tag;
}
function ending(look, n, fall) {
  const once = (run) => { let used = false; return () => { if (used) return; used = true; live = null; run(); }; };
  const again = { label:"다시 도전", primary:true, onClick:once(challenge) };
  const back = (label, primary, o) => ({ label, primary, onClick:once(() => { G.leaveTable(); if (o) tower(o); else open(); }) });
  if (look === "win") return n === D.TOP ? { say:"20층을 모두 이겼어요!", acts:[back("꼭대기로", true)] } : { say:`${n}층을 이겼어요. 부적을 선택하세요.`, acts:[back("부적 선택", true)] };
  if (look === "draw") return { say:"무승부에는 하트가 줄지 않아요.", acts:[again, back("탑으로", false)] };
  if (fall && fall.fell) return { say:`하트를 모두 잃어 ${run.floor}층부터 다시 올라요.`, acts:[back("탑으로", true, {})] };
  return { say:`${hearts(run.hearts, run.hearts)}<span>하트가 1개 줄었어요.</span>`, acts:[again, back("탑으로", false)] };
}
