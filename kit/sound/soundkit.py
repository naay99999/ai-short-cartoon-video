"""Shared sound helpers for a video's audio.py: load/place/write stems, the SFX library, effects, keys.

In audio.py (inside a video folder):
    import os, subprocess, sys
    R = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
    sys.path.insert(0, os.path.join(R, "kit", "sound"))
    from soundkit import *          # SR, DUR, N, buf, load, place, sfx, has_sfx, fx, write, F
    import synth                    # numpy synth fallbacks (whoosh, thunk, ting, sting, ...)
    import music                    # FluidSynth arranger (music.style(...))

Everything is mono float32 at SR = 48000. Levels inside a stem are relative; mix.py sets the stem levels
(music −6 dB, SFX ≤ −6 dB under the voice). Never print or log values from .env.
"""
import json, os, re, subprocess, wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
LIB = os.path.join(ROOT, "sounds")          # shared library: sounds/sfx/<name>/, sounds/music/<name>/
F = lambda f: f / 30                        # frames (30 fps) -> seconds


def video_length(default=10.0):
    """Seconds of the picture: work/phrases.json frames30 / 30 (the voice), else `default`."""
    p = os.path.join("work", "phrases.json")
    return json.load(open(p))["frames30"] / 30 if os.path.exists(p) else default


DUR = video_length()
N = int(round(DUR * SR))


def buf(n=None):
    return np.zeros(N if n is None else n, np.float32)


