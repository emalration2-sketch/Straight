// What the admin site changes: grants, sanctions, notices, switches, events, the approver, 비상 정지.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ACTIONS } from "../src/admin/actions.js";
import { adminCall } from "../src/admin/admin.js";
import { nickChangeCall } from "../src/nick.js";
import { shopCall } from "../src/shop.js";
import { call, DAY, reason, rig, T0 } from "./helpers.js";

const MIN = 60000, HOUR = 60 * MIN, WHY = { reason: "까닭" };
function site() {
  const r = rig();
  r.store.put("hq/link", { on: true });
  r.store.put("hqAccounts/boss", { role: "admin", name: "관리자" });
  r.store.put("hqAccounts/ok", { role: "approver", name: "승인 계정" });
  const ask = (uid, action, more = {}, loginAt = r.now()) => adminCall(r.deps, call(uid, { v: 1, action, ...more }, "google.com", loginAt));
  const as = (uid) => async (action, more) => { const out = await ask(uid, action, more); assert.equal(out.ok, true, `${action}: ${JSON.stringify(out.error)}`); return out.data; };
  const docs = (col) => [...r.store.docs.keys()].filter((p) => p.startsWith(col + "/") && !p.slice(col.length + 1).includes("/")).map((p) => ({ id: p.slice(col.length + 1), ...r.store.peek(p) }));
  return {
    ...r, ask, boss: as("boss"), ok: as("ok"), docs, peek: r.store.peek, put: r.store.put,
    no: async (uid, action, more, loginAt) => (await ask(uid, action, more, loginAt)).error?.code ?? "ok",
    lines: () => docs("hqLog").sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)).map((l) => `${l.name}/${l.kind}: ${l.what}`),
  };
}
const player = (r, uid, nick, wallet) => {
  r.store.put(`users/${uid}`, { progress: { straightNickname: nick }, createdAt: new Date(T0 - 5 * DAY) });
  r.store.put(`nicknames/${nick.toLowerCase()}`, { uid, nick, at: new Date(T0 - 5 * DAY), history: [] });
  if (wallet) r.store.put(`wallets/${uid}`, { coins: 0, items: [], membershipUntil: 0, attendDay: 0, streak: 0, ...wallet });
};
const report = (r, id, from, target, why) => r.store.put(`reports/${id}`, { from, fromNick: `n-${from}`, target, targetNick: target.toUpperCase(), reason: why, memo: "", room: "", at: new Date(T0 - DAY) });
const toAll = (items, more) => ({ target: "all", items, days: 7, subject: "선물", body: "고마워요", ...WHY, ...more });
const coins = (amount) => [{ id: "coin", amount }];

/* ---------------- before anything is done ---------------- */
test("who may do what: the roles, a recent login, one dry run for each that has one", async () => {
  const r = site();
  for (const [action, a] of Object.entries(ACTIONS)) {
    const mine = a.roles[0] === "admin" ? "boss" : "ok", other = mine === "boss" ? "ok" : "boss";
    assert.equal(await r.no(other, action), "forbidden", action);
    if (a.level > 1) assert.equal(await r.no(mine, action, {}, T0 - 15 * MIN - 1), "reauth", action);
    if (a.level > 1) assert.equal(await r.no(mine, action, {}, undefined), await r.no(mine, action, {}), action);
    if (!a.dry) assert.equal(await r.no(mine, action, { dryRun: true }), "invalid", action);
    assert.notEqual(await r.no(mine, action, { reqId: "short" }), "ok", action);
  }
  assert.deepEqual([r.lines().filter((l) => !l.includes("비상")), r.docs("hqJobs")], [[], []], "empty requests do nothing");
  assert.equal((await adminCall(r.deps, { ...call("boss", { v: 1, action: "grant.create" }), authTime: undefined })).error.code, "reauth", "a login nobody knows the time of");
});
test("odd words and values are refused with a sentence", async () => {
  const r = site();
  player(r, "u1", "U1", { coins: 5 });
  const bad = {
    "grant.create": [{}, toAll([]), toAll([{ id: "gold", amount: 1 }]), toAll(coins(0)), toAll(coins(1.5)), toAll(coins("5")), toAll(coins(5), { days: 2 }), toAll(coins(5), { subject: " " }), toAll(coins(5), { subject: "가".repeat(31) }),
      toAll(coins(5), { body: "https://bad.example.com" }), toAll(coins(5), { target: "some" }), toAll(coins(5), { startAt: T0 - 1 }), toAll(coins(5), { startAt: "x" }), toAll(coins(5), { audience: "newToo" }), toAll([{ id: "deco", amount: 1, choice: "x" }]),
      toAll(coins(5), { target: "users", uids: [] }), toAll(coins(5), { target: "users", uids: Array.from({ length: 21 }, (_, i) => `x${i}`) }), toAll(coins(5), { audience: "before", before: T0 + 1 }), toAll(coins(5), { audience: "login", loginFrom: T0 - 79 * DAY, loginTo: T0 }), toAll(coins(5), { audience: "login", loginFrom: T0 - 9 * DAY, loginTo: T0 - DAY }), toAll(coins(5), { audience: "login", loginFrom: T0, loginTo: T0 + 30 * DAY })],
    "notice.add": [{ text: "", hours: 6 }, { text: "안내", hours: 5 }, { text: "가".repeat(121), hours: 6 }, { text: "bit.ly 로 오세요", hours: 6 }],
    "event.add": [{}, { kind: "mission" }, { kind: "x", endAt: T0 + DAY }, { kind: "mission", endAt: T0 + HOUR }, { kind: "mission", endAt: T0 + 40 * DAY }, { kind: "stamp", endAt: T0 + 3 * DAY }, { kind: "stamp", endAt: T0 + 20 * DAY, weekend: true }, { kind: "mission", startAt: T0 + 2 * DAY, endAt: T0 + 3 * DAY, weekend: true, ...WHY }],
    "wallet.recall": [{ uid: "u1", id: "coin", amount: 0, ...WHY }, { uid: "u1", id: "gem", amount: 1, ...WHY }], "ban.set": [{ uid: "u1", days: 3, ...WHY }], "warn.send": [{ uid: "u1" }, { uid: "u1", category: "nick" }, { uid: "u1", category: "x" }],
    "maintenance.set": [{ on: true, message: "", ...WHY }, { on: true, message: "점검", until: T0, ...WHY }], "switch.set": [{ id: "shop", ...WHY }],
  };
  for (const [action, list] of Object.entries(bad)) for (const req of list) assert.equal(await r.no("boss", action, req), "invalid", `${action} ${JSON.stringify(req)}`);
  assert.deepEqual([await r.no("boss", "grant.create", toAll(coins(301))), await r.no("boss", "wallet.recall", { uid: "u1", id: "coin", amount: 6, ...WHY }), await r.no("boss", "grant.create", toAll(coins(200).concat(coins(200))))], Array(3).fill("limit_amount"));
  assert.deepEqual([await r.no("boss", "ban.set", { uid: "zz", days: 1, ...WHY }), await r.no("boss", "switch.set", { id: "solo", on: false, ...WHY }), await r.no("boss", "job.cancel", { id: "../x" }), await r.no("boss", "grant.end", {}), await r.no("boss", "report.clear", {}), await r.no("boss", "report.clear", { id: {} })], Array(6).fill("not_found"));
  assert.deepEqual([await r.no("boss", "grant.create", toAll(coins(5), { reason: "" })), await r.no("boss", "ban.set", { uid: "u1", days: 1 })], ["reason_required", "reason_required"]);
  assert.deepEqual([r.docs("hqLog"), r.docs("campaigns"), r.docs("bans")], [[], [], []]);
});
test("asked twice is done once; thirty a minute; much more than usual needs the approver", async () => {
  const r = site();
  player(r, "u1", "U1");
  const twice = await Promise.all([1, 2].map(() => r.boss("notice.add", { text: "안내", hours: 6, reqId: "abcdefgh-1" })));
  assert.deepEqual([twice, r.docs("hqLog").length], [[{}, {}], 1]);
  for (let i = 0; i < 29; i++) await r.boss("notice.add", { text: `안내 ${i}`, hours: 6 });
  assert.equal(await r.no("boss", "notice.add", { text: "하나 더", hours: 6 }), "rate_limited");
  assert.equal(await r.no("ok", "stop.on"), "ok", "never too late to stop"); r.tick(MIN); await r.ok("stop.off", WHY);

  const warn = () => r.no("boss", "warn.send", { uid: "u1", category: "manner" });
  const day = Math.floor((T0 + 9 * HOUR) / DAY);
  r.put("hq/state", { ...r.peek("hq/state"), used: { "warn.send": { [day]: 79, [day - 1]: 30 } } });
  assert.equal(await warn(), "ok");
  const [more] = r.docs("hqJobs");
  assert.deepEqual([more.kind, more.action, more.from, more.add], ["more", "warn.send", 100, 100], "asked for at 80%, before it stops anything");
  r.put("hq/state", { ...r.peek("hq/state"), used: { "warn.send": { [day]: 100 } } });
  assert.equal(await warn(), "limit_surge");
  assert.equal(r.docs("hqJobs").length, 1, "one request is enough");
  assert.deepEqual((await r.ok("job.list")).jobs.map((j) => [j.title, j.canDecide]), [["오늘 「경고」 100회 추가 사용", true]]);
  await r.ok("job.approve", { id: more.id });
  assert.equal(await warn(), "ok");
});

