import { writeFileSync } from "node:fs";
// Shared helpers of the card pattern drawings (patterns.mjs, patterns-a.mjs, patterns-b.mjs).
export const K = "#1A1423", W = "#fff", f1 = (n) => +n.toFixed(2);
// caps and joins are round everywhere: the symbol sets them once
export const S = `stroke="${K}" stroke-width="2"`;
export const s2 = (w) => `stroke="${K}" stroke-width="${w}"`;
export const HOLO = "url(#b-holo-s)", GOLD = "url(#b-gold-s)";
export const pt = (cx, cy, r, a) => { const t = a * Math.PI / 180; return [f1(cx + r * Math.cos(t)), f1(cy + r * Math.sin(t))]; };
export const poly = (a) => "M" + a.map((p) => p.map(f1).join(" ")).join("L") + "Z";
export const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more ? " " + more : ""}/>`;
export const line = (d, c, w, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${more ? " " + more : ""}/>`;
export const base = (c) => `<rect width="66" height="92" fill="${c}"/>`;
export const shade = (c) => P("M66 34L66 92L8 92Z", c);
export const at = (x, y, a, body, k = 1) => `<g transform="translate(${f1(x)} ${f1(y)})${a ? ` rotate(${a})` : ""}${k !== 1 ? ` scale(${k})` : ""}">${body}</g>`;
export const dots = (list, fill) => `<path d="${list.map(([x, y, r]) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`).join("")}"${fill ? ` fill="${fill}"` : ""}/>`;

export const edge = (stroke) => `<rect x="4" y="4" width="58" height="84" rx="5" fill="none" stroke="${stroke}" stroke-width="5"/><rect x="6.5" y="6.5" width="53" height="79" rx="3.5" fill="none" stroke="${K}" stroke-width="2"/>`;
export const holoEdge = edge(HOLO), goldEdge = edge(GOLD), whiteEdge = edge(W);

// small shapes shared by several patterns, drawn around 0,0
export const star = (r, k = .5, n = 5) => poly([...Array(n * 2)].map((_, i) => pt(0, 0, i % 2 ? r * k : r, -90 + i * 180 / n)));
export const spark = (r) => { const q = f1(r * .16); return `M0 ${-r}Q${q} ${-q} ${r} 0Q${q} ${q} 0 ${r}Q${-q} ${q} ${-r} 0Q${-q} ${-q} 0 ${-r}Z`; };
export const crescent = (r) => { const [ax, ay] = pt(0, 0, r, -62), [bx, by] = pt(0, 0, r, 62); return `M${ax} ${ay}A${r} ${r} 0 1 0 ${bx} ${by}A${f1(r * .98)} ${f1(r * .98)} 0 0 1 ${ax} ${ay}Z`; };
export const cherry = (r) => { let d = ""; for (let i = 0; i < 5; i++) { const a = -90 + i * 72, m = (q, t) => pt(0, 0, r * q, a + t).join(" "); d += `${i ? "L" : "M"}${m(.24, -36)}C${m(.7, -42)} ${m(1.02, -27)} ${m(1, -9)}L${m(.82, 0)}L${m(1, 9)}C${m(1.02, 27)} ${m(.7, 42)} ${m(.24, 36)}`; } return d + "Z"; };
export const petal = (r) => `M0 ${r}C${-r * .95} ${f1(r * .3)} ${f1(-r * .7)} ${f1(-r * .7)} ${f1(-r * .25)} ${-r}L0 ${f1(-r * .62)}L${f1(r * .25)} ${-r}C${f1(r * .7)} ${f1(-r * .7)} ${f1(r * .95)} ${f1(r * .3)} 0 ${r}Z`;
export const bone = (l, r) => { const h = l / 2, w = r * .62; return `M${f1(-h)} ${f1(-w)}A${r} ${r} 0 1 0 ${f1(-h - r * .95)} 0A${r} ${r} 0 1 0 ${f1(-h)} ${f1(w)}L${f1(h)} ${f1(w)}A${r} ${r} 0 1 0 ${f1(h + r * .95)} 0A${r} ${r} 0 1 0 ${f1(h)} ${f1(-w)}Z`; };
export const pawPads = (r) => [`M0 ${f1(-r * .12)}C${f1(r * .5)} ${f1(-r * .12)} ${f1(r * .86)} ${f1(r * .5)} ${f1(r * .7)} ${f1(r * .8)}C${f1(r * .52)} ${f1(r * 1.1)} ${f1(r * .3)} ${f1(r * .86)} 0 ${f1(r * .86)}C${f1(-r * .3)} ${f1(r * .86)} ${f1(-r * .52)} ${f1(r * 1.1)} ${f1(-r * .7)} ${f1(r * .8)}C${f1(-r * .86)} ${f1(r * .5)} ${f1(-r * .5)} ${f1(-r * .12)} 0 ${f1(-r * .12)}Z`, [[-.82, -.12, .24], [-.32, -.62, .27], [.32, -.62, .27], [.82, -.12, .24]].map(([x, y, q]) => [x * r, y * r, q * r])];
export const paw = (r, fill, edgeInk = "") => { const [d, t] = pawPads(r); return `<g${fill ? ` fill="${fill}"` : ""}${edgeInk ? " " + edgeInk : ""}><path d="${d}"/>${dots(t)}</g>`; };
export const flake = (r, plain) => { let d = ""; for (let i = 0; i < 6; i++) { const a = -90 + i * 60, m = (q, t = 0) => pt(0, 0, r * q, a + t).join(" "), b = (q, u) => { const [x, y] = pt(0, 0, r * q, a), [dx, dy] = pt(0, 0, r * u, a + 52), [ex, ey] = pt(0, 0, r * u, a - 52); return `M${f1(x + dx)} ${f1(y + dy)}L${x} ${y}L${f1(x + ex)} ${f1(y + ey)}`; }; d += `M0 0L${m(1)}${plain ? "" : b(.58, .34)}`; } return d; };
export const crown = (w, h) => `M${-w} ${h}L${f1(-w * 1.12)} ${f1(-h * .5)}L${f1(-w * .5)} ${f1(h * .12)}L0 ${-h}L${f1(w * .5)} ${f1(h * .12)}L${f1(w * 1.12)} ${f1(-h * .5)}L${w} ${h}Z`;
export const cloud = "M-15 7C-21 7 -22 -1 -16 -2C-17 -9 -8 -12 -5 -7C-2 -14 9 -13 9 -5C16 -8 21 1 15 7Z";

