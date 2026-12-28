// 탑 오르기: the floors, the bosses, the charms and the climb itself, everything that needs no page.
// Pure data and pure functions; node reads this file too (functions/tests/tower.test.js).
export const TOP = 20, HEARTS = 3;
let R;   // engine.js: the page hands over the one it runs on
export const use = (rules) => { R = rules; };
const shuffled = (list, seed) => R.shuffle(list.slice(), R.seededRng(seed));

/* ---------------- floors ---------------- */
// id: the avatar (its art key too). mods: what the rule is to engine.js. tag: the few words under its seat.
export const BOSSES = {
  5:  { id:"hippo", mods:{ near:1 }, tag:"위기에 +1장", rule:"내 스트레이트가 한 장 남으면 대장이 카드 1장을 더 받아요." },
  10: { id:"crab", mods:{ flip:true }, tag:"차례 뒤집기", rule:"한 바퀴 돌 때마다 차례가 거꾸로 돌아요." },
  15: { id:"snake", mods:{ spy:2, every:2 }, tag:"엿보기", rule:"두 턴마다 대장이 내 카드를 엿보고 바닥에서 2장을 가져가요." },
  20: { id:"rhino", mods:{ startBomb:1, bombBack:"turn" }, tag:"폭탄 두 번", rule:"대장이 폭탄을 들고 시작하고 한 턴에 두 번까지 써요." },
};
const LEVEL = ["easy","easy","easy","easy","normal", "normal","normal","normal","normal","hard", "hard","hard","hard","hard","hard", "hard","hard","hard","hard","hard"];
const FOES =  [1,1,1,1,1, 1,2,2,2,3, 3,3,3,3,3, 3,3,3,3,3];   // a boss counts, too
/** → { n, level, foes: how many, boss } */
export const floorOf = (n) => ({ n, level:LEVEL[n-1], foes:FOES[n-1], boss:BOSSES[n] || null });

/** The avatars (art keys) on a floor. The run's seed deals them out so that nobody comes twice before
 *  everyone has been, a boss first. pool: who may come. mine: the player's own avatar. */
export function foesOf(seed, n, pool, mine) {
  const f = floorOf(n);
  const bosses = Object.values(BOSSES).map((b) => b.id);
  const line = shuffled(pool.filter((k) => k !== mine && !bosses.includes(k)), `${seed}:foes`);
  let at = 0;
  for (let i = 1; i < n; i++) at += FOES[i-1] - (BOSSES[i] ? 1 : 0);
  const others = Array.from({ length:f.foes - (f.boss ? 1 : 0) }, (_, i) => line[(at + i) % line.length]);
  return f.boss ? [f.boss.id].concat(others) : others;
}

