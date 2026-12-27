// Card patterns of the first eleven animal sets and two of the monthly items: node tools/art/patterns-a.mjs -> art/patterns-a.js
// Same rules as patterns.mjs: b-pb-<id> ground, b-pm-<id>-<n> the pieces that move (or lie over them),
// b-ph-<id>-<n> pieces of the capture mark, b-s-<id>-<name> stickers. Moved by art/pattern-fx-a.js.
import { K, W, f1, S, s2, pt, P, line, base, shade, at, dots, holoEdge, star, spark, cut, bits, add, strokes, sticker, move, emit } from "./pt-lib.mjs";

const el = (x, y, rx, ry, c, more = S) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${c}"${more ? " " + more : ""}/>`;
const ci = (x, y, r, c, more = S) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}"${more ? " " + more : ""}/>`;
const see = (id, more = "") => `<use href="#b-${id}"${more ? " " + more : ""}/>`;
// a long outline that is painted several times is written once: sh(id, d) gives a brush for it
const sh = (id, d) => { bits.push(`<path id="b-${id}" d="${d}"/>`); return (fill, w, c = K) => see(id, `fill="${fill}"${w ? ` stroke="${c}" stroke-width="${w}"` : ""}`); };
// a piece that leaves the card: ink edge, white rim, the drawing, ink again
const loose = (b, fill, inner = "", ink = 3) => b(K, 9.6) + b(W, 6, W) + b(fill) + inner + b("none", ink);
const drop = (r) => `M0 ${f1(-r * 1.5)}C${f1(r * .5)} ${f1(-r * .7)} ${r} ${f1(-r * .3)} ${r} ${f1(r * .25)}A${r} ${r} 0 0 1 ${-r} ${f1(r * .25)}C${-r} ${f1(-r * .3)} ${f1(-r * .5)} ${f1(-r * .7)} 0 ${f1(-r * 1.5)}Z`;
// an arm that gets thinner along a line of points [x, y, width]: its outline, a strip of it, a place on it
const arm = (list, n = 6) => {
  const mid = []; for (let i = 0; i < list.length - 1; i++) { const p = [list[i - 1] || list[i], list[i], list[i + 1], list[i + 2] || list[i + 1]]; for (let j = 0; j < n; j++) { const t = j / n; mid.push([0, 1, 2].map((k) => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3))); } }
  mid.push(list.at(-1));
  const side = (q) => mid.map(([x, y, w], i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * w * q, y + (b[0] - a[0]) / l * w * q]; });
  const r = (v) => +v.toFixed(1), w = r(list.at(-1)[2] / 2), open = (a) => a.map((p) => p.map(r).join(" ")).join("L");
  return { d: `M${open(side(.5))}A${w} ${w} 0 0 0 ${open(side(-.5).reverse())}Z`, strip: (from, to) => `M${open(side(from))}L${open(side(to).reverse())}Z`, on: (t, q = 0) => { const i = Math.round(t * (mid.length - 1)); return [...side(q)[i], mid[i][2]]; } };
};

/* ---------- 퐁당 : somebody has just dived into the pond ---------- */
{ const H = "#A59BD6", D = "#7F73BD", L = "#DDD8F5", A = "#3EC6FF", B = "#1E8BE0", C = "#BFEFFF";
  cut("pm-hippo-4", P(drop(4), C, s2(2)) + line("M-1.600 1V-.6", W, 1.6));
  const dr = (x, y, k, a = 0) => at(x, y, a, see("pm-hippo-4"), k);
  const legs = sh("pm-hippo-l", "M27 52C23 43 20 36 17.500 29M39 52C43 43 46 36 48.500 29"), body = sh("pm-hippo-b", "M14 66C13 48 21 39 33 39C45 39 53 48 52 66Z");
  cut("pm-hippo-6", `<ellipse rx="8.800" ry="6.600" fill="${L}" ${S}/>` + ["-6.200 -4", "0 -6.400", "6.200 -4"].map((p) => `<ellipse rx="2.700" ry="2.300" fill="${W}" ${s2(1.8)} transform="translate(${p})"/>`).join("") + line("M-4 1.500C-1.500 3.500 1.500 3.500 4 1.500", D, 1.8));
  const hippo = legs("none", 15) + legs("none", 11, H) + line("M39 52C43 43 46 36 48.500 29", D, 11) + at(16.5, 24, -20, see("pm-hippo-6")) + at(49.5, 24, 20, see("pm-hippo-6")) + line("M33 40C33 33 39 34 37 27", K, 5.6) + line("M33 40C33 33 39 34 37 27", H, 2.2) + body(H) + P("M52 66C53 48 45 39 34 39C43 45 45 55 43 66Z", D) + body("none", 2.4) + line("M19 53C20 49 22 47 25 45", W, 2.6);
  const crown = sh("pm-hippo-c", "M10 74C6 69 10 64 5 58C2 54 8 51 11 55C14 59 15 61 19 63C20 60 17 57 18 52.500C19 49 25 49 25 54C25 59 29 64 33 64C37 64 41 59 41 54C41 49 47 49 48 52.500C49 57 46 60 47 63C51 61 52 59 55 55C58 51 64 54 61 58C56 64 60 69 56 74C49 80 17 80 10 74Z");
  const foam = P("M11 74C10 71 13 69 16 71C18 67 24 67 26 70C29 67 37 67 40 70C42 67 48 67 50 71C53 69 56 71 55 74C48 79 18 79 11 74Z", W) + line("M8.500 57C11 61 13 63 15 65M21.500 54V60M44.500 54V60M57.500 57C55 61 53 63 51 65", C, 2.4);
  const peel = at(33, 18, -14, P("M0 -6C-5 -6 -11 -4 -13 3C-8 1 -5 1 -3 2C-2 5 2 5 3 2C5 1 8 1 13 3C11 -4 5 -6 0 -6Z", "#FFD400", s2(2.4)) + P("M-1.500 -6V-10H2V-6Z", "#F2A900", s2(2)) + line("M-8 -2C-6 -3.500 -4 -4 -3 -4", W, 1.8), .8);
  add("hippo", cut("pb-hippo", base("#E3F8FF") + P("M0 45C10 42 20 46 33 44S56 42 66 45V92H0Z", A, S) + P("M0 78C12 75 22 82 36 79S58 76 66 79V92H0Z", B) + P("M4 48C4 45 14 45 14 48S4 51 4 48ZM53 50C53 47 63 47 63 50S53 53 53 50Z", "#17B26A", s2(2)) + peel + dr(10, 42, .7, -14) + dr(56.5, 41, .7, 14)) +
    cut("pm-hippo-1", hippo) + cut("pm-hippo-2", el(33, 70, 32, 9.5, "#8FE0FF", s2(2.2)) + el(33, 70, 27, 6.6, B, "")) +
    cut("pm-hippo-3", crown("#5CD0FF") + foam + crown("none", 2.2)) + holoEdge,
    { attr: "", body: [[12, 34, 5.5, -16], [54, 40, 6.5, 14], [13, 66, 7, 8], [45, 12, 5.5, 20], [55, 72, 5, -10]].map(([x, y, r, a]) => at(x, y, a, `<path d="${drop(r)}"/>`)).join("") + `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M22 86C29 81 37 81 43 85M42 57C48 53 56 53 62 57M4 50C9 47 15 47 20 50"/></g>` });
  cut("pm-hippo-5", `<ellipse cx="33" cy="70" rx="29" ry="8" fill="none" stroke="${W}" stroke-width="3"/>`);
  // the mark: legs that kick in a crown of water
  cut("ph-hippo-1", ci(16.5, 23, 13.4, K, "") + ci(49.5, 23, 13.4, K, "") + legs("none", 24) + legs("none", 20.5, W) + ci(16.5, 23, 11.6, W, "") + ci(49.5, 23, 11.6, W, "") + hippo);
  cut("ph-hippo-2", crown(K, 6.4) + crown(W, 4, W) + crown("#5CD0FF") + foam + crown("none", 2));
  sticker("hippo-drop", "M12 0C15 6 20.500 9.500 20.500 15A8.500 8.500 0 0 1 3.500 15C3.500 9.500 9 6 12 0Z", A, P("M12 0C15 6 20.500 9.500 20.500 15A8.500 8.500 0 0 1 7 21.800C14 20 16 12 12 0Z", B) + line("M7 15C7 13 8 11.500 9 10.500", W, 2.4));
  sticker("hippo-peel", "M10 7V2H14.500V7C20 8 24 12 24 20C20 17 17 16 15.500 17C15 23 9 23 8.500 17C7 16 4 17 0 20C0 12 4 8 10 7Z", "#FFD400", P("M14.500 7C20 8 24 12 24 20C20 17 17 16 15.500 17C15 23 11 22 12.500 17C14 13 14 10 14.500 7Z", "#F2A900") + line("M4 14C5 12 7 10.500 8.500 10", W, 2)); }

