// Nicknames: changing one, and an operator's sanction for one that isn't allowed.
//   Hateful, posing as someone, or personal details (severe, the operator decides): a default name at once.
//   Anything else: a warning the first time, a default name from the second (the server counts).
//   The first sanction comes with one free change; there is never another. After that a change is paid.
import { fail } from "./fail.js";
import { NICK_PRICE } from "./events.js";
import { eventsNow, isRecord, needOn, needPrice, needUid, readData } from "./input.js";
import { lastSeasonOf, seasonOf } from "./progress.js";
import { ms, nickPath, nickRecordPath, seasonPath, userPath, walletPath } from "./docs.js";
import { nickOf } from "./looks.js";

export const NICK_CHANGE_COINS = 490;   // index.html shows it
const MAX_WIDTH = 16;                   // Hangul counts 2
// Same as nickKey() and cleanNick() in index.html.
export const nickKey = (nick) => nick.toLowerCase().replace(/\s+/g, "");
const HIDDEN = /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB]/g;
function validNick(v) {
  if (typeof v !== "string" || v !== v.normalize("NFC").replace(HIDDEN, "").replace(/[<>&"'`/\\]/g, "").trim()) return false;
  if (!nickKey(v) || /^(\.{1,2}|__.*__)$/.test(nickKey(v))) return false;   // can't be a document's name
  return [...Array(v.length).keys()].reduce((w, i) => w + (v.charCodeAt(i) >= 0x1100 ? 2 : 1), 0) <= MAX_WIDTH;
}

/** Puts a new name on the account. The old one is free again, unless it was the reason for a sanction. */
function rename(t, now, uid, user, nick, old, block) {
  const from = nickOf(user), mine = old?.uid === uid;
  const history = [...(mine && Array.isArray(old.history) ? old.history : []), ...(from ? [{ nick: from, until: now }] : [])].slice(-10);
  t.set(nickPath(nickKey(nick)), { uid, nick, at: new Date(now), history });
  if (mine && block) t.set(nickPath(nickKey(from)), { uid: "", nick: from, at: new Date(now), blocked: true });
  else if (mine) t.del(nickPath(nickKey(from)));
  t.set(userPath(uid), { ...user, progress: { ...user.progress, straightNickname: nick } });
}

/** { nick, ticket: an event letter's id or null, price: what the player saw } -> { nick, wallet, paid: "free" | "ticket" | "coins" } */
export async function nickChangeCall(deps, call) {
  const uid = needUid(call), { nick, ticket, price: seen } = readData(call.data, ["nick", "ticket"], "price");
  if (!validNick(nick) || (ticket !== null && !/^[A-Za-z0-9]{1,40}$/.test(ticket))) throw fail("input");
  await needOn(deps, "nick");
  const price = (await eventsNow(deps)).nick ? NICK_PRICE : NICK_CHANGE_COINS;
  return deps.store.tx(async (t) => {
    const now = deps.now(), get = (p) => (p ? t.get(p) : null);
    const user = await t.get(userPath(uid)), from = nickOf(user);
    if (!user || (from && nickKey(from) === nickKey(nick))) throw fail("input");
    const wanted = await t.get(nickPath(nickKey(nick))), old = await get(from && nickPath(nickKey(from)));
    const record = await t.get(nickRecordPath(uid)), wallet = await t.get(walletPath(uid));
    const letter = ticket && { receipt: `users/${uid}/mail/${ticket}`, event: await t.get(`campaigns/${ticket}`),
      entry: await t.get(`campaigns/${ticket}/entries/${uid}`), used: await t.get(`users/${uid}/mail/${ticket}`) };
    if (wanted && wanted.uid !== uid) throw fail("taken");
    let paid = "coins";
    if (letter) {
      if (letter.event?.rewardKind !== "nickchange" || !letter.entry || letter.used || now < ms(letter.event.start) || now > ms(letter.event.claimUntil ?? letter.event.keepUntil)) throw fail("input");
      t.set(letter.receipt, { reward: letter.event.rewardId, at: new Date(now) });
      t.set(`campaigns/${ticket}/entries/${uid}`, { ...letter.entry, got: new Date(now) });
      paid = "ticket";
    } else if (record?.free) {
      t.set(nickRecordPath(uid), { ...record, free: false });
      paid = "free";
    } else if (from && old?.uid !== uid) paid = "free";   // from before names were unique: someone else has it
    let next = wallet;
    if (paid === "coins") {
      if (!wallet || wallet.coins < needPrice(seen, price)) throw fail("coins");
      const coins = wallet.coins - price;
      next = { ...wallet, coins, lastBuy: `nick:${now}`, ...("paid" in wallet ? { paid: Math.min(wallet.paid, coins) } : {}) };
      t.set(walletPath(uid), next);
    }
    rename(t, now, uid, user, nick, old, old?.flagged === true);
    return { nick, wallet: next, paid };
  });
}

export async function needOperator(deps, call) {
  const uid = needUid(call), email = await deps.emailOf(uid);
  if (!email || (await deps.store.read(`devAccounts/${email}`))?.role !== "dev") throw fail("operator");
  return uid;
}
/** { uid, nick: the name it is about, severe, memo, report: id or null } -> { renamed, nth, free, nick } */
export async function nickSanctionCall(deps, call) {
  const by = await needOperator(deps, call), { uid, nick, severe, memo, report } = readData(call.data, ["uid", "nick", "severe", "memo", "report"]);
  if (typeof uid !== "string" || !/^[A-Za-z0-9]{1,128}$/.test(uid) || typeof nick !== "string" || typeof severe !== "boolean"
    || typeof memo !== "string" || memo.length > 100 || (report !== null && !/^[A-Za-z0-9_]{1,300}$/.test(report))) throw fail("input");
  return deps.store.tx(async (t) => {
    const reported = report && await t.get(`reports/${report}`);
    const out = await sanctionNick(deps, t, { uid, nick, severe, reason: memo, by, report });
    if (reported) t.set(`reports/${report}`, { ...reported, status: "done", result: out.renamed ? "기본 닉네임" : "경고", doneAt: new Date(deps.now()) });
    return out;
  });
}
/** In a transaction: the reads come first, so whoever calls this has read everything else already. */
export async function sanctionNick(deps, t, { uid, nick, severe, reason, by, report }) {
  const now = deps.now(), user = await t.get(userPath(uid)), from = nickOf(user);
  // Not that name any more (or already handled): counting it would be unfair.
  if (!from || nickKey(from) !== nickKey(nick)) throw fail("renamed");
  const old = await t.get(nickPath(nickKey(from))), record = (await t.get(nickRecordPath(uid))) ?? { count: 0, free: false, seen: 0 };
  const nth = record.count + 1, renamed = severe || nth > 1, free = record.count === 0;   // one that is still unused goes with the second
  let to = null;
  for (let i = 0; renamed && !to; i++) {
    const name = `플레이어${deps.dice(i < 5 ? 100000 : 100000000)}`;
    if (!(await t.get(nickPath(nickKey(name))))) to = name;
  }
  const boards = renamed ? [seasonPath(seasonOf(now), uid), seasonPath(lastSeasonOf(now), uid), `presence/${uid}`] : [];
  const shown = await Promise.all(boards.map((p) => t.get(p)));

  if (renamed) rename(t, now, uid, user, to, old, true);
  else if (old?.uid === uid) t.set(nickPath(nickKey(from)), { ...old, flagged: true });
  shown.forEach((d, i) => { if (isRecord(d)) t.set(boards[i], { ...d, [i === 2 ? "nick" : "name"]: to }); });
  t.set(nickRecordPath(uid), { ...record, count: nth, free, last: { at: new Date(now), renamed, from, to } });
  t.set(`sanctions/${deps.newId()}`, { uid, nick: from, cat: "nick", action: renamed ? "rename" : "warn", severe, nth, reason, by, at: new Date(now), ...(report ? { reportId: report } : {}) });
  return { renamed, nth, free, nick: to ?? from };
}
