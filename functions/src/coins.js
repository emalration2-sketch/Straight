// Bought coins inside wallets/{uid}. Pure functions, no I/O.
//   coins  everything the player can spend (free + bought)
//   paid   how much of `coins` is still bought. Free coins are spent first: every client write
//          must leave paid = min(paid, coins) (firestore.rules checks it)
//   lots   what is left of each purchase, oldest first: [{ tx, at, left }]. Only the server
//          writes it, so between purchases it can lag behind `paid`; settle() catches it up
//          (bought coins are spent oldest purchase first).
// Refund policy (same as the other PIXEL ROOM games): take back only what is left of the
// refunded purchase, never another purchase or free coins. What can't be taken is `short`.
export const RATIO_FULL = 100000;   // refund share in 1/1000 %, as Apple reports it

const int = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
export const emptyWallet = () => ({ coins: 0, items: [], membershipUntil: 0, attendDay: 0, streak: 0 });

/** The lots as of now, given the bought coins still in the wallet. */
export function settle(wallet) {
  const lots = (Array.isArray(wallet.lots) ? wallet.lots : [])
    .map((l) => ({ tx: String(l.tx), at: int(l.at), left: int(l.left) }))
    .sort((a, b) => a.at - b.at);
  let paid = Math.min(int(wallet.paid), int(wallet.coins));
  for (let i = lots.length - 1; i >= 0; i--) {
    lots[i].left = Math.min(lots[i].left, paid);
    paid -= lots[i].left;
  }
  return lots.filter((l) => l.left > 0);
}

const withLots = (wallet, lots, coins) => ({ ...wallet, coins, paid: lots.reduce((n, l) => n + l.left, 0), lots });

/** A verified purchase: coins in, one more lot. */
export function grant(wallet, tx, coins, at) {
  const w = wallet ?? emptyWallet();
  const lots = [...settle(w), { tx, at, left: coins }].sort((a, b) => a.at - b.at);
  return withLots(w, lots, int(w.coins) + coins);
}

/**
 * Refund up to `ratio` of a purchase. count = { given, refunded, target, clawed, short }.
 * Returns null when that much was already handled (the same notice again).
 */
export function refund(wallet, tx, count, ratio) {
  const r = Math.min(RATIO_FULL, Math.max(count.refunded, Math.floor(ratio)));
  const target = Math.floor((count.given * r) / RATIO_FULL);
  if (r === count.refunded && target === count.target) return null;
  const need = target - count.target;
  const lots = wallet ? settle(wallet) : [];
  const lot = lots.find((l) => l.tx === tx);
  const take = lot ? Math.min(lot.left, need) : 0;
  if (lot) lot.left -= take;
  return {
    wallet: wallet ? withLots(wallet, lots.filter((l) => l.left > 0), int(wallet.coins) - take) : null,
    count: { ...count, refunded: r, target, clawed: count.clawed + take, short: count.short + need - take },
    took: take,
  };
}

/** The store cancelled a refund (Apple): what was taken goes back. */
export function unrefund(wallet, tx, count, at) {
  if (count.refunded === 0) return null;
  const next = { ...count, refunded: 0, target: 0, clawed: 0, short: 0 };
  if (!wallet) return { wallet: null, count: next };
  const lots = settle(wallet);
  const lot = lots.find((l) => l.tx === tx);
  if (lot) lot.left += count.clawed;
  else if (count.clawed > 0) lots.push({ tx, at, left: count.clawed });
  lots.sort((a, b) => a.at - b.at);
  return { wallet: withLots(wallet, lots, int(wallet.coins) + count.clawed), count: next };
}