/* ---------------- charms ---------------- */
// mods: what engine.js reads from my seat. Numbers of several charms add up; `low` lists join.
// tone: the colour under its picture. ab: an ability for my seat, one at a time. special: "heart" and "wide" are for the climb itself.
// when(x): is it any use on the next floor? x = { foes, boss, charms, hearts, picks: choices still to come }
export const CHARMS = [
  { id:"joker",  tone:"y", name:"든든한 시작", desc:"조커 1장을 더 들고 시작해요.", mods:{ startJoker:1 }, rare:9 },
  { id:"bomb",   tone:"y", name:"폭탄 가방", desc:"폭탄 1장을 더 들고 시작해요.", mods:{ startBomb:1 } },
  { id:"shard",  tone:"y", name:"프리즘 조각", desc:"프리즘 카드 1장을 더 들고 시작해요.", mods:{ startPrism:1 } },
  { id:"ace",    tone:"y", name:"A 한 장", desc:"A 1장을 더 들고 시작해요.", mods:{ startAce:1 } },
  { id:"hand",   tone:"y", name:"넉넉한 손패", desc:"손패 2장을 더 들고 시작해요.", mods:{ startHand:2 } },
  { id:"ahead",  tone:"y", name:"미리 모으기", desc:"카드 1장을 모은 채로 시작해요.", mods:{ startScore:1 } },
  { id:"first",  tone:"y", name:"먼저 출발", desc:"언제나 첫 번째 차례로 시작해요.", mods:{ goFirst:true } },
  { id:"feast",  tone:"y", name:"프리즘 축제", desc:"프리즘 숫자가 3개로 늘어나요.", mods:{ prisms:3 } },
  { id:"pink",   tone:"p", name:"핑크 편애", desc:"핑크 카드는 숫자가 낮아도 핑크를 가져와요.", mods:{ low:["PINK"] } },
  { id:"blue",   tone:"p", name:"블루 편애", desc:"블루 카드는 숫자가 낮아도 블루를 가져와요.", mods:{ low:["BLUE"] } },
  { id:"yellow", tone:"p", name:"옐로우 편애", desc:"옐로우 카드는 숫자가 낮아도 옐로우를 가져와요.", mods:{ low:["YELLOW"] }, when:(x) => x.foes >= 2 },
  { id:"green",  tone:"p", name:"그린 편애", desc:"그린 카드는 숫자가 낮아도 그린을 가져와요.", mods:{ low:["GREEN"] }, when:(x) => x.foes >= 3 },
  { id:"reach",  tone:"p", name:"한 끗 차이", desc:"숫자가 1 낮아도 가져와요.", mods:{ reach:1 } },
  { id:"high",   tone:"p", name:"높은 A", desc:"손패의 A는 같은 색이면 어떤 숫자든 가져와요.", mods:{ aceHigh:true } },
  { id:"ten",    tone:"p", name:"만능 10", desc:"손패의 10은 색이 달라도 가져와요.", mods:{ tenAny:true } },
  { id:"hunt",   tone:"p", name:"조커 사냥", desc:"바닥의 조커를 아무 숫자로나 가져와요.", mods:{ jokerBy:true }, rare:3 },
  { id:"catch",  tone:"p", name:"프리즘 사냥", desc:"바닥의 프리즘을 아무 숫자로나 가져와요.", mods:{ prismBy:true } },
  { id:"wide1",  tone:"b", name:"넓은 A", desc:"모은 A를 2로도 쓸 수 있어요.", mods:{ a2:true } },
  { id:"wide10", tone:"b", name:"넓은 10", desc:"모은 10을 9로도 쓸 수 있어요.", mods:{ ten9:true } },
  { id:"mix",    tone:"b", name:"한 장쯤은", desc:"스트레이트에 다른 색이 1장 섞여도 돼요.", mods:{ mix:1 }, rare:9 },
  { id:"three",  tone:"g", name:"세 장 뽑기", desc:"턴을 넘길 때 카드를 3장 뽑아요.", mods:{ draw:3 } },
  { id:"gift",   tone:"g", name:"프리즘 선물", desc:"프리즘을 가져오면 카드 1장을 더 받아요.", mods:{ prismDraw:1 } },
  { id:"twin",   tone:"g", name:"짝꿍 선물", desc:"같은 숫자를 가져오면 카드 1장을 더 받아요.", mods:{ twinDraw:1 }, rare:3 },
  { id:"light",  tone:"v", name:"가벼운 조커", desc:"조커를 내려놓아도 턴이 끝나지 않아요.", mods:{ jokerFree:true } },
  { id:"dash",   tone:"v", name:"빠른 시작", desc:"첫 턴에 카드를 2장 가져올 수 있어요.", mods:{ firstExtra:1 } },
  { id:"beat",   tone:"v", name:"세 턴마다 한 번 더", desc:"세 턴마다 카드를 2장 가져올 수 있어요.", mods:{ every:3 } },
  { id:"boomer", tone:"v", name:"되돌아온 폭탄", desc:"처음 쓴 폭탄이 손패로 돌아와요.", mods:{ bombBack:"game" }, when:(x) => !x.boss || !x.boss.mods.startBomb || x.charms.includes("bomb") },
  { id:"slow",   tone:"o", name:"느긋한 상대", desc:"내 첫 턴이 끝나면 상대가 모두 한 턴을 쉬어요.", mods:{ foeRest:true } },
  { id:"empty",  tone:"o", name:"빈손 상대", desc:"상대가 손패 1장을 덜 들고 시작해요.", mods:{ foeHand:1 } },
  { id:"heart",  tone:"r", name:"하트 회복", desc:"하트 1개를 바로 되찾아요.", special:"heart", when:(x) => x.hearts < HEARTS, rare:2.5 },
  { id:"choice", tone:"r", name:"넓은 선택", desc:"다음부터 부적 4개 중에서 선택해요.", special:"wide", when:(x) => x.picks >= 3 },
  { id:"again",  tone:"c", name:"한 번 더", desc:"한 게임에 한 번, 턴이 끝난 뒤 한 턴을 더 해요.", ab:"again" },
  { id:"peek",   tone:"c", name:"덱 엿보기", desc:"한 게임에 한 번, 덱 맨 위 카드 2장을 봐요.", ab:"peek" },
  { id:"swap",   tone:"c", name:"바닥 바꾸기", desc:"한 게임에 한 번, 바닥 카드 1장을 새 카드로 바꿔요.", ab:"swap" },
];
const BY_ID = Object.fromEntries(CHARMS.map((c) => [c.id, c]));
export const charm = (id) => BY_ID[id] || null;
const count = (list, id) => list.filter((x) => x === id).length;

