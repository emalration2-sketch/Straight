// Name-tag borders earned in the plays: node tools/art/borders-play.mjs -> art/borders-play.css
// Geometry and helpers are in bd-lib.mjs. 금도장 (28 gold stamps) and 꼭대기 (the 20th floor).
import { K, W, FAR, P, line, ink, at, dot, star, band, plate, add, shine, piece, cut, emit } from "./bd-lib.mjs";

const tail = [], keys = (name, body) => tail.push(`@keyframes tb-${name}{${body}}`);
const n1 = (n) => +n.toFixed(1), sh = (d, w = 2.2, k = 2.2) => P(d, K, `${ink(w)} transform="translate(${k} ${k})"`);
// a round outline with n bumps, centred on 0
const scallop = (n, r, out, turn = 0) => {
  const p = [...Array(n)].map((_, i) => { const a = (turn + i * 360 / n) * Math.PI / 180; return [n1(r * Math.cos(a)), n1(r * Math.sin(a))]; }), q = n1(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 2 * out);
  return `M${p[0].join(" ")}` + p.map((_, i) => `A${q} ${q} 0 0 1 ${p[(i + 1) % n].join(" ")}`).join("") + "Z";
};

/* ---------- 금도장: a gold plate with stars pressed into it; the stamp comes down on the seal ---------- */
{ const pull = 7, t = "4.6s infinite", d = `M${FAR} 1.25H-6V30.75H${FAR}Z`;
  // pressed in: a dark edge above, a light one below
  const press = (x, y, r, a) => at(x, y, a, P(star(r), "#FFF0A8", 'transform="translate(.8 .9)"') + P(star(r), "#D98E00", 'transform="translate(-.6 -.7)"') + P(star(r), "#F7B71C"));
  const beads = `<pattern id="b" patternUnits="userSpaceOnUse" width="9" height="32" patternTransform="translate(-3 0)"><circle cx="4.5" cy="5.4" r="1.9" fill="#9A5F00"/><circle cx="4.5" cy="5.4" r="1.15" fill="#FFF3B8"/><circle cx="4.5" cy="26.6" r="1.9" fill="#9A5F00"/><circle cx="4.5" cy="26.6" r="1.15" fill="#FFF3B8"/></pattern>`;
  const face = P(`M${FAR} 1H0V9.5H${FAR}Z`, "#FFE27A") + band(22.5, "#F2A900") + [-36, -78, -120, -162, -204, -246].map((x, i) => press(x, 16, 6.4, i % 2 ? 14 : -12)).join("") + P(`M${FAR} 0H0V32H${FAR}Z`, "url(#b)");
  add("goldstamp", { pull, halo: "#FFD04A", title: "#6B3F00", pad: 33 }, beads + plate(d, "#FFD04A", face));
  const rim = scallop(13, 15.2, 1.05, 5), seal = (body) => at(-1.5, 15.5, 0, body);
  piece("goldstamp", "td-b", 60, [-1.5, 15.5], `tb-goldstamp ${t}`, seal(sh(rim) + P(rim, "#FFC21A") + cut(P("M20 -8V22H-14Z", "#F2A900") + P("M-22 -2L-2 -22H6L-22 6ZM-22 12L12 -22H15L-22 15Z", "#FFF3B8"), rim) + line(rim, K, 2.2) + dot(0, 0, 11.6, "#FFE98A") + `<circle r="11.6" fill="none" stroke="#B87400" stroke-width="1.6"/>` + P(star(8.8, .54), "#FFB800", ink(2.1)) + cut(P("M0 -10V10H12V-10Z", "#E08900"), star(8.8, .54)).replaceAll("q", "s") + line(star(8.8, .54), K, 2.1) + line("M-3.6 -1.6L-1.4 -2.3L-.5 -5", "#FFF3B8", 1.5)), { pull });
  // the stamp itself: only there while it stamps
  const grip = "M-6 -15.5C-6 -20.5 6 -20.5 6 -15.5C6 -11.5 3.4 -11 3.4 -7V-4H-3.4V-7C-3.4 -11 -6 -11.5 -6 -15.5Z", foot = "M-13 -4H13A2 2 0 0 1 15 -2V3.5H-15V-2A2 2 0 0 1 -13 -4Z", rubber = "M-13.5 3.5H13.5V8H-13.5Z";
  piece("goldstamp", "td-c", 64, [-1.5, 22], `tb-goldstamp-b ${t}`, at(-1.5, 11.5, 0, P(rubber, "#D92E1E", ink(2.2)) + P(foot, "#FFC21A", ink(2.2)) + P("M-11 -1.2H-3", "none", `stroke="#FFF3B8" stroke-width="1.8"`) + P(grip, "#A8683C", ink(2.2)) + P("M3 -18C6 -17 6 -13 4 -11.5C2.6 -10 2.4 -8 2.3 -5H-.2C0 -9 3 -12 3 -18Z", "#7E4622") + line("M-3 -14.5C-3 -16.2 -1.8 -17 -.4 -17", "#E0A070", 1.7)), { pull, more: ";opacity:0" });
  shine("goldstamp", d, 4.6, { pull });
  keys("goldstamp", "0%,45.9%{transform:none}46%{transform:scale(1.12,.86)}50%{transform:scale(.95)}57%{transform:scale(1.16) rotate(9deg)}65%{transform:scale(.97) rotate(-3deg)}72%,100%{transform:none}");
  keys("goldstamp-b", "0%,33%{opacity:0;transform:translateY(-20px) rotate(10deg)}38%{opacity:1;transform:translateY(-17px) rotate(6deg)}42%{opacity:1;transform:translateY(-17px) rotate(6deg);animation-timing-function:cubic-bezier(.6,0,1,.6)}46%{opacity:1;transform:scale(1.06,.9)}50%{opacity:1;transform:none}54%{opacity:1;transform:translateY(-9px) rotate(-3deg)}59%,100%{opacity:0;transform:translateY(-22px) rotate(-8deg)}"); }

