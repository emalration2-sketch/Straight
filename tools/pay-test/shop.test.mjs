// 랜덤 상자, 이달의 묶음 and what the rules leave to the page (functions/src/shop.js, firestore.rules).
import { bundlesAt, partsLeft, SHOP_SETS } from "../../functions/src/sets.js";
import { call, del, is, list, owner, read, set, signIn, write } from "./client.mjs";

export async function main() {
  const [cat, dog] = await Promise.all(["shopcat", "shopdog"].map(signIn)), now = Date.now();
  const day = Math.floor((now + 32400000) / 86400000), at = (u) => `wallets/${u.uid}`, box = `boxes/${cat.uid}`;
  const base = { coins: 1000, paid: 900, lots: [], items: ["theme:nacre", "avatar:tiger"], membershipUntil: 0, attendDay: day, streak: 1 };
  await write(owner, set(at(cat), base));
  await write(owner, set(`users/${cat.uid}/mail/L1`, { reward: "pattern:tiger", at: new Date(now) }));

  // ---- a draw, seen by its player only ----
  is(await call(null, "shop", { act: "draw", free: false }), { error: "login" }, "signed out");
  is(await call(dog, "shop", { act: "draw", free: false }), { error: "coins" }, "no wallet, no coins");
  const a = await call(cat, "shop", { act: "draw", free: false }), open = a.box?.open;
  is([a.wallet?.coins, a.wallet?.paid, open?.cards.length, open?.left], [850, 850, 3, 94], "a draw");
  is(open.cards.every((c) => partsLeft(new Set(["avatar:tiger", "pattern:tiger"])).includes(c)), true, "nothing the player has");
  is((await call(cat, "shop", { act: "draw", free: false })).box?.open?.id, open.id, "still the same draw");
  is([(await read(cat, box)).open.cards, await read(dog, box), await list(cat, "boxes")], [open.cards, 403, 403], "only its player sees it");
  is([await write(cat, set(box, { open: null, last: null, free: null })), await write(cat, del(box))], [false, false], "and nobody touches it");
  const p = await call(cat, "shop", { act: "pick", id: open.id, i: 2 });
  is([p.got, p.wallet?.items], [open.cards[2], [...base.items, open.cards[2]]], "one card");
  is((await call(cat, "shop", { act: "pick", id: open.id, i: 0 })).got, open.cards[2], "not two");
  is([await read(cat, `draws/${open.id}`), await write(cat, set("draws/x", { uid: cat.uid })), (await read(owner, `draws/${open.id}`)).got], [403, false, open.cards[2]], "the record is closed");

  // ---- a bundle ----
  const sale = bundlesAt(Date.now())[0], other = SHOP_SETS.find((s) => !bundlesAt(Date.now()).includes(s));
  await write(owner, set(at(cat), { ...base, items: [sale.parts[1]] }));
  is((await call(cat, "shop", { act: "bundle", id: other.id, price: 390 })).error, "off_sale", "another month's");
  is((await call(cat, "shop", { act: "bundle", id: sale.id, price: 390 })).error, "off_sale", "at the price for one part more");
  const b = await call(cat, "shop", { act: "bundle", id: sale.id, price: 270 });
  is([b.wallet?.coins, b.wallet?.items], [730, [sale.parts[1], sale.parts[0], sale.parts[2]]], "a bundle");

  // ---- membership draws ----
  is((await call(cat, "shop", { act: "draw", free: true })).error, "no_draw", "without a membership");
  is(await write(cat, set(at(cat), { ...b.wallet, coins: 400, paid: 400, membershipUntil: Date.now() + 30 * 86400000 })), true, "membership");
  for (let i = 0; i < 2; i++) await call(cat, "shop", { act: "pick", id: (await call(cat, "shop", { act: "draw", free: true })).box?.open?.id, i: 0 });
  const w = await read(cat, at(cat));
  is([w.coins, w.items.length, (await call(cat, "shop", { act: "draw", free: true })).error], [400, 5, "no_draw"], "two of them");

  // ---- the page can't take parts itself any more ----
  const buy = (key, price) => write(cat, set(at(cat), { ...w, coins: 400 - price, paid: 400 - price, items: [...w.items, key], lastBuy: key }));
  const some = partsLeft(new Set(w.items))[0];
  is([await buy(some, 220), await buy("theme:neon", 330), await buy("cheer:duck", 220), await buy("border:foxfire", 220), await buy("border:heart", 220)], Array(5).fill(false), "nothing but the item of the season");
  is(await write(cat, set(at(cat), { ...w, coins: 10, paid: 10, items: [...w.items, "avatar:hippo", "pattern:hippo", "border:hippo"], lastBuy: "set:hippo" })), false, "no set either");

  // ---- account deletion ----
  is(await write(cat, del(box), del(at(cat))), true, "the box goes with the wallet");
}
