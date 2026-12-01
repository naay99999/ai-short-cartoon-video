#!/usr/bin/env python3
"""Burned-in subtitles synced to the voice: work/words.json -> work/subs.mov (transparent), overlaid by finish.sh.

From a video folder, e.g. accounts/<account>/<slug>/ (R=$(git rev-parse --show-toplevel), PY=$R/.venv/bin/python, K=$R/kit/tools):
  $PY $K/subs.py --preset karaoke [--font "Kanit Black"] [--font-dir ~/my-fonts] [--size 1.1] [--y 1180]
                 [--color #FFFFFF] [--hl #FFE14D] [--words 3] [--box dark|light] [--fps N]
  $PY $K/subs.py                    re-run with the settings saved in work/subs.json
  $PY $K/subs.py --preview          every preset on this project's frames -> stills/subs_presets.jpg
  $PY $K/subs.py --list-fonts [--thai]
  $PY $K/subs.py --off              remove work/subs.mov (finish.sh then encodes without subtitles)
  --skip-who friend,mother          leave those speakers' lines out (tts.py "who"; e.g. a speech bubble shows them)
  --y-at 0-5.2:880                  cues starting in 0-5.2 s sit at y 880 (e.g. a hook close-up where y would cover a face)
  --mute-at 61.0-66.4               drop the cues starting in that range (a chat bubble or card already shows those words;
                                    repeatable, '' clears; kept in work/subs.json). Find them with kit/tools/subdup.mjs
  --cues                            print the cues as JSON [[start, end, text], ...] with the saved settings, write nothing
Presets: kit/subs/presets/*.json (karaoke, pop, boxed, minimal, outline). Sizes and y are at 1080x1920 and scale."""
import argparse
import glob
import json
import math
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from subs import fonts, layout, render  # noqa: E402  (kit/subs, not this file)

OVERRIDES = ("font", "size", "y", "y_at", "color", "hl", "words", "box", "gap")
SKIP = ()   # speakers left out of the subtitles (--skip-who, saved in work/subs.json)
MUTE = []   # [[from, to], ...] s: cues starting in a range are left out (--mute-at, saved in work/subs.json)


def die(msg):
    print(f"subs: {msg}", file=sys.stderr)
    sys.exit(1)


def frame_files(P):
    return sorted(glob.glob(os.path.join(P, "frames", "f*.png")) + glob.glob(os.path.join(P, "frames", "f*.jpg")))


def project_video(P, fps_arg):
    """(width, height, fps, n_frames) of the project's video."""
    if fps_arg:
        fps = int(fps_arg)
    elif os.path.exists(os.path.join(P, "piece.json")):
        fps = int(json.load(open(os.path.join(P, "piece.json"), encoding="utf-8")).get("format", {}).get("fps", 24))
    else:
        fps = 30
    ff = frame_files(P)
    if ff:
        from PIL import Image
        w, h = Image.open(ff[0]).size
        return w, h, fps, len(ff)
    ph = os.path.join(P, "work", "phrases.json")
    if not os.path.exists(ph):
        die("no frames/ and no work/phrases.json: cannot tell the video length (run stage 4 first)")
    return 1080, 1920, fps, math.ceil(json.load(open(ph))["duration"] * fps - 1e-6)


def load_cues(P, preset):
    wp = os.path.join(P, "work", "words.json")
    if not os.path.exists(wp):
        die("no work/words.json: make the voice and its timings first (stage 4)")
    words = layout.load_words(wp, SKIP)
    if not words:
        die("work/words.json has no words")
    thai = layout.is_thai("".join(w.text for w in words))
    words = layout.split_thai(words)
    cues = layout.build_cues(words, preset["mode"], preset["words"], preset["max_chars"], preset["max_lines"], preset.get("gap", 0.4))
    return [c for c in cues if not any(a <= c.s < b for a, b in MUTE)], thai


