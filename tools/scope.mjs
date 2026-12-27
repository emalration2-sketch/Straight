// node scope.mjs <index.html> : names used where they cannot be seen (real scopes, not a word search)
import fs from "node:fs"; import { createRequire } from "node:module";
// Needs acorn (any copy): ACORN=<folder with acorn's package.json>
const spot = process.env.ACORN || (process.env.APPDATA || "") + "/npm/node_modules/vercel/node_modules/acorn", acorn = createRequire(spot + "/package.json")(spot);
const html = fs.readFileSync(process.argv[2], "utf8"), m = html.match(/<script type="module">([\s\S]*?)<\/script>/), first = html.slice(0, m.index).split("\n").length;
const ast = acorn.parse(m[1], { ecmaVersion: "latest", sourceType: "module", locations: true }), miss = new Map();
const pat = (n, out) => { if (!n) return; if (n.type === "Identifier") out.add(n.name); else if (n.type === "ObjectPattern") n.properties.forEach((p) => pat(p.value || p.argument, out)); else if (n.type === "ArrayPattern") n.elements.forEach((e) => pat(e, out)); else if (n.type === "AssignmentPattern") pat(n.left, out); else if (n.type === "RestElement") pat(n.argument, out); };
const isFn = (n) => /Function/.test(n.type);
const kids = (n) => Object.entries(n).flatMap(([k, v]) => k === "loc" ? [] : Array.isArray(v) ? v.filter((x) => x && x.type) : v && v.type ? [v] : []);
const hoist = (n, vars) => { for (const c of kids(n)) { if (c.type === "VariableDeclaration" && c.kind === "var") c.declarations.forEach((d) => pat(d.id, vars)); if (c.type === "FunctionDeclaration") continue; if (!isFn(c)) hoist(c, vars); } };
const lex = (list, s) => list.forEach((c) => { if (c.type === "FunctionDeclaration" || c.type === "ClassDeclaration") s.add(c.id.name); if (c.type === "VariableDeclaration" && c.kind !== "var") c.declarations.forEach((d) => pat(d.id, s)); if (c.type === "ImportDeclaration") c.specifiers.forEach((x) => s.add(x.local.name)); });
const has = (sc, n) => sc.some((s) => s.has(n));
function walk(n, sc, par, key) {
  if (n.type === "Identifier") { if ((par.type === "MemberExpression" && key === "property" && !par.computed) || (par.type === "Property" && key === "key" && !par.computed) || /Labeled|Break|Continue/.test(par.type) || par.type === "MethodDefinition") return; if (!has(sc, n.name) && !(n.name in globalThis)) { const l = miss.get(n.name) || []; l.push(n.loc.start.line + first - 1); miss.set(n.name, l); } return; }
  if (isFn(n)) { const s = new Set(["arguments"]); n.params.forEach((p) => pat(p, s)); if (n.id && n.type === "FunctionExpression") s.add(n.id.name); hoist(n.body.type === "BlockStatement" ? n.body : { type: "x", b: n.body }, s); if (n.body.type === "BlockStatement") lex(n.body.body, s); const q = [s, ...sc]; n.params.forEach((p) => walk(p, q, n, "params")); (n.body.type === "BlockStatement" ? n.body.body : [n.body]).forEach((c) => walk(c, q, n, "body")); return; }
  let q = sc; if (n.type === "BlockStatement" || /^For/.test(n.type)) { const s = new Set(); lex(n.body?.length ? n.body : [n.init, n.left].filter(Boolean), s); q = [s, ...sc]; } if (n.type === "CatchClause") { const s = new Set(); pat(n.param, s); q = [s, ...sc]; }
  for (const [k, v] of Object.entries(n)) { if (k === "loc") continue; if (Array.isArray(v)) v.forEach((c) => c && c.type && walk(c, q, n, k)); else if (v && v.type) walk(v, q, n, k); }
}
const top = new Set(); hoist(ast, top); lex(ast.body, top); ast.body.forEach((c) => walk(c, [top], ast, "body"));
const BROWSER = new Set("window document localStorage sessionStorage location history alert confirm prompt requestAnimationFrame cancelAnimationFrame matchMedia Image Audio AudioContext MutationObserver ResizeObserver IntersectionObserver getComputedStyle addEventListener removeEventListener NodeFilter Element HTMLElement innerWidth innerHeight devicePixelRatio visualViewport Node CSS PaymentRequest screen DOMParser KeyboardEvent Art I18N PatternFx CheerFx self Event name FileReader XMLSerializer PointerEvent".split(" "));
for (const [k, l] of miss) if (!BROWSER.has(k)) console.log(k, l.slice(0, 5).join(","));
console.log("checked,", top.size, "names at the top");
