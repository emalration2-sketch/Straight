// Draws the 20 name-tag borders: node tools/art/borders.mjs -> art/borders.css
// The padding selector doubles .tag-plate so that it also wins over the compact padding in ui.css.
// One SVG per border, painted by .td-a over the whole plate plus 12px above, 12px right and 4px below.
// Inside a drawing x = 0 is the plate's right edge and y = 0 .. 32 the plate, so a plate can grow to
// the left as far as the name needs while the end piece keeps its shape.

import { K, W, T, R, B, FAR, f1, pt, poly, P, line, ink, at, dot, star, spark, foil, DEFS, HOLO, GOLD, uri, NS, JOIN, used, wide, small, RECT, band, plate, ring, css, out, add, trace, px, py, inside, LW, lean, bar, light, BAR, shine, piece, TT, cut, glint, emit } from "./bd-lib.mjs";

/* ---------- basic ---------- */
add("basic", { title: "#6B6475", lvPlate: "" }, "");

/* ---------- achievements: matt plate, one drawn thing that moves a little (keyframes in the tail) ---------- */
// painted in the whole box of .td-a, so that at rest not one pixel differs from a plate drawn in one go
const still = (id, el, at, anim, body, more = "") => piece(id, el, 0, at, anim, body, { more: ";left:9px;width:auto" + more });
add("sprout", { title: "#3F6B1E", pad: 0 }, plate(RECT, "#EEFAD2", P(`M${FAR} 25.500H-60C-52 23.500 -44 27 -34 25.500S-14 24 -6 26S4 25 10 25V34H${FAR}Z`, "#A8643A"))
  + P("M-27 1.500C-25 -3.500 -8 -3.500 -6 1.500Z", "#A8643A", ink(2)));
// the sprout ducks and shoots up, its leaves flap once
still("sprout", "td-c", [-16.5, .5], "tag-sprout 4.6s infinite", line("M-16.500 -2V-5", K, 5) + line("M-16.500 -1.500V-5", "#17B26A", 2));
piece("sprout", "td-c::before", 0, [-16.5, -4], "tag-leaf 4.6s infinite", P("M-16.500 -4C-25 -2.500 -29.500 -6 -29.500 -10.700C-22 -11.500 -16.500 -9.500 -16.500 -4Z", "#5FD98F", ink(2)), { more: ";--a:1" });
piece("sprout", "td-c::after", 0, [-16.5, -4], "tag-leaf 4.6s infinite", P("M-16.500 -4C-16.500 -9.500 -11 -11.500 -3.500 -10.700C-3.500 -6 -8 -2.500 -16.500 -4Z", "#17B26A", ink(2)), { more: ";--a:-1" });

