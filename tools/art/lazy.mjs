// The drawings of a bundle as text, one piece per id: the page builds a piece the first time something points
// at it (Art.defs in kit-lib.js). All of them at once cost a slow phone a second at the start.
export function lazy(markup) {
  const parts = [], tag = /<(\/?)(\w+)[^>]*?(\/?)>/g; let depth = 0, from = 0;
  for (let m; (m = tag.exec(markup)); ) {
    if (m[1]) depth--; else if (!m[3]) depth++;
    if (depth === 0) { parts.push(markup.slice(from, tag.lastIndex).trim()); from = tag.lastIndex; }
  }
  if (depth !== 0 || markup.slice(from).trim()) throw new Error("the drawing is not closed");
  const own = {}, inner = {};
  for (const p of parts) {
    const s = p.replace(/"/g, "'"), ids = [...s.matchAll(/ id='([^']+)'/g)].map((m) => m[1]), id = /^<\w+[^>]*? id='([^']+)'/.exec(s)?.[1];
    if (!id) throw new Error("a piece without a name: " + s.slice(0, 80));
    if (own[id]) throw new Error("twice: " + id);
    own[id] = s; for (const i of ids) if (i !== id) inner[i] = id;
  }
  return `Art.defs(${JSON.stringify(own)}, ${JSON.stringify(inner)});\n`;
}
