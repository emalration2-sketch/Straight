// Draws the 25 card patterns: node tools/art/patterns.mjs -> art/patterns.js
// b-pt-<id> is the card back (66 x 92, the kit cuts the corners and inks the edge),
// b-pf-<id> is the single-colour overlay for the face (the caller sets fill and color).
// A pattern that moves is cut up: b-pb-<id> is its ground and b-pm-<id>-<n> the things that move,
// drawn where they stand on the card. b-pt puts them back together; art/pattern-fx.js moves them.
// b-ph-<id> is the mark a capture leaves, b-s-<name> a sticker that falls on the winning screen.

import { K, W, f1, S, s2, HOLO, GOLD, pt, poly, P, line, base, shade, at, dots, edge, holoEdge, goldEdge, whiteEdge, star, spark, crescent, cherry, petal, bone, pawPads, paw, flake, crown, cloud, out, bits, cut, light, add, strokes, sticker, move, emit } from "./pt-lib.mjs";

/* ---------- basic: two or three flat colours, no ink inside ---------- */
{ const bars = [6, 21.5, 37, 52.5].map((x) => `<rect x="${x}" width="8" height="92"/>`).join("");
  add("stripe", base("#FF3B30") + `<g fill="#D9221B">${bars}</g><rect x="5.500" y="5.500" width="55" height="81" rx="3.500" fill="none" stroke="#fff" stroke-width="2.400"/>`, bars); }

{ const hw = 11, hh = 92 / 6, cells = [], alt = [], dash = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) cells.push(poly([[11 + 22 * i, 2 * hh * j], [22 + 22 * i, hh + 2 * hh * j], [11 + 22 * i, 2 * hh * (j + 1)], [22 * i, hh + 2 * hh * j]]));
  for (let j = 0; j < 3; j++) for (const i of [0, 1, 2, 3]) if ((i + j) % 2) alt.push(poly([[22 * i, 2 * hh * j - hh], [22 * i + hw, 2 * hh * j], [22 * i, 2 * hh * j + hh], [22 * i - hw, 2 * hh * j]]));
  for (let i = -3; i < 4; i++) dash.push(`M${22 * i} 0L${22 * i + 66} 92M${22 * i + 66} 0L${22 * i} 92`);
  const d = cells.join(""), lines = `<path d="${dash.join("")}" stroke-dasharray="3.5 2.79" stroke-dashoffset="4.9" stroke-linecap="butt"`;
  add("argyle", base("#2D7BFF") + P(d, W) + P(alt.join(""), "#1557D6") + `${lines} fill="none" stroke="#FFC21A" stroke-width="2"/>`, P(d, "").replace(' fill=""', "") + `${lines} fill="none" stroke="currentColor" stroke-width="1.8"/>`); }

/* ---------- achievements: matt colour, one drawn thing each, richer step by step ---------- */
{ const band = (o, w) => `M${o} -2H${o + w}L${o + w - 96} 94H${o - 96}Z`, all = [-2, 22, 44, 66, 88, 110, 132, 154].map((o) => band(o, 11));
  const plane = `${P("M54 22L10 42L27 50Z", W, S)}${P("M54 22L27 50L29 66L36 55Z", "#8FD8F5", S)}${P("M54 22L36 55L48 62Z", W, S)}${line("M33 34L22 40", "#BFEFFF", 3)}`;
  add("diagonal", cut("pb-diagonal", base("#17B26A") + P(all.join(""), "#0B8A4E")) + cut("pm-diagonal-2", line("M8 82C17 86 25 83 27 76C28 71 30 68 33 65", W, 3, 'stroke-dasharray="4.500 5.500"')) + cut("pm-diagonal-1", at(1, -5, 0, plane)), `<path d="${all.join("")}"/>`); }

{ const ring = (r) => [r, f1(r * .8)], el = (r, a) => `<ellipse cx="33" cy="58" rx="${r}" ry="${f1(r * .8)}" ${a}/>`;
  const back = [84, 72, 60, 48, 36, 25].map((r, i) => el(r, `fill="${i % 2 ? "#BFEFFF" : "#5CC4FF"}" stroke="${K}" stroke-width="2.5"`)).join("");
  const duck = `<g ${S}>${P("M15 53C14 66 23 72 34 72C47 72 55 63 54 47C50 52 44 53 38 50Z", "#FFD400")}</g>${P("M54 47C55 63 47 72 34 72C29 72 24 70.500 20.500 68C36 69 48 62 51 50Z", "#F2A900")}<g ${S}><path d="M15 53C14 66 23 72 34 72C47 72 55 63 54 47C50 52 44 53 38 50" fill="none"/><circle cx="27" cy="39" r="12" fill="#FFD400"/>${P("M17 38C11 37 7 40 7 44C11 47 17 47 20 44Z", "#FF7A1A")}</g>${line("M33 58C37 64 45 62 46 56", K, 3)}<circle cx="24.500" cy="36" r="2.600" fill="${K}"/><circle cx="25.400" cy="35.200" r=".9" fill="${W}"/>${line("M29 30.500L32 33", W, 2.600)}<circle cx="31" cy="43" r="2.600" fill="#FF9DB4"/>`;
  cut("pm-ripple-2", `<ellipse cx="33" cy="58" rx="30" ry="24" fill="none" stroke="${K}" stroke-width="5.500"/><ellipse cx="33" cy="58" rx="30" ry="24" fill="none" stroke="${W}" stroke-width="2.400"/>`);
  add("ripple", cut("pb-ripple", base("#5CC4FF") + back) + cut("pm-ripple-1", duck), strokes(4, [18, 31, 44, 57, 70].map((r) => el(r, "")).join("").replace(/cy="58"/g, 'cy="50"'))); }

{ const r = 9.5, rows = [], face = [], col = ["#1FC7B6", "#7FE9DC", "#1FC7B6", "#0FA396"], gl = [];
  for (let j = 9; j >= 0; j--) for (let i = -1; i < 5; i++) { const x = f1(i * 2 * r + (j % 2 ? r : 0) - 5), y = f1(30 + j * 7.5 - 4), c = col[(i * 3 + j * 2 + 9) % 4]; rows.push(P(`M${f1(x - r)} ${y}V${f1(y + 1)}A${r} ${r} 0 0 0 ${f1(x + r)} ${f1(y + 1)}V${y}Z`, c, s2(2.5))); if ((i * 2 + j * 3 + 20) % 7 === 0) gl.push(line(`M${f1(x - 4)} ${f1(y + 4.5)}L${f1(x - 1.5)} ${f1(y + 7)}`, W, 2.2)); }
  for (let j = 0; j < 9; j++) for (let i = -1; i < 5; i++) { const x = f1(i * 2 * r + (j % 2 ? r : 0) - 5), y = f1(j * 11 - 2); face.push(`M${f1(x - r)} ${y}A${r} ${r} 0 0 0 ${f1(x + r)} ${y}`); }
  const eye = (x, px) => `<circle cx="${x}" cy="19" r="10" fill="${W}" ${S}/><circle cx="${px}" cy="20" r="4.200" fill="${K}"/><circle cx="${px + 1.4}" cy="18.400" r="1.400" fill="${W}"/>`;
  const fin = (d, c) => P(d, c, S);
  add("scale", cut("pb-scale", rows.join("") + gl.join("") + P("M-3 -3H69V25C56 41 10 41 -3 25Z", "#FFE27A", S) + P("M69 14V25C62 33.500 47 38 33 38C45 34 62 28 69 14Z", "#FFC21A") + line("M-3 25C10 41 56 41 69 25", K, 3) + eye(17, 20) + eye(49, 46)) +
    cut("pm-scale-2", fin("M-3 50C8 48 17 55 16 66C10 63 6 66 -3 66Z", "#FFC21A") + line("M2 57L5.500 58L9 59", K, 2.2)) + cut("pm-scale-3", fin("M69 50C58 48 49 55 50 66C56 63 60 66 69 66Z", "#FFC21A") + line("M64 57L60.500 58L57 59", K, 2.2)) + cut("pm-scale-1", P("M24 31C24 26 30 25 33 28C36 25 42 26 42 31C42 36 36 37.500 33 35.500C30 37.500 24 36 24 31Z", "#FF6F91", S) + line("M26 31C30 32.500 36 32.500 40 31", K, 2.4)), strokes(3, `<path d="${face.join("")}"/>`)); }

{ const hex = (cx, cy, r) => poly([0, 1, 2, 3, 4, 5].map((i) => pt(cx, cy, r, 30 + 60 * i))); let g = "", mini = ""; const r = 10, w = r * Math.sqrt(3), hot = { "1,1": 1, "2,3": 1, "1,4": 1 };
  for (let y = -1; y < 8; y++) for (let x = -1; x < 6; x++) { const cx = f1(x * w + (y % 2 ? w / 2 : 0) - 2), cy = f1(y * 15 + 1), h = hot[`${x},${y}`]; g += `<path d="${hex(cx, cy, r)}" fill="${h ? "#FF9A2E" : (x + y * 2) % 3 === 0 ? "#FFD400" : "#FFC21A"}"/>` + (h ? `<path d="M${cx - 3.5} ${cy + 1.5}L${cx} ${cy - 4}" stroke="#fff"/>` : ""); mini += hex(cx, cy, r - 2.2); }
  // cells that light up on their way down the comb
  [[[1, 1], [2, 0], [2, 2], [0, 2]], [[2, 3], [3, 4], [1, 2], [3, 2]], [[1, 4], [0, 5], [2, 5], [1, 5]]].forEach((set, i) => cut("pm-honeycomb-" + (i + 2), `<g ${S}>${set.map(([x, y]) => `<path d="${hex(f1(x * w + (y % 2 ? w / 2 : 0) - 2), f1(y * 15 + 1), r)}" fill="#FFF3A6"/>`).join("")}</g>`));
  add("honeycomb", cut("pb-honeycomb", `<g ${S}>${g}</g>`) + cut("pm-honeycomb-1", `<path d="M41 -16V0C41 9 39 13 39 20C39 27 48 27 48 20C48 13 47 10 49 0V-16Z" fill="#FF9A2E" ${S}/><path d="M43 18V13" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`), `<path d="${mini}"/>`); }

{ const iso = (x, y, r) => [0, 1, 2, 3, 4, 5].map((i) => pt(x, y, r, -90 + 60 * i)), box = (x, y, r) => { const v = iso(x, y, r); return poly(v) + `M${v[5].join(" ")}L${x} ${y}L${v[1].join(" ")}M${x} ${y}L${v[3].join(" ")}`; };
  const face = (x, y, r) => { const v = iso(0, 0, r), c = [0, 0], g = .8, side = (a, dx, dy) => poly(a.map(([p, q]) => [x + p + dx, y + q + dy])); return side([v[0], v[1], c, v[5]], 0, -g * 1.6) + side([v[1], v[2], v[3], c], g * 1.4, g); };
  let scan = ""; for (let y = 5; y < 92; y += 6) scan += `<rect y="${y}" width="66" height="2.400"/>`;
  const disc = P("M9 77V82C9 90 57 90 57 82V77Z", "#8A7FA0", S) + `<ellipse cx="33" cy="77" rx="24" ry="6.500" fill="#D9D3E6" ${S}/><ellipse cx="33" cy="77" rx="13" ry="3" fill="#FF4F93" ${s2(2)}/>`;
  cut("pm-hologram-4", P("M20 76L4 20H62L46 76Z", "#6FD3F2") + P("M27 76L20 20H46L39 76Z", "#D6FBFF"));
  add("hologram", cut("pb-hologram", base("#3B3148") + `<g fill="#4F4362">${scan}</g>` + P("M20 76L4 20H62L46 76Z", "#3E8FB8") + P("M27 76L20 20H46L39 76Z", "#6FD3F2") + `<g fill="#3B3148" opacity=".2">${scan}</g>` + cut("pm-hologram-5", disc) + at(12, 13, 0, P(spark(6), W)) + at(56, 58, 0, P(spark(5), W))) + cut("pm-hologram-2", line(box(29.5, 39, 20), "#FF4F93", 4)) + cut("pm-hologram-3", line(box(36.5, 39, 20), "#2D7BFF", 4)) + cut("pm-hologram-1", P(poly(iso(33, 38, 20)), "#BFEFFF", S) + P(poly([iso(33, 38, 20)[1], iso(33, 38, 20)[2], iso(33, 38, 20)[3], [33, 38]]), "#7CC8FF") + P(poly([iso(33, 38, 20)[0], iso(33, 38, 20)[1], [33, 38], iso(33, 38, 20)[5]]), W) + `<path d="${box(33, 38, 20)}" fill="none" ${S}/>`),
    [[56, 32, 11], [8, 44, 11], [44, 9, 9], [14, 78, 11], [57, 66, 9], [36, 88, 9]].map(([x, y, r]) => `<path d="${face(x, y, r)}"/>`).join("")); }

