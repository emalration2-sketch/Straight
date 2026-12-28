// Run by run.mjs inside the emulators: real functions, real rules, players writing over REST.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { makeJws, unpackChain } from "./appleCert.mjs";

const PORTS = JSON.parse(process.env.PAY_PORTS), PROJECT = "demo-straight";
const certs = unpackChain(JSON.parse(readFileSync(process.env.PAY_CHAIN, "utf8")));
const FN = `http://127.0.0.1:${PORTS.functions}/${PROJECT}/us-central1`;
const NAME = `projects/${PROJECT}/databases/(default)/documents`, DB = `http://127.0.0.1:${PORTS.firestore}/v1/${NAME}`;
const DAY = 86400000;

const purchases = new Map(), consumed = [];
const google = createServer((req, res) => {
  const token = decodeURIComponent(req.url.split("?")[0].split("/tokens/")[1] ?? "");
  const send = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(body ? JSON.stringify(body) : ""); };
  if (token.endsWith(":consume")) { consumed.push(token.slice(0, -8)); return send(204); }
  return purchases.has(token) ? send(200, purchases.get(token)) : send(404, {});
}).listen(PORTS.google, "127.0.0.1");

let failed = 0, passed = 0;
const is = (got, want, what) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { passed++; return; }
  failed++;
  console.log(`FAIL ${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
};
const enc = (v) => v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) }
  : typeof v === "string" ? { stringValue: v } : v instanceof Date ? { timestampValue: v.toISOString() }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = (v) => "integerValue" in v ? Number(v.integerValue) : "arrayValue" in v ? (v.arrayValue.values ?? []).map(dec)
  : "mapValue" in v ? decAll(v.mapValue.fields) : Object.values(v)[0];
const decAll = (f) => Object.fromEntries(Object.entries(f ?? {}).map(([k, v]) => [k, dec(v)]));
const set = (path, data) => ({ update: { name: `${NAME}/${path}`, fields: fields(data) } });
const del = (path) => ({ delete: `${NAME}/${path}` });
const post = (url, token, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
/** true if the rules let the write through; anything but allowed/refused is an error */
async function write(user, ...writes) {
  const r = await post(`${DB}:commit`, user.token, { writes });
  if (r.status !== 200 && r.status !== 403) throw new Error(`commit ${r.status} ${await r.text()}`);
  return r.status === 200;
}
async function read(user, path) {
  const r = await fetch(`${DB}/${path}`, { headers: { Authorization: `Bearer ${user.token}` } });
  return r.status === 200 ? decAll((await r.json()).fields) : r.status;
}
const list = async (user, path) => (await fetch(`${DB}/${path}`, { headers: { Authorization: `Bearer ${user.token}` } })).status;
async function query(user, col, field, min) {
  const r = await post(`${DB}:runQuery`, user.token, { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: "GREATER_THAN_OR_EQUAL", value: enc(min) } } } });
  return r.status === 200 ? (await r.json()).filter((x) => x.document).map((x) => x.document.name.split("/").pop()).sort() : r.status;
}
const owner = { token: "owner" };   // the emulator's rules bypass
const wallet = (u) => read(owner, `wallets/${u.uid}`);

async function signIn(sub) {
  const id = JSON.stringify({ sub, email: `${sub}@example.com`, email_verified: true });
  const r = await post(`http://127.0.0.1:${PORTS.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo`, "",
    { postBody: `id_token=${encodeURIComponent(id)}&providerId=google.com`, requestUri: "http://localhost", returnSecureToken: true });
  const j = await r.json();
  if (!j.idToken) throw new Error(`sign-in ${r.status} ${JSON.stringify(j.error)}`);
  return { uid: j.localId, token: j.idToken };
}
async function call(user, name, data) {
  const r = await fetch(`${FN}/${name}`, { method: "POST", headers: { "Content-Type": "application/json", ...(user ? { Authorization: `Bearer ${user.token}` } : {}) }, body: JSON.stringify({ data }) });
  if (r.status === 404) throw new Error("the emulator did not load the functions (it sometimes fails to at start): run this again");
  const j = await r.json();
  return j.result ?? { error: j.error?.details?.reason ?? j.error?.status };
}
const tag = (uid) => createHash("sha256").update(`straight:${uid}`).digest("hex");
const uuid = (h) => `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
const buyPlay = (u, coins, order) => {
  purchases.set(`playtoken-${order}`, { purchaseState: 0, consumptionState: 0, orderId: order, obfuscatedExternalAccountId: tag(u.uid) });
  return call(u, "storePurchase", { store: "play", productId: `straight.coins_${coins}`, token: `playtoken-${order}` });
};
const appleTx = (u, coins, order, over) => makeJws(certs, { transactionId: order, bundleId: "com.example.straight.ios", productId: `straight.coins_${coins}`, type: "Consumable", quantity: 1, environment: "Production", appAccountToken: uuid(tag(u.uid)), ...over });

async function main() {
  const [ann, bob, dev] = await Promise.all(["ann", "bob", "dev"].map(signIn));
  is(await write(owner, set("devAccounts/dev@example.com", { role: "dev" })), true, "seed dev");
  const today = Math.floor((Date.now() + 9 * 3600000) / DAY);

  // ---- buying ----
  is(await call(null, "storeCheck", { store: "play" }), { error: "login" }, "signed out");
  is(await call(ann, "storeCheck", { store: "play" }), { ok: true }, "store check");
  is(await write(ann, set(`wallets/${ann.uid}`, { coins: 2, items: [], membershipUntil: 0, attendDay: today, streak: 1, paid: 2 })), false, "a new wallet can't claim bought coins");
  is(await write(ann, set(`wallets/${ann.uid}`, { coins: 2, items: [], membershipUntil: 0, attendDay: today, streak: 1 })), true, "first attendance");
  const b1 = await buyPlay(ann, 605, "GPA.1");
  is([b1.coins, b1.replay, b1.wallet?.coins, b1.wallet?.paid], [605, false, 607, 605], "Play purchase");
  is((await buyPlay(ann, 605, "GPA.1")).replay, true, "same receipt again");
  is(await call(bob, "storePurchase", { store: "play", productId: "straight.coins_605", token: "playtoken-GPA.1" }), { error: "store_fail" }, "someone else's receipt");
  is(consumed[0], "playtoken-GPA.1", "consumed");
  const w1 = await wallet(ann);
  is([w1.coins, w1.paid, w1.lots.length, w1.streak], [607, 605, 1, 1], "wallet after buying");
  is(await read(ann, `storeTx/${createHash("sha256").update("play:GPA.1").digest("hex").slice(0, 40)}`), 403, "players can't read purchase records");
  is(await list(dev, "storeTx"), 403, "nor list them");

  // ---- spending: free coins first, nobody edits paid or lots ----
  const buy = (over) => ({ ...w1, coins: w1.coins - 220, items: ["border:bolt"], lastBuy: "border:bolt", ...over });
  is(await write(ann, set(`wallets/${ann.uid}`, buy({}))), false, "paid must follow the coins down");
  is(await write(ann, set(`wallets/${ann.uid}`, buy({ paid: 605 - 220 }))), false, "bought coins are not spent before free ones");
  is(await write(ann, set(`wallets/${ann.uid}`, buy({ paid: 387, lots: [] }))), false, "lots are the server's");
  const { lots, ...noLots } = buy({ paid: 387 });
  is(await write(ann, set(`wallets/${ann.uid}`, noLots)), false, "lots can't be dropped");
  is(await write(ann, set(`wallets/${ann.uid}`, buy({ paid: 387 }))), true, "buying an item");
  is(await write(ann, set(`wallets/${ann.uid}`, { ...buy({ paid: 387 }), missionDay: today, missionDone: [0], coins: 388 })), true, "mission coins leave paid alone");
  is(await write(ann, set(`wallets/${ann.uid}`, { ...(await wallet(ann)), missionDone: [0, 1], coins: 389, paid: 389 })), false, "free coins can't become bought");
  is(await write(bob, set(`wallets/${bob.uid}`, { coins: 2, items: [], membershipUntil: 0, attendDay: today, streak: 1 })), true, "bob attends");
  is(await write(bob, set(`wallets/${bob.uid}`, { coins: 3, items: [], membershipUntil: 0, attendDay: today, streak: 1, missionDay: today, missionDone: [2] })), true, "a wallet without paid keeps working");
  is(await write(bob, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), missionDone: [2, 0], coins: 8 })), false, "missions: a daily one pays 1, not the old 5");
  const week = Math.floor((today + 3) / 7), kstNow = new Date(Date.now() + 9 * 3600000), month = kstNow.getUTCFullYear() * 12 + kstNow.getUTCMonth() + 1;
  is(await write(bob, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), missionWeek: week, missionWeekDone: [0], coins: 13 })), false, "missions: nor a weekly one 10");
  is(await write(bob, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), missionWeek: week, missionWeekDone: [0], coins: 8 })), true, "missions: weekly pays 5");
  is(await write(bob, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), missionMonth: month, missionMonthDone: [0], coins: 28 })), false, "missions: nor a monthly one 20");
  is(await write(bob, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), missionMonth: month, missionMonthDone: [0], coins: 18 })), true, "missions: monthly pays 10");
  const w2 = await wallet(ann);
  is(await write(dev, set(`wallets/${ann.uid}`, { ...w2, coins: 100 })), false, "recall must lower paid too");
  is(await write(dev, set(`wallets/${ann.uid}`, { ...w2, coins: 100, paid: 100 })), true, "recall");

  is(await write(dev, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), coins: 57 })), false, "the operator can't hand out coins");
  is(await write(dev, set(`wallets/nobody`, { coins: 30, items: [], membershipUntil: 0, attendDay: 0, streak: 0 })), false, "nor open a wallet with coins");

  // ---- season reward: last season, once, the fixed amounts ----
  const kst = new Date(Date.now() + 9 * 3600000), last = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  const bobPaid = async (coins) => set(`wallets/${bob.uid}`, { ...(await wallet(bob)), coins: (await wallet(bob)).coins + coins });
  const fresh = (coins) => set("wallets/fresh", { coins, items: [], membershipUntil: 0, attendDay: 0, streak: 0 });
  const ledger = (paid) => set(`seasonRewards/${last}`, { paid, at: 1 });
  is(await write(dev, await bobPaid(20), ledger([bob.uid])), false, "season reward: first place gets 30");
  is(await write(dev, await bobPaid(30), ledger(["fresh"])), false, "season reward: only the winners on the ledger");
  is(await write(dev, set("seasonRewards/2026-01", { paid: [bob.uid], at: 1 })), false, "season reward: last season only");
  is(await write(ann, await bobPaid(30), ledger([bob.uid])), false, "season reward: developer role only");
  is(await write(dev, await bobPaid(30), fresh(20), ledger([bob.uid, "fresh"])), true, "season reward");
  is(await write(dev, set(`wallets/${bob.uid}`, { ...(await wallet(bob)), coins: (await wallet(bob)).coins + 30 })), false, "season reward: once");

  // ---- Apple, and a refund notice ----
  const a1 = await call(ann, "storePurchase", { store: "apple", productId: "straight.coins_110", token: appleTx(ann, 110, "2000") });
  is([a1.coins, a1.wallet?.coins, a1.wallet?.paid, a1.wallet?.lots.map((l) => l.left)], [110, 210, 210, [100, 110]], "Apple purchase");
  const at = Date.now();
  const signedPayload = makeJws(certs, { notificationType: "REFUND", signedDate: at, data: { bundleId: "com.example.straight.ios", environment: "Production", signedTransactionInfo: appleTx(ann, 110, "2000", { revocationDate: at }) } });
  const n1 = await fetch(`${FN}/storeAppleNotify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signedPayload }) });
  is([n1.status, (await n1.json()).note], [200, "clawed"], "refund notice");
  is([(await wallet(ann)).coins, (await wallet(ann)).paid], [100, 100], "only that pack is taken back");
  is((await fetch(`${FN}/storeAppleNotify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signedPayload: "a.b.c" }) })).status, 400, "forged notice");
  is((await fetch(`${FN}/storeAppleNotify`)).status, 405, "GET");

  // ---- personal letters ----
  const now = Date.now(), t = (ms) => new Date(now + ms);
  const letter = { title: "운영 경고", message: "m", personal: true, toCount: 1, rewardKind: "coins", rewardId: "coins:50", rewardCoins: 50, start: t(-60000), end: t(DAY), keepUntil: t(DAY) };
  is(await write(dev, set("campaigns/L1", { ...letter, targets: [ann.uid] })), false, "an event may not list its receivers");
  is(await write(dev, set("campaigns/L1", { ...letter, rewardCoins: 10001 })), false, "event coins have a ceiling");
  is(await write(ann, set("campaigns/L1", letter)), false, "only the developer role makes events");
  is(await write(dev, set("campaigns/L1", letter)), true, "letter");
  is(await write(ann, set(`users/${ann.uid}/letters/L1`, { at: t(0) })), false, "players can't address letters to themselves");
  is(await write(dev, set(`users/${ann.uid}/letters/L1`, { at: t(0) })), true, "addressed to ann");
  is([await list(ann, `users/${ann.uid}/letters`), await list(bob, `users/${ann.uid}/letters`)], [200, 403], "others can't see who got it");
  is(await write(bob, set(`campaigns/L1/entries/${bob.uid}`, { at: t(0) })), false, "bob can't open ann's letter");
  is(await write(ann, set(`campaigns/L1/entries/${ann.uid}`, { at: t(0) })), true, "ann can");
  const w3 = await wallet(ann);
  is(await write(ann, set(`users/${ann.uid}/mail/L1`, { reward: "coins:50", at: t(0) }), set(`wallets/${ann.uid}`, { ...w3, coins: w3.coins + 50, lastBuy: "mail:L1" })), true, "claiming the reward");
  is(await write(ann, set(`wallets/${ann.uid}`, { ...w3, coins: w3.coins + 100, lastBuy: "mail:L1" })), false, "not twice");
  is([await write(dev, del("campaigns/L1")), await write(dev, set("campaigns/L1", { ...letter, end: t(0), keepUntil: t(0) }))], [false, true], "coin events are closed, not erased");
  const event = { title: "e", message: "m", rewardKind: "coins", rewardId: "coins:5", rewardCoins: 5, start: t(-60000), end: t(DAY), claimUntil: t(DAY) };
  is(await write(dev, set("campaigns/E1", event)), true, "public event");
  is(await write(bob, set(`campaigns/E1/entries/${bob.uid}`, { at: t(0) })), true, "open to everyone");
  is(await write(bob, set(`users/${bob.uid}/mail/E1`, { reward: "coins:5", at: t(0) })), true, "public receipt");
  await write(owner, set("campaigns/OLD", { ...event, targets: [ann.uid] }));
  is([await write(ann, set(`campaigns/OLD/entries/${ann.uid}`, { at: t(0) })), await write(bob, set(`campaigns/OLD/entries/${bob.uid}`, { at: t(0) }))], [true, false], "letters sent before this change");
  is(await query(bob, "campaigns", "claimUntil", t(0)), ["E1", "OLD"], "the public mail query leaves personal letters out");
  await write(owner, set("campaigns/LATE", { ...letter, keepUntil: t(-1000) }), set(`users/${ann.uid}/letters/LATE`, { at: t(0) }), set(`campaigns/LATE/entries/${ann.uid}`, { at: t(0) }));
  is(await write(ann, set(`users/${ann.uid}/mail/LATE`, { reward: "coins:50", at: t(0) })), false, "too late to claim");

  // ---- every kind of move on a wallet that has all its fields: the rules must not run out of room ----
  const cat = await signIn("cat"), DAY30 = 30 * DAY;
  const full = { coins: 600, paid: 0, lots: [], items: ["border:bolt", "theme:nacre"], membershipUntil: 0, attendDay: today - 1, streak: 3, lastBuy: "border:bolt",
    missionDay: today, missionDone: [0], missionWeek: week, missionWeekDone: [0], missionMonth: month, missionMonthDone: [0], claimed: ["first:game1"] };
  await write(owner, set(`wallets/${cat.uid}`, full));
  const move = async (over, ...also) => write(cat, ...also, set(`wallets/${cat.uid}`, { ...(await wallet(cat)), ...over }));
  await write(dev, set("campaigns/M1", { ...event, rewardKind: "membership", rewardId: "membership:30d" }), set("campaigns/M2", { ...event, rewardKind: "membership", rewardId: "membership:30d" }));
  for (const id of ["E1", "M1", "M2"]) await write(cat, set(`campaigns/${id}/entries/${cat.uid}`, { at: t(0) }));
  const got = (id, reward) => set(`users/${cat.uid}/mail/${id}`, { reward, at: t(0) });
  is(await move({ membershipUntil: Date.now() + 2 * DAY30, lastBuy: "mail:M1" }, got("M1", "membership:30d")), false, "membership mail: not 60 days");
  is(await move({ membershipUntil: Date.now() + DAY30, lastBuy: "mail:M1" }), false, "membership mail: not without the receipt");
  is(await write(cat, got("M1", "membership:30d"), { update: { name: `${NAME}/wallets/${cat.uid}`, fields: { ...fields({ ...full, lastBuy: "mail:M1" }), membershipUntil: { doubleValue: Date.now() + DAY30 + 0.5 } } } }), false, "membership mail: whole milliseconds only");
  is(await move({ membershipUntil: Date.now() + DAY30, lastBuy: "mail:M1" }, got("M1", "membership:30d")), true, "membership mail");
  is(await move({ membershipUntil: (await wallet(cat)).membershipUntil + DAY30, lastBuy: "mail:M2" }, got("M2", "membership:30d")), true, "membership mail on top of a running one");
  is(await move({ coins: 605, lastBuy: "mail:E1" }, got("E1", "coins:5")), true, "coin mail");
  is(await move({ coins: 605 + 2, attendDay: today, streak: 5 }), false, "attendance: the streak grows by one");
  is(await move({ coins: 605 + 2, attendDay: today, streak: 4 }), true, "attendance");
  is(await move({ coins: 607 + 20, claimed: ["first:game1", "first:win10"] }), true, "first step");
  is(await move({ coins: 627 + 1, missionDone: [0, 1] }), true, "daily mission");
  is(await move({ coins: 628 + 5, missionWeekDone: [0, 2] }), true, "weekly mission");
  is(await move({ coins: 633 - 220, items: ["border:bolt", "theme:nacre", "pattern:tiger"], lastBuy: "pattern:tiger" }), true, "buying");
  is(await move({ coins: 413 - 330, membershipUntil: (await wallet(cat)).membershipUntil + DAY30 }), true, "membership for coins");
  // sets and items of the month, still on the full wallet
  await write(owner, set(`wallets/${cat.uid}`, { ...(await wallet(cat)), coins: 3000 }));
  let have = (await wallet(cat)).items, left = 3000;
  const buy2 = async (add, stamp, price) => { const r = await move({ coins: left - price, items: [...have, ...add], lastBuy: stamp }); if (r) { have = [...have, ...add]; left -= price; } return r; };
  const trio = (id) => ["avatar", "pattern", "border"].map((k) => k + ":" + id);
  is(await buy2(trio("hippo"), "set:hippo", 330), false, "set: three parts are not the price of two");
  is(await buy2([...trio("hippo"), "border:owlmoon"], "set:hippo", 490), false, "set: nothing else comes along");
  is(await buy2(["avatar:hippo", "avatar:hippo", "border:hippo"], "set:hippo", 490), false, "set: no part twice");
  is(await buy2(["avatar:peacock", "pattern:peacock", "border:peacock"], "set:peacock", 490), false, "set: a member set is not sold");
  is(await buy2(trio("hippo"), "set:hippo", 490), true, "set of three");
  is(await buy2(["avatar:tiger", "border:tiger"], "set:tiger", 330), true, "set with one part already there");
  is(await buy2(["avatar:tiger"], "set:tiger", 220), false, "set: not for a single part");
  is([await buy2(["avatar:goat"], "avatar:goat", 220), await buy2(["cheer:duck"], "cheer:duck", 220), await buy2(["avatar:goat"], "avatar:goat", 220)], [true, true, false], "new items, once each");
  is([await buy2(["avatar:peacock"], "avatar:peacock", 220), await buy2(["avatar:magpie"], "avatar:magpie", 220), await buy2(["pattern:goat"], "pattern:goat", 220)], [false, false, false], "member and event items, and items that do not exist, are not sold");
  const months = ["avatar:puffer", "border:choco", "pattern:forsythia", "avatar:butterfly", "border:carnation", "pattern:umbrella", "avatar:melon", "border:bingsu", "pattern:songpyeon", "avatar:bat", "border:bungeo", "pattern:sock"], mo = new Date(Date.now() + 9 * 3600000).getUTCMonth();
  is(await buy2([months[(mo + 1) % 12]], months[(mo + 1) % 12], 220), false, "next month's item");
  is(await buy2([months[(mo + 11) % 12]], months[(mo + 11) % 12], 220), false, "last month's item");
  is(await buy2([months[mo]], months[mo], 220), true, "this month's item");
  // 도감, 탑, 모험 and 오늘의 퍼즐: each key once, at its amount
  const claim = async (key, coins) => { const w = await wallet(cat); return move({ coins: w.coins + coins, claimed: [...w.claimed, key] }); };
  is([await claim("book:PINK", 5), await claim("book:all", 20), await claim("tower:5", 3), await claim("tower:10", 5), await claim("tower:20", 10), await claim("adv:6", 5)], Array(6).fill(true), "rewards of the plays");
  is([await claim("book:PINK", 5), await claim("book:BLUE", 6), await claim("tower:15", 5), await claim("adv:7", 5)], Array(4).fill(false), "not twice, not more, not for other keys");
  is([await claim(`puzzle:${month + 1}`, 5), await claim(`puzzle:${month}`, 6), await claim(`puzzle:${month}`, 5), await claim(`puzzle:${month}`, 5)], [false, false, true, false], "the puzzles of this month, once");
  is(await move({ coins: 9000 }), false, "coins out of nowhere");
  is(await move({ lastBuy: "mail:NOPE" }), false, "nor a stamp alone");

  // ---- how high in the tower a friend is, and rooms of up to eight for a cup ----
  is([await write(cat, set(`presence/${cat.uid}`, { nick: "c", avatar: "a", online: true, tower: 12, at: t(0) })), await write(cat, set(`presence/${cat.uid}`, { nick: "c", avatar: "a", online: true, tower: "x", at: t(0) }))], [true, false], "presence");
  const seats = (n) => Array.from({ length: n }, (_, i) => ({ clientId: "c" + i })), cupRoom = (mode, n) => ({ code: "ABCDH", mode, phase: "lobby", players: seats(n), uids: [cat.uid] });
  is([await write(cat, set("rooms/ABCDH", cupRoom("solo", 5))), await write(cat, set("rooms/ABCDH", cupRoom("cup", 9))), await write(cat, set("rooms/ABCDH", cupRoom("cup", 1)))], [false, false, true], "a room's seats");
  is([await write(cat, set("rooms/ABCDH", { ...cupRoom("cup", 8), phase: "playing" })), await write(cat, set("rooms/ABCDH", cupRoom("cup", 9)))], [true, false], "a cup's seats");

  // ---- reports, sanctions, bans ----
  const report = { from: ann.uid, fromNick: "a", target: bob.uid, targetNick: "b", reason: "도배", memo: "", room: "", at: t(0) };
  const rid = `reports/${ann.uid}_${bob.uid}_${today}`;
  is(await write(ann, set("reports/any", report)), false, "report under another id");
  is(await write(ann, set(rid, report)), true, "report");
  is(await write(ann, set(rid, { ...report, memo: "again" })), false, "once a day");
  is(await write(dev, set("sanctions/S1", { uid: bob.uid, action: "warn" })), true, "sanction");
  is([await write(dev, set("sanctions/S1", { uid: bob.uid, action: "clear" })), await write(dev, del("sanctions/S1"))], [false, false], "history can't be changed or erased");
  const room = (u) => ({ phase: "lobby", players: [{ uid: u.uid }], uids: [u.uid], public: false });
  is(await write(bob, set("rooms/ABCDE", room(bob))), true, "room");
  is(await write(ann, set("rooms/ABCDE", { ...room(bob), players: [{ uid: bob.uid }, { uid: ann.uid }], uids: [bob.uid, ann.uid] })), true, "join");
  is(await write(dev, set(`bans/${bob.uid}`, { until: t(DAY), reason: "r" })), true, "ban");
  is(await write(bob, set("rooms/ABCDF", room(bob))), false, "banned: no new room");
  is(await write(bob, set("rooms/ABCDE", { ...room(bob), players: [{ uid: bob.uid }, { uid: ann.uid }], uids: [bob.uid, ann.uid], phase: "playing" })), true, "banned: the current game goes on");
  await write(ann, set("rooms/ABCDG", room(ann)));
  is(await write(bob, set("rooms/ABCDG", { ...room(ann), players: [{ uid: ann.uid }, { uid: bob.uid }], uids: [ann.uid, bob.uid] })), false, "banned: can't join");
  await write(owner, set(`bans/${bob.uid}`, { until: t(-1000), reason: "r" }));
  is(await write(bob, set("rooms/ABCDF", room(bob))), true, "after the ban");

  // ---- account deletion takes letters, receipts and the wallet ----
  is(await write(ann, del(`users/${ann.uid}/letters/L1`), del(`users/${ann.uid}/mail/L1`), del(`wallets/${ann.uid}`), del(`users/${ann.uid}`)), true, "deleting everything");
  is(await call(ann, "storePurchase", { store: "apple", productId: "straight.coins_110", token: appleTx(ann, 110, "2000") }), { error: "store_used" }, "a refunded receipt stays used");
}
try { await main(); } catch (e) { failed++; console.log("FAIL", e); }
google.close();
console.log(`${passed} ok, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
