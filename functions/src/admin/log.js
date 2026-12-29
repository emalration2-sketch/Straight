// hqLog: what HQ did (written together with it, work.js) and whom it looked at (written first: no line, no look).
import { ms } from "../docs.js";
import { no } from "./refuse.js";

export const LOG_KINDS = [
  { id: "grant", name: "지급과 회수" }, { id: "event", name: "이벤트" }, { id: "sanction", name: "신고와 제재" }, { id: "issue", name: "오류와 문의" },
  { id: "system", name: "공지와 점검" }, { id: "approve", name: "승인과 비상 정지" }, { id: "view", name: "유저 열람" },
];
const SAME_LOOK = 5 * 60000, PAGE = 30, READ = 200, MOST = 5000;

/** One line for each time an account opens a player; opened again within five minutes is the same look. */
export async function logLook(deps, who, uid, nickname) {
  const now = deps.now(), mark = `hqSeen/${who.uid}_${uid}`;
  try {
    await deps.store.tx(async (t) => {
      const last = await t.get(mark);
      if (last && now - ms(last.at) < SAME_LOOK) return;
      t.set(mark, { at: new Date(now) });
      t.set(`hqLog/${deps.newId()}`, { at: new Date(now), by: who.uid, name: who.name, kind: "view", what: `유저 상세 열람: '${nickname}'`, why: "", to: uid });
    });
  } catch (err) {
    console.error("[admin log]", err?.code ?? err?.name);
    no("audit_failed", "작업 기록을 저장할 수 없어 실행하지 않았습니다.");
  }
}

/** Newest first, 30 at a time. Looking for a kind or a word goes back over the last MOST lines. */
export async function readLog(deps, { kind, query, before }) {
  if (kind && !LOG_KINDS.some((k) => k.id === kind)) no("invalid", "기록 종류를 선택해 주세요.");
  if (before && (typeof before !== "string" || !/^[\w-]{1,64}$/.test(before))) no("invalid", "기록을 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  const words = typeof query === "string" ? query.trim() : "";
  if (words.length > 30) no("invalid", "검색어는 30자까지 입력할 수 있습니다.");
  const from = before ? await deps.store.read(`hqLog/${before}`) : null;
  if (before && !from) no("not_found", "기록을 찾을 수 없습니다. 화면을 새로고침해 주세요.");
  const found = [], all = !kind && !words, step = all ? PAGE + 1 : READ;
  let after = from ? { value: from.at, id: before } : undefined;
  for (let n = 0; n < MOST && found.length <= PAGE; n += step) {
    const rows = await deps.store.rows("hqLog", { order: "at", desc: true, limit: step, after });
    found.push(...rows.filter(({ data: d }) => (!kind || d.kind === kind) && (!words || [d.what, d.why, d.name].some((x) => String(x ?? "").includes(words)))));
    if (rows.length < step) break;
    after = { value: rows.at(-1).data.at, id: rows.at(-1).id };
  }
  return {
    entries: found.slice(0, PAGE).map(({ id, data: d }) => ({ id, at: ms(d.at), by: d.name, kind: d.kind, what: d.what, why: d.why })),
    more: found.length > PAGE, kinds: LOG_KINDS,
  };
}
