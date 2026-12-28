// 모험: six places of eight stages, each against opponents with habits of their own. Who stands where and
// what the stars ask for is in adventure-data.js, the places are drawn in art/adventure-art.js.
const V = new URL(import.meta.url).search;   // the ?v= this file was asked for with
const INK = "#1A1423";
let G, D, A, parts;
/** The stages and the drawings. Not at the top of the file: a file that failed once stays failed, and this has to work when asked again. */
function load() {
  if (!parts) {
    parts = Promise.all([import("./adventure-data.js"+V), import("../art/adventure-art.js"+V)]).then((r) => { [D, A] = r; shapes(); });
    parts.catch(() => { parts = null; });
  }
  return parts;
}
export function init(g) { G = g; load().catch(() => {}); }
export function open() {
  load().then(() => map(), (e) => { console.error("불러오기 실패: adventure", e); G.toast("불러오지 못했어요. 인터넷 연결을 확인해 주세요."); });
}
export function onWin() {}
function shapes() {
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${A.DEFS}`+
    `<symbol id="adv-lock" viewBox="0 0 40 40" overflow="visible"><g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"><path d="M12 19V13.500C12 2.500 28 2.500 28 13.500V19" fill="none" stroke-width="9"/><path d="M12 19V13.500C12 2.500 28 2.500 28 13.500V19" fill="none" stroke="#DCD6EA" stroke-width="4"/>`+
    `<path d="M7 18H33V36H7Z" fill="#FFC21A" stroke-width="2.600"/><path d="M26 19.300H31.700V34.700H20C24 31 26.500 25 26 19.300Z" fill="#E09A00" stroke="none"/><path d="M20 25V29.500" stroke-width="4"/></g></symbol></defs></svg>`);
}

/* ---------------- the record ---------------- */
const rowOf = (all, r) => { const row = all && all[r]; return Array.from({ length:D.STAGES }, (_, i) => (row && Number.isInteger(row[i]) ? row[i] & 7 : 0)); };
/** Everything won so far as clean numbers: { 1:[bits x 8], … 6:[…] } */
function progress() {
  const all = G.plays().adv, out = {};
  D.REGIONS.forEach(({ id }) => { out[id] = rowOf(all, id); });
  return out;
}
const lit = (bits) => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);
const starsOf = (row) => row.reduce((n, b) => n + lit(b), 0);
const wonOf = (row) => row.filter((b) => b & 1).length;
/** The stage after this one, [region, stage], or null after the last. */
const after = (r, s) => (s < D.STAGES ? [r, s + 1] : r < D.REGIONS.length ? [r + 1, 1] : null);
/** The stage to be won next, or null when all are. */
function nextUp(adv) {
  for (const { id } of D.REGIONS) for (let s = 1; s <= D.STAGES; s++) if (!D.won(adv, id, s)) return [id, s];
  return null;
}
/** Adds a win's stars. → { had: the bits before, all: the region was finished by it } */
function record(r, s, bits) {
  const row = progress()[r], had = row[s - 1], before = wonOf(row);
  row[s - 1] |= bits;
  G.change((p) => { p.adv = Object.assign({}, p.adv && typeof p.adv === "object" && !Array.isArray(p.adv) ? p.adv : null, { [r]:row }); });
  return { had, all:before < D.STAGES && wonOf(row) === D.STAGES };
}

/* ---------------- pictures ---------------- */
const person = (art) => G.avatars.find((c) => c.art === art);
const face = (art) => G.Art.fit(art, G.Art.avatar(art));
const star = (on, cls = "") => `<svg class="adv-st${on ? " on" : ""}${cls && " "+cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#b-star"/></svg>`;
const three = (bits) => `<span class="adv-stars" aria-hidden="true">${D.STARS.map((x) => star(bits & x.bit)).join("")}</span>`;
const LOCK = '<svg class="adv-lock" viewBox="0 0 40 40" aria-hidden="true"><use href="#adv-lock"/></svg>';
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("low-power");
/** Puts something on a place's drawing (in the drawing's units). */
function put(node, [x, y]) {
  node.style.left = (x / A.W * 100).toFixed(2)+"%";
  node.style.top = (y / A.H * 100).toFixed(2)+"%";
  return node;
}

