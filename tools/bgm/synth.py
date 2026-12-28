"""A small band for the BGM sketches: every sound is worked out here, no samples.
render(song) -> stereo float array of one seamless loop. Songs are written in songs.py."""
import re
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
rng = np.random.default_rng(7)

# ---------------- notation ----------------
def midi(name):
    m = re.fullmatch(r"([A-G])([#b]?)(\d)", name)
    return PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
def tune(text):
    """'C5:2 D5 -:1 | …' -> bars of (step, length, midi). A step is an eighth."""
    bars = []
    for bar in text.split("|"):
        at, out = 0.0, []
        for tok in bar.split():
            n, _, d = tok.partition(":")
            d = float(d or 1)
            if n != "-": out.append((at, d, midi(n)))
            at += d
        bars.append((at, out))
    return bars
QUAL = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "maj7": (0, 4, 7, 11), "m7": (0, 3, 7, 10), "6": (0, 4, 7, 9), "m6": (0, 3, 7, 9),
        "9": (0, 4, 7, 10, 14), "maj9": (0, 4, 7, 11, 14), "m9": (0, 3, 7, 10, 14), "sus4": (0, 5, 7), "7sus4": (0, 5, 7, 10), "dim7": (0, 3, 6, 9), "m7b5": (0, 3, 6, 10), "add9": (0, 4, 7, 14)}
def chord(name):
    m = re.fullmatch(r"([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?", name)
    root = midi(m[1] + "0") % 12
    return root, [(root + i) % 12 for i in QUAL[m[2]]], midi(m[3] + "0") % 12 if m[3] else root
def chords(text):
    return [[chord(c) for c in bar.split()] for bar in text.split("|")]
def voice(pcs, centre, n=4):
    """The chord as close to `centre` as it goes: neighbouring chords share a place, so nothing jumps."""
    place = lambda ps: sorted(centre - 6 + (p - (centre - 6)) % 12 for p in ps)
    notes = place(pcs)
    # The bass has the root: leave it out where it would sit right beside another note.
    if len(pcs) > n or any(b - a == 1 for a, b in zip(notes, notes[1:])): notes = place(pcs[1:])
    return notes[:n]
def near(pc, low): return low + (pc - low) % 12

# ---------------- instruments: (frequency, seconds, velocity) -> mono ----------------
def t_(sec): return np.arange(int(sec * SR)) / SR
def env(n, a, r, sus=1.0, d=0.0):
    e = np.ones(n) * sus
    k = max(1, int(a * SR)); e[:k] = np.linspace(0, 1, k)[:n]
    if d:
        j = min(n, k + int(d * SR)); e[k:j] = np.linspace(1, sus, max(0, j - k))
    q = min(n, max(1, int(r * SR))); e[-q:] *= np.linspace(1, 0, q) ** 1.5
    return e
def flt(x, kind, f, order=2): return sosfilt(butter(order, np.clip(f, 20, SR * .45), kind, fs=SR, output="sos"), x)
def noise(n): return rng.standard_normal(n)
def partials(f, sec, spec):
    t = t_(sec)
    return sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t / d) for r, a, d, p in spec if f * r < SR * .45)
def click(n, f, d, a):
    m = min(n, int(d * 6 * SR)); x = np.zeros(n); x[:m] = flt(noise(m), "bandpass", [f * .6, min(f * 1.6, SR * .44)]) * np.exp(-np.arange(m) / SR / d) * a
    return x
def pluck(f, sec, bright=.5, ring=1.0, pick=.18):
    """A plucked string (Karplus and Strong)."""
    period = SR / f; n = int(sec * SR); whole = int(period - .5); frac = period - .5 - whole
    burst = flt(np.concatenate([noise(whole + 2), np.zeros(8)]), "lowpass", 900 + 9000 * bright)[:whole + 2]
    burst -= burst.mean()
    k = max(1, int(whole * pick)); burst = burst - np.roll(burst, k)
    x = np.zeros(n); x[:len(burst)] = burst[:n]
    g = .001 ** (period / SR / (ring * (220 / f) ** .45 * 2.2))
    a = np.zeros(whole + 3); a[0] = 1
    a[whole] -= g * .5 * (1 - frac); a[whole + 1] -= g * .5; a[whole + 2] -= g * .5 * frac
    y = lfilter([1], a, x)
    return y / (np.abs(y).max() + 1e-9)
