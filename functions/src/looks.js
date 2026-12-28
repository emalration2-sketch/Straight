// Badges and equipped items other players see in an online game. The page says what a player wears;
// the server lets only what they really have onto the table. Achievement items aren't listed here:
// they are free, and only the page knows how they were earned.
import { rankIndex } from "./progress.js";
import { ms } from "./docs.js";

// how: paid = bought or membership · member = membership · month = bought, in its month only ·
// event = handed out by mail. Must match the presets in index.html (tests/looks.test.js compares them).
const item = (how, key, mail = key) => ({ how, key, mail });
const borders = (how, ids) => Object.fromEntries(ids.split(" ").map((id) => [`border-${id}`, item(how, `border:${id}`)]));
// name: id, as the shop writes it into the wallet
const avatars = (how, list) => Object.fromEntries(Object.entries(list).map(([name, id]) => [name, item(how, `avatar:${id}`, `avatar:${name}`)]));
export const LOOKS = {
  border: {
    ...borders("paid", "owlmoon dragon foxfire bolt wind stars tiger hippo bear rabbit octopus crab shrimp whale sheep cow mouse snake deer croc chameleon alpaca parrot rooster bee spider toast"),
    ...borders("member", "heart blackgold peacock camel"),
    ...borders("month", "choco carnation bingsu bungeo"),
    ...borders("event", "candy mint wave shell"),
  },
  title: { "라떼는 말이야": item("event", "title:founder") },
  avatar: {
    ...avatars("paid", {
      "이거타": "tiger", "까악": "hawk", "하마터면": "hippo", "곰곰": "bear", "토끼자": "rabbit", "문어발": "octopus", "그러게": "crab", "새우잠": "shrimp",
      "고래고래": "whale", "양보 없음": "sheep", "알겠소": "cow", "쥐 났어": "mouse", "뱀파이어": "snake", "사슴이 뛰어": "deer", "악어금니": "croc",
      "눈치 백단": "chameleon", "알파카페": "alpaca", "앵콜": "parrot", "꼬끼오케이": "rooster", "벌 받는 중": "bee", "거미줄게": "spider", "식빵 굽는 중": "toast",
      "메에롱": "goat", "돼지 뭐": "pig", "미어 터져": "meerkat", "물개박수": "seal", "코뿔났소": "rhino", "방귀 뀐 놈": "skunk", "집주인": "snail",
      "오리무중": "duck", "백조": "swan", "도토리묵비권": "squirrel",
    }),
    ...avatars("member", { "뿔말": "뿔말", "뒹굴": "뒹굴", "공작 시간": "peacock", "혹시나": "camel" }),
    ...avatars("month", { "복 터져": "puffer", "나비효과": "butterfly", "수박 겉핥기": "melon", "거꾸로 해": "bat" }),
    ...avatars("event", { "밥": "밥", "느려": "느려", "이빨부자": "이빨부자", "독한놈": "독한놈", "까치발": "magpie", "불가사의": "starfish", "도망뱀": "lizard", "한철 장사": "hopper" }),
  },
  // the expressions and the win effect
  cheer: Object.fromEntries(["tiger", "panda", "crow", "unicorn", "duck", "rabbit"].map((id) => [id, item("paid", `cheer:${id}`)])),
};
export const STARTER = "허니뱅";
const CROWN_MS = 86400000;
/** The nickname in users/{uid} can only be one this account holds (firestore.rules). */
export function nickOf(user) {
  const n = user?.progress?.straightNickname;
  return typeof n === "string" && n ? n.slice(0, 32) : null;
}

/** Developer and tester accounts have everything. Asked only when it would make a difference. */
async function isSpecial(deps, uid) {
  const email = await deps.emailOf(uid);
  const role = email ? (await deps.store.read(`devAccounts/${email}`))?.role : null;
  return role === "dev" || role === "tester";
}
/** Last season's challenge 1~3위 -> { uid: 1 | 2 | 3 }. The same all season, so kept for an hour. */
export async function medalsOf(deps, season) {
  const hit = deps.cache.get(`medals:${season}`);
  if (hit && deps.now() - hit.at < 3600000) return hit.medals;
  const rows = await deps.store.list(`seasons/${season}/players`, { field: "bestTurns", min: 0, limit: 20 });
  rows.sort((a, b) => a.data.bestTurns - b.data.bestTurns || (a.data.bestMs || 864e5) - (b.data.bestMs || 864e5));
  const medals = Object.fromEntries(rows.slice(0, 3).map((r, i) => [r.id, i + 1]));
  deps.cache.set(`medals:${season}`, { at: deps.now(), medals });
  return medals;
}

/** p = the seat as the page wrote it -> the same seat wearing only what is theirs. */
export async function checkedLook(deps, p, medals) {
  const [user, wallet, ent, level] = await Promise.all(["users", "wallets", "entitlements", "levels"].map((col) => deps.store.read(`${col}/${p.uid}`)));
  const now = deps.now();
  const member = Math.max(ms(wallet?.membershipUntil), ms(ent?.membershipUntil)) > now;
  let special = null;
  const isDev = async () => (special ??= await isSpecial(deps, p.uid));
  const bought = [...(wallet?.items ?? []), ...(ent?.items ?? [])];
  const mayWear = async (kind, name) => {
    const it = name ? Object.hasOwn(LOOKS[kind], name) && LOOKS[kind][name] : null;
    if (!it) return true;
    if ((it.how === "paid" || it.how === "member") && member) return true;
    if ((it.how === "paid" || it.how === "month") && bought.includes(it.key)) return true;
    if ((await deps.store.find(`users/${p.uid}/mail`, "reward", it.mail)).length) return true;
    return isDev();
  };
  const [border, title, avatar, cheer] = [await mayWear("border", p.border), await mayWear("title", p.title), await mayWear("avatar", p.characterName), await mayWear("cheer", p.cheer)];
  const characterName = avatar ? p.characterName : STARTER;
  // 짝 세트: the avatar and the border show that it is worn (the pattern isn't on the seat).
  const set = LOOKS.avatar[characterName]?.key === `avatar:${p.set}` && border && p.border === `border-${p.set}` ? p.set : "";
  return {
    ...p,
    name: nickOf(user) ?? characterName, characterName, border: border ? p.border : null, title: title ? p.title : null,
    cheer: cheer && Object.hasOwn(LOOKS.cheer, p.cheer ?? "") ? p.cheer : "",
    vip: !!p.vip && (member || await isDev()), master: !!p.master,
    set, crown: ms(p.crown) > now && ms(p.crown) <= now + CROWN_MS ? ms(p.crown) : 0, side: p.side === 1 ? 1 : 0,
    medal: medals[p.uid] ?? 0, lv: `Lv.${rankIndex(level?.lp ?? 0) + 1}`,
  };
}
