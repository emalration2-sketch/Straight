import { writeFileSync } from "node:fs";
// Shared helpers of the name-tag border drawings (borders.mjs, borders-a.mjs, borders-b.mjs).
export const K = "#1A1423", W = "#fff", T = 12, R = 12, B = 4, FAR = -340, f1 = (n) => +n.toFixed(2);
export const pt = (cx, cy, r, a) => { const t = a * Math.PI / 180; return [f1(cx + r * Math.cos(t)), f1(cy + r * Math.sin(t))]; };
export const poly = (a) => "M" + a.map((p) => p.map(f1).join(" ")).join("L") + "Z";
export const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more ? " " + more : ""}/>`;
export const line = (d, c, w, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${more ? " " + more : ""}/>`;
export const ink = (w) => `stroke="${K}" stroke-width="${w}"`;
export const at = (x, y, a, body, k = 1) => `<g transform="translate(${f1(x)} ${f1(y)})${a ? ` rotate(${a})` : ""}${k !== 1 ? ` scale(${k})` : ""}">${body}</g>`;
export const dot = (x, y, r, fill, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${w ? " " + ink(w) : ""}/>`;
export const star = (r, k = .5, n = 5) => poly([...Array(n * 2)].map((_, i) => pt(0, 0, i % 2 ? r * k : r, -90 + i * 180 / n)));
export const spark = (r) => { const q = f1(r * .16); return `M0 ${-r}Q${q} ${-q} ${r} 0Q${q} ${q} 0 ${r}Q${-q} ${q} ${-r} 0Q${-q} ${-q} 0 ${-r}Z`; };

/* hologram and gold foil, same stripes as the kit's b-holo-s and b-gold-s */
export const foil = (id, cols, w, thin) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${cols.length * w}" height="40" patternTransform="rotate(30)">${cols.map((c, i) => `<path d="M${i * w} 0h${w + .3}v40h${-w - .3}z" fill="${c}"/>`).join("")}${thin ? `<path d="${cols.map((_, i) => `M${f1(i * w + 3.7)} 0h.7v40h-.7z`).join("")}" fill="#fff"/>` : ""}</pattern>`;
export const DEFS = { h: foil("h", ["#FF8AD1", "#FFE66B", "#7CF2B4", "#7CC8FF", "#C9A2FF"], 6, 1), g: foil("g", ["#FFD86B", "#F2A900", "#FFF3B8"], 4) };
export const HOLO = "url(#h)", GOLD = "url(#g)";

export const uri = (svg) => `url("data:image/svg+xml,${svg.replace(/(\d\.\d*?[1-9])0+(?=\D)/g, "$1").replace(/(\d)\.0+(?=\D)/g, "$1").replace(/([ "MLHVCSQA,-])0\./g, "$1.").replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
export const NS = 'xmlns="http://www.w3.org/2000/svg"', JOIN = 'stroke-linejoin="round" stroke-linecap="round"';
export const used = (body) => Object.keys(DEFS).filter((k) => body.includes(`url(#${k})`)).map((k) => DEFS[k]).join("");
// pull: how far the whole drawing moves left so that its end piece and shadow stay inside the box
export const wide = (body, pull = 0) => uri(`<svg ${NS}><svg x="100%" width="1" height="100%" viewBox="${f1(R + pull)} ${-T} 1 ${T + 32 + B}" preserveAspectRatio="none" overflow="visible" ${JOIN}>${used(body)}${body}</svg></svg>`);
export const small = (vb, body) => { const [, , w, h] = vb.split(" "); return uri(`<svg ${NS} width="${w}" height="${h}" viewBox="${vb}" ${JOIN}>${used(body)}${body}</svg>`); };

export const RECT = `M${FAR} 1.250H-4.250A3 3 0 0 1 -1.250 4.250V27.750A3 3 0 0 1 -4.250 30.750H${FAR}Z`;
export const band = (y, c) => P(`M${FAR} ${y}H20V40H${FAR}Z`, c);
// a plate: ink shadow, face, whatever lies on the face, an optional foil rim, ink outline
export const plate = (d, face, inside = "", rim = "", w = 6.4) => P(d, K, `${ink(2)} transform="translate(2.2 2.2)"`) + `<clipPath id="c"><path d="${d}"/></clipPath><g clip-path="url(#c)">${P(d, face)}${inside}${rim ? line(d, K, w + 2.6) + line(d, rim, w) : ""}</g>` + line(d, K, 2);

// a hard ring round the letters, so they stay clear where they touch a rim or a busy face
export const ring = (c, q) => { const p = f1(q * .72); return [[q, 0], [-q, 0], [0, q], [0, -q], [p, p], [-p, p], [p, -p], [-p, -p]].map(([x, y]) => `${x}${x ? "px" : ""} ${y}${y ? "px" : ""} ${c}`).join(","); };
export const css = [], out = (sel, rules) => css.push(`${sel}{${rules}}`);
export const add = (id, { text = K, title = text, lvPlate = W, pad = 0, pull = 0, halo = "", extra = "", under = "" }, body, more = "") => {
  const me = `.name-tag.border-${id}`;
  out(`${me} .tag-plate.tag-plate`, `--tag-text:${text};--tag-title:${title};${lvPlate ? `--tag-lv-plate:${lvPlate};` : ""}${pad ? `--tag-pad:${pad}px;padding-right:${pad}px;` : ""}${halo ? `text-shadow:${ring(halo, 1.2)};` : ""}${extra}`);
  if (body) out(`${me} .td-a`, `background-image:${under ? under + "," : ""}${wide(body, pull)}`);
  if (more) css.push(more);
};

/* ---------- motion: a light runs over the plate (.td-s), then the end piece answers (.td-c, .td-b) ----------
   Every moving piece is painted in the same box as .td-a, cut to its right end, so at rest it lies
   exactly where it was drawn. Only transform and opacity move. */
// the outline of a plate as points
export const trace = (d) => {
  const o = []; let x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLHVCAZ])([^MLHVCAZ]*)/g)) {
    const n = (a.match(/-?[\d.]+/g) ?? []).map(Number);
    if (c === "H") o.push([x = n[0], y]);
    if (c === "V") o.push([x, y = n[0]]);
    if (c === "M" || c === "L") for (let i = 0; i < n.length; i += 2) o.push([x, y] = [n[i], n[i + 1]]);
    if (c === "C") for (let i = 0; i < n.length; i += 6) { const q = n.slice(i, i + 6), s = [x, y]; for (let k = 1; k <= 5; k++) { const t = k / 5, u = 1 - t; o.push([0, 1].map((m) => u ** 3 * s[m] + 3 * u * u * t * q[m] + 3 * u * t * t * q[m + 2] + t ** 3 * q[m + 4])); } [x, y] = [q[4], q[5]]; }
    if (c === "A") { const [r, , , big, sw, X, Y] = n, l = Math.hypot(X - x, Y - y), h = Math.sqrt(Math.max(0, r * r - l * l / 4)) * (big === sw ? -1 : 1), mx = (x + X) / 2 - (Y - y) / l * h, my = (y + Y) / 2 + (X - x) / l * h, a0 = Math.atan2(y - my, x - mx); let da = Math.atan2(Y - my, X - mx) - a0; if (sw && da < 0) da += 2 * Math.PI; if (!sw && da > 0) da -= 2 * Math.PI; const k = Math.max(2, Math.round(r * Math.abs(da) / 4)); for (let i = 1; i <= k; i++) o.push([mx + r * Math.cos(a0 + da * i / k), my + r * Math.sin(a0 + da * i / k)]); [x, y] = [X, Y]; }
  }
  return o;
};
export const px = (x, pull) => { const v = f1(R + pull - x); return v ? `calc(100% - ${v}px)` : "100%"; }, py = (y) => `${f1((y + T) / (T + 32 + B) * 100)}%`;
// that outline, 1px inside the ink line, as a clip-path: the light never leaves the plate
export const inside = (d, pull) => {
  const p = trace(d).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .3), n = p.length;
  return `polygon(${p.map(([x, y], i) => {
    const [a, b] = [p[(i + n - 1) % n], p[(i + 1) % n]], u = [x - a[0], y - a[1]], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
    const nx = -u[1] / lu - v[1] / lv, ny = u[0] / lu + v[0] / lv, l = Math.hypot(nx, ny) || 1, k = Math.min(1.6, 2 / l);
    return x <= FAR ? `0 ${py(y < 16 ? y + 1 : y - 1)}` : `${px(x + nx / l * k, pull)} ${py(y + ny / l * k)}`;
  }).join(",")})`;
};
export const LW = 46, lean = (x, w, s = 12) => `M${x + s} -12H${x + s + w}L${x + w} 36H${x}Z`;
// the light: a hard-edged bar, full on the rim, thinner over the letters, never over the ink line between them
export const bar = (d, c = W, mid = .62) => `<clipPath id="r"><path d="M0 -12H46V4.500H0ZM0 27.500H46V36H0Z"/></clipPath><clipPath id="m"><path d="M0 5.700H46V26.300H0Z"/></clipPath>` + P(d, c, `fill-opacity="${mid}" clip-path="url(#m)"`) + P(d, c, 'clip-path="url(#r)"');
export const light = (body) => uri(`<svg ${NS} viewBox="0 -12 ${LW} 48" preserveAspectRatio="none" ${JOIN}>${body}</svg>`);
export const BAR = lean(8, 14) + lean(27, 4);
// t: seconds of one round. All pieces of a border share it, so the end piece moves when the light gets there.
export const shine = (id, d, t, { pull = 0, bar: b = bar(BAR), run = "" } = {}) => {
  const me = `.name-tag.border-${id}`;
  out(me, `--t:${t}s`);
  out(`${me} .td-s`, `display:block;clip-path:${inside(d, pull)}`);
  out(`${me} .td-s::before`, `background-image:${light(b)}${run ? `;${run}` : ""}`);
};
// el: td-b (under the light), td-c (over it) or one of their ::before / ::after
export const piece = (id, el, w, [x, y], anim, body, { pull = 0, more = "" } = {}) => {
  const me = `.name-tag.border-${id} .`, [box, pseudo] = el.split("::");
  if (pseudo) out(`${me}${el}`, `content:"";position:absolute;inset:0;background:${wide(body, pull)} 0 0/100% 100% no-repeat;transform-origin:${px(x, pull)} ${py(y)};animation:${anim}${more}`);
  else out(`${me}${el}`, `display:block;width:${w}px${body ? `;background:${wide(body, pull)} 0 0/100% 100% no-repeat;transform-origin:${px(x, pull)} ${py(y)}` : ""}${anim ? `;animation:${anim}` : ""}${more}`);
};
export const TT = "var(--t) infinite", cut = (body, d) => `<clipPath id="q"><path d="${d}"/></clipPath><g clip-path="url(#q)">${body}</g>`;
export const glint = (x, y, r, c = W) => at(x, y, 0, P(spark(r), c, ink(1.7)));

// writes the borders added so far to art/<name>.css. The base rules and the shared @keyframes are in art/borders.css.
export const emit = (name, head = "", tail = "") => {
  const file = (head || `/* Built by tools/art/${name}.mjs - do not edit by hand. */\n`) + css.map((l) => l.replace(/(\d\.\d*?[1-9])0+(?=px)/g, "$1")).join("\n") + (tail || "\n");
  if (/NaN|undefined/.test(file)) throw new Error("bad css");
  writeFileSync(new URL(`../../art/${name}.css`, import.meta.url), file);
  console.log(name, file.length, "bytes");
};
