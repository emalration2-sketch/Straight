// Store checks (Google Play Billing, StoreKit 2). Nothing the app sends is trusted:
//   Play   purchases.products.get -> state, product, order id, test purchase, quantity, account tag
//   Apple  the signed transaction (JWS): certificate chain pinned to Apple Root CA - G3, dates,
//          Apple's extension OIDs, signature -> bundle, product, environment, account tag
// Receipts and tokens are never logged. No extra packages: node:crypto and fetch.
import { createHash, verify as cryptoVerify, X509Certificate } from "node:crypto";
import { RATIO_FULL } from "./coins.js";
import { fail, unavailable } from "./fail.js";
import { isRecord } from "./input.js";
import { packCoins } from "./packs.js";

const sha256 = (s) => createHash("sha256").update(s).digest("hex");

/** Document id of a purchase (a hash, so store order numbers don't show up in paths). */
export const txKey = (store, order) => sha256(`${store}:${order}`).slice(0, 40);

/** Account tag the app attaches when buying (Play obfuscatedAccountId, Apple appAccountToken). */
export const playAccountTag = (uid) => sha256(`straight:${uid}`);
export function appleAccountToken(uid) {
  const h = playAccountTag(uid);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

// ---------- Google Play ----------
export const PLAY_API = "https://androidpublisher.googleapis.com/androidpublisher/v3";
const STORE_TIMEOUT_MS = 10000;
export const RECEIPT_MAX = 12000;
const NOTICE_MAX = 100000;   // Apple notices carry a signed transaction inside

async function call(fetchFn, url, init) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), STORE_TIMEOUT_MS);
  try {
    const r = await fetchFn(url, { ...init, signal: ctl.signal });
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
  } catch {
    throw unavailable("store did not answer");   // the original error may contain the URL (with the token)
  } finally {
    clearTimeout(timer);
  }
}
const auth = (api) => ({ Authorization: `Bearer ${api.token}` });
const appUrl = (api) => `${api.base}/applications/${encodeURIComponent(api.pkg)}`;
const buyUrl = (api, productId, token) => `${appUrl(api)}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}`;

export const isPlayToken = (v) => v.length >= 10 && v.length <= 1000 && /^[A-Za-z0-9._:-]+$/.test(v);

/**
 * purchases.products.get -> a purchase that may be paid out, or { why }.
 * purchaseState 0 bought, 1 cancelled, 2 pending. purchaseType absent = real, 0 = test, 2 = rewarded.
 * A tag of another account is refused. A missing tag is let through (the web payment sheet might
 * not forward it): each receipt still pays out only once.
 */
export function checkPlayPurchase(res, want) {
  if (!isRecord(res)) return { why: "shape" };
  if (packCoins(want.productId) === null) return { why: "product" };
  if (res.purchaseState === 2) return { why: "pending" };
  if (res.purchaseState !== 0) return { why: "state" };
  if (res.productId !== undefined && res.productId !== want.productId) return { why: "product" };
  if (typeof res.orderId !== "string" || res.orderId === "" || res.orderId.length > 200) return { why: "order" };
  const test = res.purchaseType === 0;
  if (res.purchaseType === 2 || (test && !want.allowTest)) return { why: "test" };
  if (res.quantity !== undefined && res.quantity !== 1) return { why: "quantity" };
  const tag = res.obfuscatedExternalAccountId;
  if (tag !== undefined && tag !== "" && tag !== want.account) return { why: "account" };
  return { ok: { store: "play", order: res.orderId, product: want.productId, test, consumed: res.consumptionState === 1, revoked: 0, revokedAt: 0, price: null, tagged: !!tag } };
}

export async function fetchPlayPurchase(api, productId, token, want) {
  const res = await call(api.fetch, buyUrl(api, productId, token), { method: "GET", headers: auth(api) });
  if (!res.ok) {
    console.warn("[store] Play refused", res.status);
    // 401/403 = our own Play Console access is not set up, not the player's receipt.
    if (res.status >= 500 || res.status === 429 || res.status === 401 || res.status === 403) throw unavailable("Play error");
    throw fail("store_fail", "Play purchase not confirmed");
  }
  const c = checkPlayPurchase(res.body, { productId, ...want });
  if (c.why) {
    console.warn("[store] Play purchase not accepted", c.why);
    throw fail(c.why === "pending" ? "store_pending" : "store_fail", "Play purchase not accepted");
  }
  if (!c.ok.tagged) console.warn("[store] Play purchase without an account tag");
  return c.ok;
}

