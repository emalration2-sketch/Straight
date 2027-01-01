// Rewards: letters to everybody or to certain players (campaigns/{id}, the mailbox of the game), their end and
// their recall, and last season's prizes. One letter for each reward; its id is the job's and a letter behind it.
import { ms, walletPath } from "../docs.js";
import { lastSeasonOf } from "../progress.js";
import { MEMBER_DRAWS } from "../sets.js";
import { ID } from "../store.js";
import { addJob, getJob, jobView, keepJob, kind, LIVE, PENDING, titleOf, WAIT } from "./jobs.js";
import { userOf } from "./sanctions.js";
import { RECALLED, sendLetter } from "./letters.js";
import { isEarned, ITEM_NAMES, itemName, KIND_NAMES, rewardIdOf } from "./names.js";
import { no } from "./refuse.js";
import { clock, DAY, dayOf, dayStart, dayText, isNight, MIN, num, quote, reasonOf, words } from "./say.js";
import { SERVER, work } from "./work.js";

/* ---------------- what can be given ---------------- */
// Every item but the ones everybody has. A part of a set that came by mail counts as owned: it isn't drawn from
// the random box any more, and the set's bundle costs less (shop.js).
const GIFTS = Object.fromEntries(Object.keys(KIND_NAMES).flatMap((k) => Object.keys(ITEM_NAMES).filter((key) => key.startsWith(`${k}:`))).map((key) => [itemName(key), key]));
export const REWARDS = [
  { id: "coin", name: "코인", unit: "개" }, { id: "member", name: "멤버십", unit: "일" }, { id: "rename", name: "닉네임 변경권", unit: "장" },
  { id: "deco", name: "꾸미기 아이템", unit: "개", choices: Object.keys(GIFTS) },
];
// 전체 지급: `free` without the approver, `max` at most. A reward that isn't here always needs the approver.
export const TO_ALL = { coin: { free: 100, max: 300 } };
// 지정 지급: the same for each player, and `day`: what goes out on one day without the approver, all players together.
export const TO_ONE = { coin: { free: 500, max: 10000, day: 3000 } };   // max: firestore.rules knows it too
const MOST = { coin: TO_ONE.coin.max, member: 365, rename: 1, deco: 1 };   // for one player, whoever approves it
/** What was asked for today for certain players. What was called off is taken out again (clear). */
export const sentToday = (state, id, now) => Object.values(state.gifts).filter((g) => g.made === dayOf(now)).reduce((n, g) => n + (g[id] ?? 0), 0);
export const AUDIENCES = ["joined", "login", "before"], USERS = 20;
// 접속 기간: presence keeps everybody's last visit, so those who were there since a day are known as long as the days
// asked for aren't over. Who was there on days that are over isn't.
const SEEN_SINCE = Date.parse("2026-10-09T00:00:00+09:00"), BACK = 90;   // the first whole day with presence
/** How many days the first and the last of those days can lie back, today included. */
export const loginDays = (now) => Math.min(BACK, dayOf(now) - dayOf(SEEN_SINCE) + 1), LOGIN_END_DAYS = 1;
const rewardOf = (id) => REWARDS.find((r) => r.id === id) ?? no("invalid", "이 앱에서 지급할 수 없는 보상입니다.");
const nameOf = (i) => (i.choice ? i.choice : rewardOf(i.id).name), itemText = (i) => `${nameOf(i)} ${num(i.amount)}${rewardOf(i.id).unit}`;
const totalsOf = (items, n) => items.map((i) => ({ name: nameOf(i), unit: rewardOf(i.id).unit, each: i.amount, total: i.amount * n }));