/* ---------------- grants ---------------- */
test("coins for everybody: 30 minutes, then a letter in every mailbox; the second one of the day waits for the approver", async () => {
  const r = site();
  player(r, "u1", "U1"); player(r, "u2", "U2");
  const plan = await r.boss("grant.create", { ...toAll(coins(50)), dryRun: true });
  assert.deepEqual([plan.needsApproval, plan.startAt, plan.recipients, plan.totals, plan.limits[0].left, plan.audienceText], [false, T0 + 30 * MIN, 2, [{ name: "코인", unit: "개", each: 50, total: 100 }], 1, "전체 유저"]);
  assert.deepEqual([r.docs("hqJobs"), r.docs("campaigns")], [[], []], "a dry run leaves nothing");
  const { job } = await r.boss("grant.create", toAll(coins(50)));
  assert.deepEqual([job.state, job.title, job.canCancel, job.canEnd], ["waiting", "전체 유저에게 코인 50개 지급", true, false]);
  const [c] = r.docs("campaigns"), at = (t) => new Date(t).toISOString();
  assert.deepEqual([c.title, c.message, c.cond, c.rewardKind, c.rewardId, c.rewardName, c.rewardCoins, c.start, c.end, c.claimUntil, c.joinedBefore], ["선물", "고마워요", "login", "coins", "coins:50", "50코인", 50, at(T0 + 30 * MIN), at(T0 + 30 * MIN + 7 * DAY), at(T0 + 30 * MIN + 7 * DAY), at(T0 + 30 * MIN)]);
  assert.match(c.id, /^[A-Za-z0-9]{1,40}$/);

  const second = (await r.boss("grant.create", toAll(coins(120).concat({ id: "member", amount: 3 })))).job;
  assert.deepEqual([second.state, second.approvalReasons], ["approval", ["당일 2번째 전체 지급", "1인당 코인 100개 초과", "한도 미설정 보상: 멤버십"]]);
  assert.equal(r.docs("campaigns").length, 1, "nothing is written before the approver agrees");
  assert.deepEqual((await r.boss("todo")).items.map((i) => [i.kind, i.tab]), [["waiting", "events"], ["approval", "events"]]);
  assert.equal((await r.boss("whoami")).limits.grantAll.usedToday, 2);
  r.tick(HOUR);
  assert.equal((await r.ok("job.approve", { id: second.id })).job.state, "started", "its time had come already");
  const letters = r.docs("campaigns").filter((x) => x.job === second.id);
  assert.deepEqual(letters.map((x) => [x.rewardId, x.rewardDays ?? null, x.start]), [["coins:120", null, at(T0 + HOUR)], ["membership:3d", 3, at(T0 + HOUR)]]);
  assert.equal(await r.no("ok", "job.approve", { id: second.id }), "conflict");
  assert.deepEqual(r.lines(), ["관리자/grant: 지급 요청: 전체 유저에게 코인 50개 지급", "관리자/grant: 승인 요청: 전체 유저에게 코인 120개, 멤버십 3일 지급", "서버/grant: 시작: 전체 유저에게 코인 50개 지급",
    "승인 계정/approve: 승인: 전체 유저에게 코인 120개, 멤버십 3일 지급", "서버/grant: 시작: 전체 유저에게 코인 120개, 멤버십 3일 지급"]);
});
test("called off before it starts, stopped after; who took it is counted", async () => {
  const r = site();
  player(r, "u1", "U1"); player(r, "u2", "U2");
  const a = (await r.boss("grant.create", toAll(coins(10)))).job;
  await r.boss("job.cancel", { id: a.id });
  assert.deepEqual([r.docs("campaigns"), await r.no("boss", "job.cancel", { id: a.id }), (await r.boss("whoami")).limits.grantAll.usedToday], [[], "conflict", 0]);
  const b = (await r.boss("grant.create", toAll(coins(10)))).job;
  assert.equal(b.state, "waiting", "a cancelled one doesn't count");
  assert.equal(await r.no("boss", "grant.end", { id: b.id }), "conflict");
  r.tick(31 * MIN);
  const [c] = r.docs("campaigns");
  r.put(`campaigns/${c.id}/entries/u1`, { at: new Date(r.now()), got: new Date(r.now()) }); r.put(`campaigns/${c.id}/entries/u2`, { at: new Date(r.now()) });
  assert.deepEqual((await r.boss("job.list")).jobs.map((j) => [j.state, j.received ?? null]), [["started", 1], ["canceled", 0]]);
  assert.deepEqual(await r.boss("grant.end", { id: b.id }), { received: 1 });
  assert.equal(r.docs("campaigns")[0].claimUntil, new Date(r.now()).toISOString());
  assert.deepEqual((await r.boss("job.list")).jobs.map((j) => [j.endedEarly ?? null, j.canEnd]), [[true, false], [false, false]]);
});
test("coins for certain players: 500 each and 3,000 a day without the approver", async () => {
  const r = site(), uids = ["u1", "u2", "u3", "u4"], left = async () => { const { one } = (await r.boss("whoami")).rewards[0]; return one.day - one.usedToday; };
  uids.forEach((uid) => player(r, uid, uid.toUpperCase()));
  const to = (n, amount, more) => toAll(coins(amount), { target: "users", uids: uids.slice(0, n), ...more }), give = async (...a) => (await r.boss("grant.create", to(...a))).job, plan = (...a) => r.boss("grant.create", { ...to(...a), dryRun: true });
  assert.deepEqual((await r.boss("whoami")).rewards.map((x) => x.one), [{ free: 500, max: 10000, day: 3000, usedToday: 0 }, null, null, null]);

  // One player: at once. Two or more: half an hour later.
  const one = await plan(1, 500), two = await plan(2, 500), more = await plan(1, 501);
  assert.deepEqual([one, two, more].map((p) => [p.level, p.needsApproval, p.waitMinutes, p.startAt - T0]), [[2, false, 0, 0], [3, false, 30, 30 * MIN], [3, true, 30, 30 * MIN]]);
  assert.deepEqual([one.limits, more.approvalReasons], [[{ label: "승인 없이 가능한 코인", left: 3000, max: 3000, unit: "개" }], ["1인당 코인 500개 초과"]]);
  assert.equal(await left(), 3000, "a dry run counts nothing");
  const first = await give(1, 500), [c] = r.docs("campaigns");
  assert.deepEqual([first.state, c.start, !!r.peek(`users/u1/letters/${c.id}`), first.canCancel, first.canEnd, await left()], ["started", new Date(T0).toISOString(), true, false, true, 2500]);
  assert.deepEqual(r.lines(), ["관리자/grant: 지급 요청: 'U1'에게 코인 500개 지급", "서버/grant: 시작: 'U1'에게 코인 500개 지급"]);
  assert.deepEqual([(await give(1, 100, { startAt: T0 + 5 * MIN })).state, (await give(4, 500)).state, await left()], ["waiting", "waiting", 400]);

  // 400 are left for today. What needs the approver counts too, until it is called off, refused or too late.
  const over = await plan(1, 401);
  assert.deepEqual([over.approvalReasons, over.limits[0].left, over.startAt - T0, (await plan(1, 400)).needsApproval], [["지정 유저 코인 하루 합계 3,000개 초과 (이번 지급 포함 3,001개)"], 400, 30 * MIN, false]);
  const big = await give(1, 600), left0 = await left(), late = await give(1, 700);
  assert.deepEqual([big.approvalReasons, left0], [["1인당 코인 500개 초과", "지정 유저 코인 하루 합계 3,000개 초과 (이번 지급 포함 3,200개)"], -200]);
  assert.deepEqual([(await plan(1, 1)).needsApproval, (await plan(1, 1)).limits[0].left], [true, 0]);
  await r.ok("job.reject", { id: big.id, ...WHY }); await r.boss("job.cancel", { id: late.id });
  assert.equal(await left(), 400);
  assert.equal(await r.no("boss", "grant.create", to(1, 10001)), "limit_amount");
  assert.equal((await r.ok("job.approve", { id: (await give(1, 10000)).id })).job.state, "waiting", "the most there is, with the approver");

  // Everybody's grants are counted apart, and tomorrow is a new day.
  assert.deepEqual([(await r.boss("grant.create", toAll(coins(50)))).job.state, (await r.boss("whoami")).limits.grantAll.usedToday, await left()], ["waiting", 1, -9600]);
  r.tick(12 * HOUR);
  assert.deepEqual([await left(), (await give(1, 1)).state, Object.keys(r.peek("hq/state").gifts).length], [3000, "started", 1]);
  const old = await give(1, 900);
  r.tick(6 * HOUR); assert.equal(await left(), 2099);
  r.tick(5 * HOUR); await r.boss("job.cancel", { id: old.id }); assert.equal(await left(), 2999);
  await give(1, 900); await r.ok("stop.on"); assert.equal((await r.boss("whoami")).rewards[0].one.usedToday, 1, "비상 정지 calls off what waits");
});
test("pressed at the same time, the day's coins are not passed", async () => {
  const r = site();
  player(r, "u1", "U1"); player(r, "u2", "U2");
  const give = (uid, amount, reqId) => r.boss("grant.create", toAll(coins(amount), { target: "users", uids: [uid], reqId }));
  for (let i = 0; i < 5; i++) await give("u1", 500);
  const both = await Promise.all([give("u1", 500, "press-0001"), give("u2", 500, "press-0002"), give("u1", 1, "press-0003")]);
  assert.deepEqual(both.map((x) => x.job.state), ["started", "approval", "approval"]);
  const again = await Promise.all([give("u1", 500, "press-0001"), give("u2", 500, "press-0002")]);
  assert.deepEqual([again.map((x) => x.job.id), r.docs("campaigns").length], [both.slice(0, 2).map((x) => x.job.id), 6], "the same press twice");
  assert.equal((await r.boss("whoami")).rewards[0].one.usedToday, 3501);
});
test("other things for certain players: always the approver, letters only they see", async () => {
  const r = site();
  player(r, "u1", "U1"); player(r, "u2", "U2");
  const { job } = await r.boss("grant.create", toAll([{ id: "deco", amount: 1, choice: "캐릭터 「밥」" }, { id: "rename", amount: 1 }], { target: "users", uids: ["u1", "u2", "u1"], startAt: T0 + DAY }));
  assert.deepEqual([job.state, job.title, job.recipients], ["approval", "지정 유저 2명에게 캐릭터 「밥」 1개, 닉네임 변경권 1장 지급", 2]);
  assert.equal(await r.no("boss", "job.approve", { id: job.id }), "forbidden");
  assert.equal((await r.ok("job.approve", { id: job.id })).job.state, "waiting");
  const letters = r.docs("campaigns");
  assert.deepEqual(letters.map((c) => [c.rewardKind, c.rewardId, c.rewardName, c.personal, c.toCount, !!c.keepUntil, !!c.claimUntil]), [["avatar", "avatar:밥", "밥", true, 2, true, false], ["nickchange", "nickchange:1", "닉네임 변경권", true, 2, true, false]]);
  assert.deepEqual(["u1", "u2"].flatMap((u) => letters.map((c) => !!r.peek(`users/${u}/letters/${c.id}`))), [true, true, true, true]);
  assert.equal(await r.no("boss", "grant.create", toAll([{ id: "rename", amount: 2 }], { target: "users", uids: ["u1"] })), "limit_amount");
  await r.boss("job.cancel", { id: job.id });
  assert.deepEqual([r.docs("campaigns"), r.peek(`users/u1/letters/${letters[0].id}`)], [[], null]);
});
test("every item can be given; who has it already is said; taken back from the wallet and the mailbox alike", async () => {
  const r = site(), item = (choice) => ({ id: "deco", amount: 1, choice }), to = (uids, ...choices) => toAll(choices.map(item), { target: "users", uids });
  player(r, "u1", "하나", { items: ["avatar:tiger"] }); player(r, "u2", "둘", {}); player(r, "u3", "셋"); r.put("entitlements/u3", { items: ["theme:nacre"] });
  r.put("users/u2/mail/old1", { reward: "avatar:이거타", at: new Date(T0 - DAY) }); r.put("users/u2/mail/old2", { reward: "coins:5", at: new Date(T0 - DAY) }); r.put("users/u2/mail/old3", { reward: "notice:recalled", at: new Date(T0 - DAY) });
  const notes = async (...a) => (await r.boss("grant.create", { ...to(...a), dryRun: true })).notes;
  assert.deepEqual(await notes(["u1", "u2", "u3"], "캐릭터 「이거타」"), ["'하나' 유저는 이미 보유한 아이템입니다.", "'둘' 유저는 이미 보유한 아이템입니다."]);
  assert.deepEqual(await notes(["u1", "u3"], "캐릭터 「이거타」", "테마 「자개」", "칭호 「초보」"), ["'하나' 유저는 이미 보유한 아이템입니다: 캐릭터 「이거타」", "'셋' 유저는 이미 보유한 아이템입니다: 테마 「자개」", "업적으로 얻는 아이템은 유저가 이미 보유했는지 확인할 수 없습니다."]);
  assert.deepEqual([await notes(["u2"], "패턴 「네온」"), await r.no("boss", "grant.create", to(["u2"], "패턴 「스트라이프」"))], [[], "invalid"], "what everybody has can't be given");

  const { job } = await r.boss("grant.create", to(["u1"], "캐릭터 「이거타」", "패턴 「네온」", "표현 「꽥꽥」", "테마 「갤럭시」"));
  assert.equal(job.state, "approval", "always the approver");
  await r.ok("job.approve", { id: job.id }); r.tick(HOUR); await r.boss("todo");
  const letters = r.docs("campaigns");
  assert.deepEqual(letters.map((c) => [c.rewardKind, c.rewardId, c.rewardName]), [["avatar", "avatar:이거타", "이거타"], ["pattern", "pattern:neon", "네온"], ["cheer", "cheer:duck", "꽥꽥"], ["theme", "theme:galaxy", "갤럭시"]]);
  letters.forEach((c) => r.put(`users/u1/mail/${c.id}`, { reward: c.rewardId, at: new Date(r.now()) }));
  const items = async () => (await r.boss("user.get", { uid: "u1" })).items;
  assert.deepEqual(await items(), [{ id: "avatar:tiger", name: "캐릭터 「이거타」" }, { id: "cheer:duck", name: "표현 「꽥꽥」" }, { id: "pattern:neon", name: "패턴 「네온」" }, { id: "theme:galaxy", name: "테마 「갤럭시」" }]);
  await r.boss("item.recall", { uid: "u1", itemId: "avatar:tiger", ...WHY });
  await r.boss("item.recall", { uid: "u1", itemId: "pattern:neon", ...WHY });
  assert.deepEqual([(await items()).map((i) => i.id), r.peek("wallets/u1").items, r.peek(`users/u1/mail/${letters[0].id}`).reward, r.lines().at(-1)], [["cheer:duck", "theme:galaxy"], [], "notice:recalled", "관리자/grant: 꾸미기 아이템 회수: '하나' 패턴 「네온」"]);
  assert.deepEqual([await r.no("boss", "item.recall", { uid: "u1", itemId: "pattern:neon", ...WHY }), await r.no("boss", "item.recall", { uid: "u2", itemId: "coins:5", ...WHY }), await r.no("boss", "item.recall", { uid: "u1/x", itemId: "a", ...WHY })], ["not_found", "not_found", "not_found"]);
});
test("the days somebody has to be there, and accounts from before a time", async () => {
  const r = site();
  player(r, "u1", "U1"); player(r, "u2", "U2"); r.put("users/u3", { createdAt: new Date(T0 - MIN) }); r.put("users/u4", {});
  const day0 = Date.parse("2026-12-26T00:00:00+09:00");
  const { job } = await r.boss("grant.create", toAll(coins(5), { audience: "login", loginFrom: T0 + DAY, loginTo: T0 + 2 * DAY }));
  const [c] = r.docs("campaigns");
  assert.deepEqual([job.audience, c.start, c.end, "joinedBefore" in c], ["12월 27일 ~ 12월 28일에 접속한 유저", new Date(day0 + DAY).toISOString(), new Date(day0 + 3 * DAY).toISOString(), false]);
  await r.boss("job.cancel", { id: job.id });
  const before = await r.boss("grant.create", { ...toAll(coins(5), { audience: "before", before: T0 - DAY }), dryRun: true });
  assert.deepEqual([before.recipients, before.audienceText], [3, "12월 25일 오후 12:00 이전에 가입한 유저"], "an old account has no date");
  const late = (await r.boss("grant.create", toAll(coins(200), { audience: "login", loginFrom: T0, loginTo: T0 }))).job;
  r.tick(13 * HOUR);
  assert.equal(await r.no("ok", "job.approve", { id: late.id }), "conflict", "those days are over");
  await r.ok("job.reject", { id: late.id, ...WHY });
  assert.deepEqual((await r.boss("job.list")).jobs.filter((j) => j.id === late.id).map((j) => [j.state, j.endNote]), [["rejected", "까닭"]]);
});
test("everybody who was there since a day that is over: listed at once, a page at a time", async () => {
  const r = site(), since = T0 - 20 * DAY, n = 450, uid = (i) => `p${String(i).padStart(3, "0")}`, was = (id, at) => r.put(`presence/${id}`, { online: false, at: new Date(at) });
  const day0 = Date.parse("2026-12-26T00:00:00+09:00"), entries = (id) => [...r.store.docs.keys()].filter((p) => p.startsWith(`campaigns/${id}/entries/`)).length;
  for (let i = 0; i < n; i++) was(uid(i), day0 - 20 * DAY + i * 1000);
  was("early", day0 - 20 * DAY - 1); r.put("users/never", {});
  const ask = { ...toAll(coins(5).concat({ id: "coin", amount: 5 }, { id: "rename", amount: 1 })), audience: "login", loginFrom: since, loginTo: T0 }, limits = (await r.boss("whoami")).limits;
  assert.deepEqual([limits.loginDays, limits.loginEndDays], [79, 1], "since the day the last visits are known");
  const plan = await r.boss("grant.create", { ...ask, dryRun: true });
  assert.deepEqual([plan.recipients, plan.audienceText, plan.notes], [n, "12월 6일 ~ 12월 26일에 접속한 유저", ["인원과 총수량은 시작일부터 지금까지 접속한 유저 기준입니다. 종료일까지 늘어날 수 있습니다.", "12월 26일 안에 승인되지 않으면 지급할 수 없습니다."]]);
  const { job } = await r.boss("grant.create", ask);
  assert.deepEqual([job.state, r.docs("campaigns")], ["approval", []]);
  r.tick(HOUR); was("early", r.now() - MIN);   // back while it waited for the approver
  await r.ok("job.approve", { id: job.id });
  const [a, b] = r.docs("campaigns");
  assert.deepEqual([a.enterFrom, a.start, a.end, a.claimUntil, "joinedBefore" in a], [new Date(T0 + HOUR), new Date(T0 + HOUR), new Date(day0 + DAY), new Date(T0 + HOUR + 7 * DAY), false].map((v) => v.toISOString?.() ?? v));
  assert.deepEqual([entries(a.id), entries(b.id), r.peek(`campaigns/${a.id}/entries/${uid(7)}`).at, r.peek(`campaigns/${a.id}/entries/never`)], [n + 1, n + 1, new Date(T0 + HOUR).toISOString(), null]);
  const kept = () => r.peek(`hqJobs/${job.id}`);
  assert.deepEqual([kept().state, kept().busy, r.peek("hq/state").open], ["started", false, []]);

  // a page that is done again takes nothing away from who has the reward already
  const got = new Date(r.now()).toISOString();
  r.put(`campaigns/${a.id}/entries/${uid(0)}`, { at: got, got });
  r.put(`hqJobs/${job.id}`, { ...kept(), busy: true, list: { n: 0, after: null } }); r.put("hq/state", { ...r.peek("hq/state"), open: [job.id] });
  for (let i = 0; i < 4; i++) await r.boss("todo");
  assert.deepEqual([r.peek(`campaigns/${a.id}/entries/${uid(0)}`).got, kept().busy, kept().list.n, r.peek("hq/state").open], [got, false, n + 1, []]);
  const shown = (await r.boss("job.list")).jobs[0];
  assert.deepEqual([shown.received, shown.canEnd, shown.canRecall], [1, true, true]);
  // ended or taken back while the list isn't done: it stays as it is
  r.put(`hqJobs/${job.id}`, { ...kept(), busy: true, list: { n: 0, after: null } }); r.put("hq/state", { ...r.peek("hq/state"), open: [job.id] });
  await r.boss("grant.end", { id: job.id });
  assert.deepEqual([kept().busy, r.peek("hq/state").open, r.peek(`campaigns/${a.id}`).claimUntil], [false, [], new Date(r.now()).toISOString()]);
});
test("a list that is called off leaves nothing behind", async () => {
  const r = site(), n = 900, entries = () => [...r.store.docs.keys()].filter((p) => p.includes("/entries/")).length;
  for (let i = 0; i < n; i++) r.put(`presence/p${i}`, { at: new Date(T0 - DAY + i) });
  const make = async () => (await r.boss("grant.create", { ...toAll(coins(5)), audience: "login", loginFrom: T0 - DAY, loginTo: T0 + DAY })).job;
  const one = await make(), [c] = r.docs("campaigns");
  assert.deepEqual([one.state, c.enterFrom, c.start, entries()], ["waiting", new Date(T0).toISOString(), new Date(T0 + 30 * MIN).toISOString(), n], "written now, open in half an hour");
  await r.boss("job.cancel", { id: one.id });
  assert.deepEqual([r.docs("campaigns"), r.peek("hq/state").open], [[], [one.id]]);
  for (let i = 0; i < 3; i++) await r.boss("todo");
  assert.deepEqual([entries(), r.peek("hq/state").open, r.peek(`hqJobs/${one.id}`).state, r.docs("hqJobs").length], [0, [], "canceled", 1]);
  const two = await make();
  await r.ok("stop.on");
  assert.deepEqual([r.docs("campaigns"), r.peek(`hqJobs/${two.id}`).state, entries()], [[], "stopped", n]);
  await r.boss("todo"); assert.equal(entries(), n, "nothing goes on during 비상 정지");
  await r.ok("stop.off", WHY); for (let i = 0; i < 3; i++) await r.boss("todo");
  assert.deepEqual([entries(), r.peek("hq/state").open], [0, []]);
});
test("the last of those days is over before it opens: who was there gets it all the same", async () => {
  const r = site(), day0 = Date.parse("2026-12-26T00:00:00+09:00");
  r.put("presence/u1", { at: new Date(T0 - MIN) }); r.put("presence/u2", { at: new Date(T0 - 3 * DAY) });
  await r.boss("grant.create", { ...toAll(coins(5)), audience: "login", loginFrom: T0, loginTo: T0, startAt: T0 + 22 * HOUR });
  const [c] = r.docs("campaigns");
  assert.deepEqual([c.enterFrom, c.end, c.start, !!r.peek(`campaigns/${c.id}/entries/u1`), !!r.peek(`campaigns/${c.id}/entries/u2`)], [new Date(T0).toISOString(), new Date(day0 + DAY).toISOString(), new Date(T0 + 22 * HOUR).toISOString(), true, false]);
});
test("nobody agrees within a day: it's gone", async () => {
  const r = site(), { job } = await r.boss("grant.create", toAll(coins(150)));
  r.tick(DAY);
  assert.equal(await r.no("ok", "job.approve", { id: job.id }), "expired");
  assert.deepEqual([r.docs("campaigns"), r.lines().at(-1), r.peek("hq/state").open], [[], "서버/grant: 승인 기한 만료: 전체 유저에게 코인 150개 지급", []]);
});
test("taking a grant back: free coins only, a hundred players at a time, once each", async () => {
  const r = site(), n = 230;
  player(r, "u1", "U1"); player(r, "u2", "U2");
  const { job } = await r.boss("grant.create", toAll(coins(50).concat({ id: "member", amount: 30 }, { id: "deco", amount: 1, choice: "캐릭터 「밥」" })));
  await r.ok("job.approve", { id: job.id }); r.tick(HOUR); await r.boss("todo");
  const [coin, member, deco] = r.docs("campaigns").map((c) => c.id);
  for (let i = 0; i < n; i++) {
    const uid = `p${String(i).padStart(3, "0")}`;
    for (const [id, reward] of [[coin, "coins:50"], [member, "membership:30d"], [deco, "avatar:밥"]]) { r.put(`campaigns/${id}/entries/${uid}`, { got: new Date(r.now()) }); r.put(`users/${uid}/mail/${id}`, { reward, at: new Date(r.now()) }); }
    r.put(`wallets/${uid}`, { coins: 70, paid: i === 0 ? 60 : 0, items: [], membershipUntil: r.now() + (i === 1 ? 10 : 40) * DAY });
  }
  r.store.docs.delete(`users/p005/mail/${coin}`);
  const plan = await r.boss("grant.recall", { id: job.id, dryRun: true });
  assert.deepEqual([plan.recipients, plan.needsApproval, plan.notes.length], [n, true, 3]);
  const back = (await r.boss("grant.recall", { id: job.id, ...WHY })).job;
  assert.equal(await r.no("boss", "grant.recall", { id: job.id, ...WHY }), "conflict", "asked for already");
  await r.ok("job.approve", { id: back.id });
  assert.equal(r.peek("wallets/p003").coins, 70);
  r.tick(HOUR);
  const looks = []; for (let i = 0; i < 12; i++) looks.push((await r.boss("job.list")).jobs[0].lines[0]);
  assert.deepEqual([looks[0], looks[1], looks.at(-1)], [["회수 중", "우편 0건"], ["회수 중", "우편 99건"], ["회수 완료", "우편 689건"]]);
  assert.deepEqual([0, 3, 5, 229].map((i) => r.peek(`wallets/p${String(i).padStart(3, "0")}`).coins), [60, 20, 70, 20], "bought coins stay, and so do those of somebody who never took the letter");
  assert.deepEqual([r.peek("wallets/p001").membershipUntil, r.peek("wallets/p003").membershipUntil], [r.now(), T0 + HOUR + 10 * DAY]);
  assert.deepEqual([r.peek(`users/p003/mail/${deco}`).reward, r.peek("hq/state").open, r.lines().at(-1).slice(-12)], ["notice:recalled", [], "회수 (우편 689건)"]);
});
test("last season's prizes go out once", async () => {
  const r = site();
  assert.equal(await r.no("boss", "season.pay", WHY), "conflict", "nobody played");
  for (const [id, bestTurns] of [["a", 9], ["b", 7], ["c", 8], ["d", 12]]) r.put(`seasons/2026-11/players/${id}`, { name: id, bestTurns, bestMs: 1 });
  const { job } = await r.boss("season.pay", WHY);
  assert.deepEqual([job.title, job.lines[0], await r.no("boss", "season.pay", WHY)], ["2026년 11월 시즌 1 ~ 3위 보상 지급", ["1위 'b'", "코인 30개"], "conflict"]);
  await r.ok("job.reject", { id: job.id, ...WHY });
  const again = (await r.boss("season.pay", WHY)).job;
  await r.ok("job.approve", { id: again.id }); r.tick(HOUR);
  assert.deepEqual([(await r.boss("season.get")).job.state, r.peek("seasonRewards/2026-11").paid, r.docs("campaigns").map((c) => [c.title, c.rewardCoins])], ["started", ["b", "c", "a"], [["챌린지 1위 보상", 30], ["챌린지 2위 보상", 20], ["챌린지 3위 보상", 10]]]);
  assert.equal(await r.no("boss", "season.pay", WHY), "conflict");
});

