// What HQ can ask to see. A tab, a section or a feature that isn't here is not drawn there either.
import { ms } from "../docs.js";
import { dayKey, kstDay, lastSeasonOf } from "../progress.js";
import { HOMES, PARTS, readApp } from "../switches.js";
import { listErrors, listReports, listSuspects, openReports } from "./desk.js";
import { readLog } from "./log.js";
import { findPlayers, HERE, listPlayers, openPlayer } from "./players.js";
import { VIOLATIONS } from "./rules.js";

const DAY = 86400000;
const BOTH = ["admin", "approver"], ADMIN = ["admin"];
const TABS = [
  ["status", "현황"], ["users", "유저"], ["reports", "신고"], ["issues", "오류와 문의"], ["suspects", "이상 징후"], ["events", "이벤트"], ["notice", "공지와 점검"], ["audit", "작업 기록"],
];
const APPROVER_TABS = ["status", "audit"];
const STORES = { ios: "아이폰", android: "안드로이드", web: "웹" };
const PAID = "새로 사는 것만 막습니다. 이미 결제한 코인의 지급과 환불 처리는 이어집니다.";
const NOTES = { online: "진행 중인 게임은 끝까지 할 수 있습니다.", shop: PAID, charge: PAID };
const REST_LINE = "지금은 점검 중이에요. 잠시 후 다시 이용해 주세요.";   // what players read (index.html); every part has the same line
const SEASON_COINS = [30, 20, 10];                                 // CHALLENGE_REWARDS in index.html

function whoami(deps, who) {
  const admin = who.role === "admin";
  return {
    app: { id: "straight", name: "스트레이트!" }, role: who.role, account: { name: who.name }, serverTime: deps.now(), can: [],
    tabs: TABS.filter(([id]) => admin || APPROVER_TABS.includes(id)).map(([id, name]) => ({ id, name })),
    userSections: admin ? ["record", "wallet", "items", "mail", "sanction", "reporter", "nickname"] : [], features: admin ? ["season"] : [],
    violations: admin ? VIOLATIONS : [], banMeans: null, proof: [], audiences: [], rewards: [],
    text: { subject: 30, body: 200, notice: 120, noticeEn: false },
    limits: { loginDays: 90, waitMinutes: 30, nightFrom: 0, nightTo: 8, pendingHours: 24, grantAll: { freePerDay: 1, usedToday: 0 }, usersPerGrant: 20 },
    stopped: null,
  };
}

/** Versions go out as text; a store the app isn't in yet has neither. */
async function versionsOf(deps, app) {
  const released = await deps.store.read("hq/released");
  return HOMES.map((id) => {
    const latest = Number.isSafeInteger(released?.[id]) && released[id] > 0 ? String(released[id]) : null;
    return { id, name: STORES[id], min: latest && (app.min[id] ? String(app.min[id]) : ""), latest };
  });
}
async function overview(deps) {
  const now = deps.now(), today = kstDay(now) * DAY - 9 * 3600000, at = (t) => new Date(t), { count } = deps.store;
  const between = (col, field, a, b) => count(col, [[field, ">=", at(a)], ...(b ? [[field, "<", at(b)]] : [])]);
  const [here, seen, joined, joinedBefore, plays, playsBefore, daily, dailyBefore, banned, errors, reports, suspects, app] = await Promise.all([
    between("presence", "at", now - HERE), between("presence", "at", today), between("users", "createdAt", today), between("users", "createdAt", today - DAY, today),
    between("balanceLogs", "at", today), between("balanceLogs", "at", today - DAY, today), count(`daily/${dayKey(now)}/scores`), count(`daily/${dayKey(now - DAY)}/scores`),
    count("bans", [["until", ">", at(now)]]), listErrors(deps), openReports(deps), listSuspects(deps), deps.store.read("config/app").then(readApp),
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
    sales: null, maintenance: false, maintenanceUntil: null, versions: (await versionsOf(deps, app)).map(({ name, min }) => ({ name, min })),
    paused: PARTS.filter(([id]) => app.off[id]).map(([, name]) => name), stopped: null,
  };
}
async function todo(deps, who) {
  if (who.role !== "admin") return { items: [] };
  const [reports, errors] = await Promise.all([openReports(deps), listErrors(deps)]);
  return {
    items: [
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
    notices: notice?.text ? [{ id: "main", text: notice.text, textEn: null, on: ms(notice.until) > now, at: ms(notice.at), until: ms(notice.until) }] : [],
    maintenance: { on: false, message: "", until: null }, versions: await versionsOf(deps, app),
    switches: PARTS.map(([id, name]) => {
      const off = app.off[id] === true, line = off ? restOf(id, lines) : null;
      return { id, name, note: NOTES[id] ?? null, on: !off, message: off ? REST_LINE : "", at: line ? ms(line.at) : off ? ms(raw.at) : null, by: line ? nameOf(line.by) : null, why: line?.why ?? null };
    }),
  };
}
/** Last season's best three and what they get; the operator tool's ledger says whether it was paid. */
async function season(deps) {
  const last = lastSeasonOf(deps.now());
  const [rows, paid] = await Promise.all([deps.store.rows(`seasons/${last}/players`, { order: "bestTurns", limit: 20 }), deps.store.read(`seasonRewards/${last}`)]);
  const top = rows.map((r) => r.data).sort((a, b) => a.bestTurns - b.bestTurns || (a.bestMs || DAY) - (b.bestMs || DAY)).slice(0, 3);
  return {
    name: "지난 시즌", lines: top.map((r, i) => [`${i + 1}위 '${r.name}'`, `코인 ${SEASON_COINS[i]}개`]), records: top.map((r) => `${r.bestTurns}턴`),
    job: paid ? { id: `season.${last}`, kind: "season", state: "started", title: "지난 시즌 1 ~ 3위 보상 지급", createdAt: ms(paid.at), startAt: ms(paid.at) } : null,
  };
}

const view = (roles, run) => ({ roles, run });
/** action -> who may ask, and (deps, who, request) -> data */
export const VIEWS = {
  whoami: view(BOTH, whoami),
  overview: view(BOTH, overview),
  todo: view(BOTH, todo),
  "job.list": view(BOTH, () => ({ jobs: [] })),
  "audit.list": view(BOTH, (deps, who, r) => readLog(deps, r)),
  "user.find": view(ADMIN, (deps, who, r) => findPlayers(deps, r.query)),
  "user.list": view(ADMIN, (deps, who, r) => listPlayers(deps, r.kind)),
  "user.get": view(ADMIN, (deps, who, r) => openPlayer(deps, who, r.uid)),
  "report.list": view(ADMIN, listReports),
  "error.list": view(ADMIN, async (deps) => ({ errors: await listErrors(deps) })),
  "inquiry.list": view(ADMIN, () => ({ inquiries: [] })),   // the game has no inquiries of its own; the 오류와 문의 tab asks for both
  "suspect.list": view(ADMIN, async (deps) => ({ suspects: await listSuspects(deps) })),
  "notice.get": view(ADMIN, notices),
  "season.get": view(ADMIN, season),
};
