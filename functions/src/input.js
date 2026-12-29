// What every callable checks first.
import { fail } from "./fail.js";
import { readApp } from "./switches.js";

export const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
export function needUid(call) {
  if (!call.uid || !call.provider || call.provider === "anonymous") throw fail("login");
  return call.uid;
}
// The switches are read at most twice a minute by each server. A list that can't be read stops nobody.
const SWITCH_MS = 30000;
/** For what starts something new. What was paid for or begun is always finished. */
export async function needOn(deps, part) {
  const now = deps.now();
  let kept = deps.cache.get("switches");
  if (!kept || now - kept.at >= SWITCH_MS) {
    const doc = await deps.store.read("config/app").catch((e) => { console.error("[switches]", e?.code ?? e?.name); return undefined; });
    kept = { at: now, off: doc === undefined ? kept?.off ?? {} : readApp(doc).off };
    deps.cache.set("switches", kept);
  }
  if (kept.off[part]) throw fail("resting");
}
/** Exactly these keys, nothing more. */
export function readData(data, keys) {
  if (!isRecord(data) || Object.keys(data).length !== keys.length || !keys.every((k) => Object.hasOwn(data, k))) throw fail("input");
  return data;
}
