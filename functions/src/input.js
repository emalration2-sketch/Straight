// What every callable checks first.
import { fail } from "./fail.js";

export const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
export function needUid(call) {
  if (!call.uid || !call.provider || call.provider === "anonymous") throw fail("login");
  return call.uid;
}
/** Exactly these keys, nothing more. */
export function readData(data, keys) {
  if (!isRecord(data) || Object.keys(data).length !== keys.length || !keys.every((k) => Object.hasOwn(data, k))) throw fail("input");
  return data;
}
