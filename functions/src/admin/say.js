// Amounts, days and times as the admin site reads them, and what an operator types into it.
import { no } from "./refuse.js";

export const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, KST = 9 * HOUR;
export const num = (n) => n.toLocaleString("ko-KR");
export const dayOf = (t) => Math.floor((t + KST) / DAY);
export const dayStart = (t) => dayOf(t) * DAY - KST;
export const isNight = (t) => new Date(t + KST).getUTCHours() < 8;
export const dayText = (t) => { const d = new Date(t + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
export function clock(t) {
  const d = new Date(t + KST), h = d.getUTCHours();
  return `${dayText(t)} ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}
export const quote = (name) => `'${name}'`;
/** Does the word end in a consonant? (을/를, 은/는) */
const closed = (word) => { const c = word.charCodeAt(word.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };

const OURS = /^(.+\.)?pixelroom\.co\.kr$/i;
/** A line from the operator. Links only to our own site: a stolen account must not send players elsewhere. */
export function words(v, label, max, need) {
  const s = typeof v === "string" ? v.trim() : "";
  if (need && !s) no(label === "사유" ? "reason_required" : "invalid", `${label}${closed(label) ? "을" : "를"} 입력해 주세요.`);
  if (s.length > max) no("invalid", `${label}${closed(label) ? "은" : "는"} ${max}자까지 입력할 수 있습니다.`);
  const links = s.match(/[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.[a-z]{2,}/giu) ?? [];
  if (/:\/\//.test(s.replace(/https:\/\/(www\.)?pixelroom\.co\.kr(?![\w.@:-])/gi, "")) || links.some((x) => !OURS.test(x))) no("invalid", `${label}에는 픽셀룸 주소만 넣을 수 있습니다.`);
  return s;
}
export const reasonOf = (req, need = true) => words(req.reason, "사유", 200, need);
export const isId = (v) => typeof v === "string" && /^[\w-]{1,64}$/.test(v);
