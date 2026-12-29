// The rules a game is played by. People update an app on different days, so the version before this one
// goes on for a while: its rules stay on the server as a file of their own, and a game is always judged
// by the rules it was dealt with. When ENGINE_V goes up:
//   1. git show <the last release>:functions/src/engine.js > functions/src/engine.v3.js   (3: its ENGINE_V)
//   2. import * as v3 from "./engine.v3.js";   KEPT = [{ rules: v3, until: Date.UTC(2027, 1, 14) }]
//   3. functions first, then the app in both stores. Rooms are only shared by players of one version.
// After `until` it starts no more games; the ones already going still count. The file can go a week later.
import * as rules from "./engine.js";

const KEPT = [];
export const ENGINES = { rules, kept: KEPT };

/** The rules of version v, or null. now: for a new game; without it, for one that was dealt already. */
export function rulesOfVersion(v, now = 0, { rules: latest, kept } = ENGINES) {
  if (v === latest.ENGINE_V) return latest;
  const old = kept.find((k) => k.rules.ENGINE_V === v);
  return old && now < old.until ? old.rules : null;
}
