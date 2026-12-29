// Mission coins: paid when the games judged here say the mission is done.
import { seededRng } from "./engine.js";
import { fail } from "./fail.js";
import { TIMES } from "./events.js";
import { eventsNow, needOn, needUid, readData } from "./input.js";
import { MISSION_PERIODS, periodCounts, periodMissions } from "./progress.js";
import { statsPath, walletPath } from "./docs.js";

/** { period: "day" | "week" | "month", slot: 0-2 } -> { wallet, coins } (coins 0: claimed before) */
export async function missionClaimCall(deps, call) {
  const uid = needUid(call), { period, slot } = readData(call.data, ["period", "slot"]);
  const P = MISSION_PERIODS.find((x) => x.id === period);
  if (!P || ![0, 1, 2].includes(slot)) throw fail("input");
  await needOn(deps, "mission");
  const each = P.each * ((await eventsNow(deps)).mission ? TIMES : 1);
  return deps.store.tx(async (t) => {
    const [wallet, stats] = await Promise.all([t.get(walletPath(uid)), t.get(statsPath(uid))]), now = deps.now();
    if (!wallet) throw fail("not_done");
    const done = wallet[P.keyF] === P.cur(now) && Array.isArray(wallet[P.doneF]) ? wallet[P.doneF] : [];
    if (done.includes(slot)) return { wallet, coins: 0 };
    const mission = periodMissions(P, now, seededRng)[slot];
    if ((periodCounts(stats?.miss, P, now)[mission.k] ?? 0) < mission.n) throw fail("not_done");
    const next = { ...wallet, coins: wallet.coins + each, [P.keyF]: P.cur(now), [P.doneF]: [...done, slot] };
    t.set(walletPath(uid), next);
    return { wallet: next, coins: each };
  });
}
