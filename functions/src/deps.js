// What the function bodies need, made once per instance on the first call.
import { randomInt, randomUUID } from "node:crypto";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { metadataToken, PLAY_API } from "./billing.js";
import { fail } from "./fail.js";
import { firestoreStore } from "./store.js";

// Settings live in functions/.env (not committed):
//   PAY_STORE=on            the main switch; anything else = purchases off
//   PLAY_PACKAGE, APPLE_BUNDLE_ID
//   PLAY_TEST=on            also pay out Play license-tester purchases
//   APPLE_SANDBOX=on        also pay out sandbox purchases (App Review buys in the sandbox)
//   APP_CHECK=on            require App Check on the callables (never on `admin`: HQ has none to send)
//   HQ_ORIGINS              where the admin site is, with commas; without it no page may call `admin`
export const storeOn = (env) => env.PAY_STORE === "on";

export function setting(v, name) {
  if (!v) {
    console.error("[store] missing setting", name);
    throw fail("pay_off", "store not set up");
  }
  return v;
}
export async function playApi(deps) {
  const pkg = setting(deps.env.PLAY_PACKAGE, "PLAY_PACKAGE");
  return { fetch: deps.fetch, base: deps.playApi, pkg, token: await deps.playToken() };
}

const LOGINS = { "google.com": "구글", "apple.com": "애플" };
/** { uid: { login, joinedAt, seenAt } } for the accounts that exist (100 at most). */
async function loginsOf(uids) {
  if (!uids.length) return {};
  const { users } = await getAuth().getUsers(uids.map((uid) => ({ uid })));
  return Object.fromEntries(users.map((u) => [u.uid, {
    login: LOGINS[u.providerData[0]?.providerId] ?? "기타", joinedAt: Date.parse(u.metadata.creationTime) || 0, seenAt: Date.parse(u.metadata.lastSignInTime) || 0,
  }]));
}

let extra = {};
let made = null;
/** Emulator test entry only (tools/pay-test). */
export function overrideDeps(more) {
  extra = more;
  made = null;
}
export function deps() {
  if (made) return made;
  // firebase-functions makes its own named app while it checks a login, so look for the default one.
  if (!getApps().some((a) => a.name === "[DEFAULT]")) initializeApp();
  const fetchFn = (url, init) => fetch(url, init);
  made = {
    store: firestoreStore(getFirestore()), now: () => Date.now(), env: process.env,
    fetch: fetchFn, playToken: metadataToken(fetchFn), playApi: PLAY_API,
    newId: randomUUID, dice: (n) => randomInt(n), cache: new Map(),
    emailOf: async (uid) => { const u = await getAuth().getUser(uid); return u.emailVerified ? u.email : null; }, loginsOf, ...extra,
  };
  return made;
}