/* ---------------- 비상 정지, the link ---------------- */
test("비상 정지: what waits is gone, nothing new until it is lifted; what goes on goes on", async () => {
  const r = site();
  player(r, "u1", "U1");
  await r.boss("grant.create", toAll(coins(10))); await r.boss("event.add", { kind: "win", startAt: T0 + 2 * HOUR, endAt: T0 + DAY, ...WHY });
  await r.boss("ban.set", { uid: "u1", days: "permanent", ...WHY });
  assert.deepEqual([await r.ok("stop.on"), r.docs("campaigns"), r.peek("config/events")], [{ canceled: 2 }, [], {}]);
  assert.deepEqual([await r.no("boss", "notice.add", { text: "a", hours: 6 }), await r.no("ok", "stop.on"), !!(await r.boss("overview")).stopped, (await r.boss("whoami")).stopped.by], ["stopped", "conflict", true, "승인 계정"]);
  const [ban] = r.docs("hqJobs").filter((j) => j.kind === "ban");
  assert.deepEqual([await r.no("ok", "job.approve", { id: ban.id }), await r.no("ok", "job.reject", { id: ban.id, ...WHY })], ["stopped", "ok"]);
  assert.equal(await r.no("ok", "stop.off"), "reason_required");
  await r.ok("stop.off", WHY);
  assert.equal(await r.no("boss", "notice.add", { text: "a", hours: 6 }), "ok");
});
test("the link is cut: what waits never starts", async () => {
  const r = site();
  await r.boss("grant.create", toAll(coins(10)));
  r.put("hq/link", { on: false });
  assert.deepEqual([await r.no("boss", "whoami"), r.docs("campaigns"), r.docs("hqJobs")[0].state], ["unlinked", [], "stopped"]);
  assert.equal(await r.no("boss", "whoami"), "unlinked");
  assert.equal(r.docs("hqLog").length, 2);
});
test("the link is cut or everything stops after something went out while nobody looked: that one has begun", async () => {
  for (const how of ["link", "stop"]) {
    const r = site();
    for (const [id, bestTurns] of [["a", 9], ["b", 7], ["c", 8]]) r.put(`seasons/2026-11/players/${id}`, { name: id, bestTurns, bestMs: 1 });
    await r.ok("job.approve", { id: (await r.boss("season.pay", WHY)).job.id });
    const event = (await r.boss("event.add", { kind: "win", endAt: T0 + DAY, ...WHY })).job;
    await r.boss("event.add", { kind: "mission", startAt: T0 + 5 * HOUR, endAt: T0 + DAY, ...WHY });
    r.tick(2 * HOUR);
    if (how === "link") { r.put("hq/link", { on: false }); assert.equal(await r.no("boss", "todo"), "unlinked"); r.put("hq/link", { on: true }); }
    else { assert.deepEqual(await r.ok("stop.on"), { canceled: 1 }); await r.ok("stop.off", WHY); }
    assert.deepEqual([r.docs("campaigns").length, r.peek("seasonRewards/2026-11").paid.length, Object.keys(r.peek("config/events")), await r.no("boss", "season.pay", WHY), await r.no("boss", "event.end", { id: event.id })], [3, 3, ["win"], "conflict", "ok"], how);
  }
});
test("비상 정지 comes before anything else, and a recall that fails doesn't close the site", async () => {
  const r = site(), look = async () => (await r.boss("job.list")).jobs[0].lines[0][1];
  player(r, "u1", "U1"); player(r, "u2", "U2");
  const { job } = await r.boss("grant.create", toAll(coins(50))); r.tick(HOUR); await r.boss("todo");
  for (let i = 0; i < 230; i++) { r.put(`campaigns/${r.docs("campaigns")[0].id}/entries/p${i}`, { got: new Date(r.now()) }); }
  await r.ok("job.approve", { id: (await r.boss("grant.recall", { id: job.id, ...WHY })).job.id });
  r.tick(HOUR);
  const before = r.peek("hqJobs/" + r.docs("hqJobs").find((j) => j.kind === "recall").id);
  await r.ok("stop.on");
  assert.deepEqual(r.docs("hqJobs").find((j) => j.kind === "recall").state, "stopped", "due, but nothing taken yet");
  assert.equal(before.state, "waiting");
  await r.ok("stop.off", WHY);
  await r.ok("job.approve", { id: (await r.boss("grant.recall", { id: job.id, ...WHY })).job.id });
  r.tick(HOUR); await look();
  const rows = r.deps.store.rows, error = console.error;
  r.deps.store.rows = (path, ...more) => (path.startsWith("campaigns/") ? Promise.reject(new Error("no")) : rows.call(r.deps.store, path, ...more));
  console.error = () => {};
  try { assert.equal(await r.no("boss", "whoami"), "ok"); } finally { console.error = error; r.deps.store.rows = rows; }
});