/* ---------- 아이디어 : bulbs over a head that thinks ---------- */
{ const V = "#6C5BD0", V2 = "#5241AE", F = "#A8683C", F2 = "#84492A", M = "#F3CE94", Y = "#FFD400", Y2 = "#F2A900", G = "#D9D3E6";
  const glass = sh("pm-bear-g", "M-4 6C-4.500 11 -10 12.500 -10 20A10 10 0 0 0 10 20C10 12.500 4.500 11 4 6Z");
  const bulb = (c, d, w, f) => glass(c) + P("M4 6C4.500 11 10 12.500 10 20A10 10 0 0 1 -2 29.800C7 27 6 14 1 6Z", d) + at(0, 18.5, 0, P(spark(6.2), f, s2(1.8))) + glass("none", 2.2) + line("M-6.500 19C-6.500 17 -5.500 15.500 -4.500 14.500", w, 2.2) + P("M-4.500 -1H4.500V7H-4.500Z", G, s2(2.2)) + line("M-4 3H4", K, 1.8);
  cut("pm-bear-0", bulb(V, V2, "#BDB2F5", V2)); cut("pm-bear-9", bulb(Y, Y2, W, W));
  const hang = (i, x, y, k) => at(x, y, 0, see("pm-bear-" + i), k), on = (x, y, k) => ci(x, y + 20 * k, 14.5 * k, "#FFE66B", "") + hang(9, x, y, k);
  const eye = (x, r, q) => ci(x, 77, r, W) + ci(x + q, 74.6, 2.7, K, ""), head = "M10 92C8 78 13 62.500 33 62C53 62.500 58 78 56 92Z";
  add("bear", cut("pb-bear", base("#3A2A7A") + shade("#2C1F63") + line("M17.500 0V14M49 0V20M33 0V26", K, 2.6) + dots([[25, 12, 1.2], [41, 14, 1.2], [11, 50, 1.4], [56, 56, 1.4]], "#8F7FE8") + hang(0, 17.5, 11, .92) + hang(0, 49, 17, .92) + ci(33, 44, 14, "#6F4FC0", "") + hang(9, 33, 23, 1.06) +
    ci(13, 68, 6.5, F) + ci(13, 68, 2.8, M, "") + ci(53, 68, 6.5, F2) + ci(53, 68, 2.8, M, "") + P(head, F) + P("M36 62C53 63 58 78 56 92H47C50 80 47 68 36 62Z", F2) + line(head, K, 2.4) + el(33, 88, 10, 6, M, "") + el(33, 84.4, 4, 2.6, K, "") + eye(24.5, 5.4, 1.4) + eye(41.5, 6.2, -1.4) + line("M19 70.500C21 69 24 69 26 70M38 67.500C41 66 44.500 66.500 47 69", K, 2.8)) + holoEdge,
    [[13, 22, 1, 8], [52, 34, 1.05, -10], [14, 64, .95, -8], [50, 76, .8, 12], [40, -8, .85, 0]].map(([x, y, k, a]) => at(x, y, a, `<path d="M-4.500 -2H4.500V1H-4.500ZM-4.500 2.500H4.500V5H-4.500ZM-4 6.500C-4.500 11 -10 12.500 -10 20A10 10 0 0 0 10 20C10 12.500 4.500 11 4 6.500Z"/>`, k)).join(""));
  cut("pm-bear-1", on(17.5, 11, .92)); cut("pm-bear-2", on(49, 17, .92)); cut("pm-bear-3", ci(33, 44, 20, "#FFF3A8", "") + ci(33, 44, 15, "#FFE66B", "") + hang(9, 33, 23, 1.06));
  // the mark: one big bulb, first dark, then lit
  const all = sh("ph-bear-a", "M20 54C19 44 4 38 4 16A29 29 0 0 1 62 16C62 38 47 44 46 54L45 64C45 71 39 75 33 75S21 71 21 64Z");
  const lamp = (c, d, f, hi) => all(K, 9.6) + all(W, 6, W) + all(c) + P("M46 54C47 44 62 38 62 16A29 29 0 0 0 42 -11.500C56 6 48 34 34 54Z", d) + at(33, 18, 0, P(spark(18), f, s2(3))) + all("none", 3.2) + line("M12 16C12 7 17 0 24 -4", hi, 5) + P("M20 54H46L45 64C45 71 39 75 33 75S21 71 21 64Z", G, s2(3.2)) + line("M21 61H45M23 67H43", K, 3);
  cut("ph-bear-1", lamp(V, V2, V2, "#BDB2F5")); cut("ph-bear-2", ci(33, 18, 47, "#FFF3A8", "") + ci(33, 18, 39, "#FFE66B", "") + lamp(Y, Y2, W, W));
  sticker("bear-bulb", "M8 17C7.500 14 2.500 12 2.500 7A9.500 9.500 0 0 1 21.500 7C21.500 12 16.500 14 16 17V20C16 22.500 14 24 12 24S8 22.500 8 20Z", Y, P("M16 17C16.500 14 21.500 12 21.500 7A9.500 9.500 0 0 0 14.500 -2C19 5 17 12 12 17Z", Y2) + P(move(spark(5), 12, 8), W, s2(1.6)) + P("M8 17H16V20C16 22.500 14 24 12 24S8 22.500 8 20Z", G, s2(1.8)) + line("M5.500 6.500C5.500 4 6.500 2 8.500 .8", W, 2));
  sticker("bear-star", move(spark(12), 12, 12), "#FFE66B", line("M10 11L11.500 8", W, 1.8)); }

