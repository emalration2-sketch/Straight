// Reports and what follows: warnings, bans, nicknames, taking back what was gained. The same documents as the
// game's own operator tool writes (bans, sanctions, reports), so each shows what the other did.
import { ms, nickRecordPath, userPath, walletPath } from "../docs.js";
import { nickOf } from "../looks.js";
import { nickKey, sanctionNick } from "../nick.js";
import { addJob, callOff, jobView, kind, openJobs, titleOf } from "./jobs.js";
import { RECALLED, sendLetter } from "./letters.js";
import { itemName, KIND_NAMES, rewardIdOf } from "./names.js";
import { no } from "./refuse.js";
import { allRules, banOf, catOfReason, toolCat } from "./rules.js";
import { DAY, num, quote, reasonOf } from "./say.js";

/** { uid, user, nick } of somebody who is there. */
export async function userOf(w, uid) {
  const user = typeof uid === "string" && /^[A-Za-z0-9]{1,128}$/.test(uid) ? await w.get(userPath(uid)) : null;
  return user ? { uid, user, nick: nickOf(user) ?? "(닉네임 없음)" } : no("not_found", "유저를 찾을 수 없습니다.");
}

/* ---------------- reports ---------------- */
const OPEN = 300;
/** Before the transaction: who is reported (from a card's id or as given), the reports about them, the rules. */
export async function aboutPlayer(deps, req) {
  const clear = req.action === "report.clear", card = clear ? String(req.id) : req.reportId ?? null, uid = clear ? card.split(".")[0] : String(req.uid);
  const [rows, rules] = await Promise.all([/^[A-Za-z0-9]{1,128}$/.test(uid) ? deps.store.rows("reports", { where: [["target", "==", uid]], limit: 1000 }) : [], allRules(deps)]);
  return { card, uid, rows, rules };
}
const cardOf = (r) => `${r.target}.${catOfReason(r.reason)}`;
/** The card that is dealt with -> { kind, rows: its reports, others: of the same player }; null when there is none. */
function openCard({ card, uid, rows }) {
  if (card === null) return null;
  const mine = rows.filter((r) => cardOf(r.data) === card), open = rows.filter((r) => !r.data.status);
  if (!mine.length) no("not_found", "신고를 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  const here = open.filter((r) => cardOf(r.data) === card);
  if (!here.length) no("conflict", "이미 처리한 신고입니다.");
  return { kind: here[0].data.reason, rows: here, others: open.filter((r) => cardOf(r.data) !== card) };
}
/** -> how many other cards of the player were closed with it */
async function closeReports(w, card, nick, result, closeSame) {
  if (!card) return 0;
  const others = closeSame === true ? card.others : [], all = [...card.rows, ...others].slice(0, OPEN);
  const docs = await Promise.all(all.map((r) => w.get(`reports/${r.id}`)));
  docs.forEach((d, i) => { if (d && !d.status) w.set(`reports/${all[i].id}`, { ...d, status: "done", result, doneAt: new Date(w.now) }); });
  const n = new Set(others.map((r) => cardOf(r.data))).size;
  if (n) w.log(`이 유저의 다른 신고 ${num(n)}건도 함께 처리: ${quote(nick)}`, result);
  return n;
}
const addSanction = (w, id, x) => w.set(`sanctions/${id}`, { by: w.who.uid, at: new Date(w.now), cat: "", ...x });

export async function clearReport(w, req, dry, about) {
  const card = openCard(about), nick = card.rows[0].data.targetNick;
  w.log(`신고 무혐의: ${quote(nick)}`, card.kind, { to: about.uid });
  await closeReports(w, card, nick, "무혐의", false);
  addSanction(w, w.newId(), { uid: about.uid, nick, cat: toolCat(catOfReason(card.kind)), action: "clear", reason: card.kind });
  return {};
}
const violation = (rules, id, need) => (id === undefined || id === null || id === "" ? (need ? no("invalid", "위반 종류를 선택해 주세요.") : null)
  : rules.violations.find((v) => v.id === id) ?? no("invalid", "위반 종류를 선택해 주세요."));

// The same words as sendWarning() in index.html, which has them in every language.
const WARNINGS = {
  leave: "게임 중 고의 탈주가 확인되어 경고드려요. 반복되면 이용이 제한될 수 있어요.",
  bug: "버그를 이용한 플레이가 확인되어 경고드려요. 반복되면 이용이 제한될 수 있어요.",
  manner: "다른 플레이어를 불편하게 하는 행동(도배 등)이 확인되어 경고드려요. 반복되면 이용이 제한될 수 있어요.",
};
const OTHER_WARNING = "운영 정책에 어긋나는 행동이 확인되어 경고드려요. 반복되면 이용이 제한될 수 있어요.";
export async function sendWarning(w, req, dry, about) {
  const v = violation(about.rules, req.category, true);
  if (v.id === "nick") no("invalid", "부적절한 닉네임은 「닉네임 제재」로 처리합니다.");
  const u = await userOf(w, req.uid), card = openCard(about), id = w.newId();
  sendLetter(w, id, [u.uid], { title: "운영 경고", message: WARNINGS[v.id] ?? OTHER_WARNING, sanction: true, rewardKind: "notice", rewardId: "notice:warn", rewardName: "경고" }, w.now, w.now + 30 * DAY);
  addSanction(w, id, { uid: u.uid, nick: u.nick, cat: toolCat(v.id), action: "warn", reason: v.name });
  w.log(`경고: ${quote(u.nick)}`, v.name, { to: u.uid });
  return { closed: await closeReports(w, card, u.nick, "경고", req.closeSame) };
}

/* ---------------- bans ---------------- */
const banPath = (uid) => `bans/${uid}`, FOREVER = 100 * 365;
const setBan = (w, u, days, reason, more = {}) => w.set(banPath(u.uid), { until: new Date(w.now + days * DAY), reason, nick: u.nick, by: w.who.uid, at: new Date(w.now), ...more });
kind("ban", {
  log: "sanction", quiet: true, title: (j) => `${quote(j.nick)} 영구 정지`,
  start(w, j) {
    setBan(w, j, FOREVER, j.reason);
    addSanction(w, w.newId(), { uid: j.uid, nick: j.nick, cat: j.cat, action: "ban", days: "forever", reason: j.reason, counted: false });   // the 30 days have been counted
  },
  async rejected(w, j, reason) {
    const ban = await w.get(banPath(j.uid)), row = await w.get(`sanctions/${j.row}`);
    if (ban?.jobId === j.id) w.del(banPath(j.uid));
    if (row) w.set(`sanctions/${j.row}`, { ...row, counted: false });
    addSanction(w, w.newId(), { uid: j.uid, nick: j.nick, action: "lift", reason: `영구 정지 거절: ${reason}` });
  },
});
export const banJobOf = (jobs, uid) => jobs.find((j) => j.kind === "ban" && j.uid === uid && j.state === "approval");
export async function setBanOf(w, req, dry, about) {
  const u = await userOf(w, req.uid), permanent = req.days === "permanent";
  if (!permanent && ![1, 7, 30].includes(req.days)) no("invalid", "정지 기간을 선택해 주세요.");
  if (banOf(await w.get(banPath(u.uid)), w.now)?.kind === "permanent") no("conflict", "이미 영구 정지된 유저입니다.");
  if (banJobOf(await openJobs(w), u.uid)) no("conflict", "이 유저의 정지 요청이 승인을 기다리고 있습니다.");
  if (dry) return {
    level: permanent ? 3 : 2, needsApproval: permanent, approvalReasons: permanent ? ["영구 정지"] : [], waitMinutes: 0, interimDays: permanent ? 30 : 0, permanent, limits: [], appeal: "hello@pixelroom.co.kr",
    notes: ["진행 중인 게임은 끝까지 할 수 있습니다. 새 게임부터 제한됩니다."],
  };
  const reason = reasonOf(req), card = openCard(about), cat = toolCat(violation(about.rules, req.category, false)?.id ?? ""), row = w.newId();
  let job = null;
  if (permanent) {
    job = await addJob(w, { kind: "ban", uid: u.uid, nick: u.nick, cat, row, needsApproval: true, approvalReasons: ["영구 정지"], startAt: w.now, reason });
    setBan(w, u, 30, reason, { jobId: job.id });
    w.log(`승인 요청: ${titleOf(job)} (우선 30일 정지)`, reason, { to: u.uid });
  } else {
    setBan(w, u, req.days, reason);
    w.log(`${req.days}일 정지: ${quote(u.nick)}`, reason, { to: u.uid });
  }
  addSanction(w, row, { uid: u.uid, nick: u.nick, cat, action: "ban", days: permanent ? "30" : String(req.days), reason, ...(job ? { jobId: job.id } : {}) });
  const closed = await closeReports(w, card, u.nick, permanent ? "영구 정지 요청" : `${req.days}일 정지`, req.closeSame);
  return { job: job && jobView(job, w.who, w.now), closed };
}
export async function liftBan(w, req, dry) {
  const u = await userOf(w, req.uid);
  if (!banOf(await w.get(banPath(u.uid)), w.now)) no("conflict", "정지 중인 유저가 아닙니다.");
  if (dry) return { level: 2, limits: [], notes: ["정지가 즉시 해제됩니다."] };
  const reason = reasonOf(req), job = banJobOf(await openJobs(w), u.uid);
  w.del(banPath(u.uid));
  if (job) await callOff(w, job, "canceled", "정지 해제로 취소됨");
  addSanction(w, w.newId(), { uid: u.uid, nick: u.nick, action: "lift", reason });
  w.log(`정지 해제: ${quote(u.nick)}`, reason, { to: u.uid });
  return {};
}

/* ---------------- nicknames, false reports ---------------- */
/** The first time or not: the server counts. The game itself tells the player (nickRecords, see ../nick.js). */
export async function nickname(w, req, dry, about) {
  if (req.severe !== undefined && req.severe !== null && typeof req.severe !== "boolean") no("invalid", "닉네임 종류를 확인해 주세요.");
  const u = await userOf(w, req.uid), record = await w.get(nickRecordPath(u.uid)), first = !(record?.count > 0), severe = req.severe === true;
  if (!nickOf(u.user)) no("conflict", "닉네임이 없는 유저입니다.");
  const step = !first ? "reset" : severe ? "resetTicket" : "ticket";
  if (dry) return {
    level: 2, limits: [], step, notes: step === "ticket" ? ["최초 제재이므로 경고와 함께 무료 닉네임 변경 1회를 제공합니다. 현재 닉네임은 유저가 변경할 때까지 유지됩니다."]
      : step === "resetTicket" ? ["닉네임을 기본 닉네임으로 즉시 변경하고, 무료 닉네임 변경 1회를 제공합니다. 무료 변경은 최초 1회만 제공됩니다."]
        : ["닉네임을 기본 닉네임으로 즉시 변경합니다.", "다시 변경하려면 유저가 코인을 사용해야 합니다.", ...(record.free ? ["아직 사용하지 않은 무료 변경 1회는 회수합니다. 변경할 시간이 충분했는지 확인해 주세요."] : [])],
  };
  const reason = reasonOf(req), card = openCard(about);
  // Counting a name that is already gone would be unfair.
  if (card && !card.rows.some((r) => nickKey(r.data.targetNick) === nickKey(u.nick))) no("conflict", "신고된 닉네임을 이미 변경한 유저입니다. 「무혐의」로 처리해 주세요.");
  const out = await sanctionNick({ ...w.deps, newId: w.newId }, w, { uid: u.uid, nick: u.nick, severe, reason, by: w.who.uid, report: null });
  w.log(`닉네임 제재: ${quote(u.nick)}${out.renamed ? ` → ${quote(out.nick)}` : " 경고"}${first ? ", 무료 변경 1회 제공" : ""}`, reason, { to: u.uid });
  return { step, closed: await closeReports(w, card, u.nick, out.renamed ? "기본 닉네임" : "경고", req.closeSame) };
}
export const blockPath = (uid) => `reportBlocks/${uid}`;
export async function blockReports(w, req, dry, about) {
  const u = await userOf(w, req.uid), on = req.on === true;
  if (!on && ms((await w.get(blockPath(u.uid)))?.until) <= w.now) no("conflict", "신고가 제한된 유저가 아닙니다.");
  if (dry) return { level: 2, limits: [], notes: [on ? "7일간 신고를 보낼 수 없습니다. 게임 이용은 가능합니다." : "신고를 즉시 다시 이용할 수 있습니다."] };
  const reason = reasonOf(req), card = openCard(about);
  if (on) w.set(blockPath(u.uid), { until: new Date(w.now + 7 * DAY), at: new Date(w.now) }); else w.del(blockPath(u.uid));
  addSanction(w, w.newId(), { uid: u.uid, nick: u.nick, cat: on ? about.rules.abuse ?? "" : "", action: on ? "block" : "unblock", reason });
  w.log(`${on ? "신고 제한 7일" : "신고 제한 해제"}: ${quote(u.nick)}`, reason, { to: u.uid });
  return { closed: await closeReports(w, card, u.nick, "신고 제한 7일", req.closeSame) };
}

/* ---------------- taking back ---------------- */
const entPath = (uid) => `entitlements/${uid}`;
/** What the player has of each -> { have, unit, name, take(n) } */
async function heldOf(w, uid, id) {
  const wallet = await w.get(walletPath(uid)), ent = await w.get(entPath(uid)), record = await w.get(nickRecordPath(uid));
  if (id === "coin") {
    const have = wallet?.coins ?? 0, paid = Math.min(wallet?.paid ?? 0, have);
    return { name: "코인", unit: "개", have, paid, take: (n) => w.set(walletPath(uid), { ...wallet, coins: have - n, ...("paid" in wallet ? { paid: Math.min(paid, have - n) } : {}) }) };
  }
  if (id === "member") {
    const until = Math.max(ms(wallet?.membershipUntil), ms(ent?.membershipUntil)), have = Math.max(0, Math.ceil((until - w.now) / DAY));
    return { name: "멤버십", unit: "일", have, take: (n) => {
      const next = Math.max(w.now, until - n * DAY);
      if (ms(wallet?.membershipUntil) > next) w.set(walletPath(uid), { ...wallet, membershipUntil: next });
      if (ms(ent?.membershipUntil) > next) w.set(entPath(uid), { ...ent, membershipUntil: new Date(next) });
    } };
  }
  if (id === "rename") return { name: "무료 닉네임 변경", unit: "회", have: record?.free ? 1 : 0, take: () => w.set(nickRecordPath(uid), { ...record, free: false }) };
  return no("invalid", "이 앱에서 회수할 수 없는 재화입니다.");
}
export async function recallWallet(w, req, dry) {
  const u = await userOf(w, req.uid), coins = dry && req.id === undefined ? null : await heldOf(w, u.uid, req.id);
  if (dry) return { level: 2, limits: [], notes: ["현재 보유량까지만 회수할 수 있습니다.", ...(coins?.paid ? [`유저가 구매한 코인 ${num(coins.paid)}개가 포함되어 있습니다. 무료 코인부터 회수합니다.`] : [])] };
  const { amount } = req;
  if (!Number.isSafeInteger(amount) || amount < 1) no("invalid", "회수 수량을 1 이상의 숫자로 입력해 주세요.");
  if (amount > coins.have) no("limit_amount", `현재 보유량은 ${num(coins.have)}${coins.unit}입니다.`);
  const reason = reasonOf(req), bought = coins.paid ? Math.max(0, amount - (coins.have - coins.paid)) : 0;
  coins.take(amount);
  w.log(`회수: ${quote(u.nick)} ${coins.name} ${num(amount)}${coins.unit}${bought ? ` (구매한 코인 ${num(bought)}개 포함)` : ""}`, reason, { to: u.uid });
  return {};
}
/** Before the transaction: the receipts of the letters it came with. */
export async function receiptsOf(deps, { uid, itemId }) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9]{1,128}$/.test(uid) || typeof itemId !== "string" || !Object.hasOwn(KIND_NAMES, itemId.split(":")[0])) return [];   // items only, no coins
  return (await deps.store.rows(`users/${uid}/mail`, { where: [["reward", "==", rewardIdOf(itemId)]], limit: 100 })).map((r) => `users/${uid}/mail/${r.id}`);
}
/** Taken from everywhere it can be: bought and mailed, it would still be there. */
export async function recallItem(w, req, dry, receipts) {
  const u = await userOf(w, req.uid);
  if (dry) return { level: 2, limits: [], notes: ["유저가 사용 중이면 기본 항목으로 변경됩니다."] };
  const paths = [walletPath(u.uid), entPath(u.uid)], docs = await Promise.all(paths.map((p) => w.get(p)));
  const has = (d) => Array.isArray(d?.items) && d.items.includes(req.itemId), mail = await Promise.all(receipts.map((p) => w.get(p)));
  if (!docs.some(has) && !mail.some(Boolean)) no("not_found", "꾸미기 아이템을 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  const reason = reasonOf(req);
  docs.forEach((d, i) => { if (has(d)) w.set(paths[i], { ...d, items: d.items.filter((x) => x !== req.itemId) }); });
  mail.forEach((d, i) => { if (d) w.set(receipts[i], { ...d, back: 1, reward: RECALLED }); });
  w.log(`꾸미기 아이템 회수: ${quote(u.nick)} ${itemName(req.itemId)}`, reason, { to: u.uid });
  return {};
}