function readItems(raw) {
  if (!Array.isArray(raw) || !raw.length) no("invalid", "보상을 선택해 주세요.");
  if (raw.length > 5) no("invalid", "보상은 한 번에 5종까지 지급할 수 있습니다.");
  const out = [];
  for (const i of raw) {
    const r = rewardOf(i?.id), { amount } = i;
    if (!Number.isSafeInteger(amount) || amount < 1) no("invalid", `${r.name} 수량을 1 이상의 숫자로 입력해 주세요.`);
    if (r.choices && !r.choices.includes(i.choice)) no("invalid", `${r.name} 종류를 선택해 주세요.`);
    const same = out.find((o) => o.id === r.id && (!r.choices || o.choice === i.choice));   // no way around the limit by writing it twice
    if (same) same.amount += amount; else out.push({ id: r.id, amount, ...(r.choices ? { choice: i.choice } : {}) });
  }
  for (const i of out) if (i.amount > MOST[i.id]) no("limit_amount", `${nameOf(i)}: 1인당 ${num(MOST[i.id])}${rewardOf(i.id).unit}까지 지급할 수 있습니다.`);
  return out;
}
const audienceText = (j) => (j.target !== "all" ? null : j.audience === "before" ? `${clock(j.before)} 이전에 가입한 유저`
  : j.audience === "login" ? `${dayText(j.loginFrom)}${j.loginTo > j.loginFrom ? ` ~ ${dayText(j.loginTo)}` : ""}에 접속한 유저` : "전체 유저");

/** Who of them has one of the items already: bought, given by hand or by mail. */
async function hadNotes(w, players, keys) {
  const lines = await Promise.all(players.map(async ({ uid, nick }) => {
    const [wallet, ent, ...mail] = await Promise.all([w.get(walletPath(uid)), w.get(`entitlements/${uid}`), ...keys.map((key) => w.deps.store.find(`users/${uid}/mail`, "reward", rewardIdOf(key)))]);
    const had = keys.filter((key, i) => [wallet, ent].some((d) => d?.items?.includes(key)) || mail[i].length);
    return had.length ? `${quote(nick)} 유저는 이미 보유한 아이템입니다${keys.length > 1 ? `: ${had.map(itemName).join(", ")}` : "."}` : null;
  }));
  return [...lines.filter(Boolean), ...(keys.some(isEarned) ? ["업적으로 얻는 아이템은 유저가 이미 보유했는지 확인할 수 없습니다."] : [])];
}

