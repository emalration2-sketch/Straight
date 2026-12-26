import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PACKS } from "../src/packs.js";

test("server packs match COIN_PACKS and the product ids in index.html", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  const src = /var COIN_PACKS = (\[[\s\S]*?\]);/.exec(html)[1];
  const packs = new Function(`return ${src}`)();
  const prefix = /var STORE_PRODUCT_PREFIX = "([^"]+)"/.exec(html)[1];
  assert.deepEqual(Object.fromEntries(packs.map((p) => [prefix + p.coins, p.coins])), PACKS);
  for (const p of packs) assert.equal(p.coins, Math.round((p.won / 10) * (1 + p.bonus / 100)), `${p.won}`);
});
