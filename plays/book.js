// 스트레이트 도감: a stamp album of the 28 straights, and 명장면: picture cards of won games.
// The stamps live in straightPlays (G.plays().book); the picture cards only on this device.
let G, root = null, tab = "book";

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

/* The picture cards are drawn on 300 x 420: a frame, a scene in its window (15, 15, 270 x 302), a
   paper plate below. One scene a colour and one for a straight of many colours. */
const shape = (name, x, y, size, fill, turn = 0, line = 2) => `<g transform="translate(${x} ${y}) rotate(${turn})">${use("b-" + name, `x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" fill="${fill}" stroke="${INK}" stroke-width="${f1(line * 48 / size)}"`)}</g>`;
const inked = (d, fill, w = 2) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
const flower = (x, y, size, fill, turn) => shape("flower", x, y, size, fill, turn) + `<circle cx="${x}" cy="${y}" r="${f1(size * .15)}" fill="#FFE27A" stroke="${INK}" stroke-width="1.8"/>`;
const leaf = (x, y, size, fill, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${shape("leaf", 0, 0, size, fill)}<path d="M${f1(-size * .42)} ${f1(size * .42)}L${f1(size * .18)} ${f1(-size * .18)}" stroke="${INK}" stroke-width="1.8" fill="none"/></g>`;
const petal = (x, y, turn, fill, k = 1) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" d="M0-7C6-6 7 3 0 8C-7 3-6-6 0-7Z" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`;
const CLOUD = "M-34 14C-46 14-46-3-33-3C-33-16-15-19-10-9C-5-20 14-18 14-5C26-10 36 0 30 8C32 13 28 14 24 14Z";
const cloud = (x, y, k, shade) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="${CLOUD}" fill="#fff" stroke="${INK}" stroke-width="${f1(2 / k)}"/><path d="M-38 11C-28 12-6 8 4 10S26 6 29 9C30 12 28 12.8 24 12.8H-34C-36 12.8-37 12-38 11Z" fill="${shade}"/></g>`;
const sky = (base, block, halo) => `<path d="M0 0H300V330H0Z" fill="${base}"/><path d="M0 0H216L0 262Z" fill="${block}"/><path d="M0 0H216L0 262Z" fill="url(#bk-dots)" opacity=".5"/><circle cx="150" cy="134" r="106" fill="${halo}"/>`;
const wave = (y, n, up) => { const w = 300 / n; return `M0 ${y}` + Array.from({ length: n }, () => `q${f1(w * .3)} ${up} ${f1(w * .56)} ${f1(up * .16)}q${f1(w * .1)} ${f1(-up * .52)} ${f1(w * .44)} ${f1(-up * .16)}`).join("") + "V330H0Z"; };

const SCENES = {
  PINK: () => sky("#FFDDEA", "#FFB3D0", "#FFF4F8") +
    inked("M-4 246C60 212 118 236 164 224S252 200 304 226V340H-4Z", "#FF9CC6") + inked("M-4 286C70 258 170 288 304 258V340H-4Z", "#FF6FA8") +
    flower(30, 214, 62, "#FF4F93", -10) + flower(64, 262, 44, "#FFF", 14) + flower(276, 204, 56, "#FFF", 8) + flower(246, 258, 42, "#FF4F93", -14) + flower(20, 282, 46, "#FFC21A", 20) + flower(284, 278, 50, "#FFC21A", 0) +
    petal(52, 60, 40, "#FF8AB8") + petal(92, 34, -30, "#FFF", .8) + petal(246, 48, 70, "#FF8AB8", 1.1) + petal(218, 92, 20, "#FFF", .8) + petal(38, 132, -50, "#FFF", .9) + petal(268, 128, -20, "#FF8AB8", .9),
  BLUE: () => sky("#D6EFFF", "#A6DAFF", "#F1FAFF") + cloud(54, 62, .9, "#CFE4F7") + cloud(252, 92, .75, "#CFE4F7") +
    inked(wave(236, 4, -42), "#8FD3FF") + inked(wave(264, 3, -46), "#4C95FF") + `<path d="${wave(272, 3, -46).replace("V330H0Z", "")}" fill="none" stroke="#fff" stroke-width="3.4"/>` + inked(wave(296, 5, -26), "#1557D6") +
    shape("drop", 36, 186, 30, "#2D7BFF", -24) + shape("drop", 62, 152, 17, "#7CC8FF", -10) + shape("drop", 268, 176, 34, "#2D7BFF", 20) + shape("drop", 240, 146, 18, "#7CC8FF", 14) + shape("drop", 278, 134, 14, "#FFF", 26) +
    [[30, 118, 7], [274, 46, 9], [222, 34, 5], [104, 38, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`).join(""),
  YELLOW: () => sky("#FFF1B8", "#FFD84A", "#FFFCEA") +
    `<path d="M190 22L262 46M182 38L246 60M200 8L250 24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` + shape("star", 266, 56, 42, "#FFC21A", 16) +
    shape("star", 40, 70, 50, "#FFC21A", -16) + shape("star", 86, 36, 20, "#FFF", 10) + shape("star", 30, 134, 22, "#FFF", 20) + shape("star", 272, 124, 24, "#FF8A1F", -12) + shape("star", 34, 200, 34, "#FF8A1F", 12) + shape("star", 268, 190, 40, "#FFC21A", -8) +
    cloud(40, 262, 1.5, "#FFE3A0") + cloud(262, 258, 1.5, "#FFE3A0") + cloud(150, 288, 1.9, "#FFE3A0") + cloud(20, 306, 1.4, "#FFE3A0") + cloud(286, 304, 1.4, "#FFE3A0"),
  GREEN: () => sky("#E2F7DF", "#A9E5B4", "#F6FFF3") + cloud(236, 50, .8, "#CDEBD0") +
    inked("M-4 240C50 206 100 226 150 214S250 212 304 190V340H-4Z", "#8ADFA8") + inked("M-4 274C80 246 190 290 304 246V340H-4Z", "#17B26A") +
    leaf(26, 226, 66, "#0B8A4E", -34) + leaf(62, 252, 52, "#6CCB4A", 6) + leaf(18, 272, 54, "#17B26A", -4) + leaf(276, 212, 68, "#0B8A4E", -58) + leaf(242, 254, 50, "#6CCB4A", -96) + leaf(286, 268, 54, "#17B26A", -84) +
    leaf(48, 66, 26, "#17B26A", 30) + leaf(90, 32, 17, "#6CCB4A", -40) + leaf(262, 118, 22, "#17B26A", 80) + leaf(34, 140, 19, "#6CCB4A", 100),
  MANY: () => sky("#E4F1FF", "#BFDDFF", "#E4F1FF") +
    [["#FF4F93", 132], ["#FFC21A", 114], ["#17B26A", 96], ["#2D7BFF", 78]].map(([c, r], i) => `<circle cx="150" cy="196" r="${r}" fill="${c}" stroke="${INK}" stroke-width="${i ? 1.8 : 2.4}"/>`).join("") + `<circle cx="150" cy="196" r="60" fill="#F4FAFF" stroke="${INK}" stroke-width="1.8"/>` +
    `<path d="M0 244H300V330H0Z" fill="#CFE4FF"/>` + cloud(34, 236, 1.45, "#D6E6FA") + cloud(268, 236, 1.45, "#D6E6FA") + cloud(150, 284, 2.1, "#D6E6FA") + cloud(30, 296, 1.6, "#D6E6FA") + cloud(276, 294, 1.6, "#D6E6FA") +
    shape("flower", 36, 54, 28, "#FF4F93", -12) + shape("star", 262, 44, 30, "#FFC21A", 12) + shape("drop", 22, 124, 18, "#2D7BFF", -14) + shape("leaf", 280, 116, 22, "#17B26A", 10)
};
const FRAMES = { PINK: ["#FF4F93", "#D92E73"], BLUE: ["#2D7BFF", "#1557D6"], YELLOW: ["#FFC21A", "#E89A00"], GREEN: ["#17B26A", "#0B8A4E"], MANY: ["#fff", "#fff"] };
const OUT = "M14 1H286A13 13 0 0 1 299 14V406A13 13 0 0 1 286 419H14A13 13 0 0 1 1 406V14A13 13 0 0 1 14 1Z", PLATE = "M15 317H285V397A8 8 0 0 1 277 405H23A8 8 0 0 1 15 397Z";
const pipOf = (c) => (c === "MANY" ? "star" : G.Art.SUITS[c].pip);

