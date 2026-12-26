// Refunds: Apple notifications, Play notifications, and a daily check. Wallet, purchase record and
// shortage are written in one transaction; the same notice any number of times changes nothing more.
import { RATIO_FULL, refund, unrefund } from "./coins.js";
import { fetchOrderRatio, fetchPlayVoided, parseAppleNotice, parsePlayRtdn, txKey } from "./billing.js";
import { playApi, storeOn } from "./deps.js";
import { newTx, shortagePath, shortDoc, TX_COL, txPath, walletPath } from "./docs.js";

const DAY_MS = 86400000;

/** clawed / same / early (refund came before the purchase) / stale (older than the last notice) */
export async function refundTx(deps, store, order, ratio, noticeAt = 0) {
  const key = txKey(store, order);
  return deps.store.tx(async (t) => {
    const doc = await t.get(txPath(key));
    const now = deps.now();
    if (!doc) {
      t.set(txPath(key), { ...newTx(store, order, "early", now), refunded: ratio, noticeAt });
      return "early";
    }
    if (noticeAt > 0 && noticeAt < doc.noticeAt) return "stale";
    const seenAt = Math.max(doc.noticeAt, noticeAt);
    if (doc.state !== "granted") {
      t.set(txPath(key), { ...doc, refunded: Math.max(doc.refunded, ratio), noticeAt: seenAt });
      return "early";
    }
    const wallet = await t.get(walletPath(doc.uid));   // null: the account was deleted
    const out = refund(wallet, key, doc, ratio);
    if (!out) {
      if (seenAt > doc.noticeAt) t.set(txPath(key), { ...doc, noticeAt: seenAt });
      return "same";
    }
    const next = { ...out.count, noticeAt: seenAt };
    if (out.wallet) t.set(walletPath(doc.uid), out.wallet);
    t.set(txPath(key), next);
    if (next.short > 0) t.set(shortagePath(key), shortDoc(next, now, wallet === null));
    return "clawed";
  });
}

/** Apple cancelled a refund: give back what was taken and close the shortage. */
export async function reverseTx(deps, store, order, noticeAt) {
  const key = txKey(store, order);
  return deps.store.tx(async (t) => {
    const doc = await t.get(txPath(key));
    const now = deps.now();
    if (!doc) {
      t.set(txPath(key), { ...newTx(store, order, "early", now), noticeAt });   // so a late refund notice is stale
      return "same";
    }
    if (noticeAt < doc.noticeAt) return "stale";
    if (doc.state !== "granted") {
      t.set(txPath(key), { ...doc, refunded: 0, noticeAt });
      return "same";
    }
    const wallet = await t.get(walletPath(doc.uid));
    const short = await t.get(shortagePath(key));
    const out = unrefund(wallet, key, doc, doc.at);
    if (!out) {
      t.set(txPath(key), { ...doc, noticeAt });
      return "same";
    }
    if (out.wallet) t.set(walletPath(doc.uid), out.wallet);
    t.set(txPath(key), { ...out.count, noticeAt });
    if (short) t.set(shortagePath(key), { ...short, closed: true });
    return "back";
  });
}

/** -> HTTP answer. 503 while off and 500 on errors make Apple send it again. */
export async function appleNotifyRun(deps, body) {
  const bundleId = deps.env.APPLE_BUNDLE_ID;
  if (!storeOn(deps.env) || !bundleId) return { status: 503, note: "pay_off" };
  const n = parseAppleNotice(body, { bundleId, allowSandbox: deps.env.APPLE_SANDBOX === "on", now: deps.now(), rootSha256: deps.appleRoot });
  if (n.kind === "bad") {
    console.warn("[store] Apple notice refused", n.why);
    return { status: 400, note: n.why };
  }
  if (n.kind === "skip") return { status: 200, note: "skip" };
  const note = n.kind === "reverse" ? await reverseTx(deps, "apple", n.order, n.at) : await refundTx(deps, "apple", n.order, n.ratio, n.at);
  return { status: 200, note };
}

/** Throwing makes Pub/Sub send it again. Notices over a day old are left to the daily check. */
export async function playNotifyRun(deps, data, sentAt) {
  if (!storeOn(deps.env) || !deps.env.PLAY_PACKAGE) return "off";
  if (deps.now() - sentAt > DAY_MS) return "old";
  const v = parsePlayRtdn(data, deps.env.PLAY_PACKAGE);
  if (!v) return "skip";
  const ratio = v.partial ? await fetchOrderRatio(await playApi(deps), v.order) : RATIO_FULL;
  return ratio > 0 ? refundTx(deps, "play", v.order, ratio) : "skip";
}

const VOID_DAYS = 3, ORDER_DAYS = 90, PAGE = 300, AT_ONCE = 8;
/** Daily: the last 3 days of voided purchases, then every Play order paid out in the last 90 days
    (Google documents no notice for partial refunds). One failure doesn't stop the rest. */
export async function voidPollRun(deps) {
  if (!storeOn(deps.env) || !deps.env.PLAY_PACKAGE) return "off";
  const api = await playApi(deps);
  const n = { voided: 0, checked: 0, clawed: 0, failed: 0 };
  const one = async (order, ratioOf) => {
    try {
      const r = await ratioOf(order);
      if (r > 0 && (await refundTx(deps, "play", order, r)) === "clawed") n.clawed++;
    } catch { n.failed++; }
  };
  const all = async (orders, ratioOf) => {
    for (let i = 0; i < orders.length; i += AT_ONCE) await Promise.all(orders.slice(i, i + AT_ONCE).map((o) => one(o, ratioOf)));
  };
  try {
    const voided = [...new Set(await fetchPlayVoided(api, deps.now() - VOID_DAYS * DAY_MS))];
    n.voided = voided.length;
    await all(voided, async (o) => (await fetchOrderRatio(api, o)) || RATIO_FULL);
  } catch { n.failed++; }
  const min = deps.now() - ORDER_DAYS * DAY_MS;
  let after;
  for (;;) {
    const page = await deps.store.list(TX_COL, { field: "at", min, limit: PAGE, after });
    const orders = page.map((r) => r.data).filter((d) => d.store === "play" && d.state === "granted" && d.refunded < RATIO_FULL).map((d) => d.order);
    n.checked += orders.length;
    await all(orders, (o) => fetchOrderRatio(api, o));
    if (page.length < PAGE) break;
    const last = page[page.length - 1];
    after = { value: last.data.at, id: last.id };
  }
  console.log("[store] daily check", JSON.stringify(n));
  return n;
}
