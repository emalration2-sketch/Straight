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

/* ---------- parrot: notes in the colours of a wing ---------- */
{ const R = "#FF3B30", R2 = "#C91F1F", Y = "#FFD400", Y2 = "#F2A900", B = "#2D7BFF", B2 = "#1557D6";
  const pair = "M13 18L49 9V41A10.500 8.500 0 1 1 40 32.800V23.500L22 28V50A10.500 8.500 0 1 1 13 41.800Z", one = "M37 50H45C46 57 58 58 57 72C53 66 49 65 45 65.500V75A10 8 0 1 1 37 67.300Z";
  const wave = (y) => `M-4 ${y}C12 ${y - 16} 24 ${y - 12} 34 ${y}S56 ${y + 12} 70 ${y - 8}`;
  add("parrot", cut("pb-parrot", base("#6A2BD9") + shade("#5420B5") + line([30, 41, 52, 63, 74].map(wave).join(""), "#9258FF", 2.6)) + cut("pm-parrot-1", at(5.5, 0, 0, pic("parrot", pair, R, P("M0 46L22 40L22 70H0Z", R2) + P("M10 23L52 12.500V17L10 27.500Z", Y) + P("M10 27.500L52 17V56H28V28L10 32Z", B) + P("M28 42L50 34V56H28Z", B2) + P("M24 50C27 42 34 38 40 40C34 40 29 44 28 50Z", B2), 2.4) + line("M7 50C7 47.500 9 46 11 45.500M34 41C34 38.500 36 37 38 36.500", W, 2.6))) + cut("pm-parrot-2", pic("parrot", one, Y, P("M24 78C36 76 44 74 47 66V90H24Z", Y2) + P("M45 57C52 60 58 62 58 74L50 66L45 65Z", R) + line("M46 61C50 62 53 64 55 67", K, 1.6), 2.4) + line("M31 75C31 73 32.500 71.500 34.500 71", W, 2.6)) + holoEdge,
    [[46, 6, 1], [4, 34, .9], [48, 60, 1], [6, 70, .8]].map(([x, y, k]) => at(x, y, 0, `<path d="M0 3L13 0V13A4 3.300 0 1 1 10 9.800V5.500L3 7.200V17A4 3.300 0 1 1 0 13.800Z"/>`, k)).join(""));
  const d1 = "M6.500 5L21.500 1.500V16.500A4.500 3.700 0 1 1 17.500 13V8.500L10.500 10.200V20A4.500 3.700 0 1 1 6.500 16.500Z", d2 = "M9 1H13C13.500 5 20 6 19.500 13C17.500 10 15.500 9.500 13 9.500V19A4.500 3.700 0 1 1 9 15.500Z";
  const cl = (id, d, inner) => `<clipPath id="b-${id}"><path d="${d}"/></clipPath><g clip-path="url(#b-${id})">${inner}</g>`;
  sticker("parrot1", d1, R, cl("parrot-s1", d1, P("M5 7.500L23 3.300V6L5 10.200Z", Y) + P("M12 9L23 6V22H12Z", B) + P("M0 20H12V26H0Z", R2)));
  sticker("parrot2", d2, Y, cl("parrot-s2", d2, P("M2 20H15V26H2Z", Y2) + P("M13 5L22 8V15L13 10Z", R)));
  sticker("parrot3", d2, "#4FD8FF", cl("parrot-s3", d2, P("M2 20H15V26H2Z", B) + P("M13 5L22 8V15L13 10Z", B))); }

