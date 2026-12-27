// Name-tag borders, bundle a: node tools/art/borders-a.mjs -> art/borders-a.css
// Geometry and helpers are in bd-lib.mjs. Every keyframe is called tb-<border>, so the bundles never collide.
import { K, W, T, R, B, FAR, f1, pt, poly, P, line, ink, at, dot, star, spark, HOLO, small, RECT, band, plate, out, add, inside, lean, bar, light, BAR, shine, piece, TT, glint, emit } from "./bd-lib.mjs";

const tail = [], keys = (name, body) => tail.push(`@keyframes tb-${name}{${body}}`);
const n1 = (n) => +n.toFixed(1), sh = (d, fill = K, w = 2.2, k = 2.2) => P(d, fill, `${ink(w)} transform="translate(${k} ${k})"`);
const css = (id, el, rules) => out(`.name-tag.border-${id} .${el}`, rules);
// a soft tube along points [x, y, half width]. seg(a, b) is a stretch of it, a and b from 0 to 1; g0 and g1 pick a lengthwise strip (-1 .. 1).
const tube = (pts, n = 5) => {
  const c = [], q = [pts[0], ...pts, pts.at(-1)];
  for (let i = 1; i < q.length - 2; i++) for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, [a, b, d, e] = q.slice(i - 1, i + 3); c.push([0, 1, 2].map((m) => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t ** 3))); }
  const N = c.length - 1, on = (i, g) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [c[i][0] - g * (b[1] - a[1]) / l * c[i][2], c[i][1] + g * (b[0] - a[0]) / l * c[i][2], Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI]; };
  const seg = (a = 0, b = 1, g0 = -1, g1 = 1) => { const i0 = Math.round(a * N), i1 = Math.round(b * N), r = [...Array(i1 - i0 + 1)].map((_, i) => i0 + i), s = (i, g) => on(i, g).slice(0, 2).map(n1).join(" "), h = n1(c[N][2]); return `M${r.map((i) => s(i, g1)).join("L")}${b === 1 && g1 - g0 === 2 ? `A${h} ${h} 0 0 0 ` : "L"}${r.reverse().map((i) => s(i, g0)).join("L")}`; };
  return { d: seg(), seg, on: (t, g) => on(Math.round(t * N), g), hw: (t) => c[Math.round(t * N)][2] };
};

/* ---------- 호랑이 꼬리 ---------- */
{ const d = `M${FAR} 1.250H-24C-13 1.250 -7 7 -7 16C-7 25 -13 30.750 -24 30.750H${FAR}Z`, pull = 6;
  const skin = `<pattern id="s" patternUnits="userSpaceOnUse" width="42" height="32" patternTransform="translate(-19 0)"><path d="M0 0H12C10 4 11 5.500 5 11.500C6 7 3 4 0 0ZM22 0H30C28.500 3 29 5 25 8.500C25.500 5 23.500 3 22 0ZM12 32H23C20 28 20 26 15.500 20.500C15.500 26 14 28 12 32ZM34 32H42C40 29 40 27 36.500 23.500C37 27 36 29 34 32Z" fill="${K}"/></pattern>`;
  add("tiger", { pull, halo: "#FF8A1F", title: "#6B2A00", pad: 27 }, skin + plate(d, "#FF8A1F", band(25.5, "#E2660A") + line(d, K, 8.6) + line(d, HOLO, 6) + P("M-400 0H-19V32H-400ZM-4 6C-9 9 -13 9 -18 8C-14 12 -10 13 -4 12ZM-4 18C-9 19 -13 21 -17 25C-11 25 -8 25 -4 24Z", "url(#s)").replace("H-400ZM", `H-400Z" fill="url(#s)"/><path d="M`).replace(/"url\(#s\)"\/>$/, `"${K}"/>`)));
  shine("tiger", d, 4.4, { pull });
  const t = tube([[-14, 23, 5.2], [-2, 27, 5.2], [8, 22, 5], [9.5, 11, 5.2], [6, 1.5, 5.2], [10, -5.200, 5]]);
  piece("tiger", "td-c", 46, [-8, 24], `tb-tiger ${TT}`, sh(t.d) + P(t.d, "#FF8A1F") + P(t.seg(.36, .46) + "Z" + t.seg(.56, .65) + "Z" + t.seg(.76, .84) + "Z", K) + P(t.seg(.84, 1), HOLO) + line(t.d, K, 2.2), { pull, more: ";z-index:-2" });
  keys("tiger", "0%,26%,66%,100%{transform:none}34%{transform:rotate(-20deg)}43%{transform:rotate(14deg)}51%{transform:rotate(-12deg)}59%{transform:rotate(6deg)}"); }

