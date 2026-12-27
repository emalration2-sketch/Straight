// Name-tag borders, bundle b: node tools/art/borders-b.mjs -> art/borders-b.css
// Geometry and helpers are in bd-lib.mjs. Every keyframe is called tb-<border>, so the bundles never collide.
import { K, W, FAR, pt, poly, P, line, ink, at, dot, HOLO, GOLD, band, plate, out, add as add0, lean, bar, BAR, shine, piece as piece0, TT, glint, emit } from "./bd-lib.mjs";

const tail = [], keys = (name, body) => tail.push(`@keyframes tb-${name}{${body}}`);
const n1 = (n) => +n.toFixed(1), sh = (d, fill = K, w = 2.2, k = 2.2) => P(d, fill, `${ink(w)} transform="translate(${k} ${k})"`);
// an outline that is drawn more than once (shadow, face, rim, line) is written once and used again
const once = (body) => {
  const seen = {}, ids = []; for (const [, d] of body.matchAll(/<path d="([^"]{50,})"/g)) seen[d] = (seen[d] ?? 0) + 1;
  const o = body.replace(/<path d="([^"]{50,})"([^>]*)\/>/g, (m, d, more) => { if (seen[d] < 2) return m; if (!ids.includes(d)) ids.push(d); return `<use href="#${"ABCDEFGH"[ids.indexOf(d)]}"${more}/>`; });
  return (ids.length ? `<defs>${ids.map((d, i) => `<path id="${"ABCDEFGH"[i]}" d="${d}"/>`).join("")}</defs>` : "") + o;
};
const add = (id, look, body) => add0(id, look, once(body)), piece = (id, el, w, at, anim, body, more) => piece0(id, el, w, at, anim, once(body), more);
const flat = (d, ...more) => plate(d, ...more).replace(sh(d, K, 2), ""); // a plate without its shadow
const css = (id, el, rules) => out(`.name-tag.border-${id} .${el}`, rules);
// the part of a drawing left or right of x
const cutL = (body, x) => `<clipPath id="q"><path d="M-400 -20H${x}V50H-400Z"/></clipPath><g clip-path="url(#q)">${body}</g>`, cutR = (body, x) => `<clipPath id="q"><path d="M${x} -20H60V50H${x}Z"/></clipPath><g clip-path="url(#q)">${body}</g>`;
// a soft tube along points [x, y, half width]. seg(a, b) is a stretch of it, a and b from 0 to 1; g0 and g1 pick a lengthwise strip (-1 .. 1).
const tube = (pts, n = 5) => {
  const c = [], q = [pts[0], ...pts, pts.at(-1)];
  for (let i = 1; i < q.length - 2; i++) for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, [a, b, d, e] = q.slice(i - 1, i + 3); c.push([0, 1, 2].map((m) => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t ** 3))); }
  const N = c.length - 1, on = (i, g) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [c[i][0] - g * (b[1] - a[1]) / l * c[i][2], c[i][1] + g * (b[0] - a[0]) / l * c[i][2], Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI]; };
  const seg = (a = 0, b = 1, g0 = -1, g1 = 1) => { const i0 = Math.round(a * N), i1 = Math.round(b * N), r = [...Array(i1 - i0 + 1)].map((_, i) => i0 + i), s = (i, g) => on(i, g).slice(0, 2).map(n1).join(" "), h = n1(c[N][2]); return `M${r.map((i) => s(i, g1)).join("L")}${b === 1 && g1 - g0 === 2 ? `A${h} ${h} 0 0 0 ` : "L"}${r.reverse().map((i) => s(i, g0)).join("L")}`; };
  return { d: seg(), seg, on: (t, g) => on(Math.round(t * N), g), hw: (t) => c[Math.round(t * N)][2] };
};

/* ---------- 심장 박동 ---------- */
{ const d = `M${FAR} 1.250H-68L-64.500 -2.500L-61 1.250H-57L-51.500 -9.500L-46 5.500L-43 1.250H-8V30.750H${FAR}Z`, pull = 5;
  const h = "M0 15C-9 8 -17 2 -17 -6C-17 -12 -13 -15 -8.500 -15C-4.500 -15 -1.500 -13 0 -9.500C1.500 -13 4.500 -15 8.500 -15C13 -15 17 -12 17 -6C17 2 9 8 0 15Z", horn = "M-5 -12C-5 -17 -8 -19 -16 -20M-7 -17.500L-4.500 -25M-11 -19.500L-11.500 -25.500M5 -12C5 -17 8 -19 16 -20M7 -17.500L4.500 -25M11 -19.500L11.500 -25.500";
  add("deer", { pull, halo: "#FFD6E2", title: "#B3185C", pad: 27 }, plate(d, "#FFD6E2", band(25, "#FFB0C8"), HOLO, 5));
  piece("deer", "td-c", 60, [-3.500, 17], `tb-deer ${TT}`, at(-3.5, 17.5, 0, line(horn, K, 6) + sh(h) + line(horn, "#C98A4B", 2.6) + P(h, "#FF3B6B") + P("M16.500 -9C18 0 9 8 0 15C-4 12 -8 9 -11 5.500C2 7 13 2 16.500 -9Z", "#D11F4F") + line("M-15.500 0H-9.500L-6.500 -6.500L-1 8L3.500 -3L5.500 0H15.500", W, 2.5) + line("M-12.500 -7C-12 -9.500 -10.500 -10.800 -8.500 -11", W, 2.4) + line(h, K, 2.2), .96), { pull });
  shine("deer", d, 3.6, { pull, bar: line("M-4 16H9L13 10L17 21L23 1L29 30L33 16H50", "#FF3B6B", 2.6) });
  keys("deer", "0%,24%,60%,100%{transform:none}30%{transform:scale(1.18)}36%{transform:scale(.95)}42%{transform:scale(1.14)}50%{transform:scale(.98)}"); }

