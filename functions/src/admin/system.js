// Notices, 점검, parts of the game that rest, the oldest app that still works; errors and suspects that were seen.
//   config/notice  { text, until, at, list: [{ id, text, at, until, on }] }  text, until: the newest one that is up, for
//                  pages from before there was a list
//   config/app     see ../switches.js; every change leaves a line in appLog, as the operator tool's do
//   hqAcks/{hash}  { uid, kind, value, at, by }  a suspect somebody has looked at (desk.js)
import { ms } from "../docs.js";
import { HOMES, PARTS, readApp } from "../switches.js";
import { ackPath, errorId } from "./desk.js";
import { no } from "./refuse.js";
import { clock, HOUR, quote, reasonOf, words } from "./say.js";

/* ---------------- notices ---------------- */
const NOTICES = 10;
/** Newest first. The operator tool writes only { text, until, at }: that one is "main". */
export function noticesOf(doc) {
  const list = (Array.isArray(doc?.list) ? doc.list : []).map((n) => ({ id: n.id, text: n.text, at: ms(n.at), until: ms(n.until), on: n.on === true }));
  if (doc?.text && !list.some((n) => n.on && n.text === doc.text)) list.push({ id: "main", text: doc.text, at: ms(doc.at), until: ms(doc.until), on: true });
  return list.filter((n, i) => list.findIndex((x) => x.id === n.id) === i).sort((a, b) => b.at - a.at);
}
function putNotices(w, list) {
  const kept = list.sort((a, b) => b.at - a.at).slice(0, NOTICES), up = kept.find((n) => n.on && n.until > w.now);
  w.set("config/notice", { text: up?.text ?? "", until: new Date(up?.until ?? 0), at: new Date(up?.at ?? w.now), list: kept });
}
const hoursOf = (h) => ([6, 24, 72, 168].includes(h) ? h : no("invalid", "게시 기간을 선택해 주세요."));
export async function addNotice(w, req) {
  const hours = hoursOf(req.hours), text = words(req.text, "공지", 120, true);
  putNotices(w, [{ id: w.newId(), text, at: w.now, until: w.now + hours * HOUR, on: true }, ...noticesOf(await w.get("config/notice"))]);
  w.log("공지 등록", text);
  return {};
}
export async function toggleNotice(w, req) {
  const list = noticesOf(await w.get("config/notice")), n = list.find((x) => x.id === req.id) ?? no("not_found", "공지를 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  n.on = req.on === true;
  if (n.on) Object.assign(n, { until: w.now + hoursOf(req.hours) * HOUR, at: w.now });
  putNotices(w, list);
  w.log(n.on ? "공지 재게시" : "공지 게시 종료", n.text);
  return {};
}

/* ---------------- config/app ---------------- */
function putApp(w, app, why) {
  w.set("config/app", { ...app, at: new Date(w.now) });
  w.set(`appLog/${w.newId()}`, { by: w.who.uid, at: new Date(w.now), off: app.off, min: app.min, why });
}
export async function setMaintenance(w, req, dry) {
  const on = req.on === true;
  if (dry) return { level: 2, limits: [], notes: [on ? "점검을 시작하면 멀티플레이와 챌린지를 새로 시작할 수 없습니다. 진행 중인 게임과 혼자하기는 계속할 수 있습니다. 종료 예정 시각이 지나도 자동으로 종료되지 않으므로 직접 종료해 주세요." : "점검을 종료하면 제한이 모두 해제됩니다."] };
  const reason = reasonOf(req), until = on ? req.until ?? null : null;
  if (until !== null && !(Number.isSafeInteger(until) && until > w.now)) no("invalid", "종료 예정 시각은 현재보다 이후여야 합니다.");
  const app = readApp(await w.get("config/app"));
  putApp(w, { ...app, maint: on ? { message: words(req.message, "점검 안내", 200, true), until } : null }, reason);
  w.log(on ? `점검 시작${until ? ` (${clock(until)}까지)` : ""}` : "점검 종료", reason);
  return {};
}
const PAID = "새로 사는 것만 막습니다. 이미 결제한 코인의 지급과 환불 처리는 이어집니다.";
export const PART_NOTES = { online: "진행 중인 게임은 끝까지 할 수 있습니다.", shop: PAID, charge: PAID };
export async function setSwitch(w, req, dry) {
  const part = PARTS.find(([id]) => id === req.id) ?? no("not_found", "기능을 찾을 수 없습니다. 화면을 새로고침해 주세요."), [id, name] = part;
  if (typeof req.on !== "boolean") no("invalid", "중지와 재개 중 하나를 선택해 주세요.");
  const app = readApp(await w.get("config/app"));
  if (!app.off[id] === req.on) no("conflict", `이미 ${req.on ? "사용 가능한" : "중지된"} 기능입니다. 화면을 새로고침해 주세요.`);
  if (dry) return { level: 2, limits: [], notes: req.on ? ["유저가 이 기능을 다시 사용할 수 있습니다."] : [PART_NOTES[id] ?? "유저가 이 기능을 사용할 수 없습니다. 다른 기능은 계속 사용할 수 있습니다.", "자동으로 재개되지 않으므로 직접 재개해 주세요."] };
  const reason = reasonOf(req);
  if (req.on) { delete app.off[id]; delete app.say[id]; } else { app.say[id] = words(req.message, "중지 안내", 100, true); app.off[id] = true; }
  putApp(w, app, reason);
  w.log(`기능 ${req.on ? "재개" : "중지"}: ${name}`, reason);
  return {};
}
export const STORES = { ios: "아이폰", android: "안드로이드", web: "웹" };
/** hq/released -> the newest version in a store, or null */
export const latestIn = (released, id) => (Number.isSafeInteger(released?.[id]) && released[id] > 0 ? released[id] : null);
export async function setVersion(w, req, dry) {
  const id = HOMES.find((h) => h === req.platform) ?? no("not_found", "스토어를 찾을 수 없습니다. 화면을 새로고침해 주세요."), name = STORES[id];
  const latest = latestIn(await w.get("hq/released"), id) ?? no("conflict", `아직 출시되지 않았습니다: ${name}`);
  if (dry) return { level: 2, limits: [], notes: [`${name}에서 이보다 낮은 버전을 사용하는 유저에게 업데이트 안내가 표시됩니다. 다른 곳의 최소 버전은 바뀌지 않습니다.`] };
  const text = String(req.version ?? "").trim();
  if (!text) no("invalid", "버전을 입력해 주세요.");
  if (!/^\d{1,6}$/.test(text)) no("invalid", "버전을 3과 같은 숫자로 입력해 주세요.");
  // A version nobody can get yet would lock everybody out.
  if (Number(text) > latest) no("invalid", `${name}에 출시된 최신 버전(${latest})보다 높게 설정할 수 없습니다.`);
  const reason = reasonOf(req), app = readApp(await w.get("config/app")), old = app.min[id];
  app.min[id] = Number(text);
  putApp(w, app, reason);
  w.log(`최소 버전 변경: ${name} ${old || "없음"} → ${Number(text) || "없음"}`, reason);
  return {};
}

/* ---------------- seen ---------------- */
/** Errors are erased when somebody has seen them, as the operator tool does. */
export async function ackError(w, req, dry, rows) {
  const same = rows.filter((r) => errorId(r.data) === req.id);
  if (!same.length) no("not_found", "오류를 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  same.forEach((r) => w.del(`errorLogs/${r.id}`));
  w.log(`오류 확인: ${String(same[0].data.msg || "(내용 없음)").slice(0, 200)}`);
  return {};
}
export async function ackSuspect(w, req, dry, suspects) {
  const x = suspects.find((s) => s.id === req.id) ?? no("not_found", "이상 징후를 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  if (x.state === "ack") no("conflict", "이미 확인한 기록입니다.");
  w.set(ackPath(x), { uid: x.uid, kind: x.kind, value: x.value, at: new Date(w.now), by: w.who.uid });
  w.log(`이상 징후 확인: ${quote(x.nickname)}`, `${x.kind} ${x.value}`, { to: x.uid });
  return {};
}
