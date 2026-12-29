// Name-tag borders, bundle c: node tools/art/borders-c.mjs -> art/borders-c.css
// Geometry and helpers are in bd-lib.mjs. Every keyframe is called tb-<border>, so the bundles never collide.
import { K, W, FAR, P, line, ink, at, dot, HOLO, GOLD, band, plate, out, add as add0, bar, BAR, shine, piece as piece0, px, py, TT, glint, emit } from "./bd-lib.mjs";

const tail = [], keys = (name, body) => tail.push(`@keyframes tb-${name}{${body}}`);
const n1 = (n) => +n.toFixed(1), sh = (d, fill = K, w = 2.2, k = 2.2) => P(d, fill, `${ink(w)} transform="translate(${k} ${k})"`);
// an outline that is drawn more than once (shadow, face, rim, line) is written once and used again
const once = (body) => {
  const seen = {}, ids = []; for (const [, d] of body.matchAll(/<path d="([^"]{50,})"/g)) seen[d] = (seen[d] ?? 0) + 1;
  const o = body.replace(/<path d="([^"]{50,})"([^>]*)\/>/g, (m, d, more) => { if (seen[d] < 2) return m; if (!ids.includes(d)) ids.push(d); return `<use href="#${"ABCDEFGH"[ids.indexOf(d)]}"${more}/>`; });
  return (ids.length ? `<defs>${ids.map((d, i) => `<path id="${"ABCDEFGH"[i]}" d="${d}"/>`).join("")}</defs>` : "") + o;
};
const add = (id, look, body) => add0(id, look, once(body)), piece = (id, el, w, at, anim, body, more) => piece0(id, el, w, at, anim, once(body), more);
const css = (id, el, rules) => out(`.name-tag.border-${id} .${el}`, rules);
// what lies on a face stays inside its outline
const on = (d, body, id = "i") => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
// a plate made of soft bulges: n of them, w wide, from x to the left, top and bottom dented by q
const bulges = (x, w, q, end) => { const n = Math.ceil((x - FAR) / w), t = 1.25, b = 30.75; let d = `M${n1(x - n * w)} ${t + q}`; for (let i = n; i > 0; i--) { const a = x - i * w; d += `C${n1(a + w * .12)} ${t - .6} ${n1(a + w * .88)} ${t - .6} ${n1(a + w)} ${t + q}`; } d += end; for (let i = 0; i < n; i++) { const a = x - i * w; d += `C${n1(a - w * .12)} ${b + .6} ${n1(a - w * .88)} ${b + .6} ${n1(a - w)} ${b - q}`; } return d + "Z"; };

