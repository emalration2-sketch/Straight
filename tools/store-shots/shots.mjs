// Store screenshots, taken from the real game page in a headless browser.
//   node tools/store-shots/shots.mjs [apple|google|icons] [out dir]
// "icons" makes the two store icons from favicon.svg.
// The table is set out by hand with cards from the game's own deck (buildDeck), so every
// picture is a position that can really come up. Nothing in the repository is changed.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SIZES = { apple: [440, 956, 3, "apple-6.9"], google: [432, 768, 2.5, "google-phone"], icons: [1024, 1024, 1, ""] };
const which = process.argv[2] || "apple", [W, H, SCALE, DIR] = SIZES[which];
const OUT = join(process.argv[3] || join(ROOT, "docs/store-listing/images"), DIR);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TYPES = { ".html": "text/html;charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".mp3": "audio/mpeg" };
mkdirSync(OUT, { recursive: true });

const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\\/g, "/"), file = join(ROOT, p === "/" ? "index.html" : p);
  if (p.includes("..") || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  let body = readFileSync(file);
  // The page's functions are private to its module: open a door for the pictures only.
  if (p === "/") body = body.toString("utf8").replace("function switchScreen(name){", "window.__g=function(s){return eval(s)};\nfunction switchScreen(name){");
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" }); res.end(body);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), "straight-shots-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--mute-audio", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const quit = async (code) => { try { chrome.kill(); } catch {} server.close(); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); };
setTimeout(() => { console.log("time out"); quit(2); }, 100000).unref();

let info; for (let i = 0; i < 100 && !info; i++) { try { info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(150); } }
if (!info) { console.log("the browser did not start"); await quit(3); }
const ws = new WebSocket(info.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const waiting = new Map(), errors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { waiting.get(m.id)?.(m.result ?? m); waiting.delete(m.id); }
  else if (m.method === "Runtime.exceptionThrown") errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
});
const raw = (method, params = {}, sessionId) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const { targetId } = await raw("Target.createTarget", { url: "about:blank" }), { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
const send = (m, p) => raw(m, p, sessionId);
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: SCALE, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true });
// Same dice every time, no first-visit intro, no tutorial question.
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(function(){var s=${process.env.SEED || 7};Math.random=function(){s=(s*16807)%2147483647;return s/2147483647}})();try{localStorage.setItem("straightTutorialAsked","1");sessionStorage.setItem("straightIntro","1")}catch(e){}` });

const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) errors.push(expression.slice(0, 70) + " → " + (r.exceptionDetails.exception?.description || "").slice(0, 200)); return r.result?.value; };
const g = (code) => ev(`window.__g(${JSON.stringify(code)})`);
const until = async (e, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await ev(e)) return true; errors.push("never came: " + e.slice(0, 90)); };
const click = async (sel, wait = 350) => { if (!await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(e)e.click();return !!e})()`)) errors.push("nothing to press: " + sel); await sleep(wait); };
const shot = async (name) => { const { data } = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(OUT, name + ".png"), Buffer.from(data, "base64")); console.log(which, name); };
const open = async () => { await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/?guest` }); await sleep(500); await until('!!window.__g&&!document.querySelector("#login-gate:not(.hidden)")'); await ev("document.fonts.ready.then(()=>1)"); await sleep(900); };

// A game against `ai` seats, stopped at my turn.
async function game(ai) {
  await open(); await g('switchScreen("mode")'); await click("#mode-solo-btn");
  await ev(`document.querySelectorAll("#difficulty-row button")[1].click();document.querySelectorAll("#count-row button")[${ai - 1}].click()`);
  await click("#count-next-btn"); 
  if (await ev('!document.querySelector("#screen-avatar").classList.contains("hidden")')) { await click(".avatar-btn:not(.locked)"); await click("#avatar-next-btn"); }   // the first game only: the pick is remembered
  await until('!document.querySelector("#order-start-btn").classList.contains("hidden")'); await click("#order-start-btn", 700);
  await until('!document.querySelector(".prism-intro")'); await until('document.querySelector("#turn-timer .jag")', 40000);
}
// Sets out the table. Cards: "b5" blue 5 (b p g y), "bA", "*8" prism, "J" joker, "B" bomb.
const table = ({ colors, prisms, seats, floor, hand, mine, log }) => g(`(function(){
  var C={b:"BLUE",p:"PINK",g:"GREEN",y:"YELLOW"}, me=state.myIndex, P=state.players;
  state.colors=${JSON.stringify(colors)}.map(function(k){return C[k]}); state.prismRanks=${JSON.stringify(prisms)};
  var deck=Rules.shuffle(Rules.buildDeck(state.colors,state.prismRanks),Math.random);
  function take(k){
    var i=deck.findIndex(function(c){ var v=k.slice(1)==="A"?ACE:+k.slice(1);
      return k==="J"?c.isJoker:k==="B"?c.isReset:k[0]==="*"?c.isPrism&&c.value===v:!c.isPrism&&c.color===C[k[0]]&&c.value===v; });
    if(i<0) throw new Error("no such card left: "+k);
    return deck.splice(i,1)[0];
  }
  function all(a){ return a.map(take); }
  P[me].hand=all(${JSON.stringify(hand)}); P[me].score=all(${JSON.stringify(mine)}); state.floor=all(${JSON.stringify(floor)});
  var others=${JSON.stringify(seats)}, k=0;
  P.forEach(function(p,i){ if(i!==me) p.score=all(others[k++].score); });
  k=0; P.forEach(function(p,i){ if(i!==me) p.hand=deck.splice(0,others[k++].cards); });
  state.centerDeck=deck; state.log=[]; clearSelectionState();
  var names=P.map(function(p){return logName(p)}), opp=names.filter(function(n,i){return i!==me});
  ${JSON.stringify(log)}.forEach(function(l){ pushLog(l.replace("%1",josa(opp[0],"이","가")).replace("%2",josa(opp[1]||opp[0],"이","가")).replace("%me",josa(names[me],"이","가"))); });
  render(); })()`);

if (which === "icons") {
  for (const [name, px] of [["icon-apple-1024", 1024], ["icon-google-512", 512]]) {
    await send("Emulation.setDeviceMetricsOverride", { width: px, height: px, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/favicon.svg` }); await sleep(900); await shot(name);
  }
  await quit(0);
}

