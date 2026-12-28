// 스트레이트 도감: a stamp album of the 28 straights. The stamps live in straightPlays (G.plays().book).
let G, root = null;

const COLORS = ["PINK", "BLUE", "YELLOW", "GREEN"], STARTS = [1, 2, 3, 4, 5, 6, 7];
const INK = "#1A1423";
const ranksOf = (start, len = 5) => Array.from({ length: len }, (_, i) => G.rank(start + i));
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("low-power");
const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };

/* ---------------- drawings ---------------- */
const use = (id, attrs = "") => `<use href="#${id}"${attrs && " " + attrs}/>`;
const f1 = (n) => +n.toFixed(1);
const at = (r, deg, c = 32) => [f1(c + r * Math.cos(deg * Math.PI / 180)), f1(c + r * Math.sin(deg * Math.PI / 180))];
/** A round outline with n bumps (out > 0) or bites (out < 0). */
function scallop(n, r, out, turn = 0) {
  const p = Array.from({ length: n }, (_, i) => at(r, turn + i * 360 / n)), half = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 2, q = f1(half * Math.abs(out));
  return `M${p[0].join(" ")}` + p.map((_, i) => `A${q} ${q} 0 0 ${out > 0 ? 1 : 0} ${p[(i + 1) % n].join(" ")}`).join("") + "Z";
}
const teeth = (n, r, dip) => "M" + Array.from({ length: n * 2 }, (_, i) => at(i % 2 ? r - dip : r, i * 180 / n).join(" ")).join("L") + "Z";
// Every colour has a stamp of its own shape, so they differ without the colour too.
const RIM = {
  PINK: scallop(11, 25.5, 1.02, 8), BLUE: scallop(20, 29.5, -1.15), YELLOW: teeth(18, 30, 4.4),
  GREEN: "M24.5 4.5H39.5L59.5 24.5V39.5L39.5 59.5H24.5L4.5 39.5V24.5Z"
};
const IN = { PINK: [19.5, 25], BLUE: [21.5, 26], YELLOW: [20.5, 26], GREEN: [21, 25] };   // the ring's radius, the shape's size
const pip = (color, size, attrs, c = 32) => use("b-" + G.Art.SUITS[color].pip, `x="${f1(c - size / 2)}" y="${f1(c - size / 2 + (color === "YELLOW" ? -.8 : 0))}" width="${size}" height="${size}" ${attrs}`);

