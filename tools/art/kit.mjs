// Draws the shared pieces of the sticker-comic look: foils, colour shapes, card faces, marks,
// icons and the logo. Run: node tools/art/kit.mjs  ->  art/kit.js
import { readFileSync, writeFileSync } from "node:fs";
const stripes = (id, cols, w, ang, extra = "") => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${cols.length * w}" height="40" patternTransform="rotate(${ang})">${cols.map((c, i) => `<rect x="${i * w}" width="${w + .3}" height="40" fill="${c}"/>`).join("")}${extra}</pattern>`;
const holo = ["#FF8AD1", "#FFE66B", "#7CF2B4", "#7CC8FF", "#C9A2FF"], gold = ["#FFD86B", "#F2A900", "#FFF3B8"];
const thin = (n, w, sw) => [...Array(n)].map((_, i) => `<rect x="${i * w + w * .62}" width="${sw}" height="40" fill="#fff"/>`).join("");
const pats = stripes("b-holo", holo, 14, 30, thin(5, 14, 1.6)) + stripes("b-holo-s", holo, 6, 30, thin(5, 6, .7)) + stripes("b-gold", gold, 10, 30) + stripes("b-gold-s", gold, 4, 30);
const K = "#1A1423", W = "#FFFFFF", C = { p: ["#FF4F93", "#D92E73"], b: ["#2D7BFF", "#1557D6"], y: ["#FFC21A", "#E09A00"], g: ["#17B26A", "#0B8A4E"] }, f1 = (n) => +n.toFixed(2);
const pt = (cx, cy, r, a) => { const t = a * Math.PI / 180; return [f1(cx + r * Math.cos(t)), f1(cy + r * Math.sin(t))]; };
const poly = (a) => "M" + a.map((p) => p.join(" ")).join("L") + "Z";
const gear = (cx, cy, R, r, n, off = 0) => poly([...Array(n * 2)].map((_, i) => pt(cx, cy, i % 2 ? r : R, off - 90 + i * 180 / n)));
const sym = (id, vb, body) => `<symbol id="b-${id}" viewBox="${vb}" overflow="visible">${body}</symbol>`;
let o = "";
/* the four colour shapes, 24 box, painted by whoever uses them */
const petal = (() => { let d = ""; const p = [...Array(5)].map((_, i) => pt(12, 12.4, 6.6, -126 + 72 * i)); p.forEach((q, i) => { const n = p[(i + 1) % 5]; d += (i ? "" : `M${q.join(" ")}`) + `A5 5 0 1 1 ${n.join(" ")}`; }); return d + "Z"; })();
const shape = { flower: petal, drop: "M12 .8C15 6 20 10 20 15.400A8 8 0 0 1 4 15.400C4 10 9 6 12 .8Z", star: poly([...Array(10)].map((_, i) => pt(12, 12.9, i % 2 ? 5.8 : 12.2, -90 + i * 36))), leaf: "M2 22C.5 9 8 1.500 22 2C22.500 16 15 23.500 2 22Z" };
for (const [k, d] of Object.entries(shape)) o += sym(k, "0 0 24 24", `<path d="${d}" stroke-linejoin="round" paint-order="stroke"/>`);
/* scattered stickers: white rim, ink edge, flat dark side */
const stick = { flower: "p", drop: "b", star: "y", leaf: "g" };
for (const [k, c] of Object.entries(stick)) {
  const d = shape[k], inner = { flower: `<circle cx="12" cy="12.4" r="3.4" fill="#FFE27A" stroke="${K}" stroke-width="1.8"/>`, drop: "", star: "", leaf: `<path d="M5 19L16 8" stroke="${K}" stroke-width="1.800" stroke-linecap="round"/>` }[k];
  o += `<clipPath id="b-cs-${k}"><path d="${d}"/></clipPath>` + sym("s-" + k, "0 0 24 24", `<g stroke-linejoin="round"><path d="${d}" fill="${K}" stroke="${K}" stroke-width="7.200" transform="translate(1 1)"/><path d="${d}" fill="${K}" stroke="${K}" stroke-width="7.200"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width="5.800"/><path d="${d}" fill="${C[c][0]}"/><g clip-path="url(#b-cs-${k})"><path d="M24 4L24 26L4 26Z" fill="${C[c][1]}"/></g><path d="${d}" fill="none" stroke="${K}" stroke-width="2.200"/>${inner}<path d="M${k === "star" ? "9.500 11L12 7" : k === "leaf" ? "6 12L9 7.500" : k === "drop" ? "8 15L10.500 10.500" : "6.500 8.500L8.500 6"}" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`);
}
/* badges and marks */
const tw = gear(20, 20, 19, 16.2, 12);
o += sym("badge", "0 0 40 40", `<path d="${tw}" stroke-width="3" stroke-linejoin="round"/>`);
o += sym("bolt", "0 0 24 32", `<path d="M14 2L2 18L10 18L6 30L22 12L13 12L18 2Z" fill="#FF3B30" stroke="${K}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>`);
o += sym("coin", "0 0 28 28", `<circle cx="14" cy="14" r="12.500" fill="#FFD400"/><path d="M23.500 6A12.500 12.500 0 0 1 6 23.500Z" fill="#F2A900"/><circle cx="14" cy="14" r="12.500" fill="none" stroke="${K}" stroke-width="3"/><path d="${poly([...Array(10)].map((_, i) => pt(14, 14.6, i % 2 ? 3.6 : 7.4, -90 + i * 36)))}" fill="#fff" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`);
// the same coin at button size: the thin line of the round buttons
o += sym("coin-l", "0 0 36 36", `<circle cx="18" cy="18" r="17" fill="#FFD400"/><path d="M30.500 7A17 17 0 0 1 7 30.500Z" fill="#F2A900"/><circle cx="18" cy="18" r="17" fill="none" stroke="${K}" stroke-width="2"/><path d="${poly([...Array(10)].map((_, i) => pt(18, 18.7, i % 2 ? 4.9 : 10, -90 + i * 36)))}" fill="#fff" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`);
/* comic bursts: jagged outlines, nothing inside */
const jag = (w, h, n, dep, seed = 1) => { let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = []; for (let i = 0; i < n * 2; i++) { const t = -90 + i * 180 / n, k = i % 2 ? 1 - dep : 1 - rnd() * .07; const x = Math.cos(t * Math.PI / 180), y = Math.sin(t * Math.PI / 180), p = 3; const q = (Math.abs(x) ** p + Math.abs(y) ** p) ** (-1 / p); a.push([f1(w / 2 + x * q * k * (w / 2 - 3)), f1(h / 2 + y * q * k * (h / 2 - 3))]); } return poly(a); };
o += sym("jag", "0 0 150 48", `<path d="${jag(150, 48, 17, .17, 7)}" fill="${K}" stroke="${K}" stroke-width="3" stroke-linejoin="round" transform="translate(4 4)"/><path d="${jag(150, 48, 17, .17, 7)}" fill="#FFD400" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`);
o += sym("jagr", "0 0 78 34", `<path d="${jag(78, 34, 13, .18, 3)}" fill="${K}" stroke="${K}" stroke-width="3" stroke-linejoin="round" transform="translate(3 3)"/><path d="${jag(78, 34, 13, .18, 3)}" fill="#FF3B30" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`);
/* icons, 40 box, ink 3 */
const ic = (id, b) => sym("i-" + id, "0 0 40 40", `<g stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none">${b}</g>`);
o += ic("mission", `<path d="M8 8H32V37H8Z" fill="#FF4F93"/><path d="M12 12H28V33H12Z" fill="#fff"/><path d="M14 4.500H26V11H14Z" fill="#FFD400"/><path d="M16 19L18.500 21.500L24 16M16 28H24"/>`);
o += ic("album", `<path d="M6 5H34V36H6Z" fill="#2D7BFF"/><path d="M6 5H12V36H6Z" fill="#1557D6"/><path d="${poly([...Array(10)].map((_, i) => pt(23, 20.500, i % 2 ? 4.4 : 9, -90 + i * 36)))}" fill="#FFD400"/>`);
const teeth = (() => { const a = []; for (let i = 0; i < 8; i++) { const t = i * 45; a.push(pt(20, 20, 11.5, t - 15), pt(20, 20, 17, t - 10), pt(20, 20, 17, t + 10), pt(20, 20, 11.5, t + 15)); } return poly(a); })();
o += ic("gear", `<path d="${teeth}" fill="#17B26A"/><circle cx="20" cy="20" r="5" fill="#fff"/>`);
o += ic("friend", `<path d="M19 34C19 25 24 22 28.500 22C33 22 37 25 37 34Z" fill="#2D7BFF"/><circle cx="28.500" cy="14" r="6.500" fill="#FFD9A8"/><path d="M3 36C3 26 8 22 14 22C20 22 25 26 25 36Z" fill="#FF4F93"/><circle cx="14" cy="13" r="8" fill="#FFE8CF"/>`);
o += ic("mail", `<path d="M4 9H36V32H4Z" fill="#fff"/><path d="M4 9L20 23L36 9Z" fill="#FFC21A"/>`);
o += ic("book", `<path d="M20 10C15 6 9 6 4 8V32C9 30 15 30 20 34C25 30 31 30 36 32V8C31 6 25 6 20 10Z" fill="#fff"/><path d="M20 10V34M9 14.500C11.500 14 13 14.500 15 15.500M9 21.500C11.500 21 13 21.500 15 22.500M31 14.500C28.500 14 27 14.500 25 15.500M31 21.500C28.500 21 27 21.500 25 22.500"/>`);
o += ic("back", `<path d="M19 6L5 20L19 34V26H35V14H19Z" fill="#FFD400"/>`);
o += ic("sort", `<path d="M4 22H13V35H4Z" fill="#FF4F93"/><path d="M15.500 14H24.500V35H15.500Z" fill="#FFC21A"/><path d="M27 5H36V35H27Z" fill="#17B26A"/>`);
o += ic("emote", `<path d="M20 4C31 4 37 10 37 18C37 26 31 32 20 32L10 37L11.500 30C6 27.500 3 23.500 3 18C3 10 9 4 20 4Z" fill="#FFD400"/><path d="M13 13V16M27 13V16"/><path d="M11.500 20.500H28.500C28 26 24 28 20 28C16 28 12 26 11.500 20.500Z" fill="#FF3B30" stroke-width="2.500"/>`);
o += ic("lock", `<path d="M12 18V13C12 3.500 28 3.500 28 13V18" stroke-width="7"/><path d="M12 18V13C12 3.500 28 3.500 28 13V18" stroke="#fff" stroke-width="2"/><path d="M7 18H33V36H7Z" fill="#FFC21A"/><path d="M20 24.500V29.500" stroke-width="4"/>`);
/* paper dots that fade out: flat dots, smaller toward one corner */
{ const w = 220, g = 12, cls = {}; for (let y = 0, r = 0; y <= w; y += g / 2, r++) for (let x = (r % 2) * g / 2; x <= w; x += g) { const q = Math.round(Math.min(1, (1 - (x / w * .6 + y / w * .7)) * 1.25) * 9); if (q > 0) (cls[q] ??= []).push(`M${x} ${y}h0`); }
  o += sym("tone", "0 0 220 220", `<g stroke="currentColor" stroke-linecap="round" fill="none">${Object.entries(cls).map(([q, d]) => `<path stroke-width="${q}" d="${d.join("")}"/>`).join("")}</g>`); }
