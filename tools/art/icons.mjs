// Draws the small inline icons (the ones the kit does not have). Run: node tools/art/icons.mjs  ->  art/icons.js
// 40 box, ink line 3, two or three flat colours; every icon keeps a filled colour mass so it survives 16px on dark and on white.
import { readFileSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const K = "#1A1423", W = "#FFFFFF", P = "#FF4F93", P2 = "#D92E73", B = "#2D7BFF", B2 = "#1557D6", Y = "#FFD400", Y2 = "#F2A900", G = "#17B26A", G2 = "#0B8A4E", R = "#FF3B30", R2 = "#C71F1A", S = "#BFEFFF", L = "#DAD3E8", SK = "#FFD9A8";
const f = (d, c) => `<path d="${d}" fill="${c}"/>`; // filled + ink line
const fl = (d, c) => `<path d="${d}" fill="${c}" stroke="none"/>`; // flat patch, no line
const l = (d, w = 3, c) => `<path d="${d}"${c ? ` stroke="${c}"` : ""}${w === 3 ? "" : ` stroke-width="${w}"`}/>`;
const c = (x, y, r, p) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p}"/>`;
const dot = (x, y, r, p = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p}" stroke="none"/>`;
const band = (d, p, w = 5, ink = 6) => l(d, w + ink) + l(d, w, p); // coloured stroke with an ink edge
const star = (x, y, r, q = .5) => "M" + [...Array(10)].map((_, i) => { const t = (-90 + i * 36) * Math.PI / 180, k = i % 2 ? r * q : r; return `${(x + k * Math.cos(t)).toFixed(1)} ${(y + k * Math.sin(t)).toFixed(1)}`; }).join("L") + "Z";
const at = (x, y, r, a) => `${(x + r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(y + r * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
const arrow = (d, head, p, w = 5) => l(d, w + 6) + f(head, p) + l(d, w, p); // band and arrow head fused
const mir = (b) => `<g transform="matrix(-1 0 0 1 40 0)">${b}</g>`;
const I = {};

/* play modes, shown large */
I.robot = l("M20 13V6") + c(20, 5, 3, R) + f("M3 19H9V28H3Z M31 19H37V28H31Z", Y) + f("M7 12H33V35H7Z", B) + fl("M31.5 14V33.5H20C27 31 30 26 29 13.5H31.5Z", B2) + f("M11 17H29V25H11Z", W) + dot(16, 21, 2.6) + dot(24, 21, 2.6) + l("M14 30H26", 3, W);
I.globe = c(20, 20, 16, B) + fl("M8 12C11 8 15 5.500 20 5.500C22 9 19 11 17 13C14 15 16 18 13 20C10 21 7 20 5.500 19C5.600 16.500 6.500 14 8 12ZM24 17C28 15 33 16 34.500 18C34.500 25 31 30 26 33C23 30 25 27 23 24C21 21 21.500 18.500 24 17Z", "#5BE08F") + `<circle cx="20" cy="20" r="16"/>` + l("M15 26L12 30", 3, W);
I.tent = l("M20 9V2") + f("M20 2L30 5L20 8.500Z", Y) + f("M6 18H34V37H6Z", W) + fl("M7.500 19H12.500V35.500H7.500ZM27.500 19H32.500V35.500H27.500Z", R) + f("M20 24C17 27 16 31 16 37H24C24 31 23 27 20 24Z", "#5C4C7D") + f("M20 9C17 14.500 10 17 2.500 18C2.500 25 10.500 25 11.500 20.500C12.500 26 19.500 26 20 20.500C20.500 26 27.500 26 28.500 20.500C29.500 25 37.500 25 37.500 18C30 17 23 14.500 20 9Z", R) + fl("M13 20.500C14 23.700 18 23.700 18.700 20.500V13.500C17.500 15.500 15.500 16.700 13 17.600ZM27 20.500C26 23.700 22 23.700 21.300 20.500V13.500C22.500 15.500 24.500 16.700 27 17.600Z", W);
I.trophy = band("M11 9H5.500C5.500 16 8 19 13 20M29 9H34.500C34.500 16 32 19 27 20", Y2, 2.6, 5.4) + f("M17 25H23V32H17Z", Y2) + f("M10 4H30V15C30 22.500 26 27 20 27C14 27 10 22.500 10 15Z", Y) + fl("M28.500 5.500V15C28.500 21 25 25.500 20 25.500C24 22 25 16 24 5.500Z", Y2) + l("M15 9V15", 3, W) + f("M10 31H30V37H10Z", B);
I.bolt = f("M23 2L6 23H17L13 38L34 16H22.500L28 2Z", Y);
I.plus = f("M14.500 4H25.500V14.500H36V25.500H25.500V36H14.500V25.500H4V14.500H14.500Z", G) + l("M18.500 11V8.500", 3, W);
I.key = l("M20 20L34 34M28 28L33 23", 11) + c(14, 14, 10.5, Y) + l("M20 20L34 34M28 28L33 23", 5, Y) + c(12.5, 12.5, 3.6, W);

/* marks */
I.ban = c(20, 20, 15, W) + l("M10 10L30 30", 11) + `<circle cx="20" cy="20" r="14" stroke-width="10.500"/><circle cx="20" cy="20" r="14" stroke="${R}" stroke-width="5"/>` + l("M11 11L29 29", 5, R);
I.warn = f("M20 4L37.500 35H2.500Z", Y) + l("M20 15V23", 4.5) + dot(20, 29.5, 2.6);
I.check = c(20, 20, 16.5, G) + l("M12 21L18 27L29 14", 5.5, W);
I.close = band("M10 10L30 30M30 10L10 30", R, 6);
I.question = band("M12 13.500C12 3.500 28 3.500 28 13C28 18.500 20 19 20 25", P, 5.5) + c(20, 34, 3.6, P);
I.star = f(star(20, 21.5, 18, .52), Y);
I.sparkle = f("M15.500 6C17 15 20.500 18.500 30 21C20.500 23.500 17 27 15.500 37C14 27 10.500 23.500 1.500 21C10.500 18.500 14 15 15.500 6Z", Y) + band("M31.500 4.500V13.500M27 9H36", P, 3.4, 5);
I.online = c(20, 20, 13, "#2FD37A") + l("M14 19C14.500 16.500 16 15 18 14.500", 3.5, W);
I.snow = band("M20 4V36M6.100 12L33.900 28M6.100 28L33.900 12M15 6L20 11L25 6M15 34L20 29L25 34", "#7CD8FF", 3, 5);
I.again = (() => { const a = (s) => arrow(`M${at(20, 20, 12.5, s)}A12.500 12.500 0 0 1 ${at(20, 20, 12.5, s + 118)}`, `M${at(20, 20, 19.5, s + 112)}L${at(20, 20, 5.5, s + 112)}L${at(20, 20, 14.2, s + 158)}Z`, s ? G : B, 4.5); return a(0) + a(180); })();
I.shuffle = arrow("M4 11H9C18 11 19 29 28 29H30", "M28 21.500L38 29L28 36.500Z", P, 4.5) + arrow("M4 29H9C18 29 19 11 28 11H30", "M28 3.500L38 11L28 18.500Z", B, 4.5);
I.undo = arrow("M13 13H24C30.500 13 34 17 34 22.500C34 28 30.500 32 24 32H14", "M15 3.500L3 13L15 22.500Z", B);
I.redo = mir(I.undo.replaceAll(B, G));
I.search = band("M25 25L34 34", P, 6) + c(16, 16, 12, S) + l("M10.500 16C10.500 13 13 10.500 16 10.500", 3.2, W);

/* prizes */
I.crown = f("M4 11L12.500 19L20 6L27.500 19L36 11L32.500 34H7.500Z", Y) + fl("M9.500 28.500L9 32.500H31L31.600 28.500Z", Y2) + l("M8.300 27H31.700") + dot(20, 21, 2.6, P);
for (const [n, m, m2, r1, r2, s] of [[1, Y, Y2, R, R2, [[20, 21.4, 4.4], [14.6, 28.6, 4.4], [25.4, 28.6, 4.4]]], [2, "#B7C6E0", "#A9B8D0", B, B2, [[14.8, 25.4, 4.8], [25.2, 25.4, 4.8]]], [3, "#E59A5C", "#BF7238", G, G2, [[20, 25.5, 7]]]])
  I["medal" + n] = f("M7 2H16L21 14L13 18Z", r1) + f("M33 2H24L19 14L27 18Z", r2) + c(20, 25, 12.5, m) + s.map((q) => fl(star(...q), W)).join("");
I.gift = f("M20 11C15 0 5 2 9 11Z", Y) + f("M20 11C25 0 35 2 31 11Z", Y) + f("M6 18H34V36H6Z", P) + fl("M32.500 20V34.500H24C29 31 31 26 31 20Z", P2) + f("M3 11H37V19H3Z", P) + f("M16.500 11H23.500V36H16.500Z", Y);
I.coin = c(20, 20, 16.5, Y) + fl("M31.500 9.500A15 15 0 0 1 9.500 31.500C22 32 31 23 31.500 9.500Z", Y2) + f(star(20, 20.8, 9.5), W);
I.ticket = f("M3 10H37V17C33 17 33 23 37 23V30H3V23C7 23 7 17 3 17Z", "#FF9A2E") + fl(star(16.5, 20.4, 6.6), W) + l("M27.500 14V15M27.500 19.500V20.500M27.500 25V26", 3);
I.card = f("M3 8H37V33H3Z", B) + fl("M4.500 13H35.500V19H4.500Z", K) + f("M8 23H16V28.500H8Z", Y) + l("M22 26H31", 3, W);
I.bag = l("M14 15V10C14 3 26 3 26 10V15", 3) + f("M7 12H33L35 37H5Z", P) + fl("M31.600 13.500L33.400 35.500H24C29 30 31 22 30 13.500Z", P2) + l("M14 13V11C14 3 26 3 26 11V13", 7) + l("M14 13V11C14 3 26 3 26 11V13", 2, W) + fl(star(19, 25.5, 7), Y);

/* things */
I.letter = f("M3 8H37V33H3Z", "#FFC9DE") + l("M4 9L20 21L36 9") + f("M20 32C10 25 10.500 16 16 16C18.300 16 19.600 17.500 20 19C20.400 17.500 21.700 16 24 16C29.500 16 30 25 20 32Z", R);
I.party = f("M4 37L13 13L28 28Z", Y) + fl("M10 22L8 27.500L14.500 33L20 31ZM12.700 15.500L25.500 28.300L24 29L11.500 18Z", P) + `<path d="M4 37L13 13L28 28Z"/>` + c(23.5, 6.5, 3.2, G) + c(34, 25, 3.4, B) + band("M22 18C28 18 24 11 30 12C35 13 32 7 37 6", R, 2.4, 4.6) + dot(12, 6.5, 2.6, Y2);
I.flag = band("M8 5V37", Y2, 2, 5) + f("M9 6C16 1 23 11 36 5V24C23 30 16 20 9 25Z", W) + fl("M34.500 7.500V23C28 26 23 24.500 18 23C26 22 29 16 29 8.500Z", L);
I.redflag = band("M8 5V37", Y2, 2, 5) + f("M9 6C16 1 23 11 36 5V24C23 30 16 20 9 25Z", R) + fl("M34.500 7.500V23C28 26 23 24.500 18 23C26 22 29 16 29 8.500Z", R2);
I.wrench = f("M26 3C18.500 4 15 11 17.500 17L4 30.500C1 34 6 39 9.500 36L23 22.500C29.500 25 36.500 21 37 13.500L30.500 17L24.500 15.500L23 9.500Z", "#A9C4EA") + dot(8.5, 31.5, 1.8);
I.flame = f("M20 2C21 11 34 15 34 26C34 33.500 28 38 20 38C12 38 6 33.500 6 26C6 19 10 17 11 10C15 12 16 15 16 18C19 14 20 8 20 2Z", R) + fl("M20 36.500C14.500 36.500 12 32.500 13 28.500C14 25 18.500 24 19 18.500C24 23 28 26 27 31C26.300 34.500 23.500 36.500 20 36.500Z", Y);
I.bomb = band("M23 13C23 7 27 5 30 7", "#FFE3B8", 2, 5) + f(star(31.5, 8.5, 8, .5), Y) + c(17, 24.5, 13.5, "#6B5A92") + l("M8.500 21.500C9.500 18 11.500 16.500 14 15.800", 3, W) + fl("M9.500 24L16 26.500C15.500 30 10 30 9.500 24ZM25 24L18.500 26.500C19 30 24.500 30 25 24Z", W);
I.boom = f("M21 2L25 10L34 5L31.500 14L39 18L31.500 22.500L36 32L26 29L22 38L17 30L7 35L9.500 25L1.500 21L9 15.500L5 6L15 9.500Z", R) + fl("M20.500 11L23 16L28 14L26.500 18.500L30.500 20.500L26 23L27.500 27.500L22.500 25.500L20 30L17.500 25.500L12.500 27.500L14 22.500L10 20L14.500 17.500L13 13L18 15.500Z", Y);
I.horn = f("M11 23L14 36H21L18.500 24Z", Y) + f("M9 13L30 4V33L9 25Z", R) + f("M3 13H10V25H3Z", W) + f("M30 3C35 7 35 30 30 34C25.500 28 25.500 9 30 3Z", "#FFC9C2") + l("M14 17L21 14", 3, W);
I.pencil = f("M4 36L7 25L26 6L34 14L15 33Z", Y) + f("M22.500 9.500L27 5C30.500 1.500 38.500 9.500 35 13L30.500 17.500Z", P) + f("M4 36L7 25L15 33Z", "#FFE8CF") + fl("M4 36L5.300 31L9 34.700Z", K);
I.scale = band("M20 6V34M11 35H29", Y, 3, 5) + band("M6 11L34 7", Y, 3, 5) + l("M7.500 12L3.500 23M7.500 12L12 23M32.500 8.500L28 19M32.500 8.500L36.500 19", 5) + l("M7.500 12L3.500 23M7.500 12L12 23M32.500 8.500L28 19M32.500 8.500L36.500 19", 1.6, L) + f("M1.500 21.500H14C14 30.500 1.500 30.500 1.500 21.500Z", B) + f("M26 17.500H38.500C38.500 26.500 26 26.500 26 17.500Z", P) + c(20, 7.500, 3.4, R);
I.calendar = f("M4 8H36V36H4Z", W) + f("M4 8H36V16H4Z", R) + band("M12 4.500V10M28 4.500V10", W, 1.6, 4.4) + fl("M9.500 20.500H14.500V25.500H9.500ZM17.500 20.500H22.500V25.500H17.500ZM9.500 28H14.500V33H9.500Z", L) + fl("M25 24H32V32H25Z", G);
I.pad = f("M11 10H29C36 10 38.500 19 38.500 26C38.500 34 32 34.500 28.500 28H11.500C8 34.500 1.500 34 1.500 26C1.500 19 4 10 11 10Z", B) + l("M8.500 19H16.500M12.500 15V23", 3.6, W) + dot(30.5, 16.5, 2.8, Y) + dot(26, 21.5, 2.8, R);
I.chart = f("M4 4H36V36H4Z", W) + fl("M9 22H14.500V31.500H9ZM17.300 17H22.800V31.500H17.300ZM25.500 10H31V31.500H25.500Z", B) + fl("M25.500 10H31V31.500H25.500Z", P) + fl("M9 22H14.500V31.500H9Z", Y2);
I.bug = l("M8 16L3 12M7 23H2M8 30L4 35M32 16L37 12M33 23H38M32 30L36 35", 3) + l("M16 7L13 3M24 7L27 3") + c(20, 11, 6.5, "#5C4C7D") + f("M20 13C29 13 32 19 32 25C32 32 27 37 20 37C13 37 8 32 8 25C8 19 11 13 20 13Z", R) + l("M20 14V36") + dot(14.5, 21, 2.6) + dot(25.5, 21, 2.6) + dot(14.5, 29, 2.6) + dot(25.5, 29, 2.6);
I.trash = f("M8 12H32L30 37H10Z", "#A9C4EA") + l("M16 18L16.500 31M24 18L23.500 31") + f("M15 8V4H25V8", W) + f("M4 7H36V13H4Z", "#7F9CCB");
I.talk = f("M4 5H36V28H20L11 36V28H4Z", S) + dot(12.5, 16.5, 2.7) + dot(20, 16.5, 2.7) + dot(27.5, 16.5, 2.7);
I.home = f("M27 6H32V14H27Z", Y2) + f("M7 18H33V36H7Z", "#FFF1D6") + f("M20 4L38 20H2Z", R) + f("M16 25H24V36H16Z", B);
I.swords = (() => { const s = f("M4 4L11 5L28 24L24 28L5 11Z", "#D5E0F0") + l("M29 29L34 34", 9) + l("M29 29L34 34", 3, P) + band("M22 32L32 22", Y, 3, 5); return mir(s) + s; })();
I.clock = c(20, 21, 15.5, Y) + c(20, 21, 10.5, W) + l("M20 15V21.500L24.500 24", 3) + band("M7 7L10 4.500M33 7L30 4.500", R, 2.6, 5);
I.target = c(20, 21, 16, R) + c(20, 21, 10.5, W) + c(20, 21, 4.8, R) + l("M20 21L31 10", 7) + f("M29 11L30 5L35 1L36 5L40 6L36 11Z", Y) + l("M21 20L31 10", 2, Y);
I.palette = f("M20 4C31 4 38 11 38 19C38 26 32 27 28 26C24 25.500 22 28 24 31C26 35 23 37 19 37C9 37 2 29.500 2 20C2 11 9 4 20 4Z", "#F3D3A4") + dot(11, 15, 3.4, R) + dot(20, 11, 3.4, Y2) + dot(29, 15.5, 3.4, B) + dot(9.500, 24, 3.4, G) + c(17, 29, 2.6, W);
I.sound = band("M27.500 13.500C31 17 31 23 27.500 26.500M32.500 8.500C39 14.500 39 25.500 32.500 31.500", B, 2.6, 4.8) + f("M3 14H10L21 5V35L10 26H3Z", Y);
I.prism = `<clipPath id="b-ico-prism"><path d="M8 3H32V37H8Z"/></clipPath><g clip-path="url(#b-ico-prism)" stroke="none">` + [P, Y, G, B].map((p, i) => `<path d="M${9.9 + i * 11.3} 0h11.5l-25 40h-11.5Z" fill="${p}"/>`).join("") + `</g><path d="M8 3H32V37H8Z"/>` + fl(star(20, 20.8, 8), W);
I.cards = f("M4 9L20 4L28 30L12 35Z", B) + f("M15 8H35V36H15Z", P) + fl("M33.500 18V34.500H20Z", P2) + fl(star(25, 22.6, 7), W);
I.joker = f("M12 26C3 26 2 17 4 11C9 14 13 15 15 20Z", P) + f("M28 26C37 26 38 17 36 11C31 14 27 15 25 20Z", B) + f("M10 28C11 18 15 12 20 5C25 12 29 18 30 28Z", Y) + f("M8 27H32V35H8Z", G) + c(4.5, 11, 3, W) + c(35.5, 11, 3, W) + c(20, 5, 3.2, W);

/* hands and faces */
I.hand = f("M9.500 21V11.500C9.500 7.500 15 7.500 15 11.500V7C15 3 20.500 3 20.500 7C20.500 3 26 3 26 7.500V11.500C26 7.500 31.500 7.500 31.500 11.500V25C31.500 33 27 37.500 20.500 37.500C15 37.500 12.500 34.500 10 31L4 23C2 19.500 6.500 17 9.500 21Z", SK) + l("M15 11.500V19M20.500 7V18.500M26 11.500V19", 2.4);
I.thumb = f("M13 18L19 4C24 3 25.500 7 24.500 10L23.500 14.500H33C37 14.500 37 19 34.500 20C37 21.500 36.500 25 34 25.500C35.500 27.500 34.500 30.500 32 30.500C33 33 31.500 35 29 35H18L13 32Z", SK) + f("M3 16H13V36H3Z", B);
I.shake = f("M1 11L9 8L14 24L5 28Z", B) + f("M39 11L31 8L26 24L35 28Z", P) + f("M11 11L19 12L24 10L30 11L32 23L22 33C20 35 17 34.500 16 33L8 24Z", SK) + l("M19 12L15 18C17 21.500 21 20 22.500 17L31 25M17 27L21 31M21.500 23.500L26 28", 2.6);
const face = (b, p = Y) => c(20, 20, 16.5, p) + b;
I.smile = face(l("M14 14V17M26 14V17", 3.6) + l("M12 24C15 30 25 30 28 24"));
I.tear = face(l("M10.500 16C12 13.500 15 13.500 16.500 16M23.500 16C25 13.500 28 13.500 29.500 16") + l("M13 26C16 30 24 30 27 26") + f("M31 18C35 23 36.500 25.500 36 29C35 33 28.500 33 27.500 29C27 25.500 28.500 23 31 18Z", "#7CC8FF"));
I.cry = face(fl("M10 19H15.500V34C13.500 33 11.500 31.500 10 29.500ZM24.500 19H30V29.500C28.500 31.500 26.500 33 24.500 34Z", "#4FA8FF") + l("M9 14L16 17M31 14L24 17") + f("M16 29C16 23 24 23 24 29Z", K));
I.tongue = face(l("M10 16.500H16.500") + dot(27, 15, 3.2) + dot(26, 14, 1, W) + l("M11 23C16 26 24 26 29 23") + f("M17 25C17 35 26 36 26 25Z", P));
I.eyes = `<ellipse cx="11.500" cy="20" rx="9" ry="13" fill="#fff"/><ellipse cx="28.500" cy="20" rx="9" ry="13" fill="#fff"/>` + dot(8.5, 22, 4.6) + dot(25.5, 22, 4.6) + dot(7, 20, 1.5, W) + dot(24, 20, 1.5, W);

/* ---------- output ---------- */
const lib = readFileSync(new URL("./kit-lib.js", import.meta.url), "utf8"), kit = readFileSync(new URL("./kit.mjs", import.meta.url), "utf8");
const need = [...new Set([...lib.match(/var EMOJI = \{([\s\S]*?)\};/)[1].matchAll(/:"(\w+)"/g)].map((m) => m[1]))], have = [...kit.matchAll(/ic\("(\w+)"/g)].map((m) => m[1]);
const missing = need.filter((n) => !have.includes(n) && !I[n]), extra = Object.keys(I).filter((n) => !need.includes(n) || have.includes(n));
if (missing.length || extra.length) throw new Error(`missing: ${missing} / extra: ${extra}`);
const tidy = (s) => s.replace(/\d*\.\d+/g, (n) => String(+(+n).toFixed(2))).replaceAll(W, "#fff");
const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${Object.entries(I).map(([n, b]) => tidy(`<symbol id="b-i-${n}" viewBox="0 0 40 40" overflow="visible"><g stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none">${b}</g></symbol>`)).join("")}</svg>`;
if (/['\\]/.test(svg)) throw new Error("quote in svg");
const out = fileURLToPath(new URL("../../art/icons.js", import.meta.url));
writeFileSync(out, `document.body.insertAdjacentHTML("afterbegin", '${svg}');\n`);
console.log(out, (svg.length / 1024).toFixed(1) + "KB", Object.keys(I).length);
