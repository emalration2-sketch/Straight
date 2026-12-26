// Coin packs sold in the stores: product id -> coins. The same ids are registered in Play Console
// and App Store Connect. Must match COIN_PACKS in index.html (tests/packs.test.js compares them).
export const PACKS = {
  "straight.coins_110": 110,
  "straight.coins_345": 345,
  "straight.coins_605": 605,
  "straight.coins_1265": 1265,
  "straight.coins_3960": 3960,
  "straight.coins_6875": 6875,
};
export const packCoins = (productId) => (typeof productId === "string" && Object.hasOwn(PACKS, productId) ? PACKS[productId] : null);
