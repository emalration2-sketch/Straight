// What every callable checks first.
import { liveEvents, readEvents } from "./events.js";
import { fail } from "./fail.js";
import { readApp, rests } from "./switches.js";

export const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
export function needUid(call) {
  if (!call.uid || !call.provider || call.provider === "anonymous") throw fail("login");
  return call.uid;
}
// Switches and events are read at most twice a minute by each server. While a list can't be read the last one
// stays; without one nothing rests and there are no events.
const KEEP_MS = 30000;
async function listed(deps, name, read) {
  const now = deps.now();
  let kept = deps.cache.get(name);
  if (!kept || now - kept.at >= KEEP_MS) {
    const doc = await deps.store.read(`config/${name}`).catch((e) => { console.error(`[config/${name}]`, e?.code ?? e?.name); return undefined; });
    kept = { at: now, is: doc === undefined && kept ? kept.is : read(doc) };
    deps.cache.set(name, kept);
  }
  return kept.is;
}
/** For what starts something new. What was paid for or begun is always finished. */
export async function needOn(deps, part) {
  if (rests(await listed(deps, "app", readApp), part)) throw fail("resting");
}
/** { kind: { id, start, end, weekend } } for the events that are open now (events.js) */
export const eventsNow = async (deps) => liveEvents(await listed(deps, "events", readEvents), deps.now());
/** The player saw a price and pays what it is now: never more than that. */
export function needPrice(seen, price) {
  if (seen !== undefined && !(Number.isSafeInteger(seen) && seen >= price)) throw fail("off_sale");
  return price;
}
/** Exactly these keys, nothing more; `maybe`: one that older pages don't send. */
export function readData(data, keys, maybe) {
  if (!isRecord(data) || !keys.every((k) => Object.hasOwn(data, k)) || Object.keys(data).length !== keys.length + (maybe && Object.hasOwn(data, maybe) ? 1 : 0)) throw fail("input");
  return data;
}
