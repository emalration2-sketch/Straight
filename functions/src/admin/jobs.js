// What doesn't happen at once: it waits for the approver, for its time, or goes on for a while.
//   hqJobs/{id} { kind, state, createdAt, by, byName, reason, needsApproval, approvalReasons, startAt, expiresAt, … }
//     state  approval -> waiting -> started · expired, rejected, canceled, stopped: it never started
// Nobody wakes this server up. Letters and events are therefore written, with the time they start, as soon as
// nothing but time is missing, and taken away again if they are called off; the rest is caught up with whenever
// the admin site asks for anything.
import { no } from "./refuse.js";
import { dayOf, HOUR, isId, MIN, num, reasonOf } from "./say.js";
import { countUse, moreOf, raiseToday, readState, SERVER, STATE, usedOn, WATCHED, work } from "./work.js";

export const WAIT = 30 * MIN, PENDING = 24 * HOUR;
const jobPath = (id) => `hqJobs/${id}`;
export const PEND = ["approval", "waiting"], LIVE = [...PEND, "started"];
// kind -> { log: of its lines, quiet: its approval says it all, title(j), view(j, who, now): what more there is to show,
//   place(w, j): only time is missing · clear(w, j): it never starts, whether it was placed or not · rejected(w, j, reason)
//   start(w, j) · step(deps, j): the next part of one that goes on for a while (busy): from its start on (long), or
//   from place or clear on, if they answer { busy: true, … } }
const KINDS = {};
export const kind = (id, what) => { KINDS[id] = what; };
export const titleOf = (j) => KINDS[j.kind].title(j);
const by = (j) => ({ by: SERVER, kind: KINDS[j.kind].log });

const put = (w, j) => w.set(jobPath(j.id), j);
export const getJob = async (w, id, label = "요청을") => (isId(id) && await w.get(jobPath(id))) || no("not_found", `${label} 찾을 수 없습니다. 화면을 새로고침해 주세요.`);
export const openJobs = async (w) => (await Promise.all(w.state.open.map((id) => w.get(jobPath(id))))).filter(Boolean);

async function begin(w, j, at) {
  const next = { ...j, state: "started", startAt: at, busy: j.busy || !!KINDS[j.kind].long };
  put(w, next);
  if (!next.busy) w.state.open = w.state.open.filter((id) => id !== j.id);
  await KINDS[j.kind].start?.(w, next);
  if (!KINDS[j.kind].quiet) w.log(`시작: ${titleOf(j)}`, j.reason, { ...by(j), at });
  return next;
}
/** Nothing but time is missing any more. */
async function ready(w, j) {
  const waiting = { ...j, state: "waiting", startAt: Math.max(j.startAt, w.now) }, next = { ...waiting, ...await KINDS[j.kind].place?.(w, waiting) };
  put(w, next);
  return next.startAt <= w.now ? begin(w, next, w.now) : next;
}
export async function addJob(w, draft) {
  const j = {
    id: w.newId(), state: "approval", createdAt: w.now, by: w.who.uid, byName: w.who.name, approvedBy: null, endNote: null, busy: false, ...draft,
    expiresAt: draft.needsApproval ? draft.expiresAt ?? w.now + PENDING : null,
  };
  w.state.open = [...w.state.open, j.id];
  if (!j.needsApproval) return ready(w, j);
  put(w, j);
  return j;
}
/** It never starts. */
export async function callOff(w, j, state, endNote = null) {
  return keepJob(w, { ...j, state, endNote, busy: false, ...await KINDS[j.kind].clear?.(w, j) });
}
export const keepJob = (w, j) => { put(w, j); if (!j.busy && !PEND.includes(j.state)) w.state.open = w.state.open.filter((id) => id !== j.id); return j; };

/** Everything that is due -> hq/state as it is now */
export async function tick(deps) {
  const state = readState(await deps.store.read(STATE)), now = deps.now();
  if (!state.open.length) return state;
  const jobs = (await deps.store.many(state.open.map(jobPath))).filter(Boolean);
  const over = (j, t) => j.state === "approval" && t >= j.expiresAt, due = (j, t, stopped) => j.state === "waiting" && t >= j.startAt && !stopped;
  if (jobs.some((j) => over(j, now) || due(j, now, state.stopped))) await work(deps, SERVER, async (w) => {
    for (const j of await openJobs(w)) {
      if (over(j, w.now)) {
        await callOff(w, j, "expired");
        w.log(`승인 기한 만료: ${titleOf(j)}`, j.kind === "more" ? "당일 안에 승인되지 않음" : `24시간 안에 승인되지 않음${j.kind === "ban" ? ". 30일 정지는 유지" : ""}`, { ...by(j), at: j.expiresAt });
      } else if (due(j, w.now, w.state.stopped)) await begin(w, j, j.startAt);
    }
  });
  const going = state.stopped ? null : jobs.find((j) => j.busy);
  if (going) await goOn(deps, going);
  return readState(await deps.store.read(STATE));
}
/** -> did it work? */
async function goOn(deps, j) {
  try {
    await KINDS[j.kind].step(deps, j);
    return true;
  } catch (err) {
    console.error("[admin step]", j.id, err?.code ?? err?.name, err?.message);   // the next request tries again; the site itself must go on
    return false;
  }
}
const AT_ONCE = 20000;
/** One that is already busy when it was asked for: as much of it as possible while somebody is there. */
export async function finish(deps, id) {
  const until = deps.now() + AT_ONCE, next = () => deps.store.read(jobPath(id));
  for (let j = await next(); j?.busy && deps.now() < until; j = await next()) if (!await goOn(deps, j)) return;
}
/** What waits must not start -> what was called off. A letter or an event whose time has come is already out,
 *  whether anybody was here to see it or not: that one has begun. */