/* ---------- 당근밭 : rows of earth, and ears that do not belong there ---------- */
{ const O = "#FF8A1F", O2 = "#E2660A", G = "#6CCB4A", G2 = "#3FA34D";
  const root = sh("pm-rabbit-r", "M-9.500 4C-10.500 -4 -4 -5 0 -3C4 -5 10.500 -4 9.500 4C8.500 15 4 25 0 31C-4 25 -8.500 15 -9.500 4Z");
  const leaves = P("M0 -2C-9 -5 -14 -11 -13 -17C-7 -16 -1 -11 0 -2Z", G, s2(2.2)) + P("M0 -2C9 -5 14 -11 13 -17C7 -16 1 -11 0 -2Z", G2, s2(2.2)) + P("M0 -2C-6 -8 -5 -17 0 -22C5 -17 6 -8 0 -2Z", G, s2(2.2)) + line("M0 -7V-14", G2, 1.8);
  const carrot = leaves + root(O) + P("M9.500 4C8.500 15 4 25 0 31C1 21 4 8 2.500 -3.500C6 -5 10.500 -4 9.500 4Z", O2) + line("M-8.500 9H-3.500M-6.500 17H-3M7.500 13H4", K, 1.8) + line("M-6 3C-6 1 -5 0 -4 -.5", W, 2.4) + root("none", 2.2);
  const c = (x, y, a, k) => at(x, y, a, see("pm-rabbit-0"), k);
  cut("pm-rabbit-0", carrot);
  const ear = (a) => at(0, 0, a, P("M-4.500 0C-7 -8 -6 -21 0 -26C6 -21 7 -8 4.500 0Z", W, s2(2.2)) + P("M-1.600 -4C-3 -11 -2.500 -17 0 -20.500C2.500 -17 3 -11 1.600 -4Z", "#FF9DBB"));
  const bun = at(19, 41, 0, at(-5, -4, -10, ear(0)) + at(5, -4, 14, ear(0)) + P("M-11 5C-11 -8 11 -8 11 5L12 28H-12Z", W, s2(2.2)) + ci(-4, 1.500, 4, W, s2(1.8)) + ci(4.5, 1.5, 4, W, s2(1.8)) + ci(-2.6, 1.6, 1.9, K, "") + ci(6, 1.6, 1.9, K, "") + el(1, 7.5, 2, 1.4, "#FF9DBB", s2(1.4)) + line("M-2 11C0 12.500 2 12.500 4 11", K, 1.6));
  const ridge = (y, c, hi, off) => { let d = `M${off - 24} ${y + 5}`; for (let x = off - 24; x < 70; x += 24) d += `C${x + 5} ${y - 3} ${x + 19} ${y - 3} ${x + 24} ${y + 5}`; return P(d + "V96H-30Z", c, S) + [0, 1, 2].map((i) => line(`M${off + i * 24 - 17} ${y + 2.5}C${off + i * 24 - 14} ${y + 1} ${off + i * 24 - 12} ${y + 1} ${off + i * 24 - 9} ${y + 2}`, hi, 2.2)).join(""); };
  add("rabbit", cut("pb-rabbit", base("#FFC4D8") + P("M34 20C29 20 29 14 34 14C35 9 43 9 45 13C50 11 54 16 51 20Z", W, "") + P("M0 38C14 28 26 34 36 31S58 28 66 34V92H0Z", G, S) + c(49, 40, 6, .6)) + cut("pm-rabbit-1", bun) + cut("pm-rabbit-2", ridge(42, "#B4703F", "#D99A66", 6)) + cut("pm-rabbit-3", c(10.5, 58, -8, .8) + c(55.5, 58, 8, .8)) + cut("pm-rabbit-4", ridge(61, "#8A4B28", "#B4703F", -4)) + cut("pm-rabbit-5", c(35, 51, 4, 1.18)) + cut("pm-rabbit-6", ridge(75, "#6B3619", "#8A4B28", 9)) + holoEdge,
    [[11, 30, -14, .75], [53, 38, 12, .8], [14, 64, 10, .8], [51, 74, -10, .7], [42, 9, 24, .5]].map(([x, y, a, k]) => at(x, y, a, `<path d="M0 -2C-9 -5 -14 -11 -13 -17C-7 -16 -4 -13 -3 -11C-4 -16 -3 -19 0 -22C3 -19 4 -16 3 -11C4 -13 7 -16 13 -17C14 -11 9 -5 0 -2ZM-9.500 5C-10 -2 -4 -3 0 -1C4 -3 10 -2 9.500 5C8.500 15 4 25 0 31C-4 25 -8.500 15 -9.500 5Z"/>`, k)).join(""));
  // the mark: the carrot comes out of its hole
  cut("ph-rabbit-1", P("M0 -24C5 -20 7 -15 6 -11C9 -16 13 -19 15 -18C17 -11 13 -4 8 -3C12 -2 11 4 10 8C8 17 4 26 0 33C-4 26 -8 17 -10 8C-11 4 -12 -2 -8 -3C-13 -4 -17 -11 -15 -18C-13 -19 -9 -16 -6 -11C-7 -15 -5 -20 0 -24Z", K, s2(7)) + P("M0 -24C5 -20 7 -15 6 -11C9 -16 13 -19 15 -18C17 -11 13 -4 8 -3C12 -2 11 4 10 8C8 17 4 26 0 33C-4 26 -8 17 -10 8C-11 4 -12 -2 -8 -3C-13 -4 -17 -11 -15 -18C-13 -19 -9 -16 -6 -11C-7 -15 -5 -20 0 -24Z", W, `stroke="${W}" stroke-width="4.200"`) + carrot);
  cut("ph-rabbit-2", el(33, 81, 41, 14, "#8A4B28", s2(3.4)) + el(33, 79, 28, 8.5, "#3B1D0C", s2(2.6)) + line("M4 74L8 71M57 71L62 74", "#C98A5C", 2.6));
  cut("ph-rabbit-3", P("M-8 81A41 14 0 0 0 74 81C71 83 65 83 61 79A28 8.500 0 0 1 5 79C1 83 -5 83 -8 81Z", "#8A4B28") + line("M5 79A28 8.500 0 0 0 61 79", K, 2.6) + line("M-8 81A41 14 0 0 0 74 81", K, 3.4) + line("M4 86L10 88.500M56 88.500L62 85.500", "#C98A5C", 2.6));
  const cs = "M10 8C8 4 8 0 11 -3C13 -1 14 1 14 3C16 0 19 -1 22 0C22 3 20 6 17 7.500C18 12 13 22 4 26C1 20 3 10 10 8Z", cb = P("M10 8C8 4 8 0 11 -3C13 -1 14 1 14 3C16 0 19 -1 22 0C22 3 20 6 15 8Z", G) + P("M17 7.500C18 12 13 22 4 26C10 20 14 14 14.500 7.500Z", O2) + line("M10 8C12 7 15 7 17 7.500", K, 1.8) + line("M5 13L8 14M4.500 19L7 20", K, 1.6);
  sticker("rabbit-carrot", cs, O, cb + line("M9 11L7.500 13", W, 2));
  sticker("rabbit-ears", "M6 24C0 24 -1 16 5 14C1 8 1 1 4 -1C8 0 10 7 11 12H13C14 7 16 0 20 -1C23 1 23 8 19 14C25 16 24 24 18 24Z", W, P("M4.500 2C7 4 8 9 8 13C5.500 10 4 6 4.500 2ZM19.500 2C17 4 16 9 16 13C18.500 10 20 6 19.500 2Z", "#FF9DBB") + ci(8.5, 18, 1.5, K, "") + ci(15.500, 18, 1.5, K, "") + line("M11 21H13", K, 1.8)); }