/** What my seat gets from the charms held: { mods, ab } */
export function seatOf(charms) {
  const mods = {};
  let ab;
  for (const id of charms) {
    const c = BY_ID[id];
    if (!c) continue;
    if (c.ab) ab = c.ab;
    for (const k in c.mods) {
      const v = c.mods[k];
      mods[k] = Array.isArray(v) ? (mods[k] || []).concat(v) : typeof v === "number" ? (mods[k] || 0) + v : v;
    }
  }
  return { mods, ab };
}
/** May this charm be offered after floor n was won? Never one that would do nothing on the next floor. */
export function fits(c, n, charms, hearts) {
  const next = floorOf(n + 1);
  if (count(charms, c.id) >= (c.max || 1) || (c.ab && charms.some((id) => BY_ID[id] && BY_ID[id].ab))) return false;
  return !c.when || c.when({ foes:next.foes, boss:next.boss, charms, hearts, picks:TOP - 1 - n });
}
/** The charms to choose from after floor n: the same ones however often it is asked. → ids */
export function offerOf(seed, n, charms, hearts) {
  const rand = R.seededRng(`${seed}:charm:${n}`);
  return CHARMS.filter((c) => fits(c, n, charms, hearts)).map((c) => ({ id:c.id, at:rand() ** (c.rare || 1) })).sort((a, b) => b.at - a.at)
    .slice(0, charms.includes("choice") ? 4 : 3).map((x) => x.id);
}

/* ---------------- a climb ---------------- */
// What the device keeps: { v, uid: whose it is, seed, floor, hearts, charms, base, at }
// at: "tower" (before floor n) · "table" (floor n is being played) · "pick" (floor n is won, its charm
//     not chosen yet) · "top" (all twenty)
// base: where it goes on when the hearts are gone: { floor, charms } after the last boss.
export const newRun = (uid, seed) => ({ v:1, uid, seed, floor:1, hearts:HEARTS, charms:[], base:{ floor:1, charms:[] }, at:"tower" });
export const offers = (run) => offerOf(run.seed, run.floor, run.charms, run.hearts);
export const won = (run) => ({ ...run, at:run.floor === TOP ? "top" : "pick" });
/** seed: for the climb that starts over, so that it meets other charms. */
export function lost(run, seed) {
  if (run.hearts > 1) return { ...run, hearts:run.hearts - 1, at:"tower" };
  return { ...run, seed, floor:run.base.floor, charms:run.base.charms.slice(), hearts:HEARTS, at:"tower" };
}
/** The charm chosen after floor n; the climb goes on to the next floor. */
export function take(run, id) {
  const heart = BY_ID[id].special === "heart", charms = heart ? run.charms : run.charms.concat(id), floor = run.floor + 1;
  return { ...run, floor, charms, hearts:Math.min(HEARTS, run.hearts + (heart ? 1 : 0)), at:"tower", base:BOSSES[run.floor] ? { floor, charms:charms.slice() } : run.base };
}
/** What was read from the device, or null when it can't be one of ours. */
export function cleanRun(x) {
  const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  const held = (list, floor) => Array.isArray(list) && list.length < floor && list.every((id, i) => BY_ID[id] && BY_ID[id].special !== "heart" && count(list.slice(0, i), id) < (BY_ID[id].max || 1));
  if (!x || typeof x !== "object" || x.v !== 1 || typeof x.uid !== "string" || typeof x.seed !== "string" || !/^[a-z0-9]{4,60}$/.test(x.seed)) return null;
  if (!whole(x.floor, 1, TOP) || !whole(x.hearts, 1, HEARTS) || !held(x.charms, x.floor) || !["tower","table","pick","top"].includes(x.at)) return null;
  const b = x.base;
  if (!b || typeof b !== "object" || !(b.floor === 1 || BOSSES[b.floor - 1]) || b.floor > x.floor || !held(b.charms, b.floor)) return null;
  return { v:1, uid:x.uid, seed:x.seed, floor:x.floor, hearts:x.hearts, charms:x.charms.slice(), base:{ floor:b.floor, charms:b.charms.slice() }, at:x.at };
}
