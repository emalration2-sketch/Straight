// Card patterns, bundle b: node tools/art/patterns-b.mjs -> art/patterns-b.js
// Same form as patterns.mjs: b-pb-<id> ground, b-pm-<id>-<n> what moves (art/pattern-fx-b.js),
// b-ph-<id>… the mark of a capture, b-s-<id><n> stickers that fall on the winning screen.
import { K, W, f1, S, s2, HOLO, GOLD, pt, poly, P, line, base, shade, at, dots, holoEdge, goldEdge, star, spark, bits, cut, light, add, strokes, sticker, move, emit } from "./pt-lib.mjs";

const circ = (x, y, r, fill, more = "") => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${fill}"${more ? " " + more : ""}/>`;
const el = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${more ? " " + more : ""}/>`;
let clips = 0; // a filled shape with things inside it, then its ink line
const pic = (id, d, fill, inner, w = 2) => { const c = `b-${id}-c${++clips}`; return `<clipPath id="${c}"><path d="${d}"/></clipPath>${P(d, fill)}<g clip-path="url(#${c})">${inner}</g>${line(d, K, w)}`; };
const rimmed = (d, inner, k = 1) => line(d, K, 9.5 * k) + P(d, W, `stroke="${W}" stroke-width="${6 * k}"`) + inner; // white sticker edge of a piece that leaves the card
const flip = (d) => { let i = 0; return d.replace(/[MLCQHVZ]|-?\d*\.?\d+/g, (m) => /[A-Z]/.test(m) ? m : (i++ % 2 ? m : f1(66 - m)) + " "); }; // left and right swapped on a card, M L C Q only
const eye = (x, y, r, dx = 0, dy = 0, q = .55) => circ(x, y, r, W, s2(2)) + circ(x + dx, y + dy, f1(r * q), K) + circ(x + dx + r * .18, y + dy - r * .2, f1(r * .2), W);
const ref = (id) => `<use href="#b-${id}"/>`; // a drawing that is already in the page, once more
const heart = (x, y, s) => { const p = (a, b) => `${f1(x + a * s)} ${f1(y + b * s)}`; return `M${p(0, .95)}C${p(-.5, .6)} ${p(-1.1, .2)} ${p(-1.1, -.35)}C${p(-1.1, -.78)} ${p(-.8, -.95)} ${p(-.55, -.95)}C${p(-.27, -.95)} ${p(-.08, -.75)} ${p(0, -.52)}C${p(.08, -.75)} ${p(.27, -.95)} ${p(.55, -.95)}C${p(.8, -.95)} ${p(1.1, -.78)} ${p(1.1, -.35)}C${p(1.1, .2)} ${p(.5, .6)} ${p(0, .95)}Z`; };

/* ---------- deer: a heart with antlers, and its beat goes out in rings ---------- */
{ const H = "#FF3B6B", H2 = "#CF1E50", big = heart(33, 57, 17), ant = "M25 43C25 34 18 32 15 19M21.500 34C17 34 12.500 32 10.500 26M23.500 37C27 32 27 28 26 23", ear = "M20 46C13 48 8 45 6 39C12 36 19 38 23 43Z";
  const horns = [ant, flip(ant)].map((d) => line(d, K, 7.6) + line(d, "#FFE0A3", 3.6)).join(""), ears = [ear, flip(ear)].map((d) => P(d, "#C98A4B", S)).join("");
  const dark = "M47 40C54 44 53 58 33 73.500C28 70 24 66.500 21 63C38 62 48 54 47 40Z";
  add("deer", cut("pb-deer", base("#FFD6E2") + P(heart(33, 55, 47), "#FFB0C8")) + cut("pm-deer-3", P(heart(33, 55, 35), "#FFE9F0")) + cut("pm-deer-2", P(heart(33, 56, 25.5), "#FF86A8")) + cut("pm-deer-1", ears + horns + P(big, H) + P(dark, H2) + line(big, K, 2.4) + line("M19.500 54C19 50 21 47 24 46.500M27.500 46.500L28 46.600", W, 3)) + holoEdge,
    strokes(4.5, [15, 26, 37, 48].map((s) => `<path d="${heart(33, 50, s)}"/>`).join("")));
  const hs = heart(12, 12.6, 11);
  sticker("deer1", hs, H, P("M21 5C24 12 17 18 12 23L7 19C15 17 21 13 21 5Z", H2) + line("M4 9C4 7 5 5.500 7 5", W, 2.2));
  sticker("deer2", hs, "#FFB0C8", dots([[7, 8, 1.7], [16, 7.500, 1.9], [12, 13, 1.7], [18.500, 12.500, 1.4], [12, 18.500, 1.4], [6, 13.500, 1.4]], W));
  // the heart in two halves with a torn edge
  const zig = "L30 50L38 57L28 64L36 71", B = heart(33, 54, 27), [l, r] = [`M33 40${zig}L33 79.600C19.500 70 3.300 59.400 3.300 44.500C3.300 33 11.400 28.300 18 28.300C25.700 28.300 30.800 33.700 33 40Z`, `M33 40${zig}L33 79.600C46.500 70 62.700 59.400 62.700 44.500C62.700 33 54.600 28.300 48 28.300C40.300 28.300 35.200 33.700 33 40Z`];
  cut("ph-deer", rimmed(B, P(B, H) + P("M56 33C64 48 50 66 33 79.600L18 68C42 64 56 52 56 33Z", H2) + line(B, K, 3) + line("M11 47C10 40 13 36 19 35.500", W, 4.6)));
  cut("ph-deer-l", rimmed(l, P(l, H) + line(l, K, 3) + line("M11 47C10 40 13 36 19 35.500", W, 4.6))); cut("ph-deer-r", rimmed(r, P(r, H2) + line(r, K, 3))); }

/* ---------- croc: looking into the open mouth ---------- */
{ const G = "#3FA34D", G2 = "#2A7A3B", up = "M-14 30C-16 18 -6 13 7 14C7 -1 29 -1 30 12H36C37 -1 59 -1 59 14C72 13 82 18 80 30C80 37 72 41 64 39C54 43 44 37 33 40C22 37 12 43 2 39C-6 41 -14 37 -14 30Z", low = "M-10 70C-2 66 6 71 14 69C22 67 28 71 33 69C38 71 44 67 52 69C60 71 68 66 76 70C80 86 60 104 33 104C6 104 -14 86 -10 70Z";
  const tooth = (x, y, h, w = 5.6) => `M${f1(x - w)} ${y}H${f1(x + w)}L${x} ${f1(y + h)}Z`, T = [[2, 11], [14, 17], [26, 12], [40, 12], [52, 17], [64, 11]].map(([x, h]) => tooth(x, 37, h)).join(""), B = [[8, 13], [20, 15], [46, 15], [58, 13]].map(([x, h]) => tooth(x, 72, -h)).join(""), gold = "M28 73V61C28 57.500 31.500 57.500 33 59.500C34.500 57.500 38 57.500 38 61V73Z";
  const tops = P(T, W, S) + pic("croc", up, G, P("M-20 34C10 30 56 30 86 34V46H-20Z", G2) + dots([[4, 22, 2], [33, 17, 2], [62, 22, 2], [33, 22.500, 1.6]], "#7BD07F"), 2.4) + eye(18.5, 13, 8, 2.500, 2.500, .5) + eye(47.5, 13, 8, -2.500, 2.500, .5) + line("M28 27.500L26 30M38 27.500L40 30", K, 3.6);
  const lows = P(B, W, S) + P(gold, "#FFE27A", S) + circ(34, 64.5, 1.9, K) + pic("croc", low, G, P("M-14 78C10 84 56 84 80 78V110H-14Z", "#D9EE9A") + line("M12 90H54", "#A9CC62", 2.4), 2.4);
  add("croc", cut("pb-croc", base("#B5283C") + el(33, 50, 26, 14, "#6E1024") + el(33, 70, 19, 14, "#FF7FA0", S) + line("M33 60V68", "#E0456E", 2.4) + P("M0 0H66V32H0Z", G2, S)) + cut("pm-croc-2", lows) + cut("pm-croc-1", at(0, 3, 0, cut("pm-croc-0", tops))) + holoEdge,
    `<path d="M-4 -4H70V8L62 24L52 8L43 24L33 8L23 24L14 8L4 24L-4 8ZM-4 96H70V80L62 96L52 66L43 82L33 66L23 82L14 66L4 82L-4 68Z"/><path d="M-4 30L8 40L-4 50ZM70 30L58 40L70 50Z"/>`);
  cut("ph-croc-1", rimmed(up + T, ref("pm-croc-0"))); cut("ph-croc-2", rimmed(low + B + gold, ref("pm-croc-2")));
  const t = "M4 3C9 0 15 0 20 3C22 10 17 18 12 23.500C7 18 2 10 4 3Z";
  sticker("croc1", t, W, P("M20 3C22 10 17 18 12 23.500C14 16 16 9 15 1Z", "#D9D3E6") + line("M7 6.500V9", "#BFE3FF", 2));
  sticker("croc2", "M3 22V9C2 1 9 0 12 4C15 0 22 1 21 9V22C18 24 16 20 15 17H9C8 20 6 24 3 22Z", "#FFE27A", P("M18 2.500C22 4 21 9 21 9V22C18 24 16 20 15 17C18 13 19 8 18 2.500Z", "#F2B53A") + circ(9.5, 10, 2.6, K)); }

/* ---------- chameleon: skin and the big eye close up, the colours change ---------- */
{ const g = [[], [], []]; // three colours of round scales; the skin is drawn twice from them
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const x = i * 12.2 + (j % 2 ? 0 : 6.1) - 1, y = j * 10.4 + 5; if (Math.hypot(x - 33, y - 40) > 17 && y < 78) g[(i + j * 2 + (i * j) % 2) % 3].push([x, y, 5.7]); }
  const ids = g.map((l, i) => { cut("pm-chameleon-" + "abc"[i], dots(l)); return (c) => `<use href="#b-pm-chameleon-${"abc"[i]}" fill="${c}"/>`; }), jaw = "M-2 68C14 78 50 78 68 66V96H-2Z";
  const skin = ([a, b, c, ring, low, cone, chin, lip]) => base(K) + ids[0](a) + ids[1](b) + ids[2](c) + P(jaw, chin, s2(3)) + P("M10 71C24 76 42 76 56 71C54 78 46 80.500 33 80.500C20 80.500 12 78 10 71Z", lip) + circ(33, 40, 23.5, ring, s2(2.6)) + P("M50 24C62 40 54 62 33 63.500C24 63 17 59 13.500 53C34 60 52 48 50 24Z", low) + circ(33, 40, 23.5, "none", s2(2.6)) + circ(33, 40, 17.2, cone, s2(2.4)) + circ(33, 40, 13.6, ring, s2(2)) + line("M14.500 33C16.500 27 20.500 23 26 21", W, 2.8);
  cut("pm-chameleon-1", skin(["#FF4F93", "#FF8FC0", "#8B5BFF", "#FFD400", "#F2A900", "#FF4F93", "#FFB3CC", "#FF8FC0"]));
  add("chameleon", cut("pb-chameleon", skin(["#A6E22E", "#7CC41C", "#19C3B2", "#19C3B2", "#0E9C94", "#A6E22E", "#D8F58A", "#A6E22E"]) ) + cut("pm-chameleon-3", circ(33, 40, 10.500, W, S)) + cut("pm-chameleon-2", circ(33, 40, 6, K) + circ(35, 37.6, 2.1, W)) + holoEdge,
    ids[0]("currentColor").replace(' fill="currentColor"', "") + ids[2]("currentColor").replace(' fill="currentColor"', ""));
  // head and tongue
  const head = "M-16 98C-24 76 -14 52 12 42C12 58 20 66 32 72C42 77 44 88 36 94C24 101 0 102 -16 98Z";
  cut("ph-chameleon-1", rimmed(head, pic("chameleon", head, "#A6E22E", P("M12 42C12 58 20 66 32 72C24 76 10 66 6 50Z", "#19C3B2") + P("M-22 88C0 96 24 96 44 88V106H-22Z", "#6FBF1F"), 3)) + line("M38 88C28 92 18 92 10 89", K, 3) + circ(14, 74, 11, "#19C3B2", s2(3)) + eye(14, 74, 7.5, 2, -2, .55));
  cut("ph-chameleon-2", line("M0 14H80", K, 11) + line("M0 14H80", "#FF6FA5", 6) + line("M4 12H70", "#FFB3CC", 1.8) + P("M78 3C90 1 98 7 98 14C98 22 88 27 78 25C72 22 72 6 78 3Z", "#FF6FA5", s2(3)));
  const wings = "M11 11C2 10 -1 4 2 1C7 -1 12 4 12 10ZM13 11C22 10 25 4 22 1C17 -1 12 4 12 10Z", bod = "M12 7C17 7 19 11 19 15C19 20 16 23.500 12 23.500C8 23.500 5 20 5 15C5 11 7 7 12 7Z";
  sticker("chameleon1", wings + bod, "#BFEFFF", P(bod, "#4A3F5C") + P("M16 8C19 10 19 13 19 15C19 20 16 23.500 12 23.500C15 19 17 14 16 8Z", "#2B2433") + circ(8.500, 11, 3, "#FF3B30", s2(1.4)) + circ(15.500, 11, 3, "#FF3B30", s2(1.4)) + line("M9 18.500H15", "#8A7FA0", 1.8));
  const drop = "M12 .8C15 6 20 10 20 15.400C20 20 16.500 23.400 12 23.400C7.500 23.400 4 20 4 15.400C4 10 9 6 12 .8Z";
  [["#FF4F93", "#D92E73"], ["#A6E22E", "#6FBF1F"]].forEach(([c, d], i) => sticker(`chameleon${i + 2}`, drop, c, P("M15.500 6.500C18 9.500 20 12 20 15.400C20 20 16.500 23.400 12 23.400C10 23.400 8.500 22.800 7.500 22C15 21 18 15 15.500 6.500Z", d) + line("M8 15L10 11", W, 2))); }

/* ---------- alpaca: coffee beans rolling over a thick wool of froth ---------- */
{ const B = "#9A5B31", B2 = "#6B3F22", bd = "M0 -13C7 -13 10 -6 10 0C10 7 6 13 0 13C-7 13 -10 7 -10 0C-10 -6 -6 -13 0 -13Z";
  const seed = cut("pm-alpaca-0", P(bd, B) + P("M5 -11.500C9 -9 10 -4 10 0C10 7 6 13 0 13C-3 13 -5 12 -6.500 10.500C4 9 8 -1 5 -11.500Z", B2) + line("M2 -12C-5 -5 5 4 -2 12", K, 2.6) + line(bd, K, 2) + line("M-6.500 -3C-6 -6 -5 -8 -3.500 -9.500", "#E0A875", 2.2)), bean = (x, y, a, k) => at(x, y, a, seed, k);
  const wool = "M-6 72C-6 63 4 60 9 65C11 57 23 56 26 63C30 56 42 56 45 64C49 57 60 58 61 66C68 64 74 68 72 74V100H-6Z";
  add("alpaca", cut("pb-alpaca", base("#4FC3A1") + shade("#35A585") + bean(13, 15, -30, .84) + bean(53, 17, 40, .92) + bean(10, 48, 24, .7) + bean(58, 54, -18, .72)) + cut("pm-alpaca-1", bean(33, 41, 32, 1.42)) + cut("pm-alpaca-2", pic("alpaca", wool, "#FFF6E6", P("M-6 84C6 76 16 86 27 79S50 86 72 76V100H-6Z", "#F0D2A6") + line("M4 70C5 67 8 67 9 69M30 66C32 63 36 63 38 66M51 68C53 65 57 66 57 69", "#E3BC88", 2.2))) + holoEdge,
    [[54, 32, 40, 1], [11, 46, -25, 1], [45, 9, 70, .8], [16, 76, 30, 1], [55, 64, -35, .85], [37, 86, 80, .8]].map(([x, y, a, k]) => at(x, y, a, `<path d="M1 -12C7 -12 9 -6 9 0C9 6 6 12 -1 12C6 4 -4 -4 1 -12ZM-2 -12C-7 -11 -9 -6 -9 0C-9 6 -7 11 -4 12C2 4 -8 -4 -2 -12Z"/>`, k)).join(""));
  // the ring a wet cup leaves
  const ring = "M33 5C58 4 74 24 73 46C73 70 57 86 34 86C10 87 -7 70 -7 46C-7 23 10 6 33 5ZM35 12C52 12 66 27 66 47C66 65 51 77 33 76C13 76 3 62 3 45C3 25 17 12 35 12Z";
  cut("ph-alpaca", P(ring, B2, `fill-rule="evenodd" ${s2(3)}`) + line("M0 36C4 22 14 12 27 9M69 58C66 68 58 76 48 80", "#B9763F", 3) + [[78, 12, 6], [86, 25, 3.4], [-15, 76, 5], [-9, 88, 3.2], [60, 94, 4]].map(([x, y, q]) => circ(x, y, q, B2, s2(2.6))).join(""));
  sticker("alpaca1", move(bd, 12, 12, .92), B, P("M16.600 1.400C20.300 3.700 21.200 8.300 21.200 12C21.200 18.400 17.500 24 12 24C9.200 24 7.400 23 6 21.700C15.700 20.300 19.400 11 16.600 1.400Z", B2) + line("M13.800 1C7.400 7.400 16.600 15.700 10.200 23", K, 2.4) + line("M6 9C6.500 6.500 7.500 4.500 9 3.500", "#E0A875", 2));
  sticker("alpaca2", "M2 7H18V9C22 7 25 10 23 14C22 17 19 18 17 17.500C16 20 14 22 10 22C5 22 2 18 2 13Z", W, P("M13 7H18V13C18 18 15 22 10 22C8.500 22 7 21.600 6 21C11 19 13 14 13 7Z", "#D9D3E6") + P("M2 7H18V10.500H2Z", B2) + line("M2 7H18M18 11.500C20 10.500 21 12 20 13.500C19.500 14.500 18.500 14.800 17.800 14.500", K, 1.8)); }

emit("patterns-b");