{ const fla = (x, y, kx, k) => { const q = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${f1(x + a * kx)} ${f1(y + b * k)}`); return P(q("M-12 0C-17 -13 -8 -18 -9 -28C-3 -26 0 -22 0 -18C4 -23 4 -31 1 -38C14 -30 19 -12 12 0Z"), "#FF3B30", ink(2)) + P(q("M-7 0C-10 -10 -4 -14 -4 -21C0 -18 1 -14 1 -12C4 -14 5 -18 4 -23C11 -16 12 -6 8 0Z"), "#FFD400"); };
  add("flame", { title: "#C2261B", lvPlate: "" }, plate(RECT, W, band(25.5, "#FF3B30")));
  // the flames stand behind the plate and flare up two by two
  still("flame", "td-c", [0, 0], "", "", ";z-index:-2");
  piece("flame", "td-c::before", 0, [-28, 6], "tag-blaze 3.8s infinite", fla(-44, 2, .42, .27) + fla(-11.5, 2, .42, .26));
  piece("flame", "td-c::after", 0, [-28, 6], "tag-blaze 3.8s .22s infinite", fla(-34, 2, .48, .31) + fla(-21.5, 2, .54, .333)); }

add("chrome", { title: "#3C4A5E", pad: 17 }, plate(RECT, "#F6FAFD", P(`M${FAR} 14H20V18H${FAR}Z`, "#AEBCCD") + band(18, "#D5DFEA") + P("M-34 34L-20 -2H-14L-28 34ZM-24 34L-10 -2H-8L-22 34Z", W)) + dot(-7.5, 24, 2, "#8FA0B5", 1.6));
shine("chrome", RECT, 5, { bar: bar(BAR, "#8FD0FF", .7) });
// the nut backs off a little, then screws itself tight
still("chrome", "td-c", [-3, 3.5], `tag-nut ${TT}`, P(poly([0, 1, 2, 3, 4, 5].map((i) => pt(-3, 3.5, 11.5, 12 + 60 * i))), "#C3CEDB", ink(2.2)) + P(poly([[...pt(-3, 3.5, 11.5, 12)], [...pt(-3, 3.5, 11.5, 72)], [...pt(-3, 3.5, 11.5, 132)], [-3, 3.5]]), "#8FA0B5") + line(poly([0, 1, 2, 3, 4, 5].map((i) => pt(-3, 3.5, 11.5, 12 + 60 * i))), K, 2.2) + dot(-3, 3.5, 5, K) + line("M-5 6A3.500 3.500 0 0 1 -1 0.500", "#F6FAFD", 1.4) + line("M-11 0L-8 -5", W, 2));

{ const tufts = (w, c) => line(`M-3 0H${FAR}`, c, w, 'stroke-dasharray="0 11"') + line("M-.500 11V24", c, w, 'stroke-dasharray="0 11"');
  add("mane", { halo: "#FFD25A", title: "#7A3B0A", pad: 0 }, plate(RECT, "#FFD25A", band(25.5, "#F2A93A")));
  // the lion bristles its mane and shakes it down again
  still("mane", "td-c", [0, 16], "tag-mane 4.8s infinite", `<g transform="translate(2.2 2.2)">${line("M-.500 0V24", K, 15, 'stroke-dasharray="0 11"')}</g>` + tufts(17, K) + tufts(12.4, "#FF9A2E") + line(`M-1 1H${FAR}`, "#E2660A", 6, 'stroke-dasharray="0 11"') + line("M-6.500 -3.500L-4 -5M-17.500 -3.500L-15 -5M-28.500 -3.500L-26 -5M-39.500 -3.500L-37 -5M-50.500 -3.500L-48 -5", "#FFD9A8", 1.8), ";z-index:-2"); }

add("crystal", { title: "#5A3AA0", pad: 21 }, plate(RECT, "#EFE4FF", band(25.5, "#C9A9FF"))
  + P("M-15 15H4L7 23H-18Z", "#FFC21A", ink(2.2)) + P("M-2 16H3.300L5.600 22H-1Z", "#E09A00") + dot(-5.5, 4.5, 12.5, "#8B5BFF", 2.2) + P("M4.500 -2A11.400 11.400 0 0 1 -13.500 12.600C-5 13 3 8 4.500 -2Z", "#6A3BE0"));
// the mist rolls in the glass, the star in it turns over
still("crystal", "td-b", [-5.5, 4.5], "tag-mist 4.8s infinite", P("M-16.500 6C-12 2 -9 10 -4 7S2 6 5 8C2 14.500 -4 16.500 -9 15.300C-13 14 -16 11 -16.500 6Z", "#FF6FB0"));
still("crystal", "td-c", [-5.5, 4.5], "", line("M-14 .5L-11 -4", W, 2.4) + dot(-5.5, 4.5, 12.5, "none", 2.2));
piece("crystal", "td-c::after", 0, [-4.5, 3.5], "tag-omen 4.8s infinite", at(-4.5, 3.5, 8, P(star(5.6), "#FFD400", ink(1.7))));

add("trophy", { text: W, title: "#FFE27A", pad: 25 }, plate(RECT, "#0A7A45", band(25.5, "#075C33")));
// the cup is held up left and right over its foot, a glint jumps off the rim
still("trophy", "td-b", [-5, 17], "tag-cup 4.8s infinite", line("M-14 -5H-19C-19 2 -16 4 -12 4M4 -5H9C9 2 6 4 2 4", K, 5.4) + line("M-14 -5H-19C-19 2 -16 4 -12 4M4 -5H9C9 2 6 4 2 4", "#FFC21A", 1.8)
  + P("M-9 9H-1V17H-9Z", "#E09A00", ink(2)) + P("M-15 -10H5V-1C5 7 0 11.500 -5 11.500S-15 7 -15 -1Z", "#FFD400", ink(2.2)) + P("M1 -9H4V-1C4 6 0 10.300 -5 10.400C-1 8 1 3 1 -9Z", "#F2A900") + at(-5.5, 0, 0, P(star(4.8), W, ink(1.5))) + line("M-12 -6.500V-3", W, 2));
still("trophy", "td-c", [-5, 20], "", P("M-13 16.500H3V23H-13Z", "#FF3B30", ink(2.2)));
piece("trophy", "td-c::after", 0, [4.5, -7], "tag-rim 4.8s infinite", glint(4.5, -7, 6.2), { more: ";opacity:0" });

/* ---------- 레전드 grade: gold foil and a sun with short round flames ---------- */
{ const tongue = P("M-3.800 1C-5 -2.500 -2.500 -3.500 -.500 -6.500C2.500 -5 5 -2 3.800 1Z", GOLD, `${ink(1.9)} id="t"`), turn = (a, k) => { const [x, y] = pt(-5, 4.5, 8.4, a); return `transform="translate(${x} ${y}) rotate(${a + 90})${k !== 1 ? ` scale(${k})` : ""}"`; };
  add("legend", { halo: "#B8321A", text: "#FFF3B8", title: "#FFD86B", lvPlate: "#FFF3B8", pad: 23 }, plate(RECT, "#B8321A", P("M-20 34C-34 24 -50 20 -90 22V40H-10Z", "#98240F"), GOLD));
  shine("legend", RECT, 4.2, { bar: bar(BAR, "#FFF8D8") });
  // the flames repeat every quarter turn, so a quarter turn ends as it began
  piece("legend", "td-c", 42, [0, 0], "");
  piece("legend", "td-c::before", 0, [-5, 4.5], `tag-rays ${TT}`, `<defs>${tongue}</defs>` + [...Array(8)].map((_, i) => `<use href="#t" ${turn(i * 45 + 12, i % 2 ? .86 : 1)}/>`).join(""));
  piece("legend", "td-c::after", 0, [-5, 4.5], `tag-nod ${TT}`, dot(-5, 4.5, 8.8, "#FFD400", 2.1) + P("M2.300 .5A8 8 0 0 1 -9 11C-3 11 2 6.500 2.300 .5Z", "#F2A900") + line("M-10 3.500C-9.200 2.200 -7.800 2.200 -7 3.500M-3 3.500C-2.200 2.200 -.800 2.200 0 3.500", K, 1.6) + line("M-8 7C-6.500 9 -3.500 9 -2 7", K, 1.6) + dot(-10.4, 6, 1.1, "#FF7A5C") + dot(.4, 6, 1.1, "#FF7A5C")); }

/* ---------- shop: the plate itself changes shape and carries hologram ---------- */
{ const d = `M${FAR} 1.250H-16.450A17 17 0 1 1 -16.450 30.750H${FAR}Z`;
  add("owlmoon", { pull: 1.6, halo: "#2B2A6B", text: "#FFF3B8", title: "#C9C4FF", lvPlate: "#FFF3B8", pad: 24 }, plate(d, "#2B2A6B", "", HOLO) + dot(-8, 16, 11.4, "#FFE27A", 2) + P("M2.300 12A10.400 10.400 0 0 1 -14.500 24.200C-6 24.500 1 20 2.300 12Z", "#FFC21A") + dot(-12, 12, 2.2, "#F2B600") + dot(-5, 19, 2.8, "#E09A00") + dot(-4.5, 10, 1.3, "#F2B600"));
  shine("owlmoon", d, 4.6, { pull: 1.6, bar: bar(BAR, "#FFF8D8", .5) });
  piece("owlmoon", "td-b", 40, [-8, 16], `tag-glow ${TT}`, dot(-8, 16, 10.4, "#FFFBE0") + glint(-13, 9.5, 6) + glint(-3, 21, 3.6), { pull: 1.6, more: ";opacity:0" });
  piece("owlmoon", "td-c", 64, [-37, 3], `tag-tilt ${TT}`, P("M-44 2V-4C-44 -8 -46 -9.500 -45.500 -11C-42 -10.500 -40 -9 -37 -9S-32 -10.500 -28.500 -11C-28 -9.500 -30 -8 -30 -4V2Z", "#C98A4B", ink(2)) + dot(-40.3, -4, 3.1, "#FFD400", 1.6) + dot(-33.7, -4, 3.1, "#FFD400", 1.6) + dot(-40, -4, 1.1, K) + dot(-34, -4, 1.1, K) + P("M-38.200 -2H-35.800L-37 .8Z", "#FF9A2E", ink(1)) + line("M-41 3H-39.500M-34.500 3H-33", "#FFC21A", 2), { pull: 1.6 }); }

{ const d = `M${FAR} 1.500H-20L-1 7L-11 16L-1 25L-20 30.500H${FAR}Z`, scale = `<pattern id="s" patternUnits="userSpaceOnUse" width="36" height="20" patternTransform="translate(-3 -4)"><path d="M0 0h36v20H0z" fill="#17B26A"/>${[[0, 10, 0], [18, 10, 1], [36, 10, 0], [9, 0, 2], [27, 0, 1], [9, 20, 2], [27, 20, 1]].map(([x, y, c]) => `<path d="M${x - 9} ${y}a9 9 0 0 0 18 0" fill="${c === 1 ? "#0B8A4E" : c === 2 ? "url(#h)" : "#17B26A"}" stroke="${K}" stroke-width="2"/>`).join("")}</pattern>`;
  const skin = scale + plate(d, "url(#s)", "", HOLO, 7).replace(line(d, K, 9.6), "");
  add("dragon", { text: W, title: "#FFF3B8", pad: 20, extra: `text-shadow:${ring(K, 1.6)},0 2.6px ${K};` }, cut(skin, "M-400 -20H-19V50H-400Z"));
  // scales light up column by column, so the light keeps to their grid
  const lit = (x, y, o) => P(`M${x - 7.8} ${y + .6}a7.800 7.800 0 0 0 15.600 0Z`, "#E9FFE0", `fill-opacity="${o}"`);
  shine("dragon", d, 4.4, { bar: lit(31, 6, .95) + lit(40, 16, .95) + lit(22, 16, .7) + lit(13, 6, .5) + lit(4, 16, .3) + P("M27 1h18v3.700h-18zM27 27.300h18v3.700h-18z", W) + P("M9 1h18v3.700h-18zM9 27.300h18v3.700h-18z", W, 'fill-opacity=".5"'), run: "animation:tag-steps var(--t) steps(19,end) infinite" });
  piece("dragon", "td-c", 40, [-21, 16], `tag-wag ${TT}`, cut(skin, "M-23 -20H40V50H-23Z")); }

{ const d = `M${FAR} 1.250H-40C-33 1.250 -31 -7 -20 -8.500C-8 -10 3 -3 10.500 9C6 21 -4 31 -17 31C-25 31.500 -31 30.750 -37 30.750H${FAR}Z`, wisp = "M0 6C-5 6 -6.500 1 -3.500 -2C-2 -4 -2 -6 -3 -8C3 -7 6.500 -2 5.500 2C5 5 3 6 0 6Z", tip = "M-13 -14L-8 -4L-15 2L-7 8L-14 15L-7 20L-13 26L-10 36H24V-14Z";
  add("foxfire", { pull: 3.2, halo: "#FF9A3D", title: "#5A2408", pad: 21 }, plate(d, "#FF9A3D", P("M-60 34C-40 30 -22 24 -12 12V36H-60Z", "#E2660A") + P(tip, W, ink(2)), HOLO));
  shine("foxfire", d, 4, { pull: 3.2, bar: bar("M22 -12C34 4 10 18 22 36H8C-4 18 20 4 8 -12ZM31 -12C43 4 19 18 31 36H27C15 18 39 4 27 -12Z") });
  piece("foxfire", "td-c", 82, [0, 0], "");
  piece("foxfire", "td-c::before", 0, [-44, 3], `tag-flame ${TT}`, at(-44, -3, 6, P(wisp, "#4FD8FF", ink(1.9)) + P("M0 4.500C-3 4.500 -3.500 2 -1.500 0C-.500 -1 0 -2 0 -3C3 -1 3.500 4.500 0 4.500Z", W)), { pull: 3.2 });
  piece("foxfire", "td-c::after", 0, [-59, 2], `tag-flame var(--t) .16s infinite`, at(-59, -2, -8, P(wisp, "#4FD8FF", ink(2.4)) + dot(-.5, 2, 1.9, W), .72), { pull: 3.2 }); }

{ const d = `M${FAR} 1.250H-16L-12 -4H0L-8 30.750H-24L-28 26L-32 30.750H${FAR}Z`, bolt = "M3 -10L-20 15H-9L-15 33L10 8.500H-1L11 -10Z";
  add("bolt", { pull: 3.2, halo: "#1557D6", text: W, title: "#BFEFFF", pad: 26 }, plate(d, "#1557D6", "", HOLO));
  shine("bolt", d, 3.6, { pull: 3.2, bar: bar("M20 -12H38L27 9H36L10 36H2L13 15H5Z") });
  piece("bolt", "td-c", 46, [-4, 12], `tag-jolt ${TT}`, P(bolt, K, `${ink(6)} transform="translate(1 1)"`) + P(bolt, "#FFD400", ink(2.2)) + P("M10 8.500L-15 33L-9.500 16.500L-1 15.500Z", "#F2A900") + line("M2.500 -6.500L-11 8.500", W, 2) + line(bolt, K, 2.2), { pull: 3.2 });
  piece("bolt", "td-c::after", 0, [-4, 12], `tag-flash ${TT}`, P(bolt, W, ink(2.2)), { pull: 3.2, more: ";opacity:0" }); }

{ const d = `M${FAR} 1.250H-17C-11 1.250 -8 7 -8 16C-8 25 -11 30.750 -17 30.750H${FAR}Z`, a = "M-31 2H-3C8.500 2.500 9 -8 1 -8C-5.500 -8 -5 -1.500 -.500 -2", b = "M-27 28.500H0C10.500 28.500 11 15.500 2.500 15.500C-4 15.500 -3 22 1.500 21.500";
  add("wind", { pull: 2.2, halo: "#C4F1FF", title: "#1C5C7A", pad: 18 }, `<g transform="translate(2 3)">${line("M-32 28.500H0C10.500 28.500 11 15.500 2.500 15.500", K, 7)}</g>` + plate(d, "#C4F1FF", line("M-300 8H-120M-108 8H-70M-150 25H-88M-76 25H-56", W, 2.4)) + line("M-31 2H-3M-27 28.500H0", K, 8) + line("M-31 2H-3M-27 28.500H0", HOLO, 3.6));
  const head = (h, x, y) => line(h, K, 8, 'stroke-linecap="butt"') + line(h.replace(`M${x}`, `M${x - .5} ${y}L${x}`), HOLO, 3.6);
  shine("wind", d, 4.4, { pull: 2.2, bar: ["#FF8AD1", "#FFE66B", "#A98BFF"].map((c, i) => P(`M${14 + i * 10} -12C${26 + i * 10} 4 ${i * 10 + 2} 18 ${10 + i * 10} 36H${2 + i * 10}C${i * 10 - 6} 18 ${18 + i * 10} 4 ${6 + i * 10} -12Z`, c, 'fill-opacity=".85"')).join("") });
  piece("wind", "td-c", 44, [0, 0], "");
  piece("wind", "td-c::before", 0, [1.4, -3], `tag-whirl ${TT}`, head(a.slice(a.indexOf("H-3") + 1).replace("-3C", "M-3 2C"), -3, 2), { pull: 2.2 });
  piece("wind", "td-c::after", 0, [2, 22], `tag-whirl var(--t) .18s infinite reverse`, head(b.slice(b.indexOf("H0") + 1).replace("0C", "M0 28.500C"), 0, 28.5), { pull: 2.2 }); }

{ const net = [[-30, 6.5], [-45, 4.8], [-61, 7.5], [-80, 5], [-97, 7.5], [-118, 5], [-140, 7], [-165, 5], [-190, 7]], low = [[-34, 26], [-52, 27.2], [-70, 25.5], [-92, 27.2], [-116, 25.8], [-146, 27.2], [-180, 26]];
  add("stars", { pull: 2.8, halo: "#5A2FC2", text: W, title: "#FFE27A", pad: 26 }, plate(RECT, "#5A2FC2", [net, low].map((n) => line("M" + n.map((p) => p.join(" ")).join("L"), "#7F5CE0", 1.2) + n.map(([x, y]) => dot(x, y, 1.5, "#B9A2FF")).join("")).join(""), HOLO));
  shine("stars", RECT, 4, { pull: 2.8, bar: bar(BAR) });
  piece("stars", "td-b", 60, [-40, -3.5], `tag-wink ${TT}`, at(-40, -3.5, -8, P(star(6.5), "#FFD400", ink(1.9))), { pull: 2.8 });
  piece("stars", "td-c", 46, [0, 0], "");
  piece("stars", "td-c::before", 0, [-3, 15], `tag-star ${TT}`, at(-5.5, 12.5, 10, P(star(17.5, .54), K, `${ink(2.4)} transform="rotate(-10) translate(2.500 2.500) rotate(10)"`)), { pull: 2.8 });
  piece("stars", "td-c::after", 0, [-5.5, 12.5], `tag-star ${TT}`, at(-5.5, 12.5, 10, P(star(17.5, .54), HOLO, ink(2.4)) + P(star(9, .54), "#FFD400", ink(1.8)) + line("M-3.500 -1.500L-1.500 -4", W, 1.6)), { pull: 2.8 }); }

/* ---------- membership: gold foil, a piece outside the plate, one slow movement ---------- */
{ const h = "M0 11.500C-15 2 -14 -10 -6.500 -11C-2.500 -11.300 0 -8 0 -5.500C0 -8 2.500 -11.300 6.500 -11C14 -10 15 2 0 11.500Z", emblem = P(h, K, `${ink(7.4)} transform="translate(1.200 1.200)"`) + P(h, GOLD, ink(7)) + line(h, GOLD, 3.4) + P(h, "#FF3B6B", ink(1.8)) + P("M10.800 -5C12 1 7 6 0 10.500C-3 8.700 -5.500 6.800 -7.300 4.800C1 6 8 3 10.800 -5Z", "#D11F4F") + line("M-8.500 -3.500C-8.500 -6 -7.500 -7.500 -5.500 -7.800", W, 2.2);
  add("heart", { halo: "#FFA6CA", title: "#8A1245", pad: 24 }, plate(RECT, "#FFA6CA", "", GOLD));
  shine("heart", RECT, 3.6, { bar: bar(BAR) });
  piece("heart", "td-b", 62, [-36, 0], `tag-hop ${TT}`, at(-42, -4, -12, P(h, GOLD, ink(4)), .5) + at(-29, -5.5, 14, P(h, "#FF3B6B", ink(5)), .36));
  out(".name-tag.border-heart .td-c", `display:block;top:-13.500px;right:-14.500px;bottom:auto;width:37px;height:37px;background:${small("-18.5 -17 37 37", emblem)} 0 0/100% 100% no-repeat;transform-origin:50% 55%;animation:tag-beat ${TT}`); }

add("blackgold", { under: small("0 0 26 18", at(17, 9.8, -10, P(star(7, .54), GOLD, ink(2)))), halo: "#1A1423", text: "#FFD86B", title: "#FFF3B8", lvPlate: "#FFF3B8", pad: 16 }, plate(RECT, K, "", GOLD, 7.5));
shine("blackgold", RECT, 4, { bar: bar(lean(4, 18) + lean(28, 5), "#FFF3B8", .5) });
piece("blackgold", "td-c", 34, [-1.5, 5.5], `tag-swell ${TT}`, at(-1.5, 5.5, 12, P(star(12.5, .54), GOLD, ink(2.4)) + line("M-4.500 -1L-2 -5", W, 1.8)));
piece("blackgold", "td-c::after", 0, [4, -1], `tag-pop ${TT}`, glint(4, -1, 9.5), { more: ";opacity:0" });

/* ---------- events: white sticker rim and a drawing of its own ---------- */
{ const d = `M${FAR} 1.250H-24C-17 1.250 -13 6 -9 11L6 -1L5 6.500L11 9.500L7 16L11 22.500L5 25.500L6 33L-9 21C-13 26 -17 30.750 -24 30.750H${FAR}Z`;
  const paper = `<pattern id="s" patternUnits="userSpaceOnUse" width="16" height="16" patternTransform="skewX(-25)"><path d="M0 0h16v16H0z" fill="#fff"/><path d="M0 0h8v16H0z" fill="#FF4F93"/></pattern>` + plate(d, "url(#s)", P("M-9 9L14 -8V40L-9 23Z", "#FFD400") + P("M-9 16L14 20V40L-9 23Z", "#F2A900") + line("M-6 13.500L5 8M-5 16H5M-6 18.500L5 24", K, 1.7)), all = paper + P(`M${FAR} 6H-26C-19 6 -17 11 -17 16S-19 26 -26 26H${FAR}Z`, W, ink(1.8)), knot = line("M-9 10.500V21.500", K, 4.6) + line("M-9 11.500V20.500", "#FF4F93", 1.6);
  add("candy", { lvPlate: "", pull: 3.4, halo: "#fff", title: "#B3185C", pad: 25 }, cut(all, "M-400 -20H-9V50H-400Z"));
  piece("candy", "td-c", 32, [-9, 16], "tag-flap 5s infinite", cut(paper, "M-9.500 -20H40V50H-9.500Z") + knot, { pull: 3.4 }); }

{ const d = `M${FAR} 1.250H-25A5 5 0 0 0 -17 6A5 5 0 0 0 -8.500 10.500A5 5 0 0 0 -1.250 17V20.750A10 10 0 0 1 -11.250 30.750H${FAR}Z`, drip = (w, c, y) => line(`M-33 ${y}H${FAR}`, c, w, 'stroke-dasharray="0 23"') + line(`M-45 ${y - 2.4}H${FAR}`, c, w, 'stroke-dasharray="0 23"');
  add("mint", { pull: 2.6, halo: "#A3F5DA", title: "#14553F", pad: 22 }, P("M-8 11H5.500A5 5 0 0 1 5.500 21H-8Z", K, `${ink(2.5)} transform="translate(2.500 3)"`) + P("M-8 11H5.500A5 5 0 0 1 5.500 21H-8Z", "#FFD79A", ink(2.3)) + P("M-2 17H9.500A4 4 0 0 1 5.500 20H-2Z", "#F2B25C")
    + plate(d, "#A3F5DA", P(`M-24 40C-10 34 -4 26 -2 16H10V40Z`, "#66D9B4") + drip(12.4, K, 1.5) + P(`M${FAR} 0H-20V4.600H${FAR}Z`, K) + drip(8.6, "#7A4128", 1.5) + P(`M${FAR} 0H-20V2.800H${FAR}Z`, "#7A4128") + line("M-25 1.250A5 5 0 0 0 -17 6A5 5 0 0 0 -8.500 10.500A5 5 0 0 0 -1.250 17", W, 6.5) + ["-16 14", "-10 25", "-26 27", "-52 27", "-78 26.500", "-108 27", "-140 26.500"].map((p) => `<path d="M${p}l3 -1.200l1 2.400l-3 1z" fill="#5A2F1C" stroke="#5A2F1C" stroke-width="1"/>`).join("")));
  // one drip runs down a little and draws back
  piece("mint", "td-c", 54, [-33, 2.3], "tag-drip 5.4s infinite", P("M-39.100 2.300C-38.500 9.700 -27.500 9.700 -26.900 2.300Z", K) + P("M-37.200 2.300C-36.500 7.200 -29.500 7.200 -28.800 2.300Z", "#7A4128"), { pull: 2.6 }); }

{ const d = `M${FAR} 1.250H-58C-44 1.250 -38 -10.500 -20 -10.500C-2 -10.500 10 1 9 16C8.500 25 4 30.750 -3 30.750H${FAR}Z`;
  add("wave", { pull: 1.6, halo: "#6FD0FF", title: "#0F3F7A", pad: 17 }, plate(d, "#6FD0FF", P(`M${FAR} 27C-120 22 -100 30 -80 26S-50 22 -36 26S-14 24 -4 10C2 0 -4 -8 -14 -12H20V40H${FAR}Z`, "#2D8FEA") + line("M4 6C5 14 1 21 -5 24.500", "#BFEFFF", 2.2)));
  piece("wave", "td-c", 72, [-20, 4], "tag-bob 5s infinite", P("M-46 -1.500C-39 -7 -32 -11.500 -20 -11.500C-9 -11.500 -1 -7 3.500 -1C-2 -4.500 -5 -4 -6 -1C-10 -4 -13 -3 -13 .5C-17 -2.500 -21 -1.500 -20.500 2.500C-25 -1 -29 .5 -28 4C-33 .5 -40 1.500 -46 -1.500Z", W, ink(2)) + dot(-46, -8, 2, W, 1.6) + dot(5.5, -7.5, 1.8, W, 1.6) + dot(-53, -4, 1.3, W, 1.4), { pull: 1.6 }); }

{ const d = `M${FAR} 1.250H-26C-16 1.250 -10 9 -8.250 20V27.750A3 3 0 0 1 -11.250 30.750H${FAR}Z`, h = "M-16 13C-14 3 -8 -1 -1 -1C6 -1 11 4 11 11C11 19 5 22.500 -4 22.500L-14 26Z", hex = `<pattern id="s" patternUnits="userSpaceOnUse" width="24" height="26" patternTransform="translate(-20 3)"><path d="M0 0h24v26H0z" fill="#F0B95A"/><path d="M6 0L0 13L6 26M6 0H18L24 13L18 26H6" fill="none" stroke="#D3933D" stroke-width="2"/></pattern>`;
  add("shell", { pull: 1.8, halo: "#F0B95A", title: "#6B3A0C", pad: 22 }, hex + plate(d, "url(#s)", P(`M${FAR} 25H20V34H${FAR}Z`, "#FFE9B8") + line(`M${FAR} 25H20`, K, 1.6)) + line("M-25.500 6C-20 7 -17 10 -15.500 14", W, 2.2) + P("M-31 31H-18C-18 35.800 -31 35.800 -31 31ZM-78 31H-65C-65 35.800 -78 35.800 -78 31Z", "#7BD95B", ink(1.9)));
  piece("shell", "td-c", 34, [-14, 18], "tag-peek 5.2s infinite", P(h, K, `${ink(2.3)} transform="translate(1 2.500)"`) + P(h, "#8FE06A", ink(2.3)) + P("M9.900 11C9.500 17 4 19 -8 20L-13 24L-4 21.300C5 21.300 10 18 9.900 11Z", "#5CB83E") + dot(2.5, 7, 3.4, W, 1.7) + dot(3.6, 7.3, 1.5, K) + line("M1 15C4 16.300 7 15.300 8.500 13", K, 1.8) + dot(-2.5, 13, 1.6, "#FF9DB4"), { pull: 1.8, more: ";z-index:-2" }); }

const head = `/* Built by tools/art/borders.mjs - do not edit by hand.
   .td-a paints the plate, .td-s is the light that runs over it, .td-b and .td-c are the pieces that move. */
.name-tag .tag-plate{isolation:isolate}
.name-tag :is(.td-a,.td-b,.td-s,.td-c){position:absolute;z-index:-1;pointer-events:none}
.name-tag :is(.td-b,.td-c){top:-14.5px;right:-14.5px;bottom:-6.5px}
.name-tag .td-s{inset:-14.5px -14.5px -6.5px 9px}
.name-tag .td-s::before{content:"";position:absolute;top:0;right:0;bottom:0;width:46px;background-size:100% 100%;opacity:0;animation:tag-run var(--t,4s) linear infinite}
.name-tag[class*="border-"]:not(.border-basic) .tag-plate{background:none;border-color:transparent;box-shadow:none}
.name-tag[class*="border-"]:not(.border-basic) .td-a{display:block;inset:-14.5px -14.5px -6.5px 9px;background-size:100% 100%;background-repeat:no-repeat}
@keyframes tag-run{0%{opacity:1;transform:translateX(-300px)}30%{opacity:1;transform:translateX(46px)}30.1%,100%{opacity:0;transform:translateX(46px)}}
@keyframes tag-steps{0%{opacity:1;transform:translateX(-306px)}34%{opacity:1;transform:translateX(36px)}34.1%,100%{opacity:0;transform:translateX(36px)}}
@keyframes tag-rays{0%,24%{transform:none}62%,100%{transform:rotate(90deg)}}
@keyframes tag-nod{0%,24%,64%,100%{transform:none}34%{transform:rotate(-16deg) scale(1.08)}46%{transform:rotate(13deg) scale(1.08)}56%{transform:rotate(-6deg)}}
@keyframes tag-glow{0%,24%,56%,100%{opacity:0}32%,44%{opacity:1}}
@keyframes tag-tilt{0%,54%,94%,100%{transform:none}60%,70%{transform:rotate(-15deg)}77%,87%{transform:rotate(13deg)}}
@keyframes tag-wag{0%,28%,60%,100%{transform:none}35%{transform:rotate(-10deg)}43%{transform:rotate(8deg)}52%{transform:rotate(-4deg)}}
@keyframes tag-flame{0%,20%,62%,100%{transform:none}28%{transform:skewX(-14deg) scaleY(1.35)}37%{transform:skewX(12deg) scaleY(.95)}46%{transform:skewX(-9deg) scaleY(1.28)}54%{transform:skewX(5deg) scaleY(1)}}
@keyframes tag-jolt{0%,22%,46%,100%{transform:none}25%{transform:scale(1.16) rotate(-6deg)}30%{transform:none}34%{transform:scale(1.2) rotate(5deg)}}
@keyframes tag-flash{0%,22.5%,28%,32%,41%,100%{opacity:0}23%,26%,33%,37%{opacity:1}}
@keyframes tag-whirl{0%,22%{transform:none}54%,100%{transform:rotate(720deg)}}
@keyframes tag-star{0%,22%{transform:none;animation-timing-function:ease-in}36%{transform:rotate(190deg) scale(1.16);animation-timing-function:ease-out}56%,100%{transform:rotate(360deg)}}
@keyframes tag-wink{0%,58%,80%,100%{transform:none}65%{transform:scale(.15) rotate(-50deg)}73%{transform:scale(1.4) rotate(15deg)}}
@keyframes tag-beat{0%,24%,60%,100%{transform:none}31%{transform:scale(1.17)}38%{transform:scale(.97)}45%{transform:scale(1.12)}53%{transform:scale(.99)}}
@keyframes tag-hop{0%,28%,62%,100%{transform:none}35%{transform:translateY(-4px) rotate(-6deg)}42%{transform:none}49%{transform:translateY(-3px) rotate(5deg)}}
@keyframes tag-swell{0%,22%,58%,100%{transform:none}32%{transform:scale(1.2) rotate(-14deg)}44%{transform:scale(1.1) rotate(10deg)}}
@keyframes tag-pop{0%,24%{opacity:0;transform:scale(0) rotate(-40deg)}31%{opacity:1;transform:scale(1.15)}40%{opacity:1;transform:scale(.85) rotate(15deg)}48%,100%{opacity:0;transform:scale(0) rotate(45deg)}}
@keyframes tag-flap{0%,60%,100%{transform:none}67%{transform:rotate(-9deg) scaleY(1.1)}75%{transform:rotate(8deg) scaleY(.9)}84%{transform:rotate(-4deg)}}
@keyframes tag-drip{0%,50%,100%{transform:none}68%,78%{transform:scaleY(2)}}
@keyframes tag-bob{0%,50%,100%{transform:none}62%{transform:translate(-2px,-1.5px) rotate(-3deg)}76%{transform:translate(2px,0) rotate(2.5deg)}88%{transform:translate(-1px,-.5px) rotate(-1deg)}}
@keyframes tag-peek{0%,48%,100%{transform:none}56%,66%{transform:translateX(-7px)}74%,86%{transform:translateX(3px) rotate(-5deg)}}
`;
const tail = `
.name-tag.border-blackgold .tag-plate .td-a{background-position:0 100%,0 0;background-size:26px 18px,100% 100%}
.name-tag .name-tag-title{position:relative;z-index:1}
.name-tag .tag-plate .name-tag-lv{text-shadow:none;border-radius:2px}
.name-tag[class*="border-"]:not(.border-basic):not(.border-flame):not(.border-candy) .name-tag-lv{padding:1.5px 4px}
.name-tag.border-dragon .tag-plate .name-tag-text{padding:0 2px;margin:0 -2px}
.offscreen .name-tag i::before,.offscreen .name-tag i::after{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.name-tag i,.name-tag i::before,.name-tag i::after{animation:none!important}}
html:is(.low-power,.fx-rest) .name-tag i,html:is(.low-power,.fx-rest) .name-tag i::before,html:is(.low-power,.fx-rest) .name-tag i::after{animation:none!important}
/* achievements: 4 to 5 seconds a round, early in it and then still */
@keyframes tag-sprout{0%,8%,52%,100%{transform:none}15%{transform:scale(1.12,.55)}22%{transform:scale(.92,1.28)}29%{transform:scale(1.05,.92) rotate(-7deg)}37%{transform:rotate(6deg)}45%{transform:rotate(-3deg)}}
@keyframes tag-leaf{0%,8%,56%,100%{transform:none}15%{transform:rotate(calc(var(--a)*16deg))}23%{transform:rotate(calc(var(--a)*-24deg))}31%{transform:rotate(calc(var(--a)*14deg))}39%{transform:rotate(calc(var(--a)*-12deg))}48%{transform:rotate(calc(var(--a)*5deg))}}
@keyframes tag-blaze{0%,6%,60%,100%{transform:none}13%{transform:skewX(-10deg) scaleY(1.24)}21%{transform:skewX(9deg) scaleY(.86)}29%{transform:skewX(-7deg) scaleY(1.2)}38%{transform:skewX(8deg) scaleY(.92)}48%{transform:skewX(-4deg) scaleY(1.1)}}
@keyframes tag-nut{0%,26%{transform:none}33%{transform:rotate(-36deg);animation-timing-function:cubic-bezier(.5,0,.3,1)}56%{transform:rotate(372deg)}62%,100%{transform:rotate(360deg)}}
@keyframes tag-mane{0%,10%,54%,100%{transform:none}17%{transform:translate(3px,-3.5px)}23%{transform:translate(-1.5px,-3px)}29%{transform:translate(3px,-3px)}35%{transform:translate(-1px,-2.5px)}41%{transform:translate(2px,-1.5px)}47%{transform:translate(-.5px,1px)}}
@keyframes tag-mist{0%,8%,60%,100%{transform:none}20%{transform:rotate(-24deg)}34%{transform:rotate(20deg)}48%{transform:rotate(-9deg)}}
@keyframes tag-omen{0%,18%{transform:none;animation-timing-function:ease-in}30%{transform:rotate(-190deg) scale(.55);animation-timing-function:ease-out}42%{transform:rotate(-360deg) scale(1.4)}50%{transform:rotate(-360deg) scale(.92)}57%,100%{transform:rotate(-360deg)}}
@keyframes tag-cup{0%,8%,56%,100%{transform:none}16%{transform:rotate(-13deg)}26%{transform:rotate(12deg)}36%{transform:rotate(-8deg)}46%{transform:rotate(4deg)}}
@keyframes tag-rim{0%,34%{opacity:0;transform:scale(0) rotate(-40deg)}42%{opacity:1;transform:scale(1.15)}50%{opacity:1;transform:scale(.85) rotate(15deg)}58%,100%{opacity:0;transform:scale(0) rotate(45deg)}}
`;
emit("borders", head, tail);
