// Avatars, bundle d.
import { K, W, ln, sh, fl, ci, circ, glint, pt, gr, lid } from "../av-lib.mjs";
export const A = {};
const HOLO = "url(#b-holo)", limb = (d, c, w = 20, i = 8) => ln(d, K, w) + ln(d, c, i);
// foil under a piece that leans out of the sticker: unseen at rest
const rim = (...d) => d.map((q) => `<path d="${q}" fill="${HOLO}" stroke="${HOLO}" stroke-width="40" stroke-linejoin="round" stroke-linecap="round"/>`).join("");
const band = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;   // square ends

/* ---------- 줄 서세요 : a zebra usher, whistle in its mouth, one hoof out to line you up ---------- */
{
  const S = "#DAD3E8", D = "#3B3148", D2 = "#2A2235", P = "#FF9DB4", P2 = "#E8748F", N = "#9A2F4C", Y = "#FFD400", Y2 = "#E89A00", R = "#FF3B30",
    head = "M118 10C164 10 192 38 192 80C192 108 176 124 170 148L66 148C60 124 44 108 44 80C44 38 72 10 118 10Z", muz = "M118 120C164 120 188 140 188 166C188 194 158 208 118 208C78 208 48 194 48 166C48 140 72 120 118 120Z",
    e1 = "M64 44C42 32 32 4 42 -20C68 -18 88 4 90 32Z", e2 = "M172 44C194 32 204 4 194 -20C168 -18 148 4 146 32Z",
    mane = "M84 30L79 -10L99 2L106 -34L122 -8L141 -28L142 0L158 -6L151 30Z", body = "M44 250C44 230 56 214 84 206L152 206C180 214 192 230 192 250Z",
    arm = "M62 234C26 246 -12 238 -13 196L-13 156", hoof = "M-41 142C-49 114 -38 88 -14 86C12 84 23 110 16 138C13 158 -36 160 -41 142Z", cuff = "M42 214L72 209L80 248L50 254Z",
    wh = "M116 164L52 157C30 156 22 172 26 188C33 211 67 213 77 190L81 181L112 188Z",
    post = "M212 234L212 140", base = "M182 250C182 236 195 229 212 229C229 229 242 236 242 250Z", knob = circ(212, 120, 17), rope = "M211 150C206 204 150 240 84 226";
  A.zebra = {
    holo: true, sil: [[head, 8], [muz, 8], [e1, 8], [e2, 8], [mane, 8], [body, 8], [arm, 38], [hoof, 8], [cuff, 8], [wh, 8], [post, 25], [base, 8], [knob, 8], [rope, 22], ["M0 116L60 116L60 170L0 170Z", 0]],
    layers: [
      pt("b-zebra-b", body, W, fl("M212 200L212 252L146 252C180 240 188 224 178 200Z", S) + fl("M96 200L112 200L110 252L88 252ZM126 200L142 200L150 252L130 252ZM160 204L172 208L190 252L172 252ZM66 210L78 204L70 252L52 252Z", K)) +
      pt("b-zebra-p", base, Y, fl("M216 222L250 222L250 254L208 254Z", Y2)) + limb(post, Y, 25, 13) + ln("M215 228L215 146", Y2, 5) + pt("b-zebra-k", knob, Y, fl("M216 100L234 100L234 140L208 140C219 133 223 118 216 100Z", Y2)) + ln("M202 118C202 114 204 111 208 109", W, 6) + limb(rope, R, 22, 11),
      { art: rim(e2) + pt("b-zebra-r", e2, W, fl("M200 -16L200 44L168 46C184 32 192 8 184 -18Z", S)) + fl("M172 28C163 24 160 14 163 4C167 -5 176 -10 184 -12C187 2 184 20 172 28Z", P), mv: { a: "wag", o: [160, 38], r: 13, t: 3.8 } },
      sh(e1, W) + fl("M64 28C52 20 49 2 52 -12C64 -8 73 2 75 18Z", P) + sh(mane, D) +
      pt("b-zebra-h", head, W, fl("M210 10L210 150L148 150C178 122 184 66 152 6Z", S) + fl("M105 0L131 0L119 58ZM62 18L86 4L102 50ZM174 18L150 4L134 50ZM34 48L50 26L74 56ZM202 48L186 26L162 56ZM34 92L46 116L88 112ZM202 92L190 116L148 112ZM52 122L58 144L104 122ZM184 122L178 144L132 122Z", K)) +
      lid("b-zebra-1", 87, 82, 24, W, -14, 11, -4, 5, 11) + lid("b-zebra-2", 149, 82, 24, S, -14, -11, -7, 5, 11),
      { art: pt("b-zebra-m", muz, P, fl("M200 110L200 215L118 215C172 206 192 164 172 116Z", P2)) + ci(97, 146, 7, N, 0) + ci(141, 146, 7, N, 0) + ln("M112 183C130 188 150 184 163 171", K, 8) + ln("M166 160C171 164 172 171 169 176") + pt("b-zebra-w", wh, Y, fl("M16 192C40 202 66 194 76 176L114 178L114 216L16 216Z", Y2)) + fl("M66 154L84 156L81 172L67 170Z", K) + ci(51, 184, 10, K, 0) + ci(48, 186, 5, R, 0) + ln("M36 176C37 171 41 168 46 167", W, 5), mv: { a: "swell", o: [130, 146], s: 1.1, t: 3.8 } },
      { art: rim(hoof) + limb(arm, W, 38, 25) + band("M27 226L23 252", K, 9) + band("M9 218L-6 238", K, 9) + band("M0 201L-26 206", K, 9) + band("M0 180L-26 182", K, 9) + pt("b-zebra-f", hoof, D, fl("M4 80L40 80L40 164L-20 164C6 150 18 118 4 80Z", D2)) + ln("M-26 132C-25 108 0 106 2 128", "#8C7BA6", 7) + pt("b-zebra-c", cuff, R, fl("M66 200L90 200L90 260L74 260Z", "#C71F1A")) + ln("M54 222L58 242", W, 6), mv: { a: "tap", o: [62, 234], r: -7, t: 3.8, d: .3 } }
    ],
    fx: [{ art: ["M8 126C20 104 40 98 58 102", "M23 142C30 128 42 123 54 126"].map((d) => ln(d, K, 18) + ln(d, "#FFE27A", 8.5)).join(""), mv: { a: "ring", o: [52, 164], s: 1.16, t: 3.8 } }]
  };
}