/** What the request comes to, or why not. Nothing is written. */
async function judge(w, req, dry) {
  const items = readItems(req.items), t = w.now, all = req.target === "all", reasons = [], limits = [], time = Number.isFinite;
  const { days } = req, wanted = req.startAt ?? 0;
  if (![1, 3, 7, 14, 30].includes(days)) no("invalid", "수령 기간을 선택해 주세요.");
  if (!time(wanted)) no("invalid", "시작 시각을 선택해 주세요.");
  if (wanted && wanted < t) no("invalid", "시작 시각이 이미 지났습니다.");
  if (wanted > t + 90 * DAY) no("invalid", "시작 시각은 90일 이내로 선택해 주세요.");
  if (!all && req.target !== "users") no("invalid", "지급 대상을 선택해 주세요.");
  const subject = words(req.subject, "우편 제목", 30, true), body = words(req.body, "우편 내용", 200, false), later = Math.max(wanted, t + WAIT);
  let audience = null, before = null, loginFrom = null, loginTo = null, uids = [], names = [], had = [], seen = [], recipients;
  if (all) {
    const { count } = w.deps.store;
    audience = req.audience || "joined";
    if (!AUDIENCES.includes(audience)) no("invalid", "지급 조건을 선택해 주세요.");
    recipients = await count("users");
    if (audience === "before") {
      before = req.before;
      if (!time(before)) no("invalid", "가입 기준 시각을 선택해 주세요.");
      if (before > t) no("invalid", "가입 기준 시각은 현재보다 이전이어야 합니다.");
      recipients -= await count("users", [["createdAt", ">=", new Date(before)]]);   // an old account has no date
      if (recipients < 1) no("invalid", "해당 시각 이전에 가입한 유저가 없습니다.");
    }
    if (audience === "login") {
      if (!time(req.loginFrom) || !time(req.loginTo)) no("invalid", "접속 기간의 시작일과 종료일을 선택해 주세요.");
      loginFrom = dayStart(req.loginFrom); loginTo = dayStart(req.loginTo);
      if (loginFrom > loginTo) no("invalid", "접속 기간의 종료일이 시작일보다 빠릅니다.");
      if (loginTo < dayStart(t)) no("invalid", "이미 끝난 기간의 접속자는 확인할 수 없습니다. 종료일을 오늘 이후로 선택해 주세요.");
      const first = dayStart(t) - (loginDays(t) - 1) * DAY, last = dayStart(later + days * DAY) - DAY;
      if (loginFrom < first) no("invalid", `접속 기간의 시작일은 ${dayText(first)}부터 선택할 수 있습니다.`);
      if (loginTo > last) no("invalid", `선택한 「수령 기간」에서는 접속 기간을 ${dayText(last)}까지만 선택할 수 있습니다. 수령 기간을 늘리거나 접속 기간을 줄여 주세요.`);
      if (loginFrom < dayStart(t)) {
        recipients = await count("presence", [["at", ">=", new Date(loginFrom)]]);
        seen = ["인원과 총수량은 시작일부터 지금까지 접속한 유저 기준입니다. 종료일까지 늘어날 수 있습니다."];
      } else seen = ["접속 기간이 아직 끝나지 않아 인원과 총수량은 최대치로 표시합니다."];
    }
    const made = Object.values(w.state.grants), used = Math.max(made.filter((g) => g.made === dayOf(t)).length, made.filter((g) => g.start === dayOf(later)).length);
    limits.push({ label: "승인 없이 가능한 전체 지급", left: Math.max(0, 1 - used), max: 1, unit: "회" });
    if (used) reasons.push(`당일 ${num(used + 1)}번째 전체 지급`);
    if (isNight(later) || isNight(t)) reasons.push("심야 시간대 (0시 ~ 8시)");
  } else {
    uids = [...new Set(Array.isArray(req.uids) ? req.uids : [])];
    if (!uids.length) no("invalid", "지급 대상을 선택해 주세요.");
    if (uids.length > USERS) no("invalid", `한 번에 ${USERS}명까지 선택할 수 있습니다.`);
    const players = await Promise.all(uids.map((uid) => userOf(w, uid))), keys = items.filter((i) => i.choice).map((i) => GIFTS[i.choice]);
    names = players.map((u) => u.nick);
    recipients = uids.length;
    if (dry && keys.length) had = await hadNotes(w, players, keys);
  }
  for (const i of items) {
    const rule = (all ? TO_ALL : TO_ONE)[i.id], { name, unit } = rewardOf(i.id);
    if (!rule) { reasons.push(`한도 미설정 보상: ${name}`); continue; }
    if (i.amount > rule.max) no("limit_amount", `${name}: 1인당 ${num(rule.max)}${unit}까지 지급할 수 있습니다.`);
    if (i.amount > rule.free) reasons.push(`1인당 ${name} ${num(rule.free)}${unit} 초과`);
    if (rule.day) {
      const used = sentToday(w.state, i.id, t), sum = used + i.amount * recipients;
      if (sum > rule.day) reasons.push(`지정 유저 ${name} 하루 합계 ${num(rule.day)}${unit} 초과 (이번 지급 포함 ${num(sum)}${unit})`);
      limits.push({ label: `승인 없이 가능한 ${name}`, left: Math.max(0, rule.day - used), max: rule.day, unit });
    }
  }
  const target = all ? "all" : "users", atOnce = !all && recipients === 1 && !reasons.length, startAt = atOnce ? Math.max(wanted, t) : later;
  return {
    level: atOnce ? 2 : 3, needsApproval: reasons.length > 0, approvalReasons: [...new Set(reasons)], waitMinutes: atOnce ? 0 : WAIT / MIN, startAt, days, target, uids, names, recipients, items, limits, subject, body,
    audience, before, loginFrom, loginTo, audienceText: audienceText({ target, audience, before, loginFrom, loginTo }), totals: totalsOf(items, recipients),
    notes: [
      ...seen, ...(audience === "login" && reasons.length && loginTo + DAY < t + PENDING ? [`${dayText(loginTo)} 안에 승인되지 않으면 지급할 수 없습니다.`] : []),
      ...(items.some((i) => i.id === "member") ? [`멤버십은 며칠만 지급해도 랜덤 상자 무료 뽑기 ${MEMBER_DRAWS}회를 사용할 수 있습니다.`] : []),
      ...had,
    ],
  };
}

