// What the admin site changes, as a player's app meets it: letters, events, sanctions — on a real database, with the rules.
import { call, del, is, list, NOW, owner, patch, read, set, signIn, write } from "./client.mjs";

export async function main() {
  const [boss, ok, cat, dan, eve] = await Promise.all(["hqboss", "hqok", "hqcat2", "hqdan", "hqeve"].map(signIn)), now = Date.now(), MIN = 60000, DAY = 86400000, WHY = { reason: "까닭" };
  const today = Math.floor((now + 9 * 3600000) / DAY), at = (ago) => new Date(now - ago);
  await write(owner, set("hq/link", { on: true }), set(`hqAccounts/${boss.uid}`, { role: "admin", name: "관리자" }), set(`hqAccounts/${ok.uid}`, { role: "approver", name: "승인 계정" }));
  const ask = (user, action, more = {}) => call(user, "admin", { v: 1, action, ...more });
  const act = async (user, action, more) => { const r = await ask(user, action, more); if (!r.ok) throw new Error(`${action} ${JSON.stringify(r)}`); return r.data; };
  const code = async (...a) => { const r = await ask(...a); return r.ok ? "ok" : r.error?.code ?? r.error; };
  const wallet = (u) => read(u, `wallets/${u.uid}`);

  // ---- an account says when it began once, by the server's clock ----
  const user = (u) => `users/${u.uid}`, consent = { version: 1 };
  is([await write(cat, set(user(cat), { consent })), await write(cat, set(user(cat), { consent, createdAt: at(9 * DAY) })), await write(cat, set(user(cat), { consent, createdAt: NOW }))], [false, false, true], "a new account can't be an old one");
  const nick = async (u, name) => await write(u, set(`nicknames/${name}`, { uid: u.uid, nick: name, at: NOW })) && write(u, patch(user(u), { progress: { straightNickname: name }, updatedAt: NOW }));
  is([await nick(cat, "본부고양이"), await write(cat, patch(user(cat), { createdAt: at(9 * DAY) })), await write(cat, patch(user(cat), { createdAt: NOW }))], [true, false, false], "nor become one later");
  await write(owner, set(user(dan), { progress: { straightNickname: "본부단" } }), set("nicknames/본부단", { uid: dan.uid, nick: "본부단", at: at(DAY) }));
  is(await write(dan, patch(user(dan), { createdAt: NOW })), false, "an old account stays without a date");

  // ---- attendance, when it pays twice ----
  const event = (more) => write(owner, set("config/events", { attend: { id: "e", start: now - DAY, end: now + DAY, weekend: false, ...more } }));
  const fresh = (coins) => set(`wallets/${cat.uid}`, { coins, items: [], membershipUntil: 0, attendDay: today, streak: 1 });
  is([await write(cat, fresh(4)), await event({ end: now - 1 }), await write(cat, fresh(4)), await event({ start: now + DAY, end: now + 2 * DAY }), await write(cat, fresh(4))], [false, true, false, true, false], "4 coins: not without the event");
  await event();
  is([await write(cat, fresh(6)), await write(cat, fresh(4))], [false, true], "4 coins while it is on");
  const w0 = { coins: 10, paid: 0, lots: [], items: ["border:bolt"], membershipUntil: 0, attendDay: today - 1, streak: 6, lastBuy: "x", missionDay: today, missionDone: [0], missionWeek: 1, missionWeekDone: [0], missionMonth: 1, missionMonthDone: [0], claimed: ["first:game1"] };
  await write(owner, set(`wallets/${dan.uid}`, w0));
  const attend = (coins) => write(dan, set(`wallets/${dan.uid}`, { ...w0, coins, attendDay: today, streak: 7 }));
  is([await attend(25), await attend(24)], [false, true], "the seventh day too");
  await write(owner, set(`wallets/${dan.uid}`, w0));
  is(await attend(17), true, "a page that didn't know yet still attends");
  const weekend = [0, 6].includes(new Date(now + 9 * 3600000).getUTCDay());
  await event({ weekend: true }); await write(owner, set(`wallets/${dan.uid}`, w0));
  is(await attend(24), weekend, "a weekend event on a weekend only");
  is([await write(cat, set("config/events", {})), typeof await read(cat, "config/events")], [false, "object"], "events: everybody reads, nobody writes");
  await write(owner, del("config/events"));

  // ---- a few coins for one player: there at once, and no more than the day's coins however fast it is pressed ----
  const few = (amount) => ({ target: "users", uids: [eve.uid], items: [{ id: "coin", amount }], days: 7, subject: "선물", body: "", ...WHY });
  await write(owner, set(user(eve), { progress: { straightNickname: "본부이브" } }), set(`wallets/${eve.uid}`, { coins: 0, items: [], membershipUntil: 0, attendDay: 0, streak: 0 }));
  const quick = (await act(boss, "grant.create", few(500))).job, quickId = `${quick.id}a`;
  is([quick.state, await write(eve, set(`campaigns/${quickId}/entries/${eve.uid}`, { at: NOW }))], ["started", true], "one player: at once");
  is(await write(eve, set(`users/${eve.uid}/mail/${quickId}`, { reward: "coins:500", at: NOW }), set(`wallets/${eve.uid}`, { ...(await wallet(eve)), coins: 500, lastBuy: `mail:${quickId}` }), patch(`campaigns/${quickId}/entries/${eve.uid}`, { got: NOW })), true, "and taken");
  for (let i = 0; i < 4; i++) await act(boss, "grant.create", few(500));
  const three = (await Promise.all([1, 2, 3].map(() => act(boss, "grant.create", few(500))))).map((x) => x.job), asked = three.filter((j) => j.state === "approval"), used = async () => (await act(boss, "whoami")).rewards[0].one.usedToday;
  is([three.length - asked.length, await used()], [1, 4000], "three at the same time, 500 coins left: one goes out");
  for (const j of asked) await act(ok, "job.reject", { id: j.id, ...WHY });
  is(await used(), 3000, "refused ones don't count");

  // ---- items of the collection: by letter, on the player's page, and back ----
  const deco = (await act(boss, "grant.create", { ...few(1), items: ["표현 「꽥꽥」", "캐릭터 「이거타」"].map((choice) => ({ id: "deco", amount: 1, choice })) })).job;
  await act(ok, "job.approve", { id: deco.id });
  await write(owner, patch(`hqJobs/${deco.id}`, { startAt: now - MIN }), ...["a", "b"].map((x) => patch(`campaigns/${deco.id}${x}`, { start: at(MIN) })));   // half an hour later
  for (const [x, reward] of [["a", "cheer:duck"], ["b", "avatar:이거타"]]) {
    const id = deco.id + x, open = () => write(eve, set(`campaigns/${id}/entries/${eve.uid}`, { at: NOW })), claim = (what) => write(eve, set(`users/${eve.uid}/mail/${id}`, { reward: what, at: NOW }), patch(`campaigns/${id}/entries/${eve.uid}`, { got: NOW }));
    is([deco.state, await open(), await claim("theme:nacre"), await claim(reward)], ["approval", true, false, true], `a letter with ${reward}, and nothing else`);
  }
  const has = async () => (await act(boss, "user.get", { uid: eve.uid })).items.map((i) => i.id);
  is([await has(), (await act(boss, "grant.create", { ...few(1), items: [{ id: "deco", amount: 1, choice: "캐릭터 「이거타」" }], dryRun: true })).notes], [["avatar:tiger", "cheer:duck"], ["'본부이브' 유저는 이미 보유한 아이템입니다."]], "the mailbox counts");
  await act(boss, "item.recall", { uid: eve.uid, itemId: "avatar:tiger", ...WHY });
  is([await has(), (await read(eve, `users/${eve.uid}/mail/${deco.id}b`)).reward], [["cheer:duck"], "notice:recalled"], "and back");

  // ---- a grant to certain players, from the request to the player's wallet and back ----
  const gift = { target: "users", uids: [cat.uid, dan.uid], items: [{ id: "coin", amount: 40 }, { id: "member", amount: 3 }], days: 7, subject: "선물", body: "고마워요", ...WHY };
  const { job } = await act(boss, "grant.create", gift);
  is([job.state, await code(boss, "job.approve", { id: job.id }), (await act(ok, "job.approve", { id: job.id })).job.state], ["approval", "forbidden", "waiting"], "asked for and agreed to");
  const coin = `${job.id}a`, member = `${job.id}b`, entry = (u, id) => `campaigns/${id}/entries/${u.uid}`, receipt = (u, id, reward) => set(`users/${u.uid}/mail/${id}`, { reward, at: NOW }), got = (u, id) => patch(entry(u, id), { got: NOW });
  is(await write(cat, set(entry(cat, coin), { at: NOW })), false, "not before its time");
  await write(owner, patch(`hqJobs/${job.id}`, { startAt: now - MIN }), ...[coin, member].map((id) => patch(`campaigns/${id}`, { start: at(MIN) })));   // half an hour later
  is([await write(eve, set(entry(eve, coin), { at: NOW })), await write(cat, set(entry(cat, coin), { at: NOW })), await write(cat, set(entry(cat, member), { at: NOW })), await write(dan, set(entry(dan, coin), { at: NOW }))], [false, true, true, true], "only who it is for");
  is([await write(cat, got(cat, coin)), await write(cat, patch(entry(cat, coin), { got: at(DAY) }))], [false, false], "nobody says they took it without taking it");
  const take = async (u, id, reward, over) => write(u, receipt(u, id, reward), set(`wallets/${u.uid}`, { ...(await wallet(u)), ...over, lastBuy: `mail:${id}` }), got(u, id));
  is([await take(cat, coin, "coins:40", { coins: 104 }), await take(cat, coin, "coins:40", { coins: 44 })], [false, true], "40 coins");
  is([await take(cat, member, "membership:3d", { membershipUntil: Date.now() + 30 * DAY }), await take(cat, member, "membership:3d", { membershipUntil: Date.now() + 3 * DAY })], [false, true], "three days, not thirty");
  is((await act(boss, "job.list")).jobs.find((j) => j.id === job.id).received, 1, "one has taken it");
  const u = await act(boss, "user.get", { uid: cat.uid });
  is([u.wallet[0].amount, u.mail.length, u.mail.every((m) => m.state === "수령")], [44, 2, true], "the player's page");
  await act(boss, "wallet.recall", { uid: cat.uid, id: "coin", amount: 14, ...WHY });
  is([(await wallet(cat)).coins, await code(boss, "wallet.recall", { uid: cat.uid, id: "coin", amount: 31, ...WHY })], [30, "limit_amount"], "taken back from one");
  const back = (await act(boss, "grant.recall", { id: job.id, ...WHY })).job;
  await act(ok, "job.approve", { id: back.id });
  await write(owner, patch(`hqJobs/${back.id}`, { startAt: now - MIN }));   // half an hour later
  for (let i = 0; i < 4; i++) await act(boss, "todo");
  is([(await wallet(cat)).coins, (await wallet(cat)).membershipUntil <= Date.now(), (await act(boss, "job.list")).jobs.find((j) => j.id === back.id).lines], [0, true, [["회수 완료", "우편 2건"]]], "taken back from everybody");
  is(await take(cat, coin, "coins:40", { coins: 40 }), false, "and it can't be taken again");

  // ---- letters only for accounts from before ----
  const letter = { title: "a", message: "b", cond: "login", rewardKind: "coins", rewardId: "coins:5", rewardCoins: 5, start: at(MIN), end: at(-DAY), claimUntil: at(-DAY) };
  await write(owner, set("campaigns/before", { ...letter, joinedBefore: at(DAY) }), set("campaigns/after", { ...letter, joinedBefore: at(-MIN) }));
  is([await write(cat, set(entry(cat, "before"), { at: NOW })), await write(dan, set(entry(dan, "before"), { at: NOW })), await write(cat, set(entry(cat, "after"), { at: NOW }))], [false, true, true], "accounts from before, and those without a date");

  // ---- everybody who was there since yesterday, whether they come back in time or not ----
  const here = (u, when) => set(`presence/${u.uid}`, { nick: "a", avatar: "", online: true, tower: 0, at: when });
  is([await write(cat, here(cat, at(-DAY))), await write(cat, here(cat, NOW)), await write(cat, del(`presence/${cat.uid}`))], [false, true, true], "the last visit is the server's time");
  await write(owner, here(dan, at(DAY)), here(eve, at(9 * DAY)));
  const since = async () => {
    const asked = (await act(boss, "grant.create", { target: "all", items: [{ id: "coin", amount: 5 }, { id: "rename", amount: 1 }], days: 7, subject: "선물", body: "", audience: "login", loginFrom: now - DAY, loginTo: now, ...WHY })).job;
    return asked.state === "approval" ? (await act(ok, "job.approve", { id: asked.id })).job : asked;
  };
  const past = await since(), five = `${past.id}a`, name = `${past.id}b`, has5 = async (u) => typeof await read(owner, entry(u, five)) === "object";
  is([await has5(dan), await has5(eve), await has5(cat), typeof await read(owner, entry(dan, name))], [true, false, false, "object"], "who was there yesterday is on the list");
  const w5 = { coins: 0, items: [], membershipUntil: 0, attendDay: 0, streak: 0 };
  await write(owner, set(`wallets/${dan.uid}`, w5), set(`wallets/${cat.uid}`, w5), set(`wallets/${eve.uid}`, w5));
  is([await take(dan, five, "coins:5", { coins: 5 }), await write(cat, set(entry(cat, five), { at: NOW })), await take(cat, five, "coins:5", { coins: 5 })], [false, true, false], "a visit before it opens counts, and nobody takes it before");
  await write(owner, ...[five, name].map((id) => patch(`campaigns/${id}`, { start: at(MIN), end: at(1000) })));   // open now, and the last day is over
  is([await write(eve, set(entry(eve, five), { at: NOW })), await take(dan, five, "coins:5", { coins: 5 }), await take(cat, five, "coins:5", { coins: 5 }), await take(dan, five, "coins:5", { coins: 10 })], [false, true, true, false], "back too late; there in time; once each");
  await write(owner, patch(`hqJobs/${past.id}`, { startAt: now - MIN }));
  const taken = (await act(boss, "job.list")).jobs.find((j) => j.id === past.id);
  is([taken.state, taken.received, taken.canRecall], ["started", 2, true], "two have taken it");
  const off = await since(), left = async () => [typeof await read(owner, `campaigns/${off.id}a/entries/${dan.uid}`), await read(owner, `campaigns/${off.id}a`) === 404, (await read(owner, "hq/state")).open.includes(off.id)];
  is(await left(), ["object", false, true], "another one, not open yet");
  await act(boss, "job.cancel", { id: off.id });
  for (let i = 0; i < 3; i++) await act(boss, "todo");
  is(await left(), ["number", true, false], "called off: nothing is left of the list");

  // ---- sanctions ----
  const rid = (u, t) => `reports/${u.uid}_${t.uid}_${today}`, report = (u, t) => set(rid(u, t), { from: u.uid, fromNick: "a", target: t.uid, targetNick: "b", reason: "도배", memo: "", room: "", at: NOW });
  await act(boss, "report.block", { uid: cat.uid, on: true, ...WHY });
  is([await write(cat, report(cat, dan)), typeof await read(cat, `reportBlocks/${cat.uid}`), await read(dan, `reportBlocks/${cat.uid}`), await write(cat, del(`reportBlocks/${cat.uid}`))], [false, "object", 403, false], "can't report for a week");
  await act(boss, "report.block", { uid: cat.uid, on: false, ...WHY });
  is(await write(cat, report(cat, dan)), true, "can again");
  await act(boss, "warn.send", { uid: dan.uid, category: "manner", reportId: `${dan.uid}.manner` });
  is([(await read(owner, rid(cat, dan))).result, await list(dan, `users/${dan.uid}/letters`)], ["경고", 200], "a warning closes the report");
  const room = { phase: "lobby", players: [{ uid: dan.uid }], uids: [dan.uid], public: false };
  const ban = (await act(boss, "ban.set", { uid: dan.uid, days: "permanent", category: "cheat", ...WHY })).job;
  is([await write(dan, set("rooms/HQDAN", room)), await code(boss, "ban.set", { uid: dan.uid, days: 7, ...WHY })], [false, "conflict"], "banned while the approver looks at it");
  await act(ok, "job.reject", { id: ban.id, ...WHY });
  is([await write(dan, set("rooms/HQDAN", room)), await read(dan, `bans/${dan.uid}`)], [true, 404], "the approver said no");
  is([(await act(boss, "nickname.sanction", { uid: dan.uid, severe: true, ...WHY })).step, (await read(dan, "nicknames/본부단")).blocked ?? (await read(dan, "nicknames/본부단")).uid], ["resetTicket", true], "a name nobody can use");

  // ---- notices, switches, events: what the game reads ----
  await act(boss, "notice.add", { text: "공지예요", hours: 6 });
  await act(boss, "maintenance.set", { on: true, message: "점검 중이에요.", ...WHY }); await act(boss, "maintenance.set", { on: false, ...WHY });
  await act(boss, "switch.set", { id: "mission", on: false, message: "고치고 있어요.", ...WHY });
  const app = await read(cat, "config/app");
  is([(await read(cat, "config/notice")).text, app.off, app.say, app.maint], ["공지예요", { mission: true }, { mission: "고치고 있어요." }, null], "what the game reads");
  await act(boss, "switch.set", { id: "mission", on: true, ...WHY });
  const win = (await act(boss, "event.add", { kind: "win", endAt: now + DAY, reqId: "hqtest-0001", ...WHY })).job, again = (await act(boss, "event.add", { kind: "win", endAt: now + DAY, reqId: "hqtest-0001", ...WHY })).job;
  if (win.state === "approval") await act(ok, "job.approve", { id: win.id });   // at night somebody has to agree
  is([win.id === again.id, (await read(cat, "config/events")).win?.id], [true, win.id], "an event, asked for twice");
  for (const path of [`hqJobs/${win.id}`, "hq/state", "hqOnce/x", "hqAcks/x"]) is([await read(cat, path), await write(cat, set(path, { a: 1 }))], [403, false], path);
  is([await act(ok, "stop.on"), await code(boss, "notice.add", { text: "a", hours: 6 }), await read(cat, "config/events")], [{ canceled: 1 }, "stopped", {}], "비상 정지");
  await act(ok, "stop.off", WHY);
  await write(owner, del("config/app"), del("config/notice"), del("config/events"), del("hq/link"), del("hq/state"));
}