/* ---------- 덥석 ---------- */
{ const pull = 7, up = `M${FAR} -1H-82C-80 -8 -74 -10.800 -67 -10.800C-59 -10.800 -55 -7 -53 -1.500C-40 .500 -26 .500 -14 -1.500C-10 -7.500 6 -8.500 11 -2C15 4 11 9.500 4 9C-3 8 -8 5.500 -16 5.500H${FAR}Z`, low = `M${FAR} 27H-14C-6 27 -1 24.500 5 22.500C11 21 14 24.500 12 28C10 31.500 4 32.500 -4 32.500H${FAR}Z`;
  const row = (id, x, tooth) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="13" height="40" patternTransform="translate(${x} 0)"><path d="${tooth}" fill="#fff" ${ink(1.7)}/></pattern>`, teethU = row("s", -28.5, "M2.900 5L6.500 10.500L10.100 5Z") + P("M-400 4H-17V12H-400Z", "url(#s)"), teethL = row("u", -35, "M2.900 27.500L6.500 22L10.100 27.500Z") + P("M-400 20H-20V28H-400Z", "url(#u)");
  const upper = teethU + P("M-12 6L-6 17L-1 8Z", HOLO, ink(1.8)) + P("M4 8L7.500 15L10.500 6Z", W, ink(1.8)) + P(up, "#3FA34D") + P("M-400 5.500V2.500H-16C-8 2.500 -2 5 4 5.500C9 5.500 12 3 12 -.500C14.500 5 11 9.500 4 9C-3 8 -8 5.500 -16 5.500Z", "#2A7A3A") + line(up, K, 2.2) + dot(5, -3, 1.6, K);
  add("croc", { pull, text: W, title: "#FFC2CC", halo: "#6E1020", pad: 31 }, P(low, K, `${ink(2.2)} transform="translate(2.2 2.2)"`) + P(`M${FAR} 0H-46V5H2V28H${FAR}Z`, "#B5283C") + P(`M${FAR} 21H2V30H${FAR}Z`, "#8A1A2C") + line("M2 5V26", K, 2.2) + teethL + P("M-6 26L-1.500 15.500L4 23.500Z", HOLO, ink(1.8)) + P(low, "#6CCB4A") + P(`M${FAR} 30H-4C5 30 10 28.500 12.500 25C13 30 8 32.500 -4 32.500H${FAR}Z`, "#3FA34D") + line(low, K, 2.2) + cutL(upper, -44) + dot(-67, -3.5, 5, "#FFE27A", 1.9) + line("M-67 -6.500V-.500", K, 2.4));
  piece("croc", "td-c", 68, [-46, 2], `tb-croc ${TT}`, P("M-46.500 3H2V15H-46.500Z", "#B5283C") + line("M2 5V14", K, 2.2) + `<clipPath id="r"><path d="M3 -20H60V50H3Z"/></clipPath><g clip-path="url(#r)">${sh(up)}</g>` + cutR(upper, -47.500), { pull });
  shine("croc", `M${FAR} 6H0V26H${FAR}Z`, 4, { pull, bar: bar(BAR, "#FF6F7E", .5) });
  keys("croc", "0%,24%,54%,100%{transform:none}31%{transform:skewY(-10deg)}34.500%{transform:skewY(2.500deg)}37%{transform:none}44%{transform:skewY(-10deg)}47.500%{transform:skewY(2.500deg)}50%{transform:none}"); }

/* ---------- 날름 ---------- */
{ const d = `M${FAR} 1.250H-20C-10 1.250 -4 8 -4 16S-10 30.750 -20 30.750H${FAR}Z`, pull = 5;
  const head = "M-33 9C-32 4 -25 3 -19 1C-14 -4 -6 -10 10.500 -10.500C7 -4 12.500 3 13 13C13 25 5 32.500 -5 32.500C-13 32.500 -19 26 -24 20C-30 17 -34 14 -33 9Z", hue = ["#19C3B2", "#8B5BFF", "#FF4F93"];
  add("chameleon", { pull, halo: "#A6E22E", title: "#3E6B00", pad: 34.5 }, plate(d, "#A6E22E", band(25, "#78B81A"), HOLO, 5)
    + sh(head) + P(head, "#A6E22E") + P("M10.500 -10.500C7 -4 12.500 3 13 13C13 25 5 32.500 -5 32.500C-13 32.500 -19 26 -24 20C-8 28 4 16 3 4C3 -2 6 -8 11 -10.500Z", "#78B81A") + P("M-2 -8.800L4.500 -10C3 -2 6 3 7.500 12C8 17 6 21 3 22C3 12 -2 2 -2 -8.800Z", HOLO, ink(1.500)) + line(head, K, 2.2) + P("M-33 9C-26 11.500 -18 13.500 -11 19C-16 21.500 -21 21.500 -24 20C-30 17 -34 14 -33 9Z", "#8E0F3C", ink(1.900)) + dot(-9, 6, 8, "#19C3B2", 2.2) + dot(-10, 5.500, 5, W, 1.8) + dot(-12.200, 4, 2.4, K));
  const tongue = "M-26 14C-37 8 -46 4 -57 -2";
  piece("chameleon", "td-b", 100, [-26, 14], `tb-chameleon ${TT}`, line(tongue, K, 7.6) + line(tongue, "#FF4F93", 3.6) + dot(-59, -2.500, 5, "#FF4F93", 2) + line("M-61.500 -3.500L-60 -4.800", W, 1.500) + at(-67, -4, 8, P("M1 -2C-1 -9 7 -8 4 -1ZM-1 -2C-7 -8 -10 -2 -3 .500Z", "#DDF6FF", ink(1.500)) + `<ellipse rx="5.200" ry="3.800" fill="${K}"/>` + dot(-3.4, -.8, 1.5, "#FF3B30")), { pull });
  shine("chameleon", d, 4.2, { pull, bar: hue.map((c, i) => P(lean(i * 11, 11.4), c, 'fill-opacity=".8"')).join("") });
  keys("chameleon", "0%,34%,72%,100%{transform:none}38%{transform:scale(.05)}56%{transform:scale(.05)}60%{transform:scale(1.12)}65%{transform:scale(.96)}"); }

/* ---------- 라떼 ---------- */
{ const d = `M${FAR} 3.500H-13V17C-13 25 -18 30.750 -26 30.750H${FAR}Z`, pull = 5, grip = "M-14 9.500H-3C6.500 9.500 6.500 24.500 -5 24.500H-15", flip = 'transform="scale(-1 1)"';
  const ear = "M-7 -3C-11.500 -5 -13.500 -9 -12 -12C-8.500 -12.500 -5 -9.500 -4 -6Z", inner = "M-8 -5C-10 -6.500 -11 -8.500 -10.800 -10.300C-8.500 -9.800 -7 -8 -6 -6Z";
  const pal = at(-43, 1.5, 0, P(ear, "#FFE3BE", ink(2)) + P(ear, "#FFE3BE", `${ink(2)} ${flip}`) + P(inner, "#FF9DB4") + P(inner, "#FF9DB4", flip) + P("M-8 8.500C-8 4 -10 -5 0 -5S8 4 8 8.500Z", "#FFE3BE", ink(2)) + `<ellipse cy="4.200" rx="5" ry="3.800" fill="${W}"/>` + P("M-7 -1H-2V1A2.500 2.500 0 0 1 -7 1ZM2 -1H7V1A2.500 2.500 0 0 1 2 1Z", W) + dot(-3.9, .8, 1.4, K) + dot(4.8, .8, 1.4, K) + line("M-7.200 -.800H-2M2 -.800H7.200", K, 1.700) + P("M-1.800 2.600H1.800L0 4.400Z", K, ink(.8)) + P("M-6 -2.500C-9.500 -3 -9 -7.500 -5.500 -7.300C-5 -10.800 -1.500 -11 0 -9.500C1.500 -11 5 -10.800 5.500 -7.300C9 -7.500 9.500 -3 6 -2.500C4.500 -1.300 3 -2 2 -3.300C1 -2 -1 -2 -2 -3.300C-3 -2 -4.500 -1.300 -6 -2.500Z", W, ink(1.800)));
  const foam = "M-76 4.500C-78 0 -74.500 -2.500 -71 -1C-69.500 -4.500 -63.500 -4 -62 -.800C-57.500 -1.500 -56 1.500 -57 4C-54 4 -53 6.500 -50 6.500S-46 5.500 -43 5.500S-38 6.500 -35.500 6.500S-31 5 -29 4.500C-29.500 .500 -26 -2 -22.500 -.800C-21 -4.500 -14.500 -4.500 -13 -.500C-8 -1.500 -4.500 2.500 -6.500 6.500C-8 9.500 -11.500 9.500 -13 8C-15 14 -21 13 -21.500 8.500H-58C-61 8.500 -62 7.500 -64 7.500C-67 8.500 -74.500 8.500 -76 4.500Z";
  add("alpaca", { pull, halo: "#FFE3BE", title: "#7A4420", pad: 32 }, line(grip, K, 8, 'transform="translate(2.200 2.200)"') + line(grip, K, 8) + line(grip, HOLO, 3.800) + P(`M${FAR} 30H0C0 33 -4 34 -8 34H${FAR}Z`, "#4FC3A1", ink(2)) + plate(d, "#FFE3BE", P(`M${FAR} 23.500C-150 21.500 -120 26 -90 23.500S-40 22 -20 24S0 21 4 19V40H${FAR}Z`, "#C98650") + band(27.500, "#6B3F22") + P(`M${FAR} -3V7C-170 9.500 -150 5 -120 7.500S-84 9 -66 7V-3Z`, W) + line("M-18 16V20", W, 2.6)));
  piece("alpaca", "td-b", 94, [-43, 10], `tb-alpaca ${TT}`, pal, { pull });
  shine("alpaca", d, 4.8, { pull });
  piece("alpaca", "td-c", 104, [0, 0], "", P(foam, W, ink(1.900)) + line("M-72 2.500C-71 4.500 -69 5 -67 4M-19 3C-18.500 5.500 -16 6.500 -14 5.500", "#D9C6B0", 1.600), { pull });
  keys("alpaca", "0%,22%,74%,100%{transform:none}30%{transform:translateY(11px)}40%{transform:translateY(-3px) rotate(-9deg)}50%{transform:rotate(9deg)}60%{transform:rotate(-5deg)}"); }

/* ---------- 마이크 ---------- */
{ const d = `M${FAR} 2.500H-56C-46 2.500 -40 -.500 -28 -.500V32.500C-40 32.500 -46 29.500 -56 29.500H${FAR}Z`, pull = 3.4;
  const mesh = `<pattern id="s" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><path d="M0 0h6v6H0z" fill="#E3DCEE"/><path d="M0 0H6M0 0V6" stroke="#6F628C" stroke-width="1.800"/></pattern>`;
  add("parrot", { pull, text: W, title: "#FFE27A", halo: "#4B16A8", pad: 35 }, plate(d, "#6A2BD9", band(25.5, "#4B16A8") + P("M-33 -4H20V40H-33Z", "#FFD400", ink(1.800)) + P(`M${FAR} 5H-36V6.500H${FAR}Z`, "#9B6BFF")));
  piece("parrot", "td-c", 50, [-30, 16], `tb-parrot ${TT}`, mesh + `<circle cx="-5" cy="16" r="16.200" fill="${K}" ${ink(2.2)} transform="translate(2.200 2.200)"/>` + dot(-5, 16, 16.2, "url(#s)") + P("M10.500 9.500A16.200 16.200 0 0 1 -14 29.500C2 31 9 20 10.500 9.500Z", "#6F628C", 'fill-opacity=".550"') + P("M-9 -1L-3 -1.500V33.500L-9 33Z", HOLO, ink(1.800)) + line("M-17 11C-16.500 8 -15 6 -13 4.500", W, 2.6) + `<circle cx="-5" cy="16" r="16.200" fill="none" ${ink(2.2)}/>` + P("M-28 -1.500H-20.500V33.500H-28Z", "#FF3B30", ink(2.2)), { pull });
  piece("parrot", "td-b", 92, [-56, 2], `tb-parrot-b ${TT}`, at(-57, 0, 6, line("M-1 0V-8.500L7.500 -7V2", K, 5.400) + line("M-1 0V-8.500L7.500 -7V2", "#FFD400", 2.200) + `<ellipse cx="-3" cy="0" rx="3.800" ry="3" fill="#FFD400" ${ink(1.900)}/><ellipse cx="5.500" cy="2" rx="3.800" ry="3" fill="#FFD400" ${ink(1.900)}/>`), { pull });
  out(".name-tag.border-parrot", "--t:4s");
  keys("parrot", "0%,20%,66%,100%{transform:none}27%{transform:rotate(-9deg)}35%{transform:rotate(7deg)}43%{transform:rotate(-8deg)}51%{transform:rotate(6deg)}59%{transform:rotate(-3deg)}");
  keys("parrot-b", "0%,24%,72%,100%{transform:none}32%{transform:translateY(-7px) rotate(-14deg)}40%{transform:none}48%{transform:translate(-3px,-8px) rotate(12deg)}56%{transform:none}64%{transform:translateY(-3px)}"); }

/* ---------- 달걀 ---------- */
{ const zig = "M-23 -1L-17 5L-23 10L-15 15.500L-22 21L-16 26.500L-22 32.500", d = `M${FAR} 1.250H-72C-54 1.250 -42 -1 -23 -1${zig.slice(7)}C-42 32.500 -54 30.750 -72 30.750H${FAR}Z`, pull = 5;
  const cap = "M-19 5.500L-14 9.500L-9.500 4.500L-4.500 8.500L.500 3.500L5 6.500C7 -3 0 -10 -7.500 -10C-15.500 -10 -20.500 -3 -19 5.500Z";
  add("rooster", { pull, halo: "#FFFBF0", title: "#C22A1E", lvPlate: W, pad: 30 }, plate(d, "#FFFBF0", P(`M${FAR} 24.500H-72C-52 24.500 -34 26 -26 5L0 0V40H${FAR}Z`, "#BFEFE0") + line(zig, K, 9.5) + line(zig, HOLO, 6.5)));
  piece("rooster", "td-c", 52, [-10, 18], `tb-rooster ${TT}`, `<circle cx="-7" cy="17" r="14.500" fill="${K}" ${ink(2.2)} transform="translate(2.200 2.200)"/>` + dot(-7, 17, 14.5, "#FFD93B") + P("M7.300 14C9 25 0 33 -10 31C-13 30 -15 29 -17 27C-2 30 6 24 7.300 14Z", "#FFB21A") + dot(-10, 14.5, 2.3, K) + dot(-10.8, 13.7, .8, W) + line("M3 11.800L-.500 14L3 16", K, 2) + P("M-8 17.500L-1 17L-4 22Z", "#FF7A1F", ink(1.700)) + dot(-12.5, 20, 2, "#FF9DB4") + dot(3.4, 20, 2, "#FF9D5A") + `<circle cx="-7" cy="17" r="14.500" fill="none" ${ink(2.2)}/>` + sh(cap, K, 2, 1.500) + P(cap, "#FFFBF0") + P("M5 6.500C7 -3 0 -10 -7.500 -10C1 -5 1 0 .500 3.500Z", "#BFEFE0") + line("M-14.500 -1C-14 -4 -12 -6 -10 -6.500", "#7FE0C8", 2) + line(cap, K, 2.2), { pull, more: ";z-index:-2" });
  shine("rooster", d, 4.2, { pull, bar: bar(BAR, "#7FE0C8") });
  keys("rooster", "0%,24%,82%,100%{transform:none}32%,42%{transform:translate(-17px,3px)}50%{transform:translate(2px,-2px) rotate(8deg)}56%{transform:translate(1px,0) rotate(-6deg)}63%{transform:rotate(8deg)}70%{transform:rotate(-3deg)}"); }

/* ---------- 꿀 ---------- */
{ const d = `M${FAR} 1.250H-18V30.750H-38C-41 30.750 -41 32.700 -45 32.700S-49 30.750 -52 30.750H-86C-89 30.750 -89 32.700 -93 32.700S-97 30.750 -100 30.750H${FAR}Z`, pull = 9.5;
  const hex = (x, y, r = 8) => poly([0, 60, 120, 180, 240, 300].map((a) => pt(x, y, r, a))), cells = [[-18, -3.2, "#FF9200"], [-18, 10.66, "#8A4B00"], [-18, 24.5, HOLO], [-6, 3.7, "#FFD400"], [-6, 17.6, "#FFB000"], [6, 10.66, "#FF9200"]];
  const drip = "M1 15C3.500 17 2.800 21 2.300 24.500C1.300 32.500 11.300 32.500 10.300 24.500C9.800 21 9 17 11.500 15Z";
  add("bee", { pull, halo: "#FFB000", title: "#6B3200", pad: 33.5 }, plate(d, "#FFB000", band(25, "#E88A00") + line("M-300 5.800H-140M-130 5.800H-74M-66 5.800H-60", "#FFE27A", 2.400)) + cells.map(([x, y]) => P(hex(x, y), K, `${ink(2.4)} transform="translate(2.200 2.200)"`)).join("") + cells.map(([x, y, c], i) => P(hex(x, y), c, ink(2.400)) + (i === 1 ? P(hex(x, y, 4.2), "#5E3200") : line(`M${n1(x - 4.2)} ${n1(y - .5)}L${n1(x - 2.2)} ${n1(y - 3.8)}`, W, 1.800))).join(""));
  piece("bee", "td-c", 40, [6, 15], `tb-bee ${TT}`, `<g transform="translate(2 1.800)">${P(drip, K, ink(2))}</g>` + P(drip, "#FF9200", ink(2.200)) + P("M-.500 13H12.500L10.500 16.800H1.500Z", "#FF9200") + line("M4.500 22C4 24 3.900 25.500 4.400 27", W, 1.700), { pull });
  shine("bee", `M${FAR} 1.250H-26V30.750H${FAR}Z`, 4.4, { pull, bar: bar(BAR, "#FFE99A") });
  keys("bee", "0%,24%,84%,100%{transform:none}48%{transform:scale(.8,1.5)}54%{transform:scale(.9,1.25)}60%{transform:scale(1.12,.7)}68%{transform:scale(.95,1.12)}76%{transform:scale(1.02,.95)}"); }

/* ---------- 대롱대롱 ---------- */
{ const d = `M${FAR} 1.250H-15Q-26 8.500 -15 16Q-26 23.500 -15 30.750H${FAR}Z`, pull = 7.5, arm = "M-34 1.250C-25 1 -20 -8 -8 -8H2", legs = "M-5 8C-10 3 -12 5 -12.500 10M-6 11C-11 9 -13 12 -12.500 16M7 8C12 3 14 5 14.500 10M8 11C13 9 15 12 14.500 16";
  add("spider", { pull, text: W, title: "#D9C6FF", halo: "#2A2150", pad: 33 }, plate(d, "#2A2150", band(26, "#1C1538") + line([...Array(18)].map((_, i) => `M${-36 - i * 18} 4Q${-45 - i * 18} 13 ${-54 - i * 18} 4M${-45 - i * 18} 4V8`).join(""), "#7B5FD0", 1.400), HOLO, 5) + line(arm, K, 6.4) + line(arm, W, 2.400));
  const spin = line("M1 -8V3", K, 4) + line("M1 -8V3", W, 1.600) + line(legs, K, 4.200) + line(legs, "#7B4BD6", 1.300) + dot(1, 9.5, 8.6, "#7B4BD6", 2.2) + P("M9 7C10.500 14 4 19 -2.500 17C4 15 7.500 11.500 9 7Z", "#5B2FB0") + dot(-2.6, 9, 3.4, W, 1.5) + dot(4.6, 9, 3.4, W, 1.5) + dot(-1.8, 9.8, 1.5, K) + dot(3.8, 9.8, 1.5, K) + P("M-1 14.300H3L2 16L1 14.500L0 16Z", W, ink(.6)) + P("M-5.500 19.500H7.500V31H-5.500Z", "#FF3B6B", ink(2)) + P("M4.500 20.500H6.500V30H4.500Z", "#C41E4C") + P("M-.500 19.500H2.500V31H-.500Z", "#FFD400") + P("M1 20C-5 20.500 -5.500 15.500 -2.500 16C-.500 16.500 1 18 1 20C1 18 2.500 16.500 4.500 16C7.500 15.500 7 20.500 1 20Z", "#FFD400", ink(1.500));
  piece("spider", "td-c", 60, [1, -8], `tb-spider ${TT}`, `<g transform="translate(2 1.800)">${dot(1, 9.5, 8.6, K, 2) + P("M-5.500 19.500H7.500V31H-5.500Z", K, ink(2))}</g>` + spin, { pull });
  shine("spider", d, 4.6, { pull, bar: bar(BAR, "#B79CFF") });
  keys("spider", "0%,22%,82%,100%{transform:none}30%{transform:rotate(20deg)}40%{transform:rotate(-15deg)}50%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}70%{transform:rotate(4deg)}"); }

/* ---------- 토스트 ---------- */
{ const d = `M${FAR} 2H-31C-35 -3 -30 -6.500 -22 -6C-10 -5.500 5 -7.500 8.500 2C10 7 7 10 6.500 14C7 18 10 21 8.500 26C5 34.500 -10 32.500 -22 32.700C-30 33 -36 31 -31 28H${FAR}Z`, pull = 2;
  const slice = "M-10.500 14V1.500C-15 -1 -14 -9.500 -7 -9.800C-3 -10 -2 -8.500 0 -8.500S3 -10 7 -9.800C14 -9.500 15 -1 10.500 1.500V14Z";
  add("toast", { pull, halo: "#FFE9B8", title: "#8A4A12", pad: 29 }, plate(d, "#FFE9B8", P(`M${FAR} 21.500H-26C-10 22 0 24 2 4L20 0V40H${FAR}Z`, "#FFD690") + line(d, "#E39A4A", 9.600) + line(d, "#C77A30", 6.800)) + P("M-24 10C-25 4 -17 5 -12 5C-6 4.500 -2 6 -3 11C-4 14 -2 17 -4 21C-6 25 -10 21 -13 23C-17 25 -20 23 -20 19C-19 16 -23 14 -24 10Z", "#FFC21A", ink(1.500)) + at(-12.500, 13, 14, P("M-6 -5H5L7 -3V6H-4L-6 4Z", "#FFE95C", ink(1.900)) + P("M-6 -5L-4 -3V6L-6 4ZM-4 -3H7V-1.500H-4Z", W)) + P("M-78 1H-44A2 2 0 0 1 -42 3V6.500H-80V3A2 2 0 0 1 -78 1Z", HOLO, ink(2)));
  piece("toast", "td-b", 104, [-61, 0], `tb-toast ${TT}`, at(-61, 0, 0, P(slice, "#FFE9B8") + `<clipPath id="i"><path d="${slice}"/></clipPath><g clip-path="url(#i)">${line(slice, "#C77A30", 7)}</g>` + line(slice, K, 2)), { pull, more: ";z-index:-2" });
  shine("toast", d, 4.2, { pull });
  keys("toast", "0%,24%,76%,100%{transform:none}30%{transform:translateY(6px)}36%{transform:translateY(-9px) rotate(-6deg)}44%{transform:translateY(-10px) rotate(5deg)}52%{transform:translateY(1px)}58%{transform:translateY(-4px)}65%{transform:none}"); }

/* ---------- 색종이 (멤버십) ---------- */
{ const d = `M${FAR} 1.250H-14V30.750H${FAR}Z`, pull = 5, body = "M-9.500 9L-1.500 20L-4.500 32.500H-14.500L-17.500 20Z", head = "M-9.500 -2.500L-4 1.500L-6 9L-9.500 13L-13 9L-15 1.500Z", turn = [[-86, "#FF4F93"], [86, "#FF4F93"], [-43, "#FFC21A"], [43, "#FFC21A"], [0, "#00C2A8"]], q = "#5B2BD9";
  // a tail of folded paper: every feather is one sheet with a crease down the middle
  const paper = "M0 0L-6.500 -14.500L-3.800 -22.500H3.800L6.500 -14.500Z", g = (a, b) => `<g transform="translate(-9.500 14) rotate(${a})">${b}</g>`;
  const fan = `<defs><path id="e" d="${paper}"/><g id="i"><path d="M0 0L6.500 -14.500L3.800 -22.500H0Z" fill="${K}" fill-opacity=".180"/><path d="M0 -20.500L3.800 -15.800L0 -11L-3.800 -15.800Z" fill="${q}" ${ink(1.300)}/></g></defs><g transform="translate(2.200 2)" ${ink(2)}>${turn.map(([a]) => `<use href="#e" transform="translate(-9.500 14) rotate(${a})"/>`).join("")}</g>` + turn.map(([a, c]) => g(a, `<use href="#e" fill="${c}" ${ink(2)}/><use href="#i"/>`)).join("");
  add("peacock", { pull, text: W, title: "#FFE27A", halo: "#005C66", pad: 36 }, P(d, "#FFC21A", `${ink(2)} transform="translate(-1 3.200)"`) + P("M-250 6L-23 -4L-20 8Z", "#FF4F93", ink(2)) + flat(d, "#00A6A6", band(25, "#007A84"), GOLD, 5));
  piece("peacock", "td-b", 60, [-9.5, 16], `tb-peacock ${TT}`, fan, { pull });
  shine("peacock", d, 4.4, { pull, bar: bar(BAR, "#FFF3B8") });
  piece("peacock", "td-c", 60, [0, 0], "", P(body, "#23A9F0") + P("M-9.500 9L-1.500 20L-4.500 32.500H-9.500Z", "#1583D6") + P("M-17.500 20L-9.500 26L-1.500 20L-4.500 32.500H-14.500Z", q) + line("M-17.500 20L-9.500 26L-1.500 20", K, 1.400) + line(body, K, 2.200) + line("M-9.500 -2L-13.500 -6.500M-9.500 -2V-8M-9.500 -2L-5.500 -6.500", K, 1.500) + dot(-13.800, -6.800, 1.600, "#FFE27A", 1.200) + dot(-9.500, -8.500, 1.600, "#FFE27A", 1.200) + dot(-5.200, -6.800, 1.600, "#FFE27A", 1.200) + P(head, "#23A9F0", ink(2)) + P("M-9.500 -2.500L-4 1.500L-6 9L-9.500 13Z", "#1583D6") + dot(-12.100, 2.800, 2.500, W, 1.300) + dot(-6.900, 2.800, 2.500, W, 1.300) + dot(-11.500, 3.300, 1.200, K) + dot(-7.500, 3.300, 1.200, K) + P("M-12 6H-7L-9.500 11.500Z", GOLD, ink(1.500)), { pull });
  keys("peacock", "0%,24%,80%,100%{transform:none}33%,42%{transform:scale(.3,.6)}52%{transform:scale(1.12,1.05)}61%{transform:scale(.95,1)}70%{transform:scale(1.03,1)}"); }

/* ---------- 오아시스 (멤버십) ---------- */
{ const d = `M${FAR} 1.250H-94C-88 1.250 -87 -8 -78 -8S-70 -1 -64 -1S-59 -8 -50 -8S-42 1.250 -34 1.250H-16C-6 1.250 -1.250 8 -1.250 16V27.750A3 3 0 0 1 -4.250 30.750H${FAR}Z`, pull = 8, pool = `M${FAR} 6H-28C-18 6 -14 11 -14 16S-18 26 -28 26H${FAR}Z`;
  const leaf = "M0 0C1.500 -7 9 -10 15 -3.500C10 -4 5 -2 0 0Z", trunk = "M-6 31C-3 24 -3 13 0 4L5 5C3 14 4 24 5 31Z", lf = (a, c, fx = 1) => `<g transform="translate(2.500 3) rotate(${a}) scale(${fx} 1)">${P(leaf, c, ink(2))}</g>`;
  add("camel", { pull, halo: "#5FDCD2", title: "#0B5F5C", pad: 35 }, plate(d, "#E3B36B", band(28, "#C08A42") + P("M-78 -8C-72 -8 -70 -1 -64 -1L-72 6H-80C-74 2 -74 -4 -78 -8ZM-50 -8C-41 -8 -42 1.250 -34 1.250L-42 6H-52C-46 2 -46 -4 -50 -8Z", "#C08A42") + line(pool, K, 7.200) + line(pool, GOLD, 5) + P(pool, "#5FDCD2") + P(`M${FAR} 22C-120 20 -90 24 -60 22S-30 20 -15.500 21C-18 25 -22 26 -28 26H${FAR}Z`, "#27B5AE") + line(pool, K, 1.800)));
  const palm = P(trunk, "#A8683C", ink(2.200)) + line("M-4 26L4 25M-2.500 20L3.500 19M-1.500 14L3.500 13", K, 1.500) + lf(-38, "#148A55", -1) + lf(38, "#148A55") + lf(0, "#1FA86B") + lf(-2, "#1FA86B", -1) + lf(-52, "#4FD08A") + dot(0, 5.500, 2.500, "#8A4B28", 1.600) + dot(5, 6, 2.500, "#8A4B28", 1.600);
  piece("camel", "td-c", 60, [0, 31], `tb-camel ${TT}`, palm, { pull });
  shine("camel", d, 4.8, { pull, bar: bar(BAR, "#FFF3B8") });
  keys("camel", "0%,24%,78%,100%{transform:none}36%{transform:rotate(-9deg)}48%{transform:rotate(7deg)}60%{transform:rotate(-5deg)}69%{transform:rotate(3deg)}"); }

/* ---------- 이달: 팥빙수 ---------- */
{ const pull = 3, d = `M${FAR} 1.250H-78C-70 1.250 -70 -3 -62 -3S-54 -6.500 -46 -6.500S-37 -8 -30 -6S-20 -6 -14 -2S-6 2 -4 6S1 12 1.500 17S3 22 3 24H${FAR}Z`, bowl = `M${FAR} 23.500H9C8.500 29 3 32.600 -6 32.600H${FAR}Z`;
  const bean = "M-46 -12H-10C-4 0 -2 6 -3 10C-4 14 -9 13 -9.500 9.500C-10 6 -14 5 -15 9C-16 14 -21 14 -21.500 10C-22 6 -26 3 -29 4.500C-33 7 -35 2 -38 1.500C-43 2 -50 0 -50 -4C-50 -8 -48 -10 -46 -12Z";
  add("bingsu", { pull, halo: "#EAF8FF", title: "#1C5C8A", pad: 34 }, plate(d, "#EAF8FF", P(`M${FAR} 19C-150 16 -130 21 -100 18S-60 20 -40 18S-10 18 0 8L20 0V40H${FAR}Z`, "#BFE6FF") + P(bean, "#7A2338", ink(1.900)) + [[-42, -2.5, 20], [-34, -2, -20], [-27, 0, 30], [-18, 3, -10], [-9, 4, 60], [-22, -3, 0], [-13, -1, 40]].map(([x, y, a]) => `<ellipse rx="3" ry="2" transform="translate(${x} ${y}) rotate(${a})" fill="#B0425C"/>`).join("")) + sh(bowl) + P(bowl, HOLO) + P(`M${FAR} 29.500H4C1 32 -2 32.600 -6 32.600H${FAR}Z`, "#2D8FEA") + line(bowl, K, 2.2));
  piece("bingsu", "td-c", 60, [-26, -4], `tb-bingsu ${TT}`, line("M-26 -6C-25 -9 -22 -10 -17 -9", K, 3.800) + line("M-26 -6C-25 -9 -22 -10 -17 -9", "#3FA34D", 1.500) + dot(-27, -4, 5, "#FF2B4E", 2) + line("M-29.500 -5C-29 -6.500 -28 -7 -27 -7", W, 1.500), { pull });
  piece("bingsu", "td-b", 100, [-40, 4], "tb-bingsu-b 4.4s infinite", glint(-62, -1, 6.5) + glint(-7, 17, 5) + glint(-25, 15, 4), { pull, more: ";opacity:0" });
  out(".name-tag.border-bingsu", "--t:4.4s");
  keys("bingsu", "0%,26%,70%,100%{transform:none}34%{transform:rotate(-16deg)}43%{transform:rotate(14deg)}52%{transform:rotate(-9deg)}61%{transform:rotate(5deg)}");
  keys("bingsu-b", "0%,18%,44%,58%,84%,100%{opacity:0;transform:none}26%,34%,66%,74%{opacity:1;transform:none}");  }

/* ---------- 이달: 붕어빵 ---------- */
{ const pull = 7, d = `M${FAR} 1.250H-54C-42 1.250 -30 5 -16 11V21C-30 27 -42 30.750 -54 30.750H${FAR}Z`, tail = "M-22 16C-16 10 -10 6 -6 -2C-4 -7 2 -9 9 -7.500C8 -1 6 6 1 12C-.500 14 -.500 18 1 20C6 25 9 28 10 32C2 34 -4 31 -8 27C-12 23 -17 20 -22 16Z", fin = "M-88 3C-86 -4 -80 -8 -68 -8.500C-60 -8.500 -54 -5 -50 3Z";
  const scale = `<pattern id="s" patternUnits="userSpaceOnUse" width="16" height="14" patternTransform="translate(-4 2)"><path d="M0 0A8 7 0 0 0 16 0M-8 7A8 7 0 0 0 8 7M8 7A8 7 0 0 0 24 7" fill="none" stroke="#DE9644" stroke-width="1.700"/></pattern>`;
  add("bungeo", { pull, halo: "#F2B25C", title: "#7A3A0C", pad: 34 }, scale + sh(fin) + P(fin, "#D98A35", ink(2.200)) + line("M-78 1L-75 -4.500M-70 1L-68 -5M-62 1L-61 -5", "#A85E1E", 1.900) + plate(d, "#F2B25C", P(`M${FAR} 0H20V32H${FAR}Z`, "url(#s)") + P(`M${FAR} 25.500H-54C-42 25.500 -30 20 -14 14V40H${FAR}Z`, "#D98A35"), HOLO, 4.500));
  piece("bungeo", "td-c", 56, [-18, 16], `tb-bungeo ${TT}`, sh(tail) + P(tail, "#F2B25C") + P("M10 32C2 34 -4 31 -8 27C-12 23 -17 20 -22 16C-10 20 -2 22 1 20C6 25 9 28 10 32Z", "#D98A35") + line("M-12 14C-6 9 0 3 4 -3M-12 14C-7 11 -2 8 2 5M-11 18.500C-5 20 0 24 5 28.500", "#A85E1E", 1.900) + line(tail, K, 2.200), { pull });
  const steam = "M-36 0C-40 -4 -32 -6 -36 -10M-27 2C-31 -2 -23 -4 -27 -8";
  piece("bungeo", "td-b", 76, [-32, -4], `tb-bungeo-b ${TT}`, line(steam, K, 5.600) + line(steam, W, 2.600), { pull, more: ";opacity:0" });
  out(".name-tag.border-bungeo", "--t:4.4s");
  keys("bungeo", "0%,42%,88%,100%{transform:none}50%{transform:rotate(-14deg) scaleX(.9)}58%{transform:rotate(12deg)}66%{transform:rotate(-12deg) scaleX(.92)}74%{transform:rotate(8deg)}81%{transform:rotate(-4deg)}");
  keys("bungeo-b", "0%,4%{opacity:0;transform:translateY(5px)}14%,30%{opacity:1;transform:none}44%,100%{opacity:0;transform:translateY(-7px)}"); }

emit("borders-b", "", `\n${tail.join("\n")}\n`);