def make_renderer(P, preset, w, h, fps, font_dir):
    cues, thai = load_cues(P, preset)
    try:
        return render.Renderer(preset, cues, thai, w, h, fps, font_dir)
    except fonts.FontError as e:
        die(str(e))


def encode(r, w, h, fps, n, out_path):
    tmp = out_path + ".part.mov"
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", str(fps),
           "-i", "-", "-c:v", "png", "-pix_fmt", "rgba", tmp]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    blank = bytes(w * h * 4)
    last_key, last = object(), None
    try:
        for i in range(n):
            k = r.state_key(i)
            if k != last_key:
                im = r.frame(i)
                last, last_key = (blank if im is None else im.tobytes()), k
            p.stdin.write(last)
        p.stdin.close()
    except BrokenPipeError:
        pass
    err = p.stderr.read().decode(errors="replace")
    if p.wait() != 0:
        if os.path.exists(tmp): os.remove(tmp)
        die("ffmpeg failed:\n" + "\n".join(err.strip().splitlines()[-20:]))
    os.replace(tmp, out_path)


def preview(P, a, font_dir):
    from PIL import Image, ImageDraw
    w, h, fps, n = project_video(P, a.fps)
    ff = frame_files(P)
    tiles = []
    for name in render.preset_names():
        pr = render.load_preset(name, overrides_from(a))
        r = make_renderer(P, pr, w, h, fps, font_dir)
        c = max(r.cues, key=lambda c: (min(c.e, c.words[-1].e) - c.s, len(c.words)))
        k = math.floor((c.s + min(c.e, c.words[-1].e)) / 2 * fps)
        k = min(k, n - 1)
        bg = (Image.open(ff[k]) if k < len(ff) else Image.new("RGB", (w, h), (128, 128, 128))).convert("RGBA")
        im = r.frame(k)
        if im is not None: bg.alpha_composite(im)
        t = bg.convert("RGB").resize((int(w * 0.33), int(h * 0.33)))
        d = ImageDraw.Draw(t)
        d.rectangle([0, 0, t.width, 34], fill=(0, 0, 0))
        d.text((10, 6), f"{name}  ({r.font.name})", fill=(255, 255, 255), font_size=22)
        tiles.append(t)
        for wmsg in r.warnings: print(f"  {name}: {wmsg}")
    sheet = Image.new("RGB", (sum(t.width for t in tiles), tiles[0].height))
    x = 0
    for t in tiles:
        sheet.paste(t, (x, 0)); x += t.width
    os.makedirs(os.path.join(P, "stills"), exist_ok=True)
    out = os.path.join(P, "stills", "subs_presets.jpg")
    sheet.save(out, quality=88)
    print(f"preview: {out}")


