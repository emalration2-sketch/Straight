// 등장 동작: every character of a set (functions/src/sets.js) has one and does it whenever it is worn. It
// comes in next to its name tag, does its one trick and goes into the tag. Everything is measured in u,
// a hundredth of the animal's box.
let G, stop = null;
const INK = "#1A1423";

/* ---------------- props ---------------- */
const f = (c, d, more = "") => `<path fill="${c}" d="${d}"${more}/>`;
const n = (c, w, d) => `<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"/>`;
const o = (x, y, r, c, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${more}/>`;
const line = (c, d, w = 2.4) => n(INK, w + 3.6, d) + n(c, w, d);
const flat = ' stroke="none"';
/** [width, height, drawing, 1 with a sticker edge, pivot]. %c: the colour after # in the name. */
const ART = {
  dust: [22, 16, f("#fff", "M5 14.5C-.5 14.5-.5 7.5 5 8C5 1.5 13 .5 14.5 6C21 4 23 14.5 17 14.5Z")],
  drop: [10, 13, f("#7FDDFF", "M5 1C8 5 9 7 9 8.8A4 4 0 0 1 1 8.8C1 7 2 5 5 1Z")],
  star: [16, 16, f("#FFD400", "M8 1L10.2 5.6L15.2 6.2L11.5 9.7L12.5 14.7L8 12.2L3.5 14.7L4.5 9.7L.8 6.2L5.8 5.6Z")],
  heart: [18, 16, f("#FF4D6D", "M9 15C3 11 1 8 1 5C1 1 7 0 9 4C11 0 17 1 17 5C17 8 15 11 9 15Z") + n("#fff", 1.6, "M4 5.5C4 4 5 3.5 6 3.5")],
  bubble: [12, 12, o(6, 6, 5, "#BDF0FF") + n("#fff", 1.6, "M3.8 5.5C4 4.3 5 3.5 6 3.5")],
  lines: [44, 34, line("#fff", "M8 4H40M2 17H30M12 30H42")],
  arc: [14, 38, line("%c", "M3 3C12 12 12 26 3 35", 3)],
  glow: [44, 44, o(22, 22, 21, "#FFE14D", flat + ' opacity=".8"')],
  tick: [16, 16, line("#fff", "M3 8L1.5 2M8 6L9 1M12 9L15 5")],
  dot: [7, 7, o(3.5, 3.5, 2.7, "%c")],
  plume: [14, 27, f("%c", "M7 23C-1 17 1 6 9 1C15 8 14 18 7 23Z") + n(INK, 1.6, "M9 7L6.5 26")]
};
Object.assign(ART, {
  board: [94, 17, f("#FF8A1F", "M3 2C9 8 14 8 20 8H74C80 8 85 8 91 2L92 7C87 14.5 81 15 75 15H19C13 15 7 14.5 2 7Z") + f(INK, "M28 8l3 7h6l-3-7zM45 8l3 7h6l-3-7zM62 8l3 7h6l-3-7z", flat), 1],
  wheel: [13, 13, o(6.5, 6.5, 5.4, "#3EC6FF") + o(6.5, 6.5, 1.5, "#fff") + n(INK, 1.4, "M6.5 1.5V4M6.5 9V11.5")],
  puddle: [112, 25, f("%c", "M5 10C11 2 18 2 24 9C31 1 39 1 45 9C52 1 60 1 66 9C73 1 81 1 87 9C93 2 101 2 107 10C115 20 92 24 56 24S-3 20 5 10Z") + n("#fff", 2, "M14 15C20 18 28 19 36 19.5M84 19C90 18 94 17 97 15"), 1, "50% 90%"],
  crown: [96, 50, f("#7FDDFF", "M8 48C2 34 3 18 6 9C12 15 15 22 18 26C19 14 22 6 27 1C33 9 34 17 36 23C40 14 44 8 48 5C52 8 56 14 60 23C62 17 63 9 69 1C74 6 77 14 78 26C81 22 84 15 90 9C93 18 94 34 88 48Z") + n("#fff", 2, "M12 22C12 28 13 32 15 36M27 11C26 18 27 24 28 29M68 11C70 18 69 24 68 29"), 1, "50% 100%"],
  cloud: [44, 28, f("#fff", "M11 25C1 26-1 14 8 13C8 3 20 0 24 6C31 0 41 6 38 13C46 16 43 27 34 25Z"), 1],
  carrot: [15, 32, f("#1FA85A", "M7.5 11C3 8 1 5 2 2C5 3 6 4 7 6C7 3 8 1 10 1C11 3 10 5 9.5 7C11 5 13 5 14 6C13 9 11 10 7.5 11Z") + f("#FF8A1F", "M2 13C4 9 12 9 13 13C13.5 19 10 27 7.5 31C5 27 1.5 19 2 13Z") + n(INK, 1.4, "M3.5 16H7M11.5 20H9")],
  arm: [32, 66, f("#FF5D7E", "M7 65C1 46 3 26 14 13C20 5 31 6 30 14C29 20 22 18 20 22C14 32 17 48 24 65Z") + [[9.5, 52, 3], [8, 41, 2.8], [9.5, 31, 2.6], [14, 21.5, 2.3], [21, 14, 2]].map((q) => o(q[0], q[1], q[2], "#FFD0D8", ` stroke-width="1.5"`)).join(""), 1, "50% 100%"],
  claw: [32, 46, f("#F2502F", "M10 45C3 38 0 26 4 15C7 7 14 2 21 1C17 8 17 14 20 19C26 25 25 38 19 45Z") + n("#FFB199", 2.2, "M6.5 21C7 16 9 12 12 9"), 1, "45% 100%"],
  thumb: [16, 25, f("#F2502F", "M3 22C-1 14 3 5 12 1C17 9 15 19 9 24Z"), 1, "35% 90%"],
  pillow: [92, 28, f("#BFE6FF", "M3 4C12 8 24 4 46 4S80 8 89 4C86 11 86 17 90 25C78 22 66 25 46 25S14 22 2 25C6 17 6 11 3 4Z") + n("#fff", 2.2, "M14 11C22 9 32 9 40 9") + n("#5E9FD6", 1.8, "M80 11C78 14 78 17 80 19M12 19C14 17 14 15 13 13"), 1, "50% 100%"],
  moon: [32, 36, f("#FFE14D", "M22 2C8 0 0 12 3 22C6 33 20 37 30 28C18 29 11 14 22 2Z") + o(9.5, 19, 1.7, "#E8B800", flat) + o(14, 27, 2.2, "#E8B800", flat), 1, "60% -60%"],
  spout: [46, 44, f("#7FDDFF", "M13 43C16 30 15 19 12 12C6 14 1 11 2 6C4 0 13 1 16 4C20 0 27 0 30 4C34 1 42 0 44 6C45 11 40 14 34 12C31 19 30 30 33 43Z") + n("#fff", 2.2, "M20 38C21 28 21 20 19 13M27 32C27 25 27 20 28 15"), 1, "50% 100%"],
  fence: [116, 40, f("#F2B56B", "M2 14H114V20H2ZM2 27H114V33H2Z") + [8, 34, 60, 86].map((x) => f("#FFD598", `M${x} 38V8L${x + 9} 1L${x + 18} 8V38Z`) + o(x + 9, 17, .9, INK, flat) + o(x + 9, 30, .9, INK, flat)).join(""), 1, "50% 100%"],
  bell: [36, 38, f("#D3261C", "M13 1H23V9H13Z") + f("#FFC21A", "M18 7C28 7 30 16 31 24C32 28 34 30 34 33H2C2 30 4 28 5 24C6 16 8 7 18 7Z") + n("#FFF1A8", 2.4, "M10.5 22C11 17 12 14 14.5 12") + n(INK, 1.6, "M6 26H30"), 1, "50% 0%"],
  clapper: [9, 10, o(4.5, 5, 3.8, "#E09000"), 0, "50% -180%"]
});
Object.assign(ART, {
  cheese: [36, 28, f("#FFD23E", "M2 13L22 2C30 3 34 8 34 13V26H2Z") + f("#FFB300", "M2 13H34V26H2Z") + o(10, 20, 3, "#B86E00") + o(22, 18, 2, "#B86E00") + o(28, 23, 2.2, "#B86E00") + o(23, 8, 2, "#D99200"), 1, "50% 100%"],
  crumb: [8, 8, f("#FFC21A", "M1.5 5L4 1L7 3.5L5.5 7Z")],
  bolt: [17, 25, f("#FFD400", "M10 1L1.5 14H7L4.5 24L15.5 10H9.5L13 1Z")],
  bat: [34, 18, f("#4A2C7E", "M17 6L19 3L21 7C25 1 30 1 33 3C30 6 30 9 30 13C27 10 24 11 22 14C20 13 18 15 17 17C16 15 14 13 12 14C10 11 7 10 4 13C4 9 4 6 1 3C4 1 9 1 13 7L15 3Z") + o(15, 9, .9, "#FFD400", flat) + o(19, 9, .9, "#FFD400", flat)],
  cape: [50, 92, f("#A3123A", "M49 12C40 14 30 10 22 1C18 12 12 22 8 34C4 52 2 72 1 90C8 85 14 85 20 90C26 85 34 85 40 90L49 86Z") + f("#5E0A2A", "M49 12C40 14 30 10 22 1C22 10 26 18 33 22C38 24 44 25 49 25Z") + n("#D9345E", 2.2, "M14 44C11 56 10 66 9 76M27 40C24 54 24 66 24 78M39 40C37 54 38 66 38 76"), 1, "0% 50%"],
  orb: [88, 88, o(44, 44, 42, "#FFE98A") + o(25, 32, 6, "#F2CC4A", flat) + o(62, 24, 4.5, "#F2CC4A", flat) + o(66, 58, 8, "#F2CC4A", flat) + o(30, 66, 4, "#F2CC4A", flat), 1],
  pulsebox: [130, 44, "", 0, "", 1],
  pulse: [130, 44, line("#FF3B6B", "M3 24H30L37 8L46 39L53 16L58 24H76L83 4L92 41L99 24H127", 3.4)],
  love: [88, 80, f("#FF6B8B", "M44 77C16 57 3 42 3 24C3 2 34-4 44 18C54-4 85 2 85 24C85 42 72 57 44 77Z") + n("#fff", 4, "M14 25C14 17 19 13 26 13"), 1],
  maw: [98, 72, f("#6B1024", "M4 6H94V66H4Z") + f("#FF7A8E", "M22 66C22 46 76 46 76 66Z")],
  jaw: [110, 48, f("#fff", "M10 28L18 44L26 28L34 46L42 28L50 44L58 28L66 46L74 28L82 44L90 28L98 42L102 28Z") + f("#33A853", "M4 32C2 20 6 14 16 13C16 3 34 1 38 11C48 9 60 9 70 11C74 1 92 3 94 13C104 14 108 20 106 32Z") + o(27, 12, 5.5, "#fff") + o(83, 12, 5.5, "#fff") + o(28, 13, 2.2, INK, flat) + o(82, 13, 2.2, INK, flat) + n(INK, 2, "M50 20V22M60 20V22"), 1],
  chin: [106, 40, f("#fff", "M8 16L16 1L24 16L32 0L40 16L49 1L58 16L66 0L74 16L82 1L90 16L96 3L99 16Z") + f("#2B9148", "M3 13H103C103 30 88 38 53 38S3 30 3 13Z") + n("#8FE08A", 2.4, "M20 29C32 33 46 33 60 33"), 1],
  tooth: [18, 21, f("#FFC21A", "M3 3C6 0 12 0 15 3C19 7 15 13 14 19C12 21 11 14 9 14S6 21 4 19C3 13-1 7 3 3Z") + n("#fff", 1.8, "M5 7C5 5 6 4.5 7.5 4.5"), 1],
  eye: [28, 28, o(14, 14, 12.5, "#fff"), 1],
  pupil: [13, 13, o(6.5, 6.5, 5, INK) + o(8.5, 4.5, 1.7, "#fff", flat)],
  tongue: [40, 13, line("#FF6B9A", "M37 9C26 11 16 9 8 5", 4) + o(6.5, 5, 4.5, "#FF6B9A"), 0, "93% 70%"],
  fly: [14, 12, f("#DDF6FF", "M7 6C1 5 1 0 5 1C7 2 7 4 7 6C7 4 8 2 10 1C14 0 13 5 7 6Z") + o(7, 8, 3, INK, flat)]
});
Object.assign(ART, {
  cup: [98, 56, n(INK, 11, "M78 14C98 10 98 36 74 36") + n("#fff", 6.2, "M78 14C98 10 98 36 74 36") + f("#fff", "M6 5H80C80 28 72 44 58 48H28C14 44 6 28 6 5Z") + f("#2FA88A", "M7.5 17H78.5C77.5 22 76 27 74 31H12C10 27 8.5 22 7.5 17Z", flat) + n(INK, 2.2, "M7.5 17H78.5M12 31H74") + f("#fff", "M12 49H74L68 54H18Z"), 1],
  foam: [80, 20, f("#FFF3DC", "M5 17C-2 11 4 3 12 6C16-1 27 0 30 5C35-1 46-1 50 5C54 0 65 0 68 6C76 3 82 11 75 17Z")],
  bean: [13, 16, f("#8A5230", "M6.5 1C12 2 13 13 6.5 15C0 13 1 2 6.5 1Z") + n(INK, 1.6, "M7.5 3C4 7 9 9 5.5 13")],
  steam: [14, 34, line("#fff", "M7 31C1 25 13 20 7 13C3 8 9 6 8 3", 3)],
  beam: [100, 112, f("#FFF0A0", "M44 1H56L97 98C97 114 3 114 3 98Z", flat + ' opacity=".62"') + `<ellipse cx="50" cy="100" rx="47" ry="9" fill="#FFE14D"${flat} opacity=".6"/>`, 0, "50% 0%"],
  note: [19, 23, f("%c", "M11.5 17C11.5 21 3 23 2 19C1.5 15 6 14 8.5 15V2C10.5 5 17 5 17 12C15 9.5 13 9 11.5 9Z")],
  lid: [66, 46, f("#FFF9EC", "M3 40C1 18 16 2 33 2S65 18 63 40L55 33L47 43L39 33L30 44L21 33L12 43Z") + n("#fff", 3, "M13 27C15 18 21 11 28 9") + o(46, 18, 2.2, "#F2D9A8", flat), 1],
  shell: [66, 44, f("#FFF9EC", "M3 12L12 5L21 13L30 2L39 13L47 4L55 13L63 10C63 30 51 42 33 42S3 30 3 12Z") + o(20, 27, 2.4, "#F2D9A8", flat) + o(45, 24, 1.9, "#F2D9A8", flat), 1, "50% 95%"],
  jar: [44, 38, f("#FFB000", "M6 9C1 15 1 31 8 36H36C43 31 43 15 38 9Z") + f("#FFE27A", "M4 3H40V11H36C36 17 31 17 31 12C30 11 28 11 27 12C27 21 20 21 20 12C18 11 16 11 15 12C15 15 10 15 10 11H4Z") + n("#FFE9A8", 2.2, "M9 22C9 26 10 29 12 31"), 1, "50% 100%"],
  thread: [6, 52, line("#fff", "M3 2V50", 1.4)],
  web: [108, 108, (() => { const p = (r, k) => [54 + r * Math.sin(k * Math.PI / 4 + .2), 54 - r * Math.cos(k * Math.PI / 4 + .2)].map((v) => v.toFixed(1)).join(" "), K = [0, 1, 2, 3, 4, 5, 6, 7];
    const d = K.map((k) => `M54 54L${p(52, k)}`).join("") + [18, 33, 47].map((r) => "M" + p(r, 0) + K.map((k) => `Q${p(r * .8, k + .5)} ${p(r, k + 1)}`).join("")).join(""); return n(INK, 4.4, d) + n("#E9DEFF", 1.7, d); })()],
  slice: [34, 34, f("#C9803A", "M6 32V17C-1 14 1 3 10 3H24C33 3 35 14 28 17V32Z") + f("#FFE3AE", "M10 28V15C5 13 6 7 11 7H23C28 7 29 13 24 15V28Z", flat) + f("#FFD400", "M12 15L20 13L22 20L14 22Z", ' stroke-width="1.7"'), 1],
  quill: [26, 62, f("%c", "M13 61L4 24C1 10 7 2 13 2S25 10 22 24Z") + o(13, 16, 6.5, "#fff", ' stroke-width="1.8"') + o(13, 16.5, 3, INK, flat) + n(INK, 1.6, "M13 28V52"), 1, "50% 100%"],
  bomb: [38, 52, n(INK, 6.4, "M23 15C23 7 28 4 32 6") + n("#FFE9C4", 2.4, "M23 15C23 7 28 4 32 6") + o(18, 34, 15, "#34386A") + f("#A79FD6", "M16 13L27 15L26 22L15 20Z") + n("#fff", 2.6, "M8.5 33C9 29 11 26.5 14 25.5"), 1, "47% 65%"],
  dune: [124, 30, f("#FFC56B", "M3 18C14 6 28 6 42 13C58 1 80 1 94 12C104 7 114 10 121 18C126 26 100 28.5 62 28.5S-3 26 3 18Z") + n("#E08E3A", 2.2, "M22 19C32 15 40 16 48 19M74 13C84 10 90 13 96 17"), 1, "50% 100%"],
  parasol: [88, 100, n(INK, 7, "M44 14V97") + n("#fff", 2.8, "M44 14V97") + f("#FF3B30", "M3 42C4 16 22 3 44 3S84 16 85 42Q77 35 70 42Q61 35 53 42Q44 35 35 42Q27 35 18 42Q10 35 3 42Z") + f("#fff", "M18 42Q20 14 44 3Q34 18 35 42Q27 35 18 42ZM70 42Q68 14 44 3Q54 18 53 42Q61 35 70 42Z") + o(44, 3, 2.2, "#FFC21A"), 1, "50% 97%"],
  palm: [60, 92, f("#B9743A", "M25 91C24 66 26 46 33 28L41 31C36 48 36 68 38 91Z") + n(INK, 1.8, "M27 74C31 76 34 76 37 74M28 58C32 60 34 60 37 58M31 43C34 45 36 45 38 43") + f("#1FA85A", "M37 28C28 16 13 14 2 27C13 25 26 28 37 28ZM37 28C31 10 20 3 8 7C20 11 28 19 37 28ZM37 28C46 16 54 18 59 33C52 28 45 27 37 28ZM37 28C38 10 47 3 57 7C48 12 42 19 37 28Z") + f("#14854A", "M37 28C24 26 13 33 10 46C19 36 28 31 37 28Z") + o(33, 31, 3.6, "#8A5230") + o(41, 32, 3.6, "#8A5230"), 1, "52% 98%"]
});

Object.assign(ART, {
  nut: [32, 20, f("#F2B95C", "M9 2C14 1 17 5 21 4C27 2 31 6 30 11C29 17 23 19 18 15C15 13 14 18 9 18C0 18 0 3 9 2Z") + n("#B9772A", 1.5, "M7 7V12M12 6V9M12 13V14M22 8V12M26 8V11"), 1, "50% 100%"],
  half: [18, 13, f("#F2B95C", "M1.5 2C2 10 6 12 10 11.5C15 11 17 6 16 1.5C12 5 6 5 1.5 2Z")],
  kern: [10, 12, f("#C8542E", "M5 1C9 2 9.5 9 5 11C.5 9 1 2 5 1Z")],
  home: [86, 84, n(INK, 5.4, "M44 24V14") + n("#1FA85A", 2, "M44 24V14") + [0, 1, 2, 3, 4].map((i) => o((44 + 7 * Math.sin(i * 1.257)).toFixed(1), (9.5 - 7 * Math.cos(i * 1.257)).toFixed(1), 4.6, "#FF4F93", ' stroke-width="1.8"')).join("") + o(44, 9.5, 3.4, "#FFD400") + f("#C97F40", "M4 62C2 38 18 20 43 20S84 38 82 62C80 74 66 78 43 78S6 74 4 62Z") + f("#9A5522", "M63 26C77 34 84 48 82 62C80 74 68 77 54 78C70 66 72 42 63 26Z", flat) + n(INK, 2, "M30 23L36 36H56L61 25M56 36L64 51L81 49M36 36L30 43M64 51L60 60") + n("#FFD9A0", 2.4, "M14 45C16 38 19 33 24 29") + f("#F0AE38", "M46 63C58 63 72 62 84 57C88 66 80 77 64 78C56 79 48 79 42 78Z") + `<ellipse cx="29" cy="60" rx="22" ry="17" fill="#2A1712"/>` + o(21, 60, 6, "#B7DD4A", ' stroke-width="1.6"') + o(38, 60, 6, "#B7DD4A", ' stroke-width="1.6"') + f("#fff", "M15.8 61H26.2A5.3 5.3 0 0 1 15.8 61ZM32.8 61H43.2A5.3 5.3 0 0 1 32.8 61Z", ' stroke-width="1.4"') + o(21, 62.6, 1.8, INK, flat) + o(38, 62.6, 1.8, INK, flat), 1, "50% 94%"],
  petal: [13, 11, f("#FF4F93", "M1 6C2 0 10 0 12 5C10 11 3 11 1 6Z")],
  fume: [56, 42, f("#A6E22E", "M14 38C1 39-1 24 9 21C6 9 21 2 28 9C36 0 51 7 47 19C58 23 55 39 42 37C35 42 21 42 14 38Z") + n("#6FB51E", 2.8, "M22 29C16 23 24 14 31 18C38 22 33 31 27 27") + n("#6FB51E", 2.4, "M42 27C44 25 46 25 48 27"), 1],
  moth: [28, 24, f("#FF8AC2", "M13 12C8 2 0 1 1 8C2 13 7 14 13 12ZM15 12C20 2 28 1 27 8C26 13 21 14 15 12Z") + f("#FFC21A", "M13 13C7 14 4 18 7 21C10 23 13 19 13 13ZM15 13C21 14 24 18 21 21C18 23 15 19 15 13Z") + n(INK, 3.6, "M14 8V18") + n(INK, 1.4, "M14 7L10 2M14 7L18 2"), 1],
  smoke: [48, 34, f("%c", "M12 31C1 32-1 19 8 17C5 7 18 1 24 7C31 0 44 5 41 15C50 19 47 32 36 30C30 34 18 34 12 31Z") + n("#fff", 2.2, "M13 13C14 10 17 8 20 9")],
  crystal: [72, 84, f("#FFC21A", "M18 66H54L63 82H9Z") + o(36, 36, 34, "#A9ECFF") + n("#fff", 3.4, "M11 32C12 24 16 17 23 13"), 1, "50% 96%"],
  swirl: [44, 44, n("#8B5BFF", 4.6, "M22 22C22 19 26 19 27 23C27 29 18 30 16 23C15 14 26 11 32 18C38 28 28 38 18 35C6 31 6 14 18 8")],
  balloon: [34, 74, n(INK, 4.8, "M17 40C13 50 21 58 17 72") + n("#fff", 1.6, "M17 40C13 50 21 58 17 72") + f("#FF3B30", "M13 41L17 36L21 41Z") + f("#FF3B30", "M17 2C27 2 32 9 32 18C32 28 24 37 17 38C10 37 2 28 2 18C2 9 7 2 17 2Z") + n("#fff", 2.4, "M8 16C8 11 10 8 14 7"), 1, "50% 100%"],
  scrap: [15, 13, f("#FF3B30", "M1.5 4L8 1L13.5 5L10 12L5.5 8.5Z")],
  sting: [84, 78, [[69, 66, 9.5], [71, 52, 9], [66, 39, 8.6], [56, 29, 8.2], [44, 24, 7.6]].map((q) => o(q[0], q[1], q[2], "#9340D6")).join("") + f("#FFC21A", "M41 16C26 10 12 20 11 40C18 31 28 31 38 32C43 28 44 21 41 16Z") + n("#D9A6FF", 1.8, "M66 50C66 48 67 46 69 45M51 27C52 25 54 24 56 24"), 1, "83.3% 92.3%"],
  apple: [28, 32, f("#1FA85A", "M15 7C16 2 21 0 25 2C24 7 20 9 15 7Z") + n(INK, 2.4, "M14 10C14 7 13 5 12 3") + f("%c", "M14 11C19 6 27 9 27 18C27 26 21 32 14 30C7 32 1 26 1 18C1 9 9 6 14 11Z") + n("#fff", 2.2, "M6 19C6 16 7 14 9 13"), 1, "50% 100%"],
  venom: [10, 13, ART.drop[2].replace("#7FDDFF", "#A6E22E")],
  lamp: [30, 42, n(INK, 2.2, "M15 1V9") + f("#FF3B30", "M9 8H21L25 15H5Z") + f("#FFE9A8", "M6 15H24L26 34H4Z") + f("#FF7A1F", "M15 18C20 24 20 31 15 31S10 24 15 18Z") + f("#FF3B30", "M3 34H27V40H3Z"), 1, "50% 0%"],
  haze: [128, 36, f("#F4F5FF", "M8 33C-3 32 0 18 12 19C14 7 32 5 38 14C46 1 66 1 72 11C82 3 98 6 101 17C113 13 126 20 121 30C119 34 114 34 110 34Z") + n("#C3CAE8", 2.4, "M24 25C28 22 33 22 37 25M78 24C82 21 87 21 91 24"), 1],
  burrow: [108, 26, `<ellipse cx="54" cy="13" rx="50" ry="11" fill="#7E4722"/><ellipse cx="54" cy="14" rx="40" ry="7" fill="#2A1712"${flat}/>`, 1],
  brim: [116, 27, f("#A86A3C", "M5 25C4 16 8 8 14 5C24 13 40 15 58 15S92 13 102 5C108 8 112 16 111 25Z") + o(24, 19, 2.6, "#D08E5A", flat) + o(66, 21, 2.2, "#D08E5A", flat) + n("#6CCB4A", 2.4, "M92 22C91 18 89 15 87 13M92 22C92 17 93 14 95 11M92 22C94 18 97 16 100 16"), 1, "50% 100%"],
  mk: [38, 62, f("#E0A45C", "M9 28H29C32 40 32 52 32 61H6C6 52 6 40 9 28Z") + f("#FFE9C4", "M19 34C25 38 25 54 24 60H13C12 52 13 38 19 34Z", flat) + f("#5B3322", "M6 12C0 8-1 16 4 19ZM32 12C38 8 39 16 34 19Z") + f("#E0A45C", "M19 2C30 2 36 9 35 18C34 25 29 26 26 31C23 35 21 36 19 36S15 35 12 31C9 26 4 25 3 18C2 9 8 2 19 2Z") + o(11.5, 16, 6, "#5B3322", flat) + o(26.5, 16, 6, "#5B3322", flat) + o(12, 16, 4.4, "#fff", flat) + o(26, 16, 4.4, "#fff", flat) + o(12.6, 16, 1.9, INK, flat) + o(25.4, 16, 1.9, INK, flat) + f(INK, "M15 24C15 21 23 21 23 24C23 27 20 29 19 29S15 27 15 24Z", flat), 1, "50% 100%"],
  clod: [14, 12, f("#8A4B28", "M2 7L4 2L10 1L13 6L9 11L3 10Z")],
  rainbow: [94, 74, (() => { const q = (i) => [87 - 6 * i, 68 - 6 * i], arc = (i) => { const [a, b] = q(i); return `M91 ${71 - b}A${a} ${b} 0 0 0 ${91 - a} 71`; }, [a, b] = q(4);
    return ["#FF4F93", "#FFC21A", "#1FB56A", "#2D7BFF"].map((c, i) => f(c, `${arc(i)}H${91 - a}A${a} ${b} 0 0 1 91 ${71 - b}Z`, i ? ' stroke-width="1.6"' : "")).join(""); })(), 1, "100% 6%"],
  shoot: [32, 50, f("#A9D94A", "M16 1C23 12 28 28 27 46H5C4 28 9 12 16 1Z") + f("#C98A4B", "M5 46C4 39 5 32 7 26C13 28 19 34 20 46Z") + f("#8A5230", "M27 46C28 38 27 31 25 24C20 28 16 36 16 46Z") + f("#E3B06B", "M10 18C12 12 14 6 16 1C19 6 22 12 23 18C20 18 18 21 17 25C15 21 13 18 10 18Z") + f("#8A4B28", "M1 48C1 41 7 39 11 42C14 38 20 39 22 42C27 39 32 42 31 48Z"), 1, "50% 98%"],
  leaf: [18, 10, f("#1FA85A", "M1 6C5 0 12 0 17 4C12 10 6 10 1 6Z") + n("#8FE08A", 1.4, "M5 6L12 4.6")]
});

/* ---------------- moving ---------------- */
// A motion is written "at x y r s w h a, ease | …": per cent of the time, way in u, turn, size, width, height, opacity.
// What a step leaves out is at rest; before the first step and after the last nothing changes.
const EASE = { o: "cubic-bezier(.2,.7,.35,1)", i: "cubic-bezier(.6,0,.9,.55)", b: "cubic-bezier(.34,1.7,.6,1)", l: "linear", s: "steps(1,end)" };
function frames(steps, u, flip) {
  const list = steps.split("|").map((step) => {
    const v = { x: 0, y: 0, r: 0, s: 1, w: 1, h: 1, a: 1 }, [at, ...set] = step.trim().split(/\s+/);
    let easing = "ease-in-out";
    set.forEach((q) => { if (EASE[q]) easing = EASE[q]; else v[q[0]] = +q.slice(1); });
    return { offset: at / 100, easing, opacity: v.a, transform: `translate(${(v.x * u).toFixed(2)}px,${(v.y * u).toFixed(2)}px) rotate(${v.r}deg) scale(${(v.s * v.w * (flip ? -1 : 1)).toFixed(4)},${(v.s * v.h).toFixed(4)})` };
  });
  if (list[0].offset > 0) list.unshift({ ...list[0], offset: 0 });
  if (list[list.length - 1].offset < 1) list.push({ ...list[list.length - 1], offset: 1 });
  return list;
}
/** n of a thing thrown up from (x, y): w to each side, h high. */
const burst = (name, count, x, y, w, h, t, len = 32, spin = 120) => Array.from({ length: count }, (_, i) => {
  const k = count > 1 ? i / (count - 1) * 2 - 1 : 0, up = h * (1 - .4 * k * k) * (i % 2 ? .66 : 1), all = Array.isArray(name) ? name[i % name.length] : name;
  t += (i * 3 % 4) * .9 - 1;
  return [all, x, y, `${t} s0 o | ${t + len * .4} x${k * w * .6} y${-up} r${k * spin * .5} i | ${t + len} x${k * w} y${h * .3} r${k * spin} s.85 | ${t + len + 3} x${k * w} y${h * .3} r${k * spin} s0`];
});
/** Sound: arcs going out from (x, y) towards deg. */
const rings = (x, y, deg, t, color, far = 26) => [0, 1, 2].map((i) => {
  const q = deg * Math.PI / 180, a = t + i * 6, way = (d) => `x${Math.cos(q) * d} y${Math.sin(q) * d} r${deg}`;
  return ["arc" + color, x, y, `${a} ${way(0)} s.35 a0 s | ${a + .1} ${way(0)} s.35 o | ${a + 13} ${way(far * .8)} s.85 | ${a + 17} ${way(far)} s1 a0`];
});
const puff = (x, t, s = 1) => [["dust", x, 92, `${t} s0 o | ${t + 7} x-7 y-3 s${s} | ${t + 15} x-12 y-6 s0`], ["-dust", x, 92, `${t} s0 o | ${t + 7} x7 y-2 s${s * .8} | ${t + 15} x13 y-5 s0`]];
const shake = (from, to, x, r, rest = "") => { let s = "", k = 1; for (let t = from; t < to; t += 2.2, k = -k) s += ` | ${t.toFixed(1)} x${x * k} r${r * k} ${rest}`; return s; };
const pop = (from, to, more = "") => `${from} s0 ${more} b | ${from + 9} ${more} | ${to} ${more} i | ${to + 7} s0 ${more}`;

/* ---------------- one for every set ---------------- */
// back, front: props [name, x, y (its middle), motion, props on it, pivot, clip]; me: the animal's motion.
// A prop "me" is a still copy of the animal: a number after it turns its hue, clip cuts a piece out of it.
// fit: smaller, when something needs the room above it. cut: [y, motion] hides what is below that line.
const RIDE = "0 x-135 o | 32 x5 | 42 r-21 o | 54 r-17 | 63 r3 i | 69";
const SPIN = "0 r-1100 o | 40 r0 | 74 i | 90 r500";
// Where the lizard and its tail come apart, and the scorpion without its tail.
const TAIL = "82% 28%,82% 35%,79.5% 47%,76% 63%,61.5% 69.5%", STUNG = "polygon(-10% -10%,22% -10%,22% 12%,27% 24%,34% 35%,37% 38%,66% 38%,68% 34%,75% 24%,83% 13%,83% -10%,110% -10%,110% 110%,-10% 110%)";
const SETS = {
  // "Hop on": rides in on a tiger-striped board and stops with a wheelie
  tiger: { ms: 1750, fit: .88, pivot: "22% 100%", me: RIDE + " | 76 y-15 r4 o | 83",
    back: [["lines", -12, 52, "4 x-50 a0 | 12 x-24 | 28 x-6 | 36 x0 a0"]],
    front: [["board", 50, 92, RIDE + " | 72 i | 90 x125", [["wheel", 21, 18, SPIN], ["wheel", 73, 18, SPIN]], "19% 100%"], ...puff(20, 33, 1.2)] },
  // "Nearly": bursts out of the water, slips and just stays up
  hippo: { ms: 1900, cut: [93, "74 | 81 y16"], me: "10 y108 o | 27 y-26 r5 i | 38 y0 | 42 w1.1 h.88 | 47 o | 54 r-19 y2 | 59 r-17 y2 | 66 r11 | 72 r-4 | 77",
    back: [["crown", 50, 74, "10 h0 w.6 o | 24 h1.25 w1.1 | 38 h.1 w1.3 a0"], ["crown", 50, 78, "36 h0 w.9 o | 43 h.6 w1.2 | 52 h.1 w1.3 a0"]],
    front: [["puddle#3EC6FF", 50, 93, "0 s0 b | 12 | 36 | 41 w1.1 h.8 | 47 | 74 i | 82 w1.2 h0"], ...burst("drop", 7, 50, 74, 56, 62, 14, 34, 60)] },
  // "Pondering": thinks for a while, then the light goes on
  bear: { ms: 1900, fit: .82, me: "0 y40 a0 o | 13 r-5 | 30 r-8 y1 | 47 r-5 | 52 w1.06 h.9 o | 60 y-13 r4 w.96 h1.07 i | 68 | 71 w1.06 h.92 | 76",
    back: [["glow", 80, 33, "50 s0 b | 58 s1.25 | 64 s.95 | 71 s1.2 | 80 s0"], ...burst("star", 5, 80, 30, 34, 38, 53, 26)],
    front: [["bubble", 37, 25, pop(13, 45)], ["cloud", 17, 9, pop(17, 46), [["dot" + INK, 13, 15, "22 s0 b | 27"], ["dot" + INK, 22, 15, "28 s0 b | 33"], ["dot" + INK, 31, 15, "34 s0 b | 39"]]]] },
  // "Let's run": hops in with the loot, dropping carrots
  rabbit: { ms: 1750, me: "0 x112 | 8 x92 y-22 r-8 o | 15 x74 i | 17 x71 w1.1 h.88 | 26 x52 y-24 r-8 o | 34 x36 i | 36 x33 w1.1 h.88 | 46 x14 y-28 r-9 o | 55 i | 59 w1.13 h.85 | 65 y-6 h1.05 | 71",
    back: [...puff(82, 34, 1.1), ...puff(52, 55, 1.2), ["lines", 100, 60, "18 a0 | 24 x14 | 44 x0 | 52 x-6 a0"]],
    front: [["carrot", 86, 60, "24 s0 o | 32 x8 y-34 r100 i | 44 x18 y26 r200 | 50 x23 y16 r230 | 55 x26 y26 r265 | 76 x26 y26 r265 | 82 x26 y26 r265 s0"], ["carrot", 76, 56, "44 s0 o | 52 x-2 y-42 r-90 i | 64 x-12 y30 r-250 | 69 x-15 y21 r-262 | 74 x-17 y30 r-275 | 80 x-17 y30 r-275 s0"]] },
  // Tentacles come up one after another before the rest does
  octopus: { ms: 1900, cut: [93, "76 | 83 y16"], me: "30 y100 o | 45 y-14 r-4 i | 53 y0 | 57 w1.09 h.9 | 64 r4 | 70 r-3 | 76",
    back: [["-arm", 3, 60, "8 h0 b | 18 r-6 | 28 r9 | 40 r-9 | 52 r8 | 64 r-4 i | 74 h0"], ["arm", 97, 60, "15 h0 b | 25 r6 | 35 r-9 | 46 r9 | 58 r-8 | 67 r4 i | 77 h0"]],
    front: [["puddle#5B3FB0", 50, 94, "0 s0 b | 10 | 76 i | 83 w1.2 h0"], ["-arm", 26, 72, "20 h0 s.7 b | 29 s.7 r-8 | 38 s.7 r8 i | 47 s.7 h0"], ["arm", 74, 72, "24 h0 s.7 b | 33 s.7 r8 | 41 s.7 r-8 i | 49 s.7 h0"], ...[[16, 42], [84, 46], [36, 52], [66, 56]].map(([x, t], i) => ["bubble", x, 70, `${t} s0 o | ${t + 9} x${i % 2 ? 4 : -4} y-34 s1.1 | ${t + 24} y-72 s.9 | ${t + 26} y-74 s0`])] },
  // Sidesteps in and snaps
  crab: { ms: 1800, me: "0 x112 r0 o | 6 x92 r9 y-3 | 11 x88 o | 17 x66 r-9 y-3 | 22 x62 o | 28 x38 r9 y-3 | 33 x34 o | 40 x-9 r-9 y-3 | 45 x-9 | 51 x0 b | 58 y-7 | 62 | 69 y-7 | 73",
    back: [...puff(78, 11, .8), ...puff(52, 22, .8), ...puff(20, 40, 1)],
    front: [-1, 1].flatMap((k) => { const x = 50 + 51 * k, name = k < 0 ? "claw" : "-claw";
      return [[name, x, 30, `46 s0 b | 55 r${-8 * k} | 76 r${-8 * k} i | 82 s0`, [["thumb", 23, 14, "46 r24 | 56 r30 i | 60 r-12 | 63 r-12 o | 67 r30 i | 71 r-12"]]], ["tick", x - 6 * k, 1, "60 s0 b | 63 | 67 s0"], ["tick", x - 6 * k, 1, "71 s0 b | 74 | 78 s0"]]; }) },
  // Rolls onto the pillow curled up and springs open
  shrimp: { ms: 1850, pivot: "52% 54%", me: "8 x-108 y18 r-760 s.6 a0 s | 8.1 x-108 y18 r-760 s.6 l | 34 x-14 y6 r-90 s.6 o | 42 y9 s.6 | 47 y14 s.55 w1.25 h.75 | 57 y-10 s1.12 b | 66 y0 | 71 r-4 | 76",
    back: [["moon", 88, 12, "44 y-40 a0 b | 56 r10 | 64 r-9 | 72 r5 | 80 y-30 a0"], ["star", 14, 10, pop(50, 76)], ["star", 30, -2, pop(54, 75)], ...burst(["plume#fff", "plume#BFE6FF"], 7, 50, 74, 70, 60, 47, 34, 260)],
    front: [["pillow", 50, 90, "0 y-34 a0 i | 9 | 13 w1.08 h.75 | 18 | 42 | 47 w1.1 h.6 | 55 h1.12 | 61 | 74 i | 82 y12 s0"]] },
  // Comes up on its own fountain and shouts
  whale: { ms: 1950, fit: .84, cut: [94, "74 | 82 y16"], me: "8 y92 o | 26 y-31 i | 34 y-23 | 42 y-30 r-4 | 47 y-28 r3 | 51 y-30 r-4 | 55 y-28 r3 | 59 y-30 r-4 | 63 y-27 i | 72 y0 | 75 w1.1 h.88 | 80",
    back: [["spout", 50, 78, "8 h0 o | 26 h1.2 | 34 h1.02 | 42 h1.18 | 51 h1.08 | 59 h1.18 | 63 h1.1 i | 72 h0"]],
    front: [["puddle#3EC6FF", 50, 94, "0 s0 b | 11 | 72 | 76 w1.1 h.75 i | 83 w1.2 h0"], ...burst("drop", 6, 50, 78, 54, 46, 10, 30, 60), ...rings(4, 32, 185, 40, "#FF3B30", 28), ...burst("drop", 4, 50, 86, 50, 26, 71, 14, 40)] },
  // Jumps the fence and stands its ground
  sheep: { ms: 1800, me: "5 y6 s.5 a0 s | 5.1 y6 s.5 o | 11 y-4 s.55 | 17 y0 s.55 h.8 o | 29 y-44 s.8 r-8 i | 42 y0 r3 | 46 w1.14 h.82 | 53 | 58 y-9 o | 62 i | 64 w1.07 h.92 | 68 | 71 y-9 o | 75 i | 77 w1.07 h.92 | 81",
    back: [["fence", 50, 74, "29 a0 s | 29.1 | 42 | 46 r2 | 50 r-2 | 54 | 76 i | 83 h0"], ...burst("dust", 7, 50, 56, 66, 46, 43, 32, 90)],
    front: [["fence", 50, 74, "0 h0 b | 8 | 29 s | 29.1 a0"], ...puff(50, 62, 1.2), ...puff(50, 75, 1.2)] },
  // "Understood": marches in, the bell rings, it nods
  cow: { ms: 1850, fit: .86, me: "0 x-118 | 6 x-98 y-9 r-7 o | 11 x-84 i | 17 x-64 y-9 r6 o | 22 x-50 i | 28 x-30 y-9 r-7 o | 34 x-12 i | 40 x-2 y-9 r5 o | 46 i | 49 w1.08 h.9 | 54 | 60 y5 r5 h.95 | 65 | 71 y5 r5 h.95 | 76",
    back: [...puff(8, 11), ...puff(28, 22), ...puff(46, 34), ...puff(50, 46, 1.2), ["bell", 88, 21, "42 y-36 a0 b | 51 r0 | 56 r26 | 63 r-22 | 70 r16 | 76 r-6 i | 82 y-30 a0", [["clapper", 18, 36, "52 r0 | 58 r-30 | 65 r26 | 72 r-18 | 78"]]], ...rings(106, 30, -10, 56, "#FFC21A", 14), ...rings(68, 14, 195, 63, "#FFC21A", 14)] },
  // Darts past with cheese falling behind it, comes back and gets a cramp
  mouse: { ms: 1800, me: "0 x125 w1.22 h.84 l | 15 x-118 w1.22 h.84 s | 21 x-118 w1.22 h.84 o | 33 x5 r9 w1.1 h.92 | 38 r-4 | 42" + shake(46, 74, 1.8, 2.2) + " | 77",
    back: [["lines", 88, 66, "2 x24 a0 | 6 x14 | 14 x-30 | 18 x-50 a0"], ...[[94, 5], [56, 8], [14, 11]].map(([x, t], i) => ["cheese", x, 82, `${t} s0 y-10 o | ${t + 7} y-26 r${i % 2 ? 14 : -14} i | ${t + 15} y0 | ${t + 18} w1.1 h.85 | ${t + 22} | ${66 + i * 4} i | ${73 + i * 4} s0`])],
    front: [...burst("crumb", 6, 50, 84, 60, 30, 9, 26, 200), ...puff(66, 32, 1.1), ["bolt", 6, 56, "46 s0 b | 50 s1.1 | 54 s.8 | 58 s1.15 | 62 s0"], ["-bolt", 94, 48, "52 s0 b | 56 s1.1 | 60 s.8 | 64 s1.15 | 68 s0"], ["bolt", 24, 94, "60 s0 b | 64 s1.1 | 68 s.8 | 72 s1.1 | 76 s0"]] },
  // Bats gather, the cape closes and opens
  snake: { ms: 1950, me: "33 a0 s | 33.1 s.9 | 46 s.9 | 55 s1.14 y3 b | 62 r-4 | 68 r3 | 76",
    back: [["orb", 50, 46, "0 s0 b | 13 | 72 i | 81 s0"]],
    front: [["cape", 28, 52, "28 s0 x23 b | 36 x0 | 45 x0 i | 53 x-8 w.28 | 72 x-8 w.28 i | 79 x-8 w0"], ["-cape", 122, 52, "28 s0 x-23 b | 36 x0 | 45 x0 i | 53 x8 w.28 | 72 x8 w.28 i | 79 x8 w0"],
      ...[[-60, -10, 8, 18], [66, 0, 92, 12], [-30, 60, 14, 74], [54, 54, 88, 70]].map(([fx, fy, x, y], i) => { const t = i * 2, q = [];
        for (let k = 0; k <= 6; k++) { const p = k / 6; q.push(`${(4 + t + p * 20).toFixed(1)} x${(fx * (1 - p) + (50 - x) * p * p).toFixed(1)} y${(fy * (1 - p) + (48 - y) * p * p - 14 * Math.sin(p * 3.14)).toFixed(1)} w${k % 2 ? .6 : 1} ${k ? "" : "a0"}`); }
        q.push(`31 x${50 - x} y${48 - y} s0 | 48 x${50 - x} y${48 - y} s0 o | 58 x${(x - 50) * .1} y${(y - 48) * .1} w1.1 | 62 y-4 w.6 | 66 w1.1 | 72 x${(x - 50) * .5} y-10 w.6 | 78 x${(x - 50) * .9} y-24 a0`);
        return ["bat", x, y, q.join(" | ")]; })] },
  // Leaps in time with the heartbeat
  deer: { ms: 1800, me: "0 x-122 o | 9 x-92 y-34 r-11 o | 18 x-62 r4 i | 21 x-58 w1.1 h.88 o | 32 x-28 y-40 r-11 o | 43 r4 i | 47 w1.13 h.84 | 53 | 59 y-8 s1.05 | 63 | 68 y-8 s1.05 | 73",
    back: [["pulsebox", 50, 58, "4 x-130 l | 42 x0 | 58 | 66 a0", [["pulse", 65, 22, "4 x130 l | 42 x0"]]], ["love", 50, 44, "46 s0 b | 55 s1.15 | 59 s1.32 | 63 s1.1 | 68 s1.32 | 73 s1.1 i | 81 s0"], ...burst("heart", 6, 50, 40, 66, 50, 55, 27, 50)],
    front: [...puff(-6, 18, 1), ...puff(50, 43, 1.2)] },
  // Big jaws snap shut twice and let the owner out
  croc: { ms: 1850, me: "12 a0 s | 12.1 s.4 y-20 | 40 s.4 y-20 b | 53 s1.1 | 59 | 64 r-4 | 70 r3 | 76",
    back: [["maw", 50, 52, "0 h0 o | 8 | 14 h.25 | 19 h.9 | 25 h.25 | 40 h.25 | 47 h1 | 60 i | 68 h0 s.6"]],
    front: [["jaw", 50, 28, "0 y-44 a0 o | 7 y-14 i | 13 y14 | 19 y-10 i | 25 y14 | 28 y14 r1.5 | 31 y14 r-1.5 | 34 y14 r1.5 | 38 y14 o | 47 y-20 | 56 y-22 i | 66 y-60 a0"], ["chin", 50, 74, "0 y40 a0 o | 7 y12 i | 13 y-10 | 19 y8 i | 25 y-10 | 28 y-10 r1.5 | 31 y-10 r-1.5 | 34 y-10 r1.5 | 38 y-10 o | 47 y15 | 56 y17 i | 66 y50 a0"],
      ["tick", 2, 50, "13 s0 b | 16 | 19 s0"], ["-tick", 98, 50, "25 s0 b | 28 | 32 s0"], ["tooth", 60, 54, "46 s0 o | 57 x24 y-58 r240 i | 71 x40 y34 r520 | 75 x45 y24 r580 | 79 x48 y34 r640 | 83 x48 y34 s0"]] },
  // Only the eyes at first, then colour after colour
  chameleon: { ms: 2000, fit: .92, me: "51 a0 | 58 | 67 s1.05 | 72 | 76",
    back: [["me140", 50, 50, "24 a0 | 31 | 40 | 48 a0"], ["me250", 50, 50, "38 a0 | 45 | 54 | 60 a0"]],
    front: [["eye", 27, 38, "4 s0 b | 11 | 25 h1 | 27 h.08 | 29 | 50 | 57 a0", [["pupil", 14, 14, "9 x-4 | 13 x-4 | 17 x5 | 22 x5 | 30 x0"]]], ["eye", 48, 43, "7 s0 b | 14 s1.1 | 25 s1.1 | 27 s1.1 h.08 | 29 s1.1 | 50 s1.1 | 57 s1.1 a0", [["pupil", 14, 14, "9 x5 | 13 x5 | 17 x-5 | 22 x-5 | 30 x0"]]],
      ["tongue", -4, 57, "65 w0 a0 s | 65.1 w0 o | 70 w1 | 73 w1 i | 78 w0 | 78.1 w0 a0"], ["fly", -22, 53, "40 x-14 y-34 a0 | 46 x6 y-26 r14 | 52 x-10 y-14 r-14 | 58 x4 y-10 r14 | 64 y0 | 72 y0 i | 78 x36 y4 s.3 | 78.1 a0"]] },
  // A cup of foam, and the barista rises out of it
  alpaca: { ms: 1950, cut: [60, "64 y0 i | 74 y62"], me: "16 y72 o | 34 y-18 r-3 | 42 y-10 r3 | 50 y-16 r-3 | 58 y-12 | 64 y-14 | 74 y0 | 78 w1.05 h.94 | 82",
    back: [["steam", 6, 26, "26 y14 a0 | 36 y0 | 50 y-10 | 58 y-18 a0"], ["-steam", 95, 20, "34 y14 a0 | 44 y0 | 56 y-10 | 64 y-18 a0"], ...burst("bean", 6, 46, 56, 70, 62, 20, 38, 300)],
    front: [["foam", 43, 57, "8 s0 b | 17 | 24 w1.1 h1.2 | 34 h.9 | 58 | 64 i | 74 y62 a0"], ["cup", 50, 80, "0 x-90 r-10 o | 9 x5 r6 | 14 | 64 i | 74 y62 a0"]] },
  // Swoops into the spotlight and sings
  parrot: { ms: 1950, me: "4 x86 y-54 r26 s.8 a0 | 8 x74 y-40 r20 s.8 | 18 x20 y-4 r-14 s.9 | 27 x-26 y-22 r12 s.9 | 38 x0 y0 i | 42 w1.12 h.86 | 48 | 54 r-7 | 61 r7 | 68 r-7 | 75 r4 | 80",
    back: [["beam", 50, 46, "0 r-26 a0 | 8 r-22 | 20 r16 | 34 r-6 | 42 r0 | 74 | 82 a0"], ...burst(["plume#FF3B30", "plume#FFC21A", "plume#2D6BFF"], 7, 50, 56, 68, 46, 35, 36, 240)],
    front: [["note#FFC21A", 88, 30, 50, 14], ["note#FF4FA0", 12, 34, 55, -14], ["note#3EC6FF", 94, 44, 61, 16], ["note#2FC07A", 8, 48, 66, -12]].map(([s, x, y, t, k]) => [s, x, y, `${t} s0 r${k} b | ${t + 6} x${k * .3} y-8 r${-k} | ${t + 12} x${k * .7} y-20 r${k} | ${t + 18} x${k} y-32 r${-k} s.9 | ${t + 20} x${k} y-34 s0`]) },
  // Out of the egg, up on its toes, and crows
  rooster: { ms: 1900, fit: .92, me: "30 a0 s | 30.1 s.45 y-8 | 33 s.45 y-8 b | 45 s1 y-6 | 51 y0 | 55 w1.09 h.86 o | 62 w.94 h1.13 r4 | 66 w.95 h1.1 r5 | 70 w.94 h1.13 r4 | 75 w.95 h1.1 r5 | 79 w1.05 h.95 | 82",
    back: [...rings(4, 36, 205, 59, "#FF7A1F", 26), ...burst("plume#fff", 6, 50, 56, 60, 44, 40, 32, 240)],
    front: [["shell", 50, 78, "0 y-48 a0 i | 9 y0 | 12 w1.08 h.9 | 15 | 18 r8 | 22 r-9 | 26 r9 | 30 r-6 | 33 r0 | 44 i | 54 y14 h0 w1.2"], ["lid", 50, 47.5, "0 y-48 a0 i | 9 y0 | 12 y5 w1.08 h.9 | 15 | 18 x5 r8 | 22 x-6 r-9 | 26 x6 r9 | 30 x-4 r-6 | 33 r0 o | 43 x30 y-30 r110 i | 56 x54 y48 r230 | 59 x56 y48 r240 s0"]] },
  // Flies a loop, lands, and has to hold the jar up
  bee: (() => {
    const at = (p) => p < .4 ? [104 - 260 * p, -10 + 18 * Math.sin(p * 4)] : p < .85 ? [Math.sin((p - .4) * 13.96) * -26, 6 - 24 * (1 - Math.cos((p - .4) * 13.96))] : [0, 6 * (1 - p) / .15];
    const path = Array.from({ length: 21 }, (_, i) => [i / 20, ...at(i / 20)]);
    return { ms: 2000, fit: .78, me: path.map(([p, x, y]) => `${(p * 44).toFixed(1)} x${x.toFixed(1)} y${(y - 12 * Math.min(1, (1 - p) * 5)).toFixed(1)} r${p < .4 ? -12 : 0} l`).join(" | ") + " | 48 w1.08 h.9 | 53 | 60 i | 63 y2 w1.1 h.86" + shake(67, 81, .9, 1.2, "h.96") + " | 83",
      back: path.filter((q, i) => i % 2 && i < 18).map(([p, x, y]) => ["dot#fff", 50 + x, 50 + y, `${p * 44 + 3} s0 b | ${p * 44 + 8} | ${p * 44 + 22} | ${p * 44 + 30} s0`]),
      front: [["jar", 50, 13, "48 y-46 a0 i | 60 y0 | 63 y7 h.86 w1.06" + shake(67, 81, .9, 1.5, "y3") + " | 84 y-8 s0"], ...burst("star", 4, 50, 20, 44, 22, 61, 20), ["dropy", 84, 48, "66 s0 | 70 | 77 y18 | 80 y22 s0"], ["dropy", 16, 50, "70 s0 | 74 | 80 y16 | 83 y20 s0"]] };
  })(),
  // Down on the thread and a swing in front of its web
  spider: { ms: 1950, pivot: "66% -32%", me: "0 y-70 a0 s | .1 y-70 o | 16 y8 | 22 y-4 | 28 y0 | 37 r17 | 48 r-15 | 58 r11 | 67 r-6 | 75 r0",
    kids: [["thread", 66, -7, "72 | 78 h0", null, "50% 0%"]],
    back: [["web", 50, 48, "14 s0 r-40 b | 26 r0 | 70 i | 79 s0 r30"], ...burst("heart", 6, 50, 60, 62, 50, 54, 27, 60)] },
  // The toaster shakes and up go the slices
  toast: { ms: 1850, fit: .84, me: "0 y-46 a0 i | 12 y0 | 16 w1.12 h.84 | 21" + shake(24, 45, 1.3, 1.5) + " | 47 w1.09 h.84 o | 55 y-14 w.95 h1.1 i | 63 y0 | 67 w1.08 h.9 | 72",
    back: [["glow", 50, 62, "22 s0 a0 | 34 s1.7 a.8 | 46 s2.1 | 52 s2.3 a0"], ["slice", 36, 48, "47 s.7 a0 s | 47.1 s.7 o | 58 x-20 y-40 r-50 i | 72 x-32 y34 r-150 | 75 x-34 y28 r-165 | 78 x-35 y34 r-172 | 83 x-35 y34 r-172 s0", null], ["slice", 62, 48, "49 s.7 a0 s | 49.1 s.7 o | 60 x18 y-46 r60 i | 74 x32 y34 r170 | 77 x34 y28 r180 | 80 x35 y34 r188 | 84 x35 y34 r188 s0"]],
    front: [["steam", 12, 32, "28 y12 a0 | 36 y0 | 46 y-10 | 52 y-16 a0"], ["-steam", 90, 34, "32 y12 a0 | 40 y0 | 50 y-10 | 56 y-16 a0"], ...puff(50, 12, 1.2)] },
  // Sabotage: tiptoes in, the tail snaps open to keep watch, and the bomb goes off
  peacock: { ms: 1950, fit: .8, me: "0 x-118 | 5 x-90 y-6 r-7 o | 9 x-68 i | 14 x-42 y-6 r6 o | 18 x-20 i | 23 x0 | 27 y3 w1.06 h.92 | 31 y-4 w.97 h1.04 | 36 | 52 r-4 | 61 r-6 x-3 | 65 r-6 x-3 o | 69 x-6 y-13 r-12 i | 75 | 78 w1.07 h.91 | 82",
    back: [3, -3, 2, -2, 1, -1, 0].map((k) => ["quill" + ["#0E9F86", "#14BF8A"][k & 1], 50, 51, `26 s1.3 h0 r${k * 6} o | 32 s1.3 h1.08 r${k * 27} b | 38 s1.3 r${k * 23} | 65 s1.3 r${k * 23} o | 69 s1.3 r${k * 27} | 75 s1.3 r${k * 23} i | 82 s1.3 h0 r${k * 6}`]),
    front: [...puff(-30, 6, .8), ...puff(16, 18, .9), ["bomb", 98, 74, "33 x62 r420 a0 s | 33.1 x62 r420 o | 46 r0 | 51 w1.08 h.92 | 54 s1.06 | 57 | 60 s1.14 | 62.5 s1.04 | 65 s1.35 i | 66 s0", [["star", 33, 6, "44 s0 b | 47 s1.1 r20 | 50 s.7 r50 | 53 s1.2 r80 | 56 s.8 r110 | 59 s1.3 r140 | 62 s.9 r170 | 65 s1.4 r200"]]],
      ["glow", 98, 74, "64.5 s0 a1 o | 68 s1.5 | 73 s1.7 a0"], ["cloud", 98, 72, "65 s0 o | 70 s1.5 | 75 s1.6 y-4 i | 82 y-10 s0"], ...burst("dust", 6, 98, 72, 40, 34, 66, 16, 60), ...burst("star", 4, 98, 62, 42, 62, 65, 16)] },
  // Camel time: a splash into the oasis, and the parasol goes up
  camel: { ms: 1950, fit: .8, me: "0 x112 r0 | 7 x88 y-5 r-5 | 13 x66 y0 r4 | 19 x44 y-5 r-5 | 25 x26 y0 r3 | 28 x22 w1.07 h.9 o | 36 x8 y-28 r-9 i | 43 y0 | 47 y3 w1.1 h.86 | 53 y-1 | 60 r-3 | 68 r3 | 76",
    back: [["glow", 92, 2, "2 y34 a0 o | 16 s.8 | 74 s.8 i | 82 y30 a0"], ["palm", 6, 50, "5 h0 w.5 b | 16 s1.1 | 30 s1.1 r-2 | 44 s1.1 r3 | 60 s1.1 r-2 | 75 s1.1 i | 82 s1.1 h0 w.5"], ["parasol", 62, 46, "49 s0 w.3 b | 58 s1.1 r6 | 67 s1.1 r3 | 76 s1.1 r6 i | 83 s0 w.3"], ...burst("drop", 8, 50, 88, 66, 46, 45, 20, 50)],
    front: [["dune", 50, 95, "0 y26 a0 o | 9 | 76 i | 84 y26 a0"], ["puddle#22C7E8", 50, 95, "10 s0 b | 19 s.92 | 43 s.92 o | 47 s1.04 h.8 | 53 s.92 | 75 s.92 i | 82 s0"]] },
  // Swoops in cawing and cracks a peanut
  hawk: { ms: 1850, pivot: "60% 94%", me: "0 x96 y-64 r30 s.75 a0 | 4 x86 y-56 r27 s.8 | 17 x22 y-8 r-14 s.95 i | 22 y3 w1.13 h.84 | 28 y-2 w.96 h1.05 | 32 | 36 r9 w.95 h1.06 o | 39 x-2 r-7" + shake(41, 52, 1.2, 2.4) + " | 54 | 60 x11 r16 o | 64 x3 y2 r-34 i | 69 x2 r6 b | 73",
    back: burst("plume#3B3148", 6, 50, 60, 66, 42, 19, 32, 240),
    front: [["nut", -7, 87, "10 s0 b | 18 | 64 s | 64.1 a0"], ...rings(4, 46, 185, 38, "#FF3B30", 24), ["tick", 5, 66, "64 s0 b | 67 | 72 s0"], ["-tick", -23, 70, "64 s0 b | 67 | 72 s0"], ...burst(["half", "kern"], 4, -7, 84, 32, 34, 65, 14, 300)] },
  // Three slow steps, then it has had enough and slides home in its shell
  turtle: { ms: 1950, me: "0 x104 | 6 x91 y-2 r4 | 10 x87 | 14 x87 | 20 x76 y-2 r-4 | 24 x73 | 28 x73 | 34 x63 y-2 r4 | 38 x60 | 42 x60 o | 46 x60 w1.12 h.78 s | 46.1 a0 s | 70 a0 s | 70.1 w1.16 h.78 b | 76 w.96 h1.07 | 80",
    back: [["lines", 84, 62, "51 x34 a0 | 54 x30 | 60 x-6 | 63 x-16 a0"], ...puff(68, 52, 1.2), ...puff(40, 58, 1)],
    front: [["home", 52, 50, "46 x60 a0 s | 46.1 x60 w1.1 h.8 b | 50 x66 r7 i | 60 x-14 r-13 o | 64 x-8 r7 | 67 x-3 r-3 | 70 s | 70.1 a0"], ["-tick", -20, 58, "59 s0 b | 62 | 67 s0"], ...burst("petal", 4, 40, 18, 40, 22, 60, 18, 160)] },
  // Runs off without its tail, and the tail comes hopping after it
  lizard: { ms: 1850, me: "69 a0 s | 69.1 x-6 r-6 w.94 b | 76 | 80",
    back: [["lines", 108, 56, "0 x60 a0 | 5 x44 | 13 x4 | 17 x-4 a0"], ...puff(94, 15, 1.2), ...puff(100, 31, 1.1), ...puff(76, 35, .9)],
    front: [["me", 50, 50, "0 x122 r-5 o | 13 x44 r-7 | 18 x50 r4 | 22 x50 | 26 x50 y-14 r7 h1.07 i | 30 x50 h.92 | 34 x26 y-5 r-9 | 40 x-6 r-6 o | 45 x0 r3 | 49 | 53 w-1 | 60 w-1 | 63 y-8 w1 o | 67 i | 69 s | 69.1 a0", null, "44% 90%", `polygon(-10% -10%,110% -10%,110% 28%,${TAIL},58% 86%,57% 110%,-10% 110%)`],
      ["me", 50, 50, "0 x122 o | 13 x44 | 18 x50 | 31 x50 | 34 x50 y-9 r-24 o | 38 x50 r14 i | 42 x50 y-8 r-20 o | 46 x50 i | 49 x50 h.82 | 53 x37 y-22 r-26 o | 58 x24 r8 i | 60 x24 h.84 | 65 x9 y-20 r-22 o | 69 i s | 69.1 a0", null, "80% 86%", `polygon(${TAIL},61.5% 82%,66% 87%,66% 110%,110% 110%,110% 28%)`],
      ["tick", 122, 40, "47 s0 b | 50 | 54 s0"], ["tick", 92, 44, "69 s0 b | 72 | 77 s0"], ...burst("drop", 3, 86, 20, 26, 22, 26, 16, 60)] },
  // Turns its back on you, and that was a warning
  skunk: { ms: 1900, me: "0 x116 | 6 x88 y-7 r-5 o | 11 x68 i | 17 x42 y-7 r5 o | 22 x22 i | 27 x5 y-5 r-4 o | 31 i | 35 | 40 w-1 | 43 w-1.05 h.9" + shake(44, 51, .9, 1.2, "w-1.08 h.86") + " | 54 y-10 w-.95 h1.1 r5 o | 59 w-1.06 h.94 i | 63 w-1 | 69 w1 | 73 y-4 | 78",
    back: [...puff(78, 11, .8), ...puff(32, 22, .8)],
    front: [["fume", 8, 72, "52 x20 s0 o | 59 s1.3 | 68 x-8 y-6 s1.45 | 78 x-14 y-16 s1.2 a0"], ["-fume", 0, 46, "55 x26 y22 s0 o | 62 s1 | 71 x-4 y-8 s1.15 | 80 x-8 y-20 s.9 a0"], ["fume", 24, 88, "54 y-8 s0 o | 60 s.8 | 69 x-4 s.9 | 78 x-6 y-6 s.7 a0"],
      ["moth", -10, 26, "24 x-36 y-12 a0 | 28 x-28 y-4 r12 w.4 | 32 x-14 y-10 r-6 | 36 x-6 y0 r10 w.4 | 40 x6 y-8 r-8 | 44 x-2 y0 r8 w.4 | 48 x4 y-6 r-6 | 52 x-2 y-1 r8 w.4 | 56 x2 y-10 w1.1 r-10 | 60 y-13 r40 i | 70 x4 y62 r176 | 72 x4 y56 r180 | 74 x4 y62 r180 | 79 x4 y62 r180 | 83 x4 y62 r180 s0"]] },
  // Runs, slips, sits down in the mud, and so what
  pig: { ms: 1900, me: "0 x116 | 6 x90 y-9 r-6 o | 11 x68 i | 17 x44 y-9 r-6 o | 22 x24 i | 26 x10 r8 | 34 x-6 y-34 r42 o | 42 y3 r12 i | 45 y6 w1.22 h.7 | 51 y-3 w.95 h1.05 | 55 | 59 y3 h.93 w1.04 o | 64 y-8 r-7 h1.07 w.97 b | 73 y-8 r-7 h1.07 w.97 | 79",
    back: [["puddle#8A5230", 42, 94, "0 s0 b | 11 | 41 | 45 w1.12 h.7 | 51 | 75 i | 83 w.8 h0"], ...puff(74, 11, .8), ["star", 24, 6, pop(45, 58)], ["star", 78, 4, pop(48, 60)]],
    front: [...burst(["clod", "dot#8A5230"], 8, 50, 90, 78, 34, 43, 24, 160), ["tick", 100, 36, "63 s0 b | 67 | 73 s0"], ["-tick", 0, 34, "63 s0 b | 67 | 73 s0"]] },
  // The crystal ball clouds over and there it is
  starfish: { ms: 1950, pivot: "50% 77%", me: "38 a0 s | 38.1 s.2 r-30 b | 51 s1.05 y-9 | 58 y-7 r-5 | 65 y-10 r5 | 71 y-7 r-3 i | 76 y0 | 78 w1.08 h.92 | 82",
    back: [["glow", 50, 56, "13 s0 a0 | 20 s1.8 | 25 s1.6 | 31 s2.1 | 37 s2.3 | 45 s2.7 a0"], ...[["#C79BFF", -46, -20], ["#FF9ADB", 46, -26], ["#fff", -26, -48], ["#C79BFF", 28, -50]].map(([c, x, y], i) => ["smoke" + c, 50, 56, `${35 + i} s0 o | ${44 + i} x${x} y${y} s1.3 | ${56 + i * 2} x${x * 1.2} y${y - 10} s1.1 | ${66 + i * 2} x${x * 1.3} y${y - 18} s0`]), ...burst("star", 5, 50, 50, 66, 50, 40, 26)],
    front: [["crystal", 50, 53, "0 y-50 a0 i | 9 y0 | 12 w1.08 h.9 | 15" + shake(17, 26, .5, .8) + shake(26, 36, 1.4, 2, "s1.05") + " | 37 s1.14 | 39 s1.12 | 46 s.45 | 48 s.42 a0", [["swirl", 36, 36, "0 r0 s.8 i | 14 r90 s1.2 | 38 r1300 s1.35 l | 48 r1600 s1.2"]]],
      ["smoke#FF9ADB", 26, 76, "36 x20 s0 o | 44 s1.1 | 56 x-18 s1 | 67 x-26 y-4 s0"], ["-smoke#C79BFF", 76, 78, "37 x-20 s0 o | 45 s1.1 | 57 x18 s1 | 68 x26 y-4 s0"]] },
  // Snorts, charges, and stops a hair short of the balloon. Then it nods.
  rhino: { ms: 1900, pivot: "30% 94%", me: "0 x130 o | 8 x84 | 13 x84 r3 | 17 x82 r-3 o | 22 x86 r3 | 26 x84 r-3 o | 32 x97 r8 w.94 h1.04 | 35 x98 r9 i | 46 x32 r-7 o | 50 x26 r-16 | 56 x27 r-12 | 61 x27 r-9 o | 65 x25 r-21 i | 70 x9 y-4 r5 b | 76",
    back: [["balloon", 15, 42, "0 y12 s0 b | 10 | 20 r4 | 34 r-4 | 46 r2 o | 52 r-12 | 61 r2 | 65 s | 65.1 a0"], ["lines", 118, 60, "36 x20 a0 | 39 x14 | 46 x-24 | 49 x-34 a0"], ...puff(120, 34, 1.3)],
    front: [["cloud", 92, 74, "13 x8 s0 o | 19 x-8 s.7 | 27 x-20 y-6 s0"], ["cloud", 92, 74, "22 x8 s0 o | 28 x-8 s.8 | 35 x-22 y-6 s0"], ...puff(38, 46, 1.4), ...puff(44, 51, 1.1), ["tick", 36, 4, "65 s0 b | 69 | 74 s0"], ["-tick", -6, 6, "65 s0 b | 69 | 74 s0"], ...burst("scrap", 7, 15, 34, 42, 14, 65, 15, 300)] },
  // Sidles up to the apple, and the apple turns green
  scorpion: { ms: 1850, me: "0 x116 | 5 x98 r7 y-3 | 9 x92 o | 14 x74 r-7 y-3 | 18 x68 | 26 x68 o | 30 x48 r7 y-3 | 34 x42 o | 39 x17 r-7 y-3 | 43 x7 | 47 x7 s | 47.1 x7 a0 s | 78 x7 a0 s | 78.1 x7 | 83",
    back: [...puff(84, 11, .8), ...puff(66, 32, .8), ["sting", 31, 11, "47 a0 s | 47.1 s.5 r10 b | 55 s1 r30 | 58 s1.02 r34 i | 62 s1.05 r-55 | 65 s1.04 r-50 | 69 s1.04 r-53 o | 76 s.55 r8 i | 78 s.5 r10 s | 78.1 a0"], ["me", 57, 50, "47 a0 s | 47.1 | 55 y2 w1.05 h.94 | 58 y2 w1.05 h.94 i | 62 x7 r6 h1.03 | 65 x5 r4 | 70 x5 r4 | 76 | 78 s | 78.1 a0", null, "50% 96%", STUNG]],
    front: [["apple#FF3B30", -4, 82, "2 s0 b | 10 | 62 w1.14 h.76 | 65 | 70 s | 70.1 a0"], ["apple#A6E22E", -4, 82, "62 w1.14 h.76 a0 | 65 | 69 r5 | 72 r-5 | 75 i | 82 s0"], ["-tick", -21, 60, "62 s0 b | 65 | 70 s0"], ["tick", 17, 62, "62 s0 b | 65 | 70 s0"], ...burst("venom", 5, -4, 66, 30, 26, 62, 15, 80)] },
  // Only a lantern in the fog, going the wrong way first
  duck: { ms: 1950, me: "54 a0 y5 | 63 | 67 y-3 | 72",
    back: [["haze", 60, 40, "0 x40 a0 | 9 x26 s.9 | 50 x4 s.9 | 66 x-60 s.9 a0"]],
    front: [["glow", 83, 48, "4 x-10 y-4 a0 | 10 x-18 y-8 s1 | 21 x-62 y-2 s1.3 | 27 x-62 y-4 s1.05 | 38 x8 y-12 s1.3 | 45 x8 y-10 s1.05 | 53 s1.4 | 63 s1.7 | 70 s1.8 a0"], ["lamp", 83, 48, "4 x-10 y-4 a0 | 10 x-18 y-8 r12 | 21 x-62 y-2 r-10 | 24 x-62 y-4 r8 | 27 x-62 y-3 r0 | 38 x8 y-12 r-14 | 43 x8 y-10 r9 | 53 | 64 | 69 a0"],
      ...[35, 52].map((x) => ["eye", x, 36, "43 s0 b | 48 s.62 | 51 s.62 | 52.5 s.62 h.08 | 54 s.62 | 61 s.62 | 65 s.62 a0", [["pupil", 14, 14, "48 x5 | 56 x5 | 59 x0"]]]),
      ["haze", 40, 66, "0 x-46 a0 | 9 x-24 | 50 x14 | 58 x20 i | 72 x-80 a0"], ["-haze", 60, 86, "0 x40 a0 | 9 x20 | 50 x-14 | 58 x-18 i | 72 x80 a0"]] },
  // One looks out, then two more, and then the burrow is full
  meerkat: { ms: 1900, cut: [94, "66 | 74 y12"], me: "50 a0 s | 50.1 y84 s.7 o | 59 y-26 i | 65 y0 | 68 w1.12 h.86 | 74",
    back: [["burrow", 50, 84, "0 s0 b | 9 | 38 | 44 w1.06 | 60 i | 66 s0"], ["mk", 50, 56, "10 h0 b | 17 | 21 r-12 | 26 r12 | 30 r0 i | 33 h.6 | 38 y-4 b | 44 y-6 w.9 | 49 y0 h.9 | 51 h0"], ["mk", 28, 58, "30 h0 r-10 b | 37 r-14 | 44 r-8 w.92 | 49 r-8 h.85 | 51 h0"], ["-mk", 72, 58, "33 h0 r10 b | 40 r14 | 45 r8 w.92 | 49 r8 h.85 | 51 h0"], ...burst("mk", 4, 50, 56, 78, 62, 50, 25, 260)],
    front: [["brim", 50, 90, "0 s0 b | 9 | 36" + shake(38, 50, 1, 1.4, "h1.06") + " | 53 w1.12 h.8 | 60 i | 66 h0"], ...burst("clod", 8, 50, 84, 72, 56, 50, 24, 240), ...puff(50, 65, 1.3)] },
  // One whistle and there is a queue
  zebra: { ms: 1950, fit: .92, me: "0 y-56 a0 i | 9 y0 | 12 w1.1 h.85 | 17 | 21 w.95 h1.06 r4 o | 25 r-4 b" + shake(27, 40, .9, 1.3) + " | 42 | 80",
    back: [[300, 136, .46], [220, 113, .55], [130, 84, .66], [40, 48, .79]].map(([hue, x, z], i) => { const t = 45 - i * 6, h = 54 + (3 - i) * 2.5; return ["me" + hue, 50, 50, `${t} x182 s${z} a0 | ${t + 2} x168 s${z} o | ${t + 10} x${x - 7} r-5 s${z} | ${t + 13} x${x + 2} r2 s${z} | ${t + 16} x${x} s${z} | ${h + 6} x${x} s${z} o | ${h + 9} x${x} y-9 s${z} i | ${h + 12} x${x} s${z} | 75 x${x} s${z} i | 82 x4 s${z} | 82.1 a0`, null, "50% 96%"]; }),
    front: [...rings(20, 56, 215, 26, "#FFD400", 26), ...puff(50, 9, 1.2)] },
  // Down the rainbow and off with a hop
  unicorn: { ms: 1950, fit: .82, me: "4 a0 s | 4.1 s0 x50 y-64 b | 12 x50 y-64 | " + Array.from({ length: 9 }, (_, i) => { const p = i / 8, a = (18 + 58 * p ** 1.5) * Math.PI / 180; return `${15 + p * 29} x${(80 - 87 * Math.sin(a)).toFixed(1)} y${(2 - 68 * Math.cos(a)).toFixed(1)} r${(-.62 * Math.atan2(68 * Math.sin(a), 87 * Math.cos(a)) * 57.3).toFixed(1)} l`; }).join(" | ") + " | 51 x-4 y-26 r8 i | 58 y0 | 61 w1.12 h.85 | 67 y-4 | 72",
    back: [["rainbow", 86, 60, "0 s0 b | 10 | 60 i | 70 s0"], ["cloud", 134, 32, "0 s0 b | 8 s1.1 | 62 s1.1 i | 72 s0"], ...burst("star", 6, 50, 62, 66, 56, 57, 24)],
    front: [["cloud", 118, 40, "1 s0 b | 9 s.8 | 62 s.8 i | 71 s0"], ...[[96, 30], [66, 37], [46, 44]].map(([x, t], i) => ["star", x, [22, 44, 66][i], `${t - 4} s0 o | ${t + 2} s1 r30 | ${t + 9} x8 y-8 r70 s0`]), ...puff(50, 58, 1.2)] },
  // Rolls in, and the bamboo comes up exactly there
  panda: { ms: 1900, pivot: "50% 56%", me: "0 x126 r780 o | 32 x-9 r-24 | 38 x3 r10 | 43 r-3 | 47 | 54 i | 56 y3 h.94 o | 60 y-30 r-9 | 64 y-24 r9 | 68 y-26 r-9 | 71 y-24 r5 i | 76 y0 | 78 w1.08 h.9 | 82",
    back: [...puff(96, 8, 1), ...puff(66, 16, 1), ["shoot", 2, 70, "42 h0 b | 50 r-5 | 60 r3 | 75 i | 82 h0"], ["-shoot", 100, 70, "47 h0 b | 55 r5 | 65 r-3 | 76 i | 83 h0"], ["shoot", 50, 71, "55 h0 w.8 o | 60 h1.12 | 64 h.96 | 68 h1.02 | 71 i | 76 h0 w1.3"]],
    front: [...puff(2, 42, .8), ...puff(100, 47, .8), ...puff(50, 56, 1), ...burst("leaf", 6, 50, 76, 62, 44, 57, 20, 260)] }
};
ART.dropy = [10, 13, ART.drop[2].replace("#7FDDFF", "#FFC21A")];

/* ---------------- on the table ---------------- */
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.documentElement.classList.contains("low-power");
const box = (e) => e.getBoundingClientRect();
const HERO = ".coll-stage-tag .name-tag-avatar";   // 수집품: the avatar on the tag is the large one
/** [left, top, size] of the animal: below an opponent's tag, below the prism window for mine. */
function spot(host, tag) {
  const H = box(host), T = box(tag.querySelector(".name-tag") || tag), hero = host.querySelector(HERO);
  if (hero) { const r = box(hero), s = Math.min(r.width, 104); return [r.left + r.width / 2 - s / 2, r.top + r.height / 2 - s / 2, s]; }
  const win = host.querySelector(".prism-intro"), W = win && box(win), seat = tag.closest(".opponent-card"), C = !seat ? T : box(seat.matches(".pair") ? tag : seat);   // 2:2 puts two on one card
  const wide = seat && C.width > 200, big = H.width < 360 ? 84 : 98;
  let s = big, left = wide ? T.right + s * .22 : seat ? C.left + C.width / 2 - s / 2 : T.left + s * .16, top;
  if (!W || seat || T.top < W.top) {   // an opponent stays up there, even when the window covers the tag
    // Not over the window's words: 20px of its upper edge at most.
    const end = W ? W.top + 20 : H.bottom - 6, from = wide ? C.top - 4 : T.bottom - 6;
    s = Math.max(78, Math.min(big, end - from));
    if (seat && !wide) left = C.left + C.width / 2 - s / 2;
    top = Math.min(from, end - s);
  } else top = W.bottom - 2;
  const side = s * .17;
  return [Math.max(H.left + side, Math.min(H.right - side - s, left)), Math.max(H.top + 4, Math.min(H.bottom - 4 - s, top)), s];
}
function sticker(ch, live) {
  const html = G.avatarHTML(ch);
  return live ? G.avatarLive(html) : G.Art.fit(ch.art, html);
}
function put(parent, [name, x, y, steps, kids, pivot, clip], u, ms, ch, delay = 0) {
  const flip = name[0] === "-", [, key, color] = /^-?([a-z]+)(#\w+|\d+)?$/i.exec(name), ghost = key === "me";
  const [w, h, art, rim, at, cut] = ghost ? [100, 100, ""] : ART[key], e = G.el("i", cut ? "en-cut" : "");
  e.style.cssText = `left:${(x - w / 2) * u}px;top:${(y - h / 2) * u}px;width:${w * u}px;height:${h * u}px;transform-origin:${pivot || at || "50% 50%"}`;
  if (ghost) { e.innerHTML = sticker(ch); if (color) e.style.filter = `hue-rotate(${color}deg)`; if (clip) e.style.clipPath = clip; }
  else if (art) {
    const d = art.replace(/%c/g, color);
    e.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${rim ? `<g class="en-k">${d}</g><g class="en-w">${d}</g>` : ""}<g stroke="${INK}" stroke-width="2.2">${d}</g></svg>`;
  }
  (kids || []).forEach((k) => put(e, k, u, ms, ch));
  parent.appendChild(e);
  e.animate(frames(steps, u, flip), { duration: ms, delay, fill: "both" });
}

