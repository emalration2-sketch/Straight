// What the admin site can do. Each is one transaction (work.js); what has to be searched for is searched before it.
import { addEvent, endEvent } from "./events.js";
import { createGrant, endGrant, grantBefore, lastSeason, paySeason, recallGrant } from "./grants.js";
import { approveJob, askMore, cancelJob, countWatched, finish, rejectJob, stopOff, stopOn } from "./jobs.js";
import { errorRows, listSuspects } from "./desk.js";
import { no } from "./refuse.js";
import { DAY, MIN } from "./say.js";
import { aboutPlayer, blockReports, clearReport, liftBan, nickname, recallItem, receiptsOf, recallWallet, sendWarning, setBanOf } from "./sanctions.js";
import { ackError, ackSuspect, addNotice, setMaintenance, setSwitch, setVersion, toggleNotice } from "./system.js";
import { countRate, isOver, WATCHED, work } from "./work.js";

// log: the kind of its lines · level: 1 at once, 2 after a look at what it does, 3 with a wait or the approver;
// from 2 on the login must be recent · dry: it can tell beforehand · before(deps, req): what run gets as its last argument
const act = (level, log, run, more) => ({ roles: ["admin"], level, log, run, ...more });
const DRY = { dry: true }, ABOUT = { before: aboutPlayer };
const GOT = { dry: true, before: grantBefore };
const APPROVER = { roles: ["approver"] }, EVEN_STOPPED = { ...APPROVER, whileStopped: true };
export const ACTIONS = {
  "report.clear": act(1, "sanction", clearReport, ABOUT),
  "warn.send": act(1, "sanction", sendWarning, ABOUT),
  "ban.set": act(2, "sanction", setBanOf, { ...DRY, ...ABOUT }),
  "ban.lift": act(2, "sanction", liftBan, DRY),
  "nickname.sanction": act(2, "sanction", nickname, { ...DRY, ...ABOUT }),
  "report.block": act(2, "sanction", blockReports, { ...DRY, ...ABOUT }),
  "suspect.ack": act(1, "sanction", ackSuspect, { before: listSuspects }),
  "wallet.recall": act(2, "grant", recallWallet, DRY),
  "item.recall": act(2, "grant", recallItem, { ...DRY, before: receiptsOf }),
  "grant.create": act(2, "grant", createGrant, DRY),
  "grant.end": act(1, "grant", endGrant, { before: grantBefore }),
  "grant.recall": act(3, "grant", recallGrant, GOT),
  "season.pay": act(3, "grant", paySeason, { ...DRY, before: lastSeason }),
  "event.add": act(2, "event", addEvent, DRY),
  "event.end": act(1, "event", endEvent),
  "error.ack": act(1, "issue", ackError, { before: errorRows }),
  "notice.add": act(1, "system", addNotice),
  "notice.toggle": act(1, "system", toggleNotice),
  "maintenance.set": act(2, "system", setMaintenance, DRY),
  "switch.set": act(2, "system", setSwitch, DRY),
  "version.set": act(2, "system", setVersion, DRY),
  "job.cancel": act(1, "approve", cancelJob),
  "job.approve": act(3, "approve", approveJob, APPROVER),
  "job.reject": act(3, "approve", rejectJob, EVEN_STOPPED),
  "stop.on": act(1, "approve", stopOn, EVEN_STOPPED),   // in a hurry: no new login, no reason asked for, no counting
  "stop.off": act(2, "approve", stopOff, EVEN_STOPPED),
};

const LOGIN = 15 * MIN, TOO_MANY = Symbol();
const stopped = (state, a) => { if (state.stopped && !a.whileStopped) no("stopped", "비상 정지 중에는 변경할 수 없습니다."); };
export async function runAction(deps, who, req, authTime, state) {
  const { action } = req, a = ACTIONS[action], as = { ...who, kind: a.log }, now = deps.now();
  stopped(state, a);
  if (a.level > 1 && !(now - authTime <= LOGIN)) no("reauth", "로그인 후 15분이 지났습니다. 다시 로그인해 주세요.");
  const dry = req.dryRun === true, watched = Object.hasOwn(WATCHED, action);
  if (dry && !a.dry) no("invalid", "미리 보기가 없는 요청입니다.");
  if (req.reqId !== undefined && req.reqId !== null && !/^[\w-]{8,64}$/.test(String(req.reqId))) no("invalid", "요청 번호가 올바르지 않습니다.");
  const found = a.before ? await a.before(deps, req) : undefined;
  if (dry) return work(deps, as, async (w) => {
    const out = await a.run(w, req, true, found);
    return watched && isOver(w, action) ? { ...out, notes: [...(out.notes ?? []), "오늘 사용량이 평소보다 많아 승인 계정의 확인이 필요합니다. 실행하면 승인을 요청합니다."] } : out;
  }, true);
  const once = req.reqId ? `hqOnce/${who.uid}.${action}.${req.reqId}` : null;
  const out = await work(deps, as, async (w) => {
    stopped(w.state, a);
    const done = once && await w.get(once);
    if (done) return JSON.parse(done.data);   // the answer got lost on the way: the same again, done only once
    if (action !== "stop.on" && !countRate(w)) no("rate_limited", "요청이 너무 많습니다. 1분 후 다시 시도해 주세요.");
    if (watched && isOver(w, action)) { await askMore(w, action); return TOO_MANY; }
    const data = await a.run(w, req, false, found);
    if (watched) await countWatched(w, action);
    if (once) w.set(once, { data: JSON.stringify(data), expireAt: now + DAY });
    return data;
  });
  if (out === TOO_MANY) no("limit_surge", "오늘 사용량이 평소보다 많아 승인을 요청했습니다. 승인 계정이 승인하면 계속할 수 있습니다.");
  if (out.job?.id) await finish(deps, out.job.id);
  return out;
}
