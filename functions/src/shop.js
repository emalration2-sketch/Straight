// 랜덤 상자 and 이달의 묶음 (functions/src/sets.js has the sets and the prices). What a draw shows, what is
// left to draw and what a bundle costs are decided here; the page only says what the player wants.
//   boxes/{uid}  read by its player, written here
//     open  { id, cards: keys, by: "coins" | "free" | "event", at, left } a draw that is paid and not picked yet: it
//           waits, also when the app was closed, and nothing else can be bought in between; or null
//     last  { id, got } so that asking twice for the same pick gives it once
//     free  { until, used } membership draws of the 30 days that end at `until`
//     event the 무료 뽑기 event whose draw is used
//   draws/{id}   what came and what was taken, kept as long as purchases are; closed to players
import { fail } from "./fail.js";
import { BOX_PRICE, BUNDLE_OFF } from "./events.js";
import { eventsNow, isRecord, needOn, needPrice, needUid, readData } from "./input.js";
import { emptyWallet } from "./coins.js";
import { boxPath, drawPath, keepUntil, ms, walletPath } from "./docs.js";
import { LOOKS } from "./looks.js";
import { BUNDLE_PRICE, bundlePrice, bundlesAt, DRAW_CARDS, DRAW_PRICE, drawsLeft, useDraw, partsLeft } from "./sets.js";

const byName = Object.fromEntries(Object.values(LOOKS.avatar).map((it) => [it.mail, it.key]));
/** Items that came by mail are not in the wallet, and characters go by their name there. */
async function mailed(deps, uid) {
  const part = (min, max) => deps.store.list(`users/${uid}/mail`, { field: "reward", min, max, limit: 100 });
  const rows = await Promise.all([part("avatar:", "border;"), part("pattern:", "pattern;")]);
  return rows.flat().map((r) => byName[r.data.reward] ?? r.data.reward);
}
/** Free coins go first: paid = min(paid, coins), as firestore.rules asks of every other purchase. */
function spend(wallet, price, stamp) {
  if (!wallet || wallet.coins < price) throw fail("coins");
  const coins = wallet.coins - price;
  return { ...wallet, coins, lastBuy: stamp, ...("paid" in wallet ? { paid: Math.min(wallet.paid, coins) } : {}) };
}
const NO_BOX = { open: null, last: null, free: null };

/** { act: "draw", free: use a free draw (the event's first), price: what the player saw } -> { box, wallet } */
async function draw(deps, uid, { free, price: seen }, live) {
  if (typeof free !== "boolean") throw fail("input");
  const mail = await mailed(deps, uid);
  return deps.store.tx(async (t) => {
    const now = deps.now(), wallet = await t.get(walletPath(uid)), ent = await t.get(`entitlements/${uid}`), box = (await t.get(boxPath(uid))) ?? NO_BOX;
    if (box.open) return { box, wallet };   // paid already
    const left = partsLeft(new Set([...(wallet?.items ?? []), ...(ent?.items ?? []), ...mail]));
    if (!left.length) throw fail("all_owned");
    const until = Math.max(ms(wallet?.membershipUntil), ms(ent?.membershipUntil)), gift = free && live.draw && box.event !== live.draw.id;
    if (free && !gift && !drawsLeft(box.free, until, now)) throw fail("no_draw");
    const id = deps.newId(), pool = [...left], cards = [];
    while (pool.length && cards.length < DRAW_CARDS) cards.push(...pool.splice(deps.dice(pool.length), 1));
    const next = {
      ...box, open: { id, cards, by: gift ? "event" : free ? "free" : "coins", at: now, left: left.length },
      ...(gift ? { event: live.draw.id } : free ? { free: useDraw(box.free, until, now) } : {}),
    };
    const paid = free ? wallet : spend(wallet, needPrice(seen, live.box ? BOX_PRICE : DRAW_PRICE), `box:${id}`);
    if (!free) t.set(walletPath(uid), paid);
    t.set(boxPath(uid), next);
    return { box: next, wallet: paid };
  });
}

/** { act: "pick", id: the draw, i: which card } -> { got, box, wallet } */
async function pick(deps, uid, { id, i }) {
  return deps.store.tx(async (t) => {
    const now = deps.now(), wallet = await t.get(walletPath(uid)), box = (await t.get(boxPath(uid))) ?? NO_BOX, open = box.open;
    if (!open || open.id !== id) {
      if (box.last && box.last.id === id) return { got: box.last.got, box, wallet };
      throw fail("no_draw");
    }
    if (!Number.isInteger(i) || !open.cards[i]) throw fail("input");
    const got = open.cards[i], w = wallet ?? emptyWallet();
    const next = { ...w, items: w.items.includes(got) ? w.items : [...w.items, got], lastBuy: `box:${id}` }, done = { ...box, open: null, last: { id, got } };
    t.set(walletPath(uid), next);
    t.set(boxPath(uid), done);
    t.set(drawPath(id), { uid, at: open.at, by: open.by, cards: open.cards, left: open.left, got, pickedAt: now, expireAt: keepUntil(now) });
    return { got, box: done, wallet: next };
  });
}

/** { act: "bundle", id: a set on sale, price: what the player was shown } -> { wallet } */
async function bundle(deps, uid, { id, price: seen }, live) {
  const mail = await mailed(deps, uid);
  return deps.store.tx(async (t) => {
    const wallet = await t.get(walletPath(uid)), ent = await t.get(`entitlements/${uid}`), box = await t.get(boxPath(uid));
    if (box?.open) throw fail("open_draw");   // its cards may be parts of this set
    const set = bundlesAt(deps.now()).find((s) => s.id === id);
    if (!set) throw fail("off_sale");
    const owned = new Set([...(wallet?.items ?? []), ...(ent?.items ?? []), ...mail]), missing = set.parts.filter((key) => !owned.has(key));
    if (!missing.length) throw fail("all_owned");
    if (!Number.isSafeInteger(seen) || seen > BUNDLE_PRICE) throw fail("off_sale");
    const paid = spend(wallet, needPrice(seen, bundlePrice(set, owned) - (live.bundle ? BUNDLE_OFF : 0)), `bundle:${id}`), next = { ...paid, items: [...paid.items, ...missing] };
    t.set(walletPath(uid), next);
    return { wallet: next };
  });
}

const ACTS = { draw: [draw, ["act", "free"], "price"], pick: [pick, ["act", "id", "i"]], bundle: [bundle, ["act", "id", "price"]] };
export async function shopCall(deps, call) {
  const uid = needUid(call), act = isRecord(call.data) && Object.hasOwn(ACTS, call.data.act) ? ACTS[call.data.act] : null;
  if (!act) throw fail("input");
  if (act[0] !== pick) await needOn(deps, "shop");   // a draw that is paid can always be picked
  return act[0](deps, uid, readData(call.data, act[1], act[2]), act[0] === pick ? {} : await eventsNow(deps));
}