/* ---------- 물풍선 ---------- */
{ const d = `M${FAR} 1.250H-92C-72 1.250 -58 -5 -36 -5C-18 -5 -8 4 -3 12.500V19.500C-7 28 -18 34.200 -36 34.200C-54 34.200 -66 30.750 -84 30.750H${FAR}Z`, pull = 5, t = "4.2s infinite";
  add("hippo", { pull, halo: "#3EC6FF", title: "#0B3F7A", pad: 25 }, plate(d, "#D6F5FF", P(`M${FAR} 6.500C-150 3.500 -130 8 -100 5.500S-64 1 -46 4S-20 8 4 4V40H${FAR}Z`, "#3EC6FF") + P(`M${FAR} 26C-120 23.500 -90 29 -60 26.500S-14 26 -6 8L10 10V40H${FAR}Z`, "#1E8BE0") + line("M-37 -1C-27 -1 -17 2.500 -12 8.500", W, 3) + dot(-9, 13, 1.7, W) + dot(-24, 28.5, 1.7, "#BFEFFF") + dot(-15.5, 24.5, 2.4, "#BFEFFF") + dot(-70, 28, 1.6, "#BFEFFF"), "", 0));
  css("hippo", "td-a", `transform-origin:50% 60%;animation:tb-hippo ${t}`);
  const lip = "M-3 16L9 7C12.500 12 12.500 20 9 25Z";
  piece("hippo", "td-c", 60, [-3, 16], `tb-hippo-b ${t}`, sh(lip) + P(lip, HOLO, ink(2)) + P("M-5 11H.5V21H-5Z", "#FFD400", ink(2)), { pull });
  keys("hippo", "0%,20%,70%,100%{transform:none}27%{transform:scale(.985,1.13)}35%{transform:scale(1.02,.88)}43%{transform:scale(.99,1.08)}52%{transform:scale(1.008,.95)}61%{transform:scale(.998,1.02)}");
  keys("hippo-b", "0%,20%,70%,100%{transform:none}27%{transform:translateX(-2px) rotate(-14deg)}35%{transform:translateX(3px) rotate(13deg)}43%{transform:translateX(-1px) rotate(-9deg)}52%{transform:translateX(1px) rotate(5deg)}"); }