/** Consuming also acknowledges (unacknowledged purchases are refunded after 3 days) and lets the
    pack be bought again. On failure the same receipt comes back later and is consumed then. */
export async function consumePlayPurchase(api, productId, token) {
  try {
    const res = await call(api.fetch, `${buyUrl(api, productId, token)}:consume`, { method: "POST", headers: { ...auth(api), "Content-Length": "0" } });
    if (!res.ok) console.warn("[store] Play consume failed", res.status);
    return res.ok;
  } catch {
    return false;
  }
}

/** Order ids of one-time purchases voided since startTime. */
export async function fetchPlayVoided(api, startTime, pages = 10) {
  const out = [];
  let next = "";
  for (let i = 0; i < pages; i++) {
    const q = `startTime=${Math.floor(startTime)}&type=0&maxResults=1000${next ? `&token=${encodeURIComponent(next)}` : ""}`;
    const res = await call(api.fetch, `${appUrl(api)}/purchases/voidedpurchases?${q}`, { method: "GET", headers: auth(api) });
    if (!res.ok) throw unavailable(`Play voided list ${res.status}`);
    const body = isRecord(res.body) ? res.body : {};
    for (const v of Array.isArray(body.voidedPurchases) ? body.voidedPurchases : []) {
      if (isRecord(v) && typeof v.orderId === "string" && v.orderId !== "") out.push(v.orderId);
    }
    next = isRecord(body.tokenPagination) && typeof body.tokenPagination.nextPageToken === "string" ? body.tokenPagination.nextPageToken : "";
    if (!next) break;
  }
  return out;
}

function money(v) {
  if (!isRecord(v) || typeof v.currencyCode !== "string") return null;
  const n = Number(v.units ?? 0) + Number(v.nanos ?? 0) / 1e9;
  return Number.isFinite(n) ? { cur: v.currencyCode, n } : null;
}
const timeOf = (v) => Date.parse(typeof v === "string" ? v : "") || 0;
/** orders.get -> { ratio: refunded share, 0..RATIO_FULL (processed partial refunds / order total),
    refundedAt: when (0: not refunded, or not told), price: { price, currency } or null } */
export function orderFacts(order) {
  if (!isRecord(order)) return { ratio: 0, refundedAt: 0, price: null };
  const total = money(order.total), history = isRecord(order.orderHistory) ? order.orderHistory : {};
  const price = total && total.n > 0 ? { price: Math.round(total.n * 1000), currency: total.cur } : null;
  if (order.state === "REFUNDED" || order.state === "CANCELED") {
    return { ratio: RATIO_FULL, refundedAt: timeOf(history.refundEvent?.eventTime) || timeOf(history.cancellationEvent?.eventTime), price };
  }
  if (order.state !== "PARTIALLY_REFUNDED" || !price || !Array.isArray(history.partialRefundEvents)) return { ratio: 0, refundedAt: 0, price };
  let sum = 0, at = 0;
  for (const e of history.partialRefundEvents) {
    if (!isRecord(e) || e.state !== "PROCESSED_SUCCESSFULLY" || !isRecord(e.refundDetails)) continue;
    const m = money(e.refundDetails.total);
    if (!m || m.cur !== total.cur || m.n <= 0) continue;
    sum += m.n;
    at = Math.max(at, timeOf(e.processTime));
  }
  return { ratio: Math.min(RATIO_FULL, Math.round((sum / total.n) * RATIO_FULL)), refundedAt: at, price };
}
export async function fetchOrder(api, order) {
  const res = await call(api.fetch, `${appUrl(api)}/orders/${encodeURIComponent(order)}`, { method: "GET", headers: auth(api) });
  if (!res.ok) throw unavailable(`Play order ${res.status}`);
  return orderFacts(res.body);
}

