// Function body -> callable. Only the game's own pages may call it; internal errors are not shown.
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { deps } from "./deps.js";
import { failOf } from "./fail.js";

const ORIGINS = ["https://emalration2-sketch.github.io", "https://straight.pixelroom.co.kr", "capacitor://localhost", "https://localhost"];

/** Name and place only: messages may contain document paths or values. */
export function logError(where, err) {
  const e = err instanceof Error ? err : null;
  console.error(`[${where}]`, e?.name ?? typeof err, (e?.stack ?? "").split("\n").filter((l) => l.trim().startsWith("at ")).slice(0, 4).join(" | "));
}

export function callable(body) {
  const emulator = process.env.FUNCTIONS_EMULATOR === "true";
  return onCall({ enforceAppCheck: !emulator && process.env.APP_CHECK === "on", cors: emulator ? true : ORIGINS }, async (req) => {
    try {
      return await body(deps(), { uid: req.auth?.uid, provider: req.auth?.token.firebase?.sign_in_provider, data: req.data });
    } catch (err) {
      const f = failOf(err);
      if (f.code === "internal") {
        logError("callable", err);
        throw new HttpsError("internal", "server error", { reason: "internal" });
      }
      throw new HttpsError(f.code, f.message, f.reason ? { reason: f.reason } : undefined);
    }
  });
}

/** The admin site's one function (admin/admin.js). Its address is not the game's and not in this public
 *  repository, it has no App Check token to send, and what goes wrong is an answer, never thrown. */
export function adminCallable(body) {
  const emulator = process.env.FUNCTIONS_EMULATOR === "true", origins = (process.env.HQ_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  return onCall({ enforceAppCheck: false, cors: emulator ? true : origins.length ? origins : false, maxInstances: 2 }, async (req) => {
    try {
      const { uid, token } = req.auth ?? {};
      return await body(deps(), { uid, provider: token?.firebase?.sign_in_provider, authTime: (token?.auth_time ?? 0) * 1000, data: req.data });
    } catch (err) {
      logError("admin", err);
      return { ok: false, v: 1, error: { code: "internal", message: "처리하지 못했습니다. 잠시 후 다시 시도해 주세요." } };
    }
  });
}