/* ---------- 점술사 터번 ---------- */
{ const pull = 6, V = "#6A2BD9", V2 = "#4A189E", w = 26, x0 = -15, n = 13;
  // cloth wound round the plate: every turn starts with a step and lies over the one to its left
  let d = `M${x0 - n * w} 2.800`; for (let i = n; i > 0; i--) { const a = x0 - i * w; d += `V.200C${a + 8} -1 ${a + 18} .800 ${a + w} 2.800`; } d += "V29.200H-15"; for (let i = 0; i < n; i++) { const a = x0 - 11 - i * w; d += `H${a}V31.800C${a - 8} 32.800 ${a - 18} 31.200 ${a - w} 29.200`; } d += "Z";
  const turn = `<pattern id="s" patternUnits="userSpaceOnUse" width="${w}" height="40" patternTransform="translate(${x0} 0)"><path d="M26 0C25 12 21 23 15 32H5C13 23 18 12 19 0Z" fill="#5720BC"/><path d="M26 0C25 12 21 23 15 32M0 0C-1 12 -5 23 -11 32" fill="none" stroke="${V2}" stroke-width="2"/></pattern>`;
  const dome = "M-25 24C-31 11 -20 1 -7 .500C7 0 18 11 12 24C2 31 -15 31 -25 24Z", gem = "M-6.500 15L-1 21.500L-6.500 29L-12 21.500Z", hem = (y, c) => on(`M-400 ${y}H30V${y + 21}H-400Z`, line(d, K, 8) + line(d, c, 5.400), "j" + (y > 0));
  add("turban", { pull, text: W, title: "#FFE27A", halo: V2, pad: 37 }, turn + plate(d, V, P(`M${FAR} -2H0V34H${FAR}Z`, "url(#s)") + hem(-5, HOLO) + hem(16, GOLD)) + sh(dome) + P(dome, V) + on(dome, P("M4 -2C10 10 6 22 -4 30H20V-2Z", V2) + line("M-29 15C-20 14 -9 9 -5 0M-24 24C-12 21 0 13 3 1M-26 7C-20 6 -16 3 -14 0", V2, 2.200) + line("M-24 10.500C-21 9 -18 7.500 -16.500 5.500", "#B79CFF", 2.200)) + line("M-25 23.500C-15 30 2 30 12 23.500", K, 9.400) + line(dome, K, 2.2) + line("M-25 23.500C-15 30 2 30 12 23.500", GOLD, 5.200));
  const plume = "M-6.500 17C-15 9 -15 -4 -4 -9.500C1 -12 8 -11 10.500 -6.500C7 -8 4 -7 3.500 -4.500C7 -1.500 5 3.500 1.500 5L3.500 7C1.500 11 -2 14.500 -6.500 17Z";
  piece("turban", "td-b", 60, [-6.5, 18], `tb-turban ${TT}`, sh(plume, K, 2, 1.500) + P(plume, "#19C3B2") + P("M-6.500 17C-5 8 -4 0 1 -6.500C3 -9 7 -9.500 10.500 -6.500C7 -8 4 -7 3.500 -4.500C7 -1.500 5 3.500 1.500 5L3.500 7C1.500 11 -2 14.500 -6.500 17Z", "#0B8F86") + line("M-6.500 16C-6.500 7 -4 -1 1.500 -6.500", K, 1.500) + line("M-10.500 5C-11 1 -9.500 -3 -7 -5", "#8FF0E2", 2) + line(plume, K, 2), { pull });
  shine("turban", `M${FAR} 2.600H-20V29.400H${FAR}Z`, 4.4, { pull });
  piece("turban", "td-c", 60, [0, 0], "", P(gem, "#FF4F93", ink(2)) + P("M-6.500 15L-1 21.500L-6.500 29L-6.500 21.500Z", "#C21E63") + P("M-6.500 15L-3.500 21.500H-9.500Z", "#FFC2DC") + P(gem, "none", ink(2)), { pull });
  piece("turban", "td-c::before", 60, [-9, 18], `tb-turban-b ${TT}`, glint(-10, 17.500, 7.5), { pull, more: ";opacity:0" });
  keys("turban", "0%,24%,82%,100%{transform:none}34%{transform:rotate(-15deg)}45%{transform:rotate(12deg)}56%{transform:rotate(-9deg)}66%{transform:rotate(5deg)}75%{transform:rotate(-2deg)}");
  keys("turban-b", "0%,28%,52%,100%{opacity:0;transform:scale(.2) rotate(-45deg)}34%{opacity:1;transform:scale(1.25)}42%{opacity:1;transform:scale(.9) rotate(12deg)}"); }

