// Collects every Korean text the game can put on the page, in the shape i18n/i18n.js looks it up.
//   node tools/i18n/extract.mjs            writes tools/i18n/keys.json
//   node tools/i18n/extract.mjs check      also lists what each i18n/<lang>.js lacks or holds in vain
// Needs acorn (any copy): ACORN=<folder with acorn's package.json>
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../..");
const places = [process.env.ACORN, join(process.env.APPDATA || "", "npm/node_modules/vercel/node_modules/acorn")].filter(Boolean);
const spot = places.find((p) => existsSync(join(p, "package.json")));
if (!spot) throw new Error("acorn not found: set ACORN");
const acorn = createRequire(pathToFileURL(join(spot, "package.json")))(spot);

const HAN = /[\u3131-\u318e\uac00-\ud7a3]/;
const page = readFileSync(join(root, "index.html"), "utf8"), kit = readFileSync(join(root, "art/kit.js"), "utf8");
const EMOJI = new RegExp("(" + Object.keys(vm.runInNewContext("(" + /var EMOJI = (\{[^]*?\});/.exec(kit)[1] + ")")).join("|") + ")\\uFE0F?", "g");

const keys = new Map();   // key -> first line
let line = 0, group = "";
const names = new Map();
function add(key) {
  key = key.replace(/\s+/g, " ").trim();
  if (!HAN.test(key)) return;
  // holes are numbered from the left of what is left
  let n = 0; const seen = {};
  key = key.replace(/\{(\d+)\}/g, (_, h) => "{" + (seen[h] ??= n++) + "}");
  // numbers written in the text itself are looked up as holes too, unless the exact text is there: keep the text
  if (!keys.has(key)) keys.set(key, line);
}
// ---- a small HTML reader: only what the game's own strings use ----
function parse(html) {
  const top = { tag: "#", kids: [] }, stack = [top], VOID = /^(br|img|input|svg-|hr|use|path|circle|rect)$/;
  html.replace(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|<[^>]*$|([^<]+)/g, (all, close, tag, attrs, self, text) => {
    const cur = stack[stack.length - 1];
    if (text !== undefined) { cur.kids.push({ text }); return ""; }
    if (!tag) return "";
    tag = tag.toLowerCase();
    if (close) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; } return ""; }
    for (const m of attrs.matchAll(/\b(placeholder|aria-label|title|alt)="([^"]*)"/g)) add(m[2]);
    const node = { tag, kids: [], ko: /data-ko/.test(attrs) };
    cur.kids.push(node);
    if (!self && !VOID.test(tag)) stack.push(node);
    return "";
  });
  return top;
}
const textOf = (n) => n.text !== undefined ? n.text : n.kids.map(textOf).join("");
const INLINE = /^(a|b|i|em|strong|span|s)$/;
function read(node) {
  if (node.ko || /^(script|style|svg)$/.test(node.tag)) return;
  // emoji become pictures before the words are looked up
  const kids = node.kids.flatMap((k) => {
    if (k.text === undefined) return [k];
    const out = []; let last = 0;
    k.text.replace(EMOJI, (all, ch, at) => { if (at > last) out.push({ text: k.text.slice(last, at) }); out.push({ tag: "svg", kids: [] }); last = at + all.length; return all; });
    if (last < k.text.length) out.push({ text: k.text.slice(last) });
    return out;
  });
  const direct = kids.map((k, i) => k.text !== undefined && k.text.trim() ? i : -1).filter((i) => i >= 0);
  if (direct.length) {
    const leaf = (k) => k && k.text === undefined && INLINE.test(k.tag) && !k.kids.some((x) => x.text === undefined) && textOf(k).trim();
    let a = direct[0], b = direct[direct.length - 1];
    while (a > 0 && leaf(kids[a - 1])) a--;
    while (b < kids.length - 1 && leaf(kids[b + 1])) b++;
    const run = kids.slice(a, b + 1);
    if (run.some((k) => HAN.test(k.text || ""))) {
      if (run.length === 1) add(run[0].text);
      else {
        let n = 0;
        add(run.map((k) => { if (k.text !== undefined) return k.text; if (k.tag === "br") return "<br>"; const i = n++; return k.kids.some((x) => x.text === undefined) || !textOf(k) ? `<${i}/>` : `<${i}>${textOf(k)}</${i}>`; }).join(""));
        // pieces inside that stand on their own are part of the sentence above
        run.forEach((k) => { if (k.text === undefined && k.kids.some((x) => x.text === undefined)) read(k); });
        kids.forEach((k, i) => { if (k.text === undefined && (i < a || i > b)) read(k); });
        return;
      }
    }
  }
  kids.forEach((k) => { if (k.text === undefined) read(k); });
}
// ---- the static page ----
const body = page.slice(page.indexOf("<body"), page.lastIndexOf("</body>"));
read(parse(body.replace(/<script[^]*?<\/script>/g, "").replace(/<!--[^]*?-->/g, "")));
add("나");
// put together from pieces while the game runs
["핑크 {0}", "블루 {0}", "옐로우 {0}", "그린 {0}", "일일", "주간", "월간", "일일 미션 {0}/{1}", "주간 미션 {0}/{1}", "월간 미션 {0}/{1}",
  "승리 {0}회", "플레이 {0}판", "온라인 승리 {0}회", "연승 {0}회", "프리즘 획득 {0}개", "프리즘 카드 획득 {0}개", "무승부 {0}회", "조커 사용 {0}개",
  "폭탄 카드 사용 {0}회", "어려움 AI 승리 {0}회", "{0}인전 어려움 AI 상대 {1}승", "새 캐릭터", "새 카드 뒷면", "새 칭호", "새 테두리", "새 보상",
  "온라인 {0}", "오프라인 {0}", "코인 {0}", "코인 {0}개", "문의", "스트레이트! 같이 하자", "미션 보상", "뽑기", "가격"].forEach(add);
