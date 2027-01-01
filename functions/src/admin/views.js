// What HQ can ask to see. A tab, a section or a feature that isn't here is not drawn there either.
import { ms } from "../docs.js";
import { dayKey, kstDay } from "../progress.js";
import { HOMES, PARTS, readApp } from "../switches.js";
import { ACTIONS } from "./actions.js";
import { listErrors, listReports, listSuspects, openReports } from "./desk.js";
import { EVENT_KINDS, EVENT_LIMITS } from "./events.js";
import { AUDIENCES, lastSeason, LOGIN_END_DAYS, loginDays, prizeLines, REWARDS, sentToday, TO_ALL, TO_ONE, USERS, withReceived } from "./grants.js";
import { jobView, PENDING, recentJobs, WAIT, waitingItems } from "./jobs.js";
import { readLog } from "./log.js";
import { findPlayers, HERE, listPlayers, openPlayer } from "./players.js";
import { allRules } from "./rules.js";
import { DAY, dayOf, HOUR, MIN } from "./say.js";
import { latestIn, noticesOf, PART_NOTES, STORES } from "./system.js";

const BOTH = ["admin", "approver"], ADMIN = ["admin"];
const TABS = [
  ["status", "현황"], ["users", "유저"], ["reports", "신고"], ["issues", "오류와 문의"], ["suspects", "이상 징후"], ["events", "이벤트"], ["notice", "공지와 점검"], ["audit", "작업 기록"],
];
const APPROVER_TABS = ["status", "audit"];
const REST_LINE = "지금은 점검 중이에요. 잠시 후 다시 이용해 주세요.";   // what players read (index.html) when nothing else was written

async function whoami(deps, who, req, state) {
  const admin = who.role === "admin", rules = await allRules(deps), today = dayOf(deps.now()), grants = Object.values(state.grants);
  return {
    app: { id: "straight", name: "스트레이트!" }, role: who.role, account: { name: who.name }, serverTime: deps.now(),
    can: Object.keys(ACTIONS).filter((id) => ACTIONS[id].roles.includes(who.role)),
    tabs: TABS.filter(([id]) => admin || APPROVER_TABS.includes(id)).map(([id, name]) => ({ id, name })),
    userSections: admin ? ["record", "wallet", "items", "mail", "sanction", "reporter", "nickname"] : [], features: admin ? ["season", "event"] : [],
    violations: admin ? rules.violations : [], banMeans: rules.banMeans, proof: admin ? rules.proof : [], audiences: admin ? AUDIENCES : [],
    rewards: admin ? REWARDS.map((r) => ({ choices: null, grades: null, ...r, all: TO_ALL[r.id] ?? null, one: TO_ONE[r.id] ? { ...TO_ONE[r.id], usedToday: sentToday(state, r.id, deps.now()) } : null })) : [],
    text: { subject: 30, body: 200, notice: 120, noticeEn: false },
    limits: {
      loginDays: loginDays(deps.now()), loginEndDays: LOGIN_END_DAYS, waitMinutes: WAIT / MIN, nightFrom: 0, nightTo: 8, pendingHours: PENDING / HOUR, usersPerGrant: USERS,
      grantAll: { freePerDay: 1, usedToday: Math.max(grants.filter((g) => g.made === today).length, grants.filter((g) => g.start === today).length) },
    },
    stopped: state.stopped,
  };
}

/** Versions go out as text; a store the app isn't in yet has neither. */
async function versionsOf(deps, app) {
  const released = await deps.store.read("hq/released");
  return HOMES.map((id) => {
    const latest = latestIn(released, id);
    return { id, name: STORES[id], min: latest && (app.min[id] ? String(app.min[id]) : ""), latest: latest && String(latest) };
  });
}
async function overview(deps, who, req, state) {
  const now = deps.now(), today = kstDay(now) * DAY - 9 * 3600000, at = (t) => new Date(t), { count } = deps.store;
  const between = (col, field, a, b) => count(col, [[field, ">=", at(a)], ...(b ? [[field, "<", at(b)]] : [])]);
  const [here, seen, joined, joinedBefore, plays, playsBefore, daily, dailyBefore, banned, errors, reports, suspects, app] = await Promise.all([
    between("presence", "at", now - HERE), between("presence", "at", today), between("users", "createdAt", today), between("users", "createdAt", today - DAY, today),
    between("balanceLogs", "at", today), between("balanceLogs", "at", today - DAY, today), count(`daily/${dayKey(now)}/scores`), count(`daily/${dayKey(now - DAY)}/scores`),
    count("bans", [["until", ">", at(now)]]), listErrors(deps), openReports(deps), listSuspects(deps).then((all) => all.filter((x) => x.state === "new")), deps.store.read("config/app").then(readApp),
  ]);
  const metric = (label, value, unit, prev = null) => ({ label, value, unit, prev });
  return {
    // Yesterday's visitors aren't known: presence keeps the last visit only.
    metrics: [
      metric("현재 접속자", here, "명"), metric("오늘 접속자", seen, "명"), metric("오늘 가입자", joined, "명", joinedBefore), metric("오늘 플레이 수", plays, "회", playsBefore),
      metric("오늘 챌린지", daily, "회", dailyBefore), metric("신규 오류", errors.length, "건"), metric("미처리 신고", reports.length, "건"),
      metric("신규 이상 징후", suspects.length, "건"), metric("정지 중", banned, "명"),
    ],
    card: { now: here, today: seen, errors: errors.length, reports: reports.length, inquiries: null },
    sales: null, maintenance: !!app.maint, maintenanceUntil: app.maint?.until ?? null, versions: (await versionsOf(deps, app)).map(({ name, min }) => ({ name, min })),
    paused: PARTS.filter(([id]) => app.off[id]).map(([, name]) => name), stopped: state.stopped,
  };
}
async function todo(deps, who) {
  if (who.role !== "admin") return { items: await waitingItems(deps) };
  const [waiting, reports, errors] = await Promise.all([waitingItems(deps), openReports(deps), listErrors(deps)]);
  return {
    items: [
      ...waiting,
      ...reports.map((r) => ({ kind: "report", title: `'${r.nickname}' 신고: ${r.kind}`, at: r.at, due: null, tab: "reports" })),
      ...errors.map((e) => ({ kind: "error", title: e.text, at: e.at, tab: "issues" })),
    ],
  };
}

