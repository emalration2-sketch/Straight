// Failures the functions report. wrap.js turns them into HttpsError(code, message, { reason }).
const CODE = {
  login: "unauthenticated", pay_off: "failed-precondition", store_fail: "failed-precondition",
  store_used: "failed-precondition", store_pending: "failed-precondition", input: "invalid-argument", internal: "internal",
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