{ const moonAt = (x, y, r, a) => at(x, y, a, `<path d="${crescent(r)}"/>`), st = (x, y, r) => at(x, y, 8, `<path d="${star(r)}"/>`);
  const moon = `M44 15A29 29 0 1 0 60 58A24 24 0 0 1 44 15Z`;
  add("cosmic", cut("pb-cosmic", base("#2B2A6B") + shade("#201F52") + `<g fill="${W}">${dots([[10, 12, 1.4], [22, 9, 1], [58, 78, 1.4], [8, 34, 1], [60, 10, 1]])}</g>`) + cut("pm-cosmic-1", P(moon, "#FFE27A", S) + P("M60 58A29 29 0 0 1 14 56C26 68 46 68 60 58Z", "#FFC21A") + `<path d="${moon}" fill="none" ${S}/>` + line("M20 40C22 43 26 43 28 40", K, 3) + line("M27 53C30 56 34 55 36 52", K, 2.800) + `<circle cx="19" cy="49" r="3" fill="#FF9A5C"/>` + dots([[33, 61, 2.6], [41, 58, 1.6]], "#F2A900") + P("M44 15C34 8 20 10 13 24C22 20 32 22 38 28C38 22 40 18 44 15Z", "#FF4F93", S) + line("M22 17C28 14 34 15 38 18", W, 2.4)) + cut("pm-cosmic-2", P("M44 15C49 12 55 16 56 24C52 20 47 20 44 22Z", "#FF4F93", S) + `<circle cx="56.500" cy="27" r="4" fill="${W}" ${s2(2.5)}/>`) + cut("pm-cosmic-3", at(54, 44, 10, P(star(6.5), "#FFD400", s2(2.5)))) + cut("pm-cosmic-4", at(11, 78, 0, P(spark(5), W)) + at(24, 86, 0, P(cloud, W, S), 1.1) + at(56, 88, 0, P(cloud, "#BFEFFF", S), 1)),
    `<g>${moonAt(56, 30, 11, -20)}${moonAt(10, 64, 12, -20)}${st(9, 34, 7)}${st(48, 9, 6)}${st(57, 60, 6)}${moonAt(34, 84, 9, -20)}${st(58, 86, 0)}</g>`); }

{ const swirl = [["M-4 -4H40C44 6 36 12 30 9C32 18 22 22 17 17C16 27 4 28 -4 22Z", "#C23BD8"], ["M-4 -4H26C28 3 22 8 17 5C17 12 8 14 -4 11Z", "#FF4F93"], ["M70 96H18C14 86 22 79 29 83C28 73 40 69 46 76C48 66 60 63 70 68Z", "#C23BD8"], ["M70 96H34C32 88 40 84 45 88C46 79 58 77 70 82Z", "#FF4F93"], ["M70 26C62 28 56 22 60 16C54 14 54 6 60 4L70 0Z", "#7CC8FF"], ["M-4 62C5 60 10 67 6 72C12 75 11 83 4 84L-4 85Z", "#7CC8FF"]];
  const planetFace = (x, y, r, a) => at(x, y, a, `<circle r="${r}"/><path d="M${-r * 1.75} 0A${r * 1.75} ${f1(r * .5)} 0 0 0 ${r * 1.75} 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`);
  const ringBack = `<path d="M-27 0A27 8.500 0 0 1 27 0"`, ringFront = `<path d="M-27 0A27 8.500 0 0 0 27 0"`, r2 = (p) => `${p} fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/>${p} fill="none" stroke="#FFE27A" stroke-width="4" stroke-linecap="round"/>`;
  add("nebula", cut("pb-nebula", base("#4A22A8") + shade("#381787") + `<g fill="${W}">${dots([[50, 8, 1.4], [58, 40, 1.2], [9, 36, 1.4], [14, 52, 1], [44, 62, 1], [24, 72, 1.3], [52, 56, 1.4]])}</g>` + swirl.map(([d, c]) => P(d, c, S)).join("") + line("M6 5C10 8 14 6 16 2M58 90C56 86 60 84 63 86M34 78C37 75 41 77 41 80", W, 2.4) + at(15, 34, 0, P(spark(5), "#FFE27A"))) + cut("pm-nebula-1", at(34, 45, -20, r2(ringBack))) + cut("pm-nebula-2", at(34, 45, -20, `<circle r="16.500" fill="#FF9A2E" ${S}/><path d="M11.700 -11.700A16.500 16.500 0 0 1 -11.700 11.700C2 12 11 2 11.700 -11.700Z" fill="#E2660A"/>` + line("M-15 -3C-8 0 0 -1 6 -4M-13 7C-6 9 2 7 8 4", "#FFD400", 3) + `<circle r="16.500" fill="none" ${S}/>` + line("M-9 -9L-5 -12.500", W, 3))) + cut("pm-nebula-3", at(34, 45, -20, r2(ringFront))) + cut("pm-nebula-4", at(47, 20, 0, P(spark(7), W, s2(2)))) + cut("pm-nebula-5", at(17, 66, 12, P(star(6.5), "#FFD400", s2(2.5)))),
    `${planetFace(50, 18, 7, -20)}${planetFace(57, 58, 5, -20)}<path d="M-4 96V66C2 60 11 64 9 71C16 67 23 74 18 80C26 78 31 85 27 90C34 87 38 91 37 96Z"/>${at(10, 44, 0, `<path d="${spark(8)}"/>`)}${at(57, 38, 0, `<path d="${spark(6)}"/>`)}`); }

{ // fireworks are rings of dots, a heart and one little rocket: never straight rays from one point
  const ring = (x, y, sets) => sets.map(([r, n, q, o = 0]) => [...Array(n)].map((_, i) => [...pt(x, y, r, o + i * 360 / n), q])).flat();
  const heart = (x, y, k, q, n) => { const curve = [...Array(361)].map((_, i) => { const t = i / 180 * Math.PI; return [x + k * 16 * Math.sin(t) ** 3, y - k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }); let len = 0; const acc = curve.map((p, i) => i ? len += Math.hypot(p[0] - curve[i - 1][0], p[1] - curve[i - 1][1]) : 0); return [...Array(n)].map((_, i) => [...curve[acc.findIndex((v) => v >= len * i / n)], q]); };
  const A = ring(20, 24, [[4.2, 5, 1.8], [9.6, 10, 2.1, 10], [15.6, 15, 1.9]]), B = heart(48, 41, .84, 2, 14), C = ring(50, 13, [[3.4, 5, 1.4], [8, 9, 1.8, 14]]), D = ring(13, 59, [[3.6, 5, 1.4], [8.4, 10, 1.8, 12]]);
  const roofs = "M-3 95V79H6V73H15V82H22L29 76L36 83H43V78H52V72H60V80H69V95Z", lights = [[9, 77], [9, 83], [27, 85], [31, 85], [46, 82], [55, 76], [55, 83]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="3.200"/>`).join("");
  const rocket = line("M0 8V15", "#FFE3B8", 2.4) + P("M0 -12C5.500 -8 5.500 0 4.500 6H-4.500C-5.500 0 -5.500 -8 0 -12Z", W, s2(2.5)) + P("M0 -12C3.500 -9.500 4.600 -6.500 4.900 -3.500H-4.900C-4.600 -6.500 -3.500 -9.500 0 -12Z", "#FF3B30", s2(2.5)) + P("M-4.800 1L-8.500 7.500L-4 6.500ZM4.800 1L8.500 7.500L4 6.500Z", "#FFD400", s2(2.2));
  add("fireworks", cut("pb-fireworks", base("#1E1B5E") + P("M-2 64C16 54 46 60 68 48V94H-2Z", "#3A2C9C") + `<g fill="${W}">${dots([[37, 6, 1.1], [5, 7, 1.1], [60, 27, 1.1], [30, 45, 1.1], [58, 64, 1.1], [24, 70, 1.1]])}</g>` + dots(C.slice(0, 5), W) + dots(C.slice(5), "#5FF0A8") + dots(D.slice(0, 5), W) + dots(D.slice(5), "#5CC4FF")) + cut("pm-fireworks-1", dots(A.slice(0, 5), W) + dots(A.slice(5, 15), "#FFD400") + dots(A.slice(15), "#FF4F93")) + cut("pm-fireworks-2", dots(B, "#FF8AD1") + at(48, 40, 0, P(star(5), "#FFD400"))) +
    cut("pm-fireworks-3", line("M31 80C31 76 32 74 33.500 72", "#FFC21A", 2.4, 'stroke-dasharray=".1 4"') + at(36, 63, 14, rocket)) + cut("pm-fireworks-4", P(roofs, K, S) + `<g fill="#FFD400">${lights}</g>`),
    dots([...ring(53, 32, [[3.8, 5, 1.7], [9, 9, 1.9, 10]]), ...ring(11, 42, [[3.8, 5, 1.7], [9, 9, 1.9, 10]]), ...heart(17, 74, .66, 1.8, 13), ...ring(46, 10, [[5.2, 7, 1.6]]), ...ring(56, 60, [[5.2, 7, 1.6]]), ...ring(38, 84, [[5.2, 7, 1.6]])])); }

/* ---------- 레전드 grade: gold foil ---------- */
{ const lat = [], knots = []; for (let i = -4; i < 8; i++) lat.push(`M${i * 17 - 1} -2L${i * 17 + 55.4} 94M${i * 17 + 67} -2L${i * 17 + 10.6} 94`);
  const leaf = (x, y, a) => at(x, y, a, `<path d="M0 0C-4.500 -3 -4.500 -9 0 -12C4.500 -9 4.500 -3 0 0Z" fill="${GOLD}" ${s2(2)}/>`);
  const laurel = [[24, 78.500, -78], [17.500, 74.500, -52], [13.500, 68, -26], [12.500, 61, -4]].map(([x, y, a]) => leaf(x, y, a) + leaf(66 - x, y, -a)).join("");
  const small = (x, y, k = 1) => at(x, y, 0, `<path d="${crown(6.5, 5)}"/><path d="M-6.500 6.800H6.500V9H-6.500Z"/>`, k);
  add("goldfoil", base("#B0123F") + shade("#8A0B33") + line(lat.join(""), "#D9384F", 1.6) + laurel + at(33, 76, 0, P(star(7), GOLD, s2(2.4))) + cut("pm-goldfoil-1", at(0, -7, 0, P("M20 42C20 28 46 28 46 42L48 56H18Z", "#6B1FA8", S) + at(33, 46, 0, P(crown(18, 15), GOLD, S)) + `<rect x="14" y="59" width="38" height="9" rx="2" fill="#FFD86B" ${S}/><path d="M15.500 65.500H50.500" stroke="#F2A900" stroke-width="2.500"/>` + [[12.800, 38, "#FF4F93"], [33, 29.5, "#7CC8FF"], [53.200, 38, "#17B26A"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4.200" fill="${c}" ${s2(2.5)}/>`).join("") + P("M33 42L38.500 49L33 56L27.500 49Z", W, s2(2.4)) + line("M23 63.500H25M32 63.500H34M41 63.500H43", K, 3.4))) + at(33, 14, 0, P(spark(4.5), "#FFF3B8")) + at(16, 17, 0, P(spark(5), "#FFD86B")) + at(50, 17, 0, P(spark(5), "#FFD86B")) + goldEdge,
    small(51, 26) + small(13, 48) + small(15, 74) + small(54, 58) + small(43, 13, .8) + small(35, 80, .8) + `<path d="${[[32, 24], [10, 32], [56, 42], [10, 62], [56, 74], [26, 78]].map(([x, y]) => `M${x} ${y - 4}L${x + 3} ${y}L${x} ${y + 4}L${x - 3} ${y}Z`).join("")}"/>`); }