/* ---------------- the map ---------------- */
// o: { at:[region, stage] to look at, from:[region, stage] just won (one walks on from it), then() }
function map(o = {}) {
  const adv = progress(), next = nextUp(adv), look = o.at || next || [D.REGIONS.length, D.STAGES];
  const body = G.screen({ title:"모험", cls:"adv", bgm:"adventure", back:() => G.go("mode") }), list = G.el("div", "adv-list");
  body.append(total(adv), list);
  let me = null;
  // the journey climbs: the last place lies on top
  [...D.REGIONS].reverse().forEach((region) => {
    const r = region.id, box = G.el("section", "adv-region r"+r), land = G.el("div", "adv-scene", A.scene(r));
    for (let s = 1; s <= D.STAGES; s++) land.append(spot(adv, r, s, next));
    const mine = next ? next[0] === r && next[1] : r === D.REGIONS.length && 9;   // all won: by the last boss
    if (mine) land.append(me = put(G.el("span", "adv-me", G.avatarLive(G.mySeat().avatar)), A.standing(r, mine)));
    box.append(head(region, adv[r]), land);
    list.append(box);
  });
  show(list, look);
  const walk = me && next && o.from && next[0] === o.from[0] && next[1] === o.from[1] + 1 && !still() && me.animate;
  if (walk) walkOn(me, o.from, next);
  if (o.then) setTimeout(() => { if (list.isConnected && G.screenOpen("play")) o.then(); }, walk ? 1250 : 0);
}
function show(list, [r, s]) {
  const land = list.querySelector(`.r${r} .adv-scene`);
  list.scrollTop = land.offsetTop + A.SPOTS[r][s - 1][1] / A.H * land.offsetHeight - list.clientHeight * .56;
}
function total(adv) {
  const n = D.REGIONS.reduce((sum, { id }) => sum + starsOf(adv[id]), 0), all = D.REGIONS.length * D.STAGES * D.STARS.length;
  return G.el("div", "adv-sum", `${star(true)}<b>${n}<i>/${all}</i></b><span class="adv-prize"><small>칭호</small><em>별 볼 일 있음</em></span><div class="ms-bar"><i style="transform:scaleX(${(n / all).toFixed(3)})"></i></div>`);
}
/** A place's plate: its name and stars, and the coins for winning all eight. It stays on top while one is in the place. */
function head(region, row) {
  const h = G.el("header", "adv-head", `<span class="adv-name"><h2>${region.name}</h2><span>${star(true)}${starsOf(row)}/${D.STAGES * D.STARS.length}</span></span>`);
  h.append(gift(region.id, row, () => { if (h.isConnected) h.replaceWith(head(region, row)); }));
  return h;
}
function gift(r, row, done) {
  const key = "adv:"+r, n = wonOf(row), taken = G.claimed(key), ready = !taken && n === D.STAGES;
  const b = G.el("button", "adv-gift"+(taken ? " taken" : ready ? " ready" : ""), `<span>${G.COIN_SVG}<b>${G.coins(key)}</b></span><em>${taken ? "받음" : ready ? "받기" : `${n}/${D.STAGES}`}</em>`);
  if (ready) b.addEventListener("click", () => { G.sounds.select(); G.claim(key, b, done); });
  else b.disabled = true;
  return b;
}
function spot(adv, r, s, next) {
  const open = D.isOpen(adv, r, s), bits = D.starsAt(adv, r, s), now = !!next && next[0] === r && next[1] === s;
  const b = G.el("button", "adv-spot"+(open ? "" : " locked")+(now ? " now" : "")+(s === D.STAGES ? " boss" : ""),
    (now ? '<i class="adv-here"><svg viewBox="0 0 30 26" aria-hidden="true"><path d="M10 2H20V11H28L15 24L2 11H10Z"/></svg></i>' : "")+
    `<span class="adv-card"><span class="adv-face">${open ? face(D.foesOf(r, s)[0].art) : LOCK}</span></span><b class="adv-no">${s}</b>${s === D.STAGES ? G.Art.icon("crown") : ""}${open ? three(bits) : ""}`);
  b.style.setProperty("--r", ((r * 5 + s * 7) % 7 - 3)+"deg");
  b.setAttribute("aria-label", `스테이지 ${s}`);
  b.addEventListener("click", () => { if (open) { G.sounds.select(); sheet(r, s); } else shut(b); });
  return put(b, A.SPOTS[r][s - 1]);
}
let told = 0;
function shut(b) {
  G.sounds.invalid();
  if (b.animate && !still()) b.querySelector(".adv-card").animate([{ transform:"none" }, { transform:"translateX(-4px)" }, { transform:"translateX(4px)" }, { transform:"none" }], 180);
  if (Date.now() - told < 3500) return;
  told = Date.now();
  G.toast("앞 스테이지에서 먼저 이겨야 해요.");
}
/** From the card just won to the one it opened, a hop at a time; then the new card turns over. */
function walkOn(me, [r, s], next) {
  const land = me.parentNode, k = land.offsetWidth / A.W, to = A.standing(...next), over = [A.SPOTS[r][s - 1][0], A.SPOTS[r][s - 1][1] + 34], stops = s > 1 ? [A.standing(r, s), over, to] : [over, to], steps = [];
  stops.forEach(([x, y], i) => {
    const dx = (x - to[0]) * k, dy = (y - to[1]) * k;
    if (i) { const p = stops[i - 1]; steps.push({ transform:`translate(${(p[0] + x - 2 * to[0]) / 2 * k}px,${(p[1] + y - 2 * to[1]) / 2 * k - 26}px)`, easing:"ease-in" }); }
    steps.push({ transform:`translate(${dx}px,${dy}px)`, easing:"ease-out" });
  });
  me.animate(steps, { duration:760, delay:320, fill:"backwards" });
  const card = land.querySelector(".adv-spot.now");
  card.append(G.el("span", "adv-was", LOCK));
  card.classList.add("fresh");
  setTimeout(() => { if (card.isConnected && G.screenOpen("play")) G.sounds.reveal(); }, 900);
}