def load(path, sr=SR):
    """Any audio file -> mono float32 at `sr` (ffmpeg)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def place(dst, sig, t0, gain=1.0):
    """Add `sig` into `dst` starting at t0 seconds (clipped to dst)."""
    i = int(round(t0 * SR)); j = min(len(dst), i + len(sig))
    if i < 0: sig, i = sig[-i:], 0; j = min(len(dst), len(sig))
    if i < len(dst) and j > i: dst[i:j] += sig[: j - i] * gain


def fit(x, n=None, fade=0.05):
    """Trim or pad to n samples (default N) with a short fade-out at a cut."""
    n = N if n is None else n
    y = np.zeros(n, np.float32); m = min(n, len(x)); y[:m] = x[:m]
    if len(x) > n and fade:
        k = min(m, int(fade * SR)); y[m - k:m] *= np.linspace(1, 0, k)
    return y


def gain_db(x, db): return (x * 10 ** (db / 20)).astype(np.float32)


def fades(x, fin=0.0, fout=0.0):
    x = x.copy()
    if fin: k = min(len(x), int(fin * SR)); x[:k] *= np.linspace(0, 1, k)
    if fout: k = min(len(x), int(fout * SR)); x[len(x) - k:] *= np.linspace(1, 0, k)
    return x


def hard_stop(x, t, fade=0.06):
    """Silence from t on with a short fade (a cut in the score must be a real silence)."""
    i = int(t * SR); k = int(fade * SR); x = x.copy()
    if i < len(x):
        a = max(0, i - k); x[a:i] *= np.linspace(1, 0, i - a); x[i:] = 0
    return x


def pitch(x, semitones):
    """Varispeed pitch shift (length changes too): a cheap way to vary a repeated sample."""
    if not semitones: return x
    r = 2 ** (semitones / 12); idx = np.arange(0, len(x) - 1, r)
    return np.interp(idx, np.arange(len(x)), x).astype(np.float32)


def write(name, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


# ---------------- SFX library (sounds/sfx/<name>/) ----------------
def _sfx_dirs(name):
    """Account library first (accounts/<account>/sounds/sfx/<name>), then the shared sounds/sfx/<name>."""
    out = []
    cwd = os.path.abspath(".")
    acc = re.match(re.escape(os.path.join(ROOT, "accounts")) + r"/([^/]+)/", cwd + "/")
    if acc: out.append(os.path.join(ROOT, "accounts", acc.group(1), "sounds", "sfx", name))
    out.append(os.path.join(LIB, "sfx", name))
    return [d for d in out if os.path.isdir(d)]


def sfx_files(name):
    for d in _sfx_dirs(name):
        fs = sorted(f for f in os.listdir(d) if f.lower().endswith((".mp3", ".wav", ".ogg", ".flac", ".m4a")))
        if fs: return [os.path.join(d, f) for f in fs]
    return []


def has_sfx(name): return bool(sfx_files(name))


_cache, _turn = {}, {}


def sfx(name, k=None, semitones=0, trim=True):
    """A library sample as mono float32. Repeated calls rotate through the variants (deterministic),
    so a sound used three times is three different takes. k picks one variant. Raises if missing."""
    fs = sfx_files(name)
    if not fs: raise FileNotFoundError(f"no SFX '{name}' in the library (kit/sound/sfxlib.py list)")
    if k is None: k = _turn.get(name, 0); _turn[name] = k + 1
    f = fs[k % len(fs)]
    if f not in _cache:
        x = load(f)
        if trim:  # drop leading silence so the hit lands on its cue time
            nz = np.flatnonzero(np.abs(x) > 10 ** (-50 / 20))
            if len(nz): x = x[max(0, nz[0] - int(0.002 * SR)):]
        _cache[f] = x
    return pitch(_cache[f], semitones)


def sfx_or(name, fallback, **kw):
    """Library sample if present, else `fallback()` (a synth.* call): audio.py works with an empty library."""
    return sfx(name, **kw) if has_sfx(name) else fallback()


# ---------------- effects (Spotify pedalboard) ----------------
class fx:
    """Stem/sample effects. Use on a whole stem (space, tone) or on one sample. Mono in, mono out."""

    @staticmethod
    def _run(x, *plugins):
        import pedalboard as pb
        y = pb.Pedalboard(list(plugins))(x.astype(np.float32)[None, :], SR)[0]
        return y[: len(x)].astype(np.float32) if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y))).astype(np.float32)

    @staticmethod
    def reverb(x, room=0.35, wet=0.18, damp=0.5, width=1.0):
        import pedalboard as pb
        return fx._run(x, pb.Reverb(room_size=room, wet_level=wet, dry_level=1 - wet * 0.5, damping=damp, width=width))

    @staticmethod
    def delay(x, sec=0.25, feedback=0.3, mix=0.2):
        import pedalboard as pb
        return fx._run(x, pb.Delay(delay_seconds=sec, feedback=feedback, mix=mix))

    @staticmethod
    def eq(x, lowcut=0, highcut=0, low_shelf_db=0, high_shelf_db=0):
        """lowcut/highcut in Hz (0 = off); shelves at 200 Hz / 4 kHz."""
        import pedalboard as pb
        ps = []
        if lowcut: ps.append(pb.HighpassFilter(cutoff_frequency_hz=lowcut))
        if highcut: ps.append(pb.LowpassFilter(cutoff_frequency_hz=highcut))
        if low_shelf_db: ps.append(pb.LowShelfFilter(cutoff_frequency_hz=200, gain_db=low_shelf_db))
        if high_shelf_db: ps.append(pb.HighShelfFilter(cutoff_frequency_hz=4000, gain_db=high_shelf_db))
        return fx._run(x, *ps) if ps else x

    @staticmethod
    def radio(x):
        """Small speaker / phone / old radio."""
        import pedalboard as pb
        return fx._run(x, pb.HighpassFilter(500), pb.LowpassFilter(3200), pb.Distortion(drive_db=6))

    @staticmethod
    def underwater(x):
        import pedalboard as pb
        return fx._run(x, pb.LowpassFilter(450), pb.Reverb(room_size=0.6, wet_level=0.3))

    @staticmethod
    def chorus(x, rate=1.0, depth=0.25, mix=0.4):
        import pedalboard as pb
        return fx._run(x, pb.Chorus(rate_hz=rate, depth=depth, mix=mix))


# ---------------- keys (.env) ----------------
def env_key(*names):
    """First of `names` from the environment or the repo .env. The value is never printed."""
    for name in names:
        k = os.environ.get(name)
        p = os.path.join(ROOT, ".env")
        if not k and os.path.exists(p):
            for line in open(p, encoding="utf-8"):
                m = re.match(r"\s*" + re.escape(name) + r"\s*=\s*(.*?)\s*(#.*)?$", line)
                if m: k = m.group(1).strip().strip("\"'")
        if k: return k
    return None