function drawFrame(c) {
  const [base, deep] = FRAMES[c], p = pipOf(c);
  const skin = c === "MANY"
    ? COLORS.map((x, i) => `<path d="${["M0 0H300L0 240Z", "M300 0V210L60 0Z", "M0 420V180L240 420Z", "M300 420H60L300 180Z"][i]}" fill="${FRAMES[x][0]}"/>`).join("") + `<path d="M300 0L0 240M60 0L300 210M0 180L240 420M60 420L300 180" stroke="#fff" stroke-width="3"/>`
    : `<pattern id="bk-w-${c}" patternUnits="userSpaceOnUse" width="16" height="16" patternTransform="translate(3 -4.5) rotate(45)">${use("b-" + p, `x="3.5" y="3.5" width="9" height="9" fill="${deep}"`)}</pattern><path d="${OUT}" fill="${base}"/><path d="${OUT}" fill="url(#bk-w-${c})"/>`;
  return `<symbol id="bk-f-${c}" viewBox="0 0 300 420" overflow="visible"><path d="${OUT}" fill="${INK}" transform="translate(3 3)"/><g clip-path="url(#bk-c-out)">${skin}</g><path d="${OUT}" fill="none" stroke="${INK}" stroke-width="2.2"/>` +
    `<rect x="11.5" y="11.5" width="277" height="397" rx="9" fill="none" stroke="#fff" stroke-width="3.5"/></symbol>`;
}
// Gold foil with a beaded edge, whatever the colour.
function drawGold() {
  let beads = "";
  for (let i = 1; i < 14; i++) beads += `M${f1(14 + i * 19.45)} 7.5h.01M${f1(14 + i * 19.45)} 412.5h.01`;
  for (let i = 1; i < 20; i++) beads += `M7.5 ${f1(14 + i * 19.6)}h.01M292.5 ${f1(14 + i * 19.6)}h.01`;
  return `<symbol id="bk-f-gold" viewBox="0 0 300 420" overflow="visible"><path d="${OUT}" fill="${INK}" transform="translate(3 3)"/><g clip-path="url(#bk-c-out)"><path d="${OUT}" fill="#FFC21A"/>` +
    `<path d="M-20 130L150-40H214L-20 194ZM-20 330L340-30H356L-20 346ZM60 440L340 160V236L136 440ZM170 440L340 270V286L186 440Z" fill="#FFE98A"/><path d="M-20 220L220-20H246L-20 246ZM-20 420L340 60V96L0 436ZM230 440L340 330V420L320 440Z" fill="#F2A900"/></g>` +
    `<path d="${beads}" stroke="#9A5F00" stroke-width="6.4" stroke-linecap="round"/><path d="${beads}" stroke="#FFF3B8" stroke-width="3.8" stroke-linecap="round"/><path d="${OUT}" fill="none" stroke="${INK}" stroke-width="2.2"/></symbol>`;
}
// What lies over the picture: the colour's stickers, or three gold stars on the top edge.
function drawTrim(c, gold) {
  const st = (name, x, y, s, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${use("b-s-" + name, `x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}"`)}</g>`;
  const names = c === "MANY" ? ["flower", "leaf"] : [pipOf(c), pipOf(c)];
  const star = (x, y, s, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${use("b-star", `x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" fill="#FFC21A" stroke="${INK}" stroke-width="${f1(100 / s)}"`)}<path d="M0 ${f1(-s * .3)}L${f1(-s * .1)} ${f1(-s * .1)}L${f1(-s * .32)} ${f1(-s * .07)}" fill="none" stroke="#FFF3B8" stroke-width="${f1(s * .07)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `<symbol id="bk-t-${c}${gold ? "-g" : ""}" viewBox="0 0 300 420" overflow="visible">` + (gold
    ? star(112, 11, 27, -14) + star(188, 11, 27, 14) + star(150, 7, 42, 0)
    : st(names[0], 22, 25, 40, -14) + st(names[1], 279, 304, 30, 16)) + "</symbol>";
}
function drawMoments() {
  const all = Object.keys(SCENES);
  return `<pattern id="bk-dots" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="1.7" fill="#fff"/></pattern>` +
    `<clipPath id="bk-c-out"><path d="${OUT}"/></clipPath><clipPath id="bk-c-win"><rect x="15" y="15" width="270" height="302" rx="7"/></clipPath>` +
    all.map((c) => `<symbol id="bk-p-${c}" viewBox="0 0 300 420" overflow="visible"><path d="${PLATE}" fill="#FFFDF6"/><g clip-path="url(#bk-c-win)" stroke-linejoin="round" stroke-linecap="round">${SCENES[c]()}</g><path d="${PLATE}" fill="none" stroke="${INK}" stroke-width="2.2"/><rect x="15" y="15" width="270" height="302" rx="7" fill="none" stroke="${INK}" stroke-width="2.2"/></symbol>` +
      drawFrame(c) + drawTrim(c, false) + drawTrim(c, true)).join("") + drawGold();
}
const layer = (cls, id) => `<svg class="${cls}" viewBox="0 0 300 420" aria-hidden="true">${use(id)}</svg>`;