/* ---------------- a stage, looked at ---------------- */
function sheet(r, s) {
  const region = D.REGIONS[r - 1], foes = D.foesOf(r, s), bits = D.starsAt(progress(), r, s), boss = s === D.STAGES;
  G.modal(`<span class="adv-where">${region.name}</span><span>스테이지 ${s}</span>`,
    `<div class="adv-sheet r${r}"><div class="adv-foes n${foes.length}">${foes.map((f, i) => `<div class="adv-foe"><span class="adv-pic">${face(f.art)}</span><div>`+
      `<b>${person(f.art).name}</b>${boss && !i ? '<em class="adv-chief">대장</em>' : ""}${f.lines.map((x) => `<p>${x}</p>`).join("")}</div></div>`).join("")}</div>`+
    `<ul class="adv-goals">${D.STARS.map((x) => `<li class="${bits & x.bit ? "on" : ""}">${star(bits & x.bit)}<span>${x.name}</span></li>`).join("")}</ul></div>`,
    [{ label:"닫기" }, { label:"시작", primary:true, onClick:(b) => { b.disabled = true; G.sounds.select(); G.closeModal(); start(r, s); } }]);
  document.querySelector(".adv-sheet").closest(".modal-box").classList.add("adv-box");
}

/* ---------------- at the table ---------------- */
/** A boss wears the border of its own kind, and comes in as a whole set does. */
function dress(c) {
  const own = G.borders.some((b) => b.cls === "border-"+c.id);
  return own ? { border:"border-"+c.id, set:c.id } : c.art === "dr" ? { border:"border-dragon" } : null;
}
function start(r, s) {
  const region = D.REGIONS[r - 1], foes = D.foesOf(r, s), boss = s === D.STAGES;
  const seats = [G.mySeat(), ...foes.map((f, i) => { const c = person(f.art); return G.aiSeat(c, Object.assign({ prof:f.prof }, boss && !i ? dress(c) : null)); })];
  const g = G.Rules.newGame({ seed:G.newSeed(), seats, difficulty:foes[0].level }), first = g.turnOrder.indexOf(0), n = g.turnOrder.length;
  // Seats take turns without exception here, so turnSeq says which of my turns this is (or was the last).
  const myTurn = () => Math.max(0, Math.floor((G.state.turnSeq - first) / n) + 1);
  let got = null;
  const play = {
    kind:"adventure",
    intro:`<span class="adv-in"><span>${region.name}</span><b>스테이지 ${s}</b></span>`+
      foes.map((f) => `<span class="adv-in-foe">${G.Art.avatar(f.art)}<span>${f.lines.map((x) => `<small>${x}</small>`).join("")}</span></span>`).join(""),
    get rules() { return D.STARS.map((x) => `<b>별 1개</b>: ${x.name}`).concat(`<b>지금까지 내 턴</b>: ${myTurn()}번`); },
    note:(seat) => (boss && seat === 1 ? "대장" : ""),
    quitNote:"이번 판은 기록되지 않아요.",
    onEnd(outcome) {
      if (outcome !== "win") return;
      const t = G.state, five = G.Rules.straightCards(G.Rules.pileOf(t, 0), t.winnerStraight, G.Rules.rulesOf(t, 0)), turns = myTurn();
      const bits = 1 | (turns <= D.FAST_TURNS ? 2 : 0) | (five.every((c) => c && !c.isJoker) ? 4 : 0);
      got = Object.assign({ bits, turns }, record(r, s, bits));
    },
    result(look) {
      play.alone = look === "win";   // a win shows its stars instead of everybody's count
      return ending(look, r, s, got);
    },
    onQuit() { map({ at:[r, s] }); },
  };
  G.startTable(g, play);
}

