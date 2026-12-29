// Cloud Functions: judging finished games, paying missions, nicknames, the shop, the company's admin site, and
// coin packs bought in the app stores (off until PAY_STORE=on, see deps.js).
// us-central1: next to the Firestore database (nam5).
import { setGlobalOptions } from "firebase-functions/v2";
import { onRequest } from "firebase-functions/v2/https";
import { onMessagePublished } from "firebase-functions/v2/pubsub";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { adminCall } from "./admin/admin.js";
import { deps } from "./deps.js";
import { gameFinishCall, gameStartCall } from "./judge.js";
import { missionClaimCall } from "./missions.js";
import { nickChangeCall, nickSanctionCall } from "./nick.js";
import { storeCheckCall, storePurchaseCall } from "./purchase.js";
import { appleNotifyRun, playNotifyRun, voidPollRun } from "./refund.js";
import { shopCall } from "./shop.js";
import { adminCallable, callable, logError } from "./wrap.js";

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

export const gameStart = callable(gameStartCall);
export const gameFinish = callable(gameFinishCall);
export const missionClaim = callable(missionClaimCall);
export const nickChange = callable(nickChangeCall);
export const nickSanction = callable(nickSanctionCall);
export const shop = callable(shopCall);
export const admin = adminCallable(adminCall);

export const storeCheck = callable(storeCheckCall);
export const storePurchase = callable(storePurchaseCall);

/** App Store Server Notifications v2: this address goes into App Store Connect. */
export const storeAppleNotify = onRequest(async (req, res) => {
  if (req.method !== "POST") { res.status(405).end(); return; }
  try {
    const out = await appleNotifyRun(deps(), req.body);
    res.status(out.status).json({ note: out.note });
  } catch (err) {
    logError("apple notice", err);
    res.status(500).json({ note: "retry" });
  }
});

/** Play real-time developer notifications (Pub/Sub topic play-rtdn). */
export const storePlayNotify = onMessagePublished({ topic: "play-rtdn", retry: true }, async (ev) => {
  await playNotifyRun(deps(), ev.data.message.data, Date.parse(ev.time));
});

/** 05:00 KST every day. */
export const storeVoidPoll = onSchedule({ schedule: "0 5 * * *", timeZone: "Asia/Seoul", timeoutSeconds: 540, retryCount: 0 }, async () => {
  await voidPollRun(deps());
});