/* ---------- 콧김 ---------- */
{ const pull = 9, G = "#94A0C4", G2 = "#6A769E", N = "#FFF1D0", d = `M${FAR} 1.250H-44C-36 1.250 -30 4 -20 5C-6 6 3 9 4 18C5 27 -2 31.500 -12 31.500C-24 31.500 -32 30.750 -40 30.750H${FAR}Z`;
  const horn = "M-26 7C-22 0 -14 -4 1 -11C-1.500 -4 0 5 -3 12C-10 14 -20 13 -26 7Z", h2 = "M-43 3C-41 -3 -38 -6 -33 -8.500C-33 -4 -32.500 -1 -30 3.500C-34 5.500 -39 5.500 -43 3Z", ear = "M-87 4C-93 -3 -91 -9 -78 -11C-71 -6 -71 0 -75 4Z";
  const muzzle = "M-28 40C-31 29 -24 19 -14 16C-6 13.500 4 14 12 12V40Z", lid = "M-71 3C-70.500 -6 -65.500 -10.500 -59 -10.500C-52 -10.500 -47.500 -6 -47 3Z";
  add("snort", { pull, halo: "#C3CCE4", title: "#39426B", pad: 38.5 }, P(ear, G2, ink(2.200)) + P("M-83 2C-87 -3 -85 -6 -78.500 -7.500C-75 -4 -75 -1 -77 2Z", "#FFA3A3") + P(lid, G, ink(2.200)) + dot(-57.500, -2.400, 4.2, W, 1.700) + dot(-56, -1.800, 1.9, K) + line("M-66 -7.500L-50.500 -3.200", K, 3.200) + plate(d, G, band(25, G2), HOLO, 5)
    + on(d, P(muzzle, "#C3CCE4") + P("M-30 40C-28 29 -14 28 8 25V40Z", G) + line(muzzle, K, 1.800)) + line(d, K, 2)
    + P(h2, N) + P("M-33 -8.500C-33 -4 -32.500 -1 -30 3.500C-32 4.700 -34 5 -36 5C-35 0 -34 -4 -33 -8.500Z", "#E3C48E") + P(h2, "none", ink(2)) + sh(horn, K, 2, 1.800) + P(horn, N) + on(horn, P("M1 -11C-5 -1 -9 6 -17 14H6V-11Z", "#E3C48E") + P("M-17 -14L-10.500 -1.500L6 0V-14Z", "#FF3B30") + P("M1 -11C-3 -6 -5 -3 -7 -1L6 0V-14Z", "#C71F1A") + line("M-13.500 -5L-10.500 -1.700L4 -.400", K, 1.600), "j") + line(horn, K, 2.2)
    + `<ellipse cx="-3" cy="20.500" rx="2.700" ry="3.500" transform="rotate(24 -3 20.500)" fill="${K}"/>` + line("M-17 27C-12 24.500 -5 26.500 1 24.500", K, 2));
  const puff = "M5 25C1.500 24 1.500 19 5 18.500C5 14 11 13 12.500 16.500C16.500 15 19 19 16.500 21.500C18.500 25 15 28.500 12 27C9.500 30 5.500 28.500 5 25Z";
  piece("snort", "td-c", 60, [0, 21], `tb-snort ${TT}`, sh(puff, K, 2, 1.500) + P(puff, W) + P("M16.500 21.500C18.500 25 15 28.500 12 27C9.500 30 5.500 28.500 5 25C8 26.500 14 26 16.500 21.500Z", "#DAD3E8") + line(puff, K, 2), { pull });
  shine("snort", `M${FAR} 1.250H-30V30.750H${FAR}Z`, 4, { pull });
  keys("snort", "0%,22%,78%,100%{opacity:1;transform:none}27%{opacity:1;transform:scale(.55)}34%{opacity:1;transform:translateX(4px) scale(1.35)}44%{opacity:0;transform:translate(9px,-5px) scale(1.55)}45%{opacity:0;transform:scale(.1)}50%{opacity:1;transform:scale(.7)}56%{opacity:1;transform:translateX(2px) scale(1.2)}66%{opacity:1;transform:scale(.92)}"); }

/* ---------- 독침 ---------- */
{ const pull = 10, C = "#9A45D6", C2 = "#6F27A8", d = bulges(-24, 25, 4.2, "C-19 7 -16 11 -16 16S-19 25 -24 26.550");
  const joint = `<pattern id="s" patternUnits="userSpaceOnUse" width="25" height="40" patternTransform="translate(-36.500 0)"><path d="M12.500 4V9.500M12.500 22.500V29" stroke="${K}" stroke-width="1.900"/><path d="M17 6.500H22" stroke="#D3A3F5" stroke-width="2"/></pattern>`;
  const bead = (x, y, r, c) => dot(x, y, r, c, 2.2) + P(`M${x + r * .72} ${y - r * .3}A${r * .78} ${r * .78} 0 0 1 ${x - r * .3} ${y + r * .72}Q${x + r * .5} ${y + r * .5} ${x + r * .72} ${y - r * .3}Z`, C2) + line(`M${x - r * .45} ${y - r * .2}Q${x - r * .4} ${y - r * .5} ${x - r * .1} ${y - r * .55}`, "#D3A3F5", 1.900), seg = [[-17, 14, 8.5], [-9.5, 4, 7.6], [.5, -2.5, 7]];
  const hook = "M3 -8.500C14 -10 20 0 18 10C17 16 14 20 9.500 23.500C11 17 10 12.500 7 9C3 5 1 -2 3 -8.500Z", drop = "M9.500 22C12 25.500 13 27.500 13 29.300A3.500 3.500 0 0 1 6 29.300C6 27.500 7 25.500 9.500 22Z";
  add("sting", { pull, text: W, title: "#C9F7A8", halo: "#4A1478", pad: 38 }, joint + plate(d, C, band(25, C2) + P(`M${FAR} 0H-20V32H${FAR}Z`, "url(#s)"), HOLO, 4.500));
  piece("sting", "td-c", 70, [-17, 14], `tb-sting ${TT}`, seg.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}" ${ink(2.2)} transform="translate(2.200 2.200)"/>`).join("") + sh(hook) + P(hook, "#FFC21A") + P("M18 10C17 16 14 20 9.500 23.500C11 17 10 12.500 7 9C11 11 14 4 12 -5C17 -2 19 4 18 10Z", "#F09A00") + line("M8 -4C9.500 -3.500 11 -2 11.500 0", "#FFF3B8", 2) + line(hook, K, 2.2) + [...seg].reverse().map((q) => bead(...q, C)).join(""), { pull });
  piece("sting", "td-c::before", 70, [9.5, 22], `tb-sting-b ${TT}`, P(drop, "#7CE04A", ink(2)) + line("M8.200 28.500V29.500", W, 1.500), { pull });
  shine("sting", `M${FAR} 4H-24V28H${FAR}Z`, 4, { pull, bar: bar(BAR, "#D3A3F5") });
  keys("sting", "0%,22%,70%,100%{transform:none}33%{transform:rotate(-22deg)}37%,41%{transform:rotate(17deg)}49%{transform:rotate(-6deg)}58%{transform:rotate(3deg)}");
  keys("sting-b", "0%,37%{opacity:1;transform:none}48%{opacity:1;transform:translateY(9px)}52%{opacity:0;transform:translateY(12px)}53%,68%{opacity:0;transform:scale(0)}82%{opacity:1;transform:scale(1.15)}90%,100%{opacity:1;transform:none}"); }

