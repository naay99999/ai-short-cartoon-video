#!/usr/bin/env python3
"""AI music bed with ElevenLabs Eleven Music (POST /v1/music, instrumental, cleared for commercial use on paid plans).
COSTS CREDITS (more than SFX): only for hero/sponsored shorts, after the user says yes. One take per approved cut.

From a video folder (length = work/phrases.json, the voice):
  $PY $R/kit/sound/music_ai.py "<prompt>" [--len 25.4] [--model music_v1] [--out music.wav] [--dry]
  $PY $R/kit/sound/music_ai.py --plan work/music_plan.json [--out music.wav] [--dry]     # sections timed to the cues
  $PY $R/kit/sound/music_ai.py --from work/music_ai.mp3 [--out music.wav]                # re-fit a saved take (free)

- The raw take is kept in work/music_ai.mp3 (+ work/music_ai.json: prompt, model, date) and then fitted to the
  picture length (trim with a fade or pad with silence) -> music.wav at 48 kHz mono. Re-fitting never re-generates.
- Prompt in English, describe genre, instruments, mood, tempo, and "no vocals". Hard stops/hits in the picture are
  done afterwards in audio.py (soundkit.hard_stop / place a library sting), never by asking the model.
- --plan JSON = the API's composition_plan, e.g. music_v1:
  {"positive_global_styles": ["playful pizzicato", "light percussion", "instrumental"],
   "negative_global_styles": ["vocals"],
   "sections": [{"section_name": "question", "positive_local_styles": ["sparse, curious"], "negative_local_styles": [],
                 "duration_ms": 4000, "lines": []}, ...]}   (section durations 3000-120000 ms; sum = the length)
--save <name> also copies the take to sounds/music/<name>/ with its meta, to reuse on other shorts.
"""
import argparse, datetime, json, os, shutil, sys, urllib.request
from urllib.error import HTTPError

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import soundkit as sk  # noqa: E402


def compose(body):
    key = sk.env_key("ELEVENLABS_API_KEY")
    if not key: sys.exit("ELEVENLABS_API_KEY missing in .env (ask the user to add it)")
    req = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", data=json.dumps(body).encode(),
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    try:
        return urllib.request.urlopen(req, timeout=600).read()
    except HTTPError as e:
        sys.exit(f"ElevenLabs music error {e.code}: {e.read()[:400].decode(errors='replace')}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("prompt", nargs="?"); ap.add_argument("--plan"); ap.add_argument("--from", dest="src")
    ap.add_argument("--len", type=float); ap.add_argument("--model", default="music_v1")
    ap.add_argument("--out", default="music.wav"); ap.add_argument("--save"); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    length = a.len or sk.DUR
    raw = os.path.join("work", "music_ai.mp3")
    if a.src:
        raw = a.src
    else:
        if not (a.prompt or a.plan): ap.error("a prompt, --plan or --from is needed")
        if a.plan:
            body = {"composition_plan": json.load(open(a.plan, encoding="utf-8")), "model_id": a.model}
            secs = sum(s.get("duration_ms", 0) for s in body["composition_plan"].get("sections", [])) / 1000 or length
        else:
            ms = int(max(3000, min(600000, round((length + 0.5) * 1000))))
            body = {"prompt": a.prompt, "music_length_ms": ms, "model_id": a.model, "force_instrumental": True}
            secs = ms / 1000
        print(f"{'DRY ' if a.dry else ''}eleven music: {a.model}, {secs:.1f} s, {'plan ' + a.plan if a.plan else repr(a.prompt)}")
        if a.dry: return
        os.makedirs("work", exist_ok=True)
        if os.path.exists(raw):  # keep the previous take
            k = 1
            while os.path.exists(os.path.join("work", f"music_ai.{k}.mp3")): k += 1
            os.rename(raw, os.path.join("work", f"music_ai.{k}.mp3"))
        open(raw, "wb").write(compose(body))
        json.dump({"prompt": a.prompt, "plan": a.plan, "model": a.model, "seconds": secs, "source": "elevenlabs-music",
                   "license": "ElevenLabs generated (account terms)", "created": datetime.date.today().isoformat()},
                  open(os.path.join("work", "music_ai.json"), "w"), indent=1)
    x = sk.load(raw)
    n = int(round(length * sk.SR))
    y = sk.fit(x, n, fade=1.0)
    sk.write(a.out, y)
    print(f"take {len(x) / sk.SR:.2f} s -> fitted {length:.2f} s -> {a.out}")
    if a.save:
        d = os.path.join(sk.LIB, "music", a.save); os.makedirs(d, exist_ok=True)
        shutil.copy(raw, os.path.join(d, a.save + ".mp3"))
        meta = os.path.join("work", "music_ai.json")
        if os.path.exists(meta): shutil.copy(meta, os.path.join(d, "meta.json"))
        print("saved", os.path.relpath(d, sk.ROOT))


if __name__ == "__main__":
    main()
