// Draws the 20 name-tag borders: node tools/art/borders.mjs -> art/borders.css
// The padding selector doubles .tag-plate so that it also wins over the compact padding in ui.css.
// One SVG per border, painted by .td-a over the whole plate plus 12px above, 12px right and 4px below.
// Inside a drawing x = 0 is the plate's right edge and y = 0 .. 32 the plate, so a plate can grow to
// the left as far as the name needs while the end piece keeps its shape.
import { writeFileSync } from "node:fs";

const K = "#1A1423", W = "#fff", T = 12, R = 12, B = 4, FAR = -340, f1 = (n) => +n.toFixed(2);
const pt = (cx, cy, r, a) => { const t = a * Math.PI / 180; return [f1(cx + r * Math.cos(t)), f1(cy + r * Math.sin(t))]; };
const poly = (a) => "M" + a.map((p) => p.map(f1).join(" ")).join("L") + "Z";
const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more ? " " + more : ""}/>`;
const line = (d, c, w, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${more ? " " + more : ""}/>`;
const ink = (w) => `stroke="${K}" stroke-width="${w}"`;
const at = (x, y, a, body, k = 1) => `<g transform="translate(${f1(x)} ${f1(y)})${a ? ` rotate(${a})` : ""}${k !== 1 ? ` scale(${k})` : ""}">${body}</g>`;
const dot = (x, y, r, fill, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${w ? " " + ink(w) : ""}/>`;
const star = (r, k = .5, n = 5) => poly([...Array(n * 2)].map((_, i) => pt(0, 0, i % 2 ? r * k : r, -90 + i * 180 / n)));
const spark = (r) => { const q = f1(r * .16); return `M0 ${-r}Q${q} ${-q} ${r} 0Q${q} ${q} 0 ${r}Q${-q} ${q} ${-r} 0Q${-q} ${-q} 0 ${-r}Z`; };

/* hologram and gold foil, same stripes as the kit's b-holo-s and b-gold-s */
const foil = (id, cols, w, thin) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${cols.length * w}" height="40" patternTransform="rotate(30)">${cols.map((c, i) => `<path d="M${i * w} 0h${w + .3}v40h${-w - .3}z" fill="${c}"/>`).join("")}${thin ? cols.map((_, i) => `<path d="M${f1(i * w + 3.7)} 0h.7v40h-.7z" fill="#fff"/>`).join("") : ""}</pattern>`;
const DEFS = { h: foil("h", ["#FF8AD1", "#FFE66B", "#7CF2B4", "#7CC8FF", "#C9A2FF"], 6, 1), g: foil("g", ["#FFD86B", "#F2A900", "#FFF3B8"], 4) };
const HOLO = "url(#h)", GOLD = "url(#g)";

const uri = (svg) => `url("data:image/svg+xml,${svg.replace(/(\d\.\d*?[1-9])0+(?=\D)/g, "$1").replace(/(\d)\.0+(?=\D)/g, "$1").replace(/([ "MLHVCSQA,-])0\./g, "$1.").replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
const NS = 'xmlns="http://www.w3.org/2000/svg"', JOIN = 'stroke-linejoin="round" stroke-linecap="round"';
const used = (body) => Object.keys(DEFS).filter((k) => body.includes(`url(#${k})`)).map((k) => DEFS[k]).join("");
// pull: how far the whole drawing moves left so that its end piece and shadow stay inside the box
const wide = (body, pull = 0) => uri(`<svg ${NS}><svg x="100%" width="1" height="100%" viewBox="${f1(R + pull)} ${-T} 1 ${T + 32 + B}" preserveAspectRatio="none" overflow="visible" ${JOIN}>${used(body)}${body}</svg></svg>`);
const small = (vb, body) => { const [, , w, h] = vb.split(" "); return uri(`<svg ${NS} width="${w}" height="${h}" viewBox="${vb}" ${JOIN}>${used(body)}${body}</svg>`); };

const RECT = `M${FAR} 1.250H-4.250A3 3 0 0 1 -1.250 4.250V27.750A3 3 0 0 1 -4.250 30.750H${FAR}Z`;
const band = (y, c) => P(`M${FAR} ${y}H20V40H${FAR}Z`, c);
// a plate: ink shadow, face, whatever lies on the face, an optional foil rim, ink outline
const plate = (d, face, inside = "", rim = "", w = 6.4) => P(d, K, `${ink(2)} transform="translate(2.2 2.2)"`) + `<clipPath id="c"><path d="${d}"/></clipPath><g clip-path="url(#c)">${P(d, face)}${inside}${rim ? line(d, K, w + 2.6) + line(d, rim, w) : ""}</g>` + line(d, K, 2);

// a hard ring round the letters, so they stay clear where they touch a rim or a busy face
const ring = (c, q) => { const p = f1(q * .72); return [[q, 0], [-q, 0], [0, q], [0, -q], [p, p], [-p, p], [p, -p], [-p, -p]].map(([x, y]) => `${x}${x ? "px" : ""} ${y}${y ? "px" : ""} ${c}`).join(","); };
const css = [], out = (sel, rules) => css.push(`${sel}{${rules}}`);
const add = (id, { text = K, title = text, lvPlate = W, pad = 0, pull = 0, halo = "", extra = "", under = "" }, body, more = "") => {
  const me = `.name-tag.border-${id}`;
  out(`${me} .tag-plate.tag-plate`, `--tag-text:${text};--tag-title:${title};${lvPlate ? `--tag-lv-plate:${lvPlate};` : ""}${pad ? `--tag-pad:${pad}px;padding-right:${pad}px;` : ""}${halo ? `text-shadow:${ring(halo, 1.2)};` : ""}${extra}`);
  if (body) out(`${me} .td-a`, `background-image:${under ? under + "," : ""}${wide(body, pull)}`);
  if (more) css.push(more);
};

/* ---------- basic ---------- */
add("basic", { title: "#6B6475", lvPlate: "" }, "");

/* ---------- achievements: matt plate, one drawn thing ---------- */
add("sprout", { title: "#3F6B1E", pad: 0 }, plate(RECT, "#EEFAD2", P(`M${FAR} 25.500H-60C-52 23.500 -44 27 -34 25.500S-14 24 -6 26S4 25 10 25V34H${FAR}Z`, "#A8643A"))
  + P("M-27 1.500C-25 -3.500 -8 -3.500 -6 1.500Z", "#A8643A", ink(2)) + line("M-16.500 -2V-5", K, 5) + line("M-16.500 -1.500V-5", "#17B26A", 2)
  + P("M-16.500 -4C-25 -2.500 -29.500 -6 -29.500 -10.700C-22 -11.500 -16.500 -9.500 -16.500 -4Z", "#5FD98F", ink(2)) + P("M-16.500 -4C-16.500 -9.500 -11 -11.500 -3.500 -10.700C-3.500 -6 -8 -2.500 -16.500 -4Z", "#17B26A", ink(2)));

{ const fla = (x, y, kx, k) => { const q = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${f1(x + a * kx)} ${f1(y + b * k)}`); return P(q("M-12 0C-17 -13 -8 -18 -9 -28C-3 -26 0 -22 0 -18C4 -23 4 -31 1 -38C14 -30 19 -12 12 0Z"), "#FF3B30", ink(2)) + P(q("M-7 0C-10 -10 -4 -14 -4 -21C0 -18 1 -14 1 -12C4 -14 5 -18 4 -23C11 -16 12 -6 8 0Z"), "#FFD400"); };
  add("flame", { title: "#C2261B", lvPlate: "" }, fla(-44, 2, .42, .27) + fla(-11.5, 2, .42, .26) + fla(-34, 2, .48, .31) + fla(-21.5, 2, .54, .333) + plate(RECT, W, band(25.5, "#FF3B30"))); }

add("chrome", { title: "#3C4A5E", pad: 17 }, plate(RECT, "#F6FAFD", P(`M${FAR} 14H20V18H${FAR}Z`, "#AEBCCD") + band(18, "#D5DFEA") + P("M-34 34L-20 -2H-14L-28 34ZM-24 34L-10 -2H-8L-22 34Z", W))
  + P(poly([0, 1, 2, 3, 4, 5].map((i) => pt(-3, 3.5, 11.5, 12 + 60 * i))), "#C3CEDB", ink(2.2)) + P(poly([[...pt(-3, 3.5, 11.5, 12)], [...pt(-3, 3.5, 11.5, 72)], [...pt(-3, 3.5, 11.5, 132)], [-3, 3.5]]), "#8FA0B5") + line(poly([0, 1, 2, 3, 4, 5].map((i) => pt(-3, 3.5, 11.5, 12 + 60 * i))), K, 2.2) + dot(-3, 3.5, 5, K) + line("M-5 6A3.500 3.500 0 0 1 -1 0.500", "#F6FAFD", 1.4) + line("M-11 0L-8 -5", W, 2) + dot(-7.5, 24, 2, "#8FA0B5", 1.6));

{ const tufts = (w, c) => line(`M-3 0H${FAR}`, c, w, 'stroke-dasharray="0 11"') + line("M-.500 11V24", c, w, 'stroke-dasharray="0 11"');
  add("mane", { halo: "#FFD25A", title: "#7A3B0A", pad: 0 }, `<g transform="translate(2.2 2.2)">${line("M-.500 0V24", K, 15, 'stroke-dasharray="0 11"')}</g>` + tufts(17, K) + tufts(12.4, "#FF9A2E") + line(`M-1 1H${FAR}`, "#E2660A", 6, 'stroke-dasharray="0 11"') + plate(RECT, "#FFD25A", band(25.5, "#F2A93A")) + line("M-6.500 -3.500L-4 -5M-17.500 -3.500L-15 -5M-28.500 -3.500L-26 -5M-39.500 -3.500L-37 -5M-50.500 -3.500L-48 -5", "#FFD9A8", 1.8)); }

add("crystal", { title: "#5A3AA0", pad: 21 }, plate(RECT, "#EFE4FF", band(25.5, "#C9A9FF"))
  + P("M-15 15H4L7 23H-18Z", "#FFC21A", ink(2.2)) + P("M-2 16H3.300L5.600 22H-1Z", "#E09A00") + dot(-5.5, 4.5, 12.5, "#8B5BFF", 2.2) + P("M4.500 -2A11.400 11.400 0 0 1 -13.500 12.600C-5 13 3 8 4.500 -2Z", "#6A3BE0") + P("M-16.500 6C-12 2 -9 10 -4 7S2 6 5 8C2 14.500 -4 16.500 -9 15.300C-13 14 -16 11 -16.500 6Z", "#FF6FB0") + at(-4.5, 3.5, 8, P(star(5.6), "#FFD400", ink(1.7))) + line("M-14 .5L-11 -4", W, 2.4) + dot(-5.5, 4.5, 12.5, "none", 2.2));

add("trophy", { text: W, title: "#FFE27A", pad: 25 }, plate(RECT, "#0A7A45", band(25.5, "#075C33"))
  + line("M-14 -5H-19C-19 2 -16 4 -12 4M4 -5H9C9 2 6 4 2 4", K, 5.4) + line("M-14 -5H-19C-19 2 -16 4 -12 4M4 -5H9C9 2 6 4 2 4", "#FFC21A", 1.8)
  + P("M-9 9H-1V17H-9Z", "#E09A00", ink(2)) + P("M-13 16.500H3V23H-13Z", "#FF3B30", ink(2.2)) + P("M-15 -10H5V-1C5 7 0 11.500 -5 11.500S-15 7 -15 -1Z", "#FFD400", ink(2.2)) + P("M1 -9H4V-1C4 6 0 10.300 -5 10.400C-1 8 1 3 1 -9Z", "#F2A900") + at(-5.5, 0, 0, P(star(4.8), W, ink(1.5))) + line("M-12 -6.500V-3", W, 2));

/* ---------- 레전드 grade: gold foil and a sun with short round flames ---------- */
{ const tongue = (a, k) => at(...pt(-5, 4.5, 8.4, a), a + 90, P("M-3.800 1C-5 -2.500 -2.500 -3.500 -.500 -6.500C2.500 -5 5 -2 3.800 1Z", GOLD, ink(1.9)), k);
  add("legend", { halo: "#B8321A", text: "#FFF3B8", title: "#FFD86B", lvPlate: "#FFF3B8", pad: 23 }, plate(RECT, "#B8321A", P("M-20 34C-34 24 -50 20 -90 22V40H-10Z", "#98240F"), GOLD) + [...Array(8)].map((_, i) => tongue(i * 45 + 12, i % 2 ? .86 : 1)).join("") + dot(-5, 4.5, 8.8, "#FFD400", 2.1) + P("M2.300 .5A8 8 0 0 1 -9 11C-3 11 2 6.500 2.300 .5Z", "#F2A900") + line("M-10 3.500C-9.200 2.200 -7.800 2.200 -7 3.500M-3 3.500C-2.200 2.200 -.800 2.200 0 3.500", K, 1.6) + line("M-8 7C-6.500 9 -3.500 9 -2 7", K, 1.6) + dot(-10.4, 6, 1.1, "#FF7A5C") + dot(.4, 6, 1.1, "#FF7A5C")); }

/* ---------- shop: the plate itself changes shape and carries hologram ---------- */
{ const d = `M${FAR} 1.250H-16.450A17 17 0 1 1 -16.450 30.750H${FAR}Z`;
  add("owlmoon", { pull: 1.6, halo: "#2B2A6B", text: "#FFF3B8", title: "#C9C4FF", lvPlate: "#FFF3B8", pad: 24 }, plate(d, "#2B2A6B", "", HOLO) + dot(-8, 16, 11.4, "#FFE27A", 2) + P("M2.300 12A10.400 10.400 0 0 1 -14.500 24.200C-6 24.500 1 20 2.300 12Z", "#FFC21A") + dot(-12, 12, 2.2, "#F2B600") + dot(-5, 19, 2.8, "#E09A00") + dot(-4.5, 10, 1.3, "#F2B600")
    + P("M-44 2V-4C-44 -8 -46 -9.500 -45.500 -11C-42 -10.500 -40 -9 -37 -9S-32 -10.500 -28.500 -11C-28 -9.500 -30 -8 -30 -4V2Z", "#C98A4B", ink(2)) + dot(-40.3, -4, 3.1, "#FFD400", 1.6) + dot(-33.7, -4, 3.1, "#FFD400", 1.6) + dot(-40, -4, 1.1, K) + dot(-34, -4, 1.1, K) + P("M-38.200 -2H-35.800L-37 .8Z", "#FF9A2E", ink(1)) + line("M-41 3H-39.500M-34.500 3H-33", "#FFC21A", 2)); }

{ const d = `M${FAR} 1.500H-20L-1 7L-11 16L-1 25L-20 30.500H${FAR}Z`, scale = `<pattern id="s" patternUnits="userSpaceOnUse" width="36" height="20" patternTransform="translate(-3 -4)"><path d="M0 0h36v20H0z" fill="#17B26A"/>${[[0, 10, 0], [18, 10, 1], [36, 10, 0], [9, 0, 2], [27, 0, 1], [9, 20, 2], [27, 20, 1]].map(([x, y, c]) => `<path d="M${x - 9} ${y}a9 9 0 0 0 18 0" fill="${c === 1 ? "#0B8A4E" : c === 2 ? "url(#h)" : "#17B26A"}" stroke="${K}" stroke-width="2"/>`).join("")}</pattern>`;
  add("dragon", { text: W, title: "#FFF3B8", pad: 20, extra: `text-shadow:${ring(K, 1.6)},0 2.6px ${K};` }, scale + plate(d, "url(#s)", "", HOLO, 7).replace(line(d, K, 9.6), "")); }

{ const d = `M${FAR} 1.250H-40C-33 1.250 -31 -7 -20 -8.500C-8 -10 3 -3 10.500 9C6 21 -4 31 -17 31C-25 31.500 -31 30.750 -37 30.750H${FAR}Z`, wisp = "M0 6C-5 6 -6.500 1 -3.500 -2C-2 -4 -2 -6 -3 -8C3 -7 6.500 -2 5.500 2C5 5 3 6 0 6Z", tip = "M-13 -14L-8 -4L-15 2L-7 8L-14 15L-7 20L-13 26L-10 36H24V-14Z";
  add("foxfire", { pull: 3.2, halo: "#FF9A3D", title: "#5A2408", pad: 21 }, plate(d, "#FF9A3D", P("M-60 34C-40 30 -22 24 -12 12V36H-60Z", "#E2660A") + P(tip, W, ink(2)), HOLO) + at(-44, -3, 6, P(wisp, "#4FD8FF", ink(1.9)) + P("M0 4.500C-3 4.500 -3.500 2 -1.500 0C-.500 -1 0 -2 0 -3C3 -1 3.500 4.500 0 4.500Z", W)) + at(-59, -2, -8, P(wisp, "#4FD8FF", ink(2.4)) + dot(-.5, 2, 1.9, W), .72)); }

{ const d = `M${FAR} 1.250H-16L-12 -4H0L-8 30.750H-24L-28 26L-32 30.750H${FAR}Z`, bolt = "M3 -10L-20 15H-9L-15 33L10 8.500H-1L11 -10Z";
  add("bolt", { pull: 3.2, halo: "#1557D6", text: W, title: "#BFEFFF", pad: 26 }, plate(d, "#1557D6", "", HOLO) + P(bolt, K, `${ink(6)} transform="translate(1 1)"`) + P(bolt, "#FFD400", ink(2.2)) + P("M10 8.500L-15 33L-9.500 16.500L-1 15.500Z", "#F2A900") + line("M2.500 -6.500L-11 8.500", W, 2) + line(bolt, K, 2.2)); }

{ const d = `M${FAR} 1.250H-17C-11 1.250 -8 7 -8 16S-11 30.750 -17 30.750H${FAR}Z`, a = "M-31 2H-3C8.500 2.500 9 -8 1 -8C-5.500 -8 -5 -1.500 -.500 -2", b = "M-27 28.500H0C10.500 28.500 11 15.500 2.500 15.500C-4 15.500 -3 22 1.500 21.500";
  add("wind", { pull: 2.2, halo: "#C4F1FF", title: "#1C5C7A", pad: 18 }, `<g transform="translate(2 3)">${line("M-32 28.500H0C10.500 28.500 11 15.500 2.500 15.500", K, 7)}</g>` + plate(d, "#C4F1FF", line("M-300 8H-120M-108 8H-70M-150 25H-88M-76 25H-56", W, 2.4)) + line(a + b, K, 8) + line(a + b, HOLO, 3.6)); }

{ const net = [[-30, 6.5], [-45, 4.8], [-61, 7.5], [-80, 5], [-97, 7.5], [-118, 5], [-140, 7], [-165, 5], [-190, 7]], low = [[-34, 26], [-52, 27.2], [-70, 25.5], [-92, 27.2], [-116, 25.8], [-146, 27.2], [-180, 26]];
  add("stars", { pull: 2.8, halo: "#5A2FC2", text: W, title: "#FFE27A", pad: 26 }, plate(RECT, "#5A2FC2", [net, low].map((n) => line("M" + n.map((p) => p.join(" ")).join("L"), "#7F5CE0", 1.2) + n.map(([x, y]) => dot(x, y, 1.5, "#B9A2FF")).join("")).join(""), HOLO) + at(-5.5, 12.5, 10, P(star(17.5, .54), K, `${ink(2.4)} transform="rotate(-10) translate(2.500 2.500) rotate(10)"`) + P(star(17.5, .54), HOLO, ink(2.4)) + P(star(9, .54), "#FFD400", ink(1.8)) + line("M-3.500 -1.500L-1.500 -4", W, 1.6)) + at(-40, -3.5, -8, P(star(6.5), "#FFD400", ink(1.9)))); }

/* ---------- membership: gold foil, a piece outside the plate, one slow movement ---------- */
{ const h = "M0 11.500C-15 2 -14 -10 -6.500 -11C-2.500 -11.300 0 -8 0 -5.500C0 -8 2.500 -11.300 6.500 -11C14 -10 15 2 0 11.500Z", emblem = P(h, K, `${ink(7.4)} transform="translate(1.200 1.200)"`) + P(h, GOLD, ink(7)) + line(h, GOLD, 3.4) + P(h, "#FF3B6B", ink(1.8)) + P("M10.800 -5C12 1 7 6 0 10.500C-3 8.700 -5.500 6.800 -7.300 4.800C1 6 8 3 10.800 -5Z", "#D11F4F") + line("M-8.500 -3.500C-8.500 -6 -7.500 -7.500 -5.500 -7.800", W, 2.2);
  add("heart", { halo: "#FFA6CA", title: "#8A1245", pad: 24 }, plate(RECT, "#FFA6CA", "", GOLD) + at(-42, -4, -12, P(h, GOLD, ink(4)), .5) + at(-29, -5.5, 14, P(h, "#FF3B6B", ink(5)), .36),
    `.name-tag.border-heart .td-b{display:block;top:-13.500px;right:-14.500px;width:37px;height:37px;background:${small("-18.5 -17 37 37", emblem)} 0 0/100% 100% no-repeat;transform-origin:50% 55%;animation:tag-beat 3s ease-in-out infinite}`); }

add("blackgold", { under: small("0 0 26 18", at(17, 9.8, -10, P(star(7, .54), GOLD, ink(2)))), halo: "#1A1423", text: "#FFD86B", title: "#FFF3B8", lvPlate: "#FFF3B8", pad: 16 }, plate(RECT, K, "", GOLD, 7.5) + at(-1.5, 5.5, 12, P(star(12.5, .54), GOLD, ink(2.4)) + line("M-4.500 -1L-2 -5", W, 1.8)),
  `.name-tag.border-blackgold .td-b{display:block;inset:0;overflow:hidden;border-radius:1px}.name-tag.border-blackgold .td-b::before{content:"";position:absolute;inset:0;background:${small("0 0 26 32", P("M0 32L12 0H22L10 32ZM14 32L26 0H26L18 32Z", W))} 0 0/26px 100% no-repeat;transform:translateX(-30px);animation:tag-shine 4s linear infinite}`);

/* ---------- events: white sticker rim and a drawing of its own ---------- */
{ const d = `M${FAR} 1.250H-24C-17 1.250 -13 6 -9 11L6 -1L5 6.500L11 9.500L7 16L11 22.500L5 25.500L6 33L-9 21C-13 26 -17 30.750 -24 30.750H${FAR}Z`;
  add("candy", { lvPlate: "", pull: 3.4, halo: "#fff", title: "#B3185C", pad: 25 }, `<pattern id="s" patternUnits="userSpaceOnUse" width="16" height="16" patternTransform="skewX(-25)"><path d="M0 0h16v16H0z" fill="#fff"/><path d="M0 0h8v16H0z" fill="#FF4F93"/></pattern>` + plate(d, "url(#s)", P("M-9 9L14 -8V40L-9 23Z", "#FFD400") + P("M-9 16L14 20V40L-9 23Z", "#F2A900") + line("M-6 13.500L5 8M-5 16H5M-6 18.500L5 24", K, 1.7)) + P(`M${FAR} 6H-26C-19 6 -17 11 -17 16S-19 26 -26 26H${FAR}Z`, W, ink(1.8)) + line("M-9 10.500V21.500", K, 4.6) + line("M-9 11.500V20.500", "#FF4F93", 1.6)); }

{ const d = `M${FAR} 1.250H-25A5 5 0 0 0 -17 6A5 5 0 0 0 -8.500 10.500A5 5 0 0 0 -1.250 17V20.750A10 10 0 0 1 -11.250 30.750H${FAR}Z`, drip = (w, c, y) => line(`M-33 ${y}H${FAR}`, c, w, 'stroke-dasharray="0 23"') + line(`M-45 ${y - 2.4}H${FAR}`, c, w, 'stroke-dasharray="0 23"');
  add("mint", { pull: 2.6, halo: "#A3F5DA", title: "#14553F", pad: 22 }, P("M-8 11H5.500A5 5 0 0 1 5.500 21H-8Z", K, `${ink(2.5)} transform="translate(2.500 3)"`) + P("M-8 11H5.500A5 5 0 0 1 5.500 21H-8Z", "#FFD79A", ink(2.3)) + P("M-2 17H9.500A4 4 0 0 1 5.500 20H-2Z", "#F2B25C")
    + plate(d, "#A3F5DA", P(`M-24 40C-10 34 -4 26 -2 16H10V40Z`, "#66D9B4") + drip(12.4, K, 1.5) + P(`M${FAR} 0H-20V4.600H${FAR}Z`, K) + drip(8.6, "#7A4128", 1.5) + P(`M${FAR} 0H-20V2.800H${FAR}Z`, "#7A4128") + line("M-25 1.250A5 5 0 0 0 -17 6A5 5 0 0 0 -8.500 10.500A5 5 0 0 0 -1.250 17", W, 6.5) + ["-16 14", "-10 25", "-26 27", "-52 27", "-78 26.500", "-108 27", "-140 26.500"].map((p) => `<path d="M${p}l3 -1.200l1 2.400l-3 1z" fill="#5A2F1C" stroke="#5A2F1C" stroke-width="1"/>`).join(""))); }

{ const d = `M${FAR} 1.250H-58C-44 1.250 -38 -10.500 -20 -10.500C-2 -10.500 10 1 9 16C8.500 25 4 30.750 -3 30.750H${FAR}Z`;
  add("wave", { pull: 1.6, halo: "#6FD0FF", title: "#0F3F7A", pad: 17 }, plate(d, "#6FD0FF", P(`M${FAR} 27C-120 22 -100 30 -80 26S-50 22 -36 26S-14 24 -4 10C2 0 -4 -8 -14 -12H20V40H${FAR}Z`, "#2D8FEA") + line("M4 6C5 14 1 21 -5 24.500", "#BFEFFF", 2.2))
    + P("M-46 -1.500C-39 -7 -32 -11.500 -20 -11.500C-9 -11.500 -1 -7 3.500 -1C-2 -4.500 -5 -4 -6 -1C-10 -4 -13 -3 -13 .5C-17 -2.500 -21 -1.500 -20.500 2.500C-25 -1 -29 .5 -28 4C-33 .5 -40 1.500 -46 -1.500Z", W, ink(2)) + dot(-46, -8, 2, W, 1.6) + dot(5.5, -7.5, 1.8, W, 1.6) + dot(-53, -4, 1.3, W, 1.4)); }

{ const d = `M${FAR} 1.250H-26C-16 1.250 -10 9 -8.250 20V27.750A3 3 0 0 1 -11.250 30.750H${FAR}Z`, h = "M-16 13C-14 3 -8 -1 -1 -1C6 -1 11 4 11 11C11 19 5 22.500 -4 22.500L-14 26Z", hex = `<pattern id="s" patternUnits="userSpaceOnUse" width="24" height="26" patternTransform="translate(-20 3)"><path d="M0 0h24v26H0z" fill="#F0B95A"/><path d="M6 0L0 13L6 26M6 0H18L24 13L18 26H6" fill="none" stroke="#D3933D" stroke-width="2"/></pattern>`;
  add("shell", { pull: 1.8, halo: "#F0B95A", title: "#6B3A0C", pad: 22 }, hex + P(h, K, `${ink(2.3)} transform="translate(1 2.500)"`) + P(h, "#8FE06A", ink(2.3)) + P("M9.900 11C9.500 17 4 19 -8 20L-13 24L-4 21.300C5 21.300 10 18 9.900 11Z", "#5CB83E") + dot(2.5, 7, 3.4, W, 1.7) + dot(3.6, 7.3, 1.5, K) + line("M1 15C4 16.300 7 15.300 8.500 13", K, 1.8) + dot(-2.5, 13, 1.6, "#FF9DB4")
    + plate(d, "url(#s)", P(`M${FAR} 25H20V34H${FAR}Z`, "#FFE9B8") + line(`M${FAR} 25H20`, K, 1.6)) + line("M-25.500 6C-20 7 -17 10 -15.500 14", W, 2.2) + P("M-31 31H-18C-18 35.800 -31 35.800 -31 31ZM-78 31H-65C-65 35.800 -78 35.800 -78 31Z", "#7BD95B", ink(1.9))); }

const head = `/* Built by tools/art/borders.mjs - do not edit by hand.
   .td-a paints the whole plate, .td-b holds the one moving piece of a membership border. */
.name-tag .tag-plate{isolation:isolate}
.name-tag .td-a,.name-tag .td-b{position:absolute;z-index:-1;pointer-events:none}
.name-tag[class*="border-"]:not(.border-basic) .tag-plate{background:none;border-color:transparent;box-shadow:none}
.name-tag[class*="border-"]:not(.border-basic) .td-a{display:block;inset:-14.5px -14.5px -6.5px 9px;background-size:100% 100%;background-repeat:no-repeat}
@keyframes tag-beat{0%,64%,100%{transform:scale(1)}72%{transform:scale(1.13)}80%{transform:scale(.98)}88%{transform:scale(1.07)}}
@keyframes tag-shine{0%,80%{transform:translateX(-30px)}100%{transform:translateX(100%)}}
`;
const tail = `
.name-tag.border-blackgold .tag-plate .td-a{background-position:0 100%,0 0;background-size:26px 18px,100% 100%}
.name-tag .name-tag-title{position:relative;z-index:1}
.name-tag .tag-plate .name-tag-lv{text-shadow:none;border-radius:2px}
.name-tag[class*="border-"]:not(.border-basic):not(.border-flame):not(.border-candy) .name-tag-lv{padding:1.5px 4px}
.name-tag.border-dragon .tag-plate .name-tag-text{padding:0 2px;margin:0 -2px}
@media (prefers-reduced-motion:reduce){.name-tag .td-b,.name-tag .td-b::before{animation:none!important}}
html.low-power .name-tag .td-b,html.low-power .name-tag .td-b::before,html.fx-rest .name-tag .td-b,html.fx-rest .name-tag .td-b::before{animation:none}
`;
const file = head + css.map((l) => l.replace(/(\d\.\d*?[1-9])0+(?=px)/g, "$1")).join("\n") + tail;
writeFileSync(new URL("../../art/borders.css", import.meta.url), file);
console.log(file.length, "bytes");
