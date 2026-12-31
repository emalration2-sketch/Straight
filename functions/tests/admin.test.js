// The admin site's function: who gets an answer, what it says, and that every look is written down.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { adminCall } from "../src/admin/admin.js";
import { REWARDS } from "../src/admin/grants.js";
import { ITEM_NAMES, itemName, rewardIdOf } from "../src/admin/names.js";
import { ACTIONS } from "../src/admin/actions.js";
import { VIOLATIONS } from "../src/admin/rules.js";
import { VIEWS } from "../src/admin/views.js";
import { SETS } from "../src/sets.js";
import { PARTS } from "../src/switches.js";
import { call, DAY, rig, T0 } from "./helpers.js";

const MIN = 60000, html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
function linked() {
  const r = rig();
  r.store.put("hq/link", { on: true });
  r.store.put("hqAccounts/boss", { role: "admin", name: "관리자" });
  r.store.put("hqAccounts/ok", { role: "approver", name: "승인 계정" });
  const ask = (uid, action, more = {}, provider) => adminCall(r.deps, call(uid, { v: 1, action, ...more }, provider));
  return { ...r, ask, code: async (...a) => (await ask(...a)).error?.code ?? "ok", see: async (action, more) => { const out = await ask("boss", action, more); assert.equal(out.ok, true, JSON.stringify(out.error)); return out.data; } };
}
const player = (r, uid, nick, more = {}) => {
  r.store.put(`users/${uid}`, { progress: { straightNickname: nick }, createdAt: T0 - 5 * DAY, ...more });
  r.store.put(`nicknames/${nick.toLowerCase()}`, { uid, nick, at: T0 - 5 * DAY, history: [] });
};
const report = (r, id, from, target, reason, more = {}) => r.store.put(`reports/${id}`, { from, fromNick: `n-${from}`, target, targetNick: `n-${target}`, reason, memo: "", room: "", at: new Date(T0 - DAY), ...more });
const logs = (r) => [...r.store.docs.keys()].filter((p) => p.startsWith("hqLog/")).map(r.store.peek);