/** Real-time developer notification (base64 JSON) -> a voided one-time purchase, or null. */
export function parsePlayRtdn(data, pkg) {
  let msg = data;
  if (typeof data === "string") {
    try { msg = JSON.parse(Buffer.from(data, "base64").toString("utf8")); } catch { return null; }
  }
  if (!isRecord(msg) || msg.packageName !== pkg) return null;
  const v = msg.voidedPurchaseNotification;
  if (!isRecord(v) || v.productType !== 2 || typeof v.orderId !== "string" || v.orderId === "" || (v.refundType !== 1 && v.refundType !== 2)) return null;
  return { order: v.orderId, partial: v.refundType === 2 };
}

/** Access token of the functions' service account, which must be added as a user in Play Console. */
const PLAY_SCOPE = "https://www.googleapis.com/auth/androidpublisher";
export function metadataToken(fetchFn, now = Date.now) {
  let held = null;
  return async () => {
    if (held && held.until > now()) return held.token;
    const res = await call(fetchFn, `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token?scopes=${encodeURIComponent(PLAY_SCOPE)}`, { method: "GET", headers: { "Metadata-Flavor": "Google" } });
    if (!res.ok || !isRecord(res.body) || typeof res.body.access_token !== "string") throw unavailable("no Play token");
    const life = typeof res.body.expires_in === "number" ? res.body.expires_in : 300;
    held = { token: res.body.access_token, until: now() + Math.max(0, life - 60) * 1000 };
    return held.token;
  };
}

// ---------- Apple (StoreKit 2, App Store Server Notifications v2) ----------
/** SHA-256 of Apple Root CA - G3 (apple.com/certificateauthority). */
export const APPLE_ROOT_G3_SHA256 = "63343ABFB89A6A03EBB57E9B3F5FA7BE7C4F5C756F3017B3A8C488C3653E9179";
// DER bytes of the OIDs Apple puts on its signing (leaf) and intermediate certificates.
const APPLE_LEAF_OID = Buffer.from("060a2a864886f76364060b01", "hex");
const APPLE_INTER_OID = Buffer.from("060a2a864886f76364060201", "hex");
const b64url = (s) => Buffer.from(s, "base64url");
const fp = (s) => s.replace(/:/g, "").toUpperCase();
const within = (c, now) => Date.parse(c.validFrom) <= now && now <= Date.parse(c.validTo);

/** Verify an Apple JWS -> { ok: payload } or { why }. */
export function verifyAppleJws(jws, opt) {
  if (typeof jws !== "string" || jws.length > (opt.max ?? RECEIPT_MAX)) return { why: "shape" };
  const parts = jws.split(".");
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) return { why: "shape" };
  let head, body;
  try {
    head = JSON.parse(b64url(parts[0]).toString("utf8"));
    body = JSON.parse(b64url(parts[1]).toString("utf8"));
  } catch { return { why: "shape" }; }
  if (!isRecord(head) || !isRecord(body)) return { why: "shape" };
  if (head.alg !== "ES256") return { why: "alg" };
  const x5c = head.x5c;
  if (!Array.isArray(x5c) || x5c.length !== 3 || !x5c.every((c) => typeof c === "string")) return { why: "cert" };
  let leaf, inter, root;
  try {
    [leaf, inter, root] = x5c.map((c) => new X509Certificate(Buffer.from(c, "base64")));
  } catch { return { why: "cert" }; }
  if (fp(root.fingerprint256) !== fp(opt.rootSha256 ?? APPLE_ROOT_G3_SHA256)) return { why: "root" };
  try {
    const chained = root.verify(root.publicKey) && inter.checkIssued(root) && inter.verify(root.publicKey) && leaf.checkIssued(inter) && leaf.verify(inter.publicKey);
    if (!chained || !inter.ca || !root.ca || leaf.ca) return { why: "chain" };
  } catch { return { why: "chain" }; }
  if (![leaf, inter, root].every((c) => within(c, opt.now))) return { why: "expired" };
  if (!leaf.raw.includes(APPLE_LEAF_OID) || !inter.raw.includes(APPLE_INTER_OID)) return { why: "oid" };
  try {
    const sig = b64url(parts[2]);
    if (leaf.publicKey.asymmetricKeyType !== "ec" || sig.length !== 64) return { why: "sig" };
    if (!cryptoVerify("sha256", Buffer.from(`${parts[0]}.${parts[1]}`), { key: leaf.publicKey, dsaEncoding: "ieee-p1363" }, sig)) return { why: "sig" };
  } catch { return { why: "sig" }; }
  return { ok: body };
}

