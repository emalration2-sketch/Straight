// What the emulator tests share: players signing in, calling functions, reading and writing over REST.
export const PORTS = JSON.parse(process.env.PAY_PORTS);
const PROJECT = "demo-straight";
export const FN = `http://127.0.0.1:${PORTS.functions}/${PROJECT}/us-central1`;
export const NAME = `projects/${PROJECT}/databases/(default)/documents`, DB = `http://127.0.0.1:${PORTS.firestore}/v1/${NAME}`;

let failed = 0, passed = 0;
export const is = (got, want, what) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { passed++; return; }
  failed++;
  console.log(`FAIL ${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
};
const enc = (v) => v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) }
  : typeof v === "string" ? { stringValue: v } : v instanceof Date ? { timestampValue: v.toISOString() }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
export const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = (v) => "integerValue" in v ? Number(v.integerValue) : "arrayValue" in v ? (v.arrayValue.values ?? []).map(dec)
  : "mapValue" in v ? decAll(v.mapValue.fields) : Object.values(v)[0];
const decAll = (f) => Object.fromEntries(Object.entries(f ?? {}).map(([k, v]) => [k, dec(v)]));
/** The server's clock, as the page's serverTimestamp(). */
export const NOW = Symbol("now");
export const set = (path, data) => {
  const keys = Object.keys(data), at = keys.filter((k) => data[k] === NOW), plain = Object.fromEntries(keys.filter((k) => data[k] !== NOW).map((k) => [k, data[k]]));
  return { update: { name: `${NAME}/${path}`, fields: fields(plain) }, ...(at.length ? { updateTransforms: at.map((fieldPath) => ({ fieldPath, setToServerValue: "REQUEST_TIME" })) } : {}) };
};
/** Only these fields (setDoc with merge). */
export const patch = (path, data) => ({ ...set(path, data), updateMask: { fieldPaths: Object.keys(data).filter((k) => data[k] !== NOW) } });
/** Adds one entry to an online game's log, as the page does (arrayUnion, and turnAt = now when it ends the turn). */
export const move = (path, entry, { turnAt = !/^[brf]/.test(entry.a) } = {}) => ({
  update: { name: `${NAME}/${path}`, fields: {} }, updateMask: { fieldPaths: [] }, currentDocument: { exists: true },
  updateTransforms: [{ fieldPath: "log", appendMissingElements: { values: [enc(entry)] } }, ...(turnAt ? [{ fieldPath: "turnAt", setToServerValue: "REQUEST_TIME" }] : [])],
});
export const del = (path) => ({ delete: `${NAME}/${path}` });
const post = (url, token, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
/** true if the rules let the write through; anything but allowed/refused is an error */
export async function write(user, ...writes) {
  const r = await post(`${DB}:commit`, user.token, { writes });
  if (r.status !== 200 && r.status !== 403) throw new Error(`commit ${r.status} ${await r.text()}`);
  return r.status === 200;
}
export async function read(user, path) {
  const r = await fetch(`${DB}/${path}`, { headers: { Authorization: `Bearer ${user.token}` } });
  return r.status === 200 ? decAll((await r.json()).fields) : r.status;
}
export const list = async (user, path) => (await fetch(`${DB}/${path}`, { headers: { Authorization: `Bearer ${user.token}` } })).status;
export async function query(user, col, field, min) {
  const r = await post(`${DB}:runQuery`, user.token, { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: "GREATER_THAN_OR_EQUAL", value: enc(min) } } } });
  return r.status === 200 ? (await r.json()).filter((x) => x.document).map((x) => x.document.name.split("/").pop()).sort() : r.status;
}
export const owner = { token: "owner" };   // the emulator's rules bypass

export async function signIn(sub) {
  const id = JSON.stringify({ sub, email: `${sub}@example.com`, email_verified: true });
  const r = await post(`http://127.0.0.1:${PORTS.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo`, "",
    { postBody: `id_token=${encodeURIComponent(id)}&providerId=google.com`, requestUri: "http://localhost", returnSecureToken: true });
  const j = await r.json();
  if (!j.idToken) throw new Error(`sign-in ${r.status} ${JSON.stringify(j.error)}`);
  return { uid: j.localId, token: j.idToken };
}
let callsAt = FN;
/** Where the calls below go from now on (serve.mjs). */
export function callTo(url) { callsAt = url; }
export async function call(user, name, data) {
  const r = await fetch(`${callsAt}/${name}`, { method: "POST", headers: { "Content-Type": "application/json", ...(user ? { Authorization: `Bearer ${user.token}` } : {}) }, body: JSON.stringify({ data }) });
  if (r.status === 404) throw new Error("the emulator did not load the functions (it sometimes fails to at start): run this again");
  const j = await r.json();
  return j.result ?? { error: j.error?.details?.reason ?? j.error?.status };
}

export function fail(e) { failed++; console.log("FAIL", e); }
export function done() {
  console.log(`${passed} ok, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
