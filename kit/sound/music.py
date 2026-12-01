#!/usr/bin/env python3
"""Music bed from real instrument samples: an arranger writes MIDI, FluidSynth plays it with a General MIDI
SoundFont (GeneralUser GS, kit/soundfonts/, from kit/sound/get_soundfont.sh). Offline, free, deterministic per seed.

CLI (from a video folder; length = work/phrases.json, the voice):
  $PY $R/kit/sound/music.py --list                                   # styles, their instruments and cue modes
  $PY $R/kit/sound/music.py cozy [--bpm 92] [--key 60] [--seed 3] [--cues "0:intro 2.1:full 12.3:hit 12.9:drone"]
                                 [--len 25.4] [--out music.wav] [--fx room|none]
In audio.py:
  import music
  bed = music.style("cozy", seed=3, cues=[(0, "intro"), (2.1, "full"), (12.3, "hit"), (12.9, "drone")]).render()

Cues are (seconds, mode). A mode is one of MODES or a set/"+"-joined list of part names ("pad+lead").
The music follows the picture: a cue is the time of its frame (frames/30), and "stop"/"hit" are real silences.
"""
import argparse, os, struct, subprocess, sys, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import soundkit as sk  # noqa: E402

SF2 = os.environ.get("SOUNDFONT") or os.path.join(os.path.dirname(HERE), "soundfonts", "GeneralUser-GS.sf2")
TPB = 480  # MIDI ticks per beat

CHORDS = {"maj": [0, 4, 7], "min": [0, 3, 7], "7": [0, 4, 7, 10], "maj7": [0, 4, 7, 11], "min7": [0, 3, 7, 10],
          "sus2": [0, 2, 7], "sus4": [0, 5, 7], "5": [0, 7, 12], "dim": [0, 3, 6], "add9": [0, 4, 7, 14]}
SCALES = {"major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10], "dorian": [0, 2, 3, 5, 7, 9, 10],
          "penta": [0, 2, 4, 7, 9], "minpenta": [0, 3, 5, 7, 10]}