/* ---------- 빨판 : one long arm rolled up ---------- */
{ const R = "#FF4F6E", D = "#D42C50", L = "#FFC2CC";
  const a = arm([[-6, 90, 25], [16, 86, 24.5], [37, 78, 22], [51, 63, 17], [47, 50, 12.5], [35, 51, 9.5], [35, 60, 6.5], [41, 61, 4.5]]);
  const cup = (c, w = 2) => `<circle r="10" fill="${L}" ${s2(w)}/><circle r="5" fill="#C92750"/><path d="M-6.500 -2.500A7 7 0 0 1 -2.500 -6.500" stroke="${W}" stroke-width="2.200" fill="none"/>`, suck = ([x, y, r]) => at(x, y, 0, see("pm-octopus-0"), r / 10);
  cut("pm-octopus-0", cup());
  const spots = [.17, .31, .44, .55, .65, .74, .83, .91].map((t) => { const [x, y, w] = a.on(t, -.12); return [x, y, w * .31]; }), body = sh("pm-octopus-a", a.d);
  const bub = (x, y, r) => ci(x, y, r, "#4A50C8", `stroke="#8FB4FF" stroke-width="2"`) + line(`M${f1(x - r * .45)} ${f1(y - r * .1)}A${f1(r * .5)} ${f1(r * .5)} 0 0 1 ${x} ${f1(y - r * .5)}`, W, 1.6);
  const one = cut("pm-octopus-4", body(R) + P(a.strip(.5, .27), D) + body("none", 2.4) + spots.slice(3).map(suck).join("")), turn = (x) => `<g transform="rotate(180 33 46)">${x}</g>`;
  add("octopus", cut("pb-octopus", base("#2B2F8F") + shade("#20246F") + bub(14, 66, 4) + bub(52, 26, 4) + bub(24, 60, 2) + bub(43, 33, 2) + turn(one + suck(spots[1]) + suck(spots[2])) + one) + [0, 1, 2].map((i) => cut("pm-octopus-" + (i + 1), suck(spots[i]))).join("") + holoEdge,
    `<path fill-rule="evenodd" d="${[[12, 30, 8], [55, 40, 9], [13, 60, 6], [48, 11, 6.5], [54, 66, 6.5], [14, 82, 8.5], [36, 83, 5.5], [30, 10, 4]].map(([x, y, r]) => [r, r * .5].map((q) => `M${f1(x - q)} ${y}a${q} ${q} 0 1 0 ${f1(2 * q)} 0a${q} ${q} 0 1 0 ${f1(-2 * q)} 0`).join("")).join("")}"/>`);
  // the mark: the arm slaps down and its suckers hold on
  const b = arm([[50, 122, 34], [40, 96, 32], [22, 70, 29], [16, 38, 25], [32, 8, 21], [58, 4, 16], [68, 21, 12], [57, 29, 9]]), big = [.18, .31, .44, .56, .67, .78, .88].map((t) => { const [x, y, w] = b.on(t, .06); return [x, y, w * .3]; });
  cut("ph-octopus-1", loose(sh("ph-octopus-a", b.d), R, P(b.strip(-.5, -.28), D), 3.4) + big.map(suck).join(""));
  cut("ph-octopus-2", el(44, 100, 36, 11, "#3A2A7A", s2(3.4)) + el(44, 98.500, 25, 6.5, "#1B1140", ""));
  cut("ph-octopus-3", P("M8 100A36 11 0 0 0 80 100C77 101 72 101 69 98.500A25 6.500 0 0 1 19 98.500C16 101 11 101 8 100Z", "#3A2A7A") + line("M8 100A36 11 0 0 0 80 100", K, 3.4) + line("M20 104.500C24 106.500 28 107 32 107.500", "#8F7FE8", 2.4));
  sticker("octopus-ink", "M12 -1C16 5 22 9 22 15C22 21 17.500 24.500 12 24.500S2 21 2 15C2 9 8 5 12 -1Z", "#3A2A7A", P("M12 -1C16 5 22 9 22 15C22 21 17.500 24.500 12 24.500C10 24.500 8 24 6.500 23C15 22 18 12 12 -1Z", "#251A55") + ci(7.5, 14.500, 2.4, W, "") + ci(9, 19, 1.300, W, ""));
  sticker("octopus-cup", "M0 12A12 12 0 0 1 24 12A12 12 0 0 1 0 12Z", L, ci(12, 12, 6.2, "#C92750", s2(2)) + line("M4 9.500C5 6.500 7 4.800 9.500 4", W, 2.4));
  const t = arm([[7, 25, 11], [3, 13, 9], [9, 3, 7.5], [19, 3, 6], [21, 11, 4.5], [15, 12, 3.4]], 4);
  sticker("octopus-tip", t.d, R, P(t.strip(-.5, -.22), D) + dots([.12, .32, .5, .68].map((q) => { const [x, y, w] = t.on(q, .1); return [x, y, w * .24]; }), L), 2); }