/* ---------- 꼭대기: dawn above the clouds, the flag on the tower's top ---------- */
{ const pull = 5, d = `M${FAR} 1.25H-8V30.75H${FAR}Z`;
  const face = P(`M${FAR} 12C-250 10 -210 14 -160 12S-70 10 -40 12.5S-10 11 0 12V40H${FAR}Z`, "#8B48C4") + P(`M${FAR} 19.5C-250 17.5 -220 21 -170 19S-80 18 -50 20S-14 18 0 19V40H${FAR}Z`, "#F0689B") + P(`M${FAR} 26C-240 24.5 -200 27 -150 25.5S-60 25 0 26V40H${FAR}Z`, "#FFB26B")
    + [[-44, 6, 1], [-60, 8.8, .8], [-104, 5.4, 1], [-142, 8.4, .8], [-176, 5.4, 1], [-214, 8, .8]].map(([x, y, r]) => dot(x, y, r, "#FFE9A8")).join("");
  add("towertop", { pull, text: W, title: "#FFE1A8", halo: "#3A1F7D", pad: 35 }, plate(d, "#4B2F9E", face));
  const p = `<defs><path id="p" d="M-14 5C-19 5 -19 -2 -13.5 -2C-13 -7 -6 -8 -3.5 -4C0 -8 7 -6 7.5 -1C13 -2 15 5 10 5Z"/></defs>`;
  const puff = (x, y, k) => at(x, y, 0, `<use href="#p" fill="${W}" ${ink(n1(2 / k))}/>` + P("M-13 3.8C-9 4.4 -3 2 1 2.6S9 1 11 2.5C11.5 3.5 11 4 10 4H-13Z", "#FFC9D6"), k);
  // the clouds drift; the row runs on under the avatar on one side and behind the tower on the other
  piece("towertop", "td-b", 0, [-60, 30], "tb-towertop-b 9s infinite", p + [[-262, 30.5, 1], [-236, 31, .75], [-212, 30.5, .95], [-186, 31, .75], [-160, 30.5, 1], [-132, 31, .7], [-108, 30.5, .9], [-82, 31, .7], [-56, 30.5, .95], [-34, 31, .72]].map((q) => puff(...q)).join(""), { pull, more: ";width:auto;left:9px" });
  const stone = "M-20 33V13.5H-23V4.5H-17.5V8H-12V4.5H-5.5V8H0V4.5H5.5V13.5H2.5V33Z";
  const tower = sh(stone) + P(stone, "#EFE6FA") + cut(P("M-5 13H6V34H-8C-4 28 -4 20 -5 13ZM-1 4H6V13.5H-1Z", "#C3B2E2") + line("M-20 19H-15.5M-20 25H-17M-17.5 22H-14", "#9A86C4", 1.5) + P("M-24 11H7V13.5H-24Z", "#9A86C4"), stone) + line("M-20 13.5H2.5", K, 1.8) + line(stone, K, 2.2) + P("M-12 26V20.5A3.3 3.3 0 0 1 -5.4 20.5V26Z", "#FFD400", ink(1.9));
  piece("towertop", "td-c", 56, [0, 0], "", p + line("M-8.7 6V-10.5", K, 5) + line("M-8.7 6V-10.5", "#FFC21A", 1.8) + tower + puff(-19, 31, .85) + puff(2, 31.5, .72), { pull });
  const flag = "M-8.7 -10.5C-3 -13 3 -7 13 -10.3L10 -5L13.5 .5C4 3 -2 -3 -8.7 -.5Z";
  piece("towertop", "td-c::after", 0, [-8.7, -5], `tb-towertop 4s infinite`, P(flag, K, `${ink(2)} transform="translate(1.4 1.6)"`) + P(flag, "#FFD400") + cut(P("M4 -12C6 -6 5 -2 2 4H16V-12Z", "#F2A900") + line("M-7 -7.6C-4 -8.6 -1.500 -7.6 1 -6.6", W, 1.8), flag) + line(flag, K, 2), { pull });
  shine("towertop", d, 5, { pull });
  keys("towertop", "0%,100%{transform:none}12%{transform:skewY(8deg) scaleX(.93)}25%{transform:skewY(-6deg)}38%{transform:skewY(9deg) scaleX(.94)}50%{transform:skewY(-9deg) scaleX(1.03)}62%{transform:skewY(8deg) scaleX(.92)}75%{transform:skewY(-6deg)}88%{transform:skewY(5deg) scaleX(.97)}");
  keys("towertop-b", "0%,100%{transform:none}50%{transform:translateX(9px)}"); }

emit("borders-play", "", `\n${tail.join("\n")}\n`);
