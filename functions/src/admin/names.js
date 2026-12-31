// Every item of the collection but the ones everybody starts with, and what it is called, for the admin site.
// The same as the lists in index.html (tests/admin.test.js compares them: a new item belongs here too).
// Characters that are given out: LOOKS in looks.js has theirs.
import { LOOKS } from "../looks.js";

const NAMES = {
  pattern: {
    onyx: "오닉스", stained: "스테인드글라스", harlequin: "할리퀸", neon: "네온", aurora: "오로라", tiger: "타이거 스킨", bone: "뼈다귀", bamboo: "대나무", framecut: "프레임컷",
    crystal: "샤드", sakura: "벚꽃", snowflake: "눈송이", pawprint: "고양이 발자국", barcode: "바코드", hippo: "퐁당", bear: "아이디어", rabbit: "당근밭", octopus: "빨판",
    crab: "바닷가", shrimp: "별잠", whale: "물보라", sheep: "양털", cow: "얼룩소", mouse: "치즈", snake: "박쥐 성", deer: "두근두근", croc: "악어 이빨", chameleon: "카멜레온",
    alpaca: "원두", parrot: "음표", rooster: "달걀 프라이", bee: "꿀단지", spider: "거미줄", toast: "식빵", meadow: "꽃밭", tailcut: "꼬리 자르기", fumes: "초록 구름",
    polka: "물방울무늬", fog: "안개", burrow: "땅굴", peacock: "공작 깃", camel: "사막", rainbow: "무지개 갈기", shoots: "죽순", forsythia: "개나리", umbrella: "장마",
    songpyeon: "한가위", sock: "겨울 양말",
  },
  border: {
    owlmoon: "달밤", dragon: "용비늘", bolt: "볼트", wind: "윈드", stars: "별자리", heart: "하트", blackgold: "블랙골드", candy: "캔디", mint: "민트", wave: "파도",
    shell: "등껍질", tiger: "호랑이 꼬리", hippo: "물풍선", bear: "전구", rabbit: "당근", octopus: "문어 다리", crab: "집게", shrimp: "베개", whale: "확성기", sheep: "울타리",
    cow: "소 방울", mouse: "구멍 치즈", snake: "망토", deer: "심장 박동", croc: "덥석", chameleon: "날름", alpaca: "라떼", parrot: "마이크", rooster: "달걀", bee: "꿀",
    spider: "대롱대롱", toast: "토스트", turban: "점술사 터번", snort: "콧김", sting: "독침", lantern: "등불", fullbus: "만원 버스", pricetag: "가격표", peacock: "색종이",
    camel: "오아시스", choco: "초콜릿", carnation: "카네이션", bingsu: "팥빙수", bungeo: "붕어빵",
  },
  theme: {
    nacre: "자개", neon: "네온 아케이드", ocean: "오션 딥", felt: "그린 펠트", gold: "로얄 골드", galaxy: "갤럭시",
  },
  title: { founder: "라떼는 말이야" },
  cheer: {
    tiger: "어흥", panda: "뒹굴뒹굴", crow: "까악까악", unicorn: "히히힝", duck: "꽥꽥", rabbit: "깡충깡충",
  },
};
// What the page gives for achievements. Only the page knows who has them.
const EARNED = {
  title: {
    beginner: "초보", skilled: "승부사", master: "카드의 신", consistent: "개근상", veteran: "카드에 진심", peace: "평화주의자", collector: "조커 마니아", social: "인싸 등극", allcolor: "정복자",
    bomber: "폭탄마", streak: "연승 머신", prismhunter: "프리즘 헌터", hardcore: "고수", challenger: "챌린저", bookend: "도장 깨기", puzzler: "퍼즐러", allstars: "별 볼 일 있음", mate: "짝꿍",
    harmony: "환상의 호흡", soulmate: "영혼의 단짝", grandmaster: "레전드",
  },
  border: {
    sprout: "새싹", flame: "불꽃", chrome: "크롬", mane: "사자 갈기", crystal: "수정구", trophy: "트로피", goldstamp: "금도장", towertop: "꼭대기", foxfire: "여우불", legend: "솔라리스",
  },
  pattern: {
    diagonal: "다이애그널", ripple: "리플", scale: "비늘", honeycomb: "허니콤", cosmic: "루나", hologram: "홀로그램", nebula: "네뷸라", goldfoil: "로열", fireworks: "폭죽",
  },
  avatar: { "츄르줘": "츄르줘", "어어어중심": "어어어중심", "용씨": "용씨", "아울 렛": "아울 렛", "꾀돌이": "꾀돌이", "화석연료": "화석연료" },
};
const keysOf = (lists) => Object.fromEntries(Object.entries(lists).flatMap(([kind, list]) => Object.entries(list).map(([id, name]) => [`${kind}:${id}`, name])));
const EARNED_NAMES = keysOf(EARNED);
export const isEarned = (key) => Object.hasOwn(EARNED_NAMES, key);
/** key, as wallets/{uid}.items holds it -> name */
export const ITEM_NAMES = {
  ...keysOf(NAMES), ...EARNED_NAMES,
  ...Object.fromEntries(Object.entries(LOOKS.avatar).map(([name, it]) => [it.key, name])),
};
export const KIND_NAMES = { avatar: "캐릭터", pattern: "패턴", border: "테두리", theme: "테마", cheer: "표현", title: "칭호" };
/** What a letter calls it (campaigns/{id}.rewardId): there a character goes by its name. */
export const rewardIdOf = (key) => (key.startsWith("avatar:") && ITEM_NAMES[key] ? `avatar:${ITEM_NAMES[key]}` : key);
const BY_REWARD = Object.fromEntries(Object.keys(ITEM_NAMES).map((key) => [rewardIdOf(key), key]));
/** The items a player got by mail -> their keys. Only the receipts say so: they are not in the wallet. */
export async function mailedItems(deps, uid) {
  const part = (min, max) => deps.store.rows(`users/${uid}/mail`, { where: [["reward", ">=", min], ["reward", "<", max]], limit: 200 });
  const rows = await Promise.all([part("avatar:", "border;"), part("cheer:", "cheer;"), part("pattern:", "pattern;"), part("theme:", "title;")]);   // not the coins, tickets and notes
  return rows.flat().map((r) => BY_REWARD[r.data.reward] ?? r.data.reward);
}
/** "border:bolt" -> "테두리 「볼트」"; one this list doesn't know is shown by its key. */
export function itemName(key) {
  const [kind, id = ""] = String(key).split(":");
  return `${KIND_NAMES[kind] ?? kind} 「${ITEM_NAMES[key] ?? id}」`;
}
