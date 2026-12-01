#!/usr/bin/env python3
"""Level-locked mix: voice unchanged, music and SFX at 50 % of the voice level -> mix_raw.wav

Usage (from a video folder (accounts/<account>/<slug>/)):
  $R/.venv/bin/python $R/kit/tools/mix.py voice.mp3 music.wav sfx.wav [--music-db -6] [--sfx-db -6]

- Level = gated RMS (100 ms blocks; blocks quieter than -70 dBFS or 20 dB under the loud blocks are ignored).
- Music gain puts its gated RMS exactly --music-db (default -6.0 dB = 50 %) under the voice.
- SFX gain puts its gated RMS at --sfx-db under the voice, then lowers it further if any SFX peak would
  exceed 0.7x the voice peak (no hit pokes out over the narration).
- Sum is linear. No ducking, no compression. If the sum clips, ONE linear gain is applied to the whole mix
  (ratios stay). Loudness and the peak limiter are done later by finish.sh on the whole mix.
- Length = the picture length (work/phrases.json frames30 / 30) when present, else the voice length.
"""
import json, os, subprocess, sys, wave
import numpy as np

SR = 48000


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def gated_rms(x):
    n = int(0.1 * SR); k = len(x) // n
    if k == 0: return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    b = np.sqrt(np.mean(x[:k * n].reshape(k, n) ** 2, axis=1))
    b = b[b > 10 ** (-70 / 20)]
    if len(b) == 0: return 1e-12
    b = b[b > np.percentile(b, 95) * 10 ** (-20 / 20)]
    return float(np.sqrt(np.mean(b ** 2)))


db = lambda r: 20 * np.log10(max(r, 1e-12))


def fit(x, n):
    y = np.zeros(n); y[:min(n, len(x))] = x[:n]; return y


def main():
    a = sys.argv[1:]
    if len(a) < 3: print(__doc__); sys.exit(2)
    opt = lambda k, d: float(a[a.index(k) + 1]) if k in a else d
    mdb, sdb = opt("--music-db", -6.0), opt("--sfx-db", -6.0)
    v, m, s = load(a[0]), load(a[1]), load(a[2])
    n = len(v)
    if os.path.exists("work/phrases.json"):
        n = int(round(json.load(open("work/phrases.json"))["frames30"] / 30 * SR))
    v, m, s = fit(v, n), fit(m, n), fit(s, n)

    vr, vp = gated_rms(v), float(np.max(np.abs(v)))
    gm = vr * 10 ** (mdb / 20) / gated_rms(m) if np.any(m) else 0.0
    gs = vr * 10 ** (sdb / 20) / gated_rms(s) if np.any(s) else 0.0
    if gs and np.max(np.abs(s)) * gs > 0.7 * vp:
        gs = 0.7 * vp / np.max(np.abs(s))
    y = v + m * gm + s * gs
    pk = float(np.max(np.abs(y))); g = 0.98 / pk if pk > 0.98 else 1.0
    y *= g
    fade = int(0.04 * SR); y[-fade:] *= np.linspace(1, 0, fade)

    pcm = (np.clip(y, -1, 1) * 32767).astype(np.int16)
    with wave.open("mix_raw.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    for name, x in (("music", m * gm), ("sfx", s * gs)):
        with wave.open(f"stem_{name}.wav", "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(x * g, -1, 1) * 32767).astype(np.int16).tobytes())

    rel = lambda x: db(gated_rms(x)) - db(vr) if np.any(x) else float("-inf")
    print(f"voice: gated RMS {db(vr):.1f} dBFS, peak {db(vp):.1f} dBFS")
    print(f"music: {rel(m * gm):+.1f} dB vs voice (target {mdb:+.1f})")
    print(f"sfx:   {rel(s * gs):+.1f} dB vs voice (target <= {sdb:+.1f}), peak {db(np.max(np.abs(s * gs)) + 1e-12) - db(vp):+.1f} dB vs voice peak (cap -3.1)")
    print(f"whole-mix linear gain {db(g):+.1f} dB, length {n / SR:.2f}s -> mix_raw.wav (+ stem_music.wav, stem_sfx.wav)")


if __name__ == "__main__":
    main()