/** Since when a part rests, by whom and why: the first line of the log's latest run with it off. */
function restOf(id, lines) {
  let first = null;
  for (const { data } of lines) {
    if (data.off?.[id] !== true) break;
    first = data;
  }
  return first;
}
async function notices(deps) {
  const now = deps.now(), [notice, raw, lines] = await Promise.all([deps.store.read("config/notice"), deps.store.read("config/app"), deps.store.rows("appLog", { order: "at", desc: true, limit: 200 })]);
  const app = readApp(raw), by = [...new Set(lines.map((r) => r.data.by).filter(Boolean))], known = await deps.store.many(by.map((uid) => `hqAccounts/${uid}`));
  const nameOf = (uid) => known[by.indexOf(uid)]?.name ?? "게임 안 운영자";
  return {
    notices: noticesOf(notice).map((n) => ({ ...n, textEn: null, on: n.on && n.until > now })),
    maintenance: { on: !!app.maint, message: app.maint?.message ?? "", until: app.maint?.until ?? null }, versions: await versionsOf(deps, app),
    switches: PARTS.map(([id, name]) => {
      const off = app.off[id] === true, line = off ? restOf(id, lines) : null;
      return { id, name, note: PART_NOTES[id] ?? null, on: !off, message: off ? app.say[id] ?? REST_LINE : "", at: line ? ms(line.at) : off ? ms(raw.at) : null, by: line ? nameOf(line.by) : null, why: line?.why ?? null };
    }),
  };
}
/** Last season's best three and what they get; the ledger says whether it was paid, by whom doesn't matter. */
async function season(deps, who, req, state) {
  const { id: last, top } = await lastSeason(deps), asked = state.season?.id === last && await deps.store.read(`hqJobs/${state.season.job}`);
  const paid = asked ? null : await deps.store.read(`seasonRewards/${last}`);
  return {
    name: "지난 시즌", lines: prizeLines(top), records: top.map((r) => `${r.turns}턴`),
    job: asked ? jobView(asked, who, deps.now()) : paid ? { id: `season.${last}`, kind: "season", state: "started", title: "지난 시즌 1 ~ 3위 보상 지급", createdAt: ms(paid.at), startAt: ms(paid.at) } : null,
  };
}

const jobsFor = async (deps, who, state) => {
  const jobs = await withReceived(deps, (await recentJobs(deps)).filter((j) => !state || j.state === state));
  return jobs.map((j) => jobView(j, who, deps.now()));
};
const view = (roles, run) => ({ roles, run });
/** action -> who may ask, and (deps, who, request, hq/state) -> data */
export const VIEWS = {
  whoami: view(BOTH, whoami),
  overview: view(BOTH, overview),
  todo: view(BOTH, todo),
  "job.list": view(BOTH, async (deps, who, r) => ({ jobs: await jobsFor(deps, who, r.state) })),
  "audit.list": view(BOTH, (deps, who, r) => readLog(deps, r)),
  "user.find": view(ADMIN, (deps, who, r) => findPlayers(deps, r.query)),
  "user.list": view(ADMIN, (deps, who, r) => listPlayers(deps, r.kind)),
  "user.get": view(ADMIN, (deps, who, r, state) => openPlayer(deps, who, r.uid, state)),
  "report.list": view(ADMIN, listReports),
  "error.list": view(ADMIN, async (deps) => ({ errors: await listErrors(deps) })),
  "inquiry.list": view(ADMIN, () => ({ inquiries: [] })),   // the game has no inquiries of its own; the 오류와 문의 tab asks for both
  "suspect.list": view(ADMIN, async (deps) => ({ suspects: await listSuspects(deps) })),
  "notice.get": view(ADMIN, notices),
  "season.get": view(ADMIN, season),
  "event.list": view(ADMIN, async (deps, who) => ({ kinds: EVENT_KINDS, limits: EVENT_LIMITS, events: (await jobsFor(deps, who)).filter((j) => j.kind === "event") })),
};