/* ---------- 전구 ---------- */
{ const pull = 6, bump = (x) => `H${x + 9.5}A9.500 9.500 0 1 0 ${x - 9.5} 1.250`, d = `M${FAR} 30.750H-9.250A8 8 0 0 0 -1.250 22.750V9.250A8 8 0 0 0 -9.250 1.250${bump(-38)}${bump(-76)}H${FAR}Z`;
  const glass = "M-7 21C-7 17 -17 13 -17 1.500C-17 -6 -10 -10.500 -2 -10.500S13 -6 13 1.500C13 13 3 17 3 21Z", cap = "M-8 20.500H4V23.500A2 2 0 0 1 4 27.500L1.500 32H-5.500L-8 27.500A2 2 0 0 1 -8 23.500Z";
  add("bear", { pull, text: "#FFF3B8", title: "#FFD400", lvPlate: "#FFF3B8", halo: "#3A2A7A", pad: 31 }, plate(d, "#A8683C", band(27, "#7E4622") + dot(-38, -1.5, 4.6, "#F0B98A") + dot(-76, -1.5, 4.6, "#F0B98A") + `<clipPath id="i"><path d="M-400 5.500H-9V26.500H-400Z"/></clipPath><g clip-path="url(#i)">` + P("M-400 5H0V27H-400Z", "#3A2A7A") + dot(-2, 6, 50, "#5438A8") + dot(-2, 6, 33, "#8B5BFF") + "</g>" + line("M-400 5.500H-9V26.500H-400", K, 1.8))
    + sh(glass) + sh(cap) + P(cap, HOLO, ink(2)) + line("M-8 23.500H4M-7 27.500H3", K, 1.6) + P(glass, "#FFD400") + P("M11 -4C12 6 1 9 -1 21H3C3 17 13 13 13 1.500C13 -1 12.500 -3 11 -4Z", "#F2A900") + line("M-4.500 20L-7.500 6L-4.500 9L-2 5L.5 9L3.500 6L.5 20", K, 1.6) + line("M-13 1.500C-13 -3 -10 -6 -6.500 -7", W, 2.6) + line(glass, K, 2.2));
  // the bulb goes out, stutters and comes back with a flash
  piece("bear", "td-b", 52, [-2, 10], "tb-bear 4.6s infinite", P(glass, "#6F62A8", ink(2.2)) + P("M11 -4C12 6 1 9 -1 21H3C3 17 13 13 13 1.500C13 -1 12.500 -3 11 -4Z", "#54478A") + line("M-4.500 20L-7.500 6L-4.500 9L-2 5L.5 9L3.500 6L.5 20", K, 1.6) + line("M-13 1.500C-13 -3 -10 -6 -6.500 -7", "#A59BD6", 2.6), { pull, more: ";opacity:0" });
  piece("bear", "td-c", 66, [-2, 4], "tb-bear-b 4.6s infinite", P(glass, "#FFFBE0", ink(2.2)) + line("M-4.500 20L-7.500 6L-4.500 9L-2 5L.5 9L3.500 6L.5 20", "#FF8A1F", 2) + glint(-23, -5, 7) + glint(-24, 14, 4.5, "#FFD400") + glint(13, 18, 5) + glint(13, -7, 4.5), { pull, more: ";opacity:0" });
  keys("bear", "0%,18%,23.100%,25%,29.100%,31%,37.100%,100%{opacity:0}18.100%,23%,25.100%,29%,31.100%,37%{opacity:1}");
  keys("bear-b", "0%,37%{opacity:0;transform:scale(.7)}37.100%{opacity:1;transform:scale(1)}41%{opacity:1;transform:scale(1.14) rotate(5deg)}49%{opacity:1;transform:scale(1.03)}58%,100%{opacity:0;transform:none}"); }

/* ---------- 당근 ---------- */
{ const d = `M${FAR} 3H-110C-80 3 -60 -2 -34 -2C-15 -2 -7 6 -7 16C-7 26 -15 33 -34 33C-60 33 -80 29 -110 29H${FAR}Z`, pull = 10;
  add("rabbit", { pull, halo: "#FF7A1A", title: "#6B2300", pad: 30 }, plate(d, "#FF7A1A", P(`M${FAR} 25H-110C-60 25 -22 32 -13 6L4 4V40H${FAR}Z`, "#D94F00") + line("M-42 -4C-41 0 -41 3 -43 6.500M-70 -2C-69 2 -69 3 -70 6M-108 0C-107 3 -107 5 -109 7.500M-150 0C-149 3 -149 5 -150 7M-56 36C-57 31 -57 29 -55 26M-92 36C-93 31 -92 29 -91 26.500M-132 36C-133 31 -133 29 -131 26", "#A83A00", 2.2) + line("M-34 3H-30C-22 3 -16 6 -13.500 10", "#FFC08A", 2.6)));
  const plume = "M-1 0C2 -7 4 -7 5 -4C7 -8 10 -7 10.500 -3.500C13 -6 16 -5 16 -2C19 -3 21 -1 21 1C19 5 12 5 9 4C6 5 2 4 -1 0Z", lf = (a, k, c) => at(-3, 16, a, P(plume, c, ink(2.2 / k)), k);
  const bunch = lf(-64, 1.2, "#3FA34D") + lf(36, 1.15, "#3FA34D") + lf(-14, 1.02, "#6CCB4A") + P("M-14 9H.5V23H-14Z", HOLO, ink(2));
  piece("rabbit", "td-c", 46, [-7, 16], `tb-rabbit ${TT}`, `<g transform="translate(2.2 2.2)">${bunch.replace(/#3FA34D|#6CCB4A|url\(#h\)/g, K)}</g>` + bunch, { pull, more: ";z-index:-2" });
  shine("rabbit", d, 4, { pull });
  keys("rabbit", "0%,26%,68%,100%{transform:none}33%{transform:rotate(-13deg)}40%{transform:rotate(11deg)}47%{transform:rotate(-9deg)}54%{transform:rotate(7deg)}61%{transform:rotate(-3deg)}"); }