/* ---------------- letters ---------------- */
const rewardIn = {
  coin: (i) => ({ rewardKind: "coins", rewardId: `coins:${i.amount}`, rewardName: `${i.amount}코인`, rewardCoins: i.amount }),
  member: (i) => ({ rewardKind: "membership", rewardId: `membership:${i.amount}d`, rewardName: `멤버십 ${i.amount}일권`, rewardDays: i.amount }),
  rename: () => ({ rewardKind: "nickchange", rewardId: "nickchange:1", rewardName: "닉네임 변경권" }),
  deco: ({ choice }) => { const key = GIFTS[choice]; return { rewardKind: key.split(":")[0], rewardId: rewardIdOf(key), rewardName: ITEM_NAMES[key] }; },
};
const letterIds = (j, n) => Array.from({ length: n }, (_, i) => j.id + String.fromCharCode(97 + i));
const eraseLetters = (w, ids, uids) => ids.forEach((id) => { w.del(`campaigns/${id}`); uids.forEach((uid) => w.del(`users/${uid}/letters/${id}`)); });
/** Nobody gets anything any more from now on. */
async function closeLetters(w, ids) {
  for (const id of ids) {
    const c = await w.get(`campaigns/${id}`), now = new Date(w.now);
    if (c) w.set(`campaigns/${id}`, { ...c, end: now, [c.personal ? "keepUntil" : "claimUntil"]: now });
  }
}
const endOf = (j) => j.endedAt ?? j.startAt + j.days * DAY;

/* ---------------- 접속 기간: who was there already ---------------- */
// An entry (campaigns/{id}/entries/{uid}) says that a player gets a letter. The game writes its own on a visit from
// enterFrom to end, and a letter opens at its start, whoever has an entry. Those whose last visit was before the
// letter was written get theirs from here, a page at a time, right after it was written (finish in jobs.js).
const A_PAGE = 400;
const entriesOf = (id) => `campaigns/${id}/entries`;
async function listPage(deps, j) {
  const ids = letterIds(j, j.items.length), limit = Math.floor(A_PAGE / ids.length);
  // Somebody seen after the last day only may not have been there on those days.
  const rows = await deps.store.rows("presence", { where: [["at", ">=", new Date(j.loginFrom)], ["at", "<", new Date(j.loginTo + DAY)]], order: "at", limit, after: j.list.after });
  await work(deps, SERVER, async (w) => {
    const now = await getJob(w, j.id);
    if (!now.busy || !LIVE.includes(now.state) || now.list?.n !== j.list.n) return;   // called off, or somebody else's request did this page
    for (const { id: uid } of rows) for (const id of ids) w.add(`${entriesOf(id)}/${uid}`, { at: new Date(w.now) });   // not when they were there: that isn't kept anywhere else
    const busy = rows.length === limit, last = rows.at(-1);
    keepJob(w, { ...now, busy, list: { n: now.list.n + rows.length, after: busy ? { value: last.data.at, id: last.id } : null } });
  });
}
/** Called off: its letters are gone, and now the entries. */
async function sweepPage(deps, j) {
  const ids = letterIds(j, j.items.length), col = entriesOf(ids[j.sweep]), rows = await deps.store.rows(col, { limit: A_PAGE });
  await work(deps, SERVER, async (w) => {
    const now = await getJob(w, j.id);
    if (!now.busy || now.sweep !== j.sweep) return;
    rows.forEach((r) => w.del(`${col}/${r.id}`));
    const sweep = rows.length === A_PAGE ? now.sweep : now.sweep + 1;
    keepJob(w, { ...now, sweep, busy: sweep < ids.length });
  });
}