/* ---------------- sanctions ---------------- */
test("reports: a card closes all its reports, the player's other cards only when asked", async () => {
  const r = site();
  player(r, "u1", "U1");
  report(r, "a", "x", "u1", "도배"); report(r, "b", "y", "u1", "욕설"); report(r, "c", "x", "u1", "고의 탈주"); report(r, "d", "x", "u2", "도배");
  const cards = (await r.boss("report.list")).reports.map((x) => x.id).sort();
  assert.deepEqual(cards, ["u1.leave", "u1.manner", "u2.manner"]);
  await r.boss("report.clear", { id: "u2.manner" });
  assert.deepEqual([r.peek("reports/d").result, r.peek("reports/a").status, await r.no("boss", "report.clear", { id: "u2.manner" })], ["무혐의", undefined, "conflict"]);
  assert.deepEqual(await r.boss("warn.send", { uid: "u1", category: "manner", reportId: "u1.manner", closeSame: true }), { closed: 1 });
  assert.deepEqual(["a", "b", "c"].map((id) => r.peek(`reports/${id}`).result), ["경고", "경고", "경고"]);
  const [c] = r.docs("campaigns");
  assert.deepEqual([c.title, c.sanction, c.rewardId, !!r.peek(`users/u1/letters/${c.id}`)], ["운영 경고", true, "notice:warn", true]);
  const u = await r.boss("user.get", { uid: "u1" });
  assert.deepEqual([u.steps.manner, u.sanctions.map((s) => [s.what, s.cat])], [{ prior: 1, step: 1 }, [["경고", "manner"]]]);
});
test("bans: at once; for good only when the approver agrees, 30 days until then", async () => {
  const r = site(), left = (uid) => { const b = r.peek(`bans/${uid}`); return b && Math.round((Date.parse(b.until) - r.now()) / DAY); };
  for (const id of ["u1", "u2", "u3"]) player(r, id, id.toUpperCase());
  assert.deepEqual([await r.boss("ban.set", { uid: "u1", days: 7, category: "leave", ...WHY }), left("u1")], [{ job: null, closed: 0 }, 7]);
  const { job } = await r.boss("ban.set", { uid: "u2", days: "permanent", category: "cheat", ...WHY });
  assert.deepEqual([left("u2"), job.title, job.interim, await r.no("boss", "ban.set", { uid: "u2", days: 7, ...WHY }), (await r.boss("user.get", { uid: "u2" })).pending.id], [30, "'U2' 영구 정지", true, "conflict", job.id]);
  await r.ok("job.approve", { id: job.id });
  const u2 = await r.boss("user.get", { uid: "u2" });
  assert.deepEqual([u2.ban.kind, u2.steps.cheat.prior, u2.sanctions.length, await r.no("boss", "ban.set", { uid: "u2", days: 7, ...WHY })], ["permanent", 1, 2, "conflict"]);
  const no = (await r.boss("ban.set", { uid: "u3", days: "permanent", category: "cheat", ...WHY })).job;
  await r.ok("job.reject", { id: no.id, ...WHY });
  assert.deepEqual([left("u3"), (await r.boss("user.get", { uid: "u3" })).steps.cheat.prior], [null, 0], "and it isn't held against anybody");
  await r.boss("ban.lift", { uid: "u1", ...WHY });
  assert.deepEqual([left("u1"), await r.no("boss", "ban.lift", { uid: "u1", ...WHY })], [null, "conflict"]);
  const last = (await r.boss("ban.set", { uid: "u1", days: "permanent", ...WHY })).job;
  await r.boss("ban.lift", { uid: "u1", ...WHY });
  assert.equal(await r.no("ok", "job.approve", { id: last.id }), "conflict", "lifted: nothing left to agree to");
});
test("nicknames: the server counts, the game tells the player", async () => {
  const r = site();
  player(r, "u1", "나쁜말", { coins: 0 });
  r.put("reports/a", { from: "x", target: "u1", targetNick: "옛이름", reason: "불편한 닉네임", at: new Date(T0) });
  assert.equal(await r.no("boss", "nickname.sanction", { uid: "u1", reportId: "u1.nick", ...WHY }), "conflict", "that name is gone already");
  assert.equal((await r.boss("nickname.sanction", { uid: "u1", dryRun: true })).step, "ticket");
  assert.deepEqual(await r.boss("nickname.sanction", { uid: "u1", ...WHY }), { step: "ticket", closed: 0 });
  assert.deepEqual([r.peek("nickRecords/u1").free, r.peek("users/u1").progress.straightNickname], [true, "나쁜말"]);
  assert.equal((await nickChangeCall(r.deps, call("u1", { nick: "더나쁜말", ticket: null }))).paid, "free");
  assert.equal((await r.boss("nickname.sanction", { uid: "u1", ...WHY })).step, "reset");
  assert.match(r.peek("users/u1").progress.straightNickname, /^플레이어\d+$/);
  assert.equal(r.peek("nicknames/더나쁜말").blocked, true);
  player(r, "u2", "사칭");
  assert.equal((await r.boss("nickname.sanction", { uid: "u2", severe: true, ...WHY })).step, "resetTicket");
});
test("somebody who reports for nothing can't for a week; more kinds of violation come from the console", async () => {
  const r = site();
  player(r, "u1", "U1");
  r.put("hq/rules", { json: JSON.stringify({ violations: [{ id: "abuse", name: "거짓 신고", ladder: ["warn", "block"] }, { id: "cheat", name: "덮어쓰기", ladder: [1] }, { id: "X", name: 1 }], abuse: "abuse", proof: ["근거"], banMeans: "뜻" }) });
  const me = await r.boss("whoami");
  assert.deepEqual([me.violations.map((v) => v.id), me.violations[4].name, me.proof, me.banMeans], [["nick", "manner", "leave", "bug", "cheat", "abuse"], "조작", ["근거"], "뜻"]);
  await r.boss("warn.send", { uid: "u1", category: "abuse" }); r.tick(1);
  await r.boss("report.block", { uid: "u1", on: true, ...WHY });
  const u = await r.boss("user.get", { uid: "u1" });
  assert.deepEqual([u.reporter.blockedUntil, u.steps.abuse, u.sanctions.map((s) => s.what)], [T0 + 1 + 7 * DAY, { prior: 2, step: "block" }, ["신고 제한 7일", "경고"]]);
  await r.boss("report.block", { uid: "u1", on: false, ...WHY });
  assert.deepEqual([r.peek("reportBlocks/u1"), await r.no("boss", "report.block", { uid: "u1", on: false, ...WHY })], [null, "conflict"]);
  r.put("hq/rules", { json: "{" });
  assert.equal((await r.boss("whoami")).violations.length, 5, "nonsense in the console breaks nothing");
});
test("taking back from one player", async () => {
  const r = site();
  player(r, "u1", "U1", { coins: 100, paid: 80, items: ["border:bolt", "theme:nacre"], membershipUntil: T0 + 10 * DAY });
  r.put("entitlements/u1", { items: ["border:bolt"], membershipUntil: new Date(T0 + 20 * DAY) }); r.put("nickRecords/u1", { count: 1, free: true });
  assert.equal((await r.boss("wallet.recall", { uid: "u1", id: "coin", dryRun: true })).notes.length, 2);
  await r.boss("wallet.recall", { uid: "u1", id: "coin", amount: 30, ...WHY });
  assert.deepEqual([r.peek("wallets/u1").coins, r.peek("wallets/u1").paid, r.lines().at(-1)], [70, 70, "관리자/grant: 회수: 'U1' 코인 30개 (구매한 코인 10개 포함)"]);
  await r.boss("wallet.recall", { uid: "u1", id: "member", amount: 15, ...WHY });
  assert.equal((await r.boss("user.get", { uid: "u1" })).wallet[1].amount, 5);
  await r.boss("wallet.recall", { uid: "u1", id: "rename", amount: 1, ...WHY });
  await r.boss("item.recall", { uid: "u1", itemId: "border:bolt", ...WHY });
  assert.deepEqual([r.peek("wallets/u1").items, r.peek("entitlements/u1").items, r.peek("nickRecords/u1").free], [["theme:nacre"], [], false]);
  assert.equal(await r.no("boss", "item.recall", { uid: "u1", itemId: "border:bolt", ...WHY }), "not_found");
});