/* ---------------- how it ended ---------------- */
function ending(look, r, s, got) {
  let used = false;
  const act = (label, run, primary) => ({ label, primary, onClick:() => { if (used) return; used = true; run(); } });
  const again = (primary) => act("다시 하기", () => start(r, s), primary);
  const toMap = (o, primary) => act("지도로", () => { G.leaveTable(); map(o); }, primary);
  if (look !== "win" || !got) return { acts:[again(true), toMap({ at:[r, s] })] };
  const next = after(r, s), from = got.had & 1 ? null : [r, s];
  setTimeout(() => arrive(r, got), 0);
  return {
    say:starsHTML(got)+(got.all ? `<span class="adv-done"><b><i>${D.REGIONS[r - 1].name}</i> <i>완료!</i></b></span>` : ""),
    acts:(next ? [act("다음 스테이지", () => { G.leaveTable(); map({ at:next, from, then:() => sheet(...next) }); }, true)] : [])
      .concat(next ? [again(), toMap({ at:from && next[0] === r ? next : [r, s], from })] : [toMap({ at:[r, s] }, true), again()]),
  };
}
/** The three stars: those of this win come flying, those of an earlier one are there already. */
function starsHTML({ bits, had, turns }) {
  let k = 0;
  return `<span class="adv-got"><b>내 턴 ${turns}번 만에 승리</b><span class="adv-three">${D.STARS.map((x) =>
    `<span class="${bits & x.bit ? "got" : had & x.bit ? "had" : ""}" style="--k:${bits & x.bit ? k++ : 0}"><i>${star(false)}${(bits | had) & x.bit ? star(true, "fly") : ""}</i><small>${x.name}</small></span>`).join("")}</span></span>`;
}
function arrive(r, got) {
  const box = document.querySelector("#win-reason .adv-got");
  if (!box) return;
  if (!still()) for (let i = 0; i < lit(got.bits); i++) setTimeout(() => { if (box.isConnected && G.screenOpen("win")) G.sounds.capture(); }, 1400 + i * 300);
  const done = box.parentNode.querySelector(".adv-done");
  if (!done || G.claimed("adv:"+r)) return;
  const draw = () => { const b = gift(r, progress()[r], () => { b.replaceWith(draw()); }); return b; };
  done.append(draw());
}
