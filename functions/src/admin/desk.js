// What waits for the operator: reports, errors on players' screens, records that look wrong.
import { createHash } from "node:crypto";
import { ms } from "../docs.js";
import { kstDay, seasonOf } from "../progress.js";
import { leavesOf, LOW_TURNS, nicksOf, recordKey } from "./players.js";
import { allRules, banOf, catOfReason, sanctionsOf, stepsOf } from "./rules.js";
import { blockPath } from "./sanctions.js";

const DAY = 86400000, READ = 200;
const newest = (rows) => rows.reduce((at, r) => Math.max(at, ms(r.data.at)), 0);
function grouped(rows, keyOf) {
  const groups = new Map();
  for (const r of rows) {
    const key = keyOf(r.data);
    if (groups.has(key)) groups.get(key).push(r); else groups.set(key, [r]);
  }
  return groups;
}

/** Every report nobody has dealt with, newest first. A waiting one has no status, which can't be asked for:
 *  all of them minus the handled ones says how many there are, and reading stops when they are found. */
async function waiting(deps) {
  const [all, done] = await Promise.all([deps.store.count("reports"), deps.store.count("reports", [["status", ">", ""]])]);
  const found = [];
  for (let after, more = true; more && found.length < all - done;) {
    const rows = await deps.store.rows("reports", { order: "at", desc: true, limit: READ, after });
    found.push(...rows.filter((r) => !r.data.status));
    more = rows.length === READ;
    after = more ? { value: rows.at(-1).data.at, id: rows.at(-1).id } : undefined;
  }
  return found;
}
/** One card for a player and a violation, however many reported it. */
const cards = (rows) => [...grouped(rows, (r) => `${r.target}.${catOfReason(r.reason)}`)].map(([id, group]) => {
  const { target, targetNick, reason } = group[0].data;
  return {
    id, uid: target, nickname: targetNick, kind: reason, category: catOfReason(reason), text: group.map((r) => r.data.memo).find(Boolean) || "내용 없음",
    from: [...new Set(group.map((r) => r.data.from))], at: newest(group),
  };
});
/** The one that has waited longest first. */
export const openReports = async (deps) => cards(await waiting(deps)).sort((a, b) => a.at - b.at);

export async function listReports(deps) {
  const now = deps.now(), { store } = deps;
  const [open, doneRows, { violations }] = await Promise.all([openReports(deps), store.rows("reports", { order: "doneAt", desc: true, limit: 50 }), allRules(deps)]);
  const uids = [...new Set(open.map((r) => r.uid))], froms = [...new Set(open.flatMap((r) => r.from))];
  const [docs, sanctions, sent] = await Promise.all([
    store.many(["bans", "nickRecords"].flatMap((col) => uids.map((uid) => `${col}/${uid}`))),
    Promise.all(uids.map((uid) => store.rows("sanctions", { where: [["uid", "==", uid]], limit: 200 }))),
    Promise.all(froms.slice(0, 100).map((uid) => store.rows("reports", { where: [["from", "==", uid]], limit: 200 }))),
  ]);
  // Who reported without a reason three times or more.
  const cleared = Object.fromEntries(froms.slice(0, 100).map((uid, i) => [uid, { n: sent[i].filter((r) => r.data.result === "무혐의").length, nickname: sent[i][0]?.data.fromNick ?? "" }]));
  const often = Object.keys(cleared).filter((uid) => cleared[uid].n >= 3), blocks = await store.many(often.map(blockPath));
  const blockedUntil = (uid) => { const until = ms(blocks[often.indexOf(uid)]?.until); return until > now ? until : null; };
  const none = { slots: null, dueAt: null, post: null };
  return {
    reports: [
      ...open.map(({ from, ...r }) => {
        const i = uids.indexOf(r.uid);
        return {
          ...r, ...none, reporters: from.length, state: "open", result: null, banned: !!banOf(docs[i], now),
          steps: stepsOf(sanctionsOf(sanctions[i], violations), docs[uids.length + i], now, violations), sameOpen: open.filter((x) => x.uid === r.uid).length - 1,
          doubtful: from.filter((uid) => often.includes(uid)).map((uid) => ({ uid, nickname: cleared[uid].nickname, cleared: cleared[uid].n, blockedUntil: blockedUntil(uid) })),
        };
      }),
      ...doneRows.map(({ id, data: r }) => ({
        ...none, id, uid: r.target, nickname: r.targetNick, kind: r.reason, category: catOfReason(r.reason), text: r.memo || "내용 없음", reporters: 1, at: ms(r.at),
        state: "done", result: r.result ?? "", banned: false, steps: {}, sameOpen: 0, doubtful: [],
      })),
    ],
  };
}