/* ---------- rooster: a fried egg with the look of a hen on its yolk ---------- */
{ const w = "M31 17C40 12 49 17 50 26C52 32 58 36 56 45C55 51 50 53 51 60C52 70 45 77 36 75C31 74 28 78 21 75C13 72 15 64 12 58C9 52 7 48 10 41C12 36 11 32 13 26C16 18 24 21 31 17Z";
  const yolk = circ(33, 49, 13.500, "#FFC21A", s2(2.4)), face = P("M22 37C17 33 21 27 25 30C24 23 33 21 34 28C38 23 45 26 42 32C47 31 48 37 43.500 40C37 34.500 28 34 22 37Z", "#FF3B30", S);
  const white = cut("pm-rooster-1", pic("rooster", w, W, P("M54 20C46 30 58 40 46 48C44 60 48 68 34 68C26 69 22 74 12 68V84H62V20Z", "#DCEBF2"), 2.4) + line("M16 32C17 28 19 26 22 25.500", "#BFE3F0", 2.6)), top = cut("pm-rooster-2", face + yolk + P("M41 38.500C46.500 42 47.600 48 46.300 52C43 63 29 65.500 22.300 57C36 59 44 52 41 38.500Z", "#F2A900") + circ(33, 49, 13.500, "none", s2(2.4)) + circ(27, 46, 4.400, W, s2(1.8)) + circ(27.800, 46.600, 2.100, K) + line("M42 42.500L37 45.500L42 48", K, 2.2) + P("M30 51C31 49.500 35 49.500 36 51L33 56.500Z", "#FF7A1A", s2(1.8)) + circ(23, 52.500, 2, "#FF8FA0") + circ(41, 52.500, 2, "#FF8FA0"));
  const bars = [3, 17, 31, 45, 59], g = (c) => bars.map((x) => `<rect x="${x}" width="7" height="92" fill="${c}"/>`).join("") + [2, 16, 30, 44, 58, 72, 86].map((y) => `<rect y="${y}" width="66" height="7" fill="${c}"/>`).join("");
  add("rooster", cut("pb-rooster", base("#FF3B30") + g("#FF8078") + P(bars.map((x) => [2, 16, 30, 44, 58, 72, 86].map((y) => `M${x} ${y}h7v7h-7z`).join("")).join(""), W) + el(33, 47, 29, 38, "#7FE0C8", S) + el(33, 47, 24, 33, "#4FC9AE")) + white + top + holoEdge,
    [[53, 30, 1], [12, 52, 1], [44, 80, .9], [12, 14, .8]].map(([x, y, k]) => at(x, y, 0, `<path d="M-2 -13C4 -16 11 -12 11 -6C12 -2 15 1 12 6C10 10 11 14 5 14C0 13 -3 17 -8 13C-13 9 -10 6 -13 1C-14 -5 -9 -6 -9 -10C-7 -13 -5 -11 -2 -13ZM7 0A7 7 0 1 0 -7 0A7 7 0 1 0 7 0Z" fill-rule="evenodd"/><circle r="4.600"/>`, k)).join(""));
  // an egg in two halves, and what was in it
  const egg = "M33 4C47 4 57 28 57 46C57 62 47 70 33 70C19 70 9 62 9 46C9 28 19 4 33 4Z", crack = "L48 36L41 43L33 34L25 43L17 37";
  const u = `M57 44${crack}L9 44C10 26 20 4 33 4C46 4 56 26 57 44Z`, l = `M57 44${crack}L9 44C8 61 18 70 33 70C48 70 58 61 57 44Z`;
  cut("ph-rooster-1", rimmed(u, pic("rooster", u, "#FFF3E0", P("M42 0C52 16 52 32 46 44H62V0Z", "#EBCBA4") + circ(27, 25, 2.2, "#4FC9AE") + circ(38, 15, 1.8, "#4FC9AE"), 3) + line("M18 30C19 24 21 19 24 16", W, 4)));
  cut("ph-rooster-2", rimmed(l, pic("rooster", l, "#FFF3E0", P("M46 36C46 56 34 64 14 60V76H62V36Z", "#EBCBA4") + circ(22, 54, 2.2, "#4FC9AE") + circ(36, 52, 2, "#4FC9AE"), 3)));
  cut("ph-rooster-3", rimmed(w, ref("pm-rooster-1") + ref("pm-rooster-2")));
  sticker("rooster1", "M12 0C18 0 22 9 22 15C22 21 18 24.500 12 24.500C6 24.500 2 21 2 15C2 9 6 0 12 0Z", "#FFF3E0", P("M15.500 1C19.500 4 22 10.500 22 15C22 21 18 24.500 12 24.500C9 24.500 7 23.600 5.500 22.400C16 21 19 12 15.500 1Z", "#EBCBA4") + dots([[9, 9, 1.3], [13, 14, 1.5], [7, 15.500, 1.1]], "#4FC9AE") + line("M6 9C6.500 7 7.500 5 9 3.500", W, 1.8));
  sticker("rooster2", "M11 1C16 -1 19 2 20 6C21 9 25 11 24 15C23 19 20 18 19 21C18 25 13 24 11 23C8 22 5 25 3 21C1 18 3 17 1 14C-1 10 2 9 3 6C4 2 8 3 11 1Z", W, P("M20 6C21 9 25 11 24 15C23 19 20 18 19 21C18 25 13 24 11 23C8 22 5 25 3 21C12 22 20 16 20 6Z", "#DCEBF2") + circ(12, 12.500, 5.600, "#FFC21A", s2(1.8)) + line("M9 12C9 10.500 10 9.500 11 9.300", W, 1.8)); }