export function init(g) {
  G = g;
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${drawStamps()}${drawMoments()}</defs></svg>`);
}

/* ---------------- 명장면: the records ---------------- */
// { at, cards:[{ color, value, isPrism, isJoker }], color, gold, avatar, pattern:{ id, grade }, border, title, name, place, floor }
// Everything is an id or a number, looked up again when it is drawn. Newest first.
const KEY = "straightMoments", MAX = 60;
const PLACES = { solo: "혼자하기", weekly: "주간 이벤트", ability: "능력 대결", online: "온라인", team: "2:2 팀전", cup: "친구 대회", daily: "챌린지", tower: "탑 오르기", adventure: "모험" };
const artOf = (html) => (/#b-av-([a-z]+)/.exec(html || "") || [])[1] || "";
const plainName = (name) => String(name || "").replace(/ \(나\)$/, "").replace(/[<>&"'`\u0000-\u001f\u2028\u2029]/g, "").trim().slice(0, 20);

function cleanCard(c) {
  if (!c || typeof c !== "object") return null;
  if (c.isJoker) return { color: null, value: null, isPrism: false, isJoker: true };
  if (!Number.isInteger(c.value) || c.value < 2 || c.value > 11) return null;
  if (c.isPrism) return { color: null, value: c.value, isPrism: true, isJoker: false };
  return COLORS.includes(c.color) ? { color: c.color, value: c.value, isPrism: false, isJoker: false } : null;
}
/** One record as it may be drawn, or null when it cannot be. */
function clean(m) {
  if (!m || typeof m !== "object" || !Array.isArray(m.cards)) return null;
  const cards = m.cards.map(cleanCard), n = cards.length;
  if ((n !== 5 && n !== 6) || cards.includes(null) || !G.avatars.some((a) => a.art === m.avatar) || !(m.at > 0 && m.at < 8e15)) return null;
  const p = m.pattern || {}, pat = G.patterns.some((x) => x.id === p.id) ? { id: p.id, grade: /^(paid|gm|event)$/.test(p.grade) ? p.grade : "" } : null;
  return {
    at: Math.floor(m.at), cards, color: COLORS.includes(m.color) ? m.color : null, gold: m.gold === true, avatar: m.avatar, pattern: pat,
    border: G.borders.some((b) => b.cls === m.border) ? m.border : "border-basic", title: G.titles.some((t) => t.id === m.title) ? m.title : "",
    name: plainName(typeof m.name === "string" ? m.name : ""), place: Object.hasOwn(PLACES, m.place) ? m.place : "solo", floor: Number.isInteger(m.floor) && m.floor > 0 && m.floor < 1000 ? m.floor : 0
  };
}
const moments = () => { const l = read(KEY); return Array.isArray(l) ? l.map(clean).filter(Boolean).sort((a, b) => b.at - a.at) : []; };

