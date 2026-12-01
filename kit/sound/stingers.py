#!/usr/bin/env python3
"""Cartoon musical SFX (stingers) played by FluidSynth on GeneralUser GS: idea dings, sparkles, slide whistles,
xylophone runs, wah-wah fail, timpani sting, riser, drum roll, GM effect patches. Free, deterministic, in any key.

  $PY kit/sound/stingers.py list
  $PY kit/sound/stingers.py make idea sparkle fail [--key 60] [--to-lib] [--out-dir DIR]
        --to-lib adds each as a take in sounds/sfx/<name>/ (source fluidsynth-gm, GeneralUser GS license)
In audio.py (match the music's key, e.g. music.STYLES["cozy"]["key"]):
  import stingers; place(s, stingers.render("idea", key=60), t, 0.6)
"""
import argparse, os, struct, subprocess, sys, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import soundkit as sk  # noqa: E402
from music import SF2, TPB, _vlq  # noqa: E402

BPM = 120  # internal clock only: times below are seconds


def run(steps, n, t0=0.0, dt=0.05, vel=96, dur=None, v_step=0):
    """Notes on scale steps (semitones above key) one after another."""
    return [(t0 + i * dt, dur or dt * 1.6, s, min(127, vel + i * v_step)) for i, s in enumerate(steps[:n])]


MAJ = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26, 28, 29, 31, 33, 35, 36]
PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36]

# name -> (description, tracks). track = dict(ch, program, notes=[(t, dur, semis above key, vel)],
#        bends=[(t, semis)] with bend range `range`, drum=True for channel 10)
RECIPES = {
    "idea": ("light-bulb idea: two glockenspiel notes up", [
        dict(program=9, notes=[(0, 0.5, 24, 105), (0.09, 0.8, 31, 112), (0.18, 1.0, 36, 100)])]),
    "ting": ("bright reveal ting: celesta + glockenspiel", [
        dict(program=8, notes=[(0, 1.2, 36, 110)]), dict(program=9, notes=[(0, 1.2, 43, 80)])]),
    "sparkle": ("magic sparkle: harp gliss up + celesta", [
        dict(program=46, notes=run(PENT[3:], 12, dt=0.04, vel=80, v_step=3)),
        dict(program=8, notes=run(PENT[8:], 7, t0=0.2, dt=0.05, vel=70))]),
    "success": ("got it! brass arpeggio + chord", [
        dict(program=61, notes=[(0, 0.12, 0, 100), (0.1, 0.12, 4, 104), (0.2, 0.12, 7, 108), (0.3, 0.9, 12, 115),
                                (0.3, 0.9, 7, 100), (0.3, 0.9, 4, 100)]),
        dict(program=9, notes=[(0.3, 1.0, 24, 90)])]),
    "fail": ("wah-wah-wah-waaah: muted trombone down", [
        dict(program=57, range=2, notes=[(0, 0.33, -5, 100), (0.38, 0.33, -6, 100), (0.76, 0.33, -7, 100), (1.14, 1.1, -8, 105)],
             bends=[(1.3 + k * 0.08, 0.35 * (1 if k % 2 else -1)) for k in range(10)] + [(2.2, 0)])]),
    "sting": ("dramatic twist: timpani roll, orchestra hit, low brass", [
        dict(program=47, notes=[(k * 0.04, 0.08, -12, 50 + k * 4) for k in range(15)]),
        dict(program=55, notes=[(0.6, 1.0, 0, 120), (0.6, 1.0, 3, 115), (0.6, 1.0, 7, 115)]),
        dict(program=61, notes=[(0.6, 1.4, -12, 110), (0.6, 1.4, -9, 105), (0.6, 1.4, -5, 105)]),
        dict(drum=True, notes=[(0.6, 1.5, 49, 110), (0.6, 0.3, 35, 127)])]),
    "tension-riser": ("rising tension: tremolo strings bend up an octave + cymbal swell", [
        dict(program=44, range=12, notes=[(0, 3.0, 0, 90), (0, 3.0, 3, 85), (0, 3.0, 7, 85)],
             bends=[(k * 0.1, 12 * (k * 0.1 / 3.0) ** 2) for k in range(31)]),
        dict(drum=True, notes=[(k * 0.1, 0.1, 51, int(30 + 90 * k / 29)) for k in range(30)])]),
    "slide-whistle-up": ("cartoon slide whistle up", [
        dict(program=78, range=12, notes=[(0, 0.75, 12, 105)], bends=[(k * 0.05, -12 + 24 * k / 14) for k in range(15)])]),
    "slide-whistle-down": ("cartoon slide whistle down", [
        dict(program=78, range=12, notes=[(0, 0.75, 12, 105)], bends=[(k * 0.05, 12 - 24 * k / 14) for k in range(15)])]),
    "xylo-up": ("xylophone run up (climb, rise)", [dict(program=13, notes=run(MAJ[7:], 9, dt=0.045, vel=95))]),
    "xylo-down": ("xylophone run down (fall, drop)", [dict(program=13, notes=run(MAJ[7:16][::-1], 9, dt=0.045, vel=95))]),
    "sneak": ("tip-toe pizzicato", [
        dict(program=45, notes=[(0, 0.15, -12, 100), (0.22, 0.15, -9, 95), (0.44, 0.15, -6, 100), (0.66, 0.15, -5, 105)])]),
    "drumroll": ("snare roll into a crash (announcement)", [
        dict(drum=True, notes=[(k * 0.045, 0.05, 38, int(40 + 70 * k / 33)) for k in range(34)] + [(1.55, 1.5, 49, 120), (1.55, 0.3, 36, 120)])]),
    "boop": ("soft round boop (marimba) for small UI/pointing beats", [dict(program=12, notes=[(0, 0.4, 24, 100)])]),
    "music-box": ("music-box tinkle, memory/childhood", [dict(program=10, notes=run([24, 28, 31, 36, 31, 28], 6, dt=0.16, vel=85, dur=0.6))]),
    "bird": ("GM bird tweet", [dict(program=123, notes=[(0, 1.2, 24, 100)])]),
    "phone-ring": ("GM telephone ring", [dict(program=124, notes=[(0, 1.6, 12, 100)])]),
    "applause": ("GM applause (short)", [dict(program=126, notes=[(0, 2.5, 0, 100)])]),
    "seashore": ("GM seashore wash", [dict(program=122, notes=[(0, 4.0, 0, 100)])]),
}