/* ---------- bee: a striped pot that runs over ---------- */
{ const H = "#FFB000", H2 = "#E58A00", pot = "M15 36C6 45 4 56 6 68C8 84 18 94 33 94C48 94 58 84 60 68C62 56 60 45 51 36Z", over = "M11 31C11 23 55 23 55 31C57 37 55 43 51 43C47 43 48 38 45 38C42 38 43 48 37.500 48C32 48 33 39 30 39C27 39 28 44 23.500 44C19 44 20 38 17.500 38C13 40 10 36 11 31Z";
  const hx = (x, y, r) => poly([0, 1, 2, 3, 4, 5].map((i) => pt(x, y, r, 30 + 60 * i))), run = (x, y, w) => `M${x - w} 28V${y - 6}C${x - w - 2.500} ${y + 1} ${x - w} ${y + 6} ${x} ${y + 6}C${x + w} ${y + 6} ${x + w + 2.500} ${y + 1} ${x + w} ${y - 6}V28Z`;
  const dip = at(43, 17, 24, `<rect x="-2.200" y="-34" width="4.400" height="34" fill="#C77A30" ${S}/><rect x="-7" y="-7" width="14" height="22" rx="6" fill="#C77A30" ${S}/>` + line("M-7 -1H7M-7 5H7", K, 2));
  const drip = (x, y, w, i) => cut("pm-bee-" + i, P(run(x, y, w), H, S) + line(`M${x - w + 2.4} ${y - 9}V${y}`, "#FFE27A", 2.2));
  add("bee", cut("pb-bee", base("#8A4B00") + P([[8, 14], [24, 5], [8, 34], [58, 34], [24, 24]].map(([x, y]) => hx(x, y, 9.500)).join(""), "#A8620F") + dip + pic("bee", pot, "#FFD400", P("M4 50C20 57 46 57 62 50V60C46 67 20 67 4 60ZM4 71C20 78 46 78 62 71V81C46 88 20 88 4 81Z", "#2B2433") + P("M60 34C56 60 52 80 34 96H66V34Z", K, 'opacity=".16"'), 2.4) + line("M11 47C9.500 52 9 58 9.500 63", W, 2.6)) + drip(37.500, 63, 4.6, 1) + drip(23, 52, 4, 2) + cut("pm-bee-3", P(over, H, S) + P("M55 31C57 37 55 43 51 43C47 43 48 38 45 38C42 38 43 48 37.500 48C35.500 48 34.400 46.500 33.800 44.600C39 44 38 34 44 34C49 34 53 34 55 31Z", H2) + line(over, K, 2.4) + line("M16 30.500C19 28.500 23 28 27 27.700", "#FFE27A", 2.8)) + holoEdge,
    `<path d="M-2 -2H68V22C64 22 65 16 60 16C54 16 57 46 51 46C45 46 48 14 41 14C35 14 38 26 32 26C26 26 29 12 23 12C17 12 20 36 14 36C8 36 11 18 5 18C1 18 2 22 -2 22Z"/><path d="${[[14, 62], [52, 74], [30, 84]].map(([x, y]) => hx(x, y, 9)).join("")}"/>`);
  // honey between two puddles
  const blob = "M-15 10C-19 2 -8 -5 4 -3C12 -9 26 -8 32 -4C44 -9 62 -8 68 -2C80 -4 88 4 80 11C74 17 66 14 60 18C52 23 46 14 38 17C32 20 28 24 20 19C12 14 4 20 -4 17C-10 17 -13 14 -15 10Z";
  cut("ph-bee-1", P(blob, H, s2(3)) + P("M83 5C84 8 82 10 80 11C74 17 66 14 60 18C52 23 46 14 38 17C32 20 28 24 20 19C12 14 4 20 -4 17C20 15 60 12 83 5Z", H2) + line(blob, K, 3) + line("M-7 4C-4 1 0 1 4 1.500M12 0H13", "#FFE27A", 3.6));
  cut("ph-bee-2", ((l, r) => P(l + "L36 104C25 86 21 70 21 50C21 30 25 14 36 -4Z", H) + P("M22 -4H36C25 14 21 30 21 50C21 70 25 86 36 104H22C18 74 18 26 22 -4Z", H2) + line(l + r, K, 3))("M0 -4C11 14 15 30 15 50C15 70 11 86 0 104", "M36 -4C25 14 21 30 21 50C21 70 25 86 36 104"));
  sticker("bee1", "M12 0C15.500 5.500 20.500 9.500 20.500 15.500C20.500 20.500 17 24 12 24C7 24 3.500 20.500 3.500 15.500C3.500 9.500 8.500 5.500 12 0Z", H, P("M16 6C18.500 9 20.500 12 20.500 15.500C20.500 20.500 17 24 12 24C10 24 8.200 23.400 6.800 22.400C15 21 18 14 16 6Z", H2) + line("M7.500 15C8 12.500 9 11 10.500 9.500", "#FFF3B8", 2.2));
  sticker("bee2", "M4 4H20V8C23 11 23.500 15 22 19C21 23 17 24 12 24C7 24 3 23 2 19C.500 15 1 11 4 8Z", "#FFD400", P("M1.500 12.500C8 15 16 15 22.500 12.500L22.300 17.500C16 20 8 20 1.700 17.500Z", "#2B2433") + P("M3 3C8 1 16 1 21 3C22 7 20 10 18 9C16 8 16 14 13 14C10 14 11 8 8 9C5 10 2 8 3 3Z", H, s2(1.8))); }

