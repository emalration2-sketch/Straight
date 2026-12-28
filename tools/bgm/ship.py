"""python -X utf8 ship.py [id ...]: the songs the game plays, as ../../bgm/<id>.mp3 (32 kHz, 96k, -17 LUFS).
In a file: EDGE seconds of the loop's end, the loop, EDGE of its beginning, EDGE of its end once more
and RING seconds of what rings on after the last bar. The game loops the second part, so the silence an
MP3 decoder may add in front is never heard, and goes over to the last one when the song is to end.
Prints the lines for BGM_FILES in index.html."""
import subprocess, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
import synth as S
from bake import LUFS, measure
from songs import SONGS

PICKED = "main-1 main-3 solo-2 solo-3 multi-2 multi-3 weekly-1 weekly-2 challenge-2 challenge-3 tower-1 tower-3 adventure-1 adventure-3 ability-1 ability-2".split()
OUT = Path(__file__).resolve().parents[2] / "bgm"
EDGE, RING = .25, 2.5
def ship(s):
    y, rest = S.render(s, ring=True); up = 10 ** ((LUFS - measure(y.T.astype("<f4").tobytes())[0]) / 20)
    y, rest = (np.where(np.abs(x) > .7, np.sign(x) * (.7 + .17 * np.tanh((np.abs(x) - .7) / .17)), x) for x in (y * up, rest * up))
    k = int(EDGE * S.SR); rest = rest[:, :int((RING + .2) * S.SR)] * np.minimum(1, np.linspace(6, 0, int((RING + .2) * S.SR)))
    raw = np.concatenate([y[:, -k:], y, y[:, :k], y[:, -k:], rest], axis=1).T.astype("<f4").tobytes(); f = OUT / f"{s['id']}.mp3"
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(S.SR), "-ac", "2", "-i", "-", "-ar", "32000", "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", str(f)], input=raw, check=True)
    return s["id"], y.shape[1] / S.SR, f.stat().st_size, measure(y.T.astype("<f4").tobytes())
if __name__ == "__main__":
    want = sys.argv[1:] or PICKED; OUT.mkdir(exist_ok=True)
    with Pool(4) as p: rows = p.map(ship, [s for s in SONGS if s["id"] in want], chunksize=1)
    for i, sec, size, (lufs, _, peak) in rows: print(f'  "{i}":{{ name:"", sec:{sec:.4f} }},   // {size // 1024} KB  {lufs} LUFS  peak {peak}')
    print(sum(r[2] for r in rows) // 1024, "KB in all")