await open(); await shot("01-main-menu");

await click("#collection-btn", 700);
await ev(`document.querySelectorAll("#coll-tabs .coll-tab")[${process.env.TAB || 1}].click()`); await sleep(500);
await shot(process.env.TAB ? "tab-" + process.env.TAB : "06-collection-patterns");

await game(2);
await table({ colors: ["b", "p", "g"], prisms: [8, 5], floor: ["b4", "p6", "g3", "b7", "p9", "*8", "g10", "b2"], hand: ["b7", "p3", "g6", "pA", "b9"], mine: ["b3", "b5", "b6", "p4", "g2"],
  seats: [{ score: ["p5", "p7", "g4"], cards: 5 }, { score: ["g7", "g8", "g9", "b8"], cards: 4 }], log: ["%1 중앙 덱에서 2장을 뽑고 턴을 마쳤습니다.", "%2 그린 9로 바닥의 그린 8을 가져왔습니다!"] });
await sleep(300); await click("#hand-coins .card:not(.disabled)", 500); await shot("02-ai-match");

await game(3);
await table({ colors: ["b", "p", "g", "y"], prisms: [9, 4], floor: ["y5", "p8", "g2", "b10", "yA", "g7", "p3", "b6"], hand: ["B", "p7", "g5", "y8"], mine: ["p4", "p5", "p6", "y3", "gA"],
  seats: [{ score: ["b3", "b4", "g8"], cards: 5 }, { score: ["y6", "y7", "*9", "g3"], cards: 4 }, { score: ["g4", "g6", "b8", "p2"], cards: 3 }], log: ["%2 중앙 덱에서 2장을 뽑고 턴을 마쳤습니다.", "%1 블루 4로 바닥의 블루 3을 가져왔습니다!"] });
await sleep(300); await click("#hand-coins .card", 700); await shot("03-bomb-card");

// "레디!": I have just taken a card and the turn has passed on; the band is held at its fullest moment.
await game(2);
await table({ colors: ["b", "p", "y"], prisms: [7, 3], floor: ["y2", "p10", "b5", "y9", "pA", "b8", "p6", "y4"], hand: ["p9", "b10", "y8", "p5"], mine: ["p2", "*3", "p4", "p5", "bA", "y6"],
  seats: [{ score: ["b4", "b6", "y5"], cards: 4 }, { score: ["y10", "yA", "b9"], cards: 5 }], log: ["%2 중앙 덱에서 2장을 뽑고 턴을 마쳤습니다.", "%me 핑크 5로 바닥의 핑크 4를 가져왔습니다!"] });
await g(`(function(){state.currentTurnPos=(state.currentTurnPos+1)%state.turnOrder.length;clearTurnTimer();render();var st=window.setTimeout;window.setTimeout=function(){return 0};try{playReadyBand(logName(state.players[state.myIndex])+" 레디!")}finally{window.setTimeout=st}document.getAnimations().forEach(function(a){a.pause();a.currentTime=480})})()`);
await sleep(200); await shot("04-ready");
await ev('document.querySelectorAll(".ready-band").forEach(e=>e.remove());document.getAnimations().forEach(a=>a.play())');

await g(`(function(){var me=state.players[state.myIndex],i=state.centerDeck.findIndex(function(c){return c.color==="PINK"&&c.value===6});me.score.push(i<0?state.floor.splice(6,1)[0]:state.centerDeck.splice(i,1)[0]);state.gameOver=true;state.winnerIndex=state.myIndex;showWinScreen(me,Rules.findStraight(me.score,state.colors))})()`);
await sleep(3000); await shot("05-victory");

console.log(errors.length ? "ERRORS\n" + [...new Set(errors)].join("\n") : "clean");
await quit(errors.length ? 1 : 0);