def tail(y, dur, rel):
    """Damp a ringing sound when its note is over."""
    n = min(len(y), int((dur + rel) * SR)); y = y[:n].copy(); q = min(n, int(rel * SR)); y[-q:] *= np.linspace(1, 0, q) ** 2
    return y

def marimba(f, d, v):
    s = 1.3 if f < 400 else .8
    y = partials(f, 1.4, [(1, 1, .42 * s, 0), (3.93, .28 * v, .09, 0), (9.6, .1 * v, .03, 0)])
    return (y + click(len(y), 1800, .004, .16 * v)) * v
def xylo(f, d, v):
    y = partials(f, .8, [(1, .9, .16, 0), (3.0, .4 * v, .06, 0), (6.1, .15 * v, .02, 0)])
    return (y + click(len(y), 3200, .003, .2 * v)) * v
def glock(f, d, v): return partials(f, 2.2, [(1, 1, .7, 0), (2.76, .35, .3, 0), (5.4, .16 * v, .1, 0)]) * v * .8
def musicbox(f, d, v):
    y = partials(f, 2.4, [(1, 1, .8, 0), (2.01, .22, .5, 0), (4.1, .2, .16, 0), (6.7, .1 * v, .06, 0)])
    return (y + click(len(y), 4200, .002, .08)) * v
def celesta(f, d, v): return partials(f, 2.0, [(1, 1, .6, 0), (2, .3, .4, 0), (4, .22 * v, .18, 0), (8, .05, .05, 0)]) * v
def vibes(f, d, v):
    t = t_(2.6); y = partials(f, 2.6, [(1, 1, 1.1, 0), (3.98, .2 * v, .35, 0), (9.9, .05, .06, 0)])
    return tail(y * (1 + .16 * np.sin(2 * np.pi * 4.6 * t)), max(d, .5), .5) * v * .9
def kalimba(f, d, v):
    y = partials(f, 1.6, [(1, 1, .5, 0), (5.4, .12 * v, .05, 0), (2.0, .08, .2, 0)])
    return (y + click(len(y), 1200, .005, .14 * v)) * v
def steelpan(f, d, v):
    t = t_(1.5); wob = .006 * np.sin(2 * np.pi * 5.5 * t)
    y = sum(a * np.sin(2 * np.pi * f * r * t + wob * r * 6 + p) * np.exp(-t / dd) for r, a, dd, p in [(1, 1, .4, 0), (2, .55, .3, 1), (3.01, .22 * v, .16, 2), (4.02, .13 * v, .1, 0)])
    return tail(y * np.minimum(1, t / .006), max(d, .3), .35) * v * .7
def ukulele(f, d, v): return tail(pluck(f, 1.4, .35 + .3 * v, .75, .28), max(d, .28), .3) * v
def nylon(f, d, v): return tail(pluck(f, 2.2, .22 + .28 * v, 1.25, .2), max(d, .35), .4) * v
def steel(f, d, v): return tail(pluck(f, 2.2, .55 + .35 * v, 1.5, .14), max(d, .3), .35) * v * .9
def chop(f, d, v): return tail(pluck(f, .3, .6, .3, .1), min(d, .09), .05) * v
def harp(f, d, v): return pluck(f, 2.4, .45, 1.6, .33) * v
def pizz(f, d, v):
    y = tail(pluck(f, .7, .28, .32, .4), .16, .35)
    return flt(y, "lowpass", 2600) * v * 1.2
def upright(f, d, v):
    y = pluck(f, max(1.0, d + .2), .1, 1.0, .3); t = np.arange(len(y)) / SR
    y = flt(y, "lowpass", 900) * 1.3 + .5 * np.sin(2 * np.pi * f * t) * np.exp(-t / .5)
    return tail(y, d * .92, .1) * v
