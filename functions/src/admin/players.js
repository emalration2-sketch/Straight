// Players, as HQ shows them.
import { levelPath, ms, nickPath, nickRecordPath, seasonPath, statsPath, userPath, walletPath } from "../docs.js";
import { nickOf } from "../looks.js";
import { nickKey } from "../nick.js";
import { rankIndex, seasonOf } from "../progress.js";
import { ID } from "../store.js";
import { jobView, openJobs } from "./jobs.js";
import { logLook } from "./log.js";
import { itemName, mailedItems } from "./names.js";
import { no } from "./refuse.js";
import { allRules, banOf, sanctionsOf, stepsOf } from "./rules.js";
import { banJobOf, blockPath } from "./sanctions.js";

const DAY = 86400000, MOST = 20;
/** Someone whose game was open in the last five minutes is here now (every game of the company counts so). */
export const HERE = 5 * 60000;
export const LOW_TURNS = 5;      // CHALLENGE_MIN_TURNS in index.html: a challenge can't be finished in fewer
const NO_NICK = "(닉네임 없음)";
export const recordKey = (now) => `s${seasonOf(now).replace("-", "")}`;
/** This season's online games and how many of them were left -> { games, leaves, rate, high } */
export function leavesOf(rec, now) {
  const o = rec?.ss?.[recordKey(now)] ?? {}, games = Number(o.games) || 0, leaves = Number(o.leaves) || 0;
  return { games, leaves, rate: games ? Math.round((leaves / games) * 100) : 0, high: games >= 10 && leaves / games >= 0.3 };
}
const row = (now, uid, user, seen, ban, login) => {
  const at = ms(seen?.at) || login?.seenAt || 0;
  return {
    uid, nickname: nickOf(user) ?? NO_NICK, login: login?.login ?? "기타", joinedAt: ms(user?.createdAt) || login?.joinedAt || 0, seenAt: at,
    online: seen?.online === true && now - at < HERE, banned: !!banOf(ban, now),
  };
};
async function rowsOf(deps, uids) {
  const now = deps.now(), n = uids.length;
  const [docs, logins] = await Promise.all([deps.store.many(["users", "presence", "bans"].flatMap((col) => uids.map((uid) => `${col}/${uid}`))), deps.loginsOf(uids)]);
  return uids.map((uid, i) => row(now, uid, docs[i], docs[n + i], docs[2 * n + i], logins[uid]));
}
/** uid -> nickname, for lists that only know the uid */
export async function nicksOf(deps, uids) {
  const users = await deps.store.many(uids.map(userPath));
  return Object.fromEntries(uids.map((uid, i) => [uid, nickOf(users[i]) ?? NO_NICK]));
}

/** By the beginning of a nickname, or the whole uid. */
export async function findPlayers(deps, query) {
  const words = typeof query === "string" ? query.trim() : "";
  if (!words) no("invalid", "닉네임을 입력해 주세요.");
  if (words.length > 128) no("invalid", "닉네임이 너무 깁니다.");
  const key = nickKey(words), byId = /^[A-Za-z0-9]{20,128}$/.test(words) ? await deps.store.read(userPath(words)) : null;
  const names = /^(\.{1,2}|__.*__)$|\//.test(key) ? [] : await deps.store.rows("nicknames", { where: [[ID, ">=", key], [ID, "<", `${key}\uf8ff`]], limit: MOST });
  return { users: await rowsOf(deps, [...new Set([...(byId ? [words] : []), ...names.map((r) => r.data.uid).filter(Boolean)])]) };
}
export async function listPlayers(deps, kind) {
  if (kind !== "joined" && kind !== "banned") no("invalid", "목록 종류를 선택해 주세요.");
  const rows = kind === "joined" ? await deps.store.rows("users", { order: "createdAt", desc: true, limit: MOST })
    : await deps.store.rows("bans", { where: [["until", ">", new Date(deps.now())]], order: "until", desc: true, limit: MOST });
  return { users: (await rowsOf(deps, rows.map((r) => r.id))).sort((a, b) => b.joinedAt - a.joinedAt) };
}

/** The last 20 letters: the personal ones, and the events a reward was taken from. */
async function mailOf(deps, uid, now) {
  const [letters, taken] = await Promise.all(["letters", "mail"].map((sub) => deps.store.rows(`users/${uid}/${sub}`, { order: "at", desc: true, limit: MOST })));
  const at = new Map([...taken, ...letters].map((r) => [r.id, ms(r.data.at)])), got = new Set(taken.map((r) => r.id));
  const ids = [...at.keys()].sort((a, b) => at.get(b) - at.get(a)).slice(0, MOST);
  const sent = await deps.store.many(ids.map((id) => `campaigns/${id}`));
  return ids.map((id, i) => {
    const c = sent[i], note = c?.rewardKind === "notice";
    return {
      at: at.get(id), subject: c?.title ?? "삭제된 우편", body: c?.message ?? "", text: !c || note ? "보상 없음" : c.rewardName ?? "",
      state: got.has(id) ? (note ? "확인" : "수령") : c && ms(c.claimUntil ?? c.keepUntil) > now ? (note ? "미확인" : "미수령") : "기간 만료",
    };
  });
}

