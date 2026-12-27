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

emit("patterns-a");
