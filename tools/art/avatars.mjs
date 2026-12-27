// Draws the avatar stickers. Run: node tools/art/avatars.mjs [name]  ->  art/avatars.js, art/avatars-a.js …
// One drawing file per bundle in tools/art/av/. The format of an avatar is in av-lib.mjs.
import { existsSync, writeFileSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { compile, fit } from "./av-lib.mjs";
const only = process.argv[2], BUNDLES = [["old", "avatars"], ["a", "avatars-a"], ["b", "avatars-b"], ["c", "avatars-c"]];
for (const [src, name] of BUNDLES) {
  const file = fileURLToPath(new URL(`av/${src}.mjs`, import.meta.url));
  if ((only && only !== src) || !existsSync(file)) continue;
  const { A, ORDER = Object.keys(A) } = await import(pathToFileURL(file).href);
  const tidy = (s) => s.replace(/\d*\.\d+/g, (n) => String(+(+n).toFixed(2))).replace(/\s{2,}/g, " ").replace(/ (?=\/?>)/g, "")
    .replace(/(id="|url\(#)b-([a-z]+)-([a-z0-9]+)(?=["\)])/g, (m, a, k, n) => (A[k] ? `${a}b-av-${k}-${n}` : m)); // clip ids carry the bundle name
  const done = ORDER.map((k) => [k, compile(k, A[k])]);
  const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${done.map(([, c]) => tidy(c.svg)).join("")}</svg>`;
  if (/['\\]|NaN|undefined/.test(svg)) throw new Error("bad svg in " + src);
  const moves = Object.fromEntries(done.filter(([, c]) => c.move).map(([k, c]) => [k, c.move])), fits = Object.fromEntries(ORDER.map((k) => [k, fit(A[k])]));
  const out = fileURLToPath(new URL(`../../art/${name}.js`, import.meta.url));
  writeFileSync(out, `/* Built by tools/art/avatars.mjs - do not edit by hand. */\ndocument.body.insertAdjacentHTML("afterbegin", '${svg}');\nObject.assign(Art.FIT, ${JSON.stringify(fits)});\nObject.assign(Art.MOVE, ${JSON.stringify(moves)});\n`);
  console.log(name, (Buffer.byteLength(svg) / 1024).toFixed(1) + "KB", ORDER.length, "avatars,", Object.keys(moves).length, "moving");
}
