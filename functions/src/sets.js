// 세트: every character, pattern and border sold for coins is one of the three parts of a set. Shared by
// the page and the server, no I/O.
//   parts   keys as wallets/{uid}.items holds them. They never change, whatever the item is called.
//   id      the set's own name: its bundle and its character's entrance (plays/enter.js)
const set = (id, avatar = id, pattern = id, border = id) => ({ id, parts: [`avatar:${avatar}`, `pattern:${pattern}`, `border:${border}`] });

// In the order of 이달의 묶음, three a month: a new set goes to the end, or MONTH_ONE changes with the order.
export const SHOP_SETS = [
  set("tiger"), set("hawk", "hawk", "framecut", "bolt"), set("rabbit"),
  set("bear"), set("pig", "pig", "polka", "mint"), set("whale"),
  set("hippo"), set("duck", "duck", "fog", "lantern"), set("toast"),
  set("octopus"), set("starfish", "starfish", "aurora", "turban"), set("sheep"),
  set("cow"), set("meerkat", "meerkat", "burrow", "fullbus"), set("parrot"),
  set("mouse"), set("skunk", "skunk", "fumes", "wind"), set("alpaca"),
  set("snake"), set("lizard", "lizard", "tailcut", "dragon"), set("deer"),
  set("croc"), set("zebra", "zebra", "barcode", "pricetag"), set("bee"),
  set("rooster"), set("rhino", "rhino", "crystal", "snort"), set("crab"),
  set("chameleon"), set("scorpion", "독한놈", "onyx", "sting"), set("shrimp"),
  set("spider"), set("turtle", "느려", "meadow", "shell"),
];
/** Membership only: never sold, never in the box. */
export const MEMBER_SETS = [set("peacock"), set("camel"), set("unicorn", "뿔말", "rainbow", "heart"), set("panda", "뒹굴", "shoots", "blackgold")];
export const SETS = [...SHOP_SETS, ...MEMBER_SETS];
export const setById = (id) => SETS.find((s) => s.id === id) ?? null;
/** The set a part belongs to; null for everything that isn't in one. */
export const setOf = (key) => SETS.find((s) => s.parts.includes(key)) ?? null;

// 랜덤 상자: every part of SHOP_SETS that the player doesn't have, all with the same chance.
export const DRAW_PRICE = 150;
export const DRAW_CARDS = 3;     // shown face up, one of them is kept
const PARTS = SHOP_SETS.flatMap((s) => s.parts);
/** owned: a Set of keys */
export const partsLeft = (owned) => PARTS.filter((key) => !owned.has(key));

// 이달의 묶음: a whole set, cheaper by PART_OFF for every part the player already has.
export const BUNDLE_PRICE = 390;
export const PART_OFF = 120;
export const BUNDLES = 3;        // a month
export const bundlePrice = (set, owned) => BUNDLE_PRICE - PART_OFF * set.parts.filter((key) => owned.has(key)).length;
const MONTH_ONE = 2027 * 12;     // January 2027 (KST) starts with the first set
/** The bundles on sale at a time, the same for everybody: they change with the month in Korea. */
export function bundlesAt(now) {
  const d = new Date(now + 32400000), month = d.getUTCFullYear() * 12 + d.getUTCMonth(), n = SHOP_SETS.length;
  return Array.from({ length: BUNDLES }, (_, i) => SHOP_SETS[((((month - MONTH_ONE) * BUNDLES + i) % n) + n) % n]);
}

// 멤버십: free draws for every 30 days of it. They are counted by the end of the 30 days, which stays the
// same when the membership is extended. The last hour of a month already belongs to the next one: a phone's
// clock may be a few minutes ahead when it writes the end (firestore.rules allows ten).
export const MEMBER_DRAWS = 2;
const MEMBER_MS = 30 * 86400000, SLACK = 3600000;
/** The end of the 30 days that `now` is in, or 0 without a membership. */
export function memberMonth(until, now) {
  return until > now ? until - (Math.max(1, Math.ceil((until - now - SLACK) / MEMBER_MS)) - 1) * MEMBER_MS : 0;
}
/** free = boxes/{uid}.free { until: the 30 days it counts for, used }. They go on counting until they are over,
 *  also when a letter or a recall of a few days has moved the end of the membership. */
const counting = (free, until, now) => !!free && (free.until === memberMonth(until, now) || free.until - SLACK > now);
export const drawsLeft = (free, until, now) => (until > now ? Math.max(0, MEMBER_DRAWS - (counting(free, until, now) ? free.used : 0)) : 0);
/** One more used -> the new `free` */
export const useDraw = (free, until, now) => (counting(free, until, now) ? { until: free.until, used: free.used + 1 } : { until: memberMonth(until, now), used: 1 });
