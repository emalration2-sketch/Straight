"""Reads the sheets, plays nothing: bars add up, long notes fit their chord, every tune has its five in a row."""
import synth as S
from songs import SONGS
NAMES = "C Db D Eb E F Gb G Ab A Bb B".split()
bad = 0
for s in SONGS:
    L = s.get("bar", 8); five = False; reach = []
    for part, key in (("A", "cA"), ("B", "cB")):
        bars, chs = S.tune(s[part]), S.chords(s[key])
        if len(bars) != 8 or len(chs) != 8: print(s["id"], part, "bars", len(bars), len(chs)); bad += 1
        for i, (n, notes) in enumerate(bars):
            if abs(n - L) > 1e-6: print(s["id"], part, i + 1, "has", n, "steps"); bad += 1
            for st, d, m in notes:
                root, pcs, _ = S.cat(chs, i, st, L); pc = m % 12; reach.append(m)
                if d >= 2 and pc not in pcs:
                    clash = [q for q in pcs if (pc - q) % 12 == 1] or ([q for q in pcs if (q - pc) % 12 == 1 and d >= 3])
                    if clash: print(s["id"], part, i + 1, NAMES[pc], "over", s[key].split("|")[i], "rubs"); bad += 1
        ms = [m for _, ns in bars for _, _, m in ns]
        five |= any(all(1 <= b - a <= 2 for a, b in zip(ms[k:k + 5], ms[k + 1:k + 5])) for k in range(len(ms) - 4))
    if not five: print(s["id"], "no five in a row"); bad += 1
    if s["bpm"] > 116 or max(reach) > 86: print(s["id"], "too fast or too high", s["bpm"], max(reach)); bad += 1
print(len(SONGS), "songs,", bad, "to look at")
