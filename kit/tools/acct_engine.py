#!/usr/bin/env python3
"""One shared 3D engine per account instead of a drifting copy in every video.

The account engine is accounts/<account>/sets/ (main.js, paint.js, hud.js, the set files) + cast/cast.js, plus the kit's
motion.js, warp.js and roman.js. A video in production LINKS to it (web/<file> are symlinks), so a fix made for one
video reaches the next. When a video is posted it is FROZEN (the symlinks become plain copies), so later engine changes
never alter a posted video. Videos made before 2026-11-25 are LEGACY (their own edited copies): leave them as they are.

Usage (from the repo root, PY=.venv/bin/python):
    $PY kit/tools/acct_engine.py link   <account>/<slug> [--force]   after setup.sh (setup.sh does it for accounts with sets/main.js)
    $PY kit/tools/acct_engine.py freeze <account>/<slug>              when the video is approved for posting
    $PY kit/tools/acct_engine.py toon   <account>/<slug>              rebuild web/toon.js (render.mjs does it for linked videos)
    $PY kit/tools/acct_engine.py status <account> [--json]            linked / frozen / legacy per video, broken links, local edits
    $PY kit/tools/acct_engine.py diff   <account>/<slug>              a legacy/frozen video's files vs the current engine

Story-only files stay real files in web/: story.js, storyWarp.js, label.png, lib/, toonbase.js, toon.js, index.html.
A file the story needs to change for one video: don't edit the symlink (it edits the shared engine); either change the
engine for everyone, or `rm web/x.js && cp ../sets/x.js web/x.js` and say why in work/PLAN.md (status shows it as local).
"""
import argparse, datetime as dt, filecmp, glob, json, os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
KIT_FILES = ("motion.js", "warp.js", "roman.js")
NOT_ENGINE = {"tour.story.js"}
MARKER = "ENGINE"  # web/ENGINE: "linked <date>" or "frozen <date> <git rev>"


def engine_files(account, root=None):
    """{web file name: absolute source path} of the account engine."""
    root = root or ROOT
    sets = os.path.join(root, "accounts", account, "sets")
    if not os.path.exists(os.path.join(sets, "main.js")):
        sys.exit(f"accounts/{account}/sets/main.js missing: this account has no shared engine")
    out = {os.path.basename(p): p for p in sorted(glob.glob(os.path.join(sets, "*.js")))
           if os.path.basename(p) not in NOT_ENGINE}
    cast = os.path.join(root, "accounts", account, "cast", "cast.js")
    if os.path.exists(cast):
        out["cast.js"] = cast
    for f in KIT_FILES:
        out.setdefault(f, os.path.join(root, "kit", "engine", f))
    return out


def video_dir(video, root=None):
    account, _, slug = video.partition("/")
    if not slug:
        sys.exit("give <account>/<slug>")
    d = os.path.join(root or ROOT, "accounts", account, slug)
    if not os.path.isdir(os.path.join(d, "web")):
        sys.exit(f"{d}/web missing (run kit/tools/setup.sh first)")
    return account, d


def marker(web):
    p = os.path.join(web, MARKER)
    return open(p, encoding="utf-8").read().strip() if os.path.exists(p) else ""


def write_marker(web, text):
    with open(os.path.join(web, MARKER), "w", encoding="utf-8") as f:
        f.write(text + "\n")


def build_toon(web):
    parts = [os.path.join(web, n) for n in ("toonbase.js", "roman.js", "cast.js")]
    if not all(os.path.exists(p) for p in parts):
        return False
    tmp = os.path.join(web, "toon.js.tmp")
    with open(tmp, "wb") as o:
        for p in parts:
            with open(p, "rb") as f:
                o.write(f.read())
    os.replace(tmp, os.path.join(web, "toon.js"))
    return True


def kit_engine_copy(name, root=None):
    return os.path.join(root or ROOT, "kit", "engine", name)


def cmd_link(a, root=None):
    account, d = video_dir(a.video, root)
    web = os.path.join(d, "web")
    m = marker(web)
    if m.startswith("frozen") and not a.force:
        sys.exit(f"{a.video} is frozen ({m}); --force to link it again (its frames will then follow the engine)")
    files = engine_files(account, root)
    local = os.path.join(web, "_local")
    kept, linked = [], []
    for name, src in files.items():
        dst = os.path.join(web, name)
        if os.path.islink(dst):
            os.remove(dst)
        elif os.path.exists(dst):
            # a starter copy from setup.sh (identical to kit/engine or to the engine file) is replaced silently;
            # anything else is a local edit: kept in web/_local/ so nothing is lost
            starter = filecmp.cmp(dst, src, shallow=False) or (
                os.path.exists(kit_engine_copy(name, root)) and filecmp.cmp(dst, kit_engine_copy(name, root), shallow=False))
            if not starter:
                if not a.force:
                    kept.append(name)
                    continue
                os.makedirs(local, exist_ok=True)
                shutil.move(dst, os.path.join(local, name))
            else:
                os.remove(dst)
        os.symlink(os.path.relpath(src, web), dst)
        linked.append(name)
    build_toon(web)
    write_marker(web, f"linked {dt.date.today().isoformat()}")
    print(f"linked {a.video}: {len(linked)} engine files")
    if kept:
        print(f"kept as local copies (they differ from the engine; --force moves them to web/_local/ and links): {', '.join(kept)}")