/** Refunded share of a revoked transaction; no percentage = all of it. */
const revocationRatio = (tx) =>
  typeof tx.revocationPercentage === "number" && tx.revocationPercentage >= 0 ? Math.min(RATIO_FULL, Math.floor(tx.revocationPercentage)) : RATIO_FULL;

const revokedAt = (tx) => (Number.isSafeInteger(tx.revocationDate) && tx.revocationDate > 0 ? tx.revocationDate : 0);

/** A verified transaction -> a purchase that may be paid out, or { why }. The tag is required. */
export function checkAppleTx(tx, want) {
  if (!isRecord(tx) || typeof tx.transactionId !== "string" || tx.transactionId === "" || tx.transactionId.length > 100) return { why: "shape" };
  if (tx.bundleId !== want.bundleId) return { why: "bundle" };
  if (packCoins(want.productId) === null || tx.productId !== want.productId) return { why: "product" };
  const test = tx.environment === "Sandbox";
  if (tx.environment !== "Production" && !(test && want.allowSandbox)) return { why: "env" };
  if (tx.type !== "Consumable") return { why: "type" };
  if (tx.quantity !== undefined && tx.quantity !== 1) return { why: "quantity" };
  if (typeof tx.appAccountToken !== "string" || tx.appAccountToken.toLowerCase() !== want.account) return { why: "account" };
  const revoked = tx.revocationDate === undefined || tx.revocationDate === null ? 0 : revocationRatio(tx);
  // price is in thousandths already
  const price = Number.isSafeInteger(tx.price) && tx.price >= 0 && typeof tx.currency === "string" && /^[A-Z]{3}$/.test(tx.currency) ? { price: tx.price, currency: tx.currency } : null;
  return { ok: { store: "apple", order: tx.transactionId, product: want.productId, test, consumed: false, revoked, revokedAt: revokedAt(tx), price, tagged: true } };
}

/** Notification v2 body -> refund / reverse / skip / bad. */
export function parseAppleNotice(body, want) {
  if (!isRecord(body)) return { kind: "bad", why: "shape" };
  const n = verifyAppleJws(body.signedPayload, { ...want, max: NOTICE_MAX });
  if (n.why) return { kind: "bad", why: n.why };
  const type = typeof n.ok.notificationType === "string" ? n.ok.notificationType : "";
  if (type !== "REFUND" && type !== "REVOKE" && type !== "REFUND_REVERSED") return { kind: "skip", type };
  const data = n.ok.data;
  if (!isRecord(data) || data.bundleId !== want.bundleId) return { kind: "bad", why: "bundle" };
  if (data.environment !== "Production" && !(data.environment === "Sandbox" && want.allowSandbox)) return { kind: "skip", type };
  const at = n.ok.signedDate;
  if (!Number.isSafeInteger(at) || at <= 0) return { kind: "bad", why: "date" };
  const t = verifyAppleJws(data.signedTransactionInfo, want);
  if (t.why) return { kind: "bad", why: `tx-${t.why}` };
  if (t.ok.bundleId !== want.bundleId || typeof t.ok.transactionId !== "string" || t.ok.transactionId === "") return { kind: "bad", why: "tx-shape" };
  const order = t.ok.transactionId;
  if (type === "REFUND_REVERSED") return { kind: "reverse", order, at };
  return { kind: "refund", order, ratio: type === "REVOKE" ? RATIO_FULL : revocationRatio(t.ok), at, refundedAt: revokedAt(t.ok) };
}