/* ---------- spider: a present on the thread ---------- */
{ const web = (hx, hy, A, r0, step, n, q, sag = .84, open) => { const R = A.map((a) => pt(hx, hy, r0 + step * (n + q), a)), spoke = R.map((p) => `M${hx} ${hy}L${p.join(" ")}`).join(""); let ring = ""; for (let j = 0; j < n; j++) { const r = r0 + step * j; ring += A.slice(0, open ? -1 : 99).map((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + 360, m = (a + b) / 2, half = (b - a) / 2 * Math.PI / 180; return (i ? "" : "M" + pt(hx, hy, r, a).join(" ")) + `Q${pt(hx, hy, r * Math.cos(half) * sag, m).join(" ")} ${pt(hx, hy, r, b).join(" ")}`; }).join(""); } return spoke + ring; };
  const box = (c, c2, l) => P("M-12 -3H12V17H-12Z", c, S) + P("M4 -2H11V16H4Z", c2) + P("M-3.500 -3H3.500V17H-3.500Z", "#FFD400", s2(1.6)) + P("M-14 -10H14V-2H-14Z", l, S) + P("M-3.500 -10H3.500V-2H-3.500Z", "#FFD400", s2(1.6)) + P("M0 -10C-4 -20 -13 -19 -11.500 -13.500C-11 -10.500 -5 -9.500 0 -10C5 -9.500 11 -10.500 11.500 -13.500C13 -19 4 -20 0 -10Z", "#FFD400", s2(2)) + circ(0, -10.500, 2.300, "#F2A900", s2(1.6));
  const A = [-160, -115, -65, -15, 28, 64, 98, 134, 168], w = web(43, 27, A, 13, 11.500, 6, 1, .9);
  const legs = "M36 24C30 20 27 22 24 27M36 28C31 27 29 30 27 35M38 31C34 33 33 36 33 41M50 24C55 19 58 21 61 25M50 28C55 27 57 30 59 34M48 31C52 33 53 36 53 40";
  add("spider", cut("pb-spider", base("#2A2150") + P("M66 0V92H30C44 70 30 50 66 0Z", "#3A2C78") + line(w, W, 1.8) + dots([[24, 13, 2.200], [56, 50, 2.200], [45, 74, 2.200]], "#8CF0FF") + line(legs, K, 5) + line(legs, "#9B6BF0", 2.4) + circ(43, 26, 9, "#7B4BD6", S) + P("M50 20C53 28 46 35 37 33C45 32 50 27 50 20Z", "#5A2FB0") + eye(39.500, 25.500, 3.900, .3, .6) + eye(47, 25.500, 3.900, -.3, .6)) + cut("pm-spider-1", line("M25 30L25 52", K, 4.400) + line("M25 30L25 52", W, 1.800) + at(25, 64, 0, cut("pm-spider-0", box("#FF3B6B", "#C91E4C", "#FF6A8F")))) + holoEdge,
    strokes(3, `<path d="${web(56, 8, [40, 72, 100, 128, 160, 190], 16, 16, 6, 0, .88, 1)}"/>`));
  const big = web(33, 46, [-96, -48, -8, 36, 82, 130, 172, 220], 20, 17, 3, .5);
  cut("ph-spider", line(big, K, 6.4) + line(big, W, 3));
  cut("ph-spider-2", rimmed("M-12 -3V17H12V-3H14V-10H8C14 -14 12 -19 7 -18C4 -17 1 -14 0 -10C-1 -14 -4 -17 -7 -18C-12 -19 -14 -14 -8 -10H-14V-3Z", ref("pm-spider-0"), .8));
  const g = "M2 9H1V3H7C4 -2 10 -3 12 2C14 -3 20 -2 17 3H23V9H22V23H2Z";
  [["#FF3B6B", "#C91E4C"], ["#7B4BD6", "#5A2FB0"]].forEach(([c, d], i) => sticker(`spider${i + 1}`, g, c, P("M17 9H22V23H17Z", d) + P("M9.500 3H14.500V23H9.500Z", "#FFD400") + P("M7 3C4 -2 10 -3 12 2C14 -3 20 -2 17 3Z", "#FFD400") + line("M1 9H23M9.500 3V23M14.500 3V23M7 3H17", K, 1.6))); }

