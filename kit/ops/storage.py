#!/usr/bin/env python3
"""How much disk do the videos use, and clear the files a posted video can rebuild.

Usage (from the repo root):
  .venv/bin/python kit/ops/storage.py report [<account>|<account>/<slug>] [--json]
        disk free space, then size and reclaimable size per account and per video (biggest first)
  .venv/bin/python kit/ops/storage.py clean <account>|<account>/<slug> [--include shelved] [--yes] [--json]
        clears rebuildable files of videos with Status: posted and a rendered version (--include shelved adds shelved).
        Without --yes it only lists what would go.

Cleared (per video folder and each lang/<xx>/): frames/, stills/, versions/vN.mp4 except the latest and Current:, work/subs.mov,
out/*.mp4 except the newest, mix.wav, stem_*.wav. Everything else stays: voice takes (voice.mp3, work/v*/), scripts, web/, music.wav,
sfx.wav, mix_raw.wav, publish/, *.md, *.json — so a re-render needs no new TTS. Symlinks (the account engine in web/)
are never followed or deleted, and nothing outside the video folder is touched. After a clean, status.py reports
`done (cleared)`.
"""
import argparse, glob, json, os, re, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import status as S  # noqa: E402

ROOT = S.ROOT
AREAS = ("accounts", "archive", "_sandbox")
CLEAR_DIRS = ("frames", "stills")
CLEAR_FILES = ("work/subs.mov", "mix.wav", "stem_*.wav")


def human(n):
    for unit in ("B", "KB", "MB", "GB"):
        if abs(n) < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024


def size_of(path, skip=()):
    """Bytes under path (lstat: symlinks count as the link only, never followed). `skip` = top-level names to leave out."""
    if os.path.islink(path) or not os.path.isdir(path):
        return os.lstat(path).st_size if os.path.lexists(path) else 0
    total = 0
    for dirpath, dirnames, filenames in os.walk(path):
        if dirpath == path:
            dirnames[:] = [d for d in dirnames if d not in skip]
        for name in filenames + [d for d in dirnames if os.path.islink(os.path.join(dirpath, d))]:
            total += os.lstat(os.path.join(dirpath, name)).st_size
    return total


def with_variants(P):
    vs = [x.rstrip(os.sep) for x in sorted(glob.glob(os.path.join(P, "lang", "*", "")))]
    return [P] + [x for x in vs if not os.path.islink(x) and S.is_video(x)]   # a symlinked variant is someone else's folder


def video_dirs(root, scope=None):
    """Video folders (with their lang/* variants) under accounts/, archive/ and _sandbox/, or within one scope."""
    if scope:
        scope = os.path.normpath(scope.strip("/"))
        first = scope.split(os.sep)[0]
        for c in ([os.path.join(root, scope)] if first in AREAS else
                  [os.path.join(root, "accounts", scope), os.path.join(root, "archive", scope)]):
            area = os.path.join(root, first if first in AREAS else os.path.relpath(c, root).split(os.sep)[0])
            if c == area or not inside(area, c):   # the area itself, or `..` / a symlink out of it
                continue
            if S.is_video(c):
                return with_variants(os.path.abspath(c))
            if os.path.isdir(c):
                return [v for d in sorted(glob.glob(os.path.join(c, "*", ""))) if S.is_video(d.rstrip(os.sep))
                        for v in with_variants(d.rstrip(os.sep))]
        sys.exit(f"no account or video folder for {scope!r} under {', '.join(AREAS)}")
    out = []
    for area in AREAS:
        pat = ("*", "") if area == "_sandbox" else ("*", "*", "")
        for d in sorted(glob.glob(os.path.join(root, area, *pat))):
            if S.is_video(d.rstrip(os.sep)):
                out += with_variants(d.rstrip(os.sep))
    return out


def inside(P, p):
    return os.path.realpath(p).startswith(os.path.realpath(P) + os.sep)


def reclaimable(P):
    """Absolute paths a clean would delete in one video folder (lang/ variants are separate folders)."""
    cands = [os.path.join(P, d) for d in CLEAR_DIRS]
    keep = {S.latest_version(P), os.path.join(P, "versions", S.video_meta(P)[1] + ".mp4")}   # latest + Current:
    cands += [v for v in glob.glob(os.path.join(P, "versions", "v*.mp4"))
              if re.fullmatch(r"v\d+\.mp4", os.path.basename(v)) and v not in keep]
    outs = sorted((o for o in glob.glob(os.path.join(P, "out", "*.mp4")) if os.path.exists(o)), key=os.path.getmtime)
    cands += outs[:-1]   # the newest out/*.mp4 stays: status.title() reads the title from its name
    for pat in CLEAR_FILES:
        cands += glob.glob(os.path.join(P, pat))
    return sorted(p for p in cands if os.path.lexists(p) and not os.path.islink(p) and inside(P, p))


