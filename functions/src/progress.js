// Levels, missions and the Korean calendar they run on. Shared by the game page (index.html imports
// this file) and the server, which is the only one that writes them (judge.js).

/* ---------------- calendar (KST) ---------------- */
const kst = (now) => new Date(now + 32400000);
export const kstDay = (now) => Math.floor((now + 32400000) / 86400000);
export const kstWeek = (now) => Math.floor((kstDay(now) + 3) / 7);   // day 0 was a Thursday: weeks start on Monday
export const kstMonth = (now) => kst(now).getUTCFullYear() * 12 + kst(now).getUTCMonth() + 1;
export const dayKey = (now) => kst(now).toISOString().slice(0, 10);
export const seasonOf = (now) => dayKey(now).slice(0, 7);
export const lastSeasonOf = (now) => seasonOf(Date.parse(`${seasonOf(now)}-01T00:00:00+09:00`) - 1);
/** 주간 이벤트: one special rule per week, in this order (names in index.html). */
export const WEEKLY_IDS = ["prism3", "jokers4", "nojoker", "bombs", "rainbow", "twice", "six", "down", "upside", "redlight"];
export const weeklyId = (now) => WEEKLY_IDS[kstWeek(now) % WEEKLY_IDS.length];

/* ---------------- levels ---------------- */
// Lifetime LP in levels/{uid} {lp}, never reset and only going up: a win pays 5 + a weight per
// opponent, a loss or draw 1, a quit 0, a finished challenge 6. LP earned past Lv.10 is season LP
// (ranks/{season}/players/{uid} {rp}).
export const RANK_FLOORS = [0, 30, 80, 160, 300, 500, 800, 1300, 2000, 3200];   // Lv.1..Lv.10
export const RANK_MAX_LP = RANK_FLOORS[RANK_FLOORS.length - 1];
export const CHALLENGE_LP = 6;
const LP_WEIGHTS = { easy: 2, normal: 4, hard: 7, human: 10 };
export function rankIndex(lp) {
  let i = 0;
  while (i + 1 < RANK_FLOORS.length && lp >= RANK_FLOORS[i + 1]) i++;
  return i;
}
/** LP for winning this finished game: a weight for each opponent (2:2: the other side). A seat a
 *  person left counts as the easy AI that took it over. */
export const winLp = (g, seat) => g.players.reduce((lp, p, i) => lp + (i === seat || (g.team && i % 2 === seat % 2) ? 0
  : p.aiTakeover ? LP_WEIGHTS.easy : p.isAI ? LP_WEIGHTS[g.aiDifficulty] : LP_WEIGHTS.human), 5);
/** at = { lp, srp } -> what the result screen shows: { delta, before, after, seasonGain, seasonLp, up }.
 *  twice: the 레벨 점수 두 배 event, `extra` is what it added. Only up to Lv.10: season LP is a ranking. */
export function addLp(at, gain, twice = false) {
  const toLevel = Math.max(0, Math.min(gain, RANK_MAX_LP - at.lp)), extra = twice ? Math.max(0, Math.min(gain, RANK_MAX_LP - at.lp - toLevel)) : 0;
  const after = at.lp + toLevel + extra;
  return { delta: gain + extra, before: at.lp, after, seasonGain: gain - toLevel, seasonLp: at.srp + gain - toLevel, up: rankIndex(after) > rankIndex(at.lp), ...(extra ? { extra } : {}) };
}

/* ---------------- missions ---------------- */
// Each period has three missions (one per slot, the same for everyone) and pays `each` coins per
// mission. keyF / doneF: the wallet fields that remember what was claimed.
export const MISSION_PERIODS = [
  { id: "day", name: "일일 미션", reset: "매일 밤 12시 초기화", each: 1, keyF: "missionDay", doneF: "missionDone", cur: kstDay, seed: (now) => dayKey(now),
    slots: [
      [{ k: "games", n: 3, t: "3판 플레이하기" }, { k: "games", n: 5, t: "5판 플레이하기" }],
      [{ k: "wins", n: 1, t: "1승 하기" }, { k: "wins", n: 3, t: "3승 하기" }, { k: "hardWins", n: 1, t: "어려움 AI 이기기" }],
      [{ k: "jokersBanked", n: 2, t: "조커 2번 내려놓기" }, { k: "prismBanked", n: 3, t: "프리즘 카드 3장 모으기" }, { k: "bombsUsed", n: 1, t: "폭탄 1번 쓰기" }, { k: "challengeClears", n: 1, t: "오늘의 챌린지 완성하기" }],
    ] },
  { id: "week", name: "주간 미션", reset: "매주 월요일 초기화", each: 5, keyF: "missionWeek", doneF: "missionWeekDone", cur: kstWeek, seed: (now) => `week-w${kstWeek(now)}`,
    slots: [
      [{ k: "games", n: 10, t: "10판 플레이하기" }, { k: "games", n: 15, t: "15판 플레이하기" }],
      [{ k: "wins", n: 5, t: "5승 하기" }, { k: "hardWins", n: 3, t: "어려움 AI 3번 이기기" }],
      [{ k: "jokersBanked", n: 5, t: "조커 5번 내려놓기" }, { k: "prismBanked", n: 10, t: "프리즘 카드 10장 모으기" }, { k: "bombsUsed", n: 3, t: "폭탄 3번 쓰기" }, { k: "challengeClears", n: 3, t: "챌린지 3번 완성하기" }],
    ] },
  { id: "month", name: "월간 미션", reset: "매달 1일 초기화", each: 10, keyF: "missionMonth", doneF: "missionMonthDone", cur: kstMonth, seed: (now) => `month-${seasonOf(now)}`,
    slots: [
      [{ k: "games", n: 30, t: "30판 플레이하기" }],
      [{ k: "wins", n: 15, t: "15승 하기" }, { k: "hardWins", n: 8, t: "어려움 AI 8번 이기기" }],
      [{ k: "prismBanked", n: 25, t: "프리즘 카드 25장 모으기" }, { k: "jokersBanked", n: 15, t: "조커 15번 내려놓기" }, { k: "challengeClears", n: 7, t: "챌린지 7번 완성하기" }],
    ] },
];
/** This period's three missions. rng = seededRng from engine.js */
export function periodMissions(P, now, seededRng) {
  const rng = seededRng(`straight-mission-${P.seed(now)}`);
  return P.slots.map((slot) => slot[Math.floor(rng() * slot.length)]);
}
/** What a player did this period, from stats/{uid}.miss = { day: { cur, n: { games: 2, … } }, … } */
export function periodCounts(miss, P, now) {
  const m = miss && miss[P.id];
  return m && m.cur === P.cur(now) ? m.n : {};
}
/** Adds one game's counts to every period. */
export function addCounts(miss, now, add) {
  return Object.fromEntries(MISSION_PERIODS.map((P) => {
    const n = { ...periodCounts(miss, P, now) };
    for (const [k, v] of Object.entries(add)) if (v) n[k] = (n[k] || 0) + v;
    return [P.id, { cur: P.cur(now), n }];
  }));
}
