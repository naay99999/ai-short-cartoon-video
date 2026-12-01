#!/usr/bin/env python3
"""Add breathing room to a voiceover: insert silence after chosen phrases and shift every timing to match.

Usage (from a video folder, after tts.py or timing.py):
  $PY $K/pauses.py "<phrase text>=<seconds>" ...
  e.g.  $PY $K/pauses.py "ลองทายก่อนว่าเพราะอะไร=1.2" "กระป๋องเลยจม=0.8" "กระป๋องไหนจม=0.8"
  --list   print the phrases (exact texts to use) and their gaps, change nothing
  "^=<seconds>"  a lead-in: silence before the first phrase (a cold open that starts on picture + SFX)

- A phrase is a line of work/phrases.json ("phrases"[].text). The silence goes at the quietest 10 ms of the first half
  of the gap after it (right after the word's tail, before any breath into the next phrase, so a breath is never split),
  with 15 ms fades on both sides (after the last phrase: at its end, i.e. a tail before the loop/next clip).
- The first run keeps the untouched take as voice_raw.mp3 + work/words_raw.json + work/phrases_raw.json; every run
  starts from those, so re-running with other values never stacks pauses. A new TTS take (phrases.json without a
  "pauses" key) replaces the raw copies.
- Only silence is added: the spoken audio is not edited or re-timed. Re-run subs.py, the picture timing and audio.py after.
"""
import json, os, shutil, subprocess, sys
import wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from timing import speech_segments  # noqa: E402

SR = 44100
FILES = (("voice.mp3", "voice_raw.mp3"), ("work/words.json", "work/words_raw.json"), ("work/phrases.json", "work/phrases_raw.json"))


def main():
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(2)
    for f, _ in FILES:
        if not os.path.exists(f): sys.exit(f"missing {f}: run from a video folder after tts.py / timing.py")
    if "pauses" not in json.load(open("work/phrases.json", encoding="utf-8")):   # a fresh take: it becomes the raw one
        for f, raw in FILES: shutil.copy(f, raw)
    words = json.load(open("work/words_raw.json", encoding="utf-8"))
    ph = json.load(open("work/phrases_raw.json", encoding="utf-8")); P = ph["phrases"]
    if a == ["--list"]:
        for i, p in enumerate(P):
            gap = (P[i + 1]["s"] - p["e"]) if i + 1 < len(P) else 0
            print(f"{p['s']:6.2f} {p['e']:6.2f}  gap {gap:4.2f}  " + (f"@{p['who']}: " if "who" in p else "") + p["text"])
        return
    want = {}
    for x in a:
        if "=" not in x: sys.exit(f"expected \"<phrase>=<seconds>\", got {x!r}")
        t, v = x.rsplit("=", 1); want[t] = float(v)
    os.makedirs("work", exist_ok=True); tmp = "work/_pauses_in.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "voice_raw.mp3", "-ar", str(SR), "-ac", "1", tmp], check=True)
    with wave.open(tmp) as w: x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    rms = lambda t: float(np.sqrt(np.mean(x[int(t * SR):int(t * SR) + SR // 100] ** 2)) + 1e-9)
    cuts = []
    if "^" in want: cuts.append((0.0, want.pop("^")))   # lead-in silence before the first phrase
    for i, p in enumerate(P):
        if p["text"] in want:
            if i + 1 < len(P):
                e, nxt = p["e"], P[i + 1]["s"]
                cand = np.arange(e + 0.02, max(e + 0.03, (e + nxt) / 2), 0.01)
                t = min(cand, key=rms) if len(cand) else (e + nxt) / 2
            else: t = min(p["e"] + 0.2, len(x) / SR)
            cuts.append((round(float(t), 3), want.pop(p["text"])))
    if want: sys.exit(f"no phrase {list(want)} (see --list)")
    out, prev, fd = [], 0, int(0.015 * SR)
    ramp = np.linspace(1, 0, fd, dtype=np.float32)
    for t, add in cuts:
        k = int(t * SR); a_ = x[prev:k].copy(); a_[-fd:] *= ramp[-len(a_[-fd:]):] if len(a_) else 1
        out += [a_, np.zeros(int(add * SR), np.float32)]; prev = k
    z = x[prev:].copy(); z[:fd] *= ramp[::-1][:len(z[:fd])]; out.append(z)
    y = (np.clip(np.concatenate(out), -1, 1) * 32767).astype(np.int16)
    with wave.open(tmp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-c:a", "libmp3lame", "-b:a", "192k", "voice.mp3"], check=True)
    os.remove(tmp)
    sh = lambda t: round(t + sum(d for c, d in cuts if c <= t), 3)
    for w in words: w["s"], w["e"] = sh(w["s"]), sh(w["e"])
    for p in P: p["s"], p["e"] = sh(p["s"]), sh(p["e"])
    segs, D = speech_segments("voice.mp3")
    ph.update(duration=D, frames30=int(round(D * 30)), segments=segs, phrases=P,
              pauses={t: d for t, d in (x.rsplit("=", 1) for x in a)})
    json.dump(words, open("work/words.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    json.dump(ph, open("work/phrases.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"voice.mp3 {D:.2f}s ({ph['frames30']} frames), {len(cuts)} pauses")
    for p in P: print(f"{p['s']:6.2f} {p['e']:6.2f}  f{int(p['s'] * 30):4d}  {p['text']}")


if __name__ == "__main__":
    main()