/* ---------- toast: a slice with cat ears, a sleepy face burnt in, butter on top ---------- */
{ const C = "#C77A30", B = "#FFCF85", out = "M12 38C3 32 4 21 11 17L13 7L25 13C30 12 36 12 41 13L53 7L55 17C62 21 63 32 54 38V76C54 81 52 83 47 83H19C14 83 12 81 12 76Z", inn = "M17 36C9 32 10 24 16 20.500L17 14.500L25.500 18C30 17 36 17 40.500 18L49 14.500L50 20.500C56 24 57 32 49 36V74C49 77 48 78 45.500 78H20.500C18 78 17 77 17 74Z";
  const slice = cut("pm-toast-1", P(out, C, s2(2.4)) + P("M53 7L55 17C62 21 63 32 54 38V76C54 81 52 83 47 83H30C44 80 50 70 50 38C56 30 56 24 50 16Z", "#9C5A1E") + line(out, K, 2.4) + P(inn, B) + P("M49 14.500L50 20.500C56 24 57 32 49 36V74C49 77 48 78 45.500 78H34C43 72 45 60 45 36C51 30 50 22 45.500 17Z", "#F4B45C") + line("M20 34C22 37.500 27 37.500 29 34M37 34C39 37.500 44 37.500 46 34M33 43C32 46.500 28 46.500 27 44M33 43C34 46.500 38 46.500 39 44", "#8A4B16", 2.8) + P("M30.500 40.500H35.500L33 43.600Z", "#8A4B16") + line("M14 41L20 42M52 41L46 42M27 21V25.500M33 20V25.500M39 21V25.500", C, 2.6) + P("M20 63C18 58 24 55 30 56C36 53 46 54 47 60C49 66 44 70 38 69C37 73 32 73 31 69C25 70 20 68 20 63Z", "#FFD938"));
  const pat = cut("pm-toast-2", P("M23 58L38 54L44 62V68L29 72L23 64Z", "#FFC21A", S) + P("M23 58L38 54L44 62L29 66Z", "#FFF3B0", S) + line("M29 66V72", K, 2) + line("M28 59.500L34 58", W, 2.4));
  add("toast", cut("pb-toast", base("#7FE0C8") + shade("#4FC9AE") + dots([[10, 46, 1.8], [57, 48, 1.8], [58, 82, 1.6], [9, 60, 1.4]], C)) + slice + pat + holoEdge,
    [[54, 30, 14, .3], [10, 52, -14, .3], [46, 78, -10, .3], [12, 12, 10, .24]].map(([x, y, a, k]) => at(x, y, a, `<path d="${move(out, -33, -45)}M-17 -25L-16 -9C-8 -6 8 -6 16 -9M-13 20H13" fill="none" stroke="currentColor" stroke-width="9"/>`, k)).join(""));
  // the toaster of the avatar
  const box = "M-6 64C-6 56 -2 52 6 52H60C68 52 72 56 72 64V88C72 95 69 98 62 98H4C-3 98 -6 95 -6 88Z", slot = "M4 52C4 46 62 46 62 52Z";
  cut("ph-toast", rimmed(box + "M2 98H14V103H2ZM52 98H64V103H52Z", P("M2 96H14V103H2ZM52 96H64V103H52Z", "#4A3D5C", S) + P(slot, "#2A2150", S) + pic("toast", box, "#7FE0C8", P("M76 56V104H30C52 98 58 84 58 50Z", "#4FBFA6"), 3) + line("M57 62V84", K, 4) + P("M50 64H64V72H50Z", "#FF4F93", S) + circ(8, 80, 6, "#FFD400", S) + line("M8 80L10.500 76", K, 2.2) + line("M23 88H42", W, 3) + line("M1 62C2 59.500 4 58.500 7 58.500", W, 3.4)));
  const t = "M4 11C0 9 0 4 3 2.500L4 -1L8 1.500C10 1 14 1 16 1.500L20 -1L21 2.500C24 4 24 9 20 11V21C20 23 19 24 17 24H7C5 24 4 23 4 21Z";
  sticker("toast1", t, C, P("M6.500 10C3 8.500 3 5.500 5.500 4.500L6 3L8.500 4.300C10 3.800 14 3.800 15.500 4.300L18 3L18.500 4.500C21 5.500 21 8.500 17.500 10V20.500H6.500Z", B) + line("M7.500 9.500C8.200 11 10 11 10.700 9.500M13.300 9.500C14 11 15.800 11 16.500 9.500", "#8A4B16", 1.7) + P("M10.800 12.600H13.200L12 14.200Z", "#8A4B16"), 2);
  sticker("toast2", "M1 9L14 4L23 11V17L10 22L1 15Z", "#FFC21A", P("M1 9L14 4L23 11L10 16Z", "#FFF3B0") + line("M1 9L10 16L23 11M10 16V22", K, 1.8) + line("M7 9.500L12.500 7.500", W, 2)); }