/* ---------- shop: hologram rim and a picture of its own ---------- */
{ const crack = ["M-2 20L18 26L14 34L40 18L44 26L68 8", "M-2 66L14 60L18 70L36 74L42 66L68 74", "M20 94L26 80L18 70M44 -2L40 18M68 44L54 40L44 26M-2 44L14 34"];
  const gem = `<path d="M24 34H42L51 44L33 65L15 44Z" fill="${HOLO}" ${S}/><path d="M15 44H51M24 34L27 44L33 65L39 44L42 34" fill="none" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="M21 43L25.5 37" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  cut("pm-onyx-2", ((d) => line(d, "#8CF5FF", 4.8) + line(d, W, 2.6))(crack.join(""))); // the cracks with light in them
  cut("pm-onyx-3", P("M24 34H42L39 44H27ZM15 44H27L33 65Z", W, s2(2)));
  add("onyx", base("#2B2433") + `<path d="M0 0H44L40 18L14 34L18 26L0 20ZM0 66L14 60L18 70L26 80L20 92H0ZM44 26L66 10V44L54 40ZM42 66L66 74V92H20L26 80L18 70L36 74Z" fill="#4A3F5C"/>` + crack.map((d) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>`).join("") + cut("pm-onyx-1", gem) + holoEdge,
    { attr: 'fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"', body: `<path d="${crack.join("")}"/>` }); }

{ const seeds = [[12, 9], [38, 6], [58, 16], [28, 24], [8, 32], [48, 34], [24, 44], [62, 50], [40, 54], [8, 60], [26, 68], [54, 72], [10, 86], [38, 88]], col = ["#FF4F93", "#BFEFFF", "#FFC21A", "#2D7BFF", "#17B26A", "#FF4F93", "#FFC21A", "#17B26A", "#FFFFFF", "#2D7BFF", "#FF4F93", "#2D7BFF", "#FFC21A", "#17B26A"];
  const slice = (Q, a, b) => { const res = [], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [b[0] - a[0], b[1] - a[1]], s = (p) => (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], u = s(p), v = s(q); if (u <= 0) res.push(p); if (u * v < 0) { const t = u / (u - v); res.push([f1(p[0] + (q[0] - p[0]) * t), f1(p[1] + (q[1] - p[1]) * t)]); } }); return res; };
  const cells = seeds.map((a, i) => seeds.reduce((Q, b, j) => i === j ? Q : slice(Q, a, b), [[-2, -2], [68, -2], [68, 94], [-2, 94]]));
  const lit = (list) => list.map((i) => P(poly(cells[i]), light(col[i], .62), s2(3)) + `<path d="M${seeds[i][0] - 4} ${seeds[i][1] + 4}L${seeds[i][0] + 3} ${seeds[i][1] - 6}" stroke="#fff" stroke-width="4.5"/>`).join("");
  cut("pm-stained-1", lit([1, 4, 7, 10])); cut("pm-stained-2", lit([3, 5, 9, 11])); cut("pm-stained-3", lit([2, 6, 8, 13]));
  add("stained", cells.map((Q, i) => `<path d="${poly(Q)}" fill="${col[i]}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`).join("") + seeds.map(([x, y], i) => `<path d="M${x - 3} ${y + 2.5}L${x + 1.5} ${y - 4}" stroke="${col[i] === "#FFFFFF" ? "#BFEFFF" : "#fff"}" stroke-width="2.6" stroke-linecap="round"/>`).join("") + holoEdge,
    { attr: 'fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"', body: `<path d="${cells.map(poly).join("")}"/>` }); }

