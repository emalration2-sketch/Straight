// Eight themes: one CSS class of variables each, plus a menu and a play background.
// node tools/art/themes.mjs  → art/themes.css, art/bg/<id>-menu.svg, art/bg/<id>-play.svg, art/bg/<id>-calm.svg,
// art/bg/nacre-floor.svg, art/bg/nacre-moon.svg, and art/bg/fx-*.svg: the pieces that move on the main
// screen (art/motion.css places and moves them)
import { writeFileSync, mkdirSync } from "node:fs";
const OUT = new URL("../../art/", import.meta.url), BG = new URL("bg/", OUT); mkdirSync(BG, { recursive: true });

const K = "#1A1423", W = "#fff";
const f = (n) => +(+n).toFixed(1);
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const poly = (p) => "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z";

/* ---------- comic drawing kit: flat colour, ink line, hard shadow side, halftone ---------- */
let cid = 0;
const at = (x, y, body, s = 1, r = 0, flip = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s !== 1 || flip ? ` scale(${flip ? -s : s} ${s})` : ""}">${body}</g>`;
const p = (d, fill = "none", x = "") => `<path d="${d}" fill="${fill}"${x}/>`;
const flat = (d, fill, x = "") => p(d, fill, ` stroke="none"${x}`);
const line = (d, c = K, w = 3, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}"${x}/>`;
const clip = (d) => { const i = "c" + (cid++).toString(36); return [i, `<clipPath id="${i}"><path d="${d}"/></clipPath>`]; };
// one object: dark side at the lower right, light side is the same shape pushed up-left
const solid = (d, a, b, { dx = -5, dy = -6, inner = "", drop = 0, sw = 3 } = {}) => { const [i, c] = clip(d); return `${c}${drop ? p(d, K, ` transform="translate(${drop} ${drop})"`) : ""}${p(d, b, ` stroke-width="${sw}"`)}<g clip-path="url(#${i})">${flat(d, a, ` transform="translate(${f(dx)} ${f(dy)})"`)}${inner}</g>${line(d, K, sw)}`; };
const tube = (d, c, w = 6, hi = "") => line(d, K, w + 6) + line(d, c, w) + (hi ? line(d, hi, Math.max(1.4, w * 0.26)) : "");
const glint = (x, y, s = 1, c = W) => line(`M${x} ${y}l${f(7 * s)} ${f(-10 * s)}M${f(x + 7 * s)} ${y}l${f(4.5 * s)} ${f(-6.5 * s)}`, c, 3 * s);
const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
const dots = (c, r = 1.5, g = 14) => `<pattern id="d" patternUnits="userSpaceOnUse" width="${g}" height="${g}"><g fill="${c}"><circle cx="${g / 4}" cy="${g / 4}" r="${r}"/><circle cx="${g * 0.75}" cy="${g * 0.75}" r="${r}"/></g></pattern>`;
// halftone that fades toward the lower right (same dots as the kit)
const TONE = (() => { const w = 220, g = 12, cls = {}; for (let y = 0, r = 0; y <= w; y += g / 2, r++) for (let x = (r % 2) * g / 2; x <= w; x += g) { const q = Math.round(Math.min(1, (1 - (x / w * 0.6 + y / w * 0.7)) * 1.25) * 9); if (q > 0) (cls[q] ??= []).push(`M${x} ${y}h0`); }
  return `<symbol id="t" viewBox="0 0 220 220" overflow="visible"><g stroke="currentColor" stroke-linecap="round" fill="none">${Object.entries(cls).map(([q, d]) => `<path stroke-width="${q}" d="${d.join("")}"/>`).join("")}</g></symbol>`; })();
const tone = (x, y, s, c, r = 0) => `<use href="#t" x="${x}" y="${y}" width="${s}" height="${s}" color="${c}"${r ? ` transform="rotate(${r} ${x + s / 2} ${y + s / 2})"` : ""}/>`;
// a big flat colour face with its halftone, edged in ink
const face = (d, fill, tones = "", edge = 3) => { const [i, c] = clip(d); return `${c}${flat(d, fill)}<g clip-path="url(#${i})">${tones}</g>${edge ? line(d, K, edge) : ""}`; };
const comic = (base, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><defs>${TONE}${defs}</defs><rect width="390" height="844" fill="${base}"/><g stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const ALL = `<rect width="390" height="844" fill="url(#d)" stroke="none"/>`;
// the two big compositions every comic theme shares: menu = upper-right face, play = lower-left face
const MENU = "M128 -8H398V236L-8 637V228Z", PLAY = "M-8 464L244 852H-8Z";
// the game table keeps the ground behind the hand plain: its face is a low slope under the message box
const SLOPE = "M-8 776L398 706V852H-8Z", low = (c) => tone(-10, 640, 230, c, -90);
const spark = (x, y, r, c = W, sw = 5) => { const a = f(r * 0.16), b = f(r * 0.26); return `<path transform="translate(${x} ${y})" d="M0 ${-r}C${a} ${-b} ${b} ${-a} ${r} 0C${b} ${a} ${a} ${b} 0 ${r}C${-a} ${b} ${-b} ${a} ${-r} 0C${-b} ${-a} ${-a} ${-b} 0 ${-r}Z" fill="${c}" stroke-width="${sw}" paint-order="stroke"/>`; };

const files = {}, css = {};
const put = (id, menu, play) => { files[id + "-menu"] = menu; files[id + "-play"] = play; };
// the third picture sits under every other screen, where words run from edge to edge:
// same paper, big soft shapes a shade away from it, no ink lines and no bright pieces
const quiet = (id, svg) => { files[id + "-calm"] = svg; };
// a loose piece that moves over the menu picture. Clip ids start over, so the pictures above stay as they are.
const fx = (name, [x, y, w, h], draw, defs = "") => {
  const keep = cid; cid = 0; const body = draw(); cid = keep;
  const need = defs.replace(/<(linearGradient|pattern) id="(\w+)".*?<\/\1>/g, (m, _, i) => (body.includes(`url(#${i})`) ? m : ""));
  files["fx-" + name] = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${need ? `<defs>${need}</defs>` : ""}<g stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
};

/* ---------- 1. cloud (default): cream paper, yellow and sky faces, small comic clouds ---------- */
const cloudA = "M12 54A17 17 0 0 1 14 22A20 20 0 0 1 46 12A22 22 0 0 1 84 14A17 17 0 0 1 106 30A13 13 0 0 1 104 54Z", cloudB = "M10 40A13 13 0 0 1 14 16A18 18 0 0 1 46 10A15 15 0 0 1 70 20A11 11 0 0 1 72 40Z";
const cloud = (x, y, s = 1, b = 0, flip = 0) => at(x, y, solid(b ? cloudB : cloudA, W, "#A9E3F7", { dx: -3, dy: -9, drop: 2, sw: 2.2 }) + line(b ? "M22 22A10 10 0 0 1 33 15" : "M26 27A12 12 0 0 1 39 19M60 17A13 13 0 0 1 72 17", K, 2.4), s, 0, flip);
{
  const paper = dots("#FFE6BE");
  put("midnight",
    comic("#FFF1D6", paper, ALL + face(MENU, "#FFD400", tone(150, 0, 240, "#FFB000", 90) + tone(-10, 400, 230, "#FFB000", -90), 2.2) + cloud(322, 160, 0.92) + cloud(-54, 236, 1) + cloud(-34, 700, 0.86, 1) + cloud(318, 756, 1)),
    comic("#FFF1D6", paper, ALL + face("M-8 790L398 724V852H-8Z", "#BFEFFF", tone(-10, 660, 200, "#7FD6FF", -90), 2.2)));
  quiet("midnight", comic("#FFF1D6", paper, ALL + face(PLAY, "#FFE8B8", tone(-10, 610, 240, "#FFDF9E", -90), 0) + [[-46, 250, 1.2], [292, 150, 1.1], [316, 566, 1.2], [-30, 742, 1.3], [262, 776, 1.1]].map(([x, y, k]) => at(x, y, flat(cloudA, "#FFFAF0"), k)).join("")));
  css.midnight = { bg: "#FFF1D6", on: K, onm: "#494257", panel: W, panel2: "#FFF1D6", text: K, muted: "#6B6475", line: K, shade: K, cta: "#FFD400", down: "#F2B600", ctat: K, sel: "#FFD400", hot: "#FF3B30", floor: "#BFEFFF", fline: K };
}

/* ---------- 2. black marble: dark polished slab, grey veins that all flow the same way ---------- */
// a vein follows a smooth curve through its points; the third number is its thickness there
const curve = (pts, n = 5) => { const o = [], g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } return [...o, pts[pts.length - 1]]; };
const vein = (pts, w, seed) => {
  const r = rng(seed), q = curve(pts), L = [], R = [];
  q.forEach((c, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, k = Math.max(0.05, c[2]) * w; const u = k * (0.55 + r() * 0.7), v = k * (0.45 + r() * 0.7); L.push([c[0] + nx * u, c[1] + ny * u]); R.unshift([c[0] - nx * v, c[1] - ny * v]); });
  return poly([...L, ...R]);
};
{
  const B = "#2B2634", F = "#3D374A", D = "#221E2B", V = "#7A7090", V2 = "#B3A9C4", T = "#4C455C", H = "#4A4359";
  const crack = (pts, w, seed, c = V) => p(vein(pts, w, seed), c, ' stroke-width="2.4"'), hair = (list) => line(list.map((q) => "M" + curve(q.map((z) => [...z, 1]), 3).map((z) => `${f(z[0])} ${f(z[1])}`).join("L")).join(""), H, 2);
  const a = [[140, -10, 1], [112, 42, 1.4], [76, 88, 0.8], [58, 140, 1.3], [22, 178, 0.9], [-12, 236, 1.4]];
  const b = [[402, 226, 2], [360, 258, 2.3], [330, 306, 1.7], [276, 336, 0.8], [226, 388, 0.6], [180, 434, 0.6], [122, 480, 0.7], [84, 542, 1.3], [40, 574, 2.2], [-12, 642, 1.8]];
  const s = [[-12, 452, 2], [20, 508, 1.6], [48, 542, 2.2], [82, 604, 1], [116, 650, 0.8], [150, 712, 0.9], [182, 756, 1.2], [214, 806, 2], [252, 858, 1.6]];
  const m = [[-12, 792, 1.8], [40, 768, 1.1], [92, 766, 0.8], [150, 744, 1], [214, 742, 0.7], [286, 722, 1.1], [342, 720, 1.5], [402, 700, 2]];
  const cloud1 = "M400 548C360 590 366 640 330 668C300 692 318 748 284 780C262 802 268 830 252 852H400Z";
  put("marble",
    comic(B, dots("#352F41"), ALL + flat(cloud1, D) + face(poly([...curve(a), ...curve(b).reverse(), [402, -10]]), F, tone(150, 0, 240, T, 90) + tone(-10, 400, 230, T, -90), 0) + hair([[[400, 30], [352, 78], [330, 150], [282, 196], [262, 262]], [[400, 62], [366, 100], [352, 160], [310, 206]], [[206, -10], [176, 58], [128, 104], [104, 176], [52, 226], [30, 300], [-10, 342]], [[300, 470], [240, 520], [212, 590], [150, 632], [128, 712], [70, 760], [48, 850]], [[400, 470], [352, 506], [336, 560], [290, 590]], [[230, 720], [200, 770], [150, 800], [136, 850]]]) +
      crack(a, 3, 3) + crack(b, 3.4, 8) + crack([[360, 258, 1], [378, 316, 1.1], [366, 360, 0.7], [402, 414, 0.9]], 3, 4, V2) + crack([[58, 140, 0.7], [40, 210, 1.1], [44, 268, 0.8], [24, 330, 0.1]], 3, 6, V2) + crack([[402, 540, 1.6], [362, 590, 1.2], [348, 646, 1.4], [322, 684, 0.7], [318, 742, 0.8], [284, 786, 0.9], [262, 854, 1.3]], 3, 9) + crack([[348, 646, 0.9], [370, 700, 1], [360, 760, 0.8], [402, 800, 1]], 3, 7, V2) + crack([[40, 574, 1], [38, 640, 1.2], [16, 690, 0.9], [28, 756, 0.7], [-12, 812, 1.2]], 3, 12, V2) + crack([[76, 88, 0.6], [36, 70, 0.8], [18, 26, 0.7], [-10, 6, 0.9]], 2.6, 5) +
      glint(350, 124, 1.8, "#8D839F") + glint(14, 742, 1.5, "#6B627C") + glint(16, 428, 1.5, "#8D839F")),
    comic(B, dots("#352F41"), ALL + flat("M402 -10V226C366 190 350 150 334 118C318 84 340 40 292 -10Z", D) + face(poly([...curve(m), [402, 858], [-12, 858]]), F, low(T), 0) + hair([[[150, -10], [128, 40], [72, 84], [54, 150], [-10, 190]], [[400, 300], [352, 340], [330, 402], [272, 446], [252, 520], [196, 560]], [[270, 250], [222, 296], [204, 352], [150, 392]], [[400, 540], [346, 590], [332, 660], [282, 700], [262, 772], [240, 800]], [[-10, 540], [30, 590], [44, 660], [92, 712], [104, 780], [150, 850]]]) +
      crack(m, 3, 8) + crack([[288, -10, 1.6], [330, 40, 1.2], [328, 104, 1.5], [360, 164, 0.9], [402, 218, 1.6]], 3, 3, V2) + crack([[328, 104, 0.8], [304, 122, 0.6], [292, 146, 0.1]], 3, 5) + crack([[-12, 46, 1.4], [28, 30, 0.8], [66, 40, 1.1], [96, 12, 0.7], [134, -10, 1.1]], 3, 9) + crack([[66, 40, 0.9], [74, 78, 0.8], [62, 112, 0.7], [84, 146, 0.1]], 3, 13, V2) +
      crack([[150, 744, 0.8], [176, 790, 1.1], [168, 858, 1]], 3, 21, V2) + glint(20, 842, 1.6, "#8D839F") + glint(360, 32, 1.5, "#6B627C")));
  quiet("marble", comic(B, dots("#322C3E"), ALL + flat(cloud1, D) + flat("M402 -10V226C366 190 350 150 334 118C318 84 340 40 292 -10Z", D) + flat(poly([...curve(s), [-12, 858]]), "#352F41") + hair([[[400, 30], [352, 78], [330, 150], [282, 196], [262, 262]], [[206, -10], [176, 58], [128, 104], [104, 176], [52, 226], [30, 300], [-10, 342]], [[400, 300], [352, 340], [330, 402], [272, 446], [252, 520], [196, 560], [150, 632], [128, 712], [70, 760], [48, 850]], [[400, 540], [346, 590], [332, 660], [282, 700], [262, 772], [240, 860]]]) + p(vein(s, 2.6, 8), T, ' stroke="none"')));
  css.marble = { bg: B, on: W, onm: "#CFC8DB", panel: "#F7F5FA", panel2: "#E2DDEA", text: K, muted: "#625B6E", line: K, shade: "#0B0810", cta: "#FFD400", down: "#F2B600", ctat: K, sel: "#FFD400", hot: "#FF3B30", floor: "linear-gradient(117deg,transparent 0 21%,#B9B1C7 21% 21.7%,transparent 21.7% 70%,#B9B1C7 70% 71%,transparent 71%),linear-gradient(28deg,transparent 0 60%,#C8C1D4 60% 61%,transparent 61%),#D8D3E1", fline: K };
}