kind("grant", {
  log: "grant",
  title: (j) => `${j.target === "all" ? audienceText(j) : j.uids.length === 1 ? quote(j.names[0]) : `지정 유저 ${j.uids.length}명`}에게 ${j.items.map(itemText).join(", ")} 지급`,
  place(w, j) {
    const until = j.startAt + j.days * DAY, ids = letterIds(j, j.items.length), login = j.audience === "login";
    if (login && j.loginTo + DAY <= w.now) no("conflict", "접속 기간이 이미 끝났습니다. 거절한 뒤 다시 등록해 주세요.");
    if (j.target === "all") w.state.grants[j.id] = { made: dayOf(j.createdAt), start: dayOf(j.startAt) };
    j.items.forEach((i, n) => {
      const letter = { title: j.subject, message: j.body, job: j.id, ...rewardIn[i.id](i) };
      if (j.target === "users") return sendLetter(w, ids[n], j.uids, letter, j.startAt, until);
      w.set(`campaigns/${ids[n]}`, {
        cond: "login", ...letter, start: new Date(login ? Math.max(j.startAt, j.loginFrom) : j.startAt), end: new Date(login ? Math.min(until, j.loginTo + DAY) : until),
        claimUntil: new Date(until), createdAt: new Date(w.now), ...(login ? { enterFrom: new Date(Math.max(w.now, j.loginFrom)) } : { joinedBefore: new Date(j.before ?? j.startAt) }),
      });
    });
    return login && j.loginFrom < w.now ? { busy: true, list: { n: 0, after: null } } : {};
  },
  clear(w, j) {
    delete w.state.grants[j.id]; delete w.state.gifts[j.id];
    eraseLetters(w, letterIds(j, j.items.length), j.uids);
    return j.audience === "login" && j.state === "waiting" ? { busy: true, sweep: 0 } : {};   // written already: some have an entry
  },
  step: (deps, j) => (j.sweep === undefined ? listPage : sweepPage)(deps, j),
  view(j, who, now) {
    const going = j.state === "started" && now < endOf(j), admin = who.role === "admin";
    return {
      target: j.target, recipients: j.recipients, days: j.days, endAt: endOf(j), endedEarly: !!j.endedAt, subject: j.subject, body: j.body, audience: audienceText(j), totals: totalsOf(j.items, j.recipients),
      canEnd: admin && going, received: j.received ?? 0, recalled: !!j.recalled, canRecall: admin && j.state === "started" && (j.recipients > 1 || j.audience === "login") && !j.recalled && !j.recalling,
    };
  },
});
/** How many have taken it: the one that most people took, as every letter goes to the same players. */
async function receivedOf(deps, j) {
  if (j.received !== undefined) return j.received;
  return Math.max(0, ...await Promise.all(letterIds(j, j.items.length).map((id) => deps.store.count(entriesOf(id), [["got", ">", new Date(0)]]))));
}
export const withReceived = (deps, jobs) => Promise.all(jobs.map(async (j) => {
  if (j.kind !== "grant" || j.state !== "started" || j.received !== undefined) return j;
  const next = { ...j, received: await receivedOf(deps, j) };
  // It can't change any more: kept, so that nobody counts it again.
  if (deps.now() > endOf(j)) await deps.store.tx(async (t) => { const now = await t.get(`hqJobs/${j.id}`); t.set(`hqJobs/${j.id}`, { ...now, received: next.received }); });
  return next;
}));

export async function createGrant(w, req, dry) {
  // Days that are over don't count towards anything any more.
  for (const [id, g] of Object.entries(w.state.grants)) if (Math.max(g.made, g.start) < dayOf(w.now)) delete w.state.grants[id];
  for (const [id, g] of Object.entries(w.state.gifts)) if (g.made < dayOf(w.now)) delete w.state.gifts[id];
  const { names, ...p } = await judge(w, req, dry);
  if (dry) return p;
  const reason = reasonOf(req), { level, waitMinutes, limits, notes, totals, audienceText: _, ...kept } = p, draft = { kind: "grant", ...kept, names, reason };
  w.log(`${p.needsApproval ? "승인 요청" : "지급 요청"}: ${titleOf(draft)}`, reason);   // before its start, which can be now
  const j = await addJob(w, draft), counted = j.items.filter((i) => TO_ONE[i.id]?.day);
  if (j.target === "all") w.state.grants[j.id] = { made: dayOf(w.now), start: dayOf(j.startAt) };
  else if (counted.length) w.state.gifts[j.id] = { made: dayOf(w.now), ...Object.fromEntries(counted.map((i) => [i.id, i.amount * j.recipients])) };
  return { job: jobView(j, w.who, w.now) };
}
export const grantBefore = async (deps, req) => {
  const j = typeof req.id === "string" && /^\w{1,64}$/.test(req.id) ? await deps.store.read(`hqJobs/${req.id}`) : null;
  return j?.kind === "grant" && j.state === "started" ? receivedOf(deps, j) : 0;
};
export async function endGrant(w, req, dry, received) {
  const j = await getJob(w, req.id, "지급을"), reason = reasonOf(req, false);
  if (j.kind !== "grant" || !jobView(j, w.who, w.now).canEnd) no("conflict", "진행 중인 지급이 아닙니다.");
  await closeLetters(w, letterIds(j, j.items.length));
  keepJob(w, { ...j, busy: false, endedAt: w.now, received });
  w.log(`지급 종료: ${titleOf(j)}`, reason);
  return { received };
}

