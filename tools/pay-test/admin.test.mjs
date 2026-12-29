// The admin site's function on a real database: who gets in, what the rules keep closed, and every view it has.
import { call, del, is, list, owner, PORTS, read, set, signIn, write } from "./client.mjs";

export async function main() {
  const [boss, ok, cat, op] = await Promise.all(["hqboss", "hqok", "hqcat", "hqop"].map(signIn)), now = Date.now(), MIN = 60000, DAY = 86400000;
  const ask = (user, action, more = {}) => call(user, "admin", { v: 1, action, ...more });
  const code = async (...a) => { const r = await ask(...a); return r.ok ? "ok" : r.error?.code ?? r.error; };
  const see = async (action, more) => { const r = await ask(boss, action, more); if (!r.ok) throw new Error(`${action} ${JSON.stringify(r)}`); return r.data; };
  await write(owner, set("devAccounts/hqop@example.com", { role: "dev" }));

  is([await code(boss, "whoami"), await code(null, "whoami")], ["unlinked", "unlinked"], "closed until the switch is on");
  is([await write(op, set("hq/link", { on: true })), await write(cat, set("hq/link", { on: true }))], [false, false], "nobody turns it on from an app");
  await write(owner, set("hq/link", { on: true }), set(`hqAccounts/${boss.uid}`, { role: "admin", name: "관리자" }), set(`hqAccounts/${ok.uid}`, { role: "approver", name: "승인 계정" }));
  is([await code(boss, "whoami"), await code(ok, "whoami"), await code(cat, "whoami"), await code(op, "whoami"), await code(null, "whoami")], ["ok", "ok", "forbidden", "forbidden", "unauthenticated"], "the list decides, not devAccounts");
  is([await code(ok, "user.list", { kind: "joined" }), await code(boss, "ban.sett"), (await call(boss, "admin", { action: "whoami" })).error.code], ["forbidden", "unknown_action", "bad_version"], "roles");

  // Everything of HQ's is closed to every app: players, the game's operators, and the admin accounts themselves.
  for (const path of ["hq/link", "hq/released", `hqAccounts/${boss.uid}`, "hqLog/x", "hqSeen/x"]) for (const user of [cat, op, boss])
    is([await read(user, path), await write(user, set(path, { on: false })), await write(user, del(path))], [403, false, false], path);
  for (const col of ["hq", "hqAccounts", "hqLog", "hqSeen"]) is([await list(op, col), await list(boss, col)], [403, 403], col);

  const at = (ago) => new Date(now - ago), report = (from, more = {}) => ({ from, fromNick: from, target: cat.uid, targetNick: "관리냥", reason: "고의 탈주", memo: "", room: "", at: at(DAY), ...more });
  const kst = new Date(now + 9 * 3600000).toISOString(), season = kst.slice(0, 7), before = new Date(Date.UTC(+kst.slice(0, 4), +kst.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
  await write(owner,
    set(`users/${cat.uid}`, { progress: { straightNickname: "관리냥" }, createdAt: at(0) }), set("nicknames/관리냥", { uid: cat.uid, nick: "관리냥", at: at(DAY), history: [{ nick: "옛냥", until: at(DAY) }] }),
    set("nicknames/관리인", { uid: boss.uid, nick: "관리인", at: at(DAY) }), set(`presence/${cat.uid}`, { nick: "관리냥", online: true, at: at(MIN) }),
    set(`wallets/${cat.uid}`, { coins: 70, items: ["border:bolt"], membershipUntil: at(-DAY) }), set(`stats/${cat.uid}`, { rec: { games: 20, wins: 5, ss: { [`s${season.replace("-", "")}`]: { games: 12, leaves: 6 } } }, at: at(0) }),
    set(`seasons/${season}/players/${cat.uid}`, { name: "관리냥", bestTurns: 3, bestMs: 1, lastDay: kst.slice(0, 10) }), set(`seasons/${before}/players/${cat.uid}`, { name: "관리냥", bestTurns: 9, bestMs: 1 }),
    set(`bans/${cat.uid}`, { until: at(-3 * DAY), at: at(4 * DAY), reason: "x" }), set("sanctions/hq1", { uid: cat.uid, cat: "leave", action: "ban", days: "7", reason: "x", at: at(4 * DAY) }),
    set(`suspicious/${cat.uid}`, { nick: "관리냥", flags: ["f"], at: at(0) }), set("errorLogs/hq1", { msg: "hq boom", uid: cat.uid, nick: "관리냥", screen: "start", ua: "Android", app: "android 2", at: at(0) }),
    ...["a", "b", "c"].map((id) => set(`reports/hq${id}`, report(`hq${id}`))), set("reports/hqd", report("hqa", { status: "done", result: "무혐의", doneAt: at(0) })),
    set("campaigns/hqc", { title: "선물", message: "m", rewardKind: "coins", rewardName: "50코인", claimUntil: at(-DAY) }), set(`users/${cat.uid}/letters/hqc`, { at: at(MIN) }),
    set("appLog/hq1", { by: boss.uid, at: at(MIN), off: { line: true }, why: "점검" }), set("config/app", { off: { line: true }, min: { android: 1 }, at: at(MIN) }), set("hq/released", { android: 2 }), set("config/notice", { text: "안내", at: at(DAY), until: at(-DAY) }));

  const [row] = (await see("user.find", { query: "관리냥" })).users;
  is([row.uid, row.login, row.online, row.banned, row.joinedAt === now, Math.abs(row.seenAt - (now - MIN)) < 2], [cat.uid, "구글", true, true, true, true], "finding a player");
  is((await see("user.find", { query: "관리" })).users.map((u) => u.uid).sort(), [cat.uid, boss.uid].sort(), "by the beginning of the name");
  is([(await see("user.find", { query: cat.uid })).users.length, (await see("user.list", { kind: "joined" })).users.some((u) => u.uid === cat.uid), (await see("user.list", { kind: "banned" })).users.some((u) => u.uid === cat.uid)], [1, true, true], "lists");

  const u = await see("user.get", { uid: cat.uid });
  is([u.record.map((r) => r.value), u.wallet.map((w) => w.amount), u.items, u.oldNames[0].nickname, u.ban.days, u.steps.leave, u.mail[0].subject, u.warnings.length],
    [["Lv.1", "20회", "25%", "50% (6/12회)", "3턴"], [70, 1, 0], [{ id: "border:bolt", name: "테두리 「볼트」" }], "옛냥", 7, { prior: 1, step: 1 }, "선물", 4], "one player");
  await see("user.get", { uid: cat.uid });
  const log = await see("audit.list", { kind: "view" });
  is([log.entries.length, log.entries[0].what, log.entries[0].by, log.more], [1, "유저 상세 열람: '관리냥'", "관리자", false], "looked at twice, written down once");
  const lines = Array.from({ length: 40 }, (_, i) => set(`hqLog/z${i}`, { at: at(DAY + (i >> 1) * MIN), by: "x", name: "관리자", kind: "system", what: `일 ${i}`, why: "" }));
  await write(owner, ...lines);
  const first = await see("audit.list"), second = (await ask(ok, "audit.list", { before: first.entries.at(-1).id })).data;
  is([first.entries.length, first.more, second.entries.length, second.more, new Set([...first.entries, ...second.entries].map((e) => e.id)).size], [30, true, 11, false, 41], "pages meet even at the same moment");

  const card = (await see("report.list")).reports.find((r) => r.uid === cat.uid && r.state === "open");
  is([card.reporters, card.category, card.banned, card.steps.leave.prior], [3, "leave", true, 1], "reports");
  is((await see("error.list")).errors.find((e) => e.text === "hq boom")?.version, "안드로이드 2", "errors");
  is((await see("suspect.list")).suspects.filter((s) => s.uid === cat.uid).map((s) => s.kind).sort(), ["다수 신고", "비정상 기록", "비정상 챌린지", "탈주율"], "suspects");
  const n = await see("notice.get"), line = n.switches.find((s) => s.id === "line");
  is([n.notices[0].on, line.on, line.by, line.why, n.versions.map((v) => [v.min, v.latest])], [true, false, "관리자", "점검", [[null, null], ["1", "2"], [null, null]]], "notices and switches");
  is((await see("season.get")).lines[0], ["1위 '관리냥'", "코인 30개"], "last season");
  const o = await see("overview"), n0 = (label) => o.metrics.find((m) => m.label === label).value;
  is([n0("현재 접속자") >= 1, n0("오늘 가입자") >= 1, n0("미처리 신고") >= 1, n0("정지 중") >= 1, o.paused, (await ask(ok, "todo")).data.items.length, (await see("todo")).items.length >= 2], [true, true, true, true, ["한 줄 승부"], 0, true], "the front page");

  // Only HQ's page may call it, and only it: the game's own functions stay closed to that page.
  // A browser lets a page through when the answer names that page. (With one address allowed, it is named to everybody.)
  const lets = async (name, origin, port = PORTS.real) => {
    const r = await fetch(`http://127.0.0.1:${port}/${name}`, { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST" } });
    return [origin, "*"].includes(r.headers.get("access-control-allow-origin"));
  };
  is([await lets("admin", "https://hq.example"), await lets("admin", "https://hq2.example", PORTS.strict), await lets("shop", "https://hq.example"), await lets("shop", "https://emalration2-sketch.github.io")], [true, true, false, true], "who may call");
  is([await lets("admin", "https://evil.example"), await lets("admin", "https://emalration2-sketch.github.io")], [false, false], "not the game's page either");
  // With App Check on, the game's functions want its token; HQ has none and still gets in.
  const strict = async (name, data) => { const r = await fetch(`http://127.0.0.1:${PORTS.strict}/${name}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${boss.token}` }, body: JSON.stringify({ data }) }); return [r.status, (await r.json()).result?.ok ?? null]; };
  is([await strict("admin", { v: 1, action: "whoami" }), await strict("shop", { act: "draw" })], [[200, true], [401, null]], "App Check");

  await write(owner, del(`hqAccounts/${boss.uid}`));
  is([await code(boss, "whoami"), await code(ok, "whoami")], ["forbidden", "ok"], "taken off the list: at once");
  await write(owner, set("hq/link", { on: false }));
  is(await code(ok, "whoami"), "unlinked", "switched off: at once");
  await write(owner, del("config/app"), del("config/notice"), del("hq/link"));
}