def ebass(f, d, v):
    t = t_(d + .1); y = sum(np.sin(2 * np.pi * f * k * t) / k ** .95 * np.exp(-t * (1.0 + k * .55)) for k in range(1, 13))
    return tail(y + click(len(y), 900, .006, .12 * v), d * .88, .06) * v * .8
def subbass(f, d, v):
    t = t_(d + .06); y = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.15 for k in range(1, 12))
    return y * env(len(t), .008, .06, .7, .15) * v * .6
def tuba(f, d, v):
    t = t_(d + .08); y = sum(np.sin(2 * np.pi * f * k * t) * a for k, a in enumerate([1, .8, .6, .42, .28, .18, .1, .06], 1))
    return y * env(len(t), .03, .09, .7, .12) * v * .55
def epiano(f, d, v):
    t = t_(2.6); e = np.exp(-t / (1.0 if f < 500 else .7))
    y = np.sin(2 * np.pi * f * t + (.25 + .9 * v) * np.exp(-t / .35) * np.sin(2 * np.pi * f * t)) * e + .12 * v * np.sin(2 * np.pi * f * 14 * t) * np.exp(-t / .03) * (f * 14 < 18000)
    return tail(y, max(d, .15), .22) * v
def clav(f, d, v):
    y = pluck(f, .7, .85, .55, .08); return tail(flt(y, "highpass", 260), min(d, .22), .08) * v * .8
def blow(f, d, v, spec, a=.05, r=.09, vib=.004, breath=.0, rate=5.0):
    t = t_(d + r); dep = np.clip((t - .22) / .3, 0, 1) * vib
    ph = 2 * np.pi * f * np.cumsum(1 + dep * np.sin(2 * np.pi * rate * t)) / SR
    y = sum(amp * np.sin(k * ph) for k, amp in spec if f * k < SR * .45)
    if breath: y = y + flt(noise(len(t)), "bandpass", [f * .9, min(f * 2.4, 16000)]) * breath
    return y * env(len(t), a, r, .82, .12) * v
def clarinet(f, d, v): return blow(f, d, v, [(1, 1), (2, .05), (3, .42), (4, .04), (5, .2 * v), (7, .09 * v), (9, .04)], .04, .08, .0025, .02) * .62
def whistle(f, d, v): return blow(f, d, v, [(1, 1), (2, .05), (3, .015)], .05, .1, .008, .09, 5.6) * .72
def flute(f, d, v): return blow(f, d, v, [(1, 1), (2, .32), (3, .12 * v), (4, .04)], .05, .1, .006, .08, 5.0) * .66
def melodica(f, d, v): return blow(f, d, v, [(1, 1), (2, .5), (3, .42), (4, .26), (5, .18), (6, .1), (7, .07)], .035, .07, .004, .015, 5.2) * .42
def accordion(f, d, v):
    s = [(1, 1), (2, .42), (3, .36), (4, .2), (5, .15), (6, .08), (7, .06)]
    return (blow(f * .9985, d, v, s, .045, .08, 0) + blow(f * 1.0022, d, v, s, .045, .08, 0)) * .24
def organ(f, d, v):
    t = t_(d + .04); y = sum(a * np.sin(2 * np.pi * f * k * t + .5 * k * np.sin(2 * np.pi * 6.1 * t) * .06) for k, a in [(.5, .4), (1, 1), (1.5, .3), (2, .55), (3, .2), (4, .18)] if f * k < SR * .45)
    return (y * env(len(t), .006, .04) + click(len(t), 2600, .002, .1)) * v * .36
def saw(f, t, n=None):
    n = n or max(1, min(40, int(SR * .42 / f))); return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, n + 1)) * .6
def pad(f, d, v):
    t = t_(d + .5); y = saw(f * .996, t, 9) + saw(f * 1.004, t, 9) + .6 * np.sin(2 * np.pi * f * t)
    return flt(y, "lowpass", 1500) * env(len(t), .28, .5) * v * .3
def strings(f, d, v):
    t = t_(d + .3); y = sum(saw(f * r, t, 14) for r in (.997, 1, 1.0035))
    return flt(y, "lowpass", 2600) * env(len(t), .12, .28) * v * .24