/* ---------- peacock: a fan of foil feathers ---------- */
{ const f = "M0 2C-9 -20 -20 -36 -18.500 -56C-16 -75 16 -75 18.500 -56C20 -36 9 -20 0 2Z", FOIL = "url(#b-holo)";
  const eyeOf = (c) => el(0, -53, 13, 14.500, c, s2(2)) + el(0, -52, 9, 10, "#FFC21A", s2(1.8)) + P("M0 -43.500C-8 -48 -7.500 -57 -3.500 -57C-1.500 -57 0 -55.500 0 -54C0 -55.500 1.500 -57 3.500 -57C7.500 -57 8 -48 0 -43.500Z", "#5B2BD9", s2(1.4)) + line("M-9 -58C-8 -61.500 -6 -63.500 -3 -64.500", W, 2.4);
  const holo = cut("pm-peacock-a", P(f, FOIL, s2(2.4)) + line("M0 0V-36M-5.500 -14L0 -8L5.500 -14M-9 -23L0 -14L9 -23M-12 -32L0 -21L12 -32", K, 1.8) + eyeOf("#00A6A6")), teal = cut("pm-peacock-b", P(f, "#00B5AE", s2(2.4)) + P("M8 -68C22 -62 20 -34 0 2C8 -24 14 -46 8 -68Z", "#00837F") + line(f, K, 2.4) + eyeOf("#FF4F93"));
  add("peacock", cut("pb-peacock", base("#5B2BD9") + shade("#4419B5") + dots([[12, 12, 1.800], [54, 12, 1.800], [33, 9.500, 1.6]], "#FFD86B") + at(33, 94, 0, teal, 1.12)) + cut("pm-peacock-1", at(33, 94, -23, teal, 1.02) + at(33, 95, -47, holo, .86)) + cut("pm-peacock-2", at(33, 94, 23, teal, 1.02) + at(33, 95, 47, holo, .86)) + cut("pm-peacock-3", at(33, 96, 0, holo, .84)) + goldEdge,
    [[56, 58, 30, .7], [10, 70, -30, .7], [33, 104, 0, .75], [54, 32, 10, .45], [10, 34, -10, .45]].map(([x, y, a, k]) => at(x, y, a, `<path d="${f}M9.500 -53A9.500 11 0 1 0 -9.500 -53A9.500 11 0 1 0 9.500 -53Z" fill-rule="evenodd"/><ellipse cy="-52" rx="5" ry="6"/>`, k)).join(""));
  cut("ph-peacock", rimmed(f, ref("pm-peacock-a")));
  sticker("peacock1", "M2 3L21 1L23 20L4 23Z", "#FF4F93", P("M21 1L23 20L4 23L12 12Z", "#D92E73") + P("M2 3L12 12L21 1Z", "#FF9CC4") + line("M2 3L12 12L21 1M12 12L4 23M12 12L23 20", K, 1.5));
  sticker("peacock2", "M12 1L23 21L1 22Z", "#FFD400", P("M12 1L23 21L12 15Z", "#F2A900") + line("M12 1V15L1 22M12 15L23 21", K, 1.5));
  sticker("peacock3", "M12 25C8 18 1.500 13 2.500 7C4 -1 20 -1 21.500 7C22.500 13 16 18 12 25Z", "#00B5AE", P("M18 2C22 5 22 11 18.500 15.500C16 19 14 21.500 12 25C15 16 19 9 18 2Z", "#00837F") + el(12, 8, 6, 6.400, "#FFC21A", s2(1.6)) + circ(12, 8.600, 2.900, "#5B2BD9") + line("M12 24V18", K, 1.6)); }