/* ---------------- notices, switches, versions, what was seen ---------------- */
test("notices: several, and an older page still sees the newest one that is up", async () => {
  const r = site(), seen = () => r.peek("config/notice").text;
  r.put("config/notice", { text: "옛 공지", at: new Date(T0 - HOUR), until: new Date(T0 + HOUR) });
  await r.boss("notice.add", { text: "새 공지", hours: 6 });
  assert.deepEqual([(await r.boss("notice.get")).notices.map((n) => [n.text, n.on]), seen()], [[["새 공지", true], ["옛 공지", true]], "새 공지"]);
  const [n] = (await r.boss("notice.get")).notices;
  await r.boss("notice.toggle", { id: n.id, on: false });
  assert.equal(seen(), "옛 공지");
  await r.boss("notice.toggle", { id: "main", on: false });
  assert.equal(seen(), "");
  r.tick(HOUR); await r.boss("notice.toggle", { id: n.id, on: true, hours: 24 });
  assert.deepEqual([seen(), r.peek("config/notice").until], ["새 공지", new Date(r.now() + DAY).toISOString()]);
  for (let i = 0; i < 12; i++) await r.boss("notice.add", { text: `공지 ${i}`, hours: 6 });
  assert.equal(r.peek("config/notice").list.length, 10);
});
test("점검, parts that rest, the oldest version", async () => {
  const r = site();
  await r.boss("maintenance.set", { on: true, message: "점검 중이에요.", until: T0 + HOUR, ...WHY });
  await r.boss("switch.set", { id: "shop", on: false, message: "상점을 고치고 있어요.", ...WHY });
  assert.deepEqual([r.peek("config/app").maint, r.peek("config/app").off, r.peek("config/app").say], [{ message: "점검 중이에요.", until: T0 + HOUR }, { shop: true }, { shop: "상점을 고치고 있어요." }]);
  assert.equal(await reason(shopCall(r.deps, call("u1", { act: "draw", free: false }))), "resting");
  const n = await r.boss("notice.get"), o = await r.boss("overview"), shop = n.switches.find((s) => s.id === "shop");
  assert.deepEqual([n.maintenance, shop.message, shop.by, shop.why, o.maintenance, o.maintenanceUntil, o.paused], [{ on: true, message: "점검 중이에요.", until: T0 + HOUR }, "상점을 고치고 있어요.", "관리자", "까닭", true, T0 + HOUR, ["상점"]]);
  assert.equal(await r.no("boss", "switch.set", { id: "shop", on: false, message: "x", ...WHY }), "conflict");
  await r.boss("switch.set", { id: "shop", on: true, ...WHY }); await r.boss("maintenance.set", { on: false, ...WHY });
  assert.deepEqual([r.peek("config/app").off, r.peek("config/app").say, r.peek("config/app").maint], [{}, {}, null]);
  const min = (version, platform = "ios") => r.no("boss", "version.set", { platform, version, ...WHY });
  assert.deepEqual([await min("1"), await min("1", "pc")], ["conflict", "not_found"], "not in that store yet");
  r.put("hq/released", { ios: 3 });
  assert.deepEqual([await min("4"), await min("1.2.3"), await min(""), await min("3")], ["invalid", "invalid", "invalid", "ok"]);
  assert.deepEqual([r.peek("config/app").min.ios, r.lines().at(-1)], [3, "관리자/system: 최소 버전 변경: 아이폰 없음 → 3"]);
});
test("errors and suspects that were looked at", async () => {
  const r = site();
  for (const id of ["a", "b"]) r.put(`errorLogs/${id}`, { msg: "같은 오류", uid: "u1", at: new Date(T0) });
  r.put("errorLogs/c", { msg: "다른 오류", at: new Date(T0) });
  const { errors } = await r.boss("error.list");
  await r.boss("error.ack", { id: errors.find((e) => e.text === "같은 오류").id });
  assert.deepEqual(r.docs("errorLogs").map((e) => e.id), ["c"]);
  const odd = (turns) => r.put("seasons/2026-12/players/s1", { name: "빠름", bestTurns: turns, lastDay: "2026-12-26" });
  odd(3);
  const id = (await r.boss("suspect.list")).suspects[0].id;
  await r.boss("suspect.ack", { id });
  const state = async () => (await r.boss("suspect.list")).suspects[0].state;
  assert.deepEqual([await state(), await r.no("boss", "suspect.ack", { id }), (await r.boss("overview")).metrics.find((m) => m.label === "신규 이상 징후").value], ["ack", "conflict", 0]);
  odd(2);
  assert.equal(await state(), "ack", "not every day again");
  r.tick(8 * DAY);
  assert.equal((await r.boss("suspect.list")).suspects[0]?.state ?? "new", "new");
});

