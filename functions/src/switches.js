// What can be changed in an app that is already in the stores, without sending a new one:
//   config/app  { off: { shop: true }, say: { shop: "…" }, min: { ios, android, web }, maint: { message, until }, at }
//     off    parts of the game that rest for a while: the page doesn't open them and the server doesn't start them
//     say    what players are told about a part that rests; without it they read the usual line
//     min    the oldest APP_V (index.html) that still works in each place; an older one is asked to update
//     maint  점검: MAINT_PARTS rest and the main screen says why. until (ms or null) is only told, never obeyed
// Written by the developer role (운영자 도구 > 기능) and the company's admin site, read by everyone, signed in
// or not. Off is only for trouble: a part that App Review has not seen must not wait behind a switch.
// Shared by the page (index.html, ?v=) and the server (needOn in input.js).

/** [id, name] (names: the operator's list) */
export const PARTS = [
  ["online", "멀티플레이"], ["daily", "챌린지"], ["puzzle", "오늘의 퍼즐"], ["tower", "탑 오르기"], ["adventure", "모험"], ["line", "한 줄 승부"],
  ["shop", "상점"], ["charge", "코인 충전"], ["mission", "미션 보상"], ["nick", "닉네임 변경"],
];
export const HOMES = ["ios", "android", "web"];
export const MAINT_PARTS = ["online", "daily"];

/** config/app as it should be, whatever is there (nothing: all on, every version works). */
export function readApp(d) {
  const off = d?.off ?? {}, say = d?.say ?? {}, min = d?.min ?? {}, whole = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
  const resting = PARTS.map(([id]) => id).filter((id) => off[id] === true), line = (s) => typeof s === "string" && !!s;
  return {
    off: Object.fromEntries(resting.map((id) => [id, true])), say: Object.fromEntries(resting.filter((id) => line(say[id])).map((id) => [id, say[id]])),
    min: Object.fromEntries(HOMES.map((h) => [h, whole(min[h])])), maint: line(d?.maint?.message) ? { message: d.maint.message, until: whole(d.maint.until) || null } : null,
  };
}
/** app = readApp() */
export const rests = (app, part) => app.off[part] === true || (!!app.maint && MAINT_PARTS.includes(part));