/* ---------- 3. neon arcade: violet hall, thick tube signs drawn flat, no glow ---------- */
{
  const PK = "#FF5FB4", CY = "#35E0F0", YE = "#FFE03A", GR = "#4BE38A", B = "#5630D9";
  const sign = (d, c, w = 6) => tube(d, c, w, W), ring = (x, y, r, c, w) => sign(circ(x, y, r), c, w);
  const tri = (x, y, s, c, r = 0) => at(x, y, sign(`M0 ${-s}L${f(s * 0.95)} ${f(s * 0.7)}H${f(-s * 0.95)}Z`, c), 1, r), zig = (x, y, c, n = 4, r = 0) => at(x, y, sign("M0 0" + [...Array(n)].map((_, i) => `l12 ${i % 2 ? 16 : -16}`).join(""), c), 1, r);
  const cabinet = solid("M6 30L12 0H92L98 30V96L108 120V150L98 160V250H6V160L-4 150V120L6 96Z", PK, "#C7207F", { inner: flat("M6 176L98 206V226L6 196ZM6 212L98 242V262L6 232Z", YE) }) + p("M13 8H91L88 32H16Z", YE) + spark(52, 20, 9, W, 4) + p("M15 42H89V94H15Z", K) + flat("M20 47H84V89H20Z", "#1C3FA8") + flat("M20 89L36 70L46 80L60 64L84 89Z", GR) + p("M52 50L60 62H44Z", CY, ' stroke-width="2"') + flat("M26 52h4v4h-4zM72 54h4v4h-4zM66 48h3v3h-3z", W) + p("M-1 120H105L99 146H5Z", "#2D7BFF") + line("M28 130V112", K, 7) + p(circ(28, 106, 9), "#FF3B30") + p(circ(62, 133, 6), YE) + p(circ(82, 133, 6), GR);
  const stick = solid("M-60 74L-44 36H64L80 74V130H-60Z", CY, "#1599B8", { dx: -8, dy: -4 }) + line("M-60 76H80") + p("M-6 56a16 6 0 1 0 32 0a16 6 0 1 0 -32 0Z", K) + tube("M10 54V-8", "#D9D3F5", 7) + solid(circ(10, -26, 25), "#FF3B30", "#C41F2C", { dx: -7, dy: -8 }) + glint(-5, -28, 1.1) + p("M44 50a9 4.500 0 1 0 18 0a9 4.500 0 1 0 -18 0Z", YE);
  const check = `<pattern id="k" patternUnits="userSpaceOnUse" width="56" height="28" patternTransform="skewX(-38)"><path fill="#3D1DA6" d="M0 0H56V28H0Z"/><path fill="#4A28C2" d="M0 0H28V14H0ZM28 14H56V28H28Z"/></pattern>`;
  const floor = (y) => p(`M-8 ${y}H398V852H-8Z`, "url(#k)"), defs = dots("#4823C2") + check;
  put("neon",
    comic(B, defs, ALL + face(MENU, "#B5196F", tone(150, 0, 240, "#96115A", 90) + tone(-10, 400, 230, "#96115A", -90)) + floor(778) + zig(352, 90, CY, 3) + ring(368, 184, 22, YE, 7) + tri(16, 292, 20, CY, -14) + zig(330, 300, GR, 5, 74) + ring(4, 420, 26, PK, 7) + tri(376, 486, 17, YE, 16) + zig(4, 106, YE, 3, 8) + at(332, 590, cabinet) + at(-2, 716, stick, 0.8)),
    comic(B, defs, ALL + face(SLOPE, "#B5196F", low("#96115A"), 2.2) + floor(790) + zig(52, 24, CY, 4) + tri(74, 46, 12, YE, -12) + ring(312, 48, 10, PK, 6) + zig(294, 24, GR, 3) + at(306, 770, cabinet, 0.8) + at(66, 812, stick, 0.7)));
  // three signs go out and come back brighter: an unlit tube, and the same tube with a wide light round it
  for (const [n, d, c, dark, box] of [["zig", "M4 106" + [0, 1, 2].map((i) => `l12 ${i % 2 ? 16 : -16}`).join(""), YE, "#6B5A2E", [-14, 74, 72, 48]], ["ring", circ(368, 184, 22), YE, "#5E3A2C", [330, 146, 76, 76]], ["pink", circ(4, 420, 26), PK, "#6E2A68", [-38, 378, 84, 84]]]) {
    const turn = n === "zig" ? ' transform="rotate(8 4 106)"' : "", g = (b) => `<g${turn}>${b}</g>`;
    fx("neon-" + n + "-off", box, () => g(line(d, K, 13) + line(d, dark, 7)));
    fx("neon-" + n + "-on", box, () => g(line(d, c, 24, ' stroke-opacity=".34"') + line(d, K, 12) + line(d, c, 7) + line(d, W, 3.4)));
  }
  { const Q = "#4722BE", q = (d) => line(d, Q, 8); quiet("neon", comic(B, dots("#4F2ACB"), ALL + face(PLAY, "#4A25C4", "", 0) + q(circ(366, 214, 26) + circ(20, 420, 30) + circ(352, 742, 22)) + q("M20 150l22 38h-44ZM352 500l24 42h-48Z") + q("M286 96l12 -16l12 16l12 -16l12 16") + line("M56 716l14 -18l14 18l14 -18l14 18", "#3D1BAC", 8))); }
  css.neon = { bg: B, on: W, onm: "#EDE6FF", panel: "#2A1466", panel2: "#1C0B4A", text: W, muted: "#C6B6FA", line: CY, shade: K, cta: PK, down: "#E03C95", ctat: K, sel: YE, hot: "#FF4438", floor: "linear-gradient(#452691 2px,transparent 2px) 0 0/26px 26px,linear-gradient(90deg,#452691 2px,transparent 2px) 0 0/26px 26px,#2A1466", fline: PK };
}