/* ---------- 바닷가 : the beach from above, and two eyes in the sand ---------- */
{ const A = "#FFD98A", A2 = "#F2BC5E", B = "#2CC5C0", R = "#FF5A36", R2 = "#D93A1E", P1 = "#FF7FA8", P2 = "#E0507F";
  const wave = (y, k = 1) => `C6 ${y + 9 * k} 14 ${y + 9 * k} 20 ${y}C26 ${y + 9 * k} 34 ${y + 9 * k} 40 ${y - 3}C46 ${y + 5 * k} 54 ${y + 5 * k} 60 ${y - 7}C64 ${y - 3} 70 ${y - 3} 76 ${y - 9}`;
  const sea = P(`M-8 -50V32${wave(32)}V-50Z`, W, s2(2.4)) + P(`M-8 -50V25${wave(25, .8)}V-50Z`, B) + P(`M-8 -50V9${wave(9, .8)}V-50Z`, "#139C9C") + line("M10 19C14 22 18 22 22 19M38 14C42 17 46 17 50 14M20 -4C24 -1 28 -1 32 -4", "#A8F0EA", 2.4);
  const fan = sh("pm-crab-f", "M0 13C-3 13 -5 11 -5 9C-11 6 -14 0 -13 -5C-12 -9 -8 -9 -7.500 -9C-6.500 -12 -3 -13 0 -11C3 -13 6.500 -12 7.500 -9C8 -9 12 -9 13 -5C14 0 11 6 5 9C5 11 3 13 0 13Z");
  cut("pm-crab-0", fan(W) + P("M7.500 -9C8 -9 12 -9 13 -5C14 0 11 6 5 9C5 11 3 13 0 13C2 8 7 0 7.500 -9Z", "#FFC2D4") + line("M-7.500 -9L-2 8M0 -11V8M7.500 -9L2 8M-5 9H5", P2, 2) + fan("none", 2.4));
  const eye = (x, y, m) => line(`M${x} ${y}L${x - m * 1.5} ${y + 13}`, K, 7) + line(`M${x} ${y}L${x - m * 1.5} ${y + 13}`, m > 0 ? R : R2, 3) + ci(x, y, 6.2, W, s2(2.2)) + ci(x - 1.4, y + 1.2, 2.5, K, "") + P(`M${x - 6.2} ${y}A6.200 6.200 0 0 1 ${x + 6.2} ${y}Z`, R, s2(2.2));
  const crab = P("M12 73C8 68 7 60 12 55L15 62L20 56C24 62 21 69 17 73Z", R, s2(2.4)) + P("M54 73C58 68 59 60 54 55L51 62L46 56C42 62 45 69 49 73Z", R2, s2(2.4)) + eye(27.5, 57, -1) + eye(39, 57, 1) + P("M19 76C20 68 27 65 33 65C39 65 46 68 47 76Z", R, s2(2.4));
  const heap = P("M-4 74C4 70 12 71 18 73C26 70 40 70 48 73C56 71 62 71 70 74V96H-4Z", A, S) + P("M-4 88C14 80 30 90 46 84S62 82 70 84V96H-4Z", A2) + dots([[12, 79, 1.2], [30, 76.500, 1.2], [44, 80, 1.2]], "#C98A3A") + at(53, 80, 16, see("pm-crab-0"), .74);
  const st = `M0 -11C2 -11 3 -5 4 -4C6 -3.500 11 -4 11 -2.500C11 0 6 2 5.500 4C5.500 6 8 10 6.500 11C5 12 2 8 0 8S-5 12 -6.500 11C-8 10 -5.500 6 -5.500 4C-6 2 -11 0 -11 -2.500C-11 -4 -6 -3.500 -4 -4C-3 -5 -2 -11 0 -11Z`;
  add("crab", cut("pb-crab", base(A) + P(`M-8 0V42${wave(42)}V0Z`, A2) + dots([[10, 56, 1.2], [58, 50, 1.2], [22, 50, 1.2], [58, 62, 1.2], [36, 47, 1.2]], "#C98A3A")) + cut("pm-crab-4", at(50, 41, 18, P(st, P1, s2(2.4)) + P("M0 8S5 12 6.500 11C8 10 5.500 6 5.500 4C6 2 11 0 11 -2.500C7 -1 2 0 0 8Z", P2) + dots([[0, -5, 1.1], [-5, -1, 1.1], [0, 0, 1.1], [-3, 5, 1.1], [4.500, -.5, 1.1]], W), .92)) + cut("pm-crab-1", sea) + cut("pm-crab-2", crab) + cut("pm-crab-3", heap) + holoEdge,
    [[12, 34, -14, .8], [54, 72, 12, .8]].map(([x, y, a, k]) => at(x, y, a, `<path d="M0 13C-3 13 -5 11 -5 9C-11 6 -14 0 -13 -5C-12 -9 -9 -9.500 -8 -8L-4 7L-5 -11C-4 -12 -2 -12 -1 -11V7H1V-11C2 -12 4 -12 5 -11L4 7L8 -8C9 -9.500 12 -9 13 -5C14 0 11 6 5 9C5 11 3 13 0 13Z"/>`, k)).join("") + [[54, 32, 14, .9], [12, 76, -10, .85], [42, 9, 20, .6]].map(([x, y, a, k]) => at(x, y, a, `<path d="${st}"/>`, k)).join(""));
  // the mark: a claw that pinches; the upper finger is loose
  const palm = sh("ph-crab-a", "M46 78C30 82 8 76 0 56C-7 38 0 14 18 4C16 18 20 32 32 38C42 43 54 42 60 48C68 56 62 74 46 78Z"), jaw = sh("ph-crab-b", "M66 58C78 42 74 12 48 -8C34 -18 20 -18 12 -14C26 -8 34 4 36 18C38 32 40 44 50 54C56 60 62 62 66 58Z");
  cut("ph-crab-1", P("M40 70C52 72 58 84 54 98C50 106 38 104 34 96C30 86 32 76 40 70Z", K, s2(9.6)) + P("M40 70C52 72 58 84 54 98C50 106 38 104 34 96C30 86 32 76 40 70Z", R2, `stroke="${W}" stroke-width="6"`) + P("M40 70C52 72 58 84 54 98C50 106 38 104 34 96C30 86 32 76 40 70Z", R2, s2(3.2)) + loose(palm, R, P("M46 78C30 82 8 76 0 56C14 66 40 68 63 54C66 62 60 74 46 78Z", R2) + line("M6 32C6 24 9 17 13 13", W, 4) + dots([[26, 56, 2.6], [36, 60, 2], [18, 50, 2]], "#A82A12"), 3.4));
  cut("ph-crab-2", loose(jaw, R, P("M66 58C78 42 74 12 48 -8C62 14 62 40 56 60C60 62 63 61 66 58Z", R2) + line("M34 -8C42 -3 48 4 51 11", W, 4), 3.4));
  sticker("crab-shell", "M12 24C9 24 7.500 22.500 7.500 20.500C2 17 -.5 11 .5 6.500C1.500 3 4.500 2.500 5.500 3C6.500 0 9.500 -.5 12 1C14.500 -.5 17.500 0 18.500 3C19.500 2.500 22.500 3 23.500 6.500C24.500 11 22 17 16.500 20.500C16.500 22.500 15 24 12 24Z", W, P("M18.500 3C19.500 2.500 22.500 3 23.500 6.500C24.500 11 22 17 16.500 20.500C16.500 22.500 15 24 12 24C14 18 18 12 18.500 3Z", "#FFC2D4") + line("M5.500 4L9.500 19M12 2V19M18.500 4L14.500 19M8 20H16", P2, 1.8));
  sticker("crab-star", move(st, 12, 12, 1.15), P1, dots([[12, 6, 1.3], [6.500, 11, 1.3], [12, 12.500, 1.3], [8.500, 18, 1.3], [17.500, 11, 1.3], [15.500, 18, 1.3]], W)); }