/** One entrance; returns how long it takes. */
function enter(layer, host, id, tag, undo) {
  const ch = G.avatarOf(id), set = SETS[id], H = box(host);
  if (!ch || !set) return 0;
  const [left, top, size] = spot(host, tag).map(Math.round), u = size / 100, one = G.el("div", "en-one");
  one.style.cssText = `left:${left - H.left - host.clientLeft}px;top:${top - H.top - host.clientTop}px;width:${size}px;height:${size}px`;
  layer.appendChild(one);
  if (still()) {
    if (host.querySelector(HERO)) return 0;   // it stands there already
    one.innerHTML = sticker(ch);
    one.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 1600, fill: "both" });
    return 1600;
  }
  const { ms, fit = 1, me, cut, kids = [], pivot = "50% 96%" } = set, time = { duration: ms, fill: "both" };
  const go = G.el("div", "en-me"), body = G.el("div", "en-me"), animal = G.el("div", "en-me");
  animal.innerHTML = sticker(ch, true);
  animal.style.cssText = `transform:scale(${fit});transform-origin:50% 97%`;
  body.style.transformOrigin = pivot;
  body.appendChild(animal);
  kids.forEach((k) => put(body, k, u, ms, ch));
  body.animate(frames(me, u), time);
  if (cut) {
    // What is still under water, or in the cup, is cut off: a window that ends at the line.
    const pane = G.el("div", "en-me en-cut"), inner = G.el("div", "en-me");
    pane.style.cssText = `inset:${-size}px ${-size}px ${size - Math.round(cut[0] * u)}px`;
    inner.style.cssText = `inset:auto;left:${size}px;top:${size}px;width:${size}px;height:${size}px`;
    if (cut[1]) { pane.animate(frames(cut[1], u), time); inner.animate(frames(cut[1].replace(/y(\d)/g, "y-$1"), u), time); }
    inner.appendChild(body); pane.appendChild(inner); go.appendChild(pane);
  } else go.appendChild(body);
  set.back && set.back.forEach((k) => put(one, k, u, ms, ch));
  one.appendChild(go);
  set.front && set.front.forEach((k) => put(one, k, u, ms, ch));

  // Into the tag: exactly over the avatar there, which then gives a hop.
  const av = tag.querySelector(".name-tag-avatar"), A = box(av || tag), F = G.Art.FIT[ch.art] || [0, 0, 1];
  const wide = av ? av.offsetWidth : 40, q = wide / (size * F[2] * fit), cx = F[0] * fit * u, cy = (97 - 50) * u + (F[1] - 47) * fit * u;
  const dx = A.left + A.width / 2 - (left + size / 2) - cx * q, dy = A.top + A.height / 2 - (top + size / 2) - cy * q;
  go.animate([{ transform: "none", offset: 0 }, { transform: "none", offset: .84, easing: EASE.o }, { transform: `translate(0,${-5 * u}px) scale(1.07)`, offset: .885, easing: EASE.i }, { transform: `translate(${dx}px,${dy}px) scale(${q}) rotate(-3deg)`, offset: 1 }], time);
  go.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: ms, fill: "forwards" });
  const ax = (A.left + A.width / 2 - left) / u, ay = (A.top + A.height / 2 - top) / u;
  for (const k of [-2, -1, 1, 2]) put(one, ["star", ax, ay, `0 s0 o | 55 x${k * 13} y${k % 2 ? -26 : -12} r${k * 30} s.8 | 100 x${k * 16} y${k % 2 ? -22 : -6} r${k * 50} s0`], u, 340, ch, ms - 20);
  if (av) {
    const base = getComputedStyle(av).transform.replace("none", "");
    const land = av.animate([{ transform: base + " scale(1.28)" }, { transform: base + " scale(.92)", offset: .5 }, { transform: base + " scale(1)" }], { duration: 260, delay: ms - 10 });
    undo.push(() => land.cancel());
  }
  // 수집품 shows the same avatar large: it makes room meanwhile.
  const hero = host.querySelector(HERO);
  if (hero) { const away = hero.animate([{ opacity: 0 }, { opacity: 0, offset: .88 }, { opacity: 1 }], ms); undo.push(() => away.cancel()); }
  return ms + 340;
}

export function init(g) { G = g; }
/** list: [{ id: a set (functions/src/sets.js), tag: the element of the name tag }], drawn over host. */
export function play(host, list) {
  if (stop) stop();
  if (!host || !host.clientWidth || !list.length) return;
  const layer = G.el("div", "en"), undo = [], width = host.clientWidth;
  layer.setAttribute("aria-hidden", "true");
  host.appendChild(layer);
  const ms = Math.max(...list.map((x) => enter(layer, host, x.id, x.tag, undo)));
  // Also gone when the screen is left or the phone is turned.
  const watch = new ResizeObserver(() => { if (host.clientWidth !== width) end(); });
  const timer = setTimeout(() => end(), ms + 30);
  const end = stop = () => { stop = null; clearTimeout(timer); watch.disconnect(); undo.forEach((q) => q()); layer.remove(); };
  watch.observe(host);
}