/* ---------- 문어 다리 ---------- */
{ const d = `M${FAR} 1.250H-24C-13 2 -9 8 -9 17S-13 30.750 -24 30.750H${FAR}Z`, pull = 8;
  const t = tube([[-40, 16, 14.75], [-24, 16.1, 14.6], [-5, 19.8, 11], [8, 12, 8.6], [6, 0, 6.8], [-3.5, -4.200, 5.4], [-8.5, 3, 4]]), a = 1 / 6;
  const cup = (x, y, r, w) => at(x, y, r, `<ellipse rx="${n1(w)}" ry="${n1(w * .62)}" fill="${HOLO}" ${ink(1.8)}/><ellipse rx="${n1(w * .4)}" ry="${n1(w * .24)}" fill="${K}"/>`);
  add("octopus", { pull, halo: "#FF4F6E", title: "#7A0F2E", pad: 32 }, plate(d, "#FF4F6E", band(25.5, "#D92B52")) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => cup(-31 - i * 17, 1.5, 0, 5)).join(""));
  piece("octopus", "td-c", 62, [-18, 17], `tb-octopus ${TT}`, `<g transform="translate(2.2 2.2)">${P(t.seg(a), K, ink(2))}</g>` + dot(0, 7, 5, K) + P(t.seg(a), "#FF4F6E") + P(t.seg(a, 1, .63, 1), "#D92B52") + line(t.seg(a), K, 2.2) + [.36, .56, .76].map((q) => { const [x, y, r] = t.on(q, -.7); return cup(x, y, n1(r), t.hw(q) * .47); }).join(""), { pull });
  shine("octopus", d, 4.6, { pull });
  keys("octopus", "0%,24%,72%,100%{transform:none}34%{transform:rotate(-20deg) scale(.92)}46%{transform:rotate(11deg) scale(1.03)}56%{transform:rotate(-9deg) scale(.97)}65%{transform:rotate(4deg)}"); }

/* ---------- 집게 ---------- */
{ const d = `M${FAR} 1.250H-30C-21 1.250 -17 7 -17 16S-21 30.750 -30 30.750H${FAR}Z`, pull = 8, thorn = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `M${-46 - i * 27} 3L${-39 - i * 27} -4.500L${-33 - i * 27} 3Z`).join("");
  const low = "M-20 18C-21 8 -12 3 -5 7C-4 10 -2 9.500 -1 12C0 14.500 2 13.500 3.500 16C7 17 12 14 14 7.500C20 18 16 33 0 33C-12 33 -19 27 -20 18Z", up = "M-17 11C-21 -2 -12 -10.800 0 -10.800C11 -10.800 17.500 -5 16.500 3C13 -1.500 9 -2 6 .500C4 .500 4 3 1.500 3.500C-1 4 -1 7 -4 10C-8 15 -15 16 -17 11Z";
  add("crab", { pull, halo: "#FFD98A", title: "#A8280C", pad: 32 }, P(thorn, "#FF5A36", ink(2)) + plate(d, "#FFD98A", band(24.5, "#F5C060"), "#FF5A36", 6)
    + sh(low) + P(low, "#FF5A36") + P("M14 7.500C20 18 16 33 0 33C-8 33 -14 30 -17.500 25C-4 30 12 24 14 7.500Z", "#D93A1C") + P("M14 7.500C17 13 17.300 19.500 15 24.500C12 22.500 9.500 19.500 9 15C11.200 13.400 13 11 14 7.500Z", HOLO, ink(1.6)) + line(low, K, 2.2));
  piece("crab", "td-c", 46, [-11, 8], `tb-crab ${TT}`, sh(up, K, 2, 1.8) + P(up, "#FF5A36") + P("M-17 11C-15 16 -8 15 -4 10C-1 7 -1 4 1.500 3.500C4 3 4 .500 6 .500L7 -3.500C0 -3 -4 2 -7 6C-10 9.500 -14 10.500 -17.500 8.500Z", "#D93A1C") + P("M16.500 3C17.300 -3 14 -7.800 8.500 -9.800C6.800 -6.500 6.500 -3 7 -.400C10 -2 13 -1.500 16.500 3Z", HOLO, ink(1.6)) + line("M-14 .500C-12.500 -4 -8 -6.700 -3 -7", W, 2.4) + line(up, K, 2.2), { pull });
  shine("crab", d, 4.2, { pull });
  keys("crab", "0%,26%,62%,100%{transform:none}32%{transform:rotate(-14deg)}36%,38%{transform:rotate(17deg)}44%{transform:rotate(-12deg)}48%,51%{transform:rotate(17deg)}"); }