/** What was being played on the table that has just been won. */
function placeNow() {
  const s = G.state, kind = s.play && s.play.kind;
  if (kind) return { place: Object.hasOwn(PLACES, kind) ? kind : "solo", floor: Number.isInteger(s.play.floor) ? s.play.floor : 0 };
  return { place: s.daily ? "daily" : s.mpRoomCode ? (s.cup ? "cup" : s.team ? "team" : "online") : s.team ? "team" : s.players.some((p) => p.ab) ? "ability" : s.variant ? "weekly" : "solo", floor: 0 };
}
const placeText = (m) => (m.place === "tower" && m.floor ? `탑 ${m.floor}층` : PLACES[m.place]);
const dateText = (ms) => { const d = new Date(ms), two = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`; };

/** Keeps a record; asks first when the album is full. → true when it was kept. */
async function keep(m) {
  let list = moments();
  if (list.length >= MAX) {
    if (!await G.ask({ title: "앨범이 가득 찼습니다", body: "가장 오래된 명장면 1장을 지우고 저장할까요?", ok: "저장" })) return false;
    list = moments().slice(0, MAX - 1);
  }
  if (list[0] && m.at <= list[0].at) m.at = list[0].at + 1;   // `at` is also its name
  if (write(KEY, [m, ...list])) return true;
  G.toast("저장하지 못했습니다. 기기의 저장 공간을 확인해 주세요.");
  return false;
}

/** The picture card. big: with the name tag and a moving avatar. */
function momentHTML(m, big) {
  const c = m.color || "MANY", n = m.cards.length, still = G.Art.fit(m.avatar, G.Art.avatar(m.avatar)), title = G.titles.find((t) => t.id === m.title);
  const cards = m.cards.map((x, i) => `<span class="card" style="--i:${f1(i - (n - 1) / 2)}">${G.Art.face(x, G.rank(x.value), m.pattern)}</span>`).join("");
  return `<span class="mo${m.gold ? " gold" : ""}${big ? " big" : ""}${n === 6 ? " six" : ""}">${layer("mo-l", "bk-f-" + (m.gold ? "gold" : c))}${m.gold ? '<i class="mo-shine"></i>' : ""}${layer("mo-l", "bk-p-" + c)}` +
    `<span class="mo-av">${big ? G.avatarLive(G.Art.avatar(m.avatar)) : still}</span><span class="mo-five">${cards}</span>${layer("mo-l", "bk-t-" + c + (m.gold ? "-g" : ""))}` +
    (big ? `<span class="mo-tag">${G.tag({ name: m.name, title: title ? title.name : "", border: m.border, avatar: G.Art.avatar(m.avatar) })}</span>` : "") +
    `<span class="mo-cap"><b>${placeText(m)}</b><time>${dateText(m.at)}</time></span>${m.color ? `<span class="mo-mark">${mark(m.color, m.gold ? 2 : 1)}</span>` : ""}</span>`;
}

/* ---------------- the screen ---------------- */
export function open() {
  const body = G.screen({ title: "도감", cls: "bk", back: () => G.go("start") });
  tab = "book";
  body.innerHTML = '<div class="coll-tabs bk-tabs" role="tablist"></div><div class="bk-page-host"></div>';
  root = body.lastElementChild;
  const tabs = body.firstElementChild;
  [["book", "도감"], ["moments", "명장면"]].forEach(([id, label]) => {
    const b = G.el("button", "btn coll-tab", label);
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => { if (tab === id) return; tab = id; G.sounds.select(); show(tabs); });
    tabs.append(b);
  });
  show(tabs);
}
function show(tabs) {
  [...tabs.children].forEach((b, i) => { const on = (i === 0) === (tab === "book"); b.classList.toggle("primary", on); b.setAttribute("aria-selected", on); });
  root.scrollTop = 0;
  draw(true);
}
/** first: the tab was just opened (new stamps come down once). */
function draw(first) {
  if (!root || !root.isConnected) return;
  const y = root.scrollTop;
  root.className = "bk-page-host " + tab;
  if (tab === "book") drawBook(first); else drawAlbum();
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
  const page = G.el("section", "bk-page last"), me = G.mySeat();
  const goal = (label, n, kind, prize) => `<div class="bk-goal"><p><b>${label}</b><small>${n >= 28 ? G.Art.icon("check") : ""}${n}/28</small></p><div class="ms-bar"><i style="transform:scaleX(${f1(n / 28 * 100) / 100})"></i></div>` +
    `<div class="bk-prize"><div><span class="bk-kind">${kind}</span>${prize}</div></div></div>`;
  page.innerHTML = `<h2>${G.Art.icon("trophy")}<span>28칸 완성 보상</span></h2>` + goal("도장 28칸", have, "칭호", '<b class="bk-title">도장 깨기</b>') +
    goal("금 도장 28개", gold, "테두리", G.tag({ name: plainName(me.name), avatar: me.avatar, border: "border-goldstamp" }));
  page.querySelector(".bk-prize").append(rewardButton(r));
  return page;
}
function tell(color, start, state) {
  const cards = ranksOf(start).map((_, i) => ({ color, value: start + i === 1 ? G.Rules.ACE : start + i }));
  const say = state === 2 ? ["조커와 프리즘 없이 완성한 금 도장입니다."]
    : state ? ["조커와 프리즘 없이 완성하면 금 도장으로 바뀝니다."]
      : ["이 스트레이트로 이기면 도장이 찍힙니다.", "조커와 프리즘 없이 완성하면 금 도장이 찍힙니다."];
  G.modal(`${G.colorName(color)} ${ranksOf(start).join("-")}`, `<div class="bk-tell"><div class="bk-row"></div>${slip(color, state, state ? turnOf(color, start) : 0)}${say.map((x) => `<p>${x}</p>`).join("")}</div>`, [{ label: "닫기", primary: true }]);
  const row = document.querySelector(".bk-tell .bk-row");
  cards.forEach((c) => row.append(G.card(c)));
}

/* ---------------- 명장면: the album ---------------- */
function drawAlbum() {
  const list = moments();
  root.innerHTML = "";
  if (!list.length) {
    root.innerHTML = `<div class="mo-none"><span class="mo-blank">${G.Art.icon("camera")}</span><p>게임에서 이기면 결과 화면에서 명장면을 남길 수 있습니다.</p></div>`;
    return;
  }
  root.append(G.el("p", "mo-count", `${list.length}/${MAX}장`));
  const grid = G.el("div", "mo-grid");
  list.forEach((m) => {
    const b = G.el("button", "mo-item", momentHTML(m, false));
    b.addEventListener("click", () => { G.sounds.select(); view(m); });
    grid.append(b);
  });
  root.append(grid);
}
function view(m) {
  G.modal("명장면", `<div class="mo-view">${momentHTML(m, true)}</div>`, [
    { label: "삭제", onClick: () => { G.sounds.select(); remove(m); } },
    { label: "닫기", primary: true }
  ]);
  document.querySelector(".mo-view").closest(".modal-box").classList.add("mo-box");
}
async function remove(m) {
  if (!await G.ask({ title: "명장면을 삭제할까요?", body: "삭제한 명장면은 되돌릴 수 없습니다.", ok: "삭제", danger: true })) return;
  write(KEY, moments().filter((x) => x.at !== m.at));
  G.closeModal();
  draw();
}

/* ---------------- the result screen ---------------- */
let kept = "";   // the game whose picture is already in the album
export function onWin(host, info) {
  const { hero, straight, stamps, cards } = info, news = (stamps || []).filter((s) => s.isNew);
  const avatar = artOf(hero.avatar), five = (cards || []).filter(Boolean).map(cleanCard).filter(Boolean);
  host.innerHTML = "";
  const row = G.el("div", "bk-win" + (news.length ? "" : " alone"));
  if (news.length) {
    const gold = news.every((s) => s.gold);
    row.append(G.el("div", "bk-news", news.map((s) => slip(s.color, s.gold ? 2 : 1, turnOf(s.color, s.start))).join("") +
      `<p><b>${gold ? "도감에 금 도장" : "도감에 새 도장"}</b><small>${G.colorName(news[0].color)} ${news.map((s) => `<i>${G.rank(s.start)}-${G.rank(s.start + 4)}</i>`).join(" · ")}</small></p>`));
  }
  if ((five.length === 5 || five.length === 6) && G.avatars.some((a) => a.art === avatar)) {
    const color = straight.color || ((stamps || [])[0] || {}).color || null;   // 무지개 스트레이트 may turn out to be in one colour
    const p = G.patternArt(G.myPattern()), title = G.titles.find((t) => t.name === hero.title), game = String(G.state.seed);
    const m = {
      at: G.serverNow(), cards: five, color, gold: five.every((c) => c.color && (!color || c.color === color)),
      avatar, pattern: { id: p.id, grade: p.grade }, border: hero.border || "border-basic", title: title ? title.id : "", name: plainName(hero.name), ...placeNow()
    };
    const b = G.el("button", "btn bk-keep"), done = () => { b.innerHTML = `${G.Art.icon("check")}<span>저장했습니다</span>`; b.disabled = true; b.classList.add("done"); };
    if (kept === game) done();
    else {
      b.innerHTML = `${G.Art.icon("camera")}<span>명장면 남기기</span>`;
      b.addEventListener("click", async () => {
        if (b.disabled) return;
        b.disabled = true;
        if (!await keep(m)) { b.disabled = false; return; }
        kept = game;
        G.sounds.reveal();
        done();
      });
    }
    row.append(b);
  }
  if (!row.children.length) return;
  host.append(row);
  host.classList.remove("hidden");
}
