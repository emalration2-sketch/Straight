// Callables the app uses: storeCheck (may I open the payment sheet?) and storePurchase (receipt -> coins).
import { grant, RATIO_FULL, refund } from "./coins.js";
import {
  appleAccountToken, checkAppleTx, consumePlayPurchase, fetchPlayPurchase, isPlayToken, isRecord, playAccountTag, RECEIPT_MAX, txKey, verifyAppleJws,
} from "./billing.js";
import { playApi, setting, storeOn } from "./deps.js";
import { newTx, shortagePath, shortDoc, txPath, walletPath } from "./docs.js";
import { fail } from "./fail.js";
import { packCoins } from "./packs.js";

function needUid(call) {
  if (!call.uid || !call.provider || call.provider === "anonymous") throw fail("login");
  return call.uid;
}
function readData(data, keys) {
  if (!isRecord(data) || Object.keys(data).length !== keys.length || !keys.every((k) => Object.hasOwn(data, k))) throw fail("input");
  return data;
}

export async function storeCheckCall(deps, call) {
  needUid(call);
  const { store } = readData(call.data, ["store"]);
  if (store !== "play" && store !== "apple") throw fail("input");
  if (!storeOn(deps.env)) throw fail("pay_off");
  if (store === "play") setting(deps.env.PLAY_PACKAGE, "PLAY_PACKAGE");
  else setting(deps.env.APPLE_BUNDLE_ID, "APPLE_BUNDLE_ID");
  return { ok: true };
}

function readPurchase(data) {
  const { store, productId, token } = readData(data, ["store", "productId", "token"]);
  if ((store !== "play" && store !== "apple") || packCoins(productId) === null
    || typeof token !== "string" || token.length < 10 || token.length > RECEIPT_MAX || (store === "play" && !isPlayToken(token))) throw fail("input");
  return { store, productId, token };
}

async function verifyStore(deps, uid, inp) {
  if (inp.store === "play") {
    return fetchPlayPurchase(await playApi(deps), inp.productId, inp.token, { allowTest: deps.env.PLAY_TEST === "on", account: playAccountTag(uid) });
  }
  const bundleId = setting(deps.env.APPLE_BUNDLE_ID, "APPLE_BUNDLE_ID");
  const j = verifyAppleJws(inp.token, { now: deps.now(), rootSha256: deps.appleRoot });
  const c = j.why ? j : checkAppleTx(j.ok, { bundleId, productId: inp.productId, allowSandbox: deps.env.APPLE_SANDBOX === "on", account: appleAccountToken(uid) });
  if (c.why) {
    console.warn("[store] Apple purchase not accepted", c.why);
    throw fail("store_fail", "Apple purchase not accepted");
  }
  return c.ok;
}

/** -> { wallet, coins, replay }. The same receipt again returns the first result and gives nothing. */
export async function storePurchaseCall(deps, call) {
  const uid = needUid(call);
  const inp = readPurchase(call.data);
  if (!storeOn(deps.env)) throw fail("pay_off");
  const buy = await verifyStore(deps, uid, inp);   // outside the transaction: it may run twice
  const key = txKey(buy.store, buy.order);
  const out = await deps.store.tx(async (t) => {
    const seen = await t.get(txPath(key));
    const wallet = await t.get(walletPath(uid));
    const now = deps.now();
    if (seen && seen.state === "granted") {
      if (seen.uid !== uid || seen.refunded >= RATIO_FULL) throw fail("store_used");
      return { wallet, coins: seen.given, replay: true };
    }
    const ratio = Math.max(seen?.refunded ?? 0, buy.revoked);   // refunded before it was paid out
    if (ratio >= RATIO_FULL) throw fail("store_used", "already refunded");
    if (buy.consumed) throw fail("store_used", "consumed without a record");
    const given = packCoins(buy.product);
    let doc = {
      ...(seen ?? newTx(buy.store, buy.order, "granted", now)),
      state: "granted", uid, product: buy.product, at: now, test: buy.test,
      given, refunded: 0, target: 0, clawed: 0, short: 0,
    };
    let next = grant(wallet, key, given, now);
    const cut = ratio > 0 ? refund(next, key, doc, ratio) : null;
    if (cut) {
      next = cut.wallet;
      doc = cut.count;
      if (doc.short > 0) t.set(shortagePath(key), shortDoc(doc, now, false));
    }
    t.set(walletPath(uid), next);
    t.set(txPath(key), doc);
    return { wallet: next, coins: given, replay: false };
  });
  if (buy.store === "play" && !buy.consumed) await consumePlayPurchase(await playApi(deps), inp.productId, inp.token);
  return out;
}