# Part roles: pad (chord held per bar), stab (chord on 'x' steps), arp (chord tones up on 'x' steps),
# bass ('1' root, '5' fifth, '8' octave), lead (seeded motif on 'x' steps), drums ({gm note: steps}).
# Steps are 16ths of a 4/4 bar: 'x' hit, 'o' soft hit, '.' rest. prog = (semitones above key, chord) per bar.
STYLES = {
    "cozy": dict(desc="warm explainer: felt piano arps, vibraphone tune, upright bass, brushes", bpm=92, key=60,
                 scale="major", prog=[(0, "maj7"), (9, "min7"), (5, "maj7"), (7, "7")],
                 parts=dict(pad=dict(program=89, vol=50), comp=dict(role="arp", program=0, vol=82, steps="x..x..x.x..x..x."),
                            bass=dict(program=32, vol=92, steps="1.....5.1......."),
                            lead=dict(program=11, vol=72, steps="x...x.x.....x..."),
                            drums=dict(vol=70, kit={36: "x.......x.......", 37: "....x.......x...", 42: "x.o.x.o.x.o.x.o."}))),
    "quirky": dict(desc="comedy / mischief: pizzicato strings, bassoon, glockenspiel, wood blocks", bpm=116, key=62,
                   scale="major", prog=[(0, "maj"), (5, "maj"), (7, "7"), (0, "maj")],
                   parts=dict(comp=dict(role="arp", program=45, vol=88, steps="x.x.x.x.x.x.x.x."),
                              bass=dict(program=70, vol=90, steps="1...5...1...5..."),
                              lead=dict(program=9, vol=70, steps="x.x.x...x.x....."),
                              drums=dict(vol=75, kit={36: "x.......x.......", 76: "x...x...x...x...", 77: "..x...x...x...xo"}))),
    "march": dict(desc="cartoon march / history: tuba, brass stabs, trumpet tune, snare (the old synth bed, real samples)",
                  bpm=108, key=57, scale="minor", prog=[(0, "min"), (8, "maj"), (10, "maj"), (7, "maj")],
                  parts=dict(pad=dict(role="stab", program=61, vol=70, steps="x.......x......."),
                             bass=dict(program=58, vol=95, steps="1...5...1...5..."),
                             lead=dict(program=56, vol=72, steps="x..xx.x.x......."),
                             drums=dict(vol=78, kit={36: "x.......x.......", 38: "....x..o....x.oo", 49: "x..............."}))),
    "lofi": dict(desc="chill / everyday life: electric piano chords, finger bass, lazy swung drums", bpm=80, key=65,
                 scale="dorian", swing=0.22, prog=[(2, "min7"), (7, "7"), (0, "maj7"), (9, "min7")],
                 parts=dict(pad=dict(role="stab", program=4, vol=78, steps="x.......x..x...."),
                            bass=dict(program=33, vol=92, steps="1.....1...5....."),
                            drums=dict(vol=72, kit={36: "x......x..x.....", 38: "....x.......x...", 42: "x.x.x.xox.x.x.xo"}))),
    "mystery": dict(desc="question / suspense / the dive inside: strings, celesta, low piano pulse", bpm=76, key=57,
                    scale="minor", prog=[(0, "min"), (8, "maj"), (5, "min"), (7, "7")],
                    parts=dict(pad=dict(program=48, vol=62), comp=dict(role="arp", program=8, vol=70, steps="x...x...x...x..."),
                               bass=dict(program=0, vol=70, steps="1.......1......."),
                               drums=dict(vol=55, kit={41: "x.........x....."}))),
    "upbeat": dict(desc="energetic tips / product: steel guitar, pick bass, flute hook, pop drums", bpm=120, key=60,
                   scale="major", prog=[(0, "maj"), (7, "maj"), (9, "min"), (5, "maj")],
                   parts=dict(comp=dict(role="stab", program=25, vol=78, steps="x..x..x...x..x.."),
                              bass=dict(program=34, vol=90, steps="1.1.1.1.1.1.5.5."),
                              lead=dict(program=73, vol=70, steps="x.x.x...x.xx...."),
                              drums=dict(vol=78, kit={36: "x...x...x...x...", 39: "....x.......x...", 42: "x.x.x.x.x.x.x.x."}))),
    "sad": dict(desc="tender / sad beat: slow piano arps over strings", bpm=70, key=64, scale="minor",
                prog=[(0, "min"), (8, "maj"), (3, "maj"), (10, "maj")],
                parts=dict(pad=dict(program=48, vol=55), comp=dict(role="arp", program=0, vol=80, steps="x.x.x.x.x.x.x.x."),
                           bass=dict(program=32, vol=75, steps="1..............."))),
    # ---- comedy / what-if styles: brighter and punchier than the documentary set above
    "newsroom": dict(desc="deadpan news bulletin: synth strings, brass stabs, driving synth bass, electronic kit",
                     bpm=124, key=57, scale="minor", prog=[(0, "min"), (8, "maj"), (3, "maj"), (10, "maj")],
                     parts=dict(pad=dict(program=50, vol=52), comp=dict(role="stab", program=61, vol=80, steps="x.....x.x......."),
                                bass=dict(program=38, vol=92, steps="1.1.1.1.1.1.1.1."),
                                drums=dict(vol=74, kit_program=25, kit={36: "x.......x.......", 38: "....x.......x...", 42: "x.x.x.x.x.x.x.x.", 49: "x..............."}))),
    "funk": dict(desc="cheeky funk: clavinet, slap bass, brass hits, tight kit", bpm=104, key=64, scale="dorian", swing=0.12,
                 prog=[(0, "min7"), (5, "7"), (0, "min7"), (7, "7")],
                 parts=dict(comp=dict(role="stab", program=7, vol=84, steps="x..x.x..x..x.x.."),
                            bass=dict(program=36, vol=96, steps="1..1..5.1.81..5."),
                            lead=dict(role="stab", program=61, vol=74, steps="......x.......x."),
                            drums=dict(vol=78, kit={36: "x..x....x.x.....", 38: "....x.......x...", 42: "xoxoxoxoxoxoxoxo"}))),
    "trap": dict(desc="half-time trap: square pluck arp, long synth bass, TR-808 kit with busy hats", bpm=140, key=58,
                 scale="minor", prog=[(0, "min"), (8, "maj"), (5, "min"), (7, "min")],
                 parts=dict(pad=dict(program=89, vol=40), comp=dict(role="arp", program=80, vol=70, steps="x..x..x...x..x.."),
                            bass=dict(program=38, vol=96, steps="1.........1....."),
                            drums=dict(vol=80, kit_program=26, kit={36: "x......x..x.....", 39: "........x.......", 42: "xoxoxoxoxxxoxoxo", 46: "..............x."}))),
    "thai": dict(desc="Thai-flavoured (GM stand-ins): xylophone as ranat, dulcimer as khim, triangles as ching-chap, congas",
                 bpm=100, key=60, scale="penta", prog=[(0, "5"), (7, "5"), (9, "5"), (0, "5")],
                 parts=dict(comp=dict(role="arp", program=15, vol=72, steps="x.x.x.x.x.x.x.x."),
                            bass=dict(program=32, vol=88, steps="1...5...1...5..."),
                            lead=dict(program=13, vol=78, steps="xxx.x.x.xxx.x.x."),
                            drums=dict(vol=72, kit={80: "x.......x.......", 81: "....x.......x...", 63: "..x...x...x.xx..", 64: "x.......x......."}))),
}