def stab(f, d, v):
    t = t_(d + .1); y = saw(f * .997, t, 16) + saw(f * 1.004, t, 16); return flt(y, "lowpass", 3200) * env(len(t), .006, .09, .35, .14) * v * .34
def lead(f, d, v):
    t = t_(d + .1); dep = np.clip((t - .2) / .3, 0, 1) * .004
    ph = 2 * np.pi * f * np.cumsum(1 + dep * np.sin(2 * np.pi * 5.2 * t)) / SR
    y = sum(np.sin(k * ph) / k ** 1.25 for k in (1, 2, 3, 4, 5, 6, 7) if f * k < 12000)
    return flt(y, "lowpass", 3800) * env(len(t), .012, .09, .72, .16) * v * .5
def bell(f, d, v):
    t = t_(1.8); y = np.sin(2 * np.pi * f * t + 1.3 * v * np.exp(-t / .25) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t / .55)
    return y * v * .75
def synpluck(f, d, v):
    t = t_(.7); y = sum(np.sin(2 * np.pi * f * k * t) / k * np.exp(-t * (3.5 + k * 2.6)) for k in range(1, 12) if f * k < 15000)
    return y * v * .7
INST = {k: v for k, v in list(globals().items()) if callable(v) and k in """marimba xylo glock musicbox celesta vibes kalimba steelpan ukulele nylon steel chop harp pizz upright ebass subbass tuba
epiano clav clarinet whistle flute melodica accordion organ pad strings stab lead bell synpluck""".split()}

# ---------------- percussion ----------------
def bn(sec, lo, hi, d, a=1.0, at=0.0):
    n = int(sec * SR); x = flt(noise(n), "bandpass", [lo, hi]); t = np.arange(n) / SR
    return x * np.where(t < at, 0, np.exp(-np.maximum(0, t - at) / d)) * a
def sweep(sec, f0, f1, d, a=1.0):
    t = t_(sec); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .025)) / SR) * np.exp(-t / d) * a
DRUM = {
    "kick": lambda: sweep(.35, 150, 52, .11) + bn(.35, 900, 3000, .004, .1),
    "soft": lambda: sweep(.4, 110, 55, .13, .9),
    "snare": lambda: bn(.3, 900, 7000, .06, .4) + sweep(.3, 260, 185, .05, .35),
    "brush": lambda: bn(.3, 1500, 9000, .07, .42) * np.minimum(1, t_(.3) / .02),
    "swish": lambda: bn(.4, 2200, 9000, .3, .2) * np.sin(np.pi * np.minimum(1, t_(.4) / .4)) ,
    "rim": lambda: sweep(.12, 1750, 1650, .012, .6) + bn(.12, 1500, 6000, .006, .5),
    "hat": lambda: bn(.09, 7000, 16000, .018, .5),
    "open": lambda: bn(.4, 6500, 16000, .12, .4),
    "ride": lambda: bn(.8, 6000, 15000, .25, .16) + partials(3150, .8, [(1, .06, .3, 0), (1.47, .05, .25, 1), (2.09, .04, .2, 2)]),
    "shaker": lambda: bn(.12, 4500, 12000, .03, .5) * np.minimum(1, t_(.12) / .018),
    "clap": lambda: bn(.25, 900, 5200, .05, .45, .022) + bn(.25, 900, 5200, .006, .4) + bn(.25, 900, 5200, .006, .4, .011),
    "snap": lambda: bn(.16, 1700, 3400, .014, .9) + bn(.16, 1900, 2700, .045, .25),
    "wood": lambda: sweep(.16, 900, 860, .03, .8),
    "wood2": lambda: sweep(.16, 660, 640, .035, .8),
    "tamb": lambda: bn(.25, 6000, 15000, .05, .4) + partials(7800, .25, [(1, .08, .05, 0), (1.31, .06, .05, 1)]),
    "tri": lambda: partials(4200, 1.4, [(1, .3, .4, 0), (1.51, .22, .3, 1), (2.34, .16, .25, 2)]),
    "conga": lambda: sweep(.4, 260, 205, .11, .9) + bn(.4, 700, 2500, .008, .2),
    "tumba": lambda: sweep(.5, 190, 148, .15, .9) + bn(.5, 500, 1800, .008, .15),
    "guiro": lambda: bn(.22, 2500, 7000, .09, .4) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 75 * t_(.22)))),
    "stomp": lambda: sweep(.35, 95, 60, .1, .9) + bn(.35, 200, 900, .02, .3),
    # The table: a card put down, and a deck run together.
    "card": lambda: bn(.14, 700, 5200, .012, .8) + sweep(.14, 240, 150, .02, .5),
    "riffle": lambda: riffle(),
}
def riffle():
    out = np.zeros(int(.7 * SR))
    for i in range(26):
        x = bn(.04, 2200, 9000, .004, .25 + .3 * np.sin(np.pi * i / 26)); at = int(SR * .52 * (i / 26) ** .85); out[at:at + len(x)] += x
    return out

