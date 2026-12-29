// What bought and mailed items are called, for the admin site. The same names as the lists in index.html
// (tests/admin.test.js compares them). Characters: LOOKS in looks.js has theirs.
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
  cheer: {
    tiger: "어흥", panda: "뒹굴뒹굴", crow: "까악까악", unicorn: "히히힝", duck: "꽥꽥", rabbit: "깡충깡충",
  },
};
export const ITEM_NAMES = {
  ...Object.fromEntries(Object.entries(NAMES).flatMap(([kind, list]) => Object.entries(list).map(([id, name]) => [`${kind}:${id}`, name]))),
  ...Object.fromEntries(Object.entries(LOOKS.avatar).map(([name, it]) => [it.key, name])),
};
export const KIND_NAMES = { avatar: "캐릭터", pattern: "패턴", border: "테두리", theme: "테마", cheer: "표현", title: "칭호" };
/** "border:bolt" -> "테두리 「볼트」"; one this list doesn't know is shown by its key. */
export function itemName(key) {
  const [kind, id = ""] = String(key).split(":");
  return `${KIND_NAMES[kind] ?? kind} 「${ITEM_NAMES[key] ?? id}」`;
}