/* ---------- 베개 ---------- */
{ const d = `M${FAR} -.500H-84C-56 -.500 -40 4.500 -17 1C-9 -.500 -3 -7 2 -5C7 -3 1 5 .500 16C.800 24 6.500 28.500 3.500 31.500C-1 34.500 -8 30 -15 29.500C-38 27.500 -56 32.500 -84 32.500H${FAR}Z`, pull = 9, t = "4.8s infinite";
  const cap = "M-31 1C-29 -7 -20 -11 -9 -10C3 -9 11 -3 14 8L8.500 10C5 4 0 2 -4 5Z";
  add("shrimp", { pull, halo: "#BFE3FF", title: "#2D2A6E", pad: 29 }, plate(d, "#BFE3FF", P(`M${FAR} 25H-84C-50 25 -24 26 -8 12C-4 8 0 4 6 2V40H${FAR}Z`, "#86C2FF"), HOLO, 5)
    + at(-11, 17, 0, P("M2 -6.500A6.800 6.800 0 1 0 6.500 3A5.600 5.600 0 0 1 2 -6.500Z", "#FFE27A", ink(1.8)))
    + sh(cap) + P(cap, "#2D2A6E") + P("M14 8C12 1 7 -4.500 0 -8C4 -3 6 3 8.500 10Z", "#1C1A4E") + dot(-20, -4.5, 1.7, "#FFE27A") + dot(-10, -5.5, 1.7, "#FFE27A") + dot(-2, -1.5, 1.7, "#FFE27A") + line(cap, K, 2.2) + P("M-35 1C-35 -2.500 -31 -3 -29 -2C-19 -1 -11 1 -3 4C1 5.500 .500 10.500 -4 10C-13 7 -22 5.500 -31 5C-34 5 -35 3 -35 1Z", W, ink(2.2)) + dot(12, 11.5, 5, W, 2.2));
  css("shrimp", "td-a", `transform-origin:60% 90%;animation:tb-shrimp ${t}`);
  const feather = P("M-8 6C-9 0 -3 -6 8 -7C8 1 3 7 -4 6.500Z", W, ink(1.8)) + line("M-11 9L3 -3", K, 1.5);
  piece("shrimp", "td-b", 90, [-52, -2], `tb-shrimp-b ${t}`, at(-52, -4, -20, feather, .8), { pull, more: ";opacity:0" });
  piece("shrimp", "td-c", 60, [0, 10], `tb-shrimp-c ${t}`, at(6, 26, 40, feather, .72), { pull, more: ";opacity:0" });
  keys("shrimp", "0%,22%,60%,100%{transform:none}28%{transform:scale(1.02,.8)}36%{transform:scale(.99,1.1)}44%{transform:scale(1.006,.95)}52%{transform:scale(1,1.02)}");
  keys("shrimp-b", "0%,27%{opacity:0;transform:none}28%{opacity:1;transform:none}40%{opacity:1;transform:translate(-6px,-13px) rotate(30deg)}52%{opacity:1;transform:translate(5px,-9px) rotate(-20deg)}64%,100%{opacity:0;transform:translate(-3px,-1px) rotate(15deg)}");
  keys("shrimp-c", "0%,27%{opacity:0;transform:none}28%{opacity:1;transform:none}40%{opacity:1;transform:translate(6px,-14px) rotate(-30deg)}52%{opacity:1;transform:translate(0,-10px) rotate(20deg)}64%,100%{opacity:0;transform:translate(4px,0) rotate(-15deg)}"); }

