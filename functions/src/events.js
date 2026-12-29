// Events: the company's admin site picks a kind and a period, everything else is fixed here. Shared by the
// page (index.html, ?v=) and the server (eventsNow in input.js).
//   config/events  { mission: { id, start, end, weekend }, … }  one place for each kind; times in ms
//     weekend  open only on Saturdays and Sundays (KST) of the period
// The page only tells what is on. Coins and prices are worked out again by the server, and attendance by
// firestore.rules (isAttend). A document that can't be read means no events.

/** sale: it touches what is sold, so the approver has to agree · days: what it needs at least */
export const EVENTS = [
  { id: "mission", name: "미션 코인 두 배", text: "일일 · 주간 · 월간 미션의 코인을 두 배로 지급해요." },
  { id: "attend", name: "출석 코인 두 배", text: "출석 코인을 두 배로 지급해요." },
  { id: "level", name: "레벨 점수 두 배", text: "게임이 끝나면 LP를 두 배로 지급해요. 시즌 LP는 제외해요." },
  { id: "win", name: "승리 보너스", text: "승리할 때마다 1코인을 지급해요. 하루 3회까지예요." },
  { id: "stamp", name: "도장 모으기", text: "하루 한 판을 끝내면 도장 1개를 지급해요.", days: 7 },
  { id: "box", name: "랜덤 상자 할인", text: "랜덤 상자를 120코인에 열 수 있어요.", sale: true },
  { id: "bundle", name: "이달의 묶음 할인", text: "이달의 묶음을 40코인 할인해요.", sale: true },
  { id: "draw", name: "무료 뽑기", text: "랜덤 상자를 1회 무료로 열 수 있어요.", sale: true },
  { id: "nick", name: "닉네임 변경 할인", text: "닉네임을 245코인에 변경할 수 있어요.", sale: true },
];
export const TIMES = 2;                                 // 미션, 출석, 레벨 (firestore.rules has it too)
export const WIN_COINS = 1, WINS_A_DAY = 3;
export const STAMP_COINS = { 3: 3, 5: 5, 7: 10 }, STAMPS = 7;
export const BOX_PRICE = 120, BUNDLE_OFF = 40, NICK_PRICE = 245;

const DAY = 86400000, KST = 32400000;
const isWeekend = (now) => [0, 6].includes(new Date(now + KST).getUTCDay());
export const openNow = (e, now) => now >= e.start && now < e.end && (!e.weekend || isWeekend(now));
/** config/events as it should be, whatever is there: only known kinds with a real period. */
export function readEvents(doc) {
  const whole = (n) => Number.isSafeInteger(n) && n > 0;
  return Object.fromEntries(EVENTS.map(({ id }) => [id, doc?.[id]])
    .filter(([, e]) => e && typeof e.id === "string" && whole(e.start) && whole(e.end) && e.start < e.end)
    .map(([kind, e]) => [kind, { id: e.id, start: e.start, end: e.end, weekend: e.weekend === true }]));
}
/** The ones that are open now. events = readEvents() */
export const liveEvents = (events, now) => Object.fromEntries(Object.entries(events).filter(([, e]) => openNow(e, now)));
/** When an open event closes: a weekend one at the end of its Sunday. */
export function closesAt(e, now) {
  if (!e.weekend) return e.end;
  const day = Math.floor((now + KST) / DAY), monday = (day + (new Date(now + KST).getUTCDay() === 6 ? 2 : 1)) * DAY - KST;
  return Math.min(e.end, monday);
}
/** On how many days (KST) of the period it is open. */
export function openDays({ start, end, weekend }) {
  let n = 0;
  for (let day = Math.floor((start + KST) / DAY); day * DAY - KST < end; day++) if (!weekend || isWeekend(day * DAY - KST)) n++;
  return n;
}

/* ---------------- 승리 보너스, 도장 모으기: paid with the game that earns them ---------------- */
// stats/{uid}.ev = { win: { day, n }, stamp: { id: the event's, day: of the last stamp, n } }
/** One finished game -> { ev: what to keep, coins, told: what the result screen says } */
export function eventGame(ev, live, day, won) {
  const next = { ...ev }, told = {};
  let coins = 0;
  if (live.win && won) {
    const n = next.win?.day === day ? next.win.n : 0;
    if (n < WINS_A_DAY) {
      next.win = { day, n: n + 1 };
      told.win = { n: n + 1, coins: WIN_COINS };
      coins += WIN_COINS;
    }
  }
  if (live.stamp) {
    const kept = next.stamp?.id === live.stamp.id ? next.stamp : { id: live.stamp.id, day: 0, n: 0 };
    if (kept.day < day && kept.n < STAMPS) {
      const n = kept.n + 1, got = STAMP_COINS[n] ?? 0;
      next.stamp = { id: kept.id, day, n };
      told.stamp = { n, coins: got };
      coins += got;
    }
  }
  return { ev: next, coins, told };
}
