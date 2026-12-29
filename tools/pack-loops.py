#!/usr/bin/env python3
"""Packs the engine loops for the game: assets/source/sounds/bac-mono/*.wav -> assets/sounds/bac-mono/*.m4a

    python3 tools/pack-loops.py        (macOS: uses afconvert)

Encoders put silence at both ends, which would click in a loop. So each goes in with a quarter
second of itself before and after, and audio.js plays one whole turn from inside (its `secs`).
tranny_on is 81 s of the same whine: 10 s of its steadiest part, the end faded into what comes
before the start. Prints each loop's length, for BANK in src/audio/audio.js.
"""
import array, math, os, subprocess, tempfile, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'assets/source/sounds/bac-mono', ROOT / 'assets/sounds/bac-mono'

def steady(a, sr, ch, secs=10):
    n, half = len(a) // ch, sr // 2
    level = [math.sqrt(sum(a[i] ** 2 for i in range(k * half * ch, (k + 1) * half * ch, ch * 8)) / (half / 8)) for k in range(n // half)]
    w = secs * 2 + 1
    k = min(range(4, len(level) - w - 4), key=lambda k: max(level[k:k + w]) / max(1, min(level[k:k + w]))) * half
    N, out = sr * secs, a[k * ch:(k + sr * secs) * ch]
    for i in range(half):
        t = i / half * math.pi / 2
        for c in range(ch):
            j = (N - half + i) * ch + c
            out[j] = max(-32768, min(32767, round(out[j] * math.cos(t) + a[(k - half + i) * ch + c] * math.sin(t))))
    return out

for k in ['on_low', 'on_high', 'off_low', 'off_high', 'tranny_on', 'tranny_off']:
    w = wave.open(str(SRC / f'{k}.wav'))
    sr, ch = w.getframerate(), w.getnchannels()
    a = array.array('h', w.readframes(w.getnframes()))
    if k == 'tranny_on':
        a = steady(a, sr, ch)
    p = int(sr * 0.25) * ch
    tmp = tempfile.mktemp('.wav')
    o = wave.open(tmp, 'wb'); o.setnchannels(ch); o.setsampwidth(2); o.setframerate(sr)
    o.writeframes((a[-p:] + a + a[:p]).tobytes()); o.close()
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '128000', '-q', '127', tmp, str(OUT / f'{k}.m4a')], check=True)
    os.remove(tmp)
    print(f"{k}: secs {len(a) / ch / sr:.6f}, {(OUT / f'{k}.m4a').stat().st_size // 1000} kB")