async function endWaiting(w, stays = () => false) {
  const gone = [];
  for (const j of await openJobs(w)) {
    if (!PEND.includes(j.state) || stays(j)) continue;
    if (j.state === "waiting" && j.startAt <= w.now && KINDS[j.kind].place) await begin(w, j, j.startAt);
    else gone.push(await callOff(w, j, "stopped"));
  }
  return gone;
}
/** The link was cut. */
export async function stopWaiting(deps) {
  if (!readState(await deps.store.read(STATE)).open.length) return;
  await work(deps, SERVER, async (w) => (await endWaiting(w)).forEach((j) => w.log(`본부 연결 차단으로 취소: ${titleOf(j)}`, "", by(j))));
}

/* ---------------- as the admin site shows them ---------------- */
export function jobView(j, who, now) {
  return {
    id: j.id, kind: j.kind, title: titleOf(j), state: j.state, createdAt: j.createdAt, startAt: j.startAt ?? null, expiresAt: j.state === "approval" ? j.expiresAt : null,
    reason: j.reason, by: j.byName, needsApproval: j.needsApproval, approvalReasons: j.approvalReasons, approvedBy: j.approvedBy, endNote: j.endNote,
    interim: j.kind === "ban", waitMinutes: WAIT / MIN, selfMade: j.by === who.uid,
    canCancel: who.role === "admin" && j.kind !== "more" && PEND.includes(j.state), canDecide: who.role === "approver" && j.state === "approval",
    ...KINDS[j.kind].view?.(j, who, now),
  };
}
/** The last hundred, newest first. */
export const recentJobs = async (deps) => (await deps.store.rows("hqJobs", { order: "createdAt", desc: true, limit: 100 })).map((r) => r.data);
/** The ones that wait, for 현황. */
export async function waitingItems(deps) {
  const { open } = readState(await deps.store.read(STATE)), jobs = (await deps.store.many(open.map(jobPath))).filter((j) => j && PEND.includes(j.state));
  return jobs.map((j) => ({
    kind: j.state, title: titleOf(j), at: j.createdAt, until: j.state === "approval" ? j.expiresAt : j.startAt, tab: j.kind === "more" ? "audit" : j.uid ? "users" : "events", uid: j.uid ?? null,
  }));
}

/* ---------------- what people decide ---------------- */
async function undecided(w, req) {
  const j = await getJob(w, req.id);
  if (j.state === "expired") no("expired", "24시간이 지나 만료된 요청입니다.");
  if (j.state !== "approval") no("conflict", "이미 처리한 요청입니다.");
  return j;
}
const shown = (w, j) => ({ job: jobView(j, w.who, w.now) });
export async function cancelJob(w, req) {
  const j = await getJob(w, req.id), reason = reasonOf(req, false);
  if (!PEND.includes(j.state)) no("conflict", "이미 시작했거나 종료된 요청입니다.");
  if (j.kind === "more") no("conflict", "취소할 수 없는 요청입니다.");
  await callOff(w, j, "canceled");
  w.log(`요청 취소: ${titleOf(j)}`, reason, { kind: KINDS[j.kind].log });
  return {};
}
export async function approveJob(w, req) {
  const j = await undecided(w, req);
  if (j.by === w.who.uid) no("self_approval", "직접 요청한 건은 승인할 수 없습니다.");
  w.log(`승인: ${titleOf(j)}`, j.reason);
  return shown(w, await ready(w, { ...j, approvedBy: w.who.name }));
}
export async function rejectJob(w, req) {
  const j = await undecided(w, req), reason = reasonOf(req);
  const next = await callOff(w, j, "rejected", reason);
  await KINDS[j.kind].rejected?.(w, j, reason);
  w.log(`거절: ${titleOf(j)}${j.kind === "ban" ? " (정지 해제)" : ""}`, reason);
  return shown(w, next);
}
export async function stopOn(w, req) {
  if (w.state.stopped) no("conflict", "이미 비상 정지 중입니다.");
  const reason = reasonOf(req, false), gone = await endWaiting(w, (j) => j.kind === "ban");
  w.state.stopped = { at: w.now, by: w.who.name, reason };
  w.log(`비상 정지: 시작 전인 요청 ${gone.length}건 취소`, reason);
  return { canceled: gone.length };
}
export async function stopOff(w, req) {
  if (!w.state.stopped) no("conflict", "비상 정지 중이 아닙니다.");
  const reason = reasonOf(req);
  w.state.stopped = null;
  w.log("비상 정지 해제", reason);
  return {};
}

/* ---------------- more than usual ---------------- */
kind("more", {
  log: "approve", quiet: true, title: (j) => `오늘 「${WATCHED[j.action]}」 ${num(j.add)}회 추가 사용`,
  start: (w, j) => raiseToday(w, j.action, j.add),
  view: (j) => ({ lines: [["오늘 사용", `${num(j.used)}회`], ["최근 30일 하루 평균", `${num(j.usual)}회`], ["현재 기준", `${num(j.from)}회`], ["승인 후 오늘 기준", `${num(j.from + j.add)}회`]] }),
});
export async function askMore(w, action) {
  if ((await openJobs(w)).some((j) => j.kind === "more" && j.action === action)) return;
  const used = usedOn(w.state, action, dayOf(w.now));
  const j = await addJob(w, { kind: "more", used, startAt: w.now, needsApproval: true, approvalReasons: ["평소보다 많은 사용"], ...moreOf(w, action) });
  w.log(`승인 요청: ${titleOf(j)}`, j.reason);
}
export const countWatched = async (w, action) => { if (countUse(w, action)) await askMore(w, action); };