/* ---------- 확성기 ---------- */
{ const pull = 9, d = `M${FAR} 3.500H-120L-46 1.500C-30 1 -18 -3 -6 -10L-6 34C-18 31 -30 30.500 -46 30.500L-120 29H${FAR}Z`;
  const horn = "M-26 -1C-18 -3 -11 -6.500 -5 -10V33.500C-11 32 -18 31.200 -26 31Z", lip = `<ellipse cx="-4" cy="11.800" rx="8" ry="22" fill="${HOLO}" ${ink(2.2)}/><ellipse cx="-3" cy="11.800" rx="4.800" ry="16.500" fill="#8E0F17" ${ink(1.8)}/><path d="M-4 24C-1 21 1 17 1.600 11.800C1.600 21 -.500 28 -3 28.300C-4 28 -5 27 -5.500 25.500Z" fill="#FF6F7E"/>`;
  add("whale", { pull, text: W, title: "#FFE27A", halo: "#B3121A", pad: 33 }, P("M-84 29H-70L-72 37H-82Z", K, ink(2)) + plate(d, "#FF3B30", P(`M${FAR} 24.500H-46C-30 24.500 -18 25 0 26V40H${FAR}Z`, "#C81E1E"))); 
  piece("whale", "td-c", 56, [-26, 15], `tb-whale ${TT}`, P("M-5 -10L-1 -10.500C4 -8 7 2 7 12S4 33 -1 35H-4Z", K, ink(2)) + P(horn, "#FF3B30") + P("M-26 24.500C-18 24.500 -11 25 -5 26V33.500C-11 32 -18 31.200 -26 31Z", "#C81E1E") + P("M-21 -2.400L-15.500 -4.500V32L-21 31.300Z", W) + P("M-21 24.600L-15.500 25V32L-21 31.300Z", "#D9D0E6") + line("M-26 -1C-18 -3 -11 -6.500 -5 -10M-5 33.500C-11 32 -18 31.200 -26 31", K, 2.2) + lip, { pull });
  shine("whale", d, 4, { pull });
  keys("whale", "0%,24%,64%,100%{transform:none}28%{transform:scale(1.16,1.1) rotate(-3deg)}32%{transform:scale(1.04) rotate(3deg)}36%{transform:scale(1.18,1.12) rotate(-3deg)}40%{transform:scale(1.05) rotate(3deg)}44%{transform:scale(1.18,1.12) rotate(-3deg)}48%{transform:scale(1.04) rotate(2deg)}54%{transform:scale(1.08) rotate(-1deg)}"); }

/* ---------- 울타리 ---------- */
{ const d = `M${FAR} 4H-3L0 7V26L-3 29H${FAR}Z`, pull = 7;
  const post = `<pattern id="s" patternUnits="userSpaceOnUse" width="28" height="60" patternTransform="translate(-34 -12)"><path d="M7 52V11L13.500 4L20 11V52Z" fill="${K}" ${ink(2)} transform="translate(2.200 1)"/><path d="M7 52V11L13.500 4L20 11V52Z" fill="#C98A4B"/><path d="M15.500 6.200L20 11V52H15.500Z" fill="#9C6330"/><path d="M7 52V11L13.500 4L20 11V52Z" fill="none" ${ink(2)}/></pattern>`;
  const grass = "M7 40V32" + [...Array(30)].map((_, i) => ["l-2.500 -5l-3 3.500l-3 -4.500l-3 5", "l-2.500 -3l-2.500 2.500l-2 -5.500l-4 7"][i % 2]).join("") + "V40Z";
  add("sheep", { pull, halo: "#FFC988", title: "#6B3A0C", pad: 17 }, post + P("M-400 -12H-2V36H-400Z", "url(#s)") + plate(d, "#FFC988", band(24, "#E8A35C") + line("M-300 8H-240M-226 8.500H-160M-148 8H-112M-98 8.500H-60M-46 8H-12", "#D98F45", 1.500), HOLO, 4) + P(grass, "#6CCB4A", ink(1.8)));
  const curl = [[-5, -4, 3.7], [-1.5, -6.5, 3.8], [3, -6.6, 3.8], [6.8, -4, 3.6], [5.5, -.500, 3.4], [.500, 0, 3.6], [-4, -.500, 3.4]], c = (g, f) => curl.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${n1(q + g)}" fill="${f}"/>`).join("");
  piece("sheep", "td-c", 60, [-4, -4], `tb-sheep ${TT}`, at(-5, -.600, 0, line("M-3.500 2V7M-.500 2V7M4 2V7M7 2V7", K, 3.6) + c(1.9, K) + c(0, W) + P("M-5 -4H6V0H-4Z", W) + P("M9.700 -2.500C9 2 5 3.600 .500 3.300C-3 3.200 -6 2 -7 0C-2 1.500 6 1 9.700 -2.500Z", "#D9D0E6") + `<ellipse cx="-9" cy="-5" rx="3.600" ry="4.600" transform="rotate(24 -9 -5)" fill="#5B4A6B" ${ink(1.8)}/>` + P("M-7 -7.500L-3 -7C-3 -4.500 -5.500 -4 -7 -5Z", "#FF9DB4", ink(1.4)) + dot(-10, -5.500, 1.1, W), .92), { pull });
  shine("sheep", d, 4.6, { pull });
  keys("sheep", "0%,20%,84%,100%{transform:none}23%{transform:scale(1.12,.78)}29%{transform:translate(-14px,-13px) rotate(14deg)}35%{transform:translate(-28px,0) rotate(-4deg)}38%{transform:translate(-28px,1px) scale(1.12,.8)}41%{transform:translate(-28px,0)}50%{transform:translate(-28px,0)}53%,58%{transform:translate(-28px,0) scale(-1,1)}61%{transform:translate(-28px,1px) scale(-1.12,.78)}67%{transform:translate(-14px,-13px) scale(-1,1) rotate(14deg)}73%{transform:scale(-1,1)}76%{transform:translate(0,1px) scale(-1.12,.8)}80%{transform:scale(-1,1)}"); }