def midi_bytes(tracks, key):
    tick = lambda s: int(round(s * BPM / 60 * TPB)); msgs = [(0, 0, b"\xff\x51\x03" + int(60_000_000 / BPM).to_bytes(3, "big"))]
    end = 0.0
    chans = [c for c in range(16) if c != 9]
    for i, tr in enumerate(tracks):
        drum = tr.get("drum"); ch = 9 if drum else chans[i]
        if not drum:
            msgs.append((0, 1, bytes([0xC0 | ch, tr["program"]])))
            rng = tr.get("range", 2)  # RPN 0: pitch-bend range in semitones
            msgs += [(0, 1, bytes([0xB0 | ch, 101, 0])), (0, 1, bytes([0xB0 | ch, 100, 0])), (0, 1, bytes([0xB0 | ch, 6, rng])),
                     (0, 1, bytes([0xB0 | ch, 38, 0])), (0, 1, bytes([0xB0 | ch, 101, 127])), (0, 1, bytes([0xB0 | ch, 100, 127]))]
            for t, semis in tr.get("bends", []):
                v = int(np.clip(8192 + semis / rng * 8192, 0, 16383))
                msgs.append((tick(t), 2, bytes([0xE0 | ch, v & 0x7F, v >> 7])))
        msgs += [(0, 1, bytes([0xB0 | ch, 7, tr.get("vol", 110)])), (0, 1, bytes([0xB0 | ch, 91, tr.get("reverb", 50)]))]
        for t, d, p, v in tr["notes"]:
            pitch = p if drum else key + p
            msgs.append((tick(t), 3, bytes([0x90 | ch, int(np.clip(pitch, 0, 127)), int(np.clip(v, 1, 127))])))
            msgs.append((max(tick(t) + 1, tick(t + d)), 2, bytes([0x80 | ch, int(np.clip(pitch, 0, 127)), 0])))
            end = max(end, t + d)
    # first bend before the first note (bends listed at t=0 sort before note-on via order 2 < 3)
    msgs.sort(key=lambda m: (m[0], m[1]))
    data = bytearray(); last = 0
    for t, _, b in msgs: data += _vlq(t - last) + b; last = t
    data += _vlq(max(0, tick(end + 2.0) - last)) + b"\xff\x2f\x00"
    return b"MThd" + struct.pack(">IHHH", 6, 0, 1, TPB) + b"MTrk" + struct.pack(">I", len(data)) + bytes(data)


def render(name, key=60, gain=0.5):
    """-> mono float32 at 48 kHz, leading/trailing silence trimmed."""
    if not os.path.exists(SF2): sys.exit("SoundFont missing: bash kit/sound/get_soundfont.sh")
    with tempfile.TemporaryDirectory() as d:
        mid, wav = os.path.join(d, "s.mid"), os.path.join(d, "s.wav")
        open(mid, "wb").write(midi_bytes(RECIPES[name][1], key))
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", str(gain), "-r", str(sk.SR), "-F", wav, SF2, mid], check=True, capture_output=True)
        x = sk.load(wav)
    nz = np.flatnonzero(np.abs(x) > 10 ** (-60 / 20))
    if not len(nz): return x[:0]
    x = x[nz[0]:nz[-1] + 1]
    x = x * (10 ** (-3 / 20) / np.abs(x).max())  # library samples sit at -3 dBFS peak; place() gains set the balance
    return sk.fades(x, 0.0, min(0.05, len(x) / sk.SR / 4)).astype(np.float32)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("list")
    m = sp.add_parser("make"); m.add_argument("names", nargs="+"); m.add_argument("--key", type=int, default=60)
    m.add_argument("--to-lib", action="store_true"); m.add_argument("--out-dir", default=".")
    a = ap.parse_args()
    if a.cmd == "list":
        for k, (desc, _) in RECIPES.items(): print(f"{k:20s} {desc}")
        return
    import sfxlib
    for n in a.names:
        if n not in RECIPES: sys.exit(f"no stinger '{n}' (stingers.py list)")
        x = render(n, a.key)
        if a.to_lib:
            meta = sfxlib.read_meta(n); f = sfxlib.next_file(n, ".wav"); sk.write(f, x)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-b:a", "160k", f[:-4] + ".mp3"], check=True); os.remove(f); f = f[:-4] + ".mp3"
            meta.setdefault("desc", RECIPES[n][0])
            meta["takes"].append({"file": os.path.basename(f), "source": "fluidsynth-gm", "recipe": n, "key": a.key,
                                  "license": "GeneralUser GS (free for commercial music)", "duration": round(len(x) / sk.SR, 2),
                                  "created": sfxlib.today()})
            sfxlib.write_meta(n, meta); print("  +", os.path.relpath(f, sk.ROOT))
        else:
            f = os.path.join(a.out_dir, f"{n}.wav"); sk.write(f, x); print(f"{n}: {len(x) / sk.SR:.2f} s -> {f}")


if __name__ == "__main__":
    main()