def overrides_from(a):
    return {k: getattr(a, k) for k in OVERRIDES if getattr(a, k) is not None}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--preset"); ap.add_argument("--font"); ap.add_argument("--font-dir")
    ap.add_argument("--size", type=float); ap.add_argument("--y", type=int); ap.add_argument("--color")
    ap.add_argument("--hl"); ap.add_argument("--words", type=int); ap.add_argument("--box", choices=["dark", "light"])
    ap.add_argument("--gap", type=float, help="a silence this long (s) always starts a new cue (default 0.4)")
    ap.add_argument("--fps", type=int); ap.add_argument("--project", default=".")
    ap.add_argument("--list-fonts", action="store_true"); ap.add_argument("--thai", action="store_true")
    ap.add_argument("--preview", action="store_true"); ap.add_argument("--off", action="store_true")
    ap.add_argument("--y-at", dest="y_at", action="append", metavar="FROM-TO:Y",
                    help="cues starting between FROM and TO seconds sit at Y instead (repeatable; '' clears); kept in work/subs.json")
    ap.add_argument("--skip-who", help="comma-separated speakers to leave out ('' = none); kept in work/subs.json")
    ap.add_argument("--mute-at", dest="mute_at", action="append", metavar="FROM-TO",
                    help="leave out the cues starting between FROM and TO seconds (repeatable; '' clears); kept in work/subs.json")
    ap.add_argument("--cues", action="store_true", help="print the cues as JSON and exit")
    a = ap.parse_args()
    global SKIP, MUTE
    P = os.path.abspath(a.project)
    font_dir = os.path.expanduser(a.font_dir) if a.font_dir else None

    if a.list_fonts:
        for f in fonts.list_fonts(font_dir):
            if a.thai and not f.thai: continue
            print(f"{f.name:40s} {'TH' if f.thai else '  '}  {f.path}" + (f" #{f.index}" if f.index else ""))
        return
    mov, cfg_path = os.path.join(P, "work", "subs.mov"), os.path.join(P, "work", "subs.json")
    if a.off:
        if os.path.exists(mov): os.remove(mov); print("removed work/subs.mov (finish.sh will encode without subtitles)")
        else: print("no work/subs.mov")
        return
    if a.preview:
        try:
            preview(P, a, font_dir)
        except ValueError as e:
            die(str(e))
        return

    cfg = json.load(open(cfg_path)) if os.path.exists(cfg_path) else {}
    SKIP = tuple(x for x in (a.skip_who if a.skip_who is not None else ",".join(cfg.get("skip_who", []))).split(",") if x.strip())
    if a.mute_at is not None:
        try:
            MUTE = [[float(r.split("-")[0]), float(r.split("-")[1])] for r in a.mute_at if r.strip()]
        except (IndexError, ValueError):
            die("--mute-at takes FROM-TO in seconds, e.g. --mute-at 61.0-66.4")
    else:
        MUTE = cfg.get("mute_at", [])
    if SKIP and not a.cues: print(f"skipping speakers: {', '.join(SKIP)}")
    if MUTE and not a.cues: print("muted ranges: " + ", ".join(f"{x:g}-{y:g} s" for x, y in MUTE))
    name = a.preset or cfg.get("preset")
    if not name:
        die("no --preset and no work/subs.json (presets: " + ", ".join(render.preset_names()) + ")")
    if a.y_at is not None:
        try:
            a.y_at = [[float(r.split(":")[0].split("-")[0]), float(r.split(":")[0].split("-")[1]), int(r.split(":")[1])] for r in a.y_at if r.strip()]
        except (IndexError, ValueError):
            die("--y-at takes FROM-TO:Y in seconds and pixels, e.g. --y-at 0-5.2:880")
    ov = {**(cfg.get("overrides", {}) if not a.preset or a.preset == cfg.get("preset") else {}), **overrides_from(a)}
    if not ov.get("y_at"): ov.pop("y_at", None)
    font_dir = font_dir or cfg.get("font_dir")
    try:
        pr = render.load_preset(name, ov)
    except ValueError as e:
        die(str(e))
    if a.cues:
        cues, _ = load_cues(P, pr)
        print(json.dumps([[round(c.s, 3), round(c.e, 3), "".join(w.text for w in c.words)] for c in cues], ensure_ascii=False))
        return
    t0 = time.time()
    w, h, fps, n = project_video(P, a.fps)
    r = make_renderer(P, pr, w, h, fps, font_dir)
    print(f"preset: {name}  font: {r.font.name} ({r.font.path})  cues: {len(r.cues)}  {w}x{h} {fps}fps {n} frames")
    for msg in r.warnings: print(f"warning: {msg}")
    encode(r, w, h, fps, n, mov)
    json.dump({"preset": name, "overrides": ov, "font_dir": font_dir, "font_path": r.font.path,
               "font_index": r.font.index, "fps": fps, "width": w, "height": h, "frames": n, "skip_who": list(SKIP), "mute_at": MUTE},
              open(cfg_path, "w"), indent=1, ensure_ascii=False)
    print(f"wrote work/subs.mov in {time.time() - t0:.1f}s; next: bash $R/kit/tools/finish.sh \"<Title>\"")


if __name__ == "__main__":
    main()