/* ---------- 등불 ---------- */
{ const pull = 8, d = `M${FAR} 2H-120C-112 2 -108 .800 -98 1C-84 1.300 -80 2.400 -62 2C-46 1.600 -34 1 -20 1.500C-15 5 -15 9 -13.500 12C-15 17 -13 20 -14 24C-15 27 -16 29 -19 31C-40 30 -56 31.500 -74 30.600C-90 30 -110 31.200 -124 30.500H${FAR}Z`;
  const arm = "M-36 5C-26 3 -24 -7.300 -12 -7.300H4", leaf = "M0 0C1 -7 7 -9 13 -7C12 -1 7 2 0 0Z", lf = (x, y, a, k, c) => at(x, y, a, P(leaf, c, ink(n1(1.900 / k))) + line("M1 -.500L8 -4.500", K, 1.200), k);
  const cap = "M-1.500 -4H9.500L15.500 4H-7.500Z", glass = "M-4 4H12L14.500 24H-6.500Z", foot = "M-8 23H16V28.500H-8Z", flame = "M4 7.500C9 12 9.500 15.500 8 18.500C6.500 21.200 1.500 21.200 0 18.500C-1.500 15.500 -1 12 4 7.500Z";
  add("lantern", { pull, text: W, title: "#FFE99A", lvPlate: "#FFF3D6", halo: "#6B3516", pad: 35 }, lf(-66, 2.500, -8, 1, "#12B06E") + lf(-65, 2.500, -88, .85, "#5CD68E") + plate(d, "#BF7436", band(25, "#8A4B28") + line("M-260 6H-190M-180 8H-150M-140 6C-120 7.500 -110 5 -92 6M-84 7H-66M-56 5.500C-46 7 -40 6.500 -36 6.500M-240 27H-170M-150 26.500C-130 28 -110 26 -96 27M-54 27H-32", "#EDA85C", 1.900)) + P("M-25.500 -.500H-18.500V32.500H-25.500Z", HOLO, ink(2)) + line(arm, K, 8.4) + line(arm, "#DB9048", 4));
  const glow = P(glass, "#FFFBE0", ink(2)) + P("M4 4.500C12 11 12 15.500 10 19.500C7.500 23.500 .500 23.500 -2 19.500C-4 15.500 -4 11 4 4.500Z", "#FF5A1F", ink(1.900)) + P("M4 11C7 14.500 7.500 17 6.200 19C5 20.700 3 20.700 1.800 19C.500 17 1 14.500 4 11Z", "#FFE27A");
  piece("lantern", "td-c", 64, [4, -7.3], `tb-lantern ${TT}`, line("M4 -7.300V-3", K, 2.400) + sh(cap) + sh(glass) + sh(foot) + P(glass, "#FFD93B") + P("M8 4H12L14.500 24H7C10 18 10 10 8 4Z", "#F2A900") + line("M-1 8L-2.500 18", W, 2) + line(glass, K, 2.2) + P(flame, "#FF7A1F", ink(1.900)) + P("M4 13C6 15.500 6.300 17 5.500 18.300C4.800 19.400 3.200 19.400 2.500 18.300C1.700 17 2 15.500 4 13Z", "#FFF3B8") + P(cap, "#FF3B30", ink(2.200)) + P("M5 -3H9L14 3.200H8Z", "#C71F1A") + P(foot, "#FF3B30", ink(2.200)) + P("M-7 26H15V27.500H-7Z", "#C71F1A") + dot(4, -7.3, 2.3, HOLO, 1.7), { pull });
  piece("lantern", "td-c::before", 64, [4, 14], `tb-lantern-b ${TT}`, glow, { pull, more: ";opacity:0" });
  shine("lantern", `M${FAR} 2.500H-30V30H${FAR}Z`, 4.6, { pull, bar: bar(BAR, "#FFE27A") });
  keys("lantern", "0%,22%,84%,100%{transform:none}32%{transform:rotate(15deg)}43%{transform:rotate(-12deg)}54%{transform:rotate(9deg)}65%{transform:rotate(-6deg)}75%{transform:rotate(3deg)}");
  keys("lantern-b", "0%,30%,39%,42%,70%,100%{opacity:0}31%,38%,43%,69%{opacity:1}"); }

