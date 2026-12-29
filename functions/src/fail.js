// Failures the functions report. wrap.js turns them into HttpsError(code, message, { reason }).
const CODE = {
  login: "unauthenticated", pay_off: "failed-precondition", store_fail: "failed-precondition",
  store_used: "failed-precondition", store_pending: "failed-precondition",
  // games: played on another version · not in the lobby (any more) · unknown or replaced · not a real
  // game · still going · today's challenge is used up · banned; missions: not finished yet ·
  // nicknames: someone has it, not enough coins, not the player's name any more · operators only ·
  // shop: nothing left to get · no such draw, or no membership draw left · a draw waits for its pick ·
  // not in the shop (any more), or not at that price · turned off for a while (switches.js)
  old_app: "failed-precondition", not_ready: "failed-precondition", no_game: "failed-precondition", bad_game: "failed-precondition",
  not_over: "failed-precondition", played: "failed-precondition", banned: "failed-precondition", not_done: "failed-precondition",
  taken: "failed-precondition", coins: "failed-precondition", renamed: "failed-precondition", operator: "permission-denied",
  all_owned: "failed-precondition", no_draw: "failed-precondition", open_draw: "failed-precondition", off_sale: "failed-precondition",
  resting: "failed-precondition",
  input: "invalid-argument", internal: "internal",
};
export class CallFail extends Error {
  constructor(code, reason, message) {
    super(message);
    this.name = "CallFail";
    this.code = code;
    this.reason = reason;
  }
}
export const fail = (reason, message = reason) => new CallFail(CODE[reason], reason, message);
/** The store or the database is briefly down: the app keeps the receipt and asks again. */
export const unavailable = (message) => new CallFail("unavailable", undefined, message);

// Firestore: unknown, deadline, exhausted, aborted, internal, unavailable.
const TEMPORARY = [2, 4, 8, 10, 13, 14];
export function failOf(err) {
  if (err instanceof CallFail) return err;
  if (TEMPORARY.includes(err?.code)) return unavailable("database busy");
  return new CallFail("internal", "internal", err instanceof Error ? err.message : String(err));
}