/* ---------- camel: across the dunes in front of a gold sun ---------- */
{ const body = "M15 39C14 33 19 29.500 24 31C28 32 28.500 35 28 39C28 44.500 30 48 33.500 47C35 39 38.500 32.500 43.500 32.500C49 32.500 51.500 40 54 45C57 49 57 54 56.500 60V76H51V60C47 62 41 62 38 60V76H32.500V58C26 56 23 50 22.500 43L18.500 43.500C16 43.500 15 42 15 39Z", CB = "#D9954A";
  const dune = (y, h, x0) => `M${x0 - 6} ${y}` + [0, 64, 128].map((x) => `C${x + x0 + 8} ${y - h} ${x + x0 + 22} ${y - h} ${x + x0 + 32} ${y - h * .3}S${x + x0 + 50} ${y + h * .4} ${x + x0 + 58} ${y}`).join("") + "V100H-10Z";
  const rip = (y, c) => line([0, 64].map((x) => `M${x + 4} ${y + 1}C${x + 12} ${y - 5} ${x + 20} ${y - 4} ${x + 28} ${y}M${x + 38} ${y + 6}C${x + 46} ${y + 9} ${x + 52} ${y + 7} ${x + 60} ${y + 3}`).join(""), c, 2.4);
  const beast = cut("pm-camel-1", line("M43 33C42.500 29 43.500 26 42.500 23", K, 5) + line("M43 33C42.500 29 43.500 26 42.500 23", "#1FA86B", 1.8) + P("M42.500 24C36 24 32 20 32.500 15.500C38 15 42.500 18 42.500 24Z", "#17B26A", S) + P("M42.500 24C42 17.500 46 13.500 51.500 14C52 19.500 48.500 23.500 42.500 24Z", "#5FD98F", S) + pic("camel", body, CB, P("M47 32C54 40 58 50 57 78H50V58C44 62 38 60 34 57C44 56 50 46 47 32Z", "#B36F2B") + P("M36.500 46L50 45L52 55C47 58 40 58 35 55.500Z", "#FF3B30") + line("M35 52.500C40 55.500 47 55.500 52 52", "#FFD400", 2.4), 2.4) + P("M24.500 32.500C27 28.500 31 28 32.500 30.500C31.500 34 28.500 35.500 26 34.500Z", CB, s2(2)) + circ(20.500, 35.500, 1.700, K) + line("M15.500 40H19", K, 1.8));
  add("camel", cut("pb-camel", base("#FF7A3D") + P("M0 40C14 36 30 44 44 40S60 36 66 38V70H0Z", "#FFA24A") + circ(35, 34, 22, "url(#b-gold)", S) + P("M-2 64C12 54 24 56 34 62S58 66 68 58V94H-2Z", "#C9702E", S)) + beast + cut("pm-camel-2", P(dune(68, 11, -14), "#E8AE5C", S) + rip(76, "#C9852F")) + cut("pm-camel-3", P(dune(80, 9, 12), "#FFD894", S) + rip(86, "#E3AC57")) + goldEdge,
    `<path d="M-4 66C10 54 24 58 34 66S58 74 70 62V72C58 84 46 80 34 76S10 66 -4 76ZM-4 84C10 74 24 78 34 84S58 92 70 80V96H-4Z"/><path d="M66 6A17 17 0 1 0 66 40A17 17 0 0 0 66 6ZM-2 18C8 12 16 16 24 20V24C16 22 8 20 -2 26ZM-2 38C6 33 12 36 18 39V43C12 42 6 41 -2 45Z"/>`);
  // a whirl of sand
  const band = (y, w, x, c) => `<rect x="${x - w}" y="${y}" width="${2 * w}" height="15" rx="7.500" fill="${c}" ${s2(3)}/>` + line(`M${x - w + 9} ${y + 5}H${x + w * .1}`, "#FFF3D0", 2.8), B = [[-24, 48, 34], [-11, 38, 30], [2, 30, 36], [15, 23, 31], [28, 17, 35], [41, 12, 31], [54, 8, 33]];
  cut("ph-camel", B.map(([y, w, x], i) => band(y, w, x, i % 2 ? "#E3B36B" : "#FFD894")).reverse().join(""));
  cut("ph-camel-2", P("M-16 9C-24 8 -23 -3 -14 -3C-13 -12 0 -13 3 -6C9 -11 19 -7 17 1C24 3 22 10 15 9Z", "#FFD894", s2(3)) + line("M-13 2C-11 -1 -8 -1 -6 1M4 2C7 -1 11 0 12 3", "#D9A050", 2.4));
  const fr = "M1 23C1 17 2 13 4 10L8 12L7 6C9 4 11 3 13 2.500L15 7L18 1.200C20 .700 22 .700 23.300 .700C23.300 2 23.300 4 22.800 6L17 9L21.500 11C21 13 20 15 18 17L12 16L14 20C11 22 7 23 1 23Z";
  sticker("camel1", fr, "#1FA86B", P("M23.300 .700C23.300 2 23.300 4 22.800 6L17 9L21.500 11C21 13 20 15 18 17L12 16L14 20C11 22 7 23 1 23Z", "#0F7A4A") + line("M1.500 22.500L17 7.500", K, 1.7));
  sticker("camel2", fr, GOLD, line("M1.500 22.500L17 7.500", K, 1.7)); }

emit("patterns-b");
