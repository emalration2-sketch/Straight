// Shared drawing helpers of the avatar stickers (tools/art/av/*.mjs) and the layer format.
// 240 box, ink line 6.5. See docs/2026-12-27-big-update.md.
export const K = "#1A1423", W = "#FFFFFF";
export const st = `stroke="${K}" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"`;
export const ln = (d, c = K, w = 6.5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const sh = (d, f) => `<path d="${d}" fill="${f}" ${st}/>`;
export const fl = (d, f) => `<path d="${d}" fill="${f}"/>`;
export const ci = (x, y, r, f, s = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s ? st : ""}/>`;
export const el = (x, y, a, b, f, s = 1, t = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s ? st : ""} ${t}/>`;
export const clip = (id, d, body) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
export const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const glint = (x, y, l = 20, c = W, w = 7) => ln(`M${x} ${y + l}L${x + l * .62} ${y}`, c, w) + ln(`M${x + 15} ${y + l * .8}L${x + 15 + l * .3} ${y + l * .3}`, c, w);
export const cloud = (cx, cy, rx, ry, n, bump, off = -90) => { let d = ""; const p = [...Array(n)].map((_, i) => { const a = (off + 360 * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }); p.forEach((q, i) => { const r = p[(i + 1) % n], len = Math.hypot(r[0] - q[0], r[1] - q[1]); d += (i ? "" : `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`) + `A${(len * bump).toFixed(1)} ${(len * bump).toFixed(1)} 0 0 1 ${r[0].toFixed(1)} ${r[1].toFixed(1)}`; }); return d + "Z"; };
export const star = (x, y, r, a) => `<path d="M${[...Array(10)].map((_, i) => { const t = (a - 90 + i * 36) * Math.PI / 180, q = i % 2 ? r * .56 : r; return `${(x + q * Math.cos(t)).toFixed(1)} ${(y + q * Math.sin(t)).toFixed(1)}`; }).join("L")}Z" fill="#FFE27A" ${st}/>`;
// helpers for the later twelve
export const mi = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+(240 - x).toFixed(1)} ${y}`); // mirror a path (absolute M L C Q only)
export const ol = (d) => `<path d="${d}" fill="none" ${st}/>`;
export const pt = (id, d, f, body) => fl(d, f) + clip(id, d, body) + ol(d); // flat shape + clipped shading + ink line
export const gr = (t, body) => `<g transform="${t}">${body}</g>`;
export const spiral = (x, y, r, n, s = 1) => { let d = `M${x} ${y}`, e = 0; for (let i = 1; i <= n; i++) { const q = (i % 2 ? 1 : -1) * r * i / n * s, a = (Math.abs(q - e) / 2).toFixed(1); d += `A${a} ${a} 0 0 ${s > 0 ? 1 : 0} ${(x + q).toFixed(1)} ${y}`; e = q; } return d; };
export const lid = (id, x, y, r, c, drop, tilt, px = 0, py = 5, pr = 10) => ci(x, y, r, W, 0) + clip(id, circ(x, y, r), ci(x + px, y + py, pr, K, 0) + ci(x + px - 3, y + py + 1, 3, W, 0) + `<g transform="rotate(${tilt} ${x} ${y})"><rect x="${x - r - 9}" y="${y - r - 14}" width="${2 * r + 18}" height="${r + 14 + drop}" fill="${c}"/>` + ln(`M${x - r - 9} ${y + drop}L${x + r + 9} ${y + drop}`) + `</g>`) + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" ${st}/>`;

/* ---------- layers ----------
   An avatar is { sil, art } (one still drawing) or { sil, layers, fx, body }:
     sil     [[path, width, transform?], …]  the white sticker outline round everything at rest
     layers  bottom to top: "svg" (still) or { art, mv, sil? } (moves; its own sil only when it leaves the sticker)
     fx      [{ art, mv }] seen only while it moves (steam, lines, sparks): nothing at rest
     body    mv for the whole sticker
   mv = { a, o, t, d, …amounts }: a = a name in art/avatar-motion.css (am-<a>), o = [x, y] the pivot in the
   240 box, t = seconds of one round (3 to 5), d = delay, the rest become CSS variables (x: 6 -> --x:6).
   holo or gold gives a foil edge. */
const silHTML = (s, add) => s.map(([d, w, t]) => `<path d="${d}"${/Z$/.test(d) ? "" : ' fill="none"'} stroke-width="${w + add}"${t ? ` transform="${t}"` : ""}/>`).join("");
const outline = (a, s, shadow = true) => {
  const b = a.holo || a.gold ? 16 : 12, paint = a.holo ? "url(#b-holo)" : a.gold ? "url(#b-gold)" : W;
  const g = (p, add, t = "") => `<g fill="${p}" stroke="${p}" stroke-linejoin="round" stroke-linecap="round"${t}>${silHTML(s, add)}</g>`;
  return (shadow ? g(K, b * 2 + 4.5, ' transform="translate(5 5)"') : "") + g(K, b * 2 + 4.5) + g(paint, b * 2);
};
const mvData = (m) => { const { a, o = [120, 120], t = 4.4, d = 0, ...v } = m; return [a, o.map((n) => +(n / 2.4).toFixed(2)), t, d, v]; };
// still symbol, layer groups and the table the page builds the moving picture from
export const compile = (k, a) => {
  if (!a.layers) return { svg: `<symbol id="b-av-${k}" viewBox="0 0 240 240" overflow="visible">${outline(a, a.sil)}${a.art}${a.out ?? ""}</symbol>`, move: null };
  const groups = [], order = [];
  const put = (body) => { groups.push(`<g id="b-avl-${k}-${groups.length}">${body}</g>`); return groups.length - 1; };
  let still = outline(a, a.sil);
  const flush = () => { if (still) order.push(put(still)); still = ""; };
  for (const l of a.layers) {
    if (typeof l === "string") { still += l; continue; }
    flush(); order.push([put((l.sil ? outline(a, l.sil, false) : "") + l.art), ...mvData(l.mv)]);
  }
  flush();
  const seen = order.map((n) => (Array.isArray(n) ? n[0] : n));
  const fx = (a.fx ?? []).map((l) => [put(l.art), ...mvData(l.mv)]);
  return { svg: `<symbol id="b-av-${k}" viewBox="0 0 240 240" overflow="visible">${seen.map((n) => `<use href="#b-avl-${k}-${n}"/>`).join("")}</symbol>${groups.join("")}`, move: { l: order, x: fx, b: a.body ? mvData(a.body) : 0 } };
};

/* ---------- fit: where the whole sticker lies in its box ---------- */
const points = (d) => {
  const o = []; let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, c, q] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (q.match(/-?(?:\d*\.\d+|\d+)/g) ?? []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase(), bx = () => (rel ? x : 0), by = () => (rel ? y : 0);
    const go = (X, Y) => { x = X; y = Y; o.push([x, y]); };
    if (C === "Z") { x = sx; y = sy; }
    else if (C === "H") n.forEach((v) => go(bx() + v, y));
    else if (C === "V") n.forEach((v) => go(x, by() + v));
    else if (C === "M" || C === "L" || C === "T") for (let i = 0; i < n.length; i += 2) { go(bx() + n[i], by() + n[i + 1]); if (C === "M" && !i) { sx = x; sy = y; } }
    else if (C === "C" || C === "Q" || C === "S") { const w = C === "C" ? 6 : 4; for (let i = 0; i < n.length; i += w) { const p = [[x, y]]; for (let j = 0; j < w; j += 2) p.push([bx() + n[i + j], by() + n[i + j + 1]]); const e = p.at(-1);
      for (let s = 1; s <= 12; s++) { let r = p; while (r.length > 1) r = r.slice(1).map((v, m) => [r[m][0] + (v[0] - r[m][0]) * s / 12, r[m][1] + (v[1] - r[m][1]) * s / 12]); o.push(r[0]); } x = e[0]; y = e[1]; } }
    else if (C === "A") for (let i = 0; i < n.length; i += 7) { const [rx, ry, , big, sw] = n.slice(i, i + 5), X = bx() + n[i + 5], Y = by() + n[i + 6], k = rx / ry, l = Math.hypot(X - x, (Y - y) * k) || 1e-6, r = Math.max(rx, l / 2), h = Math.sqrt(Math.max(0, r * r - l * l / 4)) * (big === sw ? -1 : 1), mx = (x + X) / 2 - (Y - y) * k / l * h, my = (y + Y) / 2 * k + (X - x) / l * h; const a0 = Math.atan2(y * k - my, x - mx); let da = Math.atan2(Y * k - my, X - mx) - a0; if (sw && da < 0) da += 2 * Math.PI; if (!sw && da > 0) da -= 2 * Math.PI; for (let s = 1; s <= 16; s++) o.push([mx + r * Math.cos(a0 + da * s / 16), (my + r * Math.sin(a0 + da * s / 16)) / k]); x = X; y = Y; }
  }
  return o;
};
const moved = (t) => (p) => { if (!t) return p; let q = p; for (const [, f, v] of [...t.matchAll(/(\w+)\(([^)]*)\)/g)].reverse()) { const n = v.trim().split(/[ ,]+/).map(Number); if (f === "translate") q = [q[0] + n[0], q[1] + (n[1] || 0)]; else if (f === "scale") q = [q[0] * n[0], q[1] * (n[1] ?? n[0])]; else if (f === "rotate") { const a = n[0] * Math.PI / 180, [cx, cy] = [n[1] || 0, n[2] || 0], [dx, dy] = [q[0] - cx, q[1] - cy]; q = [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; } } return q; };
export const box = (a) => {
  const b = a.holo || a.gold ? 16 : 12; let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const [d, w, t] of a.sil) { const h = (w + b * 2 + 4.5) / 2; for (const p of points(d)) { const [x, y] = moved(t)(p); x0 = Math.min(x0, x - h); y0 = Math.min(y0, y - h); x1 = Math.max(x1, x + h + 5); y1 = Math.max(y1, y + h + 5); } }
  if (a.bounds) { const [p, q, r, s] = a.bounds; return [Math.min(x0, p), Math.min(y0, q), Math.max(x1, r), Math.max(y1, s)]; } // something drawn outside the sticker
  return [x0, y0, x1, y1];
};
// [x %, y %, scale]: moves the sticker to the middle of its box and makes its longer side fill it
export const fit = (a) => { const [x0, y0, x1, y1] = box(a), k = 240 / Math.max(x1 - x0, y1 - y0); return [(120 - (x0 + x1) / 2) * k / 2.4, (120 - (y0 + y1) / 2) * k / 2.4, k].map((n, i) => +n.toFixed(i < 2 ? 1 : 3)); };