/* ---------- 4. ocean deep: flat water layers, coral, fish, bubbles ---------- */
{
  const B = "#0C65A8", L2 = "#094F8C", L3 = "#073E70";
  const waves = (y, n, r, dir = 1) => { let d = `M-10 ${y}`; const s = 420 / n; for (let i = 0; i < n; i++) d += `a${f(s * 0.56)} ${r} 0 0 ${dir} ${f(s)} 0`; return d; };
  const rows = (y, n, c, max = 9) => [...Array(n)].map((_, i) => `<path d="M${i % 2 ? 6 : 0} ${y + i * 6}H396" stroke="${c}" stroke-width="${f(max * (1 - i / n))}" stroke-dasharray="0 12"/>`).join("");
  const bub = (x, y, r) => p(circ(x, y, r), "#8CE3F7") + line(`M${f(x - r * 0.5)} ${f(y)}A${f(r * 0.5)} ${f(r * 0.5)} 0 0 1 ${f(x)} ${f(y - r * 0.5)}`, W, Math.max(2, r * 0.2));
  const coral = (c, hi) => tube("M0 6V-78M0 -26C-24 -30 -30 -46 -30 -66M0 -44C22 -48 28 -62 28 -88M-30 -48C-44 -50 -47 -60 -48 -74M28 -70C40 -72 44 -80 45 -92", c, 12, hi);
  const weed = (a, b) => solid("M-9 4C-22 -30 10 -50 -5 -86C-11 -104 2 -122 6 -134C16 -110 23 -94 14 -72C3 -46 22 -26 11 4Z", a, b, { dx: -5, dy: -2 });
  const fish = (a, b, fin) => solid("M-24 0C-40 -8 -46 -24 -60 -26C-54 -10 -54 6 -62 22C-46 20 -36 10 -24 4Z", fin, b, { dx: -2, dy: -6 }) + solid("M-10 -24C-2 -44 18 -46 30 -38C24 -32 22 -26 24 -18Z", fin, b, { dx: -2, dy: -4 }) + solid("M-30 2C-24 -28 12 -36 36 -18C48 -9 54 -2 54 5C50 15 42 22 30 26C2 34 -22 24 -30 2Z", a, b, { dx: -4, dy: -9, inner: flat("M-14 -40C-4 -14 -4 8 -14 40H-2C8 12 8 -16 0 -40Z", fin) }) + p(circ(28, -8, 11), W) + flat(circ(31, -6, 5), K) + line("M15 -22L39 -15", K, 4) + line("M53 8C47 6 42 8 39 13") + solid("M4 8C-8 8 -14 16 -16 24C-4 24 6 20 10 14Z", fin, b, { dx: -2, dy: -3, sw: 2.6 });
  const star = solid("M0 -30C5 -30 7 -14 11 -11C16 -9 30 -11 31 -6C32 -1 17 6 16 11C15 16 24 27 19 30C14 33 5 22 0 22C-5 22 -14 33 -19 30C-24 27 -15 16 -16 11C-17 6 -32 -1 -31 -6C-30 -11 -16 -9 -11 -11C-7 -14 -5 -30 0 -30Z", "#FF9A4D", "#DB6B22", { dx: -3, dy: -4 }) + line("M0 -17h0M-1 -5h0M11 -3h0M-11 -3h0M7 12h0M-7 12h0", "#FFD9A8", 4);
  const lantern = solid("M-46 6C-46 -26 -20 -46 12 -46C44 -46 62 -24 62 4C62 34 40 52 8 52C-24 52 -46 34 -46 6Z", "#7A4BD0", "#54309C", { dx: -6, dy: -9 }) + p("M-8 14C14 4 44 4 61 10C60 34 44 46 22 46C6 46 -6 34 -8 14Z", K) + p("M-4 13L4 26L12 9ZM16 8L23 21L31 7ZM36 7L43 19L51 8ZM4 40L11 27L18 45ZM26 45L33 30L40 42Z", W, ' stroke-width="2"') + p(circ(20, -16, 12), W) + flat(circ(24, -14, 5), K) + line("M4 -32L30 -27", K, 4) + line("M4 -46C0 -78 34 -90 56 -72", K, 5) + p(circ(60, -64, 11), "#FFE03A") + glint(55, -61, 0.7) + solid("M-44 0C-60 -6 -66 -20 -76 -20C-72 -4 -72 14 -78 26C-62 24 -54 16 -44 12Z", "#A67BEB", "#54309C", { dx: -2, dy: -5 });
  const shafts = flat("M170 -8H234L50 490H-14ZM282 -8H312L128 490H98Z", "#106CB0"), rock = (d) => solid(d, "#3C6FA3", "#254C78", { dx: -6, dy: -8 });
  const top = (y) => face(waves(y, 7, 16, 0) + "V-10H-10Z", "#7FE3F2") + line("M14 4h34M150 4h44M300 4h36", W, 3.5);
  const o1 = ["#FF9330", "#D9641A", "#FFD23F"], o2 = ["#FF6FAE", "#C93A7E", "#FFC2DC"], g1 = ["#2FC07A", "#148A55"];
  put("ocean",
    comic(B, dots("#0F6DB3"), ALL + shafts + face(waves(330, 4, 30) + "V852H-10Z", L2, rows(296, 26, "#0B5C9F")) + face(waves(642, 5, 22) + "V852H-10Z", L3, rows(616, 18, "#094A84")) + top(5) +
      at(4, 292, fish(...o1), 0.92) + bub(30, 236, 8) + bub(14, 210, 5) + bub(366, 206, 12) + bub(381, 178, 6) + bub(352, 176, 5) + bub(372, 466, 9) + bub(14, 470, 11) + bub(30, 444, 5) + bub(388, 440, 5) + at(362, 336, fish(...o2), 0.62, 0, 1) +
      at(376, 744, weed(...g1), 1.05) + at(368, 854, coral("#FF6FA5", "#FFC2DA"), 1.06) + rock("M300 860C302 826 330 818 348 826C362 806 392 806 402 824V860Z") + at(20, 760, coral("#FFB02E", "#FFE59A"), 0.95) + at(-2, 834, weed(...g1), 0.9) + rock("M-12 860V790C10 776 36 784 42 804C62 800 80 816 84 860Z") + at(56, 816, star, 0.72, -12)),
    comic(B, dots("#0F6DB3"), ALL + shafts + face(waves(470, 4, 30) + "V852H-10Z", L2, rows(436, 26, "#0B5C9F")) + face(waves(748, 5, 20) + "V852H-10Z", L3, rows(724, 12, "#094A84")) + top(5) + at(74, 40, fish(...o1), 0.34) + at(311, 44, fish(...o2), 0.3, 0, 1) + bub(296, 26, 4.5) + bub(306, 19, 3) + bub(92, 24, 3.5) +
      at(26, 790, coral("#FF6FA5", "#FFC2DA"), 0.95) + at(116, 842, weed(...g1), 0.7) + at(346, 806, lantern, 0.86, 0, 1) + rock("M-12 860V800C14 782 40 790 48 812C74 806 92 826 96 860Z") + rock("M196 860C200 836 224 832 236 840C250 832 262 842 266 860Z") + at(70, 834, star, 0.6, 14)));
  fx("ocean-bub", [0, 0, 44, 104], () => bub(24, 84, 13) + bub(10, 56, 6) + bub(31, 42, 8) + bub(16, 20, 4.5) + bub(30, 9, 3));
  fx("ocean-fish", [-66, -50, 126, 88], () => fish("#FFD23F", "#F29B1D", "#FF6FAE"));
  quiet("ocean", comic(B, dots("#0E69AD"), ALL + shafts + flat(waves(330, 4, 30) + "V852H-10Z", L2) + flat(waves(642, 5, 22) + "V852H-10Z", L3) + line(circ(364, 204, 12) + circ(380, 176, 6) + circ(28, 250, 9), "#1470B4", 3) + line(circ(22, 470, 12) + circ(40, 444, 6) + circ(368, 520, 10) + circ(352, 494, 5), "#125F9F", 3) + line(circ(30, 720, 10) + circ(362, 760, 12), "#0E4E85", 3)));
  css.ocean = { bg: B, on: W, onm: "#E2F6FF", panel: "#F4FCFF", panel2: "#CFF2FB", text: K, muted: "#4B6378", line: K, shade: K, cta: "#FF9A3D", down: "#E9771C", ctat: K, sel: "#FFD400", hot: "#FF3B30", floor: "radial-gradient(circle at 50% 100%,transparent 9px,#8ADFF0 9.5px 12px,transparent 12.5px) 0 0/32px 18px,#A5EBF6", fline: K };
}

