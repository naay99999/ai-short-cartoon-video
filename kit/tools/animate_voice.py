#!/usr/bin/env python3
"""Bridge our voice (tts.py / timing.py output) into an animate piece's VOICE timing.

Usage (from a video folder (accounts/<account>/<slug>/)):
  $R/.venv/bin/python $R/kit/tools/animate_voice.py [--gap 0.25]

Reads  voice.mp3, work/words.json ([{w, s, e}], Paxa word spans or ElevenLabs words), work/phrases.json (duration)
Writes voice/voice.wav (48 kHz mono, the voice as is: never re-timed) and voice.json in the format
       kit/animate/tools/build.mjs injects as VOICE:
       { duration, lead, tail, lines: [ { id, text, t0, t1, words: [ { w, t0, t1 } ] } ] }

Lines: the words are grouped into lines at sentence ends (? ! . … ฯลฯ) or wherever the pause before the next word is
longer than --gap * 3. Ids are l1, l2, ... in order; the table printed at the end is the cue sheet for the scenes.
This replaces kit/animate/tools/voice.mjs for our pipeline (one take for the whole script, timings from the TTS),
so no faster-whisper and no per-line takes are needed, and Thai works.
"""
import json, os, re, subprocess, sys

args = sys.argv[1:]
gap = float(args[args.index("--gap") + 1]) if "--gap" in args else 0.25
for f in ("voice.mp3", "work/words.json"):
    if not os.path.exists(f):
        sys.exit(f"missing {f}: run tts.py (or timing.py for an uploaded voice) first, from a video folder (accounts/<account>/<slug>/)")

words = json.load(open("work/words.json", encoding="utf-8"))
dur = None
if os.path.exists("work/phrases.json"):
    dur = json.load(open("work/phrases.json", encoding="utf-8")).get("duration")
if not dur:
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "voice.mp3"],
                               capture_output=True, text=True, check=True).stdout)

END = re.compile(r"[?!.…]+[\"')\]]*$|ฯ$")
lines, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    if nxt is None or END.search(w["w"].strip()) or (nxt["s"] - w["e"]) > gap * 3:
        lines.append(cur)
        cur = []

out = []
for k, L in enumerate(lines, 1):
    text = " ".join(w["w"].strip() for w in L)
    out.append({"id": f"l{k}", "text": text, "t0": round(L[0]["s"], 3), "t1": round(L[-1]["e"], 3),
                "words": [{"w": w["w"].strip(), "t0": round(w["s"], 3), "t1": round(w["e"], 3)} for w in L]})

os.makedirs("voice", exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "voice.mp3", "-ac", "1", "-ar", "48000", "voice/voice.wav"], check=True)
voice = {"duration": round(dur, 3), "lead": out[0]["t0"] if out else 0, "tail": round(dur - out[-1]["t1"], 3) if out else 0,
         "lines": out}
json.dump(voice, open("voice.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"voice.json: {len(out)} lines, {len(words)} words, {dur:.2f}s (voice/voice.wav)")
for L in out:
    print(f"  {L['id']:>4}  {L['t0']:6.2f}-{L['t1']:6.2f}s  {L['text']}")