/* ---------- 별잠 : a moon for a cradle ---------- */
{ const N = "#2D2A6E", M = "#FFE27A", M2 = "#FFC21A", F = "#FF9A7A", F2 = "#E8684C", B = "#BFE3FF", B2 = "#8CC4F2", C = "#4A3FB0";
  const moon = sh("pm-shrimp-m", "M8.500 41C3 62 16 81 33 81S63 62 57.500 41C53 55 45 62 33 62S13 55 8.500 41Z");
  const seg = (x, y, r, c) => ci(x, y, r, c, s2(2.2));
  const nap = P("M9 58C10 52 13 49 18 50C24 46 36 47 37 52C39 57 37 63 33 65C26 68 14 67 9 58Z", B, s2(2.2)) + P("M37 52C39 57 37 63 33 65C26 68 16 66 12 62C22 63 33 62 37 52Z", B2) +
    P("M52 34C57 29 61 31 61 35C61 37 59 38 57.500 38C60 40 59 44 55 43C52 43 50 40 50 37Z", F2, s2(2.2)) + seg(50, 41, 5.4, F) + seg(50, 48, 6.8, F) + seg(46, 55, 8, F) + seg(38, 57.5, 9, F) + P("M14 53C14 43 21 37 30 38C40 39 43 47 41 54C39 62 30 64 23 63C17 62 14 59 14 53Z", F, s2(2.4)) + P("M41 54C39 62 30 64 23 63C32 61 37 54 36 42C41 45 42 50 41 54Z", F2) + line("M15 47C9 43 8 37 10 32M18 43C14 38 14 32 17 28", K, 2) +
    P("M13.500 46C20 41 33 40 42 46C43 35 39 28 30 26C24 25 18 28 16 33C13.500 38 13 42 13.500 46Z", C, s2(2.4)) + dots([[24, 34, 1.6], [33, 35, 1.8], [30, 29.500, 1.2]], M) + line("M13 46.500C21 41.500 34 40.500 42.500 46.500", K, 7) + line("M13 46.500C21 41.500 34 40.500 42.500 46.500", W, 3.2) +
    line("M18 53C19 55 22 55 23 53M29 54C30 56 33 56 34 54", K, 2.4) + ci(18, 58, 1.8, "#FF6F8F", "") + ci(35.500, 59, 1.8, "#FF6F8F", "");
  const cradle = line("M33 -6L10 41M33 -6L56 41", K, 4.4) + line("M33 -6L10 41M33 -6L56 41", "#E8DCFF", 1.4) + nap + moon(M) + P("M57.500 41C63 62 50 81 33 81C26 81 20 78 16 73.500C34 78 53 68 57.500 41Z", M2) + dots([[21, 68, 2.4], [29, 74.500, 1.6], [43, 72, 2.8]], "#E8A800") + moon("none", 2.4) + line("M11.500 55C12.500 60 14.500 64 17 67", W, 2.4);
  const tw = (x, y, k, a) => at(x, y, a, P(star(8, .52), M, s2(2.4)) + line("M-2.500 -1L-1 -3.500", W, 1.6), k);
  add("shrimp", cut("pb-shrimp", base(N) + shade("#221F57") + dots([[13, 40, 1.2], [47, 18, 1.2], [22, 12, 1.2], [56, 60, 1.2], [38, 86, 1.2], [10, 72, 1.2]], "#9C93FF")) + cut("pm-shrimp-1", cradle) + cut("pm-shrimp-2", tw(14.500, 19, .95, -10)) + cut("pm-shrimp-3", tw(52, 17, .8, 12)) + holoEdge,
    [[11, 30, 1.1, -10], [55, 36, .9, 12], [13, 74, .8, 10], [42, 10, .7, 8], [54, 80, .8, -8]].map(([x, y, k, a]) => at(x, y, a, `<path d="${star(8, .52)}"/>`, k)).join("") + `<path d="M38 74C36 84 46 90 54 84C48 84 42 80 42 72ZM4 46C3 56 12 62 20 57C14 56 9 52 8.500 45Z"/>`);
  // the mark: a pillow that bursts
  const pil = sh("ph-shrimp-a", "M-14 20C-20 12 -10 4 -2 10C18 4 48 4 68 10C76 4 86 12 80 20C84 34 84 52 80 66C86 74 76 82 68 76C48 82 18 82 -2 76C-10 82 -20 74 -14 66C-18 52 -18 34 -14 20Z");
  cut("ph-shrimp-1", loose(pil, B, P("M80 20C84 34 84 52 80 66C86 74 76 82 68 76C48 82 18 82 -2 76C-10 82 -18 76 -15 69C20 76 62 70 72 11C78 7 85 13 80 20Z", B2) + at(28, 42, -8, P(star(17, .54), M, s2(3))) + line("M-6 26C-7 33 -7 40 -6 46", W, 5), 3.4));
  const fe = "M5 20C-1 12 4 2 16 -1C23 -2 27 4 24 10C23 13 20.500 14 19 13.500C20 15.500 18 18 15 17.500C15 19.500 12.500 21 10 20.500C8 20.500 6.500 20.500 5 20Z";
  sticker("shrimp-feather", fe, W, P("M16 -1C23 -2 27 4 24 10C23 13 20.500 14 19 13.500C20 15.500 18 18 15 17.500C15 19.500 12.500 21 10 20.500C8 20.500 6.500 20.500 5 20C10 16 17 8 16 -1Z", B) + line("M5 20C9 16 13 11 16 6", "#6FA8DE", 2) + line("M0 26L5 20", K, 3) + line("M5 12C5 9 6.500 7 8.500 5.500", "#DDEEFF", 2)); 
  sticker("shrimp-star", move(star(12.5, .54), 12, 13), M, P(move("M0 -12.500L3.970 -5.460L11.890 -3.860L6.420 2.090L7.350 10.110L0 6.750Z", 12, 13), M2) + line("M8.500 10L10.500 6.500", W, 2)); }