// Spots the ink missed: rubber never prints evenly.
const SPOTS = "M22.6 42.3L23.3 43.7L21.8 43.4ZM20.9 51.1L20.3 51.2L20.1 50.6L20.5 50.1L20.9 50.5ZM27.4 49.2L25.9 49.2L26.7 47.6ZM12.5 42.6L13.8 41.9L14.1 43.3L13 44ZM14 33.5L15.5 32.5L15.7 34.1ZM7.4 41.6L8.8 41.9L8.7 43.3L7 42.9ZM8.4 36.5L7.8 35.1L8.7 34.4L9.4 35.4ZM27.2 47.9L26.2 48.3L25.8 47.3L26.9 47ZM3.8 26.1L2.8 25.9L3.6 25.4ZM11 41.5L12.1 42.1L11 42.8ZM5.6 27.3L5.7 26.2L6.6 26.5L6.7 27.3ZM13.4 40.5L12.1 41.2L11.1 40.8L11.4 39.4L12.7 39.4ZM20.3 38.6L21 39L20.7 39.6L19.9 39.3ZM14.3 31.8L15.3 32.5L14.2 33.4ZM21.6 42.9L22.1 44.6L20.6 44.3ZM29.1 48.5L29.7 48.3L30.4 48.8L29.8 49.4L29.2 49.3ZM10.7 23.4L10.6 22.8L10.8 22.5L11.4 22.7L11.2 23.1ZM9.1 23.5L8.8 24.2L8.1 24.7L7.8 23.8L8.1 23ZM17 47.5L17.4 48.1L16.3 48ZM19.8 30.1L19.2 29.8L19.2 29.2L20 29L20.5 29.7ZM10.8 26.3L11.4 25.3L12.3 25.8L12.5 26.5L11.6 27.1ZM14.2 41.5L13.5 42.2L12.9 41.6L13.1 40.6L14.3 40.4ZM23.6 47.2L24.2 46.1L25.3 47.1L24.4 47.9ZM17.3 44.8L16.5 44.4L16.9 43.5L17.6 43.6L18 44.2ZM18.2 57.9L17.1 58L17.4 56.9L18.3 57.2ZM19.8 44.8L19.3 45.3L18.3 45.2L18.4 44.4L19.4 44.2ZM15.4 31.2L15.6 32L14.9 32.3L14.7 31.6ZM17.6 30.4L17.2 32.2L16.1 32L16.1 30.5ZM6.5 43.9L5.2 44.1L5.7 43ZM10.8 38L11.2 37.4L11.7 37.8L11.3 38.3ZM7.3 47.9L7.4 47.3L8 47L8.2 47.7L7.9 48.2ZM18.6 43.9L17.8 44.1L17.9 43.4ZM6.2 47.1L5.5 46.5L5.8 45.4L6.9 46L7.3 46.8ZM23.5 41.2L22.8 40.6L23.7 40.1L24.4 40.7ZM25.6 51.7L25.9 52.1L25.6 52.5L25.2 52.3L25.2 51.9ZM42.3 10.9L43.1 11.2L42.7 12L41.8 11.5ZM49.9 18.4L48.7 18.4L49.5 17.6ZM51.2 34.2L50.6 34.7L50.1 34.2L50.6 33.8ZM43.2 38.3L42.2 37.4L43.7 37.2ZM52.5 38.5L52.1 38.5L52 38.1L52.3 37.7L52.7 38ZM27.2 49.2L27.8 49.7L27.4 50.3L26.9 49.9ZM62.2 31.3L61.5 31.3L61.8 30.4ZM30.7 40.3L30.7 40.9L30.1 40.9L30.1 40.3ZM21.5 55.6L21.8 56.1L21.4 56.2L21.2 55.8ZM19.8 23.9L20.1 24.4L19.4 24.9L19.1 24ZM35.7 6.7L36.2 7.8L35 7.6ZM30.5 14.5L30.9 15.4L30.2 15.9L29.6 15.6L29.6 14.8ZM33.5 50L32.4 49.6L33.5 48.8ZM48.8 32L48.5 31.5L49.2 31.4ZM58.2 35.4L58.6 35L59.2 35.2L59.1 35.7L58.5 35.8ZM30 44.2L30.1 43.5L30.9 43.5L30.8 44.5ZM24.7 31.9L24.9 32.6L24.4 33.4L23.3 33L23.6 31.9ZM13.5 37.5L13.2 37L13.7 36.9ZM29.5 23.6L29.6 23.9L29.1 24.2L28.9 23.8L29.1 23.5ZM13 28.7L13.4 28.7L13.3 29.1L12.8 29.1ZM32.7 39L32.6 38.4L33.2 38.3L33.3 39.1ZM38.3 48.4L37.6 48.5L37.5 47.9L38.2 47.6ZM38.6 34.4L37.9 35L37.5 33.9L38.4 33.7ZM43 59L42.6 57.7L43.7 58ZM46.6 39.5L46.8 40.5L45.7 40.3L45.3 39.7L45.9 39.2Z";
const SCUFF = "M5 43C11 41 13 47 19 50S28 58 33 58M43 6C48 9 53 13 56 19";

