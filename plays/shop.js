// 상점: 랜덤 상자, 이달의 묶음, 시즌 한정 and the membership. What a draw shows and what things cost is
// decided by the server (functions/src/shop.js); docs/2026-12-29-random-box.md says what was agreed.
let G, S, body = null, view = "", from = "", busy = false;
const INK = "#1A1423";
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("low-power");
const coin = (n) => `${G.COIN_SVG}<b>${n.toLocaleString()}</b>`;
const wallet = () => G.account().wallet;
const box = () => G.account().box || {};
const left = () => S.Sets.partsLeft(S.owned());
const freeDraws = () => S.Sets.drawsLeft(box().free, S.memberUntil(), G.serverNow());

/* ---------------- drawings ---------------- */
const star = (x, y, r) => "M" + Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * .52 : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join("L") + "Z";
/** The back of the cards of the box: the same for everything that can come. */
function backArt() {
  const pips = [["PINK", 24, 30], ["BLUE", 76, 30], ["YELLOW", 24, 110], ["GREEN", 76, 110]];
  return `<rect x="3" y="3" width="94" height="134" rx="10" fill="#fff" stroke="${INK}" stroke-width="5"/><rect x="11" y="11" width="78" height="118" rx="5" fill="#5B2BD9" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M12.500 88L87.500 42V122.500A5 5 0 0 1 82.500 127.500H17.500A5 5 0 0 1 12.500 122.500Z" fill="#4A1FBF"/>` +
    pips.map(([c, x, y]) => `<use href="#b-${G.Art.SUITS[c].pip}" x="${x - 10}" y="${y - 10}" width="20" height="20" fill="${G.Art.SUITS[c].base}" stroke="${INK}" stroke-width="5"/>`).join("") +
    `<path d="${star(50, 71, 25)}" fill="#FFD400" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M41 66L48 63" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
}
const back = () => `<svg class="sh-back" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">${backArt()}</svg>`;
function boxArt() {
  const card = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.36)"><g transform="translate(-50 -140)">${backArt()}</g></g>`;
  const L = `stroke="${INK}" stroke-width="3.200" stroke-linejoin="round"`;
  return `<svg class="sh-art" viewBox="0 0 132 118" aria-hidden="true"><path d="M27 66H113L107 115H33Z" fill="${INK}"/>` +
    `<path d="M30 50H102L112 62H20Z" fill="#7A1440" ${L}/>` + card(45, 74, -17) + card(87, 74, 17) + card(66, 70, 0) +
    `<path d="M20 62H112L106 111H26Z" fill="#FF4F93" ${L}/><path d="M88 63.600H110.200L104.500 109.400H78Z" fill="#D92E73"/><path d="M20 62H112L106 111H26Z" fill="none" ${L}/>` +
    `<path d="M20 62L3 71L12 81L22.500 78Z" fill="#FF7FB0" ${L}/><path d="M112 62L129 71L120 81L109.500 78Z" fill="#FF7FB0" ${L}/>` +
    `<circle cx="66" cy="87" r="16" fill="#fff" ${L}/><path d="${star(66, 88, 11)}" fill="#FFD400" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="M32 70L33.500 84" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
}

/* ---------------- moving around ---------------- */
function show(name, o) {
  view = name;
  body = G.screen({ title: o.title || "상점", cls: "sh sh-" + name, coins: true, bgm: null, back: o.back || home, main: o.main });
  body.innerHTML = o.html;
  if (o.main && o.main.html) G.$("play-main-btn").innerHTML = o.main.html;
  G.$("play-main-btn").disabled = !!(o.main && o.main.off);
  G.fitTags(body);
  return body;
}
const on = (sel, fn) => body.querySelectorAll(sel).forEach((b) => b.addEventListener("click", () => fn(b)));
const tap = (sel, fn) => on(sel, (b) => { G.sounds.select(); fn(b); });
const panel = (cls, html) => `<section class="sh-panel ${cls}">${html}</section>`;
const head = (title, note) => `<div class="coll-section">${title}${note ? ` <span class="sh-note">${note}</span>` : ""}</div>`;
const buyButton = (cls, html) => `<button class="btn primary sh-buy ${cls}">${html}</button>`;

function home() {
  const n = left().length, free = freeDraws(), waiting = box().open, m = S.season(), until = S.memberUntil(), now = G.serverNow();
  const drawLabel = waiting ? "이어서 고르기" : free ? "무료 뽑기" : `뽑기 ${G.COIN_SVG}<b>${S.Sets.DRAW_PRICE}</b>`;
  const boxHTML = panel("sh-box", boxArt() + `<div class="sh-say"><small>확률형 아이템</small><h2>랜덤 상자</h2>` +
    (n || waiting ? `<p>세 장 중 하나를 골라 가져요.<br>꽝과 중복은 없어요.</p>${free && !waiting ? `<p class="sh-free">👑 무료 뽑기 ${free}회 남음</p>` : ""}` : "<p>모든 아이템을 모았어요.<br>새 세트가 나오면 다시 열려요.</p>") + "</div>" +
    (n || waiting ? `<div class="sh-acts"><button class="btn sh-odds">확률 보기</button>${buyButton("sh-draw", drawLabel)}</div>` : ""));
  const end = now + S.daysLeft() * 864e5, last = S.date(Math.floor((end + 324e5) / 864e5) * 864e5 - 324e5 - 6e4);   // the last minute of the month in Korea
  const owned = S.owned();
  const bundles = S.Sets.bundlesAt(now).map((set) => {
    const price = S.Sets.bundlePrice(set, owned), all = set.parts.every((k) => owned.has(k));
    return `<section class="sh-panel sh-set" data-set="${set.id}"><h3>${S.name(set)}</h3>` +
      (all ? `<em class="set-have">모두 보유</em>` : buyButton("sh-bundle", (price < S.Sets.BUNDLE_PRICE ? `<s>${S.Sets.BUNDLE_PRICE}</s>` : "") + coin(price))) +
      `<div class="set-row">${S.row(set, true)}</div></section>`;
  }).join("");
  const season = m ? head("시즌 한정", S.daysLeft() + "일 남음") + panel("sh-season", `<b class="month-tag">${m.month}월</b><div class="set-part set-${m.kind}">${S.preview(m.kind, m.p)}</div>` +
    `<div class="sh-say"><h3>${m.name}</h3><p>${S.LABELS[m.kind]}</p></div>` + (S.has(m) ? `<em class="set-have">보유</em>` : buyButton("sh-month", coin(S.SEASON_COINS)))) : "";
  const member = head("멤버십") + panel("sh-member", `<span class="sh-crown">${G.Art.icon("crown")}</span><div class="sh-say"><h3>멤버십 30일</h3><p>${until > now ? S.date(until) + "까지 이용 중" : "무료 뽑기, 전용 세트, 테마, 표현"}</p></div>` +
    buyButton("sh-join", until > now ? "혜택 보기" : coin(S.MEMBERSHIP_COINS)));
  const keep = view === "home" && body && body.isConnected ? body.scrollTop : 0;
  show("home", { back: leave, html: boxHTML + head("이달의 묶음", last + "까지") + `<p class="sh-hint">보유한 아이템 하나마다 ${S.Sets.PART_OFF}코인을 할인해요.</p>` + bundles + season + member });
  body.scrollTop = keep;
  tap(".sh-odds", odds);
  on(".sh-draw", () => { G.sounds.select(); waiting ? cards() : draw(); });
  tap(".sh-bundle", (b) => buyBundle(S.Sets.setById(b.closest("[data-set]").dataset.set)));
  tap(".sh-month", () => S.buySeason(m, home));
  tap(".sh-join", () => S.membership());
}
function leave() { body = null; view = ""; S.leave(from); }

/** Everything that can come, with its chance, before a coin is spent. */
function odds() {
  const keys = left(), n = Math.min(S.Sets.DRAW_CARDS, keys.length), items = keys.map(S.item);
  const list = Object.keys(S.LABELS).map((kind) => {
    const some = items.filter((s) => s.kind === kind);
    const pic = (s) => kind === "avatar" ? G.avatarHTML(s.p) : kind === "pattern" ? back() : `<span class="name-tag compact ${s.p.cls}"><span class="tag-plate"><i class="td-a"></i><i class="td-b"></i><i class="td-s"></i><i class="td-c"></i><span class="name-tag-label"><span class="name-tag-text">&nbsp;</span></span></span></span>`;
    return some.length ? head(S.LABELS[kind], String(some.length)) + `<div class="sh-list l-${kind}">` + some.map((s) => `<div><span class="sh-shade${kind === "pattern" ? " card-back" : ""}">${pic(s)}</span><b>${s.name}</b></div>`).join("") + "</div>" : "";
  }).join("");
  show("odds", {
    title: "확률 보기",
    html: panel("sh-rate", `<p>세 장 안에 나올 확률은 모두 같아요.</p><strong>${(n / keys.length * 100).toFixed(2)}%</strong><small>${n} / ${keys.length}</small><p>보유한 아이템은 나오지 않아요. 보유한 아이템이 늘어나면 확률이 다시 계산돼요.</p>`) + list,
  });
}

/* ---------------- 랜덤 상자 ---------------- */
function lack() {
  const price = S.Sets.DRAW_PRICE, have = wallet().coins, note = S.earnNote();
  G.modal("코인이 부족해요", `<p class="coin-note">랜덤 상자를 열려면 ${G.COIN_SVG}<b>${price}</b>이 필요해요.<br>지금 ${G.COIN_SVG}<b>${have}</b> · <b>${price - have}</b>코인 더 필요해요.${note ? "<br>" + note : ""}</p>`,
    S.charge("💳 코인 충전", G.closeModal).concat([{ label: "닫기" }]));
}
async function draw() {
  if (busy) return;
  const free = freeDraws() > 0;
  if (!free && wallet().coins < S.Sets.DRAW_PRICE) return lack();
  await run(async () => { await S.ask({ act: "draw", free }); cards(); });
}
/** One request at a time; a refusal is told and the page is shown as it is now. */
async function run(job) {
  busy = true;
  body.classList.add("busy");
  G.$("play-main-btn").disabled = true;
  try { await job(); }
  catch (e) {
    const why = S.reason(e);
    G.sounds.invalid();
    if (!why) console.error("상점 요청 실패", e);
    G.toast(why === "coins" ? "코인이 부족해요" : why === "off_sale" ? "판매 정보가 바뀌었어요. 다시 확인해 주세요" : why === "all_owned" ? "이미 보유한 아이템이에요" : why === "open_draw" ? "뽑은 카드를 먼저 골라 주세요" : "잠시 후 다시 시도해 주세요");
    G.closeModal();
    await S.load(true).catch(() => {});
    busy = false;
    if (body && body.isConnected && G.screenOpen("play")) box().open ? cards() : home();
  }
  busy = false;
  if (body) body.classList.remove("busy");
}

/** The three cards of the open draw: all are turned at once, then one is chosen. */
function cards() {
  const d = box().open;
  if (!d) return home();
  const one = d.cards.length === 1;
  let up = false, chosen = -1;
  show("cards", {
    title: "랜덤 상자", main: { label: "뒤집기", onClick: () => up ? take() : flip() },
    html: `<h2 class="sh-ask">카드를 뒤집어 보세요</h2><div class="sh-row">` +
      d.cards.map((_, i) => `<button class="sh-card" style="--i:${i}" data-i="${i}" aria-label="카드 뒤집기"><span class="in">${back()}</span></button>`).join("") + `</div><p class="sh-sub">${one ? "" : "세 장이 한꺼번에 뒤집혀요"}</p>`,
  });
  const btn = G.$("play-main-btn"), ask = body.querySelector(".sh-ask"), sub = body.querySelector(".sh-sub"), all = [...body.querySelectorAll(".sh-card")];
  if (!one && d.cards.length < 3) sub.textContent = "카드가 한꺼번에 뒤집혀요";
  const here = body;
  function flip() {
    if (up) return;
    up = true;
    all.forEach((c, i) => {
      const s = S.item(d.cards[i]), set = S.Sets.setOf(s.key);
      c.querySelector(".in").insertAdjacentHTML("beforeend", `<span class="sh-face"><span class="sh-pic p-${s.kind}">${S.preview(s.kind, s.p)}</span><b>${s.name}</b><small>${S.LABELS[s.kind]}</small><em>${S.name(set)} 세트</em></span>`);
      c.setAttribute("aria-label", s.name);
      c.classList.add("up");
    });
    G.fitTags(here);
    G.sounds.reveal();
    btn.disabled = true;
    btn.textContent = "받기";
    setTimeout(() => {
      if (!here.isConnected || view !== "cards") return;
      ask.textContent = one ? "마지막 아이템이에요" : "하나를 골라 주세요";
      sub.textContent = one ? "" : "나머지는 상자로 돌아가요";
      if (one) choose(0);
    }, still() ? 0 : 420);
  }
  function choose(i) {
    chosen = i;
    all.forEach((c, k) => c.classList.toggle("on", k === i));
    btn.disabled = false;
  }
  function take() {
    if (chosen < 0 || busy) return;
    run(async () => {
      const r = await S.ask({ act: "pick", id: d.id, i: chosen });
      G.sounds.capture();
      got(S.item(r.got));
    });
  }
  let turned = 0;
  all.forEach((c, i) => c.addEventListener("click", () => {
    if (busy) return;
    if (!up) { turned = performance.now(); return flip(); }
    if (performance.now() - turned < 500) return;   // the second half of a double tap
    G.sounds.select();
    choose(i);
  }));
}

const again = (free) => free ? "무료로 한 번 더" : `한 번 더 ${G.COIN_SVG}<b>${S.Sets.DRAW_PRICE}</b>`;
function got(s) {
  const set = S.Sets.setOf(s.key), had = S.had(set), now = G.serverNow(), sale = S.Sets.bundlesAt(now).includes(set), n = left().length, free = freeDraws();
  if (had === 3) return whole(set, s);
  show("got", {
    title: "랜덤 상자",
    main: n ? { label: "", html: again(free), onClick: draw } : null,
    html: `<div class="sh-prize p-${s.kind}">${S.preview(s.kind, s.p)}</div><h2 class="sh-ask">${s.name}</h2><p class="sh-sub">${S.LABELS[s.kind]} 획득</p>` +
      panel("sh-set", `<h3>${S.name(set)} 세트</h3><em class="set-have">3개 중 <b>${had}개</b></em><div class="set-row">${S.row(set)}</div>`) +
      (sale ? `<p class="sh-sub">이달의 묶음 가격이 ${G.COIN_SVG}<b>${S.Sets.bundlePrice(set, S.owned())}</b>으로 내려갔어요.</p>` : s.kind === "avatar" ? `<p class="sh-sub">게임을 시작할 때 등장 동작이 나와요.</p>` : ""),
  });
}

/** A set is whole: shown worn, with the character's entrance. */
function whole(set, s) {
  const [av, pt, bd] = S.parts(set), n = left().length, free = freeDraws();
  show("whole", {
    title: s ? "랜덤 상자" : "이달의 묶음", main: { label: "한 벌 입기", onClick: () => { S.wear(set); G.toast(`<b>${S.name(set)}</b> 세트를 입었어요`); home(); } },
    html: `<h2 class="sh-ask">${S.name(set)} 세트</h2><p class="sh-sub">세 아이템을 모두 모았어요</p><div class="coll-stage at-set"><div class="coll-stage-table ${S.skin()}"><div class="coll-stage-tag">` +
      G.tag({ avatar: G.avatarHTML(av.p), name: S.myName(), vip: S.memberUntil() > G.serverNow(), border: bd.p.cls }) + `</div><div class="coll-stage-floor">` +
      [["BLUE", 4], ["PINK", 5]].map(([c, v]) => `<span class="card coll-card">${G.Art.face({ color: c }, String(v), S.patternArt(pt.p))}</span>`).join("") +
      S.preview("pattern", pt.p) + `</div></div></div>` +
      (s && n ? `<button class="btn sh-more">${again(free)}</button>` : ""),
  });
  tap(".sh-more", draw);
  G.sounds.win();
  S.enter(set, body.querySelector(".coll-stage-table"));
}

/* ---------------- 이달의 묶음 ---------------- */
function buyBundle(set) {
  const owned = S.owned(), price = S.Sets.bundlePrice(set, owned), n = set.parts.filter((k) => !owned.has(k)).length, have = wallet().coins, note = S.earnNote();
  if (box().open) { G.toast("뽑은 카드를 먼저 골라 주세요"); return cards(); }
  G.modal(`${S.name(set)}<div class="buy-kind">이달의 묶음</div>`,
    `<div class="coin-buy-preview set-row">${S.row(set, true)}</div><div class="buy-price">${n < 3 ? `<s>${S.Sets.BUNDLE_PRICE}</s>` : ""}${G.COIN_SVG}${price}<span>(영구)</span></div>` +
    (n < 3 ? `<p class="buy-have">보유하지 않은 ${n}개만 구매해요</p>` : "") +
    (have >= price ? `<p class="buy-have">보유 <b>${have.toLocaleString()}</b> → 구매 후 <b>${(have - price).toLocaleString()}</b></p>`
      : `<p class="buy-have lack">보유 ${have.toLocaleString()} · ${(price - have).toLocaleString()}코인 부족해요</p>${note ? `<p class="buy-have">${note}</p>` : ""}`),
    (have >= price ? [{ label: `🛍️ ${price}코인으로 구매`, primary: true, onClick: (b) => { b.disabled = true; run(async () => { await S.ask({ act: "bundle", id: set.id, price }); G.closeModal(); whole(set); }); } }] : S.charge("💳 코인 충전하기", () => buyBundle(set))).concat([{ label: "닫기" }]));
  const m = document.querySelector(".coin-modal");
  if (m) { m.classList.add("buy-modal"); G.fitTags(m); }
}

export function init(g) { G = g; S = g.shop; S.redraw = () => { if (view === "home" && body && body.isConnected && G.screenOpen("play")) home(); }; }
/** where: the screen to go back to ("collection", or the main one). A draw that waits for its pick comes first. */
export async function open(where) {
  from = where || "";
  if (G.account().box === undefined) {
    show("wait", { back: leave, html: `<p class="sh-sub">불러오는 중…</p>` });
    const here = body;
    await S.load().catch((e) => { console.warn("상자 확인 실패", e); });
    if (body !== here || view !== "wait" || !G.screenOpen("play")) return;
  } else S.load().then(S.redraw, () => {});
  box().open ? cards() : home();
}