def eligible(P, include=frozenset()):
    """(ok, status, reason when not ok). Needs a rendered version: status.py then reports `done (cleared)`."""
    st = S.video_meta(P)[0]
    word = st.split()[0].lower() if st.split() else ""
    if not (word == "posted" or word in include):
        return False, st, f"Status: {st} (only posted" + "".join(", " + x for x in sorted(include)) + ")"
    if not S.latest_version(P):
        return False, st, "no versions/vN.mp4 to keep"
    return True, st, None


def account_of(root, P):
    parts = os.path.relpath(P, root).split(os.sep)
    return "_sandbox" if parts[0] == "_sandbox" else (parts[1] if parts[0] == "accounts" else f"archive/{parts[1]}")


def rel(root, p):
    return os.path.relpath(p, root)


# ---------- report ----------
def report_data(root, scope=None):
    du = shutil.disk_usage(root)
    accounts = {}
    for P in video_dirs(root, scope):
        ok, st, _ = eligible(P)
        v = {"path": rel(root, P), "status": st, "size": size_of(P, skip=("lang",)),
             "reclaimable": sum(size_of(p) for p in reclaimable(P)) if ok else 0}
        accounts.setdefault(account_of(root, P), []).append(v)
    out = []
    for name, vs in accounts.items():
        vs.sort(key=lambda v: -v["size"])
        out.append({"account": name, "size": sum(v["size"] for v in vs), "reclaimable": sum(v["reclaimable"] for v in vs), "videos": vs})
    out.sort(key=lambda a: -a["size"])
    return {"disk": {"total": du.total, "used": du.used, "free": du.free}, "accounts": out}


def cmd_report(a, root):
    data = report_data(root, a.scope)
    if a.json:
        return print(json.dumps(data, ensure_ascii=False, indent=1))
    d = data["disk"]
    print(f"DISK: {human(d['free'])} free of {human(d['total'])} ({d['used'] * 100 // max(d['total'], 1)}% used)")
    for acc in data["accounts"]:
        print(f"\n{acc['account']}: {human(acc['size'])}, clean frees {human(acc['reclaimable'])} (posted videos)")
        for v in acc["videos"]:
            print(f"  {v['path']:<48} {v['status'][:12]:<12} {human(v['size']):>9}   frees {human(v['reclaimable'])}")
    total = sum(a_["reclaimable"] for a_ in data["accounts"])
    print(f"\nTOTAL reclaimable: {human(total)}  ->  kit/ops/storage.py clean <account> [--yes]")


# ---------- clean ----------
def clean_data(root, scope, include=frozenset(), yes=False):
    res = {"deleted": yes, "freed": 0, "videos": []}
    for P in video_dirs(root, scope):
        ok, st, why = eligible(P, include)
        e = {"path": rel(root, P), "status": st, "skipped": why, "paths": [], "bytes": 0, "errors": []}
        if ok:
            for p in reclaimable(P):
                n = size_of(p)
                try:
                    if yes:
                        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
                except OSError as err:   # one bad path must not stop the rest
                    e["errors"].append(f"{rel(P, p)}: {err}")
                    continue
                e["paths"].append(rel(P, p))
                e["bytes"] += n
            res["freed"] += e["bytes"]
        res["videos"].append(e)
    return res


def cmd_clean(a, root):
    data = clean_data(root, a.scope, frozenset(x.lower() for x in a.include), a.yes)
    if a.json:
        return print(json.dumps(data, ensure_ascii=False, indent=1))
    for v in data["videos"]:
        if v["skipped"]:
            print(f"skip   {v['path']}  {v['skipped']}")
        elif v["paths"]:
            print(f"{'clear' if a.yes else 'would'}  {v['path']}  {human(v['bytes'])}: {', '.join(v['paths'])}")
        for err in v["errors"]:
            print(f"ERROR  {v['path']}  {err}")
    verb = "freed" if a.yes else "would free"
    print(f"\n{verb} {human(data['freed'])}" + ("" if a.yes else "  (dry run: add --yes to delete)"))


def main(argv=None, root=None):
    root = os.path.abspath(root or ROOT)
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("report"); r.add_argument("scope", nargs="?"); r.add_argument("--json", action="store_true")
    c = sub.add_parser("clean"); c.add_argument("scope"); c.add_argument("--include", action="append", default=[],
                                                                         choices=["shelved"])
    c.add_argument("--yes", action="store_true"); c.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    {"report": cmd_report, "clean": cmd_clean}[a.cmd](a, root)


if __name__ == "__main__":
    main()