/* ---------- 물보라 : what comes out of the top of a whale ---------- */
{ const U = "#2D7BFF", U2 = "#1557D6", A = "#0FB5E8", C = "#BFEFFF", R = "#FF3B30";
  const jet = sh("pm-whale-j", "M28 66C28 55 24 47 18 44C14 42 11 46 12 52C5 51 2 43 6 37C1 32 5 23 12 25C13 17 22 15 26 20C29 14 37 14 40 20C44 15 53 17 54 25C61 23 65 32 60 37C64 43 61 51 54 52C55 46 52 42 48 44C42 47 38 55 38 66Z");
  const spout = jet(C) + line("M31.500 66C31 52 26 41 15 36.500M35.500 66C36 52 41 41 52 36.500", A, 3.4) + line("M33.500 60V34", A, 2.6) + P("M7 35C4 31 7 26 13 27C14 20 22 18 26 23C30 17 37 17 40 23C44 18 52 19 53 27C59 26 62 31 59 35C54 30 50 32 47 34C43 29 38 30 35 34C31 30 25 29 20 34C16 30 11 31 7 35Z", W) + jet("none", 2.4);
  const horn = at(33, 15.500, -14, P("M8 -3H14V4H8Z", "#FFD400", s2(2.2)) + P("M9 -5L-10 -11V12L9 6Z", R, s2(2.4)) + P("M9 6L-10 12V2L9 2Z", "#C71F1F") + el(-10, .5, 4, 11.5, "#FFD9D4", s2(2.4)) + line("M-3 7V12C-3 14 3 14 3 11V6", K, 2.2), .82);
  const back = "M-4 96C-4 71 12 61 33 61S70 71 70 96Z", eye = (x, m) => line(`M${x - 4 * m} 71L${x + 2 * m} 74L${x - 4 * m} 77`, K, 2.8);
  const head = P(back, U) + P("M40 61C58 63 70 74 70 96H56C58 81 52 68 40 61Z", U2) + line(back, K, 2.4) + el(33, 64, 8, 2.4, K, "") + eye(17, 1) + eye(49, -1) + ci(13, 81, 2.6, "#FF9DB4", "") + ci(53, 81, 2.6, "#FF9DB4", "") + P("M23 77C28 75 38 75 43 77C43 86 38 91 33 91S23 86 23 77Z", "#B5283C", s2(2.4)) + line("M12 69C15 66 19 64.500 23 64", "#8FC0FF", 2.4);
  const dr = (x, y, k, a) => at(x, y, a, P(drop(4), W, s2(2)), k);
  add("whale", cut("pb-whale", base("#FFD23F") + P("M66 34V92H8Z", "#FFB928") + dr(17, 57, .8, -20) + dr(49, 57, .8, 20) + dr(11, 14, .8, -30) + dr(55, 13, .8, 30)) + cut("pm-whale-1", spout) + cut("pm-whale-2", horn) + cut("pm-whale-3", head) + holoEdge,
    { attr: "", body: `<path d="M5 46C5 36 14 30 20 36C16 34 11 38 12 44V60H5ZM61 40C61 30 52 24 46 30C50 28 55 32 54 38V56H61ZM0 78C8 70 14 84 22 78S36 70 44 78S58 84 66 76V92H0Z"/>` + [[44, 9, 4], [12, 24, 3.6], [55, 66, 3.6]].map(([x, y, r]) => at(x, y, 0, `<path d="${drop(r)}"/>`)).join("") });
  // the mark: the same water, much more of it
  cut("ph-whale-1", jet(K, 7) + jet(W, 4.400, W) + spout);
  cut("ph-whale-3", [[K, 12], [W, 8]].map(([c, w]) => at(33, 15.5, -14, line("M14 -3V4H8M9 -5L-10 -11V12L9 6Z", c, w), .82)).join("") + horn);
  cut("ph-whale-2", loose(sh("ph-whale-a", "M-10 88C-16 80 -8 72 0 76C4 66 18 66 22 74C28 68 38 68 44 74C48 66 62 66 66 76C74 72 82 80 76 88C60 98 6 98 -10 88Z"), C, P("M-9 88C0 82 10 88 18 84C28 90 40 90 48 84C56 88 66 82 75 88C60 98 6 98 -9 88Z", A) + line("M4 78C7 75 12 75 14 78M52 78C55 75 60 75 62 78", W, 3)));
  sticker("whale-tail", "M10 25C10 19 9 15 7 12C2 13 -2 8 -1 2C4 1 10 4 12 9C14 4 20 1 25 2C26 8 22 13 17 12C15 15 14 19 14 25Z", U, P("M25 2C26 8 22 13 17 12C15 15 14 19 14 25H12C12 17 13 9 25 2Z", U2) + line("M2.500 4.500C4.500 5 6.500 6 8 8", "#8FC0FF", 1.8));
  sticker("whale-spray", "M10 25C10 20 8 16 5 15.500C3.500 15.500 3 17 3.500 19C0 18.500 -1.500 14 .5 11.500C-1.500 8 1 4.500 4.500 5C5.500 1.500 9 1 10.500 3C12 0 16 .5 17 3.500C20.500 2.500 23.500 5.500 22.500 9C25 11.500 24.500 16 21 18C21.500 15.500 20.500 14.500 19 15C16 16.500 14.500 20 14.500 25Z", C, line("M11.500 24C11 17 9 12.500 5 11M13.500 24C14 17 16 12.500 19.500 11", A, 1.8) + line("M4 8C5 7.500 6 7.500 7 8M10 6.500C11 5.500 12.500 5.500 13.500 6.500", W, 1.8)); }