// letters that the company's admin site sends (functions/src/admin/sanctions.js, grants.js)
["운영 정책에 어긋나는 행동이 확인되어 경고드려요. 반복되면 이용이 제한될 수 있어요.", "챌린지 {0}위 보상", "{0}년 {1}월 시즌 챌린지에서 {2}위를 했어요. 축하해요!"].forEach(add);
add(/<title>([^<]*)/.exec(page)[1]);

// ---- the scripts ----
const SKIP_FN = /^(josa|josaRo|renderOp\w*|op[A-Z]\w*|openOperatorModal|lastBuyText|leaveRateWarn|sanctionLine|sanctionGuideHTML|selfCheckFlags|recommendedStep|lookupPlayer|loadOperatorList|payLast\w*|payChallenge\w*)$/;
const HTML_CONST = { COIN_SVG: "<svg></svg>", STAR_SVG: "<svg></svg>" };
const svgOf = (n) => HTML_CONST[n.type === "Identifier" ? n.name : n.type === "MemberExpression" && !n.computed ? n.property.name : ""];   // COIN_SVG, and G.COIN_SVG in plays/
function flat(node) {   // a text built with + : pieces and holes
  if (node.type === "BinaryExpression" && node.operator === "+") return [...flat(node.left), ...flat(node.right)];
  if (node.type === "Literal" && typeof node.value === "string") return [node.value];
  if (node.type === "TemplateLiteral") return node.quasis.flatMap((q, i) => i ? [svgOf(node.expressions[i - 1]) || node.expressions[i - 1], q.value.cooked] : [q.value.cooked]);
  if (svgOf(node)) return [svgOf(node)];
  if (node.type === "ConditionalExpression") {   // a choice that is a piece of markup stays a hole; plain words are filled below
    return [node];
  }
  return [node];
}
function build(node) {
  // every branch of a choice between short texts makes its own sentence (up to 8 of them)
  let forms = [[]];
  for (const p of flat(node)) {
    let opts = [p];
    if (typeof p !== "string" && p.type === "ConditionalExpression") {
      const a = flat(p.consequent), b = flat(p.alternate);
      if ([a, b].some((x) => x.some((y) => typeof y === "string" && y))) opts = [a, b];
    } else if (typeof p !== "string" && p.type === "LogicalExpression" && p.right.type === "Literal") opts = [p];
    opts = opts.map((o) => Array.isArray(o) ? o : [o]);
    if (forms.length * opts.length > 8) opts = opts.slice(0, 1);
    forms = forms.flatMap((f) => opts.map((o) => [...f, ...o]));
  }
  for (const f of forms) {
    let n = 0;
    const s = f.map((p) => typeof p === "string" ? p : `{${n++}}`).join("");
    s.split("\n").forEach((x) => { if (HAN.test(x)) read(parse(x)); });
  }
}
const isText = (n) => n.type === "TemplateLiteral" || (n.type === "Literal" && typeof n.value === "string") || (n.type === "BinaryExpression" && n.operator === "+");
function walk(node, parent, off) {
  if (!node || typeof node.type !== "string") return;
  line = node.loc ? node.loc.start.line + off : line;
  if (/Function/.test(node.type)) {
    const name = node.id?.name || (parent?.type === "VariableDeclarator" ? parent.id.name : "");
    if (SKIP_FN.test(name)) return;
  }
  if (node.type === "CallExpression") {
    const c = node.callee, m = c.type === "MemberExpression" ? c.property.name : "", o = c.type === "MemberExpression" ? c.object.name : "";
    if (c.name === "josa" || m === "josa") { walk(node.arguments[0], node, off); return; }   // the particles
    if (o === "console" || /^(indexOf|test|split|getItem|setItem|querySelector|querySelectorAll|replace)$/.test(m)) { if (c.type === "MemberExpression") walk(c.object, node, off); node.arguments.forEach((a) => { if (!isText(a)) walk(a, node, off); }); return; }
  }
  if (node.type === "BinaryExpression" && /^[!=]==?$/.test(node.operator)) return;
  if (node.type === "NewExpression" && node.callee.name === "RegExp") return;
  if (node.type === "Property" && node.key.name === "name" && node.value.type === "Literal") names.set(node.value.value, line);
  if (isText(node)) {
    build(node);
    flat(node).forEach((p) => { if (typeof p !== "string") walk(p, node, off); });
    return;
  }
  for (const k of Object.keys(node)) {
    if (k === "loc" || (node.type === "Property" && k === "key")) continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach((x) => walk(x, node, off)); else if (v && typeof v === "object") walk(v, node, off);
  }
}
for (const m of page.matchAll(/<script(?: type="module")?>([^]*?)<\/script>/g)) {
  const off = page.slice(0, m.index).split("\n").length - 1;
  walk(acorn.parse(m[1], { ecmaVersion: 2022, sourceType: /module/.test(m[0].slice(0, 30)) ? "module" : "script", locations: true, allowReturnOutsideFunction: true }), null, off);
}
// ---- plays/*.js ----
for (const f of readdirSync(join(root, "plays")).filter((x) => x.endsWith(".js")).sort())
  walk(acorn.parse(readFileSync(join(root, "plays", f), "utf8"), { ecmaVersion: 2022, sourceType: "module", locations: true }), null, 0);