/* ---------- 만원 버스 ---------- */
{ const pull = 5, Y = "#FFC21A", T = "#E0A45C", D = "#5B3322", L = "#FFE9C4", d = `M${FAR} 1.250H-58C-50 1.250 -51 -7 -43 -7H0C8 -7 11 -2 12 5L13 16V25.500A3 3 0 0 1 10 28.500H${FAR}Z`;
  const hd = "M0 -8C5 -8 8.300 -5 8 -.600C7.500 2.400 5.800 3.500 4.500 5.500C3.400 7.500 2 8.300 0 8.300S-3.400 7.500 -4.500 5.500C-5.800 3.500 -7.500 2.400 -8 -.600C-8.300 -5 -5 -8 0 -8Z";
  const two = (f) => f(-1) + f(1), mk = (eyes, mouth = "") => two((s) => dot(7 * s, -4.5, 2.2, D, 1.400)) + P(hd, T, ink(1.800)) + `<ellipse cy="5" rx="3.800" ry="3" fill="${L}"/>` + two((s) => `<ellipse cx="${3.7 * s}" cy="-1.200" rx="3.400" ry="3" fill="${D}"/>`) + eyes + `<ellipse cy="2.800" rx="1.900" ry="1.500" fill="${K}"/>` + mouth;
  const wide = two((s) => dot(3.5 * s, -1.4, 2.4, W) + dot(3 * s, -1.2, 1.2, K)), shut = line("M-5.500 -3L-2.500 -1.400L-5.500 .200M5.500 -3L2.500 -1.400L5.500 .200", W, 1.400);
  const w1 = "M-36 -2H-14V18H-36Z", w2 = "M-10 -2H4.500Q6.500 -2 6.800 0L9 18H-10Z", wheel = (x) => dot(x, 30, 5.2, K, 1.4) + dot(x, 30, 3.2, HOLO) + dot(x, 30, 1.2, K), jolt = `tb-fullbus ${TT}`;
  add("fullbus", { pull, halo: Y, title: "#7A3A00", pad: 44 }, plate(d, Y, band(23, "#F09A00") + line(d, K, 8.600) + line(d, "#FF7A1F", 5.600) + P(`M${FAR} 21H20V40H${FAR}Z`, "#F09A00") + P(`M${FAR} 24H20V28H${FAR}Z`, HOLO, ink(1.600)) + dot(-20, 30, 6.8, K) + dot(-94, 30, 6.8, K))
    + P(w1, "#9BE1FF") + on(w1, at(-30.300, 10.500, -6, mk(shut, line("M-1.500 6H1.500", K, 1.200)), .920) + at(-18.400, 8, 9, mk(wide), .920)) + P(w1, "none", ink(2.200)) + P(w2, "#9BE1FF", ink(2.200)) + dot(10.4, 21, 2.7, W, 1.700));
  css("fullbus", "td-a", `animation:${jolt}`);
  piece("fullbus", "td-b", 0, [0, 0], "", wheel(-20) + wheel(-94), { pull, more: ";left:9px;width:auto" });
  shine("fullbus", `M${FAR} 5H-48V23H${FAR}Z`, 4.4, { pull, bar: bar(BAR, "#FFF3B8") });
  // the last window: what is below its sill or left of it stays inside the bus
  piece("fullbus", "td-c", 60, [0, 0], jolt, "", { pull, more: `;clip-path:polygon(${px(-9, pull)} -20px,140% -20px,140% ${py(17)},${px(-9, pull)} ${py(17)})` });
  piece("fullbus", "td-c::before", 60, [-1, 18], `tb-fullbus-b ${TT}`, P("M-5.500 14H3.500L4.500 34H-6.500Z", T, ink(1.800)) + at(-1.200, 8.800, 4, mk(wide, P("M-1.800 5.300C-1.800 8.200 1.800 8.200 1.800 5.300Z", "#B5283C", ink(.9)))), { pull });
  keys("fullbus", "0%,24%,60%,100%{transform:none}28%{transform:translateY(-2.500px)}32%{transform:translateY(1px)}37%{transform:translateY(-2px)}42%{transform:translateY(.800px)}48%{transform:translateY(-1px)}");
  keys("fullbus-b", "0%,28%,86%,100%{transform:none}38%{transform:translate(3px,-6px) rotate(26deg)}46%{transform:translate(2px,-5px) rotate(18deg)}54%,66%{transform:translate(3px,-5.500px) rotate(23deg)}76%{transform:translateY(1px)}"); }