# ---------------- the band's parts ----------------
def spread(bar, bars, chs, L):
    """The chords of a bar with where each begins and how long it lasts."""
    cs = chs[bar % len(chs)]; w = L / len(cs); return [(i * w, w, c) for i, c in enumerate(cs)]
def cat(chs, bar, step, L): cs = chs[bar % len(chs)]; return cs[min(len(cs) - 1, int(step / (L / len(cs))))]
def bass_line(style, chs, bar, L, low):
    out, nxt = [], near(chs[(bar + 1) % len(chs)][0][2], low)
    at = lambda s: cat(chs, bar, s, L)
    r = lambda s: near(at(s)[2], low); fifth = lambda s: near((at(s)[0] + (7 if (at(s)[0] + 7) % 12 in at(s)[1] else at(s)[1][2] - at(s)[0])) % 12, low); third = lambda s: near(at(s)[1][1], low)
    if style == "two": out = [(0, 2.6, r(0), 1), (4, 2.6, fifth(4) if len(chs[bar % len(chs)]) == 1 else r(4), .85)]
    elif style == "bounce": out = [(0, 1.6, r(0), 1), (3, .8, r(3), .6), (4, 1.6, fifth(4) if len(chs[bar % len(chs)]) == 1 else r(4), .9), (7, .8, r(7), .55)]
    elif style == "walk":
        a, b = r(0), r(4); step = nxt - 1 if nxt > b else nxt + 1
        out = [(0, 1.9, a, 1), (2, 1.9, third(2), .85), (4, 1.9, b if b != a else fifth(4), .95), (6, 1.9, step, .85)]
    elif style == "bossa": out = [(0, 2.8, r(0), 1), (3, .9, fifth(3), .7), (4, 2.8, fifth(4) if len(chs[bar % len(chs)]) == 1 else r(4), .9), (7, .9, r(7), .65)]
    elif style == "funk": out = [(0, .9, r(0), 1), (1.5, .4, r(1), .6), (3, .8, r(3) + 12, .8), (4.5, .4, r(4), .7), (5, .8, fifth(5), .8), (7, .5, near(at(7)[1][-1], low), .7), (7.5, .4, r(7), .6)]
    elif style == "octave": out = [(s, .8, r(s) + (12 if s % 2 else 0), .9 if s % 2 == 0 else .65) for s in range(8)]
    elif style == "pulse": out = [(s, .85, r(s), 1 if s % 4 == 0 else .7) for s in range(int(L))]
    elif style == "long": out = [(s, w * .96, near(c[2], low), .9) for s, w, c in spread(bar, 0, chs, L)]
    elif style == "waltz": out = [(0, 1.8, r(0), 1)]
    elif style == "jig": out = [(0, 1.6, r(0), 1), (3, 1.6, fifth(3) if len(chs[bar % len(chs)]) == 1 else r(3), .85)]
    elif style == "tresillo": out = [(0, 1.3, r(0), 1), (3, 1.2, r(3), .8), (6, 1.4, fifth(6), .85)]
    elif style == "vamp": out = [(0, 1.4, r(0), 1), (3, .8, r(3), .7), (4, 1.0, near(at(4)[1][-1], low) if len(at(4)[1]) > 3 else fifth(4), .8), (6, .8, fifth(6), .75), (7, .7, near(at(7)[1][-1], low) if len(at(7)[1]) > 3 else r(7), .65)]
    return out
