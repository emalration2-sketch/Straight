// A picture of the drawings to look at. Needs Chrome.
//   node tools/art/sheet.mjs <out.png> avatar <key …>     still, small, then eight moments of the round
//   node tools/art/sheet.mjs <out.png> pattern <id …>     back, face, six moments, then the capture mark
//   node tools/art/sheet.mjs <out.png> border <id …>      long and compact plate at six moments
//   BG=dark for the night table. AT=0.5,1,1.5 picks the moments (seconds).
import { spawn } from "node:child_process"; import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("../../", import.meta.url)), [out, kind, ...ids] = process.argv.slice(2), read = (f) => readFileSync(join(ROOT, f), "utf8");
const at = (process.env.AT || (kind === "avatar" ? "0.4,0.6,0.8,1.05,1.3,1.6,1.95,2.4" : "0.4,0.8,1.2,1.7,2.3,3.2")).split(",").map(Number);
const list = (x) => readdirSync(join(ROOT, "art")).filter((f) => f.endsWith(x)).map((f) => f.slice(0, -x.length)).sort().map((f) => f + x); // pattern-fx before pattern-fx-a
const js = list(".js").filter((f) => f !== "kit.js"), css = ["ui.css", ...list(".css").map((f) => "art/" + f)];
const page = `<!doctype html><meta charset="utf-8"><style>${css.map(read).join("\n")}
html,body{height:auto!important;overflow:visible!important;margin:0;background:${process.env.BG === "dark" ? "#241B3A" : "#FFF3D6"}!important}
#s{display:grid;gap:14px 12px;padding:14px;align-items:center;justify-items:center;width:max-content}
#s b{font:900 12px sans-serif;color:${process.env.BG === "dark" ? "#fff" : "#1A1423"}}
.bx{position:relative;outline:1px dashed #0003;box-sizing:border-box}.cd{position:relative;width:88px;height:121px}.cd>svg{position:absolute;inset:0;width:100%;height:100%}.hit{margin:40px 46px}</style>
<body><script>${read("art/kit.js")}</script>${js.map((f) => `<script>${read("art/" + f)}</script>`).join("")}<div id="s"></div><script>
var kind=${JSON.stringify(kind)},ids=${JSON.stringify(ids)},at=${JSON.stringify(at)},s=document.getElementById("s"),h="",cols=0;
function live(html,t){return html.replace(/^<(\\w+)/,'<$1 data-t="'+t+'"')}
ids.forEach(function(k){var c=[];
 if(kind==="avatar"){c.push('<div class="bx" style="width:200px;height:200px">'+Art.fit(k,Art.avatar(k))+'</div>','<div class="bx" style="width:64px;height:64px">'+Art.avatar(k)+'</div>','<div class="bx" style="width:34px;height:34px">'+Art.avatar(k)+'</div>');
  at.forEach(function(t){c.push('<div class="bx" data-t="'+t+'" style="width:140px;height:140px;margin:10px">'+Art.fit(k,Art.moving(k)||'<span class="av-live av-live-'+k+'">'+Art.avatar(k)+'<i></i><i></i></span>')+'</div>')})}
 if(kind==="pattern"){var p={id:k,grade:""};c.push('<div class="cd">'+Art.back(p)+'</div>','<div class="cd">'+Art.face({color:"PINK"},"7",p)+'</div>','<div class="cd" style="width:44px;height:60px">'+Art.face({color:"BLUE"},"9",p)+'</div>');
  at.forEach(function(t){c.push('<div class="cd" data-t="'+t+'">'+Art.back(p)+PatternFx.live(k)+'</div>')});var f=PatternFx.hit(k);
  [.12,.3,.5,.75].forEach(function(q){c.push(f?'<div class="cd hit" data-t="'+f.ms/1000*q+'"><div class="pt-hit pt-hit-'+k+'" style="left:0;top:0;width:88px;height:121px">'+f.html+'</div></div>':'<i></i>')});
  c.push('<div>'+(PatternFx.rain(k)||[]).map(function(n){return Art.sticker("s-"+n,"","position:static;width:38px;height:38px;animation:none;opacity:1")}).join("")+'</div>')}
 if(kind==="border"){[["name-tag","느긋한 하루"],["name-tag compact","수달"]].forEach(function(q){at.forEach(function(t){c.push('<div data-t="'+t+'" style="padding:12px 18px"><span class="'+q[0]+' border-'+k+'"><span class="name-tag-avatar">'+Art.avatar("dg")+'</span><span class="tag-plate"><i class="td-a"></i><i class="td-b"></i><i class="td-s"></i><i class="td-c"></i><span class="name-tag-label"><span class="name-tag-title">초보</span><span class="name-tag-text">'+q[1]+'</span></span><span class="name-tag-lv">Lv.12</span></span></span></div>')})})}
 cols=Math.max(cols,c.length+1);h+='<b>'+k+'</b>'+c.join("")});
s.style.gridTemplateColumns="repeat("+cols+",max-content)";s.innerHTML=h;
window.go=function(){document.getAnimations().forEach(function(a){var e=a.effect.target.closest("[data-t]");a.pause();a.currentTime=e?+e.dataset.t*1000:0});var r=s.getBoundingClientRect();return [Math.ceil(r.width),Math.ceil(r.height)]}
</script>`;
const dir = mkdtempSync(join(tmpdir(), "straight-sheet-")), file = join(dir, "p.html"), port = 9300 + Math.floor(Math.random() * 600); writeFileSync(file, page);
const exe = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find(existsSync), ch = spawn(exe, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${join(dir, "u")}`, "--no-first-run", "--mute-audio", "about:blank"], { stdio: "ignore" });
const sleep = (m) => new Promise((r) => setTimeout(r, m)), end = async (c) => { try { ch.kill(); } catch {} await sleep(300); try { rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(c); };
setTimeout(() => { console.log("time out"); end(2); }, 50000);
let v; for (let i = 0; i < 80 && !v; i++) { try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(150); } }
const ws = new WebSocket(v.webSocketDebuggerUrl), p = new Map(); let id = 0; await new Promise((r) => ws.addEventListener("open", r));
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id) { p.get(m.id)?.(m.result ?? m); p.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") console.log("page error:", m.params.exceptionDetails.exception?.description?.slice(0, 300)); });
const send = (method, params = {}, sessionId) => new Promise((r) => { p.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const { targetId } = await send("Target.createTarget", { url: "about:blank" }), { sessionId: s } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, s); await send("Page.enable", {}, s); await send("Emulation.setDeviceMetricsOverride", { width: 1900, height: 1000, deviceScaleFactor: +(process.env.SCALE || 1), mobile: false }, s);
await send("Page.navigate", { url: "file:///" + file.replace(/\\/g, "/") }, s); await sleep(900);
const { result } = await send("Runtime.evaluate", { expression: "go()", returnByValue: true }, s), [w, h] = result.value; await sleep(200);
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }, s); writeFileSync(out, Buffer.from(shot.data, "base64")); console.log(out, w, h); await end(0);
