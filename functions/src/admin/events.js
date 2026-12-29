// The game's events (../events.js): which one, from when until when. What each does is fixed in the game.
import { EVENTS, openDays } from "../events.js";
import { addJob, getJob, jobView, keepJob, kind, titleOf, WAIT } from "./jobs.js";
import { no } from "./refuse.js";
import { DAY, dayText, HOUR, isNight, MIN, reasonOf } from "./say.js";

const SLOTS = "config/events", LONG = 14, MOST = 31, MOST_WEEKEND = 93;
const eventOf = (id) => EVENTS.find((e) => e.id === id) ?? no("invalid", "이벤트를 선택해 주세요.");
const endOf = (j) => j.endedAt ?? j.endAt;
/** The last day it is open: one that ends at midnight ends the day before. */
const period = (j) => `${dayText(j.startAt)} ~ ${dayText(j.endAt - 1)}${j.weekend ? ", 주말마다" : ""}`;

kind("event", {
  log: "event", title: (j) => `이벤트 「${eventOf(j.event).name}」 (${period(j)})`,
  async place(w, j) {
    if (j.endAt <= j.startAt) no("expired", "이벤트 기간이 이미 끝났습니다. 거절한 뒤 다시 등록해 주세요.");
    w.set(SLOTS, { ...await w.get(SLOTS), [j.event]: { id: j.id, start: j.startAt, end: j.endAt, weekend: j.weekend } });
  },
  clear: closeSlot,
  view: (j, who, now) => ({
    event: j.event, weekend: j.weekend, endAt: endOf(j), endedEarly: !!j.endedAt, canStop: who.role === "admin" && j.state === "started" && now < endOf(j),
    lines: [["내용", eventOf(j.event).text]],   // the site shows the times itself
  }),
});
async function closeSlot(w, j) {
  const slots = await w.get(SLOTS);
  if (slots?.[j.event]?.id !== j.id) return;
  const { [j.event]: _, ...rest } = slots;
  w.set(SLOTS, rest);
}

/** One of a kind at a time: the one that waits or goes on. */
async function current(w, id) {
  const j = w.state.events?.[id] && await w.get(`hqJobs/${w.state.events[id]}`);
  return j && (["approval", "waiting"].includes(j.state) || (j.state === "started" && w.now < endOf(j))) ? j : null;
}
export async function addEvent(w, req, dry) {
  const e = eventOf(req.kind), t = w.now, whole = Number.isSafeInteger, wanted = req.startAt ?? 0, weekend = req.weekend === true, reasons = [];
  if (!whole(wanted)) no("invalid", "시작 시각을 선택해 주세요.");
  if (wanted && wanted < t) no("invalid", "시작 시각이 이미 지났습니다.");
  if (wanted > t + 90 * DAY) no("invalid", "시작 시각은 90일 이내로 선택해 주세요.");
  const startAt = Math.max(wanted, t + WAIT), { endAt } = req, most = weekend ? MOST_WEEKEND : MOST;
  if (!whole(endAt)) no("invalid", "종료 시각을 선택해 주세요.");
  if (endAt < startAt + HOUR) no("invalid", "종료 시각은 시작보다 1시간 이상 뒤여야 합니다.");
  if (endAt > startAt + most * DAY) no("invalid", `${weekend ? "주말마다 여는 이벤트는" : "이벤트는"} 최대 ${most}일까지 열 수 있습니다.`);
  const days = openDays({ start: startAt, end: endAt, weekend });
  if (!days) no("invalid", "선택한 기간에 토요일이나 일요일이 없습니다.");
  if (e.days && days < e.days) no("invalid", `「${e.name}」은 여는 날이 ${e.days}일 이상이어야 합니다.`);
  if (await current(w, e.id)) no("conflict", "같은 종류의 이벤트가 이미 있습니다. 끝난 뒤에 등록해 주세요.");
  if (e.sale) reasons.push("판매에 영향을 주는 이벤트");
  if (days > LONG) reasons.push(`여는 날 ${LONG}일 초과`);
  if (isNight(startAt) || isNight(t)) reasons.push("심야 시간대 (0시 ~ 8시)");
  const p = { level: 3, needsApproval: reasons.length > 0, approvalReasons: reasons, waitMinutes: WAIT / MIN, startAt, endAt, weekend, days, limits: [], notes: [e.text, `여는 날은 모두 ${days}일입니다.`, "게임에 반영되는 데 최대 30초가 걸립니다."] };
  if (dry) return p;
  const reason = reasonOf(req);
  const j = await addJob(w, { kind: "event", event: e.id, startAt, endAt, weekend, needsApproval: p.needsApproval, approvalReasons: reasons, reason });
  w.state.events = { ...w.state.events, [e.id]: j.id };
  w.log(`${p.needsApproval ? "승인 요청" : "이벤트 등록"}: ${titleOf(j)}`, reason);
  return { job: jobView(j, w.who, w.now) };
}
export async function endEvent(w, req) {
  const j = await getJob(w, req.id, "이벤트를"), reason = reasonOf(req, false);
  if (j.kind !== "event" || !jobView(j, w.who, w.now).canStop) no("conflict", "진행 중인 이벤트가 아닙니다.");
  await closeSlot(w, j);
  keepJob(w, { ...j, endedAt: w.now });
  w.log(`이벤트 종료: ${titleOf(j)}`, reason);
  return {};
}
/** What can be opened, for the form. */
export const EVENT_KINDS = EVENTS.map(({ id, name, text, sale, days }) => ({ id, name, text, needsApproval: !!sale, minDays: days ?? null }));
export const EVENT_LIMITS = { waitMinutes: WAIT / MIN, maxDays: MOST, maxDaysWeekend: MOST_WEEKEND, approvalAfterDays: LONG };