export async function openPlayer(deps, who, uid, state) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9]{1,128}$/.test(uid)) no("not_found", "유저를 찾을 수 없습니다.");
  const { store } = deps, now = deps.now(), season = seasonOf(now), user = await store.read(userPath(uid));
  if (!user) no("not_found", "유저를 찾을 수 없습니다.");
  const nickname = nickOf(user) ?? NO_NICK;
  await logLook(deps, who, uid, nickname);

  const [docs, logins, mail, mailed, sanctionRows, about, sent, { violations }, jobs] = await Promise.all([
    store.many([`presence/${uid}`, `bans/${uid}`, walletPath(uid), `entitlements/${uid}`, statsPath(uid), levelPath(uid), seasonPath(season, uid), nickRecordPath(uid), `suspicious/${uid}`, nickPath(nickKey(nickname)), blockPath(uid)]),
    deps.loginsOf([uid]), mailOf(deps, uid, now), mailedItems(deps, uid),
    store.rows("sanctions", { where: [["uid", "==", uid]], limit: 200 }), store.rows("reports", { where: [["target", "==", uid]], limit: 200 }), store.rows("reports", { where: [["from", "==", uid]], limit: 500 }),
    allRules(deps), openJobs({ get: store.read, state }),
  ]);
  const [seen, ban, wallet, ent, stats, level, best, nickRecord, odd, nick, block] = docs, pending = banJobOf(jobs, uid);
  const rec = stats?.rec ?? user.record ?? {}, games = Number(rec.games) || 0, left = leavesOf(rec, now), turns = best?.bestTurns;
  const record = [
    { label: "레벨", value: `Lv.${rankIndex(level?.lp ?? 0) + 1}` },
    { label: "플레이 수", value: `${games.toLocaleString("ko-KR")}회` },
    { label: "승률", value: games ? `${Math.round(((Number(rec.wins) || 0) / games) * 100)}%` : "기록 없음" },
    { label: "이번 시즌 탈주율", value: left.games ? `${left.rate}% (${left.leaves}/${left.games}회)` : "기록 없음", warn: left.high ? "30% 이상입니다" : undefined },
    { label: "이번 시즌 챌린지", value: turns ? `${turns}턴` : "기록 없음", warn: turns < LOW_TURNS ? "나올 수 없는 기록입니다" : undefined },
  ].map((r) => ({ ...r, warn: r.warn ?? null }));
  const oldNames = (nick?.uid === uid && Array.isArray(nick.history) ? nick.history : []).map((h) => ({ nickname: h.nick, until: ms(h.until) })).reverse();
  const open = about.filter((r) => !r.data.status), people = new Set(open.map((r) => r.data.from)).size;
  const sanctions = sanctionsOf(sanctionRows, violations), nickSanctions = sanctionRows.filter((r) => r.data.cat === "nick" && r.data.nth === 1);
  return {
    ...row(now, uid, user, seen, ban, logins[uid]), slots: null, oldNames, nickTicketAt: ms(nickSanctions[0]?.data.at) || null,
    warnings: [
      ...record.filter((r) => r.warn).map((r) => `${r.label} ${r.value}: ${r.warn}`), ...(odd?.flags ?? []).map((f) => `기기에 저장된 기록: ${f}`),
      ...(oldNames.length >= 3 ? ["닉네임을 자주 변경했습니다."] : []), ...(people >= 3 ? [`서로 다른 유저 ${people}명의 미처리 신고가 있습니다.`] : []),
    ],
    record,
    wallet: [
      { id: "coin", name: "코인", unit: "개", amount: Number(wallet?.coins) || 0 },
      { id: "member", name: "멤버십", unit: "일", amount: Math.max(0, Math.ceil((Math.max(ms(wallet?.membershipUntil), ms(ent?.membershipUntil)) - now) / DAY)) },
      { id: "rename", name: "무료 닉네임 변경", unit: "회", amount: nickRecord?.free ? 1 : 0 },
    ],
    items: [...new Set([...(wallet?.items ?? []), ...(ent?.items ?? []), ...mailed])].map((key) => ({ id: key, name: itemName(key) })),
    steps: stepsOf(sanctions, nickRecord, now, violations), reporter: { cleared: sent.filter((r) => r.data.result === "무혐의").length, blockedUntil: ms(block?.until) > now ? ms(block.until) : null },
    mail, posts: [], ranks: [], saves: [], restoredTo: null, ban: banOf(ban, now), sanctions, pending: pending ? jobView(pending, who, now) : null,
  };
}