/* ---------- 5. green felt: a sewing box, stitched patches, buttons, thread ---------- */
{
  const B = "#7CCB93";
  const fibre = (() => { const r = rng(9), g = (c, n) => `<path stroke="${c}" stroke-width="1.6" stroke-linecap="round" d="${[...Array(n)].map(() => { const a = r() * 3.14; return `M${f(4 + r() * 52)} ${f(4 + r() * 52)}l${f(Math.cos(a) * 5)} ${f(Math.sin(a) * 5)}`; }).join("")}"/>`; return `<pattern id="d" patternUnits="userSpaceOnUse" width="60" height="60">${g("#66B87F", 11)}${g("#97DBA9", 8)}</pattern>`; })();
  const ging = (id, a, b, c) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="28" height="28" patternTransform="rotate(45)"><path fill="${a}" d="M0 0H28V28H0Z"/><path fill="${b}" d="M0 0H14V28H0ZM0 0H28V14H0Z"/><path fill="${c}" d="M0 0H14V14H0Z"/></pattern>`;
  const stitch = (d, c, w = 3.4) => line(d, K, w + 3.6, ' stroke-dasharray="9 11"') + line(d, c, w, ' stroke-dasharray="9 11"'), thread = (d, c) => line(d, K, 7) + line(d, c, 3);
  const button = (x, y, r, a, b, s = 0) => { const q = f(r * 0.24), cross = `M${-q} ${-q}L${q} ${q}M${q} ${-q}L${-q} ${q}`; return at(x, y, solid(circ(0, 0, r), a, b, { dx: -r * 0.16, dy: -r * 0.2, drop: 3 }) + line(circ(0, 0, r * 0.68), b) + line(cross, K, r * 0.32) + line(cross, "#FFF3D0", r * 0.14), 1, s); };
  const spool = (a, b) => solid("M-26 -34H26V34H-26Z", a, b, { dx: -12, dy: 0 }) + line("M-26 -20L26 -26M-26 -6L26 -12M-26 8L26 2M-26 22L26 16", b) + line("M-26 -34V34M26 -34V34") + solid("M-36 -46H36V-32H-36Z", "#FFD9A0", "#D99B52", { dx: -8, dy: -4 }) + solid("M-36 32H36V46H-36Z", "#FFD9A0", "#D99B52", { dx: -8, dy: -4 });
  const needle = p("M0 -60C5 -60 6 -52 5 -44L1.500 58H-1.500L-5 -44C-6 -52 -5 -60 0 -60Z", "#E9E6F2", ' stroke-width="2.6"') + line("M0 -53V-44");
  const cushion = line("M-22 -36L-30 -66M4 -40L8 -76M28 -34L42 -60", K, 4) + p(circ(-31, -70, 8), "#2D7BFF") + p(circ(8, -80, 8), "#FFD400") + p(circ(44, -65, 8), W) + solid("M-54 2C-58 -30 -26 -44 0 -38C26 -44 58 -30 54 2C52 30 26 40 0 38C-26 40 -52 30 -54 2Z", "#FF5A4D", "#CC2F2A", { dx: -6, dy: -9 }) + line("M-2 -36C-22 -16 -24 14 -14 36M2 -36C24 -16 26 14 16 36", K, 2.6) + solid("M0 -30C-8 -24 -20 -26 -26 -34C-16 -36 -10 -44 0 -42C10 -44 16 -36 26 -34C20 -26 8 -24 0 -30Z", "#2FA866", "#17794A", { dx: -2, dy: -3 }) + glint(-40, -6, 1.3);
  const defs = fibre + ging("g", "#FFE29A", "#FFD268", "#FBBE3C") + ging("h", "#FFE3EA", "#FFC4D3", "#FF9DB8"), RD = "#FF5A4D", BL = "#2D7BFF", OR = ["#FF7A59", "#D54A2A"], IV = ["#FFF3D0", "#D9B878"], BB = [BL, "#1557D6"], YY = ["#FFD400", "#E09A00"];
  put("felt",
    comic(B, defs, ALL + p(MENU, "url(#g)") + stitch("M398 219L-8 620M116 -8L-8 208", RD) + p("M-10 662L54 690L74 852H-10Z", "url(#h)") + stitch("M-6 678L43 699L61 850", BL) + button(364, 192, 24, ...BB, 14) + button(10, 330, 20, ...OR, -10) + button(376, 372, 15, ...IV, 30) + thread("M398 560C350 566 336 600 362 622C388 642 372 668 352 672", OR[0]) + at(366, 716, needle, 0.95, 22) + at(18, 774, cushion, 0.84) + at(350, 806, spool(...OR), 0.92, -10) + button(312, 834, 13, ...YY, 10)),
    comic(B, defs, ALL + p(SLOPE, "url(#g)", ' stroke-width="2.2"') + stitch("M-8 788L398 718", RD, 3) + p("M350 -10L398 40V-10Z", "url(#h)") + stitch("M364 -8L398 27", BL) + thread("M44 26C52 46 66 44 70 26C73 10 82 2 94 8", OR[0]) + at(77, 47, needle, 0.5, 28) + button(312, 34, 11, ...BB, 14) + button(376, 226, 14, ...YY, 14) + at(44, 806, cushion, 0.84) + at(346, 810, spool(...BB), 0.84, 12) + button(284, 836, 14, ...OR, 12)));
  // a felt bee, its thread sewn behind it; its wings; two of the buttons
  fx("felt-bee", [-128, -30, 168, 60], () => stitch("M-30 6C-52 24 -66 -14 -88 2S-112 14 -124 4", RD, 3) + line("M20 -12C24 -20 28 -22 33 -21M12 -14C14 -23 18 -26 23 -26", K, 3) + solid("M-24 0C-24 -14 -10 -17 4 -17C20 -17 28 -9 28 1C28 12 18 18 3 18C-12 18 -24 12 -24 0Z", "#FFD23F", "#F2A21A", { dx: -2, dy: -4, inner: flat("M-14 -24H-6V24H-14ZM2 -24H10V24H2Z", K) }) + p(circ(20, -3, 3.4), K, ' stroke="none"') + line("M17 6C19 9 23 9 25 6", K, 2.4) + flat(circ(14, 5, 2.6), "#FF7A59"));
  fx("felt-wing", [-34, -36, 48, 40], () => solid("M4 0C-2 -20 -14 -34 -24 -30C-34 -25 -22 -8 4 0Z", W, "#CFE9F5", { dx: -1, dy: -3, sw: 2.6 }) + solid("M6 0C8 -18 4 -32 -4 -32C-13 -31 -8 -12 6 0Z", W, "#CFE9F5", { dx: -1, dy: -3, sw: 2.6 }));
  const loose = (r, a, b) => { const q = f(r * 0.24), cross = `M${-q} ${-q}L${q} ${q}M${q} ${-q}L${-q} ${q}`; return solid(circ(0, 0, r), a, b, { dx: -r * 0.16, dy: -r * 0.2 }) + line(circ(0, 0, r * 0.68), b) + line(cross, K, r * 0.32) + line(cross, "#FFF3D0", r * 0.14); };
  fx("felt-blue", [-26, -26, 52, 52], () => at(0, 0, loose(24, ...BB), 1, 14));
  fx("felt-red", [-22, -22, 44, 44], () => at(0, 0, loose(20, ...OR), 1, -10));
  quiet("felt", comic(B, defs, ALL + flat(PLAY, "#8CD6A1") + line("M-8 484L230 850M300 -10L398 92", "#66BA80", 3.4, ' stroke-dasharray="9 11"') + [[366, 300, 24], [18, 330, 18], [360, 640, 20], [40, 760, 26]].map(([x, y, r]) => line(circ(x, y, r) + circ(x, y, r * 0.68), "#68BC82", 3)).join("")));
  css.felt = { bg: B, on: K, onm: "#2E3F3A", panel: "#FFFAEC", panel2: "#F6E6C3", text: K, muted: "#6A5F55", line: K, shade: K, cta: "#FF7A59", down: "#E4532F", ctat: K, sel: "#FFD400", hot: "#E3242B", floor: "linear-gradient(#F1D9A8 50%,transparent 50%) 0 0/22px 22px,linear-gradient(90deg,#F6E4BC 50%,#FCF1D8 50%) 0 0/22px 22px", fline: K };
}

/* ---------- 6. nacre: black lacquer, gold line, cut shell. No halftone here ---------- */
{
  const LAC = "#14100E", hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { a = hex(a); b = hex(b); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const RING = ["#9FE6D4", "#A9C4FF", "#E9B4F0", "#FFD9B0", "#C9F2B8"], ring = (t) => { t = (((t % 1) + 1) % 1) * 5; const i = Math.floor(t); return mix(RING[i], RING[(i + 1) % 5], t - i); };
  // voronoi by half-plane clipping: every shell piece is a hard-edged polygon
  const cut = (P, a, b) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], s = (q) => (q[0] - mx) * nx + (q[1] - my) * ny, o = [];
    P.forEach((q, k) => { const z = P[(k + 1) % P.length], sp = s(q), sq = s(z); if (sp <= 0) o.push(q); if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) { const t = sp / (sp - sq); o.push([q[0] + (z[0] - q[0]) * t, q[1] + (z[1] - q[1]) * t]); } });
    return o;
  };
  const vor = (seeds, [x0, y0, x1, y1], reach) => seeds.map((a) => { let P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; for (const b of seeds) if (a !== b && P.length && Math.abs(a[0] - b[0]) < reach && Math.abs(a[1] - b[1]) < reach) P = cut(P, a, b); return { c: a, p: P }; }).filter((c) => c.p.length > 2);
  const seedsIn = ([x0, y0, x1, y1], s, seed, jit = 0.34) => { const r = rng(seed), o = []; let row = 0; for (let y = y0; y <= y1 + s * 0.4; y += s * 0.87, row++) for (let x = x0 + (row % 2 ? s / 2 : 0); x <= x1 + s * 0.5; x += s) o.push([x + (r() - 0.5) * 2 * jit * s, y + (r() - 0.5) * 2 * jit * s]); return o; };
  const V = [[24, 0.34, null], [68, 0.06, null], [115, 0, null], [158, 0.2, "#6673a8"]];
  const defs = [...Array(10)].map((_, h) => V.map(([ang, m, dk], v) => { const c = (t) => mix(ring(t), dk ?? "#FFFFFF", m); return `<linearGradient id="r${h}${v}" gradientTransform="rotate(${ang + h * 9} .5 .5)"><stop stop-color="${c(h / 10)}"/><stop offset=".5" stop-color="${c(h / 10 + 0.13)}"/><stop offset="1" stop-color="${c(h / 10 + 0.27)}"/></linearGradient>`; }).join("")).join("") +
    [12, 57, 102, 147].map((a, i) => `<pattern id="w${i}" width="26" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><path d="M-1 2.500Q6 .4 13 2.500T27 2.500" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".7"/></pattern>`).join("") +
    `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="70" y2="56" spreadMethod="reflect"><stop stop-color="#F8E7B8"/><stop offset=".45" stop-color="#D4AF6A"/><stop offset="1" stop-color="#9A7434"/></linearGradient><linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#241713"/><stop offset=".36" stop-color="${LAC}"/></linearGradient>`;
  const gold = (d, w = 1.6, c = "url(#g)", x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`, dim = (d, w = 1, o = 0.6) => gold(d, w, "#8E6B2E", ` opacity="${o}"`);
  // outline of a path (M, L, C, A as drawn here) as points, to drop shell pieces nobody can see
  const trace = (d) => { const o = []; let x = 0, y = 0; for (const [, c, a] of d.matchAll(/([MLCAZa])([^MLCAZa]*)/g)) { const n = (a.match(/-?[\d.]+/g) ?? []).map(Number); if (c === "M" || c === "L") { for (let i = 0; i < n.length; i += 2) { [x, y] = [n[i], n[i + 1]]; o.push([x, y]); } } if (c === "C") for (let i = 0; i < n.length; i += 6) { const q = n.slice(i, i + 6); for (let k = 1; k <= 24; k++) { const t = k / 24, u = 1 - t; o.push([0, 1].map((m) => u ** 3 * [x, y][m] + 3 * u * u * t * q[m] + 3 * u * t * t * q[m + 2] + t ** 3 * q[m + 4])); } [x, y] = [q[4], q[5]]; } if (c === "A") { const [R, , , , sw, X, Y] = n, dx = X - x, dy = Y - y, l = Math.hypot(dx, dy), h = Math.sqrt(Math.max(0, R * R - l * l / 4)) * (sw ? 1 : -1), mx = (x + X) / 2 - dy / l * h, my = (y + Y) / 2 + dx / l * h, a0 = Math.atan2(y - my, x - mx); let da = Math.atan2(Y - my, X - mx) - a0; if (sw && da < 0) da += 2 * Math.PI; if (!sw && da > 0) da -= 2 * Math.PI; for (let k = 1; k <= 60; k++) o.push([mx + R * Math.cos(a0 + da * k / 60), my + R * Math.sin(a0 + da * k / 60)]); [x, y] = [X, Y]; } } return o; };
  const inside = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  // cut shell inside a shape: black gap, growth lines running a different way in every piece.
  // front = shapes drawn over this one later; pieces fully behind them or behind the frame are left out
  const shell = (d, box, { s = 17, seed = 3, flow = 0, gap = 1.1, mul = 1, edge = 1.8, all = 0, front = [] } = {}) => {
    const [i, c] = clip(d), r = rng(seed), [x0, y0, x1, y1] = box, g = ["", "", "", ""], me = all ? 0 : trace(d), cover = front.map(trace); let a = "";
    for (const q of vor(seedsIn(box, s, seed), [x0 - 8, y0 - 8, x1 + 8, y1 + 8], s * 3)) {
      const u = (q.c[0] - x0) / (x1 - x0), v = (q.c[1] - y0) / (y1 - y0), t = flow + mul * (0.62 * u + 0.3 * Math.sin(v * 4.2 + u * 1.6)) + (r() - 0.5) * 0.2, h = ((Math.floor(t * 10) % 10) + 10) % 10, k = Math.floor(r() * 4), m = Math.floor(r() * 4);
      if (me && !(q.p.some((z) => inside(z, me)) || me.some((z) => inside(z, q.p)))) continue;
      if (me && (q.p.every((z) => z[0] < 12) || q.p.every((z) => z[0] > 378) || q.p.every((z) => z[1] > 832) || cover.some((o) => q.p.every((z) => inside(z, o))))) continue;
      const e = poly(q.p); a += `<path d="${e}" fill="url(#r${h}${k})"/>`; g[m] += e;
    }
    return `${c}<path d="${d}" fill="${LAC}" stroke="${LAC}" stroke-width="${edge * 2 + 5}"/><g clip-path="url(#${i})"><g stroke="${LAC}" stroke-width="${gap}">${a}</g>${g.map((e, m) => (e ? `<path d="${e}" fill="url(#w${m})"/>` : "")).join("")}</g>${edge ? gold(d, edge) : ""}`;
  };
  const oct = (x, y, w, h, c) => `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;
  // border inlay: short shell tiles set end to end
  const tiles = (list) => { const by = {}; list.forEach(([d, t]) => (by[mix(ring(Math.round(t * 14) / 14), "#FFFFFF", 0.12)] ??= []).push(d)); return Object.entries(by).map(([c, d]) => `<path d="${d.join("")}" fill="${c}"/>`).join(""); };
  const border = (() => {
    const L = [], r = rng(31), run = (a, b, put) => { const n = Math.round((b - a) / 13), s = (b - a) / n; for (let i = 0; i < n; i++) put(a + i * s + 0.6, s - 1.2, (r() - 0.5) * 3, i / n); };
    run(20.5, 823.5, (y, h, k, t) => L.push([`M2.800 ${f(y)}h5v${f(h)}l-5 ${f(k)}z`, t * 2.4 + r() * 0.12], [`M382.200 ${f(y)}h5v${f(h)}l-5 ${f(k)}z`, t * 2.4 + 0.45 + r() * 0.12]));
    run(20.5, 369.5, (x, w, k, t) => L.push([`M${f(x)} 2.800v5h${f(w)}l${f(k)} -5z`, t + r() * 0.12], [`M${f(x)} 836.200v5h${f(w)}l${f(k)} -5z`, t + 0.5 + r() * 0.12]));
    const in0 = oct(1, 1, 388, 842, 15), in1 = oct(9.5, 9.5, 371, 825, 11.5);
    // the four cut corners: one slanted tile each
    for (const sx of [0, 1]) for (const sy of [0, 1]) { const X = (v) => (sx ? 390 - v : v), Y = (v) => (sy ? 844 - v : v); L.push([poly([[X(2.8), Y(16.8)], [X(16.8), Y(2.8)], [X(18.8), Y(7.8)], [X(7.8), Y(18.8)]]), 0.1 + sx * 0.4 + sy * 0.3]); }
    return `<path d="M-1 -1H391V845H-1Z${in0}" fill="${LAC}" fill-rule="evenodd"/><path d="${in0}${in1}" fill="#0B0807" fill-rule="evenodd"/>` + tiles(L) + gold(in0, 1.5) + gold(in1, 1.2) + dim(oct(12.5, 12.5, 365, 819, 10.2), 0.9, 0.8);
  })();
  const CL = "M6 40H92M6 40C-4 38 -3 24 9 25C8 10 30 6 35 19C40 4 66 4 67 21C77 13 92 19 89 31C97 31 98 40 92 40M9 25C18 23 22 34 14 36C9 37 7 31 11 30M35 19C45 16 50 30 40 33C33 34 32 25 37 25M67 21C77 21 78 33 70 34C64 34 64 27 68 27M92 40H122M24 46H76M100 46H112", CF = "M6 40C-4 38 -3 24 9 25C8 10 30 6 35 19C40 4 66 4 67 21C77 13 92 19 89 31C97 31 98 40 92 40Z";
  const cloudG = (x, y, s = 1, flip = 0) => at(x, y, `<path d="${CF}" fill="#231813" stroke="${LAC}" stroke-width="6"/><path d="${CF}" fill="#231813"/>${gold(CL, 1.7)}`, s, 0, flip);
  const P = (cx, cy, q, a) => `${f(cx + q * Math.cos(a * Math.PI / 180))} ${f(cy + q * Math.sin(a * Math.PI / 180))}`;
  // bell-shaped peaks like the old five-peaks screens, with nested gold wire folds
  const bell = (x, top, base, l, r) => { const h = base - top; return `M${f(x - l)} ${base}C${f(x - l * 0.45)} ${f(base - h * 0.2)} ${f(x - l * 0.5)} ${top} ${x} ${top}C${f(x + r * 0.5)} ${top} ${f(x + r * 0.45)} ${f(base - h * 0.2)} ${f(x + r)} ${base}`; };
  // one range, back to front: [x, top, base, left, right, options]
  const range = (list) => { const ds = list.map((a) => bell(...a) + "Z"); return list.map(([x, top, base, l, r, o], i) => { const fold = (k) => bell(x, f(top + (base - top) * (1 - k) * 0.55), base + 6, l * k, r * k), d = fold(0.6); return shell(ds[i], [x - l, top, x + r, base], { s: 22, ...o, front: ds.slice(i + 1) }) + gold(d, 3.2, LAC) + gold(d, 1.2); }).join(""); };
  const swell = (y, n, x0 = -10) => { let d = ""; for (let i = 0; i < n; i++) { const x = x0 + i * 52; d += `M${x} ${y}C${x + 12} ${y - 1} ${x + 14} ${y - 13} ${x + 27} ${y - 13}C${x + 39} ${y - 13} ${x + 41} ${y - 1} ${x + 30} ${y - 1}C${x + 24} ${y - 1} ${x + 23} ${y - 8} ${x + 29} ${y - 8}M${x + 39} ${y - 6}C${x + 42} ${y - 1} ${x + 47} ${y} ${x + 52} ${y}`; } return d; };
  const water = (y, o = 0.55) => `<g opacity="${o}">` + gold(swell(y, 8) + swell(y + 15, 9, -36) + swell(y + 30, 8), 1.2, "#C79F55") + "</g>";
  // crane in flight: far wing, near wing, body with long neck, trailing legs
  const crane = (x, y, s, flip = 0, r = 0, seed = 5) => at(x, y, gold("M-34 9L-66 17M-33 11L-64 22") + shell("M10 0C12 -16 24 -32 46 -42C38 -30 36 -14 24 2Z", [8, -44, 48, 4], { s: 21, seed: seed + 1, flow: 0.5, edge: 1.5, gap: 0.9, all: 1 }) + shell("M-36 10C-24 -2 0 -8 20 -3C34 0 44 -8 58 -14C50 -2 38 8 22 10C4 14 -18 14 -36 10Z", [-38, -16, 60, 16], { s: 21, seed: seed + 2, flow: 0.75, edge: 1.5, gap: 0.9, all: 1 }) + shell("M-6 2C-22 -10 -30 -30 -58 -42C-46 -44 -38 -41 -31 -36C-34 -44 -40 -49 -46 -53C-30 -53 -16 -42 -6 -28C-1 -20 6 -10 12 -2Z", [-60, -56, 14, 6], { s: 23, seed, flow: 0.1, edge: 1.5, gap: 0.9, all: 1 }) + `<path d="M56 -14L76 -20L60 -9.500Z" fill="#E8B45A" stroke="${LAC}" stroke-width=".8"/><circle cx="56" cy="-13.500" r="3.200" fill="#C8474B"/>`, s, r, flip);
  const lacquer = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><rect width="390" height="844" fill="url(#l)"/><path d="M0 0H390V10L0 300Z" fill="#FFE8C8" opacity=".045"/><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
  put("nacre",
    lacquer(cloudG(338, 398, 0.98, 1) + cloudG(18, 404, 0.8) + water(800, 0.32) +
      range([[6, 560, 852, 64, 68, { seed: 14, flow: 0.55 }], [41, 690, 852, 46, 44, { seed: 15, flow: 0.15 }], [6, 772, 852, 60, 62, { seed: 16, flow: 0.8 }]]) + range([[386, 530, 852, 72, 60, { seed: 23, flow: 0.95 }], [353, 668, 852, 46, 48, { seed: 24, flow: 0.45 }], [384, 760, 852, 66, 60, { seed: 25, flow: 0.1 }]]) + border),
    lacquer(shell(circ(76, 35, 17), [57, 16, 95, 54], { s: 14, seed: 4, flow: 0.2, all: 1 }) + cloudG(62, 48, 0.36) + cloudG(368, 14, 0.62, 1) +
      range([[22, 508, 852, 84, 88, { s: 24, seed: 14, flow: 0.55 }], [140, 736, 852, 62, 54, { s: 24, seed: 17, flow: 0.95 }], [84, 612, 852, 72, 62, { s: 24, seed: 15, flow: 0.15 }]]) + range([[376, 776, 852, 60, 60, { seed: 23, flow: 0.45 }], [318, 806, 852, 50, 54, { seed: 24, flow: 0.1 }]]) + water(824, 0.9) + border));
  // inlay strip for the two long edges of the floor
  { const L = [], r = rng(77); for (let i = 0; i < 20; i++) L.push([`M${f(i * 12 + 0.6)} 1h10.800l${f((r() - 0.5) * 3)} 5h-10.800z`, i / 20 + r() * 0.12]); files["nacre-floor"] = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="9" viewBox="0 0 240 9"><path fill="#0B0807" d="M0 0H240V9H0Z"/>${tiles(L)}<path d="M0 8.200H240" stroke="#D4AF6A" stroke-width="1.200"/></svg>`; }
  // lacquer and frame only, with a few faded gold clouds
  quiet("nacre", lacquer(`<g opacity=".26">${cloudG(300, 150, 0.9, 1) + cloudG(-10, 330, 0.9) + cloudG(330, 560, 1, 1) + cloudG(10, 700, 0.8)}</g>` + water(800, 0.32) + border));
  // the moon behind the hero on the start screen: a full shell disc in a double gold rim, with a crane
  // beside it and one cloud over its upper right side, where the header labels touch it on short phones
  {
    const bank = "M200 54C186 53 185 38 198 36C198 25 212 22 220 28C230 22 246 22 254 27C264 21 284 21 291 28C300 22 316 24 318 35C334 32 342 52 328 54Z";
    files["nacre-moon"] = `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="390" viewBox="0 0 390 390"><defs>${defs}</defs><g stroke-linejoin="round" stroke-linecap="round">${flat(circ(195, 195, 179), LAC) + shell("M27 195A168 168 0 0 1 363 195A168 168 0 0 1 27 195Z", [27, 27, 363, 363], { s: 25, seed: 41, flow: 0.1, edge: 2 }) + gold(circ(195, 195, 178.5), 2) + p(bank, "#231813", ` stroke="${LAC}" stroke-width="5"`) + gold(bank + "M318 35C327 36 328 47 319 47C313 47 313 40 318 40M198 36C207 36 209 46 201 47C196 47 195 42 199 41M328 54H372M206 61H258M284 61H300", 1.7) + crane(62, 44, 0.42, 0, -6, 61)}</g></svg>`;
  }
  // the crane in parts, so its wings can beat; and the shell pieces that catch the light
  {
    const wing = (d, box, o) => shell(d, box, { edge: 1.5, gap: 0.9, all: 1, ...o });
    fx("nacre-crane", [-70, -60, 150, 88], () => gold("M-34 9L-66 17M-33 11L-64 22") + wing("M-36 10C-24 -2 0 -8 20 -3C34 0 44 -8 58 -14C50 -2 38 8 22 10C4 14 -18 14 -36 10Z", [-38, -16, 60, 16], { s: 21, seed: 7, flow: 0.75 }) + `<path d="M56 -14L76 -20L60 -9.500Z" fill="#E8B45A" stroke="${LAC}" stroke-width=".8"/><circle cx="56" cy="-13.500" r="3.200" fill="#C8474B" stroke="none"/>`, defs);
    fx("nacre-wing-far", [-70, -60, 150, 88], () => wing("M10 0C12 -16 24 -32 46 -42C38 -30 36 -14 24 2Z", [8, -44, 48, 4], { s: 21, seed: 6, flow: 0.5 }), defs);
    fx("nacre-wing-near", [-70, -60, 150, 88], () => wing("M-6 2C-22 -10 -30 -30 -58 -42C-46 -44 -38 -41 -31 -36C-34 -44 -40 -49 -46 -53C-30 -53 -16 -42 -6 -28C-1 -20 6 -10 12 -2Z", [-60, -56, 14, 6], { s: 23, seed: 5, flow: 0.1 }), defs);
    // the same cut as the picture underneath, a few pieces of it, paler. skip = shapes that lie in front
    const lit = (d, box, { s = 22, seed, flow, skip = [], take }) => { const [i, c] = clip(d), me = trace(d), front = skip.map(trace), r = rng(seed + 99); let a = "";
      for (const q of vor(seedsIn(box, s, seed), [box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 8], s * 3)) { if (!q.p.some((z) => inside(z, me)) || front.some((o) => q.p.some((z) => inside(z, o))) || r() > take) continue; const u = (q.c[0] - box[0]) / (box[2] - box[0]); a += `<path d="${poly(q.p)}" fill="${mix(ring(flow + 0.62 * u + 0.35), "#FFFFFF", 0.5)}"/>`; }
      return `${c}<g clip-path="url(#${i})" stroke="${LAC}" stroke-width="1.6">${a}</g>`; };
    const side = (list, take) => { const ds = list.map((a) => bell(...a) + "Z"); return `<clipPath id="f"><path d="M14 0H376V829H14Z"/></clipPath><g clip-path="url(#f)">${list.map(([x, top, base, l, r, o], i) => lit(ds[i], [x - l, top, x + r, base], { ...o, skip: ds.slice(i + 1), take })).join("")}</g>`; }; // inside the frame
    fx("nacre-left", [0, 552, 92, 292], () => side([[6, 560, 852, 64, 68, { seed: 14, flow: 0.55 }], [41, 690, 852, 46, 44, { seed: 15, flow: 0.15 }], [6, 772, 852, 60, 62, { seed: 16, flow: 0.8 }]], 0.5));
    fx("nacre-right", [300, 522, 90, 322], () => side([[386, 530, 852, 72, 60, { seed: 23, flow: 0.95 }], [353, 668, 852, 46, 48, { seed: 24, flow: 0.45 }], [384, 760, 852, 66, 60, { seed: 25, flow: 0.1 }]], 0.5));
    fx("nacre-moon", [0, 0, 390, 390], () => lit("M27 195A168 168 0 0 1 363 195A168 168 0 0 1 27 195Z", [27, 27, 363, 363], { s: 25, seed: 41, flow: 0.1, skip: ["M200 58C186 53 185 38 198 36L320 24L334 58Z", "M75 195A120 120 0 0 1 315 195A120 120 0 0 1 75 195Z", "M20 34H108V80H20Z"], take: 0.4 }));
  }
  css.nacre = { bg: LAC, on: "#F6EEDF", onm: "#C2B4A0", panel: "#211815", panel2: "#0E0B0A", text: "#F6EEDF", muted: "#B9AA95", line: "#D4AF6A", shade: "#050302", cta: "#A3262B", down: "#7E1B20", ctat: "#FFF8EC", sel: "#FFE9A8", hot: "#E5484D", floor: "#0E0B0A", floorPic: 'url("bg/nacre-floor.svg") 0 0/240px 9px repeat-x,url("bg/nacre-floor.svg") 0 100%/240px 9px repeat-x,#0E0B0A', fline: "#D4AF6A" };
}

