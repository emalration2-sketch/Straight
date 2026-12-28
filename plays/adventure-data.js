// 모험: six regions of eight stages and how each opponent plays. Pure data and pure functions, read
// by the page (adventure.js) and by the tests.

/** How an opponent plays: the line the player reads and what it is to engine.js (players[i].prof). */
export const HABITS = {
  random:  { line:"아무 카드나 가져가요.", prof:{ randomPick:1 } },
  rest:    { line:"가끔 가져가지 않고 턴을 넘겨요.", prof:{ skipCapture:0.4 } },
  hide:    { line:"조커를 마지막 한 장까지 아껴 둬요.", prof:{ holdJoker:true } },
  shy:     { line:"손패가 6장보다 적으면 카드를 뽑아요.", prof:{ shy:6 } },
  low:     { line:"낮은 숫자부터 모아요.", prof:{ fond:{ low:5 } } },
  small:   { line:"5 이하 숫자만 가져가요.", prof:{ max:5 } },
  high:    { line:"6 이상 숫자만 가져가요.", prof:{ min:6 } },
  pink:    { line:"핑크 카드를 먼저 모아요.", prof:{ fond:{ PINK:35 } } },
  blue:    { line:"블루 카드를 먼저 모아요.", prof:{ fond:{ BLUE:35 } } },
  yellow:  { line:"옐로우 카드를 먼저 모아요.", prof:{ fond:{ YELLOW:35 } } },
  green:   { line:"그린 카드를 먼저 모아요.", prof:{ fond:{ GREEN:35 } } },
  prism:   { line:"프리즘 카드를 보면 가져가요.", prof:{ fond:{ prism:60 } } },
  twin:    { line:"손패와 같은 숫자를 보면 가져가요.", prof:{ fond:{ twin:35 } } },
  bomb:    { line:"폭탄을 챙기고 바로 써요.", prof:{ fond:{ bomb:60 }, useReset:1 } },
  calm:    { line:"폭탄을 쓰지 않아요.", prof:{ useReset:0 } },
  block:   { line:"다른 사람에게 필요한 카드를 먼저 가져가요.", prof:{ deny:true } },
  careful: { line:"다른 사람에게 필요한 카드는 내놓지 않아요.", prof:{ placeCost:true } },
  count:   { line:"모두가 모은 카드를 기억해요.", prof:{ countCards:true } },
};

// A stage: the opponents, each [avatar (its art key), level, habits…]. The first one is the stage's face.
const E = "easy", N = "normal", H = "hard";
export const REGIONS = [
  { id:1, name:"초록 숲", stages:[
    [["rabbit", E, "random"]],
    [["squirrel", E, "hide"]],
    [["bee", E, "low"]],
    [["snail", N, "rest"]],
    [["deer", N, "high"]],
    [["skunk", N, "random"]],
    [["spider", N, "calm"]],
    [["bear", N, "careful"]],
  ] },
  { id:2, name:"넓은 농장", stages:[
    [["rooster", E, "small"]],
    [["duck", N, "twin"]],
    [["pig", N, "prism"]],
    [["mouse", E, "yellow"], ["rooster", E, "random"]],
    [["sheep", N, "hide"]],
    [["goat", N, "bomb"], ["duck", E, "rest"]],
    [["alpaca", N, "shy"]],
    [["cow", N, "block", "careful"]],
  ] },
  { id:3, name:"푸른 바다", stages:[
    [["shrimp", N, "low"]],
    [["crab", N, "blue"]],
    [["starfish", N, "yellow"], ["shrimp", N, "random"]],
    [["seal", N, "block"]],
    [["octopus", N, "twin"], ["crab", N, "pink"]],
    [["hippo", H, "shy"]],
    [["puffer", N, "bomb"], ["seal", N, "rest"]],
    [["whale", H, "blue"]],
  ] },
  { id:4, name:"뜨거운 사막", stages:[
    [["lizard", N, "high"]],
    [["meerkat", H, "rest"]],
    [["hopper", N, "careful"], ["lizard", N, "yellow"]],
    [["snake", H, "twin"]],
    [["sc", H, "hide"]],
    [["rhino", N, "bomb"], ["meerkat", N, "block"]],
    [["camel", H, "calm"]],
    [["croc", H, "count", "pink"]],
  ] },
  { id:5, name:"반짝이는 도시", stages:[
    [["toast", N, "prism"], ["parrot", E, "low"]],
    [["cr", H, "small"], ["toast", N, "random"]],
    [["parrot", H, "twin"]],
    [["kg", N, "block"], ["bs", N, "careful"]],
    [["chameleon", H, "yellow"], ["cr", N, "hide"]],
    [["fx", H, "hide"]],
    [["bs", H, "shy"], ["kg", N, "block"]],
    [["tg", H, "bomb"], ["fx", N, "careful"]],
  ] },
  { id:6, name:"구름 섬", stages:[
    [["magpie", N, "prism"], ["butterfly", N, "green"], ["swan", E, "rest"]],
    [["butterfly", H, "pink"], ["magpie", N, "careful"]],
    [["swan", H, "low"], ["bat", N, "random"]],
    [["bat", N, "block"], ["magpie", N, "green"], ["butterfly", E, "hide"]],
    [["ow", H, "count"]],
    [["kk", H, "high"], ["ow", N, "block"]],
    [["peacock", H, "green"], ["swan", N, "twin"], ["bat", E, "random"]],
    [["dr", H, "bomb"], ["peacock", N, "prism"], ["kk", N, "block"]],
  ] },
];
export const STAGES = 8, FAST_TURNS = 12;
/** The three stars, as bits of adv[region][stage]. */
export const STARS = [
  { bit:1, name:"승리" },
  { bit:2, name:"내 턴 "+FAST_TURNS+"번 안에 승리" },
  { bit:4, name:"조커 없이 스트레이트 완성" },
];

/** → [{ art, level, lines:[…], prof }] of a stage (region 1–6, stage 1–8). */
export function foesOf(region, stage) {
  return REGIONS[region - 1].stages[stage - 1].map(([art, level, ...habits]) => {
    const prof = { base:level };
    for (const h of habits) {
      const { fond, ...rest } = HABITS[h].prof;
      Object.assign(prof, rest);
      if (fond) prof.fond = { ...prof.fond, ...fond };
    }
    return { art, level, lines:habits.map((h) => HABITS[h].line), prof };
  });
}
/** May this stage be played? The one before it has to be won first. adv: { "1":[bits × 8], … } */
export function isOpen(adv, region, stage) {
  if (stage > 1) return won(adv, region, stage - 1);
  return region === 1 || won(adv, region - 1, STAGES);
}
export const starsAt = (adv, region, stage) => { const row = adv && adv[region]; return (Array.isArray(row) && row[stage - 1]) || 0; };
export const won = (adv, region, stage) => !!(starsAt(adv, region, stage) & 1);