/* logo: drawn letters, one stroke weight, five steps climbing like the five cards of a straight */
const T5 = "M47 6H8V37H48M8 21.5H45M5 55H52", L = [["M29 5C28 20 20 30 7 36M30 15C34 25 41 32 50 36M5 55H53", 0, 58, -4], [T5, 64, 57, 2], ["M6 7H26V30H6V54H28M41 30H46M46 4V56M61 2V60", 129, 67, -2], ["M20 13A14 17.500 0 1 0 20 48A14 17.500 0 1 0 20 13ZM48 2V60", 203, 54, 3], [T5, 264, 57, -3]];
o += `<g id="b-logo" fill="none">${L.map(([d, x, w, r], i) => `<path d="${d}" transform="translate(${x} ${-i * 6}) rotate(${r} ${w / 2} 30)"/>`).join("")}</g><g id="b-logo-x"><path d="M329 -46L353 -50L344 6L332 7Z"/><path d="M331 16L344.500 15L343.500 29L330 30Z"/></g><path id="b-logo-g" d="M11 7L18 -2M137 -10L144 -17M271 -23L277 -29" fill="none"/>`;
/* card pieces */
o += `<clipPath id="b-cc"><rect x="1" y="1" width="64" height="90" rx="7"/></clipPath><radialGradient id="b-midg" cx=".5" cy=".53" r=".6"><stop offset=".4" stop-color="#4a4a4a"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="b-mid" maskUnits="userSpaceOnUse" x="0" y="0" width="66" height="92"><rect width="66" height="92" fill="url(#b-midg)"/></mask><clipPath id="b-ccs"><rect x=".9" y=".9" width="30.200" height="42.200" rx="4.600"/></clipPath><pattern id="b-dots" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="translate(1.500 1)"><circle cx="2.250" cy="2.250" r="1.900" fill="#fff"/><circle cx="6.750" cy="6.750" r="1.900" fill="#fff"/></pattern>`;
const glints = (c = W) => `<path d="M22 17L31 5M29.500 17L36 8.500" stroke="${c}" stroke-width="3.200" stroke-linecap="round" fill="none"/>`;
const dark = (c) => `<path d="M66 34L66 92L8 92Z" fill="${c}"/>`;
for (const [k, [a, b]] of Object.entries(C)) o += sym("cf-" + k, "0 0 66 92", `<rect width="66" height="92" fill="${a}"/>${dark(b)}`) + sym("cs-" + k, "0 0 32 44", `<rect width="32" height="44" fill="${a}"/>`);
const prism = (w, h, s) => { const cols = ["#FF4F93", "#FFC21A", "#17B26A", "#2D7BFF"], tot = w + h, st = tot / 4; return cols.map((c, i) => `<path d="M${f1(i * st)} 0L${f1((i + 1) * st)} 0L${f1((i + 1) * st - h)} ${h}L${f1(i * st - h)} ${h}Z" fill="${c}"/>`).join("") + [1, 2, 3].map((i) => `<path d="M${f1(i * st)} 0L${f1(i * st - h)} ${h}" stroke="#fff" stroke-width="${s}"/>`).join(""); };
o += sym("cf-x", "0 0 66 92", prism(66, 92, 2)) + sym("cs-x", "0 0 32 44", prism(32, 44, 2));
const quad = (s) => [["flower", 0, 0], ["drop", 1, 0], ["star", 0, 1], ["leaf", 1, 1]].map(([k, x, y]) => `<use href="#b-${k}" x="${x * (s + 2.2)}" y="${y * (s + 2.2)}" width="${s}" height="${s}"/>`).join("");
o += `<g id="b-quad" fill="#fff" stroke="${K}" stroke-width="4.5">${quad(7)}</g>`;
const S = `stroke="${K}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
// joker: tongue out, three-pointed hat with bells
o += sym("cf-j", "0 0 66 92", `<rect width="66" height="92" fill="#3B3148"/><path d="M66 34L66 92L8 92Z" fill="#2A2235"/>
<path d="M18 50C8 48 5 38 8 26C14 30 20 32 24 40Z" fill="#FF4F93" ${S}/><path d="M48 50C58 48 61 38 58 26C52 30 46 32 42 40Z" fill="#2D7BFF" ${S}/><path d="M19 48C20 34 26 20 33 12C40 20 46 34 47 48Z" fill="#FFC21A" ${S}/><path d="M33 12C40 20 46 34 47 48L36 48C38 36 37 24 33 12Z" fill="#E09A00"/><path d="M19 48C20 34 26 20 33 12C40 20 46 34 47 48Z" fill="none" ${S}/>
<circle cx="8" cy="25" r="4.500" fill="#fff" ${S}/><circle cx="58" cy="25" r="4.500" fill="#fff" ${S}/><circle cx="33" cy="11" r="5" fill="#fff" ${S}/>
<path d="M15 54C15 46 51 46 51 54C51 70 44 79 33 79C22 79 15 70 15 54Z" fill="#FFE8CF" ${S}/><path d="M13 47H53V55C40 51 26 51 13 55Z" fill="#17B26A" ${S}/>
<path d="M22 62L29 60M44 60L38 62" ${S} fill="none"/><path d="M24 60V63.500" ${S}/><path d="M22 68C28 72 38 72 44 67C44 72 38 75 33 75C28 75 23 73 22 68Z" fill="#B5283C" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="M31 72C31 70 40 70 40 72C41 79 39 83 35.500 83C32 83 30.500 79 31 72Z" fill="#FF6FA5" ${S}/><circle cx="19.500" cy="67" r="0" /><path d="M46 63C48 63 49 64 49 65.500" stroke="#FF9DB4" stroke-width="3" stroke-linecap="round" fill="none"/>`);
o += `<g id="b-bomb"><path d="M42 33C42 22 50 20 54 24" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M42 33C42 22 50 20 54 24" fill="none" stroke="#FFE3B8" stroke-width="2" stroke-linecap="round"/><path d="${poly([...Array(16)].map((_, i) => pt(54, 19, i % 2 ? 5 : 11, -80 + i * 22.5)))}" fill="#FFD400" ${S}/>
<path d="M34 34L46 30L50 40L38 44Z" fill="#6B6475" ${S}/><circle cx="32" cy="58" r="23" fill="#2A2235" ${S}/><path d="M52 47A23 23 0 0 1 18 76.500C36 76 50 66 52 47Z" fill="${K}"/><path d="M14.500 54L20 44M20.500 51L23 46.500" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/>
<path d="M17 57L30 61C30 67 26 69 23 68.500C19 68 16.500 63 17 57ZM49 55L36 61C36 67 40 69 43 68C47 67 49.500 61 49 55Z" fill="#fff"/><circle cx="25.500" cy="63.500" r="2.600" fill="${K}"/><circle cx="40.500" cy="63" r="2.600" fill="${K}"/><path d="M25 75C29 72 38 72 42 75" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
// bomb: scowling
o += sym("cf-m", "0 0 66 92", `<rect width="66" height="92" fill="#FF3B30"/><path d="M66 34L66 92L8 92Z" fill="#D61F1C"/>
<use href="#b-bomb"/>`);
/* backs */
const badge = (r, fill, body) => `<path d="${gear(33, 46, r, r * .86, 12)}" fill="${fill}" ${S}/>${body}`;
const steps = [0, 1, 2, 3, 4].map((i) => `<rect x="${f1(19.5 + i * 5.2)}" y="${f1(51.500 - i * 4.200)}" width="6.400" height="9.500" rx="1.200" fill="${K}" stroke="#fff" stroke-width="1.200"/>`).join("");
o += sym("bk", "0 0 66 92", `<rect width="66" height="92" fill="#FF3B30"/><rect width="66" height="92" fill="url(#b-dots)"/>${badge(22, W, steps)}`);
o += sym("pstar", "0 0 24 24", `<path d="${poly([...Array(10)].map((_, i) => pt(12, 12.5, i % 2 ? 6 : 11, -90 + i * 36)))}" fill="url(#b-gold-s)" ${S}/>`);
/* effect pieces */
const puff = [[-96, 40, 17], [-62, 47, 20], [-25, 41, 15], [4, 47, 21], [44, 42, 17], [78, 46, 19], [112, 40, 15], [142, 47, 20], [180, 43, 18], [218, 46, 17]].map(([a, d, r]) => [...pt(60, 60, d - 6, a), r]);
const spike = (r0, r1, n, sd) => { let q = sd; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; return poly([...Array(n * 2)].map((_, i) => pt(60, 60, i % 2 ? r0 * (.9 + rnd() * .2) : r1 * (.78 + rnd() * .4), -80 + i * 180 / n + (rnd() - .5) * 9))); };
o += sym("boom", "0 0 120 120", `<g fill="${K}" stroke="${K}" stroke-width="5">${puff.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g><g fill="#fff">${puff.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}<circle cx="60" cy="60" r="36"/></g><path d="${spike(25, 41, 11, 11)}" fill="#FFD400" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="${spike(13, 23, 9, 5)}" fill="#FF3B30" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/>`);

const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${pats}</defs>${o}</svg>`.replace(/(\d\.\d*?[1-9])0+(?=\D)/g, "$1").replace(/(\d)\.0+(?=\D)/g, "$1").replace(/>\s*\n\s*</g, "><");
const lib = readFileSync(new URL("./kit-lib.js", import.meta.url), "utf8");
writeFileSync(new URL("../../art/kit.js", import.meta.url), "/* Built by tools/art/kit.mjs - do not edit by hand. */\ndocument.body.insertAdjacentHTML(\"afterbegin\", " + JSON.stringify(defs) + ");\n" + lib);
console.log("kit.js", defs.length + lib.length);