/* ---------- 7. royal gold: foil paper, velvet drape, heraldic banners (no letters) ---------- */
{
  const B = "#FFD968", R1 = "#C2183A", R2 = "#8C0C28", G1 = "#FFC21A", G2 = "#E09A00", P1 = "#6A35C9", P2 = "#46209A", thin = ' stroke-width="2.6"';
  const crown = solid("M-30 18L-36 -12L-18 2L0 -24L18 2L36 -12L30 18Z", G1, G2) + solid("M-31 16H31V28H-31Z", G1, G2, { dx: -6, dy: -4 }) + p(circ(-36, -15, 5) + circ(36, -15, 5), W, thin) + p(circ(0, -28, 6), "#FF3B30", thin) + flat(circ(-16, 22, 2.6) + circ(0, 22, 2.6) + circ(16, 22, 2.6), K);
  const paper = `<pattern id="d" patternUnits="userSpaceOnUse" width="64" height="64"><g fill="#F9C843"><path d="M6 25L2.500 9L11 15L16 5L21 15L29.500 9L26 25ZM6 27.500H26V31H6Z"/><path d="M38 57L34.500 41L43 47L48 37L53 47L61.500 41L58 57ZM38 59.500H58V63H38Z"/><circle cx="48" cy="16" r="2.500"/><circle cx="16" cy="48" r="2.500"/></g></pattern>`;
  const foil = `<pattern id="g" patternUnits="userSpaceOnUse" width="66" height="40" patternTransform="rotate(30)"><path fill="#FFD86B" d="M0 0H23V40H0Z"/><path fill="#F7B21C" d="M22 0H45V40H22Z"/><path fill="#FFF3B8" d="M44 0H66V40H44Z"/></pattern>`;
  const tassel = p("M-5 0H5V7H-5Z", G2) + solid("M-7 7H7L10 30H-10Z", G1, G2, { dx: -4, dy: 0 }) + line("M-3 13L-4 28M3 13L4 28", K, 2);
  const swag = (x, w, dep) => at(x, 0, solid(`M0 -10H${w}V4Q${w / 2} ${dep * 2} 0 4Z`, R1, R2, { dx: 0, dy: -7 }) + line(`M${f(w * 0.14)} 0Q${w / 2} ${f(dep * 1.2)} ${f(w * 0.86)} 0`, R2, 4) + tube(`M0 4Q${w / 2} ${dep * 2} ${w} 4`, G1, 4));
  const drape = (dep) => [[-34, 100], [66, 86], [152, 86], [238, 86], [324, 100]].map(([x, w]) => swag(x, w, dep)).join("") + [66, 152, 238, 324].map((x) => at(x, 4, tassel, 0.95)).join("");
  const banner = (a, b, emblem) => solid("M0 0H64V128L32 106L0 128Z", a, b, { dx: -7, dy: -7 }) + line("M7 6V113L32 96L57 113V6", G1, 3.5) + emblem + tube("M-12 0H76", G1, 7) + p(circ(-14, 0, 7) + circ(78, 0, 7), G1);
  const knot = p("M32 34C40 26 52 34 46 44C56 48 52 62 41 59C38 70 26 70 23 59C12 62 8 48 18 44C12 34 24 26 32 34Z", G1) + p(circ(32, 48, 6), W, thin);
  const quarters = () => { const d = "M-34 -37C-20 -38 -9 -41 0 -45C9 -41 20 -38 34 -37V-4C34 21 17 36 0 46C-17 36 -34 21 -34 -4Z", [i, c] = clip(d); return `${c}<g clip-path="url(#${i})">${flat("M-40 -60H0V0H-40ZM0 0H40V60H0Z", R1) + flat("M0 -60H40V0H0ZM-40 0H0V60H-40Z", P1)}</g>` + line(d + "M0 -45V46M-34 -2H34"); };
  const shield = () => solid("M-44 -46C-26 -46 -12 -50 0 -56C12 -50 26 -46 44 -46V-4C44 28 22 46 0 58C-22 46 -44 28 -44 -4Z", G1, G2, { dx: -4, dy: -5 }) + quarters() + spark(-17, -20, 10, G1) + spark(17, 14, 10, G1) + at(0, -62, crown, 0.72);
  const laurel = line("M-8 66C-44 62 -66 34 -62 -8M8 66C44 62 66 34 62 -8", K, 4) + [[-24, 62, 200], [-44, 48, 230], [-57, 28, 252], [-62, 4, 268], [-60, -18, 290]].map(([x, y, r]) => [0, 1].map((m) => at(m ? -x : x, y, solid("M0 0C4 -10 16 -12 26 -4C18 6 6 8 0 0Z", "#2FB56C", "#148A4B", { dx: 0, dy: -3, sw: 2.6 }), 0.9, m ? 180 - r : r)).join("")).join("");
  const cushion = solid("M-62 34C-70 22 -66 6 -58 0C-30 8 30 8 58 0C66 6 70 22 62 34C66 44 62 54 56 56C28 48 -28 48 -56 56C-62 54 -66 44 -62 34Z", P1, P2, { dx: -4, dy: -10 }) + line("M-60 30C-28 22 28 22 60 30", G1, 4) + at(-62, 52, tassel, 0.7, 20) + at(62, 52, tassel, 0.7, -20) + at(0, -16, crown, 1.15);
  put("gold",
    comic(B, paper + foil, ALL + p(MENU, "url(#g)") + at(0, -14, drape(17)) + at(-18, 166, banner(R1, R2, knot), 0.92) + at(349, 166, banner(P1, P2, knot), 0.92) + spark(20, 430, 11) + spark(374, 392, 13) + spark(362, 470, 7) + spark(12, 590, 8) + at(12, 742, laurel + shield(), 0.84, -5) + at(362, 786, cushion, 0.8, 4)),
    comic(B, paper + foil, ALL + p(SLOPE, "url(#g)", ' stroke-width="2.2"') + at(0, -14, drape(15)) + at(61, 14, banner(R1, R2, knot), 0.38) + at(300, 14, banner(P1, P2, knot), 0.38) + at(40, 806, cushion, 0.86, -5) + at(350, 830, laurel + shield(), 0.72, 6)));
  // gold dust: a loose sheet that drifts down, and sparks that blink
  fx("gold-dust", [0, 0, 390, 300], () => { const r = rng(5); return [...Array(26)].map((_, i) => { const x = 10 + (i * 73) % 374 + r() * 6, y = 14 + r() * 272, k = 4.5 + r() * 4.5; return at(f(x), f(y), flat(i % 3 ? `M0 ${f(-k)}L${f(k * 0.62)} 0L0 ${f(k)}L${f(-k * 0.62)} 0Z` : circ(0, 0, k * 0.42), i % 2 ? W : "#FFF3B8"), 1, f(r() * 80 - 20)); }).join(""); }); // no ink line: words lie over it
  fx("gold-sparks", [0, 0, 70, 130], () => spark(32, 30, 21, W, 5.5) + spark(55, 72, 11) + spark(16, 90, 14, "#FFF6CF") + spark(42, 114, 7));
  quiet("gold", comic(B, paper + foil.replace("#F7B21C", "#FFCF52").replace("#FFF3B8", "#FFE89C"), ALL + flat(PLAY, "url(#g)")));
  css.gold = { bg: B, on: K, onm: "#4A3A33", panel: "#FFFBF0", panel2: "#FBEBC0", text: K, muted: "#6E5D4A", line: K, shade: K, cta: "#B8142F", down: "#8C0C22", ctat: "#FFF6D6", sel: "#7A3BE0", hot: "#E3242B", floor: "repeating-linear-gradient(120deg,#FFF1C2 0 18px,#FFE9A6 18px 36px)", fline: K };
}