# Cue modes -> active parts ("drone"/"hit"/"stop" are special).
MODES = {"full": None, "intro": {"pad", "comp"}, "build": {"pad", "comp", "bass"}, "nodrums": {"pad", "comp", "bass", "lead"},
         "soft": {"pad", "lead"}, "pad": {"pad"}, "drums": {"drums", "bass"}, "drone": {"drone"}, "hit": set(), "stop": set()}
DRUM_CH = 9


def parse_cues(s):
    out = []
    for tok in (s or "").split():
        t, m = tok.split(":", 1); out.append((float(t), m))
    return out or [(0.0, "full")]


class Song:
    def __init__(self, name="cozy", bpm=None, key=None, seed=1, cues=None, length=None, sf2=None, **over):
        st = dict(STYLES[name]); st.update(over)
        self.name, self.st = name, st
        self.bpm = bpm or st["bpm"]; self.key = st["key"] if key is None else key
        self.seed, self.length, self.sf2 = seed, length or sk.DUR, sf2 or SF2
        self.cues = sorted(cues or [(0.0, "full")])
        if self.cues[0][0] > 0: self.cues.insert(0, (0.0, "stop"))
        self.parts = st["parts"]

    # ---- cue lookup ----
    def _active(self, mode):
        if isinstance(mode, (set, frozenset)): return set(mode)
        if mode in MODES: return set(self.parts) if MODES[mode] is None else set(MODES[mode])
        return set(mode.split("+"))

    def _seg(self, t):
        """(index, start, end, mode) of the cue segment containing t."""
        k = max(i for i, (c, _) in enumerate(self.cues) if c <= t + 1e-9)
        end = self.cues[k + 1][0] if k + 1 < len(self.cues) else self.length
        return k, self.cues[k][0], end, self.cues[k][1]

    # ---- note generation (seconds) ----
    def notes(self):
        rng = np.random.default_rng(self.seed)
        spb = 60 / self.bpm; step = spb / 4; bar = spb * 4
        scale = SCALES[self.st.get("scale", "major")]; swing = self.st.get("swing", 0.0)
        prog = self.st["prog"]; out = []  # (part, ch, start, end, pitch, vel)
        nb = int(np.ceil(self.length / bar)) + 1

        def st_time(b, i):
            t = b * bar + i * step
            if swing and i % 4 == 2: t += swing * step
            return t

        def chord(b, lo=55):
            r, q = prog[b % len(prog)]; root = self.key + r
            tones = [root + iv for iv in CHORDS[q]]
            while min(tones) < lo: tones = [x + 12 for x in tones]
            while min(tones) >= lo + 12: tones = [x - 12 for x in tones]
            return root, sorted(tones)

        sc = sorted({self.key % 12 + o * 12 + d for o in range(-1, 10) for d in scale})
        motif = None; lead_p = 72
        for b in range(nb):
            root, tones = chord(b)
            for pi, (pname, p) in enumerate(self.parts.items()):
                role = p.get("role", pname if pname in ("pad", "bass", "lead", "drums") else "arp")
                ch = DRUM_CH if role == "drums" else [c for c in range(16) if c != DRUM_CH][pi]
                steps = p.get("steps", "")
                if role == "pad":
                    out.append((pname, ch, b * bar, (b + 1) * bar, None, 64, tones))
                elif role == "stab":
                    for i, c in enumerate(steps):
                        if c in "xo":
                            nxt = next((j for j in range(i + 1, 16) if steps[j] in "xo"), 16)
                            out.append((pname, ch, st_time(b, i), st_time(b, nxt) - step * 0.3, None, 92 if c == "x" else 64, tones))
                elif role == "arp":
                    k = 0; up = tones + [x + 12 for x in tones]
                    for i, c in enumerate(steps):
                        if c in "xo":
                            out.append((pname, ch, st_time(b, i), st_time(b, i) + step * 2.2, up[k % len(up)], 90 if c == "x" else 66, None)); k += 1
                elif role == "bass":
                    bt = {"1": 0, "5": 7, "8": 12}; br = root
                    while br >= 48: br -= 12
                    while br < 36: br += 12
                    for i, c in enumerate(steps):
                        if c in bt:
                            nxt = next((j for j in range(i + 1, 16) if steps[j] in bt), 16)
                            out.append((pname, ch, st_time(b, i), st_time(b, nxt) - step * 0.15, br + bt[c], 100, None))
                elif role == "lead":
                    on = [i for i, c in enumerate(steps) if c in "xo"]
                    if b % 4 == 0 or motif is None:
                        motif = [int(rng.choice([-2, -1, -1, 0, 1, 1, 2, 3])) for _ in on]
                    if b % 4 == 3 and on:  # cadence: one long chord tone
                        p0 = min(tones + [x + 12 for x in tones], key=lambda x: abs(x - lead_p))
                        out.append((pname, ch, st_time(b, on[0]), (b + 1) * bar - step, p0, 90, None)); lead_p = p0; continue
                    for n, i in enumerate(on):
                        idx = int(np.argmin([abs(x - lead_p) for x in sc])) + motif[n]
                        pch = sc[max(0, min(len(sc) - 1, idx))]
                        if i % 8 == 0:  # strong beats land on chord tones
                            pch = min([x + 12 * o for x in tones for o in (0, 1, 2)], key=lambda x: abs(x - pch))
                        while pch > 86: pch -= 12
                        while pch < 64: pch += 12
                        nxt = on[n + 1] if n + 1 < len(on) else 16
                        out.append((pname, ch, st_time(b, i), st_time(b, nxt) - step * 0.2, pch, 70 if steps[i] == "o" else 96, None))
                        lead_p = pch
                elif role == "drums":
                    for note, pat in p["kit"].items():
                        for i, c in enumerate(pat):
                            if c in "xo":
                                out.append((pname, ch, st_time(b, i), st_time(b, i) + step, note, 104 if c == "x" else 60, None))
        # humanize (timing ±6 ms, velocity ±8), expand chords
        ev = []
        for pname, ch, a, e, pitch, vel, tones in out:
            jit = rng.normal(0, 0.006); vv = int(np.clip(vel + rng.integers(-8, 9), 20, 127))
            for pch in (tones or [pitch]):
                ev.append((pname, ch, max(0.0, a + jit), e + jit, pch, vv))
        return self._apply_cues(ev)

    def _apply_cues(self, ev):
        keep = []
        for pname, ch, a, e, pch, vel in ev:
            if a >= self.length: continue
            k, s0, s1, mode = self._seg(a)
            if pname not in self._active(mode): continue
            # a note may ring into the next segment only if its part is still playing there
            t = s1
            while t < e and t < self.length:
                k2, _, t2, m2 = self._seg(t)
                if pname not in self._active(m2) or m2 in ("hit", "stop"): e = t; break
                t = t2
            if e - a > 0.02: keep.append((pname, ch, a, min(e, self.length), pch, vel))
        # drone segments: low root + fifth held; hit cues: one chord stab + crash, then silence
        for i, (t0, mode) in enumerate(self.cues):
            t1 = self.cues[i + 1][0] if i + 1 < len(self.cues) else self.length
            r, q = self.st["prog"][0]; root = self.key + r
            while root >= 48: root -= 12
            if mode == "drone":
                dch = self.st.get("drone_ch", 14)
                for pch in (root - 12 if root - 12 >= 28 else root, root + 7):
                    keep.append(("drone", dch, t0, t1, pch, 70))
            elif mode == "hit":
                hch = 13; d = min(t1 - t0, 60 / self.bpm * 1.5)
                for pch in [root + 12 + iv for iv in CHORDS["min" if "min" in q else q][:3]] + [root]:
                    keep.append(("hit", hch, t0, t0 + d, pch, 100))
                keep.append(("hit", DRUM_CH, t0, t0 + 1.0, 49, 90)); keep.append(("hit", DRUM_CH, t0, t0 + 0.3, 36, 110))
        return keep

    # ---- MIDI ----
    def midi_bytes(self):
        ev = self.notes(); tick = lambda s: int(round(s * self.bpm / 60 * TPB))
        msgs = []  # (tick, order, bytes)
        us = int(60_000_000 / self.bpm)
        msgs.append((0, 0, b"\xff\x51\x03" + us.to_bytes(3, "big")))
        for pi, (pname, p) in enumerate(self.parts.items()):
            role = p.get("role", pname if pname in ("pad", "bass", "lead", "drums") else "arp")
            ch = DRUM_CH if role == "drums" else [c for c in range(16) if c != DRUM_CH][pi]
            if ch != DRUM_CH: msgs.append((0, 1, bytes([0xC0 | ch, p.get("program", 0)])))
            elif p.get("kit_program") is not None: msgs.append((0, 1, bytes([0xC0 | ch, p["kit_program"]])))
            msgs += [(0, 1, bytes([0xB0 | ch, 7, p.get("vol", 90)])), (0, 1, bytes([0xB0 | ch, 91, p.get("reverb", 45)])),
                     (0, 1, bytes([0xB0 | ch, 10, p.get("pan", 64)]))]
        msgs += [(0, 1, bytes([0xC0 | 14, self.st.get("drone_program", 49)])), (0, 1, bytes([0xB0 | 14, 7, 80])),
                 (0, 1, bytes([0xB0 | 14, 91, 70])), (0, 1, bytes([0xC0 | 13, self.st.get("hit_program", 55)])),
                 (0, 1, bytes([0xB0 | 13, 7, 80])), (0, 1, bytes([0xB0 | 13, 91, 60]))]
        for pname, ch, a, e, pch, vel in ev:
            msgs.append((tick(a), 3, bytes([0x90 | ch, pch, vel])))
            msgs.append((max(tick(a) + 1, tick(e)), 2, bytes([0x80 | ch, pch, 0])))
        end = tick(self.length + 1.5)
        msgs.sort(key=lambda m: (m[0], m[1]))
        data = bytearray(); last = 0
        for t, _, b in msgs:
            data += _vlq(t - last) + b; last = t
        data += _vlq(max(0, end - last)) + b"\xff\x2f\x00"
        return b"MThd" + struct.pack(">IHHH", 6, 0, 1, TPB) + b"MTrk" + struct.pack(">I", len(data)) + bytes(data)

    def render(self, out_wav=None, gain=0.3, room=True):
        """-> mono float32 array of exactly the song length (and out_wav if given)."""
        if not os.path.exists(self.sf2):
            sys.exit(f"SoundFont missing: {self.sf2}\n  run: bash kit/sound/get_soundfont.sh   (and brew install fluid-synth)")
        with tempfile.TemporaryDirectory() as d:
            mid, wav = os.path.join(d, "m.mid"), os.path.join(d, "m.wav")
            open(mid, "wb").write(self.midi_bytes())
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", str(gain), "-r", str(sk.SR), "-F", wav, self.sf2, mid],
                           check=True, capture_output=True)
            x = sk.load(wav)
        n = int(round(self.length * sk.SR))
        x = sk.fit(x, n, fade=0.3)
        if room: x = sk.fx.reverb(x, room=0.25, wet=0.08)
        for i, (t, m) in enumerate(self.cues):  # a "stop" is a real silence (no reverb tail) until the next cue
            if m == "stop" and t > 0:
                x = _gap(x, t, self.cues[i + 1][0] if i + 1 < len(self.cues) else self.length)
        if out_wav: sk.write(out_wav, x)
        return x


