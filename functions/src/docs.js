// Server documents. storeTx and shortages are closed to everyone but the server and the Firebase
// console; games, levels, ranks, scores and stats can be read, but only the server writes them
// (players add their moves to an online game's log).
//   storeTx/{hash of store + order}  one document per purchase, so a receipt pays out only once
//     state: granted = coins given · early = a refund arrived before the purchase did
//     price, currency = what the player paid, in thousandths (1,100 won = 1100000), before the store's
//     fee; null until the store has told us · refundedAt = when the store refunded it, 0 = it didn't
//   shortages/{same id}              a refund that could not be taken back in full
export const TX_COL = "storeTx";
export const walletPath = (uid) => `wallets/${uid}`;
export const txPath = (key) => `${TX_COL}/${key}`;
export const shortagePath = (key) => `shortages/${key}`;
export const userPath = (uid) => `users/${uid}`;
export const gamePath = (id) => `games/${id}`;
export const levelPath = (uid) => `levels/${uid}`;
export const rankPath = (season, uid) => `ranks/${season}/players/${uid}`;
export const scorePath = (day, uid) => `daily/${day}/scores/${uid}`;
export const seasonPath = (season, uid) => `seasons/${season}/players/${uid}`;
export const nickPath = (key) => `nicknames/${key}`;   // { uid, nick, at, history, flagged?, blocked? } blocked: nobody's (uid "")
export const nickRecordPath = (uid) => `nickRecords/${uid}`;   // { count: sanctions, free: a free change left, seen, last } see nick.js
export const boxPath = (uid) => `boxes/${uid}`;   // see shop.js
export const drawPath = (id) => `draws/${id}`;   // see shop.js
export const statsPath = (uid) => `stats/${uid}`;   // { rec: the record, miss: mission counts, ev: see events.js }

/** A stored time (Timestamp or number) in milliseconds; 0 if there is none. */
export const ms = (v) => (typeof v?.toMillis === "function" ? v.toMillis() : Number(v) || 0);

/** Purchase and refund records are kept 5 years (E-Commerce Act). TTL policy on `expireAt`. */
export function keepUntil(now) {
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() + 5);
  return d.getTime();
}
export const newTx = (store, order, state, now) => ({
  uid: null, store, order, state, product: "", at: now, test: false,
  price: null, currency: null, given: 0, refunded: 0, refundedAt: 0, target: 0, clawed: 0, short: 0, noticeAt: 0, expireAt: keepUntil(now),
});
export const shortDoc = (tx, now, gone) => ({
  uid: tx.uid, product: tx.product, store: tx.store, order: tx.order, short: tx.short,
  at: now, gone, closed: false, expireAt: keepUntil(now),
});