STRUM = {"island": "D-DU-UDU", "easy": "D-D-DUDU", "back": "--D---D-", "eight": "DuDuDuDu", "train": "D-DuD-Du", "jig": "D-uD-u", "off": "-D-D-D-D", "waltz": "--D-D-"}

# What the numbers in songs.py leave out, set after measuring what is left on a phone speaker.
LIFT = {"drum": 6, "pad": 7, "comp": 4, "arp": 2, "strum": 1}

def render(song, only=None, levels=None, ring=False):
    """only: names of parts to hear alone. levels: a list that gets (part, sections, loudness from 350 Hz up, dB).
    ring: also returns what rings on after the last bar when the loop does not start over."""
    global rng
    rng = np.random.default_rng(abs(hash(song["id"])) % 1 + sum(map(ord, song["id"])))
    L, step = song.get("bar", 8), 60 / song["bpm"] / (2 if song.get("bar", 8) != 6 or song.get("waltz") else 3)
    swing = song.get("swing", 0)
    A, B = tune(song["A"]), tune(song["B"]); cA, cB = chords(song["cA"]), chords(song["cB"])
    form = song.get("form", [("A", 0), ("A", 0), ("B", 0), ("A", 0)]); base = song.get("tr", 0)
    total = sum(len(cA) if s == "A" else len(cB) for s, _ in form) * L; n = int(total * step * SR); tail_n = int(3.5 * SR)
    def when(s):
        whole = int(s); fr = s - whole
        a = whole * step + (swing * step if whole % 2 else 0); b = (whole + 1) * step + (swing * step if (whole + 1) % 2 else 0)
        return a + (b - a) * fr
    dry = np.zeros((2, n + tail_n)); wet = np.zeros((2, n + tail_n)); cache = {}
    def put(buf, x, sec, g):
        i = int(max(0, sec) * SR); m = min(len(x), buf.shape[-1] - i)
        if m > 0: buf[i:i + m] += x[:m] * g
    def note(name, m, d, v):
        key = (name, m, round(d, 2), round(v * 8)); 
        if key not in cache:
            x = INST[name](hz(m), max(.05, round(d, 2)), round(v * 8) / 8); k = len(x) // 3
            x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2    # nothing stops with a click
            cache[key] = x
        return cache[key]
    for p in song["parts"]:
        if only and p["name"] not in only: continue
        buf = np.zeros(n + tail_n); at_bar = 0; kind = p["kind"]
        for si, (sec_name, up) in enumerate(form):
            chs, mel = (cA, A) if sec_name == "A" else (cB, B); tr = up + base
            if str(si + 1) not in p.get("on", "1234"): at_bar += len(chs); continue
            for b in range(len(chs)):
                s0 = (at_bar + b) * L; ev = []   # (step, length, midi, velocity, delay)
                if kind == "tune":
                    for s, d, m in mel[b][1]:
                        v = .95 if s % 4 == 0 else .8 if s % 2 == 0 else .7
                        q = m
                        if p.get("under"):       # a second voice: the chord tone a third or more below
                            pcs = cat(chs, b, s, L)[1]; q = next((x for x in range(m - 3, m - 10, -1) if x % 12 in pcs), m - 12)
                        if p.get("sparse") and d < 2: continue
                        ev.append((s, d * p.get("len", .94), q + 12 * p.get("oct", 0), v, 0))
                elif kind == "bass": ev = [(s, d, m, v, 0) for s, d, m, v in bass_line(p["style"], chs, b, L, p.get("low", 36))]
                elif kind == "strum":
                    for s, ch in enumerate(STRUM[p["style"]]):
                        if ch == "-": continue
                        vs = voice(cat(chs, b, s, L)[1], p.get("at", 67)); vs = vs if ch == "D" else vs[::-1][:3]
                        ev += [(s, p.get("len", 1.2), m, (.8 if ch == "D" else .5), k * .011) for k, m in enumerate(vs)]
                elif kind == "comp":
                    for s, d in p["hits"]:
                        ev += [(s, d, m, .75 if s % 4 == 0 else .62, 0) for m in voice(cat(chs, b, s, L)[1], p.get("at", 60))]
                elif kind == "pad":
                    for s, w, c in spread(b, 0, chs, L): ev += [(s, w, m, .7, 0) for m in voice(c[1], p.get("at", 60))]
                elif kind == "arp":
                    every = p.get("every", 1); k = 0; s = p.get("from", 0)
                    while s < L:
                        vs = voice(cat(chs, b, s, L)[1], p.get("at", 67)); vs = vs + [vs[0] + 12]
                        i = p["order"][k % len(p["order"])]; k += 1
                        if i != "-": ev.append((s, every * p.get("len", 1), vs[int(i) % len(vs)], .8 if s % 2 == 0 else .62, 0))
                        s += every
                elif kind == "drum":
                    pats = p["pat"]; pat = pats[(at_bar + b) % len(pats)] if isinstance(pats, list) else pats; w = L / len(pat)
                    for k, ch in enumerate(pat):
                        if ch == "-": continue
                        v = {"X": 1, "x": .7, "o": .42}[ch]; key = (p["inst"], int(rng.integers(3)))
                        if key not in cache: cache[key] = DRUM[p["inst"]]()
                        put(buf, cache[key], when(s0 + k * w) + rng.normal(0, .002), v * rng.uniform(.88, 1.06))
                    continue
                for s, d, m, v, late in ev:
                    dur = when(s0 + s + d) - when(s0 + s)
                    lo, hi = p.get("range", (0, 127)); q = m + (tr if kind != "drum" else 0)
                    while q > hi: q -= 12
                    while q < lo: q += 12
                    put(buf, note(p["inst"], q, dur, v * p.get("vel", 1)), when(s0 + s) + late + rng.normal(0, .003), rng.uniform(.93, 1.04))
            at_bar += len(chs)
        if p.get("lp"): buf = flt(buf, "lowpass", p["lp"])
        if p.get("hp"): buf = flt(buf, "highpass", p["hp"])
        # Every part to the same loudness first, then its own level: a level means the same for all instruments.
        loud = np.sqrt(np.mean(buf[np.abs(buf) > 1e-4] ** 2)) if np.any(np.abs(buf) > 1e-4) else 1
        g = 10 ** ((p["db"] + LIFT.get(kind, 0)) / 20) * .1 / max(loud, 1e-6); pan = p.get("pan", 0); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        st = np.stack([buf * l, buf * r]) * g * 1.41
        if p.get("wide"):
            k = int(.013 * SR); st[1] = .5 * st[1] + .5 * np.pad(st[1], (k, 0))[:-k]; st[0] = .5 * st[0] + .5 * np.pad(st[0], (int(.019 * SR), 0))[:-int(.019 * SR)]
        if levels is not None:
            x = flt(st.sum(0)[:n], "highpass", 350); k = SR // 4; w = np.sqrt((x[:n // k * k].reshape(-1, k) ** 2).mean(1)); w = w[w > w.max() * .05]
            levels.append((p["name"], p.get("on", "1234"), 20 * np.log10(np.sqrt((w ** 2).mean()) + 1e-9)))
        dry += st; wet += st * p.get("rev", .18)
    sec = song.get("room", 1.1); k = int(sec * SR); tt = np.arange(k) / SR
    ir = np.stack([flt(noise(k), "bandpass", [250, 6500]) * np.exp(-tt / (sec / 5)) for _ in range(2)]); ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
    mix = dry + np.stack([fftconvolve(wet[c], ir[c])[:n + tail_n] for c in range(2)])
    out = mix[:, :n].copy(); out[:, :tail_n] += mix[:, n:n + tail_n]    # what rings past the end belongs to the start
    rest = np.stack([flt(np.concatenate([c, m[n:]]), "highpass", 35)[n:] for c, m in zip(out, mix)])
    out = np.stack([flt(np.concatenate([c[-SR:], c]), "highpass", 35)[SR:] for c in out])
    top = np.percentile(np.abs(out), 99.9) + 1e-9; done = lambda x: np.tanh(x / top * .9) * .8
    return (done(out), done(rest)) if ring else done(out)