const HOMES = { ios: "아이폰", android: "안드로이드", web: "웹" };
const deviceOf = (ua) => (/iPad/.test(ua) ? "아이패드" : /iPhone/.test(ua) ? "아이폰" : /Android/.test(ua) ? "안드로이드" : /Windows/.test(ua) ? "윈도우 PC" : /Mac/.test(ua) ? "맥" : "기타");
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 20), textOf = (e) => e.msg || "(내용 없음)";
export const errorId = (e) => hash(textOf(e));
export const errorRows = (deps) => deps.store.rows("errorLogs", { order: "at", desc: true, limit: 300 });
/** The last 300 errors, the same ones together. They are erased when the operator has seen them: all are new. */
export async function listErrors(deps) {
  return [...grouped(await errorRows(deps), textOf)].map(([text, group]) => {
    const e = group[0].data, [home, v] = String(e.app ?? "").split(" "), users = new Map(group.filter((r) => r.data.uid).map((r) => [r.data.uid, r.data.nick || "(닉네임 없음)"]));
    return {
      id: hash(text), text, count: group.length, src: "app", screen: e.screen || "알 수 없음",
      version: v ? `${HOMES[home] ?? home} ${v}` : "버전 모름", device: deviceOf(e.ua ?? ""), users: [...users].slice(0, 5).map(([uid, nickname]) => ({ uid, nickname })), at: newest(group), state: "new",
    };
  });
}

const SEEN = 7 * DAY;
export const ackPath = (x) => `hqAcks/${hash(x.id)}`;
/** The same signs the operator tool looks at (renderOpSuspects in index.html). One that somebody has looked at
 *  ("ack") is new again when its number has changed, a week later at the earliest. */
export async function listSuspects(deps) {
  const now = deps.now(), { store } = deps;
  const [flagged, quick, leavers, reported] = await Promise.all([
    store.rows("suspicious", { order: "at", desc: true, limit: READ }),
    store.rows(`seasons/${seasonOf(now)}/players`, { where: [["bestTurns", "<", LOW_TURNS]], limit: READ }),
    store.rows("stats", { where: [[`rec.ss.${recordKey(now)}.leaves`, ">=", 3]], limit: READ }),
    store.rows("reports", { where: [["at", ">=", new Date(now - 7 * DAY)]], order: "at", desc: true, limit: 1000 }),
  ]);
  const out = [
    ...flagged.filter((r) => r.data.flags?.length).map((r) => ({ uid: r.id, nickname: r.data.nick, kind: "비정상 기록", value: `${r.data.flags.length}건`, note: r.data.flags.join(", "), at: ms(r.data.at) })),
    ...quick.map((r) => ({ uid: r.id, nickname: r.data.name, kind: "비정상 챌린지", value: `${r.data.bestTurns}턴`, note: "나올 수 없는 기록입니다", at: Date.parse(`${r.data.lastDay}T00:00:00+09:00`) || (kstDay(now) * DAY - 9 * 3600000) })),
    ...leavers.map((r) => ({ r, left: leavesOf(r.data.rec, now) })).filter((x) => x.left.high)
      .map(({ r, left }) => ({ uid: r.id, nickname: "", kind: "탈주율", value: `${left.rate}%`, note: `이번 시즌 온라인 ${left.games}회 중 ${left.leaves}회`, at: ms(r.data.at) })),
    ...[...grouped(reported, (r) => r.target)].map(([uid, group]) => ({ uid, nickname: group[0].data.targetNick, kind: "다수 신고", people: new Set(group.map((r) => r.data.from)).size, note: "최근 7일", at: newest(group) }))
      .filter((x) => x.people >= 3).map(({ people, ...x }) => ({ ...x, value: `${people}명` })),
  ];
  const nameless = [...new Set(out.filter((x) => !x.nickname).map((x) => x.uid))], nicks = await nicksOf(deps, nameless);
  const all = out.map((x) => ({ ...x, id: `${x.uid}.${x.kind}`, nickname: x.nickname || nicks[x.uid] })), acks = await store.many(all.map(ackPath));
  return all.map((x, i) => ({ ...x, state: acks[i] && (acks[i].value === x.value || now - ms(acks[i].at) < SEEN) ? "ack" : "new" })).sort((a, b) => b.at - a.at);
}