function drawStamps() {
  const S = G.Art.SUITS;
  return COLORS.map((c) => {
    const [ring, size] = IN[c], ink = c === "YELLOW" ? "#E88F00" : S[c].base;
    return `<mask id="bk-m-${c}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><path d="${RIM[c]}" fill="#fff"/>` +
      `<circle cx="32" cy="32" r="${ring}" fill="none" stroke="#000" stroke-width="2.2"/>${pip(c, size, 'fill="#000"')}` +
      `<path d="${SPOTS}" fill="#000"/><path d="${SCUFF}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1.1" stroke-dasharray="3 2.5 1 3.5 5 2"/>` +
      `<rect width="64" height="64" fill="url(#bk-r-pale)"/></mask>` +
      `<symbol id="bk-s-${c}" viewBox="0 0 64 64" overflow="visible"><rect width="64" height="64" fill="${ink}" mask="url(#bk-m-${c})"/></symbol>` +
      // the empty place
      `<symbol id="bk-e-${c}" viewBox="0 0 64 64" overflow="visible"><path d="${RIM[c]}" fill="#fff" fill-opacity=".55" stroke="${S[c].deep}" stroke-opacity=".34" stroke-width="1.7"/><circle cx="32" cy="32" r="${ring}" fill="none" stroke="${S[c].deep}" stroke-opacity=".3" stroke-width="1.4" stroke-dasharray="3 3"/>${pip(c, size - 2, `fill="${S[c].deep}" fill-opacity=".26"`)}</symbol>` +
      // gold: a seal with an ink line, the colour's shape set into it
      `<symbol id="bk-g-${c}" viewBox="0 0 64 64" overflow="visible"><g stroke-linejoin="round" stroke-linecap="round">` +
      `<path d="${GOLD_RIM}" fill="${INK}" transform="translate(2.2 2.2)"/><path d="${GOLD_RIM}" fill="#FFC21A"/>` +
      `<g clip-path="url(#bk-c-gold)"><path d="M64 14V64H8Z" fill="#F2A900"/><path d="M-2 30L30 -2H42L-2 42ZM-2 48L48 -2H52L-2 52Z" fill="#FFF3B8"/></g>` +
      `<path d="${GOLD_RIM}" fill="none" stroke="${INK}" stroke-width="2.4"/>` +
      `<circle cx="32" cy="32" r="20" fill="#FFE98A" stroke="#B87400" stroke-width="2"/><path d="M17 36A15.5 15.5 0 0 1 36 17" fill="none" stroke="#fff" stroke-width="2.2"/>` +
      pip(c, 23, `fill="${S[c].base}" stroke="${INK}" stroke-width="4"`) +
      `<path d="${GLINT(53, 9, 8)}${GLINT(8, 52, 5.5)}" fill="#fff" stroke="${INK}" stroke-width="1.6"/></g></symbol>`;
  }).join("") + `<radialGradient id="bk-r-pale" gradientUnits="userSpaceOnUse" cx="4" cy="58" r="42"><stop offset=".2" stop-opacity=".5"/><stop offset="1" stop-opacity="0"/></radialGradient><clipPath id="bk-c-gold"><path d="${GOLD_RIM}"/></clipPath>`;
}
const GOLD_RIM = scallop(14, 26.5, 1.05, 4);
const GLINT = (x, y, r) => { const q = f1(r * .17); return `M${x} ${f1(y - r)}Q${f1(x + q)} ${f1(y - q)} ${x + r} ${y}Q${f1(x + q)} ${f1(y + q)} ${x} ${f1(y + r)}Q${f1(x - q)} ${f1(y + q)} ${f1(x - r)} ${y}Q${f1(x - q)} ${f1(y - q)} ${x} ${f1(y - r)}Z`; };
/** state: 0 the empty place, 1 the stamp, 2 the gold one. */
const mark = (color, state) => `<svg class="bk-mark" viewBox="0 0 64 64" aria-hidden="true">${use("bk-" + "esg"[state] + "-" + color)}</svg>`;


/** The same on a slip of paper of its own: ink needs paper under it, whatever the theme. */
const slip = (color, state, turn = 0) => `<span class="bk-slip s${state}" style="--r:${turn}deg">${mark(color, state)}</span>`;