def _gap(x, t0, t1, fade=0.06):
    """Silence between t0 and t1 (the music returns at t1)."""
    i, j, k = int(t0 * sk.SR), int(t1 * sk.SR), int(fade * sk.SR); x = x.copy()
    a = max(0, i - k); x[a:i] *= np.linspace(1, 0, i - a); x[i:j] = 0
    return x


def _vlq(v):
    out = [v & 0x7F]; v >>= 7
    while v: out.append((v & 0x7F) | 0x80); v >>= 7
    return bytes(reversed(out))


def style(name, **kw): return Song(name, **kw)


GM = {0: "piano", 4: "e-piano", 8: "celesta", 9: "glockenspiel", 11: "vibraphone", 13: "xylophone", 15: "dulcimer",
      25: "steel guitar", 32: "upright bass", 33: "finger bass", 34: "pick bass", 45: "pizzicato", 48: "strings",
      49: "slow strings", 55: "orchestra hit", 56: "trumpet", 58: "tuba", 61: "brass section", 70: "bassoon",
      73: "flute", 89: "warm pad"}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("style", nargs="?"); ap.add_argument("--list", action="store_true")
    ap.add_argument("--bpm", type=float); ap.add_argument("--key", type=int); ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--cues", default=""); ap.add_argument("--len", type=float); ap.add_argument("--out", default="music.wav")
    ap.add_argument("--fx", default="room", choices=["room", "none"]); ap.add_argument("--midi", help="also write the .mid")
    a = ap.parse_args()
    if a.list or not a.style:
        for k, s in STYLES.items():
            inst = ", ".join(f"{p}={GM.get(v.get('program'), v.get('program', 'kit'))}" for p, v in s["parts"].items())
            print(f"{k:8s} {s['bpm']:>4} bpm  {s['desc']}\n         parts: {inst}")
        print("modes:", " ".join(MODES), "| or parts joined by '+', e.g. pad+lead")
        return
    s = Song(a.style, bpm=a.bpm, key=a.key, seed=a.seed, cues=parse_cues(a.cues), length=a.len)
    if a.midi: open(a.midi, "wb").write(s.midi_bytes())
    s.render(a.out, room=a.fx == "room")
    print(f"music: {a.style} seed {a.seed} {s.bpm:g} bpm, {s.length:.2f} s, cues {s.cues} -> {a.out}")


if __name__ == "__main__":
    main()
