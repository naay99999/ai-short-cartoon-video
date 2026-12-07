#!/usr/bin/env python3
"""Which stage is a short at? Reads only the files in its video folder (no API calls, no renders).

Video folders: accounts/<account>/<slug>/ (one per video), its language variants accounts/<account>/<slug>/lang/<xx>/,
and tests in _sandbox/<slug>/. Each keeps versions/vN.mp4 (finish.sh) and VIDEO.md (Status / Current / Posted / Versions).

Usage (from the repo root):
  .venv/bin/python kit/ops/status.py <video>    one video: a check per line, then NEXT: <stage file>
        <video> = <account>/<slug>, <account>/<slug>/lang/en, _sandbox/<slug>, a path, or a bare <slug> if unique
  .venv/bin/python kit/ops/status.py --all      every account and video, one line each (VIDEO.md status + pipeline stage)
  add --json to either form for machine output: {path, title, status, current, stage, done, next, checks[{ok, label}]}

The first unmet check decides the stage. Stage files live in .claude/skills/cartoon-produce/stages/.
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STAGES = ".claude/skills/cartoon-produce/stages/"


def mtime(p):
    return os.path.getmtime(p) if os.path.exists(p) else 0


def wants_subs(j):
    p = j("SCRIPT.md")
    m = os.path.exists(p) and re.search(r"^\s*\**subs\**\s*:\s*\**\s*(\S*)", open(p, encoding="utf-8").read(), re.I | re.M)
    return bool(m) and m.group(1).strip("*").lower() not in ("", "none", "off", "no", "-")


def subs_checks(j, next_file):
    """Only when SCRIPT.md has a `Subs:` line: work/subs.mov exists and is newer than the voice timing."""
    if not wants_subs(j):
        return
    m = j("work", "subs.mov")
    yield os.path.exists(m) and mtime(m) >= mtime(j("work", "words.json")), \
        "work/subs.mov newer than the voice timing (subs.py)", "subs (subs.py, then finish.sh)", next_file


def subs_mtime(j):
    return mtime(j("work", "subs.mov")) if wants_subs(j) else 0


MARKERS = ("SCRIPT.md", "VIDEO.md", "piece.json", "web")


def is_video(d):
    return os.path.isdir(d) and any(os.path.exists(os.path.join(d, m)) for m in MARKERS)


def videos():
    """Every video folder: accounts/*/*, their lang/* variants, and _sandbox/*."""
    out = []
    for d in sorted(glob.glob(os.path.join(ROOT, "accounts", "*", "*", ""))) + sorted(glob.glob(os.path.join(ROOT, "_sandbox", "*", ""))):
        d = d.rstrip(os.sep)
        if is_video(d):
            out.append(d)
            out += [x.rstrip(os.sep) for x in sorted(glob.glob(os.path.join(d, "lang", "*", ""))) if is_video(x.rstrip(os.sep))]
    return out


def resolve(name):
    """A video folder from <account>/<slug>[/lang/xx], _sandbox/<slug>, a path, or a unique bare slug."""
    for c in (name, os.path.join(ROOT, name), os.path.join(ROOT, "accounts", name)):
        if is_video(c): return os.path.abspath(c)
    hits = [v for v in videos() if os.path.basename(v) == name and os.sep + "lang" + os.sep not in v]
    if len(hits) == 1: return hits[0]
    sys.exit(f"no single video folder for {name!r}" + (f": {[rel(h) for h in hits]}" if hits else " (see status.py --all)"))


def rel(P):
    return os.path.relpath(P, ROOT)


def latest_version(P):
    vs = glob.glob(os.path.join(P, "versions", "v*.mp4"))
    vs = [v for v in vs if re.fullmatch(r"v\d+\.mp4", os.path.basename(v))]
    return max(vs, key=lambda v: int(os.path.basename(v)[1:-4])) if vs else None


def video_meta(P):
    p = os.path.join(P, "VIDEO.md")
    s = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    g = lambda k: (re.search(rf"(?m)^{k}:\s*(.*)$", s) or [None, "-"])[1].strip()
    return g("Status"), g("Current")


def checks(P):
    """Yield (ok, label, stage, next_file) in workflow order."""
    j = lambda *a: os.path.join(P, *a)
    yield os.path.isdir(P), "project folder exists", "1 intake (new short)", "1-intake.md"
    sm = open(j("SCRIPT.md"), encoding="utf-8").read() if os.path.exists(j("SCRIPT.md")) else ""
    approved = bool(re.search(r"status\s*:\s*\**\s*approved", sm, re.I))
    yield approved, "SCRIPT.md says Status: approved", "3 script (write it, or wait for the user's approval)", "3-script.md"
    ph = j("work", "phrases.json")
    yield os.path.exists(j("voice.mp3")) and os.path.exists(ph), "voice.mp3 + work/phrases.json", "4 voice", "4-voice.md"
    if os.path.exists(j("piece.json")):   # a 2D piece (kit/animate): one stage file covers build, look, sound, render
        yield from checks_2d(P, j, ph); return
    total = json.load(open(ph))["frames30"] if os.path.exists(ph) else 0
    yield os.path.exists(j("work", "PLAN.md")), "work/PLAN.md (shot plan)", "5.1 shot plan", "5-build.md"
    story = open(j("web", "story.js"), encoding="utf-8").read(2000) if os.path.exists(j("web", "story.js")) else ""
    template = "TOTAL = 592" in story or "Soldier" in story or "@starter" in story or not story
    yield not template, "web/story.js rewritten (not the soldier template)", "5.2 story / 5.3 world / 5.4 cast", "5-build.md"
    yield bool(glob.glob(j("stills", "sheet_*.jpg"))), "stills/sheet_*.jpg (look check)", "5.6 look check", "5-build.md"
    fresh = min(mtime(j("music.wav")), mtime(j("sfx.wav"))) >= mtime(ph)
    yield os.path.exists(j("mix_raw.wav")) and fresh, "music.wav + sfx.wav + mix_raw.wav, newer than the voice", "6 sound", "6-sound.md"
    frames = sorted(glob.glob(j("frames", "f*.jpg")))
    yield total > 0 and len(frames) >= total, f"frames/ complete ({len(frames)}/{total})", "7 render (use RESUME=1)", "7-render.md"
    yield from subs_checks(j, "7-render.md")
    out = latest_version(P)
    newest = max([mtime(x) for x in frames] + [mtime(j("mix_raw.wav")), subs_mtime(j)])
    yield bool(out) and mtime(out) >= newest, "latest versions/vN.mp4 newer than frames, mix and subs", "7 finish (finish.sh)", "7-render.md"


def checks_2d(P, j, ph):
    S = "5-build-2d.md"
    fps = json.load(open(j("piece.json"), encoding="utf-8")).get("format", {}).get("fps", 24)
    total = round(json.load(open(ph))["duration"] * fps) if os.path.exists(ph) else 0
    yield os.path.exists(j("work", "PLAN.md")), "work/PLAN.md (beat plan)", "2D 1 beat plan", S
    yield os.path.exists(j("voice.json")) and mtime(j("voice.json")) >= mtime(ph), "voice.json from the voice (animate_voice.py)", "2D 2 voice bridge", S
    head = open(j("src", "head.html"), encoding="utf-8").read() if os.path.exists(j("src", "head.html")) else ""
    yield "VOICE" in head and os.path.exists(j("index.html")), "src/ rewritten on the voice + index.html built", "2D 3 build", S
    yield bool(glob.glob(j("stills", "look*.png")) + glob.glob(j("stills", "board*.png"))), "stills/look*.png or board*.png (look check)", "2D 4 look check", S
    frames = sorted(glob.glob(j("frames", "f*.png")))
    yield total > 0 and len(frames) >= total, f"frames/ complete ({len(frames)}/{total})", "2D 5 export", S
    yield os.path.exists(j("mix_raw.wav")) and mtime(j("mix_raw.wav")) >= mtime(j("renders", "stem-music.wav")) > 0, \
        "mix_raw.wav from the score stems (mix.py)", "2D 6 sound", S
    yield from subs_checks(j, S)
    out = latest_version(P)
    newest = max([mtime(x) for x in frames] + [mtime(j("mix_raw.wav")), subs_mtime(j)])
    yield bool(out) and mtime(out) >= newest, "latest versions/vN.mp4 newer than frames, mix and subs", "2D 7 finish (FPS=%d finish.sh)" % fps, S


def title(P):
    p = os.path.join(P, "SCRIPT.md")
    s = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    m = re.search(r"^\s*\**title\**\s*:\s*(.+)$", s, re.I | re.M) or re.search(r"^#\s+(.+)$", s, re.M)
    if m: return m.group(1).strip()
    old = sorted(glob.glob(os.path.join(P, "out", "*.mp4")), key=os.path.getmtime)
    return os.path.splitext(os.path.basename(old[-1]))[0] if old else os.path.basename(P)  # reuse the title of the last finish


def result(P):
    """The pipeline result as a dict, plus the text lines `status.py <video>` prints."""
    st, cur = video_meta(P)
    r = {"path": rel(P), "title": title(P), "status": st, "current": cur, "stage": "", "done": False, "next": None, "checks": []}
    lines = [f"VIDEO: {rel(P)}  (VIDEO.md Status: {st}, Current: {cur})", f"TITLE: {r['title']}"]

    def end(stage, nxt, *more):
        r["stage"], r["next"], r["done"] = stage, nxt, stage.startswith("done")
        lines.extend(more)
        return r, lines

    ex = os.path.join(ROOT, "kit", "example", "soldier", "story.js")
    if os.path.exists(os.path.join(P, "web", "story.js")) and not os.path.exists(os.path.join(P, "SCRIPT.md")) \
            and open(os.path.join(P, "web", "story.js"), "rb").read() == open(ex, "rb").read():
        return end("picture test", "7-render.md",
                   f"STAGE: picture test (untouched copy of the soldier example, no script)\nNEXT: {STAGES}7-render.md to re-render it; "
                   f"{STAGES}3-script.md to turn it into a real short")
    last = latest_version(P)
    frames = glob.glob(os.path.join(P, "frames", "f*"))
    cleared = (st.split() or [""])[0].lower() in ("approved", "posted", "shelved")   # storage.py clean leaves this state
    if (st.lower() in ("approved", "posted") or (cleared and not frames)) and last:
        if not frames:
            return end("done (cleared)", None,
                       f"STAGE: done ({rel(last)}; work files cleared after approval)\n"
                       f"NEXT: for a change, re-render frames first (7-render.md), then the stage the change touches")
        work = [os.path.join(P, x) for x in ("mix_raw.wav", "voice.mp3", os.path.join("work", "subs.mov"))]
        if mtime(last) >= max([mtime(x) for x in frames + work]):
            return end("done", None, f"STAGE: done ({rel(last)} is newer than every work file)\nNEXT: offer tweaks; re-run only the stage a change touches")
    for ok, label, stage, nxt in checks(P):
        r["checks"].append({"ok": bool(ok), "label": label})
        lines.append(("✓ " if ok else "✗ ") + label)
        if not ok:
            return end(stage, nxt, f"STAGE: {stage}\nNEXT: {STAGES}{nxt}")
    return end("done", None, f"STAGE: done ({rel(latest_version(P))})\nNEXT: offer tweaks; re-run only the stage a change touches; "
               "approved -> fill publish/ and set VIDEO.md Status")


def status(P, verbose=True):
    r, lines = result(P)
    if verbose:
        print("\n".join(lines))
    return r["stage"]


if __name__ == "__main__":
    a = sys.argv[1:]
    as_json = "--json" in a
    a = [x for x in a if x != "--json"]
    if not a: print(__doc__); sys.exit(2)
    if a[0] == "--all":
        if as_json:
            print(json.dumps([result(P)[0] for P in videos()], ensure_ascii=False))
        else:
            print(f"{'video':44s} {'status':10s} {'current':8s} pipeline")
            for P in videos():
                st, cur = video_meta(P); print(f"{rel(P):44s} {st:10s} {cur:8s} {status(P, False)}")
    elif as_json:
        print(json.dumps(result(resolve(a[0]))[0], ensure_ascii=False))
    else:
        status(resolve(a[0]))
