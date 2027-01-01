// One thing the admin site does is one transaction: what it changes, its lines in hqLog and the answer that is
// kept for a repeated request are all saved, or none of them.
//   hq/state   { stopped: null | { at, by, reason }, open: [job ids that still wait or go on], season: { id, job },
//                grants: { job: { made, start } } days on which 전체 지급 were made and start,
//                gifts: { job: { made, coin } } the day a 지정 지급 was made and its coins for all its players,
//                used: { action: { day: n } }, raise: { action: { day, n } }, rate: { uid: [times] } }
//   hqOnce/{uid.action.request}  { data } the answer, for a day (TTL)
import { DAY, dayOf, MIN, num } from "./say.js";

export const STATE = "hq/state";
export const SERVER = { uid: "server", name: "서버" };
export const readState = (d) => ({ stopped: null, open: [], season: null, grants: {}, gifts: {}, used: {}, raise: {}, rate: {}, ...d });

/** Reads see what was written before them; everything is really written at the end. */
function pen(t) {
  const kept = new Map(), changed = new Set(), added = [];
  const put = (path, data) => { kept.set(path, data); changed.add(path); };
  return {
    get: async (path) => {
      if (!kept.has(path)) kept.set(path, await t.get(path));
      return kept.get(path);
    },
    set: put, del: (path) => put(path, null),
    /** Only these fields, of a document that nobody reads here. */
    add: (path, data) => { added.push([path, data]); },
    save: () => {
      changed.forEach((path) => (kept.get(path) === null ? t.del(path) : t.set(path, kept.get(path))));
      added.forEach(([path, data]) => t.add(path, data));
    },
  };
}
/** who = { uid, name, kind: of its lines in hqLog } · run(w) -> the answer · dry: nothing is saved */
export const work = (deps, who, run, dry = false) => deps.store.tx(async (t) => {
  const { save, ...p } = pen(t), now = deps.now(), before = await p.get(STATE);
  let lines = 0;
  const w = {
    ...p, deps, now, who, state: structuredClone(readState(before)), newId: () => deps.newId().replaceAll("-", ""),
    /** Lines of one moment keep their order. */
    log: (what, why = "", { by = who, kind = who.kind, at = now, to } = {}) => p.set(`hqLog/${deps.newId()}`, { at: new Date(at + lines++), by: by.uid, name: by.name, kind, what, why, ...(to ? { to } : {}) }),
  };
  const out = await run(w);
  if (dry) return out;
  if (JSON.stringify(w.state) !== JSON.stringify(readState(before))) p.set(STATE, w.state);
  save();
  return out;
});

/* ---------------- how often ---------------- */
const A_MINUTE = 30;
/** false: too many in the last minute. Only what was done is counted. */
export function countRate(w) {
  const last = (w.state.rate[w.who.uid] ?? []).filter((t) => w.now - t < MIN);
  if (last.length >= A_MINUTE) return false;
  w.state.rate[w.who.uid] = [...last, w.now];
  return true;
}
// Much more than usual needs the approver: three times the average of the last 30 days, 100 at least.
const USUAL = { base: 100, times: 3, days: 30, askAt: 0.8 };
export const WATCHED = {
  "ban.set": "정지", "ban.lift": "정지 해제", "warn.send": "경고", "report.block": "신고 제한", "nickname.sanction": "닉네임 제재",
  "wallet.recall": "재화 회수", "item.recall": "꾸미기 아이템 회수", "grant.create": "지급 등록",
};
export const usedOn = (state, action, day) => state.used[action]?.[day] ?? 0;
const usual = (w, action) => Array.from({ length: USUAL.days }, (_, i) => usedOn(w.state, action, dayOf(w.now) - 1 - i)).reduce((a, b) => a + b, 0) / USUAL.days;
const raised = (w, action) => (w.state.raise[action]?.day === dayOf(w.now) ? w.state.raise[action].n : 0);
export const mostToday = (w, action) => Math.max(USUAL.base, Math.ceil(usual(w, action) * USUAL.times)) + raised(w, action);
export const isOver = (w, action) => usedOn(w.state, action, dayOf(w.now)) >= mostToday(w, action);
export const raiseToday = (w, action, n) => { w.state.raise[action] = { day: dayOf(w.now), n: n + raised(w, action) }; };
/** -> true when it is time to ask for more */
export function countUse(w, action) {
  const day = dayOf(w.now), days = Object.entries(w.state.used[action] ?? {}).filter(([d]) => Number(d) >= day - USUAL.days);
  w.state.used[action] = { ...Object.fromEntries(days), [day]: usedOn(w.state, action, day) + 1 };
  return usedOn(w.state, action, day) >= mostToday(w, action) * USUAL.askAt;
}
export const moreOf = (w, action) => {
  const from = mostToday(w, action);
  return { action, from, add: from, usual: Math.round(usual(w, action)), reason: `오늘 ${num(usedOn(w.state, action, dayOf(w.now)))}회 사용`, expiresAt: (dayOf(w.now) + 1) * DAY - 9 * 3600000 };
};