/* ---------- 8. galaxy: ringed planet, rocket, cratered moon ---------- */
{
  const B = "#30248A", N1 = "#4733A6", N2 = "#5F41BF", PK = "#FF8FD8", YE = "#FFD84A", CY = "#7CE0FF";
  // the ring goes behind the ball first, then its near half is drawn again in front
  const planet = (a, b, c, rc) => tube("M44 -14C70 -26 78 -24 76 -16C72 0 20 26 -26 34C-62 40 -82 36 -78 26C-76 18 -60 8 -44 0", rc, 7) + solid(circ(0, 0, 44), a, b, { dx: -9, dy: -10, inner: flat("M-60 -26C-20 -12 20 -20 60 -34V-20C20 -6 -20 0 -60 -10ZM-60 10C-20 22 24 14 60 0V8C24 26 -20 34 -60 22Z", c) }) + line("M46 3C24 18 -4 28 -30 34", K, 13) + line("M56 -4C24 18 -4 28 -30 34C-44 37 -56 38 -66 36", rc, 7) + glint(-24, -16, 1.3);
  const rocket = solid("M-13 34L-7 66L0 56L7 66L13 34Z", YE, "#FF7A2E", { dx: 0, dy: -14 }) + solid("M-20 6C-38 14 -40 30 -38 44L-16 32Z", "#FF3B30", "#C41F2C", { dx: -3, dy: -4 }) + solid("M20 6C38 14 40 30 38 44L16 32Z", "#FF3B30", "#C41F2C", { dx: -4, dy: -6 }) + solid("M0 -66C22 -46 28 -10 18 34H-18C-28 -10 -22 -46 0 -66Z", W, "#C9C2E6", { dx: -8, dy: 0, inner: flat("M-40 -80H40V-38H-40Z", "#FF3B30") }) + line("M-19 -38C-8 -34 8 -34 19 -38") + p(circ(0, -10, 11), CY) + line("M-5 -11A6 6 0 0 1 0 -16", W) + line("M-20 24C-8 28 8 28 20 24", K, 2.6);
  const comet = (c) => line("M12 -8L74 -40M16 0L92 -39M10 10L70 -21", K, 9) + line("M12 -8L74 -40M10 10L70 -21", CY, 3.4) + line("M16 0L92 -39", W, 3.4) + solid(circ(0, 6, 15), c, "#E09A00", { dx: -4, dy: -4 }) + glint(-6, 6, 0.7);
  const moon = (x, y, r) => at(x, y, solid(circ(0, 0, r), "#CFC3F5", "#A08FDB", { dx: -10, dy: 12, inner: [[-0.55, -0.62, 0.15], [-0.12, -0.76, 0.1], [-0.3, -0.4, 0.09], [0.12, -0.5, 0.17], [-0.74, -0.24, 0.09], [0.42, -0.72, 0.09]].map(([a, b, c]) => flat(circ(a * r, b * r, c * r), "#A08FDB") + line(`M${f((a - c) * r)} ${f(b * r)}A${f(c * r)} ${f(c * r)} 0 0 1 ${f((a + c) * r)} ${f(b * r)}`, K, 2.6)).join("") }));
  const alien = p("M-14 -34C-16 -46 -20 -48 -24 -50M14 -34C16 -46 20 -48 24 -50") + p(circ(-25, -52, 5) + circ(25, -52, 5), YE) + solid("M-32 4C-34 -26 -16 -38 0 -38C16 -38 34 -26 32 4C30 20 16 26 0 26C-16 26 -30 20 -32 4Z", "#5FE08B", "#22A65A", { dx: -5, dy: -7 }) + p("M-22 -6a9 11 0 1 0 18 0a9 11 0 1 0 -18 0ZM4 -6a9 11 0 1 0 18 0a9 11 0 1 0 -18 0Z", W) + flat(circ(-11, -4, 4.5) + circ(11, -4, 4.5), K) + line("M-7 13C-3 17 3 17 7 13");
  const r = rng(12), calm = (x) => x > 80 && x < 310 && r() < 0.72, small = (n) => { let a = "", b = ""; for (let i = 0; i < n;) { const x = f(r() * 390), y = f(r() * 844); if (calm(x)) continue; if (i++ % 3) a += `M${x} ${y}h0`; else b += `M${x} ${y}h0`; } return line(a, "#B9A9F2", 3) + line(b, W, 4.5); };
  const defs = dots("#3A2D9A"), p1 = [PK, "#D95BB0", "#FFC3E9", YE], p2 = [CY, "#2F9BD6", "#C6F3FF", PK];
  put("galaxy",
    comic(B, defs, ALL + face("M150 -8C120 40 190 70 160 120C130 170 60 150 40 210C24 256 -4 250 -8 262V640C40 600 60 640 110 580C160 520 150 470 220 440C300 410 280 340 340 320C370 310 380 280 398 274V-8Z", N1, tone(150, 0, 240, N2, 90) + tone(-10, 400, 230, N2, -90)) + small(46) + at(350, 208, planet(...p1), 0.86, -4) + at(26, 578, rocket, 0.95, 24) + at(20, 296, comet(YE), 0.78) + spark(24, 130, 9) + spark(366, 330, 10, CY) + spark(376, 520, 13) + spark(350, 566, 7, PK) + spark(20, 420, 10, PK) + at(342, 768, alien, 0.6, -8) + moon(402, 878, 120) + at(16, 768, planet(...p2), 0.5, 10)),
    comic(B, defs, ALL + face("M-8 758C50 738 92 778 156 756C216 736 262 764 322 736C352 722 376 726 398 712V852H-8Z", N1, low(N2), 2.2) + small(44) + at(74, 36, planet(...p1), 0.3, -4) + at(312, 34, rocket, 0.38, 30) + spark(26, 26, 9, YE) + spark(372, 28, 11) + spark(230, 22, 7, CY) + spark(6, 224, 8, PK) + at(300, 798, comet(YE), 0.6) + at(108, 786, alien, 0.6, 12) + moon(30, 872, 118) + at(352, 820, planet(...p2), 0.62, 8)));
  fx("galaxy-comet", [-20, -52, 176, 80], () => line("M12 -6L104 -34M16 4L148 -36M12 13L96 -12", K, 10) + line("M12 -6L104 -34M12 13L96 -12", CY, 4) + line("M16 4L148 -36", W, 4) + solid("M0 -15C4 -15 5 -5 8 -3C12 -1 18 0 17 4C16 8 8 8 6 11C5 15 9 21 5 22C0 23 -3 16 -7 16C-12 16 -15 22 -18 18C-20 14 -13 9 -13 5C-14 0 -20 -4 -17 -8C-14 -11 -8 -6 -5 -8C-2 -10 -4 -15 0 -15Z", YE, "#F2A21A", { dx: -3, dy: -3 }));
  fx("galaxy-sparks", [0, 0, 70, 130], () => spark(34, 32, 22, W, 5.5) + spark(56, 78, 11, PK) + spark(16, 92, 14, CY) + spark(44, 116, 7));
  { const Q = "#4131A0"; quiet("galaxy", comic(B, dots("#372A95"), ALL + flat("M-8 470C40 500 20 560 80 580C140 600 110 660 160 690C210 720 180 780 230 800C250 810 250 840 256 852H-8Z", "#3B2C9C") + flat("M398 -8V262C340 250 356 190 300 170C250 150 262 90 214 60C190 44 196 10 190 -8Z", "#392B99") + flat(circ(352, 214, 34) + circ(30, 330, 16) + circ(404, 880, 120), Q) + line("M300 236C330 238 400 208 404 190", Q, 7) + line([[60, 130], [150, 246], [330, 420], [24, 520], [250, 600], [120, 700], [366, 660], [210, 330], [92, 420], [300, 90]].map(([x, y]) => `M${x} ${y}h0`).join(""), "#5A45B8", 4.5))); }
  css.galaxy = { bg: B, on: W, onm: "#DCD3FF", panel: "#1D1557", panel2: "#130D3D", text: W, muted: "#BDB0EC", line: "#EDE6FF", shade: K, cta: YE, down: "#F2B21A", ctat: K, sel: PK, hot: "#FF4438", floor: "radial-gradient(circle at 25% 30%,#3F3192 1.6px,transparent 2px) 0 0/34px 34px,radial-gradient(circle at 75% 80%,#4F40A8 1.2px,transparent 1.6px) 0 0/34px 34px,#1D1557", fline: "#EDE6FF" };
}