// ---- events: their names and what they give ----
walk(acorn.parse(readFileSync(join(root, "functions/src/events.js"), "utf8"), { ecmaVersion: 2022, sourceType: "module", locations: true }), null, 0);
const nameKeys = [...names.keys()].filter((k) => HAN.test(k));
const text = [...keys.keys()].filter((k) => !nameKeys.includes(k));
writeFileSync(join(here, "keys.json"), JSON.stringify({ names: nameKeys, text }, null, 1) + "\n");
console.log(`${nameKeys.length} names, ${text.length} texts, ${[...nameKeys, ...text].join("").length} letters`);

if (process.argv[2] === "check") for (const lang of ["en", "ja", "zh-Hans", "zh-Hant"]) {
  const file = join(root, "i18n", lang + ".js");
  if (!existsSync(file)) { console.log(lang, "no file"); continue; }
  const got = { names: {}, text: {} };
  vm.runInNewContext(readFileSync(file, "utf8"), { I18N: { add: (d) => { Object.assign(got.names, d.names); Object.assign(got.text, d.text); } } });
  const all = { ...got.text, ...got.names };
  const lack = [...nameKeys, ...text].filter((k) => all[k] === undefined), extra = Object.keys(all).filter((k) => !keys.has(k) && !names.has(k));
  const holes = Object.entries(all).filter(([k, v]) => typeof v === "string" && [...new Set(v.match(/\{\d/g) || [])].some((h) => !k.includes(h)));
  const tags = Object.entries(all).filter(([k, v]) => typeof v === "string" && (k.match(/<\d/g) || []).sort().join() !== (v.match(/<\d/g) || []).sort().join());
  const korean = Object.entries(all).filter(([, v]) => typeof v === "string" && HAN.test(v));
  console.log(`${lang}: lacks ${lack.length}, unused ${extra.length}, wrong holes ${holes.length}, wrong pieces ${tags.length}, Korean left ${korean.length}`);
  const show = (t, l) => l.slice(0, +process.env.SHOW || 12).forEach((x) => console.log("  " + t, JSON.stringify(x)));
  show("lacks", lack); show("holes", holes); show("pieces", tags); show("korean", korean);
  if (process.env.EXTRA) show("unused", extra);
}