/* ---------------- 일괄 회수 ---------------- */
kind("recall", {
  log: "grant", title: (j) => `${j.sourceTitle} 회수`, long: true,
  async start(w, j) {
    const src = await getJob(w, j.sourceId);
    await closeLetters(w, j.letters);
    keepJob(w, { ...src, busy: false, recalling: false, recalled: true, received: j.received, ...(w.now < endOf(src) ? { endedAt: w.now } : {}) });
  },
  async clear(w, j) {
    const src = await w.get(`hqJobs/${j.sourceId}`);
    if (src) w.set(`hqJobs/${src.id}`, { ...src, recalling: false });
  },
  step: recallStep,
  view: (j) => (j.state === "started" ? { lines: [[j.busy ? "회수 중" : "회수 완료", `우편 ${num(j.taken)}건`]] } : {}),
});
export async function recallGrant(w, req, dry, received) {
  const src = await getJob(w, req.id, "지급을");
  if (src.kind !== "grant" || !jobView(src, w.who, w.now).canRecall) no("conflict", "회수할 수 없는 지급입니다.");
  const p = {
    level: 3, needsApproval: true, approvalReasons: ["일괄 회수"], waitMinutes: WAIT / MIN, startAt: w.now + WAIT, recipients: received, limits: [], totals: totalsOf(src.items, received),
    notes: ["이미 사용한 재화는 회수할 수 없습니다. 유저가 구매한 코인은 회수하지 않습니다.", "아직 수령하지 않은 우편은 삭제됩니다.",
      ...(w.now < endOf(src) ? ["회수가 시작되기 전까지는 계속 수령할 수 있습니다. 「지급 종료」를 먼저 진행해 주세요."] : [])],
  };
  if (dry) return p;
  const reason = reasonOf(req);
  w.set(`hqJobs/${src.id}`, { ...src, recalling: true });
  const j = await addJob(w, {
    kind: "recall", sourceId: src.id, sourceTitle: titleOf(src), letters: letterIds(src, src.items.length), items: src.items, received, page: { letter: 0, after: "" }, taken: 0,
    needsApproval: true, approvalReasons: p.approvalReasons, startAt: p.startAt, reason,
  });
  w.log(`승인 요청: ${titleOf(j)}`, reason);
  return { job: jobView(j, w.who, w.now) };
}
/** Takes one letter's reward back from one player, once -> was there anything to take? */
const takeBack = (deps, cid, item, uid) => deps.store.tx(async (t) => {
  const path = `users/${uid}/mail/${cid}`, receipt = await t.get(path), wallet = await t.get(walletPath(uid));
  if (!receipt || receipt.back !== undefined) return false;
  let back = 0;
  if (item.id === "coin" && wallet) {
    back = Math.min(item.amount, Math.max(0, wallet.coins - (wallet.paid ?? 0)));
    if (back) t.set(walletPath(uid), { ...wallet, coins: wallet.coins - back });
  } else if (item.id === "member" && wallet) {
    back = Math.max(0, Math.min(item.amount * DAY, ms(wallet.membershipUntil) - deps.now()));
    if (back) t.set(walletPath(uid), { ...wallet, membershipUntil: wallet.membershipUntil - back });
  } else if (item.id === "deco") back = 1;
  t.set(path, { ...receipt, back, ...(item.id === "deco" ? { reward: RECALLED } : {}) });
  return back > 0;
});
const PAGE = 100, TOGETHER = 20;
async function recallStep(deps, j) {
  const { letter, after } = j.page, cid = j.letters[letter];
  const rows = await deps.store.rows(entriesOf(cid), { where: after ? [[ID, ">", after]] : [], limit: PAGE });
  let taken = 0;
  for (let i = 0; i < rows.length; i += TOGETHER) taken += (await Promise.all(rows.slice(i, i + TOGETHER).map((r) => takeBack(deps, cid, j.items[letter], r.id)))).filter(Boolean).length;
  await work(deps, SERVER, async (w) => {
    const now = await getJob(w, j.id);
    if (!now.busy || now.page.letter !== letter || now.page.after !== after) return;   // somebody else's request did this page
    const page = rows.length === PAGE ? { letter, after: rows.at(-1).id } : { letter: letter + 1, after: "" }, busy = page.letter < j.letters.length;
    keepJob(w, { ...now, taken: now.taken + taken, page, busy });
    if (!busy) w.log(`회수 완료: ${titleOf(j)} (우편 ${num(now.taken + taken)}건)`, "", { kind: "grant" });
  });
}

