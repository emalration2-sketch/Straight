// The company's admin site (HQ, 본부) asks here for everything: { v: 1, action, … } with its Google login
//   -> { ok: true, v: 1, data }  or  { ok: false, v: 1, error: { code, message } }   (a refusal is an answer too)
// Stage 1: it can only look; `can` in whoami is empty and nothing here changes the game.
//   hq/link            { on: true }  the game's own switch. Anything else, or no document: HQ gets nothing
//   hq/released        { ios: 3, android: 3, web: 3 }  the newest APP_V everybody can get in that store
//   hqAccounts/{uid}   { role: "admin" | "approver", name }  who may ask. devAccounts has no say here
//   hqLog/{id}         { at, by, name, kind, what, why, to? }  what was done, and who was looked at. Only added to
//   hqSeen/{by_uid}    { at }  the last look that went into hqLog
// The first three are changed by hand in the Firebase console. The rules close all five to every app,
// operators included (the last lines of firestore.rules).
import { isRecord } from "../input.js";
import { no, Refusal } from "./refuse.js";
import { VIEWS } from "./views.js";

const ROLE_NAMES = { admin: "관리자", approver: "승인 계정" };

async function answer(deps, call) {
  const { store } = deps, req = call.data;
  if ((await store.read("hq/link"))?.on !== true) no("unlinked", "이 앱에서 본부 연결을 차단했습니다. 연결은 해당 게임에서만 복구할 수 있습니다.");
  if (!isRecord(req) || req.v !== 1) no("bad_version", "화면이 최신 버전이 아닙니다. 새로고침해 주세요.");
  if (!call.uid) no("unauthenticated", "로그인해 주세요.");
  const account = call.provider === "google.com" ? await store.read(`hqAccounts/${call.uid}`) : null;
  if (!account || !Object.hasOwn(ROLE_NAMES, account.role)) no("forbidden", "이 계정에는 권한이 없습니다.");
  const view = typeof req.action === "string" && Object.hasOwn(VIEWS, req.action) ? VIEWS[req.action] : null;
  if (!view) no("unknown_action", "지원하지 않는 기능입니다.");
  if (!view.roles.includes(account.role)) no("forbidden", "승인 계정은 이 화면을 볼 수 없습니다.");
  const name = typeof account.name === "string" && account.name ? account.name : ROLE_NAMES[account.role];
  return view.run(deps, { uid: call.uid, role: account.role, name }, req);
}

export async function adminCall(deps, call) {
  try {
    return { ok: true, v: 1, data: await answer(deps, call) };
  } catch (err) {
    if (!(err instanceof Refusal)) throw err;
    return { ok: false, v: 1, error: { code: err.code, message: err.message } };
  }
}