/* ---------- 가격표 ---------- */
{ const pull = 10, d = `M${FAR} 1.250H-15L-1.250 10.500V21.500L-15 30.750H${FAR}Z`;
  // zebra stripes bowed like a "(": whole ones at the end, only their pointed ends above and below the name
  const fin = (a, w, h, y = (v) => n1(v)) => `M${a} ${y(0)}H${a + w}C${a + w - 3} ${y(3)} ${a + 1.5} ${y(h * .5)} ${a - 3} ${y(h)}C${a - 4.5} ${y(h * .65)} ${a - 3} ${y(3)} ${a} ${y(0)}Z`, low = (a, w, h) => fin(a, w, h, (v) => n1(32 - v));
  const zebra = `<pattern id="s" patternUnits="userSpaceOnUse" width="30" height="32" patternTransform="translate(-33 0)"><path d="${fin(6, 9.5, 9) + fin(20.5, 8.5, 7.5) + low(6, 9.5, 8.5) + low(20.5, 8.5, 7.5)}" fill="${K}"/></pattern>`;
  add("pricetag", { pull, halo: W, title: "#C2261B", pad: 43 }, zebra + plate(d, W, P(`M${FAR} 0H-33V32H${FAR}Z`, "url(#s)") + P("M-26 0H-19.500C-25 6 -26.500 11 -26.500 16S-25 26 -19.500 32H-26C-31 26 -32 21 -32 16S-31 6 -26 0Z", K) + P("M-15 -2H4V34H-15C-20 26 -21.500 21 -21.500 16S-20 6 -15 -2Z", HOLO, ink(2))) + dot(-9.500, 16, 5.4, W, 2) + dot(-9.500, 16, 2.6, K));
  const str = "M-9.500 16C-7 10 -1 7 5 9.500", loop = "M5 10C13 7 19 14 15.500 23C13 29.500 6 28 5.500 21C5.200 17 6 14 5 10Z", red = (c, w) => line(str, c, w) + line(loop, c, w);
  piece("pricetag", "td-c", 60, [-9.5, 16], `tb-pricetag ${TT}`, red(K, 5.8) + red("#FF3B30", 2.6) + dot(5, 9.8, 2.8, "#FF3B30", 1.9), { pull });
  shine("pricetag", `M${FAR} 1.250H-34V30.750H${FAR}Z`, 4.2, { pull, bar: bar(BAR, "#FFB3CC") });
  keys("pricetag", "0%,24%,82%,100%{transform:none}33%{transform:rotate(24deg)}43%{transform:rotate(-18deg)}54%{transform:rotate(13deg)}64%{transform:rotate(-8deg)}74%{transform:rotate(4deg)}"); }

emit("borders-c", "", `\n${tail.join("\n")}\n`);
