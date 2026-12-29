// What can be changed in an app that is already in the stores, without sending a new one:
//   config/app  { off: { shop: true }, min: { ios, android, web }, at }
//     off  parts of the game that rest for a while: the page doesn't open them and the server doesn't start them
//     min  the oldest APP_V (index.html) that still works in each place; an older one is asked to update
// Written by the developer role (운영자 도구 > 기능), read by everyone, signed in or not. Off is only for
// trouble: a part that App Review has not seen must not wait behind a switch.
// Shared by the page (index.html, ?v=) and the server (needOn in input.js).

/** [id, name] (names: the operator's list) */
export const PARTS = [
  ["online", "멀티플레이"], ["daily", "챌린지"], ["puzzle", "오늘의 퍼즐"], ["tower", "탑 오르기"], ["adventure", "모험"], ["line", "한 줄 승부"],
  ["shop", "상점"], ["charge", "코인 충전"], ["mission", "미션 보상"], ["nick", "닉네임 변경"],
];
export const HOMES = ["ios", "android", "web"];

/** config/app as it should be, whatever is there (nothing: all on, every version works). */
export function readApp(d) {
  const off = d?.off ?? {}, min = d?.min ?? {}, whole = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
  return { off: Object.fromEntries(PARTS.filter(([id]) => off[id] === true).map(([id]) => [id, true])), min: Object.fromEntries(HOMES.map((h) => [h, whole(min[h])])) };
}
