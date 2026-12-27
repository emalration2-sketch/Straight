// A made-up language to see what still reaches the page in Korean: node tools/i18n/pseudo.mjs > i18n/en.js
import { readFileSync } from "node:fs";
const d = JSON.parse(readFileSync(new URL("./keys.json", import.meta.url), "utf8"));
const f = (k) => k.replace(/[\u3131-\u318e\uac00-\ud7a3]+/g, (w) => "x".repeat(Math.max(2, Math.round(w.length * 1.6))));
const o = (l) => Object.fromEntries(l.map((k) => [k, f(k)]));
console.log("I18N.add(" + JSON.stringify({ names: o(d.names), text: o(d.text) }) + ");");