/* ---------------- 시즌 보상 ---------------- */
const SEASON_COINS = [30, 20, 10], PRIZE_DAYS = 30;                  // CHALLENGE_REWARDS in index.html
const seasonName = (id) => `${Number(id.slice(0, 4))}년 ${Number(id.slice(5))}월 시즌`;
/** Last season's best three -> { id, top: [{ uid, nickname, turns, coins }] } */
export async function lastSeason(deps) {
  const id = lastSeasonOf(deps.now()), rows = await deps.store.rows(`seasons/${id}/players`, { order: "bestTurns", limit: 20 });
  const best = rows.map((r) => ({ uid: r.id, ...r.data })).sort((a, b) => a.bestTurns - b.bestTurns || (a.bestMs || DAY) - (b.bestMs || DAY)).slice(0, 3);
  return { id, top: best.map((r, i) => ({ uid: r.uid, nickname: r.name, turns: r.bestTurns, coins: SEASON_COINS[i] })) };
}
export const prizeLines = (top) => top.map((x, i) => [`${i + 1}위 ${quote(x.nickname)}`, `코인 ${x.coins}개`]);
const ledger = (id) => `seasonRewards/${id}`;
kind("season", {
  log: "grant", title: (j) => `${seasonName(j.season)} 1 ~ 3위 보상 지급`,
  async place(w, j) {
    if (await w.get(ledger(j.season))) no("conflict", "이미 지급한 시즌입니다.");
    w.set(ledger(j.season), { paid: j.top.map((x) => x.uid), at: new Date(w.now), job: j.id });
    letterIds(j, j.top.length).forEach((id, i) => sendLetter(w, id, [j.top[i].uid], {
      title: `챌린지 ${i + 1}위 보상`, message: `${seasonName(j.season)} 챌린지에서 ${i + 1}위를 했어요. 축하해요!`, job: j.id, ...rewardIn.coin({ amount: j.top[i].coins }),
    }, j.startAt, j.startAt + PRIZE_DAYS * DAY));
  },
  async clear(w, j) {
    if (w.state.season?.job === j.id) w.state.season = null;
    if ((await w.get(ledger(j.season)))?.job !== j.id) return;
    w.del(ledger(j.season));
    letterIds(j, j.top.length).forEach((id, i) => eraseLetters(w, [id], [j.top[i].uid]));
  },
  view: (j) => ({ lines: prizeLines(j.top) }),
});
export async function paySeason(w, req, dry, { id, top }) {
  if (await w.get(ledger(id))) no("conflict", "이미 지급한 시즌입니다.");
  if (w.state.season?.id === id) no("conflict", "이 시즌의 지급 요청이 이미 있습니다.");
  if (!top.length) no("conflict", "지난 시즌의 챌린지 기록이 없습니다.");
  const p = { level: 3, needsApproval: true, approvalReasons: ["한도 미설정 보상: 코인"], waitMinutes: WAIT / MIN, startAt: w.now + WAIT, limits: [], lines: prizeLines(top), notes: ["시즌마다 1회만 지급할 수 있습니다."] };
  if (dry) return p;
  const reason = reasonOf(req), j = await addJob(w, { kind: "season", season: id, top, needsApproval: true, approvalReasons: p.approvalReasons, startAt: p.startAt, reason });
  w.state.season = { id, job: j.id };
  w.log(`승인 요청: ${titleOf(j)}`, reason);
  return { job: jobView(j, w.who, w.now) };
}