/* ---------- write ---------- */
let sheet = `/* Themes. Made by tools/art/themes.mjs, do not edit by hand.
   One class = one set of colours, plus rules that paint its pictures. The pictures are written as
   plain rules, not variables, so every browser resolves url() from this file. Text on the floor
   uses --text. Each theme has three pictures: menu (start screen, login), play (game table, thumbnails)
   and calm (every other screen, so words stay readable). On dark themes, words that lie on a picture
   get an outline in the background colour: unseen on plain ground, a dark edge over a bright piece.
   html.board-skin-X is there to win over the :root defaults of a later stylesheet; a
   thumbnail or try-on table carries its own theme class and beats the one on <html>. */
`;
for (const id of ["midnight", "marble", "neon", "ocean", "felt", "nacre", "gold", "galaxy"]) {
  const c = css[id], me = ".board-skin-" + id, pic = (s) => `background:url("bg/${id}-${s}.svg") center/cover no-repeat,${c.bg}`;
  sheet += `${me},html${me}{
  --on-bg:${c.on};--on-bg-muted:${c.onm};
  --panel:${c.panel};--panel2:${c.panel2};--text:${c.text};--muted:${c.muted};
  --line:${c.line};--shade:${c.shade};
  --cta:${c.cta};--cta-down:${c.down};--cta-text:${c.ctat};
  --sel:${c.sel};--hot:${c.hot};
  --floor-bg:${c.floor};--floor-line:${c.fline};
}
html${me} body{${pic("calm")}}
html${me} .login-gate{${pic("menu")}}
html${me} body:has(#screen-start:not(.hidden)){${pic("menu")}}
html${me} #screen-game,html${me} .coll-stage-table,:root .coll-stage-table${me},.theme-thumb${me}{${pic("play")}}
${c.on === K ? "" : `html${me} :is(#screen-start,#screen-game) .rd>span:not(.side-badge),html${me} #screen-start :is(.coin-pill b,.title-sub,.start-foot){text-shadow:${[[2, 0], [-2, 0], [0, 2], [0, -2], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]].map(([x, y]) => `${x}px ${y}px 0 ${c.bg}`).join(",")}}\n`}${id === "nacre" ? `html${me} .start-hero::before{content:"";position:absolute;z-index:-2;left:50%;top:calc(var(--hero)*.52);width:calc(var(--hero)*1.387);aspect-ratio:1;transform:translate(-50%,-50%);background:url("bg/nacre-moon.svg") center/contain no-repeat;pointer-events:none}\n` : ""}${c.floorPic ? `html${me} .board-row,.theme-thumb${me} .tt-floor{background:${c.floorPic}}\n` : ""}`.replace(/#fff\b/g, "#FFFFFF");
}
writeFileSync(new URL("themes.css", OUT), sheet);
for (const [n, s] of Object.entries(files)) {
  const kb = Buffer.byteLength(s) / 1024; writeFileSync(new URL(n + ".svg", BG), s);
  console.log((n + ".svg").padEnd(20), kb.toFixed(1) + " KB", kb > (n.startsWith("nacre") ? 70 : 40) ? "TOO BIG" : "", /NaN|undefined/.test(s) ? "BAD VALUE" : "");
}
