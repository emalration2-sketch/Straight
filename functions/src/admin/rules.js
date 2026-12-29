// What counts as a violation and what is advised for it. Only advice: the operator picks the step.
//   hq/rules  { json }  what the game doesn't say in public, entered in the Firebase console:
//     { violations: [{ id, name, ladder, note? }], proof: ["…"], banMeans: "…", abuse: the id for false reports }
import { ms } from "../docs.js";

const DAY = 86400000, COUNTED = 365 * DAY;
/** Only what the game already says in public (SANCTION_STEPS in index.html); this repository is open to everybody. */
export const VIOLATIONS = [
  { id: "nick", name: "부적절한 닉네임", ladder: ["ticket", "reset"], note: "처음에는 경고와 함께 무료 변경 1회를 주고, 2회부터는 기본 닉네임으로 바꿉니다. 무료 변경은 계정마다 한 번입니다." },
  { id: "manner", name: "도배", ladder: ["warn", 1, 7] },
  { id: "leave", name: "고의 탈주", ladder: ["warn", 1, 7] },
  { id: "bug", name: "버그 악용", ladder: [7, 30, "permanent"] },
  { id: "cheat", name: "조작", ladder: ["permanent"] },
];
// The operator tool's names for them. Its old "manner" was a nickname or spam, nobody knows which: it counts for neither.
const CATS = { nick: "nick", spam: "manner", leave: "leave", bug: "bug", cheat: "cheat" };
export const catOf = (cat, all = VIOLATIONS) => (Object.hasOwn(CATS, cat ?? "") ? CATS[cat] : cat !== "manner" && all.some((v) => v.id === cat) ? cat : null);
/** The other way round, as sanctions/ keeps it. */
export const toolCat = (id) => (id === "manner" ? "spam" : id);
export async function allRules(deps) {
  let more = {};
  try {
    more = JSON.parse((await deps.store.read("hq/rules"))?.json ?? "{}") ?? {};
  } catch {
    console.error("[admin] hq/rules can't be read");
  }
  const good = (v) => typeof v?.id === "string" && /^[a-z]{1,20}$/.test(v.id) && typeof v.name === "string" && Array.isArray(v.ladder) && v.ladder.length && !VIOLATIONS.some((x) => x.id === v.id);
  const lines = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  return {
    violations: [...VIOLATIONS, ...(Array.isArray(more.violations) ? more.violations.filter(good) : [])], abuse: typeof more.abuse === "string" ? more.abuse : null,
    proof: lines(more.proof), banMeans: typeof more.banMeans === "string" ? more.banMeans : null,
  };
}
/** The reason a player picks when reporting (REPORT_REASONS in index.html) -> the violation. */
export const catOfReason = (reason) => (/탈주/.test(reason) ? "leave" : /버그|조작/.test(reason) ? "bug" : /닉네임/.test(reason) ? "nick" : "manner");

const WHAT = { warn: "경고", rename: "기본 닉네임으로 변경", clear: "무혐의", lift: "정지 해제", block: "신고 제한 7일", unblock: "신고 제한 해제" };
const what = (x) => (x.action === "ban" ? `${x.days === "forever" ? "영구 정지" : `${x.days}일 정지`}${x.jobId && x.days !== "forever" ? " (영구 정지 승인 대기)" : ""}` : WHAT[x.action] ?? String(x.action ?? ""));
/** sanctions rows -> as HQ shows them, newest first */
export const sanctionsOf = (rows, all) => rows.map(({ data: x }) => ({ at: ms(x.at), what: what(x), why: x.reason ?? "", cat: catOf(x.cat, all), counted: x.counted !== false && x.action !== "clear" })).sort((a, b) => b.at - a.at);
/** { violation: { prior, step } }: how often within a year, and what is advised now. nickRecord: see nick.js */
export const stepsOf = (sanctions, nickRecord, now, all = VIOLATIONS) => Object.fromEntries(all.map(({ id, ladder }) => {
  const prior = sanctions.filter((x) => x.cat === id && x.counted && now - x.at < COUNTED).length;
  return [id, { prior, step: id === "nick" ? ladder[nickRecord?.count > 0 ? 1 : 0] : ladder[Math.min(prior, ladder.length - 1)] }];
}));
/** bans/{uid} -> { kind, days, until, reason }, or null when it is over */
export function banOf(ban, now) {
  const until = ms(ban?.until);
  if (until <= now) return null;
  if (until > now + 50 * 365 * DAY) return { kind: "permanent", days: null, until: null, reason: ban.reason ?? "" };
  return { kind: "days", days: Math.max(1, Math.round((until - (ms(ban.at) || now)) / DAY)), until, reason: ban.reason ?? "" };
}