export function init(g) {
  G = g;
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${drawStamps()}</defs></svg>`);
}

/* ---------------- the screen ---------------- */
export function open() {
  root = G.el("div", "bk-page-host");
  G.screen({ title: "도감", cls: "bk", back: () => G.go("start") }).append(root);
  draw(true);
}
/** first: the screen was just opened (new stamps come down once). */
function draw(first) {
  if (!root || !root.isConnected) return;
  const y = root.scrollTop;
  drawBook(first);
  if (!first) root.scrollTop = y;
}

/* ---------------- 도감 ---------------- */
// What the book held when it was last looked at, on this device: what came since is stamped before one's eyes.
const SEEN = "straightBookSeen";
const rowOf = (book, color) => { const r = book && book[color]; return STARTS.map((_, i) => (r && (r[i] === 1 || r[i] === 2) ? r[i] : 0)); };
const turnOf = (color, start) => (COLORS.indexOf(color) * 7 + start) * 37 % 23 - 11;   // no two stand alike

function drawBook(first) {
  const book = G.plays().book || {}, seen = read(SEEN) || {}, fresh = [], rewards = Object.fromEntries(G.bookRewards().map((r) => [r.key, r]));
  const have = G.bookCount(1), gold = G.bookCount(2);
  root.innerHTML = `<div class="bk-sum"><span>${slip("PINK", 1, -8)}<em>도장</em><b>${have}<i>/28</i></b></span><span>${slip("YELLOW", 2)}<em>금 도장</em><b>${gold}<i>/28</i></b></span></div>` +
    (have ? "" : '<p class="bk-tip">게임에서 이기면 완성한 스트레이트의 도장이 찍힙니다.</p>');
  COLORS.forEach((color) => {
    const row = rowOf(book, color), was = rowOf(seen, color), page = G.el("section", "bk-page"), r = rewards["book:" + color];
    page.style.setProperty("--c", G.Art.SUITS[color].base);
    page.style.setProperty("--d", G.Art.SUITS[color].deep);
    page.innerHTML = `<h2><svg class="bk-suit" viewBox="0 0 24 24" aria-hidden="true">${use("b-s-" + G.Art.SUITS[color].pip)}</svg><span>${G.colorName(color)}</span><b>${r.have}/7</b></h2><div class="bk-grid"></div>`;
    const grid = page.lastElementChild;
    STARTS.forEach((start, i) => {
      const b = G.el("button", "bk-cell s" + row[i], `${mark(color, row[i])}<span class="bk-nums" translate="no">${ranksOf(start).map((x) => `<i>${x}</i>`).join("")}</span>`);
      b.style.setProperty("--r", (row[i] ? turnOf(color, start) : 0) + "deg");
      b.setAttribute("aria-label", `${G.colorName(color)} ${ranksOf(start).join("-")}`);
      b.addEventListener("click", () => { G.sounds.select(); tell(color, start, row[i]); });
      if (first && row[i] > was[i]) fresh.push(b);
      grid.append(b);
    });
    grid.append(rewardButton(r));
    root.append(page);
  });
  root.append(lastPage(rewards["book:all"], have, gold));
  if (first) {
    if (fresh.length && !still()) fresh.forEach((b, i) => { b.classList.add("fresh"); b.style.setProperty("--n", Math.min(i, 9)); });
    write(SEEN, book);
    const go = root.querySelector(".bk-gift.ready") || fresh[0];
    if (go) go.closest(".bk-page").scrollIntoView({ block: "nearest" });
  }
}
function rewardButton(r) {
  const b = G.el("button", "bk-gift" + (r.taken ? " taken" : r.ready ? " ready" : ""), `<span>${G.COIN_SVG}<b>${r.coins}</b></span><em>${r.taken ? "받음" : r.ready ? "받기" : `${r.have}/${r.need}`}</em>`);
  if (r.ready) b.addEventListener("click", () => { G.sounds.select(); G.claim(r.key, b, () => { draw(); G.refreshBadges(); }); });
  else b.disabled = true;
  return b;
}
/** What the whole book earns: a title and coins for 28 stamps, a border for 28 gold ones. */
function lastPage(r, have, gold) {
  const page = G.el("section", "bk-page last"), me = G.mySeat(), name = String(me.name || "").replace(/ \(나\)$/, "").replace(/[<>&"'`]/g, "");
  const goal = (label, n, kind, prize) => `<div class="bk-goal"><p><b>${label}</b><small>${n >= 28 ? G.Art.icon("check") : ""}${n}/28</small></p><div class="ms-bar"><i style="transform:scaleX(${f1(n / 28 * 100) / 100})"></i></div>` +
    `<div class="bk-prize"><div><span class="bk-kind">${kind}</span>${prize}</div></div></div>`;
  page.innerHTML = `<h2>${G.Art.icon("trophy")}<span>28칸 완성 보상</span></h2>` + goal("도장 28칸", have, "칭호", '<b class="bk-title">도장 깨기</b>') +
    goal("금 도장 28개", gold, "테두리", G.tag({ name, avatar: me.avatar, border: "border-goldstamp" }));
  page.querySelector(".bk-prize").append(rewardButton(r));
  return page;
}
function tell(color, start, state) {
  const cards = ranksOf(start).map((_, i) => ({ color, value: start + i === 1 ? G.Rules.ACE : start + i }));
  const say = state === 2 ? ["조커와 프리즘 없이 완성한 금 도장입니다."]
    : state ? ["조커와 프리즘 없이 완성하면 금 도장으로 바뀝니다."]
      : ["이 스트레이트로 이기면 도장이 찍힙니다.", "조커와 프리즘 없이 완성하면 금 도장입니다."];
  G.modal(`${G.colorName(color)} ${ranksOf(start).join("-")}`, `<div class="bk-tell"><div class="bk-row"></div>${slip(color, state, state ? turnOf(color, start) : 0)}${say.map((x) => `<p>${x}</p>`).join("")}</div>`, [{ label: "닫기", primary: true }]);
  const row = document.querySelector(".bk-tell .bk-row");
  cards.forEach((c) => row.append(G.card(c)));
}

/* ---------------- the result screen ---------------- */
/** What this win stamped. news: the places that are new, or turned gold. */
export function onWin(host, news) {
  host.innerHTML = `<div class="bk-win"><div class="bk-news">${news.map((s) => slip(s.color, s.gold ? 2 : 1, turnOf(s.color, s.start))).join("")}` +
    `<p><b>${news.every((s) => s.gold) ? "도감에 금 도장" : "도감에 새 도장"}</b><small>${G.colorName(news[0].color)} ${news.map((s) => `<i>${G.rank(s.start)}-${G.rank(s.start + 4)}</i>`).join(" · ")}</small></p></div></div>`;
  host.classList.remove("hidden");
}