{ const hw = 8.5, hh = 12.85, x0 = 7.5, y0 = 7.5, col = ["#FF4F93", "#FFC21A", "#17B26A", "#7CC8FF", "#8B5BFF"], cells = [], bells = [], fd = [], fb = [];
  for (let j = -1; j < 7; j++) for (let i = -1; i < 4; i++) { const x = x0 + hw + i * 17 + (j % 2 ? hw : 0) , y = y0 + hh + (j - 1) * hh + hh; const c = (i * 2 + j * 3 + 20) % 7; cells.push(P(poly([[x, y - hh], [x + hw, y], [x, y + hh], [x - hw, y]]), c === 5 ? HOLO : c === 6 ? W : col[c % 5])); fd.push(poly([[x, y - hh], [x + hw, y], [x, y + hh], [x - hw, y]])); if (c < 3) fb.push(poly([[x, y - hh * .52], [x + hw * .52, y], [x, y + hh * .52], [x - hw * .52, y]])); bells.push([x, y - hh, 2.6]); }
  const bell = (x, y, r = 5.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFD400" ${s2(2.5)}/><path d="M${x} ${y + .5}V${y + r - 1}" ${s2(2)}/><path d="M${x - 2.4} ${y - 1}L${x - .8} ${y - 2.800}" stroke="${W}" stroke-width="1.800" stroke-linecap="round"/>`;
  const mask = "M16 32C26 28 40 28 50 32C53 51 45 67 33 67C21 67 13 51 16 32Z";
  add("harlequin", cut("pb-harlequin", base("#FF4F93") + `<g stroke="${K}" stroke-width="2.200" stroke-linejoin="round">${cells.join("")}</g>`) + cut("pm-harlequin-1", P(mask, W, s2(10)) + P(mask, W, `stroke="${W}" stroke-width="6"`) + P("M33 29C39 29 45 30 50 32C53 51 45 67 33 67Z", "#2D7BFF") + P("M44 30.300C46 30.700 48 31.300 50 32C53 51 45 67 33 67C43 60 47 46 44 30.300Z", "#1557D6") + P(mask, "none", S) + line("M18 43C20 38 26 38 28 43", K, 3) + P("M21 53C28 56 38 56 45 53C44 61 39 64.500 33 64.500C27 64.500 22 61 21 53Z", "#FF3B30", s2(2.5)) + P("M23.500 54.200C29 56 37 56 42.500 54.200L42 57C37 58.500 29 58.500 24 57Z", W) + `<circle cx="19.500" cy="50" r="2.600" fill="#FF9DB4"/>` + bell(14, 28) + bell(52, 28) + bell(33, 72, 5)) + cut("pm-harlequin-2", at(42, 42, 0, P(star(7, .46), "#FFD400", s2(2.2)))) + holoEdge,
    { attr: "", body: `<path d="${fb.join("")}"/>${dots(bells)}<path d="${fd.join("")}" fill="none" stroke="currentColor" stroke-width="2"/>` }); }

{ const tube = (d, c, w = 4.4) => line(d, K, w + 5.2) + line(d, c, w) + line(d, W, 1.2);
  const PINK = "#FF2FB9", SKY = "#22D3FF";
  const neck = "M42 21C41 12 28 12 28 21C28 31 44 32 44 45C44 57 30 61 20 54C15 50 14 44 17 39C22 46 30 46 35 42", leg = "M33 59V77M33 68L26 63";
  const zig = "M9 28L16 20L15 29L23 21", w1 = "M11 78C15 74 19 74 22 78S29 82 33 78S40 74 44 78S51 82 55 78", zz = (y) => "M-6 " + y + [...Array(12)].map((_, i) => `L${f1(-6 + 7 * (i + 1))} ${i % 2 ? y : y - 9}`).join(""), curl = (y) => `M-8 ${y}` + [...Array(6)].map((_, i) => `c9 0 13 -4 13 -8s-8 -4 -8 1c0 5 4 7 9 7`).join(""), face1 = [zz(16), curl(37), zz(58), curl(79)];
  const beak = cut("pm-neon-0", P("M40.500 18C46 18 51 22 51 30C46 30 41.500 28 40 25Z", "#FFD400", s2(2.8)) + P("M47 25L51 30L45.500 29.300Z", K, s2(1)));
  const dim = "#8E2474", hot = (d, c, w) => line(d, K, w + 5.2) + line(d, c, w + .6) + line(d, W, w * .55);
  cut("pm-neon-1", line(leg, dim, 3.8) + line(neck, dim, 5.2) + beak); // the tube when it is out
  cut("pm-neon-2", line(neck + leg, "#FF8FE0", 17) + hot(leg, "#FF7AD8", 3.6) + hot(neck, "#FF7AD8", 5) + beak);
  cut("pm-neon-3", ["M50 49L54.500 44L55 51L59 46", zig, w1].map((d) => line(d, "#8CF0FF", 13)).join("") + hot("M50 49L54.500 44L55 51L59 46", SKY, 3.4) + hot(zig, SKY, 3.6) + hot(w1, SKY, 4));
  add("neon", base("#E6FF3D") + P("M66 34L66 92L8 92Z", "#C9EE1C") + tube("M50 49L54.500 44L55 51L59 46", SKY, 3.4) + tube(zig, SKY, 3.6) + tube(w1, SKY, 4) + tube(leg, PINK, 3.6) + tube(neck, PINK, 5) + beak + holoEdge,
    strokes(4, `<path d="${face1.join("")}"/>`)); }

{ const w = (y) => `M-4 ${y}C8 ${y - 14} 18 ${y - 12} 28 ${y}S50 ${y + 12} 70 ${y - 8}`, st = (x, y, r, a) => `<use href="#b-pm-aurora-2" transform="translate(${x} ${y}) rotate(${a}) scale(${r / 10})"/>`;
  // the band repeats every 64, so it can flow round and round
  const long = (y) => `M-4 ${y}` + [0, 64].map((x) => `C${x + 8} ${y - 14} ${x + 18} ${y - 12} ${x + 28} ${y}S${x + 50} ${y + 12} ${x + 60} ${y}`).join("");
  cut("pm-aurora-2", P(star(10, .52), W, S));
  add("aurora", base("url(#b-holo)") + cut("pm-aurora-1", ((d) => line(d, K, 7) + line(d, W, 2))([26, 50, 74].map(long).join(""))) + st(44, 17, 10, 8) + st(17, 58, 11, -10) + st(48, 72, 9, 12) + whiteEdge,
    { attr: 'fill="none" stroke="currentColor" stroke-width="6"', body: `<path d="${[14, 34, 54, 74, 94].map(w).join("")}"/>` }); }

{ const T = ["M-2 8L24 13L20 18L36 25L14 25L17 20L-2 18Z", "M68 20L44 24L47 30L30 37L52 38L50 32L68 31Z", "M-2 37L18 40L15 46L27 52L8 53L11 47L-2 47Z", "M68 49L50 52L53 58L42 64L60 65L57 59L68 59Z", "M-2 66L22 69L19 75L36 82L12 82L15 76L-2 76Z", "M68 76L48 78L51 84L40 91L62 92L58 86L68 86Z"], H = ["M44 5L60 7L50 14Z", "M6 28L18 30L8 34Z", "M56 40L64 42L58 47Z", "M6 57L20 58L10 63Z", "M48 69L62 70L54 74Z", "M20 86L30 87L23 91Z"], claw = (x, fill = W) => `<path d="M${x} 30C${x + 4} 42 ${x + 1} 54 ${x - 7} 64C${x - 5} 52 ${x - 5} 40 ${x} 30Z" fill="${fill}" ${S}/>`;
  cut("pm-tiger-2", [27, 38, 49].map((x) => claw(x, "#FFE66B")).join(""));
  add("tiger", cut("pb-tiger", base("#FF8A1F") + shade("#E2660A") + `<path d="${H.join("")}" fill="${HOLO}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="${T.join("")}" fill="${K}"/>`) + cut("pm-tiger-1", claw(27) + claw(38) + claw(49)) + holoEdge, `<path d="${T.join("")}"/>`); }

{ const b = (x, y, a, l, r, fill = W, w = 2.5) => at(x, y, a, P(bone(l, r), fill, s2(w)));
  const fb = (x, y, a, l = 9, r = 3.9) => at(x, y, a, `<path d="${bone(l, r)}"/>`);
  const turf = P("M0 0H66V18L60 24L56 18L51 25L46 18L41 23L36 17L30 25L25 18L20 24L15 18L10 23L6 17L0 22Z", "#17B26A", S) + P("M0 0H66V11H0Z", "#5FD98F");
  add("bone", cut("pb-bone", base("#A8643A") + P("M0 52C14 46 26 56 40 50S58 46 66 50V92H0Z", "#8A4B28") + P("M0 72C16 66 24 76 40 70S58 68 66 72V92H0Z", "#6B3619") + line("M0 52C14 46 26 56 40 50S58 46 66 50M0 72C16 66 24 76 40 70S58 68 66 72", K, 2.5) + dots([[14, 40, 1.6], [52, 58, 1.8], [18, 62, 1.6], [24, 80, 1.8], [48, 34, 1.5], [54, 42, 1.4]], "#5A2B12") + P("M8 60L14 57L18 62L13 66Z", HOLO, s2(2)) + P("M48 25L54 23L57 28L51 31Z", HOLO, s2(2)) + P("M36 80L41 76L46 80L42 84Z", HOLO, s2(2)) + b(18, 32, 24, 7, 3.4) + b(52, 64, -50, 7, 3.4) + b(20, 77, -14, 8, 3.4) + turf) + cut("pm-bone-1", at(33, 48, -32, P(bone(25, 8), W, `stroke="${K}" stroke-width="3.500" stroke-linejoin="round"`) + P("M-12.500 1.500H12.500V5H-12.500Z", "#D9D3E6") + line("M-17 -6L-14 -8.500M-7 -1.500H-1", "#BFEFFF", 2.6) + line("M4 -4.500L6.500 0L4 4.500", K, 2.2))) + holoEdge,
    fb(54, 32, -40) + fb(11, 46, 40) + fb(45, 11, 15) + fb(15, 76, -30) + fb(54, 62, 35) + fb(37, 84, 10)); }

{ const stalk = (x, w, nodes) => { let g = `<rect x="${x}" y="-3" width="${w}" height="98" fill="#2FC47A" ${S}/><rect x="${x + w * .62}" y="-1" width="${f1(w * .38 - 1)}" height="94" fill="#0B8A4E"/><rect x="${x + 2.6}" y="-1" width="1.800" height="94" fill="#A8F0C6"/>`; for (const y of nodes) g += `<rect x="${x - 1.5}" y="${y}" width="${w + 3}" height="4.500" rx="2" fill="#17B26A" ${s2(2.4)}/>`; return g; };
  const leaf = (x, y, a, fill, k = 1) => at(x, y, a, P("M0 0C-6 -5 -6 -14 0 -21C6 -14 6 -5 0 0Z", fill, s2(2.5)) + line("M0 -3V-13", K, 1.4), k);
  const fs = (x, w, ys) => { let d = "", p = -2; for (const y of [...ys, 94]) { d += `M${x} ${p}H${x + w}V${y - 1.2}H${x}Z`; p = y + 1.2; } return d; };
  const fl = (x, y, a) => at(x, y, a, '<path d="M0 0C-5 -4 -5 -12 0 -18C5 -12 5 -4 0 0Z"/>');
  const panda = `<circle cx="21" cy="44" r="6.500" fill="${K}"/><circle cx="45" cy="44" r="6.500" fill="${K}"/><path d="M16 56C16 44 24 40 33 40C42 40 50 44 50 56C50 68 43 73 33 73C23 73 16 68 16 56Z" fill="${W}" ${S}/><path d="M50 56C50 68 43 73 33 73C30 73 27 72.500 24.500 71.500C38 71 46 64 47.500 48C49 50 50 53 50 56Z" fill="#D9D3E6"/><path d="M16 56C16 44 24 40 33 40C42 40 50 44 50 56C50 68 43 73 33 73C23 73 16 68 16 56Z" fill="none" ${S}/><ellipse cx="26" cy="56" rx="4.400" ry="5.400" fill="${K}" transform="rotate(24 26 56)"/><ellipse cx="40" cy="56" rx="4.400" ry="5.400" fill="${K}" transform="rotate(-24 40 56)"/><circle cx="26.800" cy="55" r="1.900" fill="${W}"/><circle cx="39.200" cy="55" r="1.900" fill="${W}"/><ellipse cx="33" cy="61.500" rx="2.600" ry="1.800" fill="${K}"/>${line("M30 66C31.500 67.500 34.500 67.500 36 66", K, 2)}`;
  const grip = (x, y) => `<rect x="${x}" y="${y}" width="17" height="8" rx="4" fill="${K}" stroke="${W}" stroke-width="1"/>`;
  add("bamboo", cut("pb-bamboo", base("#E9F9B4") + P("M66 34L66 92L8 92Z", "#CFEB82") + `<g transform="translate(29 0)" opacity=".55"><rect y="-3" width="8" height="98" fill="#8FD98A"/><path d="M0 22H8M0 34H8" stroke="${K}" stroke-width="2"/></g>`) + cut("pm-bamboo-1", panda) + cut("pm-bamboo-2", stalk(8.5, 11, [24, 50, 78]) + grip(6, 63) + leaf(20, 24, 62, "#17B26A") + leaf(19, 26, 100, HOLO, .9)) + cut("pm-bamboo-3", stalk(46.5, 11, [16, 40, 68]) + grip(43, 60) + leaf(46, 18, -58, HOLO) + leaf(47, 20, -98, "#17B26A", .9) + leaf(33, 90, 40, "#17B26A", .9) + leaf(33, 90, -36, HOLO, .9)) + holoEdge,
    `<path d="${fs(3, 9, [26, 54, 80])}${fs(53, 9, [16, 42, 70])}${fs(29, 7, [14, 78])}"/>` + fl(13, 40, 62) + fl(13, 42, 108) + fl(52, 56, -62) + fl(52, 58, -108) + fl(37, 12, 78) + fl(28, 88, -78)); }

/* ---------- events: white sticker rim and a picture of its own ---------- */
{ const pane = (d, c, inner, id) => `<clipPath id="b-ptc-f${id}"><path d="${d}"/></clipPath>${P(d, c)}<g clip-path="url(#b-ptc-f${id})">${inner}</g>${P(d, "none", s2(2.5))}`;
  const jag = (x, y, r, k, n) => poly([...Array(n * 2)].map((_, i) => { const [a, b] = pt(0, 0, (i % 2 ? r * k : r) * (i % 4 ? 1 : .86), -80 + i * 180 / n); return [x + a * 1.25, y + b]; }));
  const a = "M7 7H35L28 31L7 34Z", b = "M39 7H59V27L32 31Z", c = "M7 38L59 31V60L7 55Z", d = "M7 59L30 61.500V85H7Z", e = "M34 62L59 64.500V85H34Z";
  // the panels with a paper edge of their own, for the capture mark
  [b, c, e].forEach((d, i) => cut("ph-framecut-" + (i + 1), line(d, K, 9.5) + P(d, W, `stroke="${W}" stroke-width="6"`)));
  // the panels with a paper edge of their own, for the capture mark
  [b, c, e].forEach((d, i) => cut("ph-framecut-" + (i + 1), line(d, K, 9.5) + P(d, W, `stroke="${W}" stroke-width="6"`)));
  // the panels with a paper edge of their own, for the capture mark
  [b, c, e].forEach((d, i) => cut("ph-framecut-" + (i + 1), line(d, K, 9.5) + P(d, W, `stroke="${W}" stroke-width="6"`)));
  add("framecut", base(W) + pane(a, "#BFEFFF", line("M4 14H20M4 20H31M4 26H16M22 26H34M24 12H40", K, 2.4), 1) + cut("pm-framecut-1", pane(b, "#FFD400", `<path d="M36 22C41 12 51 12 57 20C52 27 42 28 36 22Z" fill="${W}" ${s2(2.5)}/><circle cx="47" cy="20" r="4.600" fill="${K}"/><circle cx="48.500" cy="18.400" r="1.500" fill="${W}"/>` + line("M36 13L56 9", K, 3.4), 2)) + cut("pm-framecut-2", pane(c, "#FF4F93", P(jag(33, 46, 13.5, .66, 9), "#FFD400", S) + P(jag(33, 46, 6.5, .62, 8), W, s2(2)), 3)) + pane(d, "#17B26A", P("M11 66H26V76H20L15 82V76H11Z", W, s2(2.4)) + dots([[14.6, 71, 1.4], [18.6, 71, 1.4], [22.6, 71, 1.4]], K), 4) + cut("pm-framecut-3", pane(e, "#2D7BFF", P("M49 60L39 74H46L42 88L55 71H48L52 60Z", "#FFD400", s2(2.5)), 5)) + `<rect x="6.500" y="6.500" width="53" height="79" rx="3.500" fill="none" stroke="${K}" stroke-width="2"/>`,
    { attr: "", body: `<path d="M35 -2L27 32M-2 36L68 28M-2 57L68 63M31 60V94" fill="none" stroke="currentColor" stroke-width="4"/><path d="M40 7H70M46 13H70M42 19H60M-2 42H12M-2 48H8M52 38H70M56 44H70M50 50H66" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="${jag(15, 75, 9, .6, 8)}"/>` }); }

{ // a shard: tall prism with three flat facets
  const shard = (x, y, a, w, h, c) => { const t = h * .26; return at(x, y, a, P(`M${-w} 0V${f1(-h + t)}L${f1(-w * .1)} ${-h}L${f1(-w * .25)} ${f1(-h + t * 1.25)}V0Z`, c[0]) + P(`M${f1(-w * .25)} 0V${f1(-h + t * 1.25)}L${f1(-w * .1)} ${-h}L${w} ${f1(-h + t)}V0Z`, c[1]) + P(`M${f1(w * .45)} 0V${f1(-h + t * 1.1)}L${w} ${f1(-h + t)}V0Z`, c[2]) + `<path d="M${-w} 0V${f1(-h + t)}L${f1(-w * .1)} ${-h}L${w} ${f1(-h + t)}V0ZM${-w} ${f1(-h + t)}L${f1(-w * .25)} ${f1(-h + t * 1.25)}L${w} ${f1(-h + t)}M${f1(-w * .25)} 0V${f1(-h + t * 1.25)}L${f1(-w * .1)} ${-h}" fill="none" ${s2(2.4)}/>`); };
  const ice = [W, "#A6ECFF", "#3FB2F2"], rose = ["#FFE0EE", "#FF8AD1", "#D92E73"], lime = ["#E6FFF2", "#7CF2B4", "#17B26A"];
  const chip = (x, y, a, k, c) => at(x, y, a, P("M0 -9L5 0L0 9L-5 0Z", c[1], s2(2.4)) + P("M0 -7L0 7L-3.500 0Z", W), k);
  const fsh = (x, y, a, w, h) => at(x, y, a, `<path d="M-1 ${f1(-h * .94)}V${h}L${-w} ${f1(h * .45)}V${f1(-h * .5)}ZM1 ${-h}L${w} ${f1(-h * .55)}V${f1(h * .6)}L1 ${f1(h * .95)}Z"/>`);
  { // shards that shoot up out of the table
    const tall = (w, h) => `M${-w} 0V${f1(-h + h * .26)}L${f1(-w * .1)} ${-h}L${w} ${f1(-h + h * .26)}V0Z`, edged = (id, w, h, c) => cut(id, line(tall(w, h), K, 9.5) + P(tall(w, h), W, `stroke="${W}" stroke-width="6"`) + shard(0, 0, 0, w, h, c));
    edged("ph-crystal-1", 11, 78, ice); edged("ph-crystal-2", 8.5, 56, rose); edged("ph-crystal-3", 8.5, 56, lime);
    const rock = "M-34 6C-36 -4 -26 -10 -18 -8C-12 -15 10 -15 16 -8C26 -11 36 -4 34 6Z";
    cut("ph-crystal-4", line(rock, K, 9.5) + P(rock, W, `stroke="${W}" stroke-width="6"`) + P(rock, "#9A78F2") + P("M16 -8C26 -11 36 -4 34 6H-20C4 4 14 0 16 -8Z", "#6E4FC4") + line(rock, K, 2.8));
    const ic = "M5 23V7.500L11 -.500L19 7.500V23Z", ch = "M12 -.500L20.500 12L12 24.500L3.500 12Z";
    sticker("crystal1", ic, "#A6ECFF", P("M5 23V7.500L11 -.500L9.500 9.500V23Z", W) + P("M15 23V8.500L19 7.500V23Z", "#3FB2F2") + line("M5 7.500L9.500 9.500L19 7.500M9.500 23V9.500L11 -.500", K, 1.7));
    sticker("crystal2", ch, "#FF8AD1", P("M12 -.500L20.500 12L12 24.500Z", "#D92E73") + P("M12 -.500L12 12H3.500Z", "#FFE0EE") + line("M3.500 12H20.500M12 -.500V24.500", K, 1.6)); }
  cut("pm-crystal-1", at(33, 90, 2, P("M-10 -48.840L-1 -66L10 -48.840L-2.500 -44.550Z", "#FFF6C2", s2(2.4)) + line("M-2.500 -44.550L-1 -66", K, 2.4)));
  add("crystal", base("#B79CFF") + shade("#9A78F2") + shard(18, 84, -26, 6.5, 40, rose) + shard(50, 86, 24, 6.5, 42, lime) + shard(33, 90, 2, 10, 66, ice) + shard(22, 92, -10, 7, 42, ice) + shard(46, 92, 12, 6.5, 36, ice) + shard(34, 93, 0, 6, 26, rose) + chip(15, 24, 18, 1, ice) + chip(52, 34, -20, .8, rose) + at(50, 17, 0, P(spark(6), W)) + at(16, 42, 0, P(spark(4), W)) + whiteEdge,
    fsh(54, 30, 18, 6, 15) + fsh(11, 46, -14, 6, 16) + fsh(42, 9, 62, 4.5, 10) + fsh(17, 76, 24, 6, 13) + fsh(57, 61, -16, 5, 11) + fsh(37, 84, 74, 4.5, 11)); }

{ const bloom = (x, y, r, a, c = "#FFF0F6") => at(x, y, a, P(cherry(r), c, s2(2.6)) + dots([...Array(5)].map((_, i) => [...pt(0, 0, r * .44, -90 + i * 72), r * .085]), "#FF4F93") + `<circle r="${f1(r * .22)}" fill="#FFC21A" ${s2(1.6)}/>`), fall = (x, y, a, r) => at(x, y, a, P(petal(r), W, s2(2)));
  const twig = "M62 14C48 14 42 24 30 26C20 28 14 24 4 30M40 21C38 32 44 40 40 50M24 27C20 34 22 40 16 46";
  cut("pm-sakura-1", P(petal(7), "#FFF0F6", s2(2.4)) + line("M0 3V-1", "#FF8AB8", 1.8));
  add("sakura", base("#FFB3D1") + shade("#FF95BE") + line(twig, K, 8) + line(twig, "#8A4B28", 3) + bloom(22, 24, 12.5, -8) + bloom(43, 47, 14, 14, W) + bloom(50, 20, 9.5, 20, "#FFD9E8") + bloom(15, 50, 9, -20, "#FFD9E8") + fall(22, 68, 30, 5) + fall(50, 72, -40, 5.5) + fall(34, 80, 80, 4.5) + whiteEdge,
    [[54, 34, 10, 10], [10, 46, 10, -14], [44, 8, 8, 30], [20, 78, 11, 8], [56, 62, 7, -10]].map(([x, y, r, a]) => at(x, y, a, `<path d="${cherry(r)}"/>`)).join("") + [[10, 30, 40], [30, 20, -30], [40, 84, 60], [8, 64, 20], [58, 50, -20]].map(([x, y, a]) => at(x, y, a, `<path d="${petal(4)}"/>`)).join("")); }

{ const fl = (x, y, r, w, a = 0) => at(x, y, a, line(flake(r, r < 9), K, w + 4.6) + line(flake(r, r < 9), W, w));
  add("snowflake", cut("pb-snowflake", base("#4FB4FF") + shade("#2D8FEA") + P("M4 74C14 66 24 76 34 71S54 66 64 73V92H4Z", W, S) + P("M4 84C18 78 30 88 44 82S58 80 64 82V92H4Z", "#BFEFFF") + fl(14, 16, 5.5, 2.6) + fl(53, 66, 5.5, 2.6, 14) + fl(52, 14, 4.2, 2.4, 10) + dots([[36, 13, 2], [12, 62, 2.2], [56, 50, 1.8], [10, 38, 1.8]] , W)) + cut("pm-snowflake-1", fl(33, 41, 21, 4.6, 8) + `<circle cx="33" cy="41" r="4" fill="#BFEFFF" ${s2(2)}/>`) + whiteEdge,
    { attr: 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"', body: `<g stroke-width="3.4">${at(55, 33, 0, `<path d="${flake(12)}"/>`)}${at(11, 60, 10, `<path d="${flake(13)}"/>`)}${at(38, 84, 5, `<path d="${flake(9)}"/>`)}</g><g stroke-width="2.6">${at(44, 9, 12, `<path d="${flake(6.5, 1)}"/>`)}${at(9, 34, 12, `<path d="${flake(6, 1)}"/>`)}${at(57, 64, 0, `<path d="${flake(6, 1)}"/>`)}</g>` }); }

{ const [pad, toes] = pawPads(11), arm = "M20 96C20 78 21 66 19 60C15 48 22 40 33 40C44 40 51 48 47 60C45 66 46 78 46 96Z";
  add("pawprint", cut("pb-pawprint", base("#FFE8B8") + P("M66 34L66 92L8 92Z", "#FFD98F") + [[15, 76, -16, 5.2], [16, 52, 6, 5.2], [23, 24, 22, 5.4], [43, 18, 30, 5.4]].map(([x, y, a, r]) => at(x, y, a, paw(r, "#8A4B28"))).join("") + at(54, 34, 0, P(spark(5), W, s2(1.8)))) + cut("pm-pawprint-1", at(4, 2, 0, P(arm, "#3B3148", S) + P("M47 60C45 66 46 78 46 96H36C39 84 40 70 42 58C44 50 42 44 39 41C46 43 50 51 47 60Z", "#241C31") + P(arm, "none", S) + at(33, 54, 0, `<path d="${pad}" fill="#FF8AB8" ${s2(2.4)}/>` + toes.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.02)}" fill="#FF8AB8" ${s2(2.4)}/>`).join("") + line("M-3.500 2L-.5 1", W, 2), 1.02) + line("M21.500 48L23.500 44.500", W, 2.4))) + whiteEdge,
    [[54, 32, 18, 7.5], [11, 44, -12, 7.5], [44, 11, 24, 6], [15, 76, 10, 7.5], [56, 62, -10, 6], [37, 83, 16, 6]].map(([x, y, a, r]) => at(x, y, a, paw(r))).join("")); }

{ const bars = [[8, 3], [13, 1.6], [16.5, 4.4], [23, 1.6], [26.5, 3], [31.5, 1.6], [35, 5], [42, 1.8], [45.5, 3.4], [51, 1.6], [54.5, 3.4]], b = (y, h) => bars.map(([x, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("");
  const fbars = [[3, 5], [10.5, 2], [15, 3.4], [21, 2], [26, 6], [35, 2], [39.5, 3.4], [45.5, 2], [50, 5.4], [58, 2], [62, 3]];
  const head = "M22 46C22 38 27 34 33 34C39 34 44 38 44 46C44 56 41 62 41 68C41 76 38 80 33 80C28 80 25 76 25 68C25 62 22 56 22 46Z";
  const ear = (m) => P(`M${33 - m * 9} 40C${33 - m * 17} 38 ${33 - m * 19} 30 ${33 - m * 16} 24C${33 - m * 10} 27 ${33 - m * 7} 32 ${33 - m * 6} 37Z`, W, S);
  add("barcode", cut("pb-barcode", base(W) + `<g fill="${K}">${b(8, 76)}</g>` + P(head, W, `stroke="${W}" stroke-width="9" stroke-linejoin="round"`) + cut("ph-barcode-1", ear(1) + ear(-1) + P(head, W, S) + `<path d="M29.500 34.500L33 49L36.500 34.500ZM22 45L29 49L22.300 50ZM44 45L37 49L43.700 50ZM23 55L28.500 57L24.500 60ZM43 55L37.500 57L41.500 60Z" fill="${K}"/><path d="M25 67C28 64 38 64 41 67C41 76 38 80 33 80C28 80 25 76 25 67Z" fill="${K}"/><circle cx="30" cy="70.500" r="1.500" fill="${W}"/><circle cx="36" cy="70.500" r="1.500" fill="${W}"/>${line("M30 75.500C32 76.800 34 76.800 36 75.500", W, 1.6)}<circle cx="27" cy="53.500" r="2.200" fill="${K}"/><circle cx="39" cy="53.500" r="2.200" fill="${K}"/>`)) + cut("pm-barcode-1", P("M7.500 17H58.500V21H7.500Z", "#FF3B30")) + whiteEdge,
    fbars.map(([x, w]) => `<rect x="${x}" width="${w}" height="92"/>`).join("")); }

/* ---------- pieces for the marks and the falling stickers (art/pattern-fx.js) ---------- */
{ // a sticker of the kit's kind: white rim, ink edge, flat dark side
  const glint = (d) => line(d, W, 2);
  // onyx: the gem and a chip of the black stone
  sticker("gem", "M5.500 4H18.500L23 10L12 22L1 10Z", HOLO, line("M1 10H23M5.500 4L8.500 10L12 22L15.500 10L18.500 4", K, 1.6) + glint("M5.500 9L7.500 6.500"));
  sticker("chip", "M3 8L11 2L21 6L19 16L10 22L4 17Z", "#4A3F5C", P("M21 6L19 16L10 22L12 11Z", "#2B2433") + line("M3 8L12 11L21 6M12 11L10 22", K, 1.6) + glint("M7 7L10.500 4.800"));
  // stained: four panes that broke out of the window
  [["M4 3L21 7L15 21L3 15Z", "#FF4F93", "#D92E73", "M21 7L15 21L10 18Z", "M7 7L9.500 11"], ["M12 1L22 14L9 22L3 10Z", "#2D7BFF", "#1557D6", "M22 14L9 22L13 12Z", "M9 9L12 5.500"], ["M3 6L14 2L21 12L18 21L5 18Z", "#FFC21A", "#E09A00", "M21 12L18 21L5 18Z", "M6.500 8L11 6"], ["M2 5L22 3L12 22Z", "#17B26A", "#0B8A4E", "M22 3L12 22L13 9Z", "M7 7H11"]].forEach(([d, c, dark, s, g], i) => sticker("glass" + (i + 1), d, c, P(s, dark) + glint(g)));
  // harlequin: diamonds
  [["#FF4F93", "#D92E73"], ["#FFC21A", "#E09A00"], ["#7CC8FF", "#2D7BFF"]].forEach(([c, dark], i) => sticker("dia" + (i + 1), "M12 0L20.500 12L12 24L3.500 12Z", c, P("M12 0L20.500 12L12 24Z", dark) + glint("M8 10.500L10.500 7")));
  // neon: bits of lit tube
  [["M12 20.500L4 12C0 6.500 7.500 1 12 7C16.500 1 24 6.500 20 12Z", "#FF2FB9"], ["M2 14C5 7 9 7 12 12S19 17 22 10", "#22D3FF"], [move(star(11.5, .52), 12, 13), "#7DFF4A"]].forEach(([d, c], i) => bits.push(`<symbol id="b-s-tube${i + 1}" viewBox="0 0 24 24" overflow="visible" stroke-linejoin="round" stroke-linecap="round">${line(d, K, 12.4) + line(d, W, 10.6) + line(d, K, 8.4) + line(d, c, 4.8) + line(d, W, 1.5)}</symbol>`));
  // aurora: a white star and one cut from the foil
  const st = move(star(12, .52), 12, 12.8);
  sticker("wstar", st, W, P("M12 .8L15.700 7.800L23.400 9.100L18 14.800L19 22.500L12 19Z", "#BFEFFF"));
  sticker("hstar", st, HOLO, glint("M9 9.500L11 6"));
  // tiger: three claw marks, black in a white tear, and the same in orange
  const slash = (x, y) => `M${x} ${y}C${x + 4.6} ${y + 7} ${x + 1.6} ${y + 15} ${x - 6} ${y + 22}C${x - 4.6} ${y + 15} ${x - 5.2} ${y + 7} ${x} ${y}Z`, claws = slash(7, 2) + slash(15, 0) + slash(23, 1);
  bits.push(`<symbol id="b-s-claw" viewBox="0 0 24 24" overflow="visible" stroke-linejoin="round">${P(claws, K, s2(7.6)) + P(claws, W, `stroke="${W}" stroke-width="5.4"`) + P(claws, "#FF8A1F", s2(1.7))}</symbol>`);
  // bone, bamboo leaf, planet, gold
  const bn = `translate(12 12) rotate(-38)`, bd = bone(13, 4.6);
  bits.push(`<symbol id="b-s-bone" viewBox="0 0 24 24" overflow="visible" stroke-linejoin="round" stroke-linecap="round"><g transform="${bn}">${P(bd, K, s2(7.2)) + P(bd, W, `stroke="${W}" stroke-width="5.800"`) + P(bd, W, s2(2.4)) + P("M-5 1H5.500V3H-5Z", "#D9D3E6") + line("M-9 -3.500L-7.500 -5", "#BFEFFF", 2)}</g></symbol>`);
  const lf = "M2 22C0 12 7 3 22 2C23 15 14 24 2 22Z";
  [["#2FC47A", "#0B8A4E"], [HOLO, ""]].forEach(([c, dark], i) => sticker("bleaf" + (i + 1), lf, c, (dark ? P("M2 22C0 12 7 3 22 2Z", "#5FD98F") + P("M22 2C23 15 14 24 2 22Z", dark) : "") + line("M2 22L15 9", K, 1.8)));
  const ring = "M1.500 17C-3 24 27 11 22.500 6.500";
  bits.push(`<symbol id="b-s-planet" viewBox="0 0 24 24" overflow="visible" stroke-linecap="round"><circle cx="12" cy="12" r="8.500" fill="${K}" stroke="${K}" stroke-width="6.500"/>${line(ring, K, 9.6)}<circle cx="12" cy="12" r="8.500" fill="${W}" stroke="${W}" stroke-width="5"/>${line(ring, W, 8)}<circle cx="12" cy="12" r="8" fill="#FF9A2E" ${s2(2)}/>${P("M17.700 6.300A8 8 0 0 1 6.300 17.700C13 18 18 13 17.700 6.300Z", "#E2660A") + line("M7 9L9.500 6.500", W, 2) + line(ring, K, 5.4) + line(ring, "#FFE27A", 2.6)}</symbol>`);
  sticker("gold1", "M3 9L13 2L22 10L15 21L5 19Z", "#FFC21A", P("M3 9L13 2L12 11Z", "#FFF3B8") + P("M22 10L15 21L5 19L12 11Z", "#E09A00") + line("M3 9L12 11L22 10M13 2L12 11L15 21", K, 1.5));
  sticker("gold2", move(crown(9, 7), 12, 11), GOLD, line("M4.500 15.500H19.500", K, 1.8) + `<circle cx="12" cy="11" r="1.900" fill="#FF4F93" ${s2(1.4)}/>`);

  // the shared twinkle: takes the fill of whoever uses it
  cut("ph-spark", `<path d="${spark(10)}" ${s2(2.6)}/>`);
  // tiger: one long tear with ragged lips, standing up in a 26 x 124 box
  const tear = (() => {
    const rag = [0, 1, -.7, 1.5, -.2, -1, 1.7, .1, 1, -1.2, 1.4, -.4, 1, -.8, .6, 0], half = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), .8), bow = (y) => 15 - 6.5 * Math.sin(Math.PI * (y - 2) / 120);
    const side = (w, k, trim, dir, off) => rag.map((_, i) => { const u = i / (rag.length - 1), y = 2 + trim + u * (120 - 2 * trim); return [bow(y) + dir * half(u) * (w + rag[(i * 7 + off) % 16] * k), y]; });
    const shape = (w, k, trim, c) => P(poly([...side(w, k, trim, -1, 0), ...side(w, k, trim, 1, 5).reverse()]), c);
    return shape(11.4, 1.5, 0, K) + shape(8.6, 1.5, 6, W) + shape(5.6, 1.1, 13, K) + shape(3.7, 1, 19, "#FF8A1F");
  })();
  cut("ph-tear", tear);
  // onyx: the slab in four lumps, split along one crack
  { const c = [35, 45], ray = { a: [[27, 27], [33, 15], [24, -4]], b: [[49, 40], [55, 28], [71, 24]], c: [[42, 60], [36, 72], [45, 96]], d: [[20, 52], [12, 47], [-5, 58]] };
    const lump = (r1, r2, out, facet) => { const d = poly([c, ...r1, ...out, ...[...r2].reverse()]), crackLine = "M" + [...[...r1].reverse(), c, ...r2].map((p) => p.join(" ")).join("L"); return line(d, K, 9) + line(d, W, 7) + P(d, "#2B2433") + P(poly(facet), "#4A3F5C") + line(crackLine, "#8CF5FF", 5) + line(crackLine, W, 2.2) + line(d, K, 3.4); };
    cut("ph-rock-1", lump(ray.d, ray.a, [[-3, 12], [5, -3]], [[-3, 12], [5, -3], [24, -4], [27, 14], [6, 28]]));
    cut("ph-rock-2", lump(ray.a, ray.b, [[58, -4], [69, 6]], [[24, -4], [58, -4], [50, 12], [33, 15]]));
    cut("ph-rock-3", lump(ray.b, ray.c, [[70, 82], [60, 95]], [[71, 24], [70, 82], [58, 66], [55, 34]]));
    cut("ph-rock-4", lump(ray.c, ray.d, [[8, 95], [-4, 84]], [[-5, 58], [-4, 84], [8, 95], [16, 74]])); }
  // harlequin: a paper streamer
  cut("ph-ribbon", ((d) => line(d, K, 9.5) + line(d, "#FFC21A", 5) )("M5 44C-3 34 18 32 10 22S20 12 14 3"));
  // neon: the big bolt, out and lit
  { const d = "M40 -20L6 50H31L20 112L62 32H35L58 -20Z";
    cut("ph-bolt-0", line(d, K, 12) + line(d, "#8E2474", 6.4));
    cut("ph-bolt-1", line(d, "#FF9BE6", 24, 'opacity=".55"') + line(d, K, 12) + line(d, "#FF2FB9", 7) + line(d, W, 2.6)); }
  // aurora: a foil ribbon, 200 long
  cut("ph-band", ((d) => line(d, K, 47) + line(d, W, 39) + line(d, "url(#b-holo)", 27))("M-10 66C16 8 58 -4 92 40S158 104 210 26"));
  // bone: the heap of earth it jumps out of, and a clod
  cut("ph-heap", P("M-6 92C-4 80 6 82 10 76C16 68 26 74 32 70C40 66 48 70 52 76C60 76 70 82 72 92Z", "#8A4B28", s2(3.4)) + P("M14 92C16 84 26 84 32 82C40 80 50 84 54 92Z", "#6B3619") + line("M4 86L8 84M58 82L62 85", "#C98A5C", 2.6));
  cut("ph-clod", P("M-6 -2L-1 -6L6 -3L5 4L-2 6L-7 3Z", "#8A4B28", s2(2.8)));
  // a white sticker edge for the panda and the crown when they leave the card
  const rim = (id, d) => cut(id, line(d, K, 9.5) + P(d, W, `stroke="${W}" stroke-width="6"`));
  rim("ph-panda", "M16 56C16 44 24 40 33 40C42 40 50 44 50 56C50 68 43 73 33 73C23 73 16 68 16 56ZM14.500 44a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0 -13 0M38.500 44a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0 -13 0");
  rim("ph-crown", "M15 54L12.800 31L24 40L33 24L42 40L53.200 31L51 54V60H15ZM18 49L20 35C20 21 46 21 46 35L48 49Z");
  // nebula: the shooting star, flying to the lower left
  cut("ph-comet", [["M8 -6L96 -46", "#FF4F93", 9], ["M10 0L122 -52", W, 9], ["M10 8L104 -32", "#22D3FF", 9]].map(([d, c, w]) => line(d, K, w + 5) + line(d, c, w)).join("") + at(0, 0, -14, P(star(22, .52), "#FFD400", s2(4)) + P("M0 -22L6.700 -9.300L20.900 -6.800L10.900 3.500L12.900 17.800L0 11.400Z", "#F2A900") + line(star(22, .52), K, 4) + line("M-9 -5L-5.500 -11", W, 3)));
}

/* ---------- achievements and events: marks and stickers (art/pattern-fx-old.js) ---------- */
{ const glint = (d, w = 2) => line(d, W, w), cir = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
  // a sticker of several shapes: rim is all of them in one path, body the drawing itself
  const stick = (name, rim, body, t = "") => bits.push(`<symbol id="b-s-${name}" viewBox="0 0 24 24" overflow="visible" stroke-linejoin="round" stroke-linecap="round">${t ? `<g transform="${t}">` : ""}${line(rim, K, 7.2, 'transform="translate(1 1)"')}${P(rim, K, s2(7.2))}${P(rim, W, `stroke="${W}" stroke-width="5.800"`)}${body}${t ? "</g>" : ""}</symbol>`);
  const rim = (id, d) => cut(id, line(d, K, 9.5) + P(d, W, `stroke="${W}" stroke-width="6"`)), SS = s2(2.2);

  // diagonal: the plane in white and in green, and one dash of its trail
  { const m = (d) => move(d, -4.7, -10.9, .52), hull = m("M54 22L10 42L27 50L29 66L36 55L48 62Z");
    [[W, "#8FD8F5"], ["#2FC47A", "#0B8A4E"]].forEach(([c, dark], i) => sticker("diagonal" + (i + 1), hull, c, P(m("M54 22L27 50L29 66L36 55Z"), dark) + line(m("M27 50L54 22L36 55"), K, 1.8) + (i ? glint(m("M33 34L22 40"), 1.8) : "")));
    cut("ph-diagonal", line("M-4 0H4", K, 7) + line("M-4 0H4", W, 3.6)); }

  // ripple: the duck in its puddle, a tub boat
  { rim("ph-ripple-1", `M15 53C14 66 23 72 34 72C47 72 55 63 54 47C50 52 44 53 38 50Z${cir(27, 39, 12)}M17 38C11 37 7 40 7 44C11 47 17 47 20 44Z`);
    const e = (rx, c, w) => `<ellipse rx="${rx}" ry="${f1(rx * .4)}" fill="${c}" ${s2(w)}/>`;
    cut("ph-ripple-2", `<ellipse rx="56" ry="22.400" fill="${W}" stroke="${K}" stroke-width="3"/>` + e(52, "#5CC4FF", 3) + e(38, "#BFEFFF", 3) + e(24, "#5CC4FF", 3) + line("M-43 -4C-40 -10 -34 -13 -28 -14", W, 3));
    stick("ripple1", `M3.500 13C3 19.500 7.500 23 13 23C19.500 23 23.500 18 22.500 9.500C21 12 17.500 13 15 11.500Z${cir(9.5, 7, 6)}M4 6.500C1 6 -1 7.500 -1 9.500C1 11 4 11 5.500 9.500Z`,
      P("M3.500 13C3 19.500 7.500 23 13 23C19.500 23 23.500 18 22.500 9.500C21 12 17.500 13 15 11.500Z", "#FFD400", SS) + P("M21.400 13C20.500 18.500 16 21.500 9 21.400C16 24 22.500 20 21.400 13Z", "#F2A900") + `<circle cx="9.500" cy="7" r="6" fill="#FFD400" ${SS}/>` + P("M4 6.500C1 6 -1 7.500 -1 9.500C1 11 4 11 5.500 9.500Z", "#FF7A1A", s2(1.8)) + `<circle cx="8.300" cy="5.600" r="1.400" fill="${K}"/>` + line("M13 15.500C14.500 18 17.500 17.500 18 15", K, 1.7) + glint("M11 2.900L12.600 4.200", 1.7));
    { const hl = "M.5 13.500H23.500L20 22.500H4Z", cb = "M5 13.500V6.500H15V13.500Z", fu = "M8 6.500V.5H12.500V6.500Z";
      stick("ripple2", hl + cb + fu, P(fu, "#FF4F93", SS) + P(cb, W, SS) + `<circle cx="10" cy="10" r="1.900" fill="#5CC4FF" ${s2(1.6)}/>` + P(hl, "#FF7A1A") + P("M23.500 13.500L20 22.500H12L16 13.500Z", "#D9540A") + line("M2.500 17.500H21.500", W, 2) + line(hl, K, 2.2)); } }

  // scale: the lips by themselves, a scale, a bubble
  { const L = "M24 31C24 26 30 25 33 28C36 25 42 26 42 31C42 36 36 37.500 33 35.500C30 37.500 24 36 24 31Z", sm = "M26 31C30 32.500 36 32.500 40 31", dk = "M42 31C42 36 36 37.500 33 35.500C30 37.500 24 36 24 31C28 34.500 38 34.500 42 31Z", big = (d) => move(d, -99, -67, 4), small = (d) => move(d, -27.6, -25.4, 1.2);
    cut("ph-scale", line(big(L), K, 12) + P(big(L), W, `stroke="${W}" stroke-width="8"`) + P(big(L), "#FF6F91") + P(big(dk), "#D92E63") + line(big(L), K, 3.4) + line(big(sm), K, 4.2) + glint("M8 46C10 42 14 40 19 41M46 42L53 44", 4.4));
    { const fish = "M1 12C3 5 9 3 13.500 4.500C16.500 5.500 18 8 19 10L24.500 5V19L19 14C18 16 16.500 18.500 13.500 19.500C9 21 3 19 1 12Z";
      sticker("scale1", fish, "#1FC7B6", P("M24.500 5V19L18.500 13.500V10.500Z", "#FFC21A") + P("M19 14C18 16 16.500 18.500 13.500 19.500C11 20.300 8 20 5.500 18.500C11 18.500 16 16 18.500 12Z", "#0FA396") + P("M1 12C3 5 8 3.300 11 4C13 9 13 15 11 20C7 20.300 3 18 1 12Z", "#FFE27A") + line("M11 4C13 9 13 15 11 20M15 9C16.500 10.500 16.500 13.500 15 15M18.800 10V14", K, 1.7) + `<circle cx="7.300" cy="9" r="2.700" fill="${W}" ${s2(1.6)}/><circle cx="6.900" cy="9.300" r="1.100" fill="${K}"/>` + P("M1 12C0 10.500 -1.500 11 -1 12.500C-2 14 .5 16 2.300 15C4.500 15.500 5 13 3.500 12.500C3.500 11 1.500 10.800 1 12Z", "#FF6F91", s2(1.5))); }
    sticker("scale2", small(L), "#FF6F91", P(small(dk), "#D92E63") + line(small(sm), K, 1.8) + glint("M5.500 9.500L8 8"));
    sticker("scale3", cir(12, 12, 9.5), "#BFEFFF", P("M20.200 7.200A9.500 9.500 0 0 1 7.200 20.200C15 20 20 15 20.200 7.200Z", "#5CC4FF") + glint("M6 11C6.500 8.500 8 7 10 6.300") + `<circle cx="15.500" cy="15.500" r="1.200" fill="${W}"/>`); }

  // honeycomb: two cells and the owner
  { const hex = (r, x = 12, y = 12) => poly([0, 1, 2, 3, 4, 5].map((i) => pt(x, y, r, 30 + 60 * i)));
    sticker("honeycomb1", hex(12), "#FFC21A", P("M22.390 6V18L12 24L1.610 18L18 14Z", "#F2A900") + line(hex(7.4), "#FFE98A", 1.8) + glint("M5.500 9.500L9 6"));
    sticker("honeycomb2", hex(12), "#FF9A2E", P("M22.390 6V18L12 24L1.610 18L18 14Z", "#E2660A") + P("M1.610 6L12 0L22.390 6V9C20 13 17.500 9 16 11.500C14.500 17 11.500 16.500 11 12C10 8.500 7 13 5.500 10.500C4 9 2.500 10.500 1.610 9.500Z", "#FFD400", s2(1.8)) + glint("M6 6.500L9.500 4.500"));
    stick("honeycomb3", `M2 14C2 9 7 7.500 12 7.500C18 7.500 22 10 22 14.500C22 19 18 21.500 12 21.500C6 21.500 2 19 2 14Z${cir(10, 5.4, 4.4)}${cir(17, 5, 4)}`,
      `<circle cx="17" cy="5" r="4" fill="#BFEFFF" ${s2(1.9)}/><circle cx="10" cy="5.400" r="4.400" fill="${W}" ${s2(1.9)}/>` + P("M2 14C2 9 7 7.500 12 7.500C18 7.500 22 10 22 14.500C22 19 18 21.500 12 21.500C6 21.500 2 19 2 14Z", "#FFD400") + P("M10.500 7.500H14.500V21.500H10.500ZM17.500 8.500L20.800 10.500V18.500L17.500 20.500Z", K) + line("M2 14C2 9 7 7.500 12 7.500C18 7.500 22 10 22 14.500C22 19 18 21.500 12 21.500C6 21.500 2 19 2 14Z", K, 2.2) + `<circle cx="6.300" cy="13" r="1.500" fill="${K}"/>` + line("M4.500 16.800C5.500 18 7.200 18 8 16.800", K, 1.5)); }

  // cosmic: a bed of cloud, the moon leaves the card, its cap
  { const bed = "M-6 96C-20 96 -24 80 -12 76C-14 62 6 56 14 66C20 54 42 52 48 64C56 56 74 60 74 72C90 74 88 96 72 96Z";
    cut("ph-cosmic-1", line(bed, K, 10.5) + P(bed, W, `stroke="${W}" stroke-width="7"`) + P("M74 72C90 74 88 96 72 96H-6C-14 96 -19 91 -19 86C0 92 56 92 74 72Z", "#BFEFFF") + line(bed, K, 3) + line("M8 78C10 73 16 71 20 74M44 76C46 72 52 71 55 74", "#8FD8F5", 3));
    rim("ph-cosmic-2", `M44 15A29 29 0 1 0 60 58A24 24 0 0 1 44 15ZM44 15C34 8 20 10 13 24C22 20 32 22 38 28C38 22 40 18 44 15Z`);
    rim("ph-cosmic-3", `M44 15C49 12 55 16 56 24C52 20 47 20 44 22Z${cir(56.5, 27, 4)}`);
    const mn = "M15 1.500A11 11 0 1 0 22 18A9.500 9.500 0 0 1 15 1.500Z";
    sticker("cosmic1", mn, "#FFE27A", P("M22 18A11 11 0 0 1 2.300 15C8 20 16 21 22 18Z", "#FFC21A") + line("M4.500 11C5.500 12.500 7.500 12.500 8.500 11", K, 1.7) + line("M8.500 16C10 17 11.500 16.500 12.300 15.300", K, 1.6) + `<circle cx="5.300" cy="14.300" r="1.300" fill="#FF9A5C"/>`);
    const cp = "M2.500 17C2 8 8 1.500 15 3C20 4 22 8.500 21.500 14C19 10.500 17.500 10 16 10.500C17 12.500 17.500 15 17.500 17Z", bd = "M2 15.500H18A2.500 2.500 0 0 1 18 21H2A2.500 2.500 0 0 1 2 15.500Z";
    stick("cosmic2", cp + bd + cir(21.5, 15.5, 3), P(cp, "#FF4F93", SS) + P("M15.500 3.200C20 4 22 8.500 21.500 14C19 10.500 17.500 10 16 10.500C15 8 14 5.500 15.500 3.200Z", "#D92E73") + line("M6 13.500C6.500 9.500 8.500 6.500 11.500 5M11 14C11 11 12 8.500 13.800 7", "#FFE27A", 2.2) + P(cp, "none", SS) + P(bd, "#8B5BFF", SS) + line("M4 18.200H10", "#C9B2FF", 1.8) + `<circle cx="21.500" cy="15.500" r="3" fill="${W}" ${SS}/>`); }

  // hologram: the projector's light, the cube and a pyramid
  { const v = [0, 1, 2, 3, 4, 5].map((i) => pt(12, 12, 11.5, -90 + 60 * i)), hx = poly(v);
    cut("ph-hologram-1", P("M14 88L-14 14H80L52 88Z", "#6FD3F2", 'opacity=".45"') + P("M24 88L12 14H54L42 88Z", "#D6FBFF", 'opacity=".6"'));
    rim("ph-hologram-2", poly([0, 1, 2, 3, 4, 5].map((i) => pt(33, 38, 20, -90 + 60 * i))));
    rim("ph-hologram-3", "M9 77C9 68 57 68 57 77V82C57 90 9 90 9 82Z");
    sticker("hologram1", hx, "#BFEFFF", P(poly([v[0], v[1], [12, 12], v[5]]), W) + P(poly([v[1], v[2], v[3], [12, 12]]), "#7CC8FF") + line(`M${v[5].join(" ")}L12 12L${v[1].join(" ")}M12 12V23.500`, K, 1.9) + line("M4.500 9.800V14.500", "#FF4F93", 2) + line("M19.500 9.800V14.500", "#2D7BFF", 2));
    sticker("hologram2", "M12 .5L23 17.500L11 23.500L1 17Z", "#FF8AD1", P("M12 .5L23 17.500L11 23.500Z", "#C93AA0") + line("M12 .5L11 23.500", K, 1.9) + glint("M6.500 14L9 9.500")); }

  // fireworks: three rings that open one after the other, a rocket, a ball of light
  { const inked = (d, c) => P(d, c, `stroke="${K}" stroke-width="5.200"`) + P(d, c), rim2 = (d) => P(d, K, `stroke="${K}" stroke-width="10.400"`) + P(d, W, `stroke="${W}" stroke-width="8.200"`), put = (r, n, o, shape) => [...Array(n)].map((_, i) => { const [x, y] = pt(0, 0, r, o + i * 360 / n); return shape(x, y, i); }).join("");
    const st = (q) => (x, y) => move(star(q, .54), x, y), dot = (q, k = 1) => (x, y, i) => cir(x, y, i % 2 ? q * k : q);
    const A = put(52, 14, 0, dot(6, .62)), B = put(34, 7, 12, st(8.5)), C = put(17.5, 7, 30, dot(4)), D = move(star(9.5, .54), 0, 0);
    cut("ph-fireworks-1", rim2(A) + inked(A, "#FF4F93")); cut("ph-fireworks-2", rim2(B) + inked(B, "#FFD400")); cut("ph-fireworks-3", rim2(C) + inked(C, "#3FD98F") + inked(D, W));
    const bd = "M12 -1C17.500 3 17.500 11 16.500 17H7.500C6.500 11 6.500 3 12 -1Z", fn = "M7.200 11L2.500 18.500L7.500 17.500ZM16.800 11L21.500 18.500L16.500 17.500Z", fl = "M9.500 18.500H14.500L12 25Z";
    stick("fireworks1", bd + fn + fl, P(fl, "#FFC21A", s2(1.8)) + P(fn, "#2D7BFF", s2(1.8)) + P(bd, W) + P("M12 -1C15 1 16.500 4 17 7H7C7.500 4 9 1 12 -1Z", "#FF3B30") + line("M7 7H17", K, 1.8) + line(bd, K, 2.2) + `<circle cx="12" cy="11.500" r="2.100" fill="#7CC8FF" ${s2(1.6)}/>`, "rotate(20 12 12)");
    const at0 = (r, n, q, o) => [...Array(n)].map((_, i) => [...pt(12, 12, r, o + i * 360 / n), q]);
    sticker("fireworks2", cir(12, 12, 11.5), "#3A2C9C", dots(at0(8.2, 10, 1.5, 0), "#FF8AD1") + dots(at0(4.3, 6, 1.4, 15), "#FFD400") + dots([[12, 12, 1.6]], W)); }

  // framecut: a bubble with nothing to say, a bang, a bolt
  { const jag = (r, k, n) => poly([...Array(n * 2)].map((_, i) => pt(12, 12, (i % 2 ? r * k : r) * (i % 4 ? 1 : .86), -80 + i * 180 / n)));
    sticker("framecut1", "M1.500 2.500H22.500V16.500H13L6.500 22.500V16.500H1.500Z", W, P("M22.500 2.500V16.500H13L11.500 18V14H19V2.500Z", "#DAD3E8") + dots([[7, 9.5, 1.7], [12, 9.5, 1.7], [17, 9.5, 1.7]], K));
    sticker("framecut2", jag(13, .64, 9), "#FFD400", P(jag(6.2, .6, 8), W, s2(1.7)));
    sticker("framecut3", "M14 -1L3 13H10.500L7 25L21 9.500H13.500L18 -1Z", "#5CC4FF", P("M18 -1L13.500 9.500H21L7 25L12 11.500Z", "#2D7BFF") + glint("M8 10L11.500 5.500")); }

  // sakura: a whole blossom and a petal
  { const bl = move(cherry(33), 33, 46);
    cut("ph-sakura", line(bl, K, 10.5) + P(bl, W, `stroke="${W}" stroke-width="7"`) + P(bl, "#FFF0F6") + [...Array(5)].map((_, i) => at(33, 46, i * 72, P("M0 -4C4 -10 6 -16 5.500 -22C3 -18 -3 -18 -5.500 -22C-6 -16 -4 -10 0 -4Z", "#FFB3D1"))).join("") + line(bl, K, 3) + dots([...Array(5)].map((_, i) => [...pt(33, 46, 17, -54 + i * 72), 1.9]), "#FF4F93") + [...Array(5)].map((_, i) => { const [x, y] = pt(33, 46, 14.500, -54 + i * 72), [a, b] = pt(33, 46, 7, -54 + i * 72); return line(`M${a} ${b}L${x} ${y}`, "#FF4F93", 1.8); }).join("") + `<circle cx="33" cy="46" r="6.500" fill="#FFC21A" ${s2(2.8)}/>` + line("M31 44.500L33 43", W, 2)); }
  sticker("sakura1", move(cherry(12.5), 12, 12), "#FFF0F6", dots([...Array(5)].map((_, i) => [...pt(12, 12, 5.6, -90 + i * 72), 1.2]), "#FF4F93") + `<circle cx="12" cy="12" r="2.700" fill="#FFC21A" ${s2(1.6)}/>`, 1.9);
  sticker("sakura2", move(petal(10.5), 12, 12), "#FFB3D1", P(move("M0 10.500C9.980 3.150 7.350 -7.350 2.630 -10.500L0 -6.510Z", 12, 12), "#FF8AB8") + glint("M7.500 9L8.500 5.500"));

  // snowflake: a snowball, what is left of it, a flake and a small snowman
  { const arm = (cx, cy, k) => ([a, l, r]) => { const [x, y] = pt(cx, cy, l * k, a), [ux, uy] = pt(0, 0, 1, a + 90), p = r * .95 * k, q = r * .6 * k; return poly([[cx + ux * p, cy + uy * p], [x + ux * q, y + uy * q], [x - ux * q, y - uy * q], [cx - ux * p, cy - uy * p]]) + cir(x, y, r * k); };
    const arms0 = [[-92, 44, 8], [-55, 38, 11], [-14, 52, 8], [18, 41, 11], [56, 50, 8], [92, 40, 11], [126, 53, 7], [163, 40, 11], [201, 50, 8], [236, 40, 10]], splat = (cx, cy, k) => cir(cx, cy, 33 * k) + arms0.map(arm(cx, cy, k)).join(""), sp = splat(33, 46, 1) + cir(82, 12, 5) + cir(-18, 82, 4.5) + cir(-20, 14, 3.5);
    cut("ph-snowflake-1", P(sp, K, s2(11)) + P(sp, W, `stroke="${W}" stroke-width="8"`) + P(sp, K, s2(5)) + P(sp, "#A9E4FF") + P(splat(30.500, 42.500, .88) + cir(81, 11, 3.6), W) + line("M22 36C24 32 28 30 32 30M44 58C41 61 37 62 33 62", "#A9E4FF", 3.4));
    cut("ph-snowflake-2", `<circle cx="33" cy="46" r="21" fill="${W}" stroke="${K}" stroke-width="10.500"/><circle cx="33" cy="46" r="21" fill="${W}" stroke="${W}" stroke-width="7"/>` + P("M51 35A21 21 0 0 1 20 62.500C38 62 50 52 51 35Z", "#8FD8F5") + `<circle cx="33" cy="46" r="21" fill="none" ${s2(3)}/>` + line("M20 42C21 36 25 32 30 31M36 54L40 52M28 52L30 53", "#BFEFFF", 3.4));
    const fk = flake(10.5, 1), arms = fk + [0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = pt(0, 0, 6.3, -90 + i * 60), [a, b] = pt(x, y, 3.6, -90 + i * 60 + 55), [c, d] = pt(x, y, 3.6, -90 + i * 60 - 55); return `M${a} ${b}L${x} ${y}L${c} ${d}`; }).join("");
    bits.push(`<symbol id="b-s-snowflake1" viewBox="-12 -12 24 24" overflow="visible" stroke-linejoin="round" stroke-linecap="round">${line(arms, K, 10.4) + line(arms, W, 8.8) + line(arms, K, 5.8) + line(arms, "#7CD3FF", 3)}<circle r="2.200" fill="${W}"/></symbol>`);
    stick("snowflake2", cir(12, 16.5, 7.5) + cir(12, 6, 6), `<circle cx="12" cy="16.500" r="7.500" fill="${W}" ${SS}/>` + P("M18.500 13.500A7.500 7.500 0 0 1 7.500 22C13 22 18 19 18.500 13.500Z", "#BFEFFF") + `<circle cx="12" cy="6" r="6" fill="${W}" ${SS}/>` + P("M6.500 10H17.500V13H15.500V17.500H12.500V13H6.500Z", "#FF3B30", s2(1.8)) + dots([[9.6, 4.6, 1.2], [14, 4.6, 1.2]], K) + P("M11.500 6.500L17.500 7.800L11.500 8.800Z", "#FF9A2E", s2(1.3))); }

  // pawprint: the print it leaves, the paw off the card, two paws
  { const [pad, toes] = pawPads(30), all = pad + toes.map(([x, y, r]) => cir(x, y, r)).join("");
    cut("ph-pawprint-1", line(all, K, 10.5) + P(all, W, `stroke="${W}" stroke-width="7"`) + P(all, "#8A4B28", s2(3)) + line("M-9 6C-7 3 -4 1.500 -1 1.500", "#C98A5C", 3.4));
    cut("ph-pawprint-2", at(4, 2, 0, ((d) => line(d, K, 9.5) + P(d, W, `stroke="${W}" stroke-width="6"`))("M20 96C20 78 21 66 19 60C15 48 22 40 33 40C44 40 51 48 47 60C45 66 46 78 46 96Z"), 1.02));
    const [p2, t2] = pawPads(10.4), a2 = p2 + t2.map(([x, y, r]) => cir(x, y, r)).join("");
    bits.push(`<symbol id="b-s-pawprint1" viewBox="-12 -12 24 24" overflow="visible" stroke-linejoin="round">${P(a2, K, s2(7.2)) + P(a2, W, `stroke="${W}" stroke-width="5.400"`) + P(a2, "#A5613A", s2(1.8))}</symbol>`);
    const fur = "M3 13C.500 6 5 .500 12 .500C19 .500 23.500 6 21 13C20 18 20.500 20 20.500 23.500H3.500C3.500 20 4 18 3 13Z", [p3, t3] = pawPads(6);
    sticker("pawprint2", fur, "#3B3148", P("M21 13C20 18 20.500 20 20.500 23.500H13C17 20 18 12 16.500 1.500C21 3.500 23 8 21 13Z", "#241C31") + at(12, 10.8, 0, `<g fill="#FF8AB8">${P(p3, "#FF8AB8")}${dots(t3)}</g>`)); }

  // barcode: the zebra off the card, its head, a price tag
  { const head = "M22 46C22 38 27 34 33 34C39 34 44 38 44 46C44 56 41 62 41 68C41 76 38 80 33 80C28 80 25 76 25 68C25 62 22 56 22 46Z", ears = "M24 40C16 38 14 30 17 24C23 27 26 32 27 37ZM42 40C50 38 52 30 49 24C43 27 40 32 39 37Z";
    rim("ph-barcode-2", head + ears);
    cut("ph-barcode-3", line("M-14 0H80", K, 10) + line("M-14 0H80", W, 7) + line("M-14 0H80", "#FF3B30", 4.4));
    const h2 = "M5 9.500C5 4.500 8 2 12 2C16 2 19 4.500 19 9.500C19 14 17.500 16 17.500 19C17.500 23 15 24.500 12 24.500C9 24.500 6.500 23 6.500 19C6.500 16 5 14 5 9.500Z", e2 = "M6.500 6.500C2 5.500 .500 1.500 2 -2C5.500 -.500 7.500 2 8 4.500ZM17.500 6.500C22 5.500 23.500 1.500 22 -2C18.500 -.500 16.500 2 16 4.500Z";
    stick("barcode1", h2 + e2, P(e2, W, s2(2)) + P(h2, W) + P("M9.500 2.500L12 10L14.500 2.500ZM5 8.500L9 10.500L5.300 12ZM19 8.500L15 10.500L18.700 12ZM6.500 18.500C8 16.500 16 16.500 17.500 18.500C17.500 23 15 24.500 12 24.500C9 24.500 6.500 23 6.500 18.500Z", K) + line(h2, K, 2.2) + dots([[8, 13.8, 1.3], [16, 13.8, 1.3]], K) + dots([[10.2, 20.3, .9], [13.8, 20.3, .9]], W));
    sticker("barcode2", "M1 4H17L23.500 12L17 20H1Z", W, `<path d="M4 7.500V16.500M9.500 7.500V16.500" stroke="${K}" stroke-width="2.400" stroke-linecap="butt"/><path d="M6.900 7.500V16.500M12.500 7.500V16.500M15 7.500V16.500" stroke="${K}" stroke-width="1.300" stroke-linecap="butt"/><circle cx="19" cy="12" r="1.500" fill="#FF3B30" ${s2(1.3)}/>`); }
}

emit("patterns");