/* ---------------- events ---------------- */
test("events: on by themselves at their time, one of a kind, gone when stopped", async () => {
  const r = site(), sat = Date.parse("2027-01-02T00:00:00+09:00");
  const { kinds } = await r.boss("event.list");
  assert.equal(kinds.length, 9);
  const { job } = await r.boss("event.add", { kind: "mission", startAt: sat, endAt: sat + 9 * DAY, weekend: true, ...WHY });
  assert.deepEqual([job.state, job.title, job.approvalReasons], ["approval", "이벤트 「미션 코인 두 배」 (1월 2일 ~ 1월 10일, 주말마다)", ["심야 시간대 (0시 ~ 8시)"]]);
  assert.deepEqual([r.peek("config/events"), await r.no("boss", "event.add", { kind: "mission", endAt: T0 + DAY, ...WHY })], [null, "conflict"]);
  await r.ok("job.approve", { id: job.id });
  assert.deepEqual(r.peek("config/events"), { mission: { id: job.id, start: sat, end: sat + 9 * DAY, weekend: true } });
  const win = (await r.boss("event.add", { kind: "win", endAt: T0 + 2 * DAY, ...WHY })).job;
  assert.deepEqual([win.state, win.startAt, win.canStop], ["waiting", T0 + 30 * MIN, false]);
  r.tick(HOUR);
  assert.deepEqual((await r.boss("event.list")).events.map((j) => [j.event, j.state, j.canStop]), [["win", "started", true], ["mission", "waiting", false]]);
  await r.boss("event.end", { id: win.id });
  assert.deepEqual([Object.keys(r.peek("config/events")), await r.no("boss", "event.end", { id: win.id }), await r.no("boss", "event.add", { kind: "win", endAt: r.now() + DAY, ...WHY })], [["mission"], "conflict", "ok"]);
  await r.boss("job.cancel", { id: job.id });
  assert.deepEqual(Object.keys(r.peek("config/events")), ["win"]);
});
test("events that touch what is sold, or go on for long, need the approver", async () => {
  const r = site(), plan = (kind, days, more) => r.boss("event.add", { kind, endAt: T0 + 30 * MIN + days * DAY, dryRun: true, ...more });
  assert.deepEqual((await Promise.all([plan("win", 7), plan("box", 1), plan("nick", 1), plan("attend", 20), plan("attend", 60, { weekend: true })])).map((p) => p.approvalReasons), [[], ["판매에 영향을 주는 이벤트"], ["판매에 영향을 주는 이벤트"], ["여는 날 14일 초과"], ["여는 날 14일 초과"]]);
});
test("an event whose time has passed can't be approved", async () => {
  const r = site(), { job } = await r.boss("event.add", { kind: "box", endAt: T0 + 2 * HOUR, ...WHY });
  r.tick(3 * HOUR);
  assert.deepEqual([job.lines, await r.no("ok", "job.approve", { id: job.id }), r.peek("config/events"), (await r.ok("todo")).items.length], [[["내용", "랜덤 상자를 120코인에 열 수 있어요."]], "expired", null, 1]);
  await r.ok("job.reject", { id: job.id, ...WHY });
  assert.deepEqual((await r.ok("todo")).items, []);
});
