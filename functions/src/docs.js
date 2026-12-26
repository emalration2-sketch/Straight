// Server documents. The app reads only its own wallet; storeTx and shortages are closed to everyone
// but the server and the Firebase console.
//   storeTx/{hash of store + order}  one document per purchase, so a receipt pays out only once
//     state: granted = coins given · early = a refund arrived before the purchase did
//   shortages/{same id}              a refund that could not be taken back in full
export const TX_COL = "storeTx";
export const walletPath = (uid) => `wallets/${uid}`;
export const txPath = (key) => `${TX_COL}/${key}`;
export const shortagePath = (key) => `shortages/${key}`;

/** Purchase and refund records are kept 5 years (E-Commerce Act). TTL policy on `expireAt`. */
export function keepUntil(now) {
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() + 5);
  return d.getTime();
}
export const newTx = (store, order, state, now) => ({
  uid: null, store, order, state, product: "", at: now, test: false,
  given: 0, refunded: 0, target: 0, clawed: 0, short: 0, noticeAt: 0, expireAt: keepUntil(now),
});
export const shortDoc = (tx, now, gone) => ({
  uid: tx.uid, product: tx.product, store: tx.store, order: tx.order, short: tx.short,
  at: now, gone, closed: false, expireAt: keepUntil(now),
});