test("the link is off until somebody turns it on in the game's own console", async () => {
  const r = linked();
  for (const link of [null, {}, { on: false }, { on: "true" }, { on: 1 }]) {
    if (link) r.store.put("hq/link", link); else r.store.docs.delete("hq/link");
    assert.deepEqual([await r.code("boss", "whoami"), await r.code(undefined, "whoami")], ["unlinked", "unlinked"]);
  }
});
test("who may ask", async () => {
  const r = linked();
  r.store.put("devAccounts/dev@example.com", { role: "dev" });
  r.store.put("hqAccounts/odd", { role: "owner" });
  r.store.put("hqAccounts/proto", { role: "toString" });
  assert.deepEqual([await r.code("boss", "whoami"), await r.code("ok", "whoami"), await r.code(undefined, "whoami")], ["ok", "ok", "unauthenticated"]);
  assert.deepEqual([await r.code("dev", "whoami"), await r.code("odd", "whoami"), await r.code("proto", "whoami")], ["forbidden", "forbidden", "forbidden"], "an operator of the game is nobody here");
  assert.deepEqual([await r.code("boss", "whoami", {}, "apple.com"), await r.code("boss", "whoami", {}, "password"), await r.code("boss", "whoami", {}, "anonymous")], ["forbidden", "forbidden", "forbidden"], "Google only");
  for (const [action, view] of Object.entries(VIEWS)) if (!view.roles.includes("approver")) assert.equal(await r.code("ok", action), "forbidden", action);
  assert.deepEqual(Object.keys(VIEWS).filter((a) => VIEWS[a].roles.includes("approver")), ["whoami", "overview", "todo", "job.list", "audit.list"]);
});
test("odd requests are refused, not a crash", async () => {
  const r = linked(), raw = async (data) => (await adminCall(r.deps, call("boss", data))).error?.code;
  assert.deepEqual([await raw(null), await raw([]), await raw("x"), await raw({ action: "whoami" }), await raw({ v: 2, action: "whoami" })], Array(5).fill("bad_version"));
  assert.deepEqual([await raw({ v: 1 }), await raw({ v: 1, action: {} }), await raw({ v: 1, action: "constructor" }), await raw({ v: 1, action: "__proto__" }), await raw({ v: 1, action: "ban.sett" }), await raw({ v: 1, action: "refund.recall", id: "x" })], Array(6).fill("unknown_action"));
  assert.deepEqual([await r.code("boss", "user.find"), await r.code("boss", "user.find", { query: "  " }), await r.code("boss", "user.find", { query: "x".repeat(200) }), await r.code("boss", "user.find", { query: {} })], Array(4).fill("invalid"));
  for (const query of ["/", "..", "__a__", "a/b", "'", "\uf8ff"]) assert.deepEqual((await r.see("user.find", { query })).users, [], query);
  for (const uid of [undefined, "", "a/b", "../x", {}, "nobody"]) assert.equal(await r.code("boss", "user.get", { uid }), "not_found");
  assert.deepEqual([await r.code("boss", "user.list"), await r.code("boss", "audit.list", { kind: "x" }), await r.code("boss", "audit.list", { before: "../a" }), await r.code("boss", "audit.list", { before: "none" }), await r.code("boss", "audit.list", { query: "x".repeat(31) })], ["invalid", "invalid", "invalid", "not_found", "invalid"]);
  assert.equal(logs(r).length, 0);
  await assert.rejects(adminCall({ ...r.deps, store: { ...r.store, read: async () => { throw new Error("down"); } } }, call("boss", { v: 1, action: "whoami" })), "what isn't a refusal is left to wrap.js");
});
test("whoami: only what works", async () => {
  const r = linked(), me = await r.see("whoami"), other = (await r.ask("ok", "whoami")).data;
  assert.deepEqual([me.audiences, me.features, me.role, me.account, me.app.id, me.serverTime], [["joined", "login", "before"], ["season", "event"], "admin", { name: "관리자" }, "straight", T0]);
  assert.deepEqual([other.can, me.can.filter((a) => other.can.includes(a))], [["job.approve", "job.reject", "stop.on", "stop.off"], []], "nobody both asks and agrees");
  assert.deepEqual([...me.can, ...other.can].sort(), Object.keys(ACTIONS).sort());
  assert.deepEqual(me.rewards.map((x) => [x.id, x.unit, x.all, x.choices?.length ?? 0]), [["coin", "개", { free: 100, max: 300 }, 0], ["member", "일", null, 0], ["rename", "장", null, 0], ["deco", "개", null, 199]]);
  assert.ok(["칭호 「라떼는 말이야」", "테두리 「달밤」", "캐릭터 「밥」"].every((x) => me.rewards[3].choices.includes(x)));
  assert.deepEqual(me.tabs.map((t) => t.id), ["status", "users", "reports", "issues", "suspects", "events", "notice", "audit"], "no sales while payments are off");
  assert.deepEqual([other.tabs.map((t) => t.id), other.userSections, other.features, other.violations, other.rewards], [["status", "audit"], [], [], [], []]);
});
test("every look at a player is written down first, once in five minutes", async () => {
  const r = linked();
  player(r, "u1", "가나다"); player(r, "u2", "라마바");
  await r.see("user.get", { uid: "u1" }); r.tick(4 * MIN); await r.see("user.get", { uid: "u1" });
  assert.deepEqual(logs(r).map((l) => [l.by, l.name, l.kind, l.what, l.to]), [["boss", "관리자", "view", "유저 상세 열람: '가나다'", "u1"]]);
  await r.see("user.get", { uid: "u2" }); r.tick(MIN + 1); await r.see("user.get", { uid: "u1" });
  assert.equal(logs(r).length, 3);
  const broken = { ...r.deps, store: { ...r.store, tx: async () => { throw new Error("full"); } } };
  assert.deepEqual((await adminCall(broken, call("boss", { v: 1, action: "user.get", uid: "u1" }))).error.code, "audit_failed", "no line, no look");
});
test("the log: newest first, 30 a page, by kind and by word", async () => {
  const r = linked();
  for (let i = 0; i < 65; i++) r.store.put(`hqLog/l${String(i).padStart(3, "0")}`, { at: new Date(T0 + i * MIN), by: "boss", name: i % 2 ? "관리자" : "승인 계정", kind: i % 10 ? "view" : "system", what: `일 ${i}`, why: i === 7 ? "까닭" : "" });
  const pages = []; let before;
  for (let more = true; more && pages.length < 9;) { const p = await r.see("audit.list", { before }); pages.push(p.entries.length); before = p.entries.at(-1).id; more = p.more; }
  assert.deepEqual([pages, before], [[30, 30, 5], "l000"]);
  assert.deepEqual((await r.see("audit.list")).entries[0], { id: "l064", at: T0 + 64 * MIN, by: "승인 계정", kind: "view", what: "일 64", why: "" });
  const only = await r.see("audit.list", { kind: "system" });
  assert.deepEqual([only.entries.map((e) => e.what), only.more], [["일 60", "일 50", "일 40", "일 30", "일 20", "일 10", "일 0"], false]);
  assert.deepEqual((await r.see("audit.list", { query: "까닭" })).entries.map((e) => e.id), ["l007"]);
  const half = await r.see("audit.list", { query: "관리자" });
  assert.deepEqual([half.entries.length, half.more, (await r.see("audit.list", { query: "관리자", before: half.entries.at(-1).id })).entries.length], [30, true, 2]);
});
test("finding players: by the beginning of the name or the whole uid", async () => {
  const r = linked(), uid = "A".repeat(28);
  player(r, uid, "Kim Lee"); player(r, "u2", "kimchi"); player(r, "u3", "park");
  r.store.put("nicknames/kimlee", { uid, nick: "Kim Lee", at: T0 }); r.store.docs.delete("nicknames/kim lee");
  r.store.put("nicknames/kimbad", { uid: "", nick: "kimbad", blocked: true });
  r.store.put("presence/u2", { online: true, at: T0 - MIN }); r.store.put("bans/u2", { until: T0 + DAY, at: T0 });
  assert.deepEqual((await r.see("user.find", { query: "KIM" })).users.map((u) => u.nickname).sort(), ["Kim Lee", "kimchi"]);
  assert.deepEqual((await r.see("user.find", { query: "kimch" })).users, [{ uid: "u2", nickname: "kimchi", login: "구글", joinedAt: T0 - 5 * DAY, seenAt: T0 - MIN, online: true, banned: true }]);
  assert.deepEqual((await r.see("user.find", { query: uid })).users.map((u) => u.uid), [uid]);
  assert.deepEqual([(await r.see("user.list", { kind: "banned" })).users.map((u) => u.uid), (await r.see("user.list", { kind: "joined" })).users.length], [["u2"], 3]);
});
test("one player, whole", async () => {
  const r = linked();
  player(r, "u1", "가나다");
  r.store.put("nicknames/가나다", { uid: "u1", nick: "가나다", at: T0, history: [1, 2, 3].map((i) => ({ nick: `옛${i}`, until: T0 - (4 - i) * DAY })) });
  r.store.put("wallets/u1", { coins: 1200, items: ["border:bolt", "avatar:독한놈", "x:new"], membershipUntil: T0 + 2.5 * DAY });
  r.store.put("entitlements/u1", { items: ["border:bolt", "theme:nacre"], membershipUntil: 0 });
  r.store.put("stats/u1", { rec: { games: 1234, wins: 617, ss: { s202612: { games: 20, leaves: 7 } } } });
  r.store.put("levels/u1", { lp: 100 }); r.store.put("seasons/2026-12/players/u1", { bestTurns: 4 });
  r.store.put("bans/u1", { until: T0 + 6 * DAY, at: T0 - DAY, reason: "고의 탈주" });
  r.store.put("nickRecords/u1", { count: 1, free: true });
  r.store.put("suspicious/u1", { nick: "가나다", flags: ["승수가 판수보다 많음"], at: T0 });
  const sanction = (id, cat, action, ago, more = {}) => r.store.put(`sanctions/${id}`, { uid: "u1", cat, action, at: new Date(T0 - ago * DAY), reason: id, ...more });
  sanction("a", "leave", "ban", 1, { days: "7" }); sanction("b", "leave", "warn", 30); sanction("c", "leave", "warn", 400); sanction("d", "spam", "clear", 5); sanction("e", "manner", "warn", 6); sanction("f", "nick", "warn", 7, { nth: 1 }); sanction("g", "cheat", "ban", 500, { days: "forever" });
  for (const from of ["a", "b", "c"]) report(r, from, from, "u1", "고의 탈주");
  for (const i of [1, 2]) report(r, `s${i}`, "u1", `t${i}`, "도배", { status: "done", result: "무혐의" });
  r.store.put("campaigns/c1", { title: "선물", message: "고마워요", rewardKind: "coins", rewardName: "50코인", claimUntil: T0 + DAY }); r.store.put("users/u1/mail/c1", { reward: "coins:50", at: new Date(T0 - 3 * DAY) });
  r.store.put("campaigns/c2", { title: "운영 경고", message: "주의", rewardKind: "notice", rewardName: "경고", keepUntil: T0 + DAY }); r.store.put("users/u1/letters/c2", { at: new Date(T0 - 2 * DAY) });
  r.store.put("users/u1/letters/gone", { at: new Date(T0 - 4 * DAY) });
  const u = await r.see("user.get", { uid: "u1" });
  assert.deepEqual(u.record, [
    { label: "레벨", value: "Lv.3", warn: null }, { label: "플레이 수", value: "1,234회", warn: null }, { label: "승률", value: "50%", warn: null },
    { label: "이번 시즌 탈주율", value: "35% (7/20회)", warn: "30% 이상입니다" }, { label: "이번 시즌 챌린지", value: "4턴", warn: "나올 수 없는 기록입니다" },
  ]);
  assert.equal(u.warnings.length, 5);
  assert.deepEqual(u.wallet.map((w) => [w.id, w.amount]), [["coin", 1200], ["member", 3], ["rename", 1]]);
  assert.deepEqual(u.items.map((i) => i.name), ["테두리 「볼트」", "캐릭터 「독한놈」", "x 「new」", "테마 「자개」"]);
  assert.deepEqual(u.oldNames.map((o) => o.nickname), ["옛3", "옛2", "옛1"]);
  assert.deepEqual(u.ban, { kind: "days", days: 7, until: T0 + 6 * DAY, reason: "고의 탈주" });
  assert.deepEqual(u.sanctions.map((s) => [s.what, s.cat]).slice(0, 5), [["7일 정지", "leave"], ["무혐의", "manner"], ["경고", null], ["경고", "nick"], ["경고", "leave"]]);
  assert.deepEqual([u.steps.leave, u.steps.manner, u.steps.nick, u.steps.cheat], [{ prior: 2, step: 7 }, { prior: 0, step: "warn" }, { prior: 1, step: "reset" }, { prior: 0, step: "permanent" }], "a year back; a cleared one and the old 도배/닉네임 don't count");
  assert.deepEqual([u.reporter, u.nickTicketAt], [{ cleared: 2, blockedUntil: null }, T0 - 7 * DAY]);
  assert.deepEqual(u.mail, [
    { at: T0 - 2 * DAY, subject: "운영 경고", body: "주의", text: "보상 없음", state: "미확인" }, { at: T0 - 3 * DAY, subject: "선물", body: "고마워요", text: "50코인", state: "수령" },
    { at: T0 - 4 * DAY, subject: "삭제된 우편", body: "", text: "보상 없음", state: "기간 만료" },
  ]);
  r.store.put("bans/u1", { until: T0 + 100 * 365 * DAY, at: T0 });
  assert.equal((await r.see("user.get", { uid: "u1" })).ban.kind, "permanent");
  player(r, "empty", "새내기");
  const fresh = await r.see("user.get", { uid: "empty" });
  assert.deepEqual([fresh.warnings, fresh.items, fresh.mail, fresh.sanctions, fresh.ban, fresh.record[2].value], [[], [], [], [], null, "기록 없음"], "somebody who has done nothing yet");
});
test("reports: a card for each player and violation, the waiting ones found however old", async () => {
  const r = linked();
  report(r, "old", "a", "t1", "고의 탈주", { at: new Date(T0 - 90 * DAY), memo: "바로 나가요" }); report(r, "new", "b", "t1", "고의 탈주"); report(r, "nick", "b", "t1", "불편한 닉네임", { at: new Date(T0 - DAY + MIN) });
  for (let i = 0; i < 450; i++) report(r, `d${i}`, i < 3 ? "b" : `f${i}`, "t2", "도배", { status: "done", result: "무혐의", doneAt: new Date(T0 - i * MIN), at: new Date(T0 - i * MIN) });
  const { reports } = await r.see("report.list"), open = reports.filter((x) => x.state === "open");
  assert.deepEqual(open.map((x) => [x.uid, x.category, x.reporters, x.text, x.sameOpen, x.doubtful.map((d) => [d.uid, d.nickname, d.cleared])]), [["t1", "leave", 2, "바로 나가요", 1, [["b", "n-b", 3]]], ["t1", "nick", 1, "내용 없음", 1, [["b", "n-b", 3]]]]);
  assert.deepEqual([reports.length, reports[2].result, reports[2].nickname], [52, "무혐의", "n-t2"]);
  assert.deepEqual((await r.see("todo")).items.map((i) => [i.kind, i.title, i.tab]), [["report", "'n-t1' 신고: 고의 탈주", "reports"], ["report", "'n-t1' 신고: 불편한 닉네임", "reports"]]);
  assert.deepEqual((await r.ask("ok", "todo")).data.items, []);
});
test("errors, suspects and the numbers", async () => {
  const r = linked();
  const error = (id, msg, uid, more = {}) => r.store.put(`errorLogs/${id}`, { msg, uid, nick: `n-${uid}`, screen: "table", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", app: "ios 3", at: new Date(T0 - MIN), ...more });
  for (let i = 0; i < 7; i++) error(`a${i}`, "x is not a function", `u${i % 6}`);
  error("b", "old one", "u1", { at: new Date(T0 - DAY), app: undefined, ua: "" });
  const { errors } = await r.see("error.list");
  assert.deepEqual(errors.map((e) => [e.text, e.count, e.version, e.device, e.users.length, e.src, e.state]), [["x is not a function", 7, "아이폰 3", "아이폰", 5, "app", "new"], ["old one", 1, "버전 모름", "기타", 1, "app", "new"]]);

  r.store.put("suspicious/s1", { nick: "의심", flags: ["승수가 판수보다 많음"], at: T0 });
  r.store.put("seasons/2026-12/players/s2", { name: "빠름", bestTurns: 3, lastDay: "2026-12-26" }); r.store.put("seasons/2026-12/players/s3", { name: "보통", bestTurns: 8, lastDay: "2026-12-26" });
  player(r, "s4", "도망"); r.store.put("stats/s4", { rec: { ss: { s202612: { games: 10, leaves: 3 } } }, at: T0 }); r.store.put("stats/s5", { rec: { ss: { s202612: { games: 30, leaves: 3 } } }, at: T0 });
  for (const from of ["a", "b", "c"]) report(r, from, from, "s6", "도배"); for (const from of ["a", "b"]) report(r, `2${from}`, from, "s7", "도배");
  const { suspects } = await r.see("suspect.list");
  assert.deepEqual(suspects.map((x) => [x.uid, x.nickname, x.kind, x.value]).sort(), [["s1", "의심", "비정상 기록", "1건"], ["s2", "빠름", "비정상 챌린지", "3턴"], ["s4", "도망", "탈주율", "30%"], ["s6", "n-s6", "다수 신고", "3명"]]);

  const today = Date.parse("2026-12-26T00:00:00+09:00");
  for (const [uid, at] of [["p1", T0 - MIN], ["p2", T0 - 6 * MIN], ["p3", today], ["p4", today - 1]]) r.store.put(`presence/${uid}`, { online: true, at: new Date(at) });
  for (const [uid, at] of [["j1", today + 1], ["j2", today - 1], ["j3", today - DAY], ["j4", today - DAY - 1]]) r.store.put(`users/${uid}`, { createdAt: new Date(at) });
  r.store.put("balanceLogs/1", { at: new Date(today) }); r.store.put("daily/2026-12-26/scores/a", {}); r.store.put("daily/2026-12-25/scores/a", {}); r.store.put("daily/2026-12-25/scores/b", {});
  r.store.put("bans/x", { until: new Date(T0 + 1) }); r.store.put("bans/y", { until: new Date(T0 - 1) });
  r.store.put("config/app", { off: { shop: true, nothing: true }, min: { ios: 2 } });
  const o = await r.see("overview");
  assert.deepEqual(o.metrics.map((m) => [m.label, m.value, m.prev]), [
    ["현재 접속자", 1, null], ["오늘 접속자", 3, null], ["오늘 가입자", 1, 2], ["오늘 플레이 수", 1, 0], ["오늘 챌린지", 1, 2], ["신규 오류", 2, null], ["미처리 신고", 2, null], ["신규 이상 징후", 4, null], ["정지 중", 1, null],
  ]);
  assert.deepEqual([o.card, o.paused, o.sales, o.versions[0]], [{ now: 1, today: 3, errors: 2, reports: 2, inquiries: null }, ["상점"], null, { name: "아이폰", min: null }]);
});
test("notices, switches and versions", async () => {
  const r = linked();
  const line = (id, at, off, more = {}) => r.store.put(`appLog/${id}`, { by: "boss", at: new Date(T0 - at * MIN), off, min: {}, why: id, ...more });
  line("first", 90, { shop: true }); line("reopened", 80, {}); line("again", 70, { shop: true }); line("more", 60, { shop: true, line: true }, { by: "someone" });
  r.store.put("config/app", { off: { shop: true, line: true }, min: { ios: 2, android: 0 }, at: T0 });
  r.store.put("config/notice", { text: "안내", at: T0 - DAY, until: T0 - 1 }); r.store.put("hq/released", { ios: 3, android: 2, web: "9" });
  const n = await r.see("notice.get"), of = (id) => n.switches.find((s) => s.id === id);
  assert.deepEqual([n.switches.map((s) => s.id), n.maintenance.on], [PARTS.map(([id]) => id), false]);
  assert.deepEqual([of("shop").on, of("shop").at, of("shop").by, of("shop").why, of("line").by, of("line").why], [false, T0 - 70 * MIN, "관리자", "again", "게임 안 운영자", "more"], "since the last time it was closed");
  assert.deepEqual([of("nick"), html.includes(`REST_LINE = "${of("shop").message}"`)], [{ id: "nick", name: "닉네임 변경", note: null, on: true, message: "", at: null, by: null, why: null }, true]);
  assert.deepEqual(n.versions, [{ id: "ios", name: "아이폰", min: "2", latest: "3" }, { id: "android", name: "안드로이드", min: "", latest: "2" }, { id: "web", name: "웹", min: null, latest: null }]);
  assert.deepEqual(n.notices, [{ id: "main", text: "안내", textEn: null, on: false, at: T0 - DAY, until: T0 - 1 }]);
  r.store.docs.delete("config/app"); r.store.docs.delete("config/notice");
  assert.deepEqual([(await r.see("notice.get")).notices, (await r.see("notice.get")).switches.every((s) => s.on)], [[], true]);
});
test("last season's best three", async () => {
  const r = linked();
  for (const [id, bestTurns, bestMs] of [["a", 9, 50], ["b", 7, 90], ["c", 7, 80], ["d", 12, 1]]) r.store.put(`seasons/2026-11/players/${id}`, { name: id, bestTurns, bestMs });
  const s = await r.see("season.get");
  assert.deepEqual([s.lines, s.records, s.job], [[["1위 'c'", "코인 30개"], ["2위 'b'", "코인 20개"], ["3위 'a'", "코인 10개"]], ["7턴", "7턴", "9턴"], null]);
  r.store.put("seasonRewards/2026-11", { paid: ["c"], at: T0 });
  assert.equal((await r.see("season.get")).job.state, "started");
  assert.deepEqual([await r.see("job.list"), await r.see("inquiry.list")], [{ jobs: [] }, { inquiries: [] }]);
});
test("the same names and numbers as the page", () => {
  // Every item of the collection but the ones everybody starts with can be given, by a name of its own.
  const page = {}, letter = {}, first = (list) => JSON.parse(new RegExp(`var UNLOCK_STARTER_${list} = (\\[.*?\\]);`).exec(html)[1]);
  const starters = { avatar: first("AVATARS"), pattern: first("PATTERNS"), border: first("BORDERS"), theme: ["midnight"], title: [], cheer: [] };
  for (const [kind, list] of [["avatar", "CHARACTERS"], ["pattern", "CARD_BACK_PRESETS"], ["border", "BORDER_PRESETS"], ["title", "TITLE_PRESETS"], ["theme", "CARD_THEMES"], ["cheer", "CHEERS"]]) {
    const from = html.indexOf(`var ${list} = [`);
    for (const l of html.slice(from, html.indexOf("\n];", from)).split("\n")) {
      const name = /\bname:"([^"]+)"/.exec(l)?.[1], id = /\bid:"([^"]+)"/.exec(l)?.[1] ?? name;
      if (!name || starters[kind].includes(id)) continue;
      page[`${kind}:${id}`] = name; letter[`${kind}:${id}`] = `${kind}:${kind === "avatar" ? name : id}`;   // rewardItems in index.html
    }
  }
  assert.deepEqual(ITEM_NAMES, page);
  assert.deepEqual(Object.fromEntries(Object.keys(page).map((k) => [k, rewardIdOf(k)])), letter, "what a letter calls them");
  const { choices } = REWARDS.find((x) => x.id === "deco");
  assert.deepEqual([[...choices].sort(), new Set(choices).size], [Object.keys(page).map(itemName).sort(), choices.length]);
  assert.ok(choices.every((c) => /^(캐릭터|패턴|테두리|테마|표현|칭호) 「[^」]+」$/.test(c)));
  for (const kind of ["Avatar", "Pattern", "Title", "Border"]) assert.ok(new RegExp(`function is${kind}Unlocked[\\s\\S]{0,330}"mail:${kind.toLowerCase()}:"`).test(html), kind);
  for (const [name, kind] of [["isThemeOwned", "theme"], ["isCheerUnlocked", "cheer"]]) assert.ok(new RegExp(`function ${name}[\\s\\S]{0,170}hasMailUnlock\\("${kind}"`).test(html), kind);
  for (const key of SETS.flatMap((s) => s.parts)) assert.ok(ITEM_NAMES[key], key);
  assert.deepEqual([itemName("title:founder"), itemName("x:new")], ["칭호 「라떼는 말이야」", "x 「new」"]);
  const steps = /var SANCTION_STEPS = (\{[\s\S]*?\n\});/.exec(html)[1], mine = Object.fromEntries(VIOLATIONS.map((v) => [v.id === "manner" ? "spam" : v.id, v]));
  for (const [id, v] of Object.entries(new Function(`return ${steps}`)())) assert.deepEqual([id === "nick" ? "불편한 닉네임" : mine[id].name, v.steps ?? mine[id].ladder], [v.name, mine[id].ladder.map((x) => (x === "permanent" ? "forever" : x))], id);
  assert.ok(html.includes("CHALLENGE_REWARDS = [30, 20, 10]") && html.includes("CHALLENGE_MIN_TURNS = 5;"));
});