/* ---------- 양털 : a sheep that is nearly all wool ---------- */
{ const F = "#5B4A6B", F2 = "#443651", L = "#DCD6F5", G = "#6CCB4A";
  const puff = (n, rx, ry, q, x = 0, y = 0) => { const on = (i) => { const a = (-90 + i * 360 / n) * Math.PI / 180; return [f1(x + rx * Math.cos(a)), f1(y + ry * Math.sin(a))]; }; let d = "M" + on(0).join(" "); for (let i = 0; i < n; i++) { const [a, b] = [on(i), on(i + 1)], r = f1(Math.hypot(b[0] - a[0], b[1] - a[1]) * q); d += `A${r} ${r} 0 0 1 ${b.join(" ")}`; } return d + "Z"; };
  const swirl = "M-5 3C-7 -4 3 -8 6 -2C8 4 0 7 -1.500 2C-2 -1 2 -1 2 1", curl = (x, y, k, a = 0) => at(x, y, a, line(swirl, "#C3B8EA", 2.6), k);
  const wool = sh("pm-sheep-w", puff(11, 22.5, 24, .56)), one = sh("pm-sheep-o", puff(7, 7.5, 7, .58));
  const two = (b, k) => b(L) + at(-1.6 * k, -2 * k, 0, b(W), .87);
  cut("pm-sheep-0", two(one, .8) + curl(-.6, -.6, .72) + one("none", 2.4));
  const p = (x, y, k, a = 0) => at(x, y, a, see("pm-sheep-0"), k);
  const leg = (x) => P(`M${x - 4} 70H${x + 4}V84H${x - 4}Z`, F, s2(2.4));
  const head = P("M20 46C13 41 9 45 10 49C12 54 18 54 21 52Z", F, s2(2.2)) + P("M46 46C53 41 57 45 56 49C54 54 48 54 45 52Z", F2, s2(2.2)) + P("M19 48C19 39 25 36 33 36S47 39 47 48C47 59 42 67 33 67S19 59 19 48Z", F) + P("M38 36.500C44 38 47 42 47 48C47 59 42 67 33 67C41 62 43 48 38 36.500Z", F2) + line("M19 48C19 39 25 36 33 36S47 39 47 48C47 59 42 67 33 67S19 59 19 48Z", K, 2.4) +
    P("M22.500 47.500H31.500A4.500 4.500 0 0 1 22.500 47.500ZM34.500 47.500H43.500A4.500 4.500 0 0 1 34.500 47.500Z", W, s2(2)) + ci(29.200, 49.400, 1.7, K, "") + ci(41.200, 49.400, 1.7, K, "") + line("M30 57.500L31.500 59M36 57.500L34.500 59", "#C9BEDB", 2) + line("M28.500 63C31 60.500 35 60.500 37.500 63", "#C9BEDB", 2.2);
  add("sheep", cut("pb-sheep", base("#9BD8FF") + P("M-3 26C-3 20 4 18 7 21C10 17 17 20 16 26ZM52 18C52 12 59 10 62 13C65 9 72 12 71 18Z", W, "") + P("M0 74C16 70 30 74 44 71S60 71 66 73V92H0Z", G, S) + line("M12 80V77M16 81L17 78M52 79V76M48 81L47 78", "#3FA34D", 2.2) + leg(23) + leg(43) + cut("pm-sheep-5", at(33, 47, 0, two(wool, 1.4) + wool("none", 2.4)) + curl(15, 34, .8, 0) + curl(51, 36, .8, 40) + curl(17, 60, .85, -60) + curl(49, 61, .85, 100) + curl(33, 73, .7, 10))) + cut("pm-sheep-4", head) + cut("pm-sheep-1", p(24, 32, 1.05, -20)) + cut("pm-sheep-2", p(42, 32, 1.05, 30)) + cut("pm-sheep-3", p(33, 26, 1.35)) + holoEdge,
    [[11, 32, 1.35, 0], [55, 42, 1.4, 20], [12, 66, 1.2, 40], [45, 11, 1, 10], [54, 74, 1.3, -20], [32, 84, .9, 0]].map(([x, y, k, a]) => at(x, y, a, `<path fill-rule="evenodd" d="${puff(7, 7, 6.500, .58)}M-3 2.500C-5 -2 1 -5 3 -1.500C5 2 0 4 -1 1L-2.500 1.500C-1 6 7 3 4.500 -2.500C2 -7 -7 -3 -5 3Z"/>`, k)).join(""));
  // the mark and the falling pieces: balls of wool
  cut("ph-sheep-1", at(33, 47, 0, wool(K, 9.6) + wool(W, 6, W)) + see("pm-sheep-5") + p(24, 32, 1.05, -20) + p(42, 32, 1.05, 30) + p(33, 26, 1.35) + see("pm-sheep-4"));
  sticker("sheep-wool", puff(7, 9, 8.500, .58, 12, 12), W, P("M20 16C15 21 8 21 3 17C5 25 11 25 13 22.500C18 25 23 21 20 16Z", L) + at(12, 11.500, 0, line(swirl, "#B9AEE0", 2.4), .8));
  sticker("sheep-yarn", "M0 12A11 11 0 0 1 22 12C22 16 20 19 18 20.500C20 22.500 23 21 25 23.500C20 26 16 24 14.500 22.500A11 11 0 0 1 0 12Z", "#7CC8FF", P("M17 2.500C21 9 19 18 9 23C18 24 23 18 22 12C22 8 20 4.500 17 2.500Z", "#3E9BEA") + line("M3 6.500C9 5 15 9 17.500 17M1.500 12C6 11 11 14 13 20.500M9 1.500C14 3 18.500 7 20.500 12", K, 1.7) + line("M4.500 9.500C5 8 6 6.500 7 5.500", W, 1.8)); }

emit("patterns-a");
