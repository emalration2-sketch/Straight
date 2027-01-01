// Unit-test rig: in-memory database, fake Google, test Apple chain. Nothing real is contacted.
import { aiMove, currentSeat, newGame, play } from "../src/engine.js";
import { appleAccountToken, playAccountTag, txKey } from "../src/billing.js";
import { shortagePath, txPath, walletPath } from "../src/docs.js";
import { CallFail } from "../src/fail.js";
import { storePurchaseCall } from "../src/purchase.js";
import { ID } from "../src/store.js";
import { makeChain, makeJws } from "../../tools/pay-test/appleCert.mjs";

export const T0 = Date.UTC(2026, 11, 26, 3, 0);
export const DAY = 86400000;
export const PKG = "com.example.straight", BUNDLE = "com.example.straight.ios";
export const ENV = { PAY_STORE: "on", PLAY_PACKAGE: PKG, APPLE_BUNDLE_ID: BUNDLE };
export const chain = makeChain(T0);

/** Like Firestore: one transaction at a time, all-or-nothing, reads before writes. */
export function memoryStore() {
  const docs = new Map();
  let line = Promise.resolve();
  const peek = (p) => (docs.has(p) ? JSON.parse(docs.get(p)) : null);
  // For the admin site: dates come back as dates, and compare by their time.
  const dated = (v) => (v instanceof Date ? v : typeof v === "string" && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : Array.isArray(v) ? v.map(dated) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dated(x)])) : v);
  const time = (v) => (v instanceof Date ? v.getTime() : v), at = (r, f) => (f === ID ? r.id : time(f.split(".").reduce((o, k) => o?.[k], r.data)));
  const OPS = { "==": (a, b) => a === b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b };
  const inCol = (col, where) => [...docs.keys()].filter((p) => p.startsWith(col + "/") && !p.slice(col.length + 1).includes("/")).map((p) => ({ id: p.slice(col.length + 1), data: dated(peek(p)) }))
    .filter((r) => where.every(([f, op, v]) => at(r, f) !== undefined && at(r, f) !== null && typeof at(r, f) === typeof time(v) && OPS[op](at(r, f), time(v))));
  return {
    docs, peek, put: (p, d) => { docs.set(p, JSON.stringify(d)); }, read: async (p) => dated(peek(p)),
    count: async (col, where = []) => inCol(col, where).length, many: async (paths) => paths.map((p) => dated(peek(p))),
    rows: async (col, { where = [], order, desc = false, limit, after }) => {
      const by = order ?? where.find(([, op]) => op !== "==")?.[0] ?? ID, less = (a, b) => (at(a, by) === at(b, by) ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : at(a, by) < at(b, by) ? -1 : 1);
      const rows = inCol(col, where).filter((r) => at(r, by) !== undefined).sort((a, b) => (desc ? -less(a, b) : less(a, b)));
      const from = after ? rows.findIndex((r) => at(r, by) === time(after.value) && r.id === after.id) + 1 : 0;
      return rows.slice(from, from + limit);
    },
    find: async (col, field, value) => [...docs.keys()].filter((p) => p.startsWith(col + "/")).map(peek).filter((d) => d[field] === value).slice(0, 1),
    tx(fn) {
      const run = line.then(async () => {
        const writes = new Map();
        const out = await fn({
          get: async (p) => { if (writes.size) throw new Error("read after write"); return dated(peek(p)); },
          set: (p, d) => { writes.set(p, JSON.stringify(d)); },
          del: (p) => { writes.set(p, null); },
          add: (p, d) => { writes.set(p, JSON.stringify({ ...peek(p), ...d })); },
        });
        for (const [p, t] of writes) { if (t === null) docs.delete(p); else docs.set(p, t); }
        return out;
      });
      line = run.catch(() => undefined);
      return run;
    },
    list: async (col, q) => [...docs.keys()].filter((p) => p.startsWith(col + "/")).map((p) => ({ id: p.slice(col.length + 1), data: peek(p) }))
      .filter((r) => r.data[q.field] >= q.min && (q.max === undefined || r.data[q.field] < q.max))
      .sort((a, b) => (a.data[q.field] === b.data[q.field] ? (a.id < b.id ? -1 : 1) : a.data[q.field] < b.data[q.field] ? -1 : 1))
      .filter((r) => !q.after || r.data[q.field] > q.after.value || (r.data[q.field] === q.after.value && r.id > q.after.id)).slice(0, q.limit),
  };
}
export function fakeGoogle() {
  const g = { purchases: new Map(), orders: new Map(), voided: [], consumed: [], consumeFails: false, status: 0, calls: 0 };
  g.fetch = async (url) => {
    g.calls++;
    const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
    if (g.status) return res(g.status, null);
    const path = new URL(url).pathname;
    const token = decodeURIComponent(path.split("/tokens/")[1] ?? "");
    if (token.endsWith(":consume")) {
      if (g.consumeFails) return res(500, null);
      g.consumed.push(token.slice(0, -8));
      g.purchases.get(token.slice(0, -8)).consumptionState = 1;
      return res(204, null);
    }
    if (token) return g.purchases.has(token) ? res(200, { ...g.purchases.get(token) }) : res(404, null);
    if (path.endsWith("/voidedpurchases")) return res(200, { voidedPurchases: g.voided.map((orderId) => ({ orderId })) });
    const order = decodeURIComponent(path.split("/orders/")[1] ?? "");
    return g.orders.has(order) ? res(200, g.orders.get(order)) : res(404, null);
  };
  return g;
}
export function rig(env = ENV) {
  const store = memoryStore(), google = fakeGoogle();
  let now = T0, ids = 0;
  const newId = () => `00000000-0000-4000-8000-${String(++ids).padStart(12, "0")}`;
  return {
    store, google, tick: (ms) => { now += ms; }, now: () => now,
    deps: { store, now: () => now, env, newId, dice: () => ++ids, cache: new Map(), emailOf: async (uid) => `${uid}@example.com`, loginsOf: async (uids) => Object.fromEntries(uids.map((uid) => [uid, { login: "구글", joinedAt: T0 - 9 * DAY, seenAt: T0 - DAY }])), fetch: google.fetch, playToken: async () => "tok", playApi: "http://fake.invalid/v3", appleRoot: chain.rootSha256 },
    wallet: (uid) => store.peek(walletPath(uid)),
    /** What a client purchase does under the rules: coins down, paid = min(paid, coins). */
    spend: (uid, n) => { const w = store.peek(walletPath(uid)); w.coins -= n; w.paid = Math.min(w.paid ?? 0, w.coins); store.put(walletPath(uid), w); },
    earn: (uid, n) => { const w = store.peek(walletPath(uid)); w.coins += n; store.put(walletPath(uid), w); },
    tx: (s, order) => store.peek(txPath(txKey(s, order))),
    short: (s, order) => store.peek(shortagePath(txKey(s, order))),
  };
}
export const call = (uid, data, provider = "google.com", authTime = T0) => ({ uid, provider, data, authTime });
export const pid = (coins) => `straight.coins_${coins}`;
export function playReceipt(r, uid, coins, order, over = {}) {
  const token = `playtoken-${order}`;
  r.google.purchases.set(token, { purchaseState: 0, consumptionState: 0, orderId: order, obfuscatedExternalAccountId: playAccountTag(uid), ...over });
  return { store: "play", productId: pid(coins), token };
}
export const buyPlay = (r, uid, coins, order, over) => storePurchaseCall(r.deps, call(uid, playReceipt(r, uid, coins, order, over)));
export const jws = (payload) => makeJws(chain.certs, payload);
export const appleTx = (uid, coins, order, over = {}) => ({
  transactionId: order, bundleId: BUNDLE, productId: pid(coins), type: "Consumable", quantity: 1, environment: "Production",
  appAccountToken: appleAccountToken(uid), signedDate: T0, ...over,
});
export const appleReceipt = (uid, coins, order, over) => ({ store: "apple", productId: pid(coins), token: jws(appleTx(uid, coins, order, over)) });
export const buyApple = (r, uid, coins, order, over) => storePurchaseCall(r.deps, call(uid, appleReceipt(uid, coins, order, over)));
export function notice(type, order, at, txOver = {}, dataOver = {}) {
  const tx = appleTx("u1", 110, order, type === "REFUND_REVERSED" ? txOver : { revocationDate: at, ...txOver });
  return { signedPayload: jws({ notificationType: type, signedDate: at, data: { bundleId: BUNDLE, environment: "Production", signedTransactionInfo: jws(tx), ...dataOver } }) };
}
const textOf = (m) => (m.type === "capture" ? `c${m.hand}-${m.floor}` : m.type === "bomb" ? `b${m.id}` : m.type === "joker" ? `j${m.id}` : m.type === "ability" ? `x${m.id ?? ""}` : "d");
/** What a sensible player would do now, as the page writes it down. */
export const goodMove = (g) => textOf(aiMove(g, currentSeat(g)));
/** The moves of seat 0 through a whole solo game. */
export function playThrough(setup) {
  const g = newGame(setup), moves = [];
  while (!g.gameOver) {
    const seat = currentSeat(g);
    if (!g.players[seat].isAI) moves.push(goodMove(g));
    if (!play(g, seat, g.players[seat].isAI ? "i" : moves.at(-1), { online: g.players[seat].isAI })) throw new Error("illegal");
  }
  return { g, moves };
}
export async function reason(p) {
  try { await p; } catch (e) {
    if (e instanceof CallFail) return e.reason ?? e.code;
    throw e;
  }
  return "ok";
}
