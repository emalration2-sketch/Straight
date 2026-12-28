"""python bake.py <out folder> [id ...]: every sketch as an MP3 of the same loudness, with what was measured."""
import json, re, subprocess, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
import synth as S
from songs import SONGS

LUFS = -17.0
def ff(*a, data=None): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *a], input=data, capture_output=True).stderr.decode("utf8", "replace")
def measure(raw):
    t = ff("-f", "f32le", "-ar", str(S.SR), "-ac", "2", "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-", data=raw)
    end = t[t.rindex("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", end)[1]); return g("I"), g("LRA"), g("Peak")
def bake(a):
    s, out = a; levels = []; y = S.render(s, levels=levels); I, lra, peak = measure(y.T.astype("<f4").tobytes())
    y = y * 10 ** ((LUFS - I) / 20); y = np.where(np.abs(y) > .7, np.sign(y) * (.7 + .17 * np.tanh((np.abs(y) - .7) / .17)), y)
    raw = y.T.astype("<f4").tobytes(); I, lra, peak = measure(raw)
    ff("-f", "f32le", "-ar", str(S.SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", str(Path(out) / f"{s['id']}.mp3"), data=raw)
    m = y.mean(0); z = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / S.SR); w = lambda lo, hi: round(100 * z[(f >= lo) & (f < hi)].sum() / z.sum())
    win = m[:len(m) // 22050 * 22050].reshape(-1, 22050); quiet = int((np.sqrt((win ** 2).mean(1)) < .004).sum())
    return dict(id=s["id"], sec=round(y.shape[1] / S.SR, 1), lufs=I, lra=lra, peak=peak, bands=[w(20, 150), w(150, 400), w(400, 1500), w(1500, 5000), w(5000, 20000)], quiet=quiet, broken=bool(np.isnan(y).any()), levels=levels)
if __name__ == "__main__":
    out = sys.argv[1]; pick = sys.argv[2:]
    with Pool(6) as p: rows = p.map(bake, [(s, out) for s in SONGS if not pick or s["id"] in pick], chunksize=1)
    for r in rows: print(f"{r['id']:12} {r['sec']:5}s {r['lufs']:6} LUFS  range {r['lra']:4}  peak {r['peak']:5}  bands {r['bands']}  quiet {r['quiet']}{'  BROKEN' if r['broken'] else ''}")
    for r in rows:   # each part next to the loudest tune, as a phone plays it
        top = max(v for k, _, v in r["levels"] if k.startswith("tune"))
        print(f"{r['id']:12}", " ".join(f"{k.replace('tune-', '♪').replace('drum-', '·')}{v - top:+.0f}" for k, _, v in r["levels"]))
    f = Path(out) / "measured.json"; old = {r["id"]: r for r in json.loads(f.read_text())} if f.exists() else {}
    f.write_text(json.dumps(list({**old, **{r["id"]: r for r in rows}}.values())))