/* ---------- 소 방울 ---------- */
{ const d = `M${FAR} 1.250H-60C-52 1.250 -50 -3 -42 -3S-32 1.500 -24 1C-15 0 -6 3 -5 10C-4 15 -8 16 -6 22C-4 30 -14 32.500 -22 30.500S-34 34 -44 34S-54 30.750 -62 30.750H${FAR}Z`, pull = 8;
  const spots = "M-42 -6C-44 3 -37 8 -30 6C-24 5 -23 -1 -24 -4ZM-20 10C-19 6 -13 6 -11.500 10C-10 14 -13 19 -16.500 18.500S-21 14 -20 10ZM-88 -2C-91 4.500 -82 8 -76 6C-70 4 -70 0 -71 -2ZM-128 -2C-128 4 -121 6.500 -114 5C-108 4 -108 0 -110 -2ZM-172 -2C-170 6 -160 7 -156 4C-153 2 -153 0 -154 -2ZM-60 36C-62 28 -54 24.500 -48 26C-42 28 -41 32 -42 36ZM-104 36C-106 29 -98 26 -92 27.500C-87 29 -87 32 -88 36ZM-148 36C-149 29 -141 26 -136 28C-132 30 -132 33 -133 36ZM-12 36C-18 30 -16 24 -10 23C-4 22 0 26 0 36Z";
  add("cow", { pull, title: "#C2306A", lvPlate: "", pad: 32 }, plate(d, W, P(`M${FAR} 27H-62C-40 29 -16 30 -9 6L4 2V40H${FAR}Z`, "#E3DCEE") + P(spots, "#43365C")));
  const bell = "M-6 1C-5 -4 9 -4 10 1L15 22C16 26 -12 26 -11 22Z";
  piece("cow", "td-c", 50, [2, -7], `tag-tilt ${TT}`, dot(4, 28, 5, K) + sh(bell) + dot(2, 27, 4.4, "#E09A00", 2.2) + line("M-3 -1V-5A5 5 0 0 1 7 -5V-1", K, 5) + line("M-3 -1V-5A5 5 0 0 1 7 -5V-1", "#FF3B30", 1.600) + P(bell, "#FFC21A") + P("M5 -2.400C8 -2 9.500 -1 10 1L15 22C15 24 10 25 5 25Z", "#F2A900") + P("M-8.300 11H12.400L13.800 17H-9.800Z", HOLO, ink(1.6)) + line("M-2.500 2L-4 7.500", W, 2.4) + line(bell, K, 2.2), { pull });
  shine("cow", d, 4.4, { pull, bar: bar(BAR, "#FFB3CC") }); }

emit("borders-a", "", `\n${tail.join("\n")}\n`);