def git_rev(root=None):
    try:
        return subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=root or ROOT, capture_output=True,
                              text=True, timeout=10).stdout.strip() or "?"
    except (OSError, subprocess.SubprocessError):
        return "?"


def cmd_freeze(a, root=None):
    _, d = video_dir(a.video, root)
    web = os.path.join(d, "web")
    n = 0
    for p in sorted(glob.glob(os.path.join(web, "*"))):
        if os.path.islink(p):
            src = os.path.realpath(p)
            if not os.path.exists(src):
                sys.exit(f"broken link {p} -> {os.readlink(p)}: fix it before freezing")
            os.remove(p)
            shutil.copy2(src, p)
            n += 1
    build_toon(web)
    write_marker(web, f"frozen {dt.date.today().isoformat()} {git_rev(root)}")
    print(f"frozen {a.video}: {n} engine files copied into web/ (engine at git {git_rev(root)})")


def cmd_toon(a, root=None):
    _, d = video_dir(a.video, root)
    print("toon.js rebuilt" if build_toon(os.path.join(d, "web")) else "toonbase.js / roman.js / cast.js missing")


def video_state(account, d, files):
    web = os.path.join(d, "web")
    links = [p for p in glob.glob(os.path.join(web, "*")) if os.path.islink(p)]
    broken = [os.path.basename(p) for p in links if not os.path.exists(p)]
    m = marker(web)
    mode = "linked" if links else ("frozen" if m.startswith("frozen") else "legacy")
    local = [n for n in files if os.path.exists(os.path.join(web, n)) and not os.path.islink(os.path.join(web, n))] \
        if mode == "linked" else []
    vm = os.path.join(d, "VIDEO.md")
    status = ""
    if os.path.exists(vm):
        s = re.search(r"^Status:\s*(\S+)", open(vm, encoding="utf-8").read(), re.M)
        status = s.group(1) if s else ""
    warn = []
    if broken:
        warn.append("broken links: " + ", ".join(broken))
    if mode == "linked" and status == "posted":
        warn.append("posted but still linked: run freeze")
    return {"slug": os.path.basename(d), "status": status, "mode": mode, "marker": m, "links": len(links),
            "local": local, "warnings": warn}


def cmd_status(a, root=None):
    files = engine_files(a.account, root)
    out = []
    for d in sorted(glob.glob(os.path.join(root or ROOT, "accounts", a.account, "*", ""))):
        d = d.rstrip(os.sep)
        if os.path.isdir(os.path.join(d, "web")):
            out.append(video_state(a.account, d, files))
    if a.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return
    for v in out:
        extra = (f"  local: {', '.join(v['local'])}" if v["local"] else "") + \
                ("  !! " + "; ".join(v["warnings"]) if v["warnings"] else "")
        print(f"{v['slug']:20} {v['status']:9} {v['mode']:7} {v['marker']}{extra}")


def cmd_diff(a, root=None):
    account, d = video_dir(a.video, root)
    web = os.path.join(d, "web")
    for name, src in engine_files(account, root).items():
        p = os.path.join(web, name)
        if not os.path.exists(p):
            continue
        if os.path.islink(p):
            print(f"{name:14} linked")
            continue
        if filecmp.cmp(p, src, shallow=False):
            print(f"{name:14} same as the engine")
            continue
        r = subprocess.run(["diff", src, p], capture_output=True, text=True)
        n = sum(1 for line in r.stdout.splitlines() if line[:1] in "<>")
        print(f"{name:14} {n} lines differ (diff {os.path.relpath(src, root or ROOT)} {os.path.relpath(p, root or ROOT)})")


def main(argv=None, root=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("link"); p.add_argument("video"); p.add_argument("--force", action="store_true")
    for n in ("freeze", "toon", "diff"):
        sub.add_parser(n).add_argument("video")
    s = sub.add_parser("status"); s.add_argument("account"); s.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    {"link": cmd_link, "freeze": cmd_freeze, "toon": cmd_toon, "status": cmd_status, "diff": cmd_diff}[a.cmd](a, root)


if __name__ == "__main__":
    main()