export const out = [], bits = [];
export const cut = (id, body) => { bits.push(`<g id="b-${id}">${body}</g>`); return `<use href="#b-${id}"/>`; };
export const light = (c, k = .55) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, "0")).join("").toUpperCase();
export const add = (id, back, face) => out.push(`<symbol id="b-pt-${id}" viewBox="0 0 66 92" overflow="visible" stroke-linejoin="round" stroke-linecap="round">${back}</symbol><g id="b-pf-${id}"${face.attr ? " " + face.attr : ""}>${face.body ?? face}</g>`);
export const strokes = (w, body) => ({ attr: `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, body });

// a sticker that falls on the winning screen: 24 box, white rim, ink edge. Use as "s-<name>"
export const sticker = (name, d, fill, inner = "", ink = 2.2) => bits.push(`<symbol id="b-s-${name}" viewBox="0 0 24 24" overflow="visible" stroke-linejoin="round" stroke-linecap="round">${line(d, K, 7.2, 'transform="translate(1 1)"')}${P(d, K, s2(7.2))}${P(d, W, `stroke="${W}" stroke-width="5.800"`)}${P(d, fill)}${inner}${line(d, K, ink)}</symbol>`);
export const move = (d, x, y, k = 1) => { let i = 0; return d.replace(/[MLCQHVAZ]|-?\d*\.?\d+/g, (m) => /[A-Z]/.test(m) ? m : f1(+m * k + (i++ % 2 ? y : x)) + " "); };

// writes everything added so far to art/<name>.js
export const emit = (name) => {
  const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${out.join("")}${bits.join("")}</svg>`
    .replace(/\d*\.\d{3,}/g, (n) => f1(+n)).replace(/(\d\.\d*?[1-9])0+(?=[^\d])/g, "$1").replace(/(\d)\.0+(?=\D)/g, "$1").replace(/ fill=""/g, "").replace(/>\s+</g, "><");
  if (/NaN|undefined/.test(svg)) throw new Error("bad svg");
  writeFileSync(new URL(`../../art/${name}.js`, import.meta.url), `/* Built by tools/art/${name}.mjs - do not edit by hand. */\ndocument.body.insertAdjacentHTML("afterbegin", ` + JSON.stringify(svg).replace(/\\"/g, "'").replace(/^"|"$/g, '"') + ");\n");
  console.log(out.length, "patterns,", svg.length, "bytes");
};
