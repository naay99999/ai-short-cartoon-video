#!/usr/bin/env python3
"""Post numbers for Instagram / TikTok / Facebook (and YouTube by hand) and the comment votes of each part.

Data: accounts/<account>/metrics.csv (local only, never in git). One row = one reading of one video on one platform at one time.
Vote options and the winner live in the video's VIDEO.md:
    Vote: ไล่ / ทน              the two one-word options the part ends on (option A / option B)
    Vote won: ไล่ -> story-ep2   the option the next part followed, and that part's slug
Benchmark: the `Benchmark:` line of ACCOUNT.md names `<slug> <platform>`; its latest reading is the yardstick.

Engagement (the account's goal: an audience for sponsors and the shop basket): compare shows ER % =
(likes + comments + shares + saves) / views and each action per 1 000 views; clicks/orders = basket or link clicks and
orders from the shop's own stats.

Usage (from the repo root, PY=.venv/bin/python):
    $PY kit/ops/metrics.py add my-account/story-ep2 --platform ig --checked "2026-11-25 20:00" \\
        --views 12000 --at3s 75 --at10s 60 --at1m 45 --avg-watch 50 --skip 25 --vote-a 80 --vote-b 40 --source screenshot
    $PY kit/ops/metrics.py compare my-account [--platform ig] [--json]
    $PY kit/ops/metrics.py votes my-account [--json]
    $PY kit/ops/metrics.py show my-account/story-ep2 [--json]

Percentages are written as percent (73, not 0.73). Empty = unknown, never 0.
The same video + platform + checked time replaces the earlier row (fix a typo by adding it again).
"""
import argparse, csv, datetime as dt, glob, json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PLATFORMS = {"ig": "ig", "instagram": "ig", "tiktok": "tiktok", "tt": "tiktok", "fb": "facebook",
             "facebook": "facebook", "yt": "youtube", "youtube": "youtube"}
COLS = ["slug", "platform", "checked", "age_h", "length_s", "views", "likes", "comments", "shares", "saves",
        "follows", "profile_visits", "clicks", "orders", "at3s", "at10s", "at1m", "avg_watch_s", "skip_rate", "vote_a", "vote_b", "source", "note"]
NUM = {"age_h", "length_s", "views", "likes", "comments", "shares", "saves", "follows", "profile_visits", "clicks",
       "orders", "at3s", "at10s", "at1m",
       "avg_watch_s", "skip_rate", "vote_a", "vote_b"}
SOURCES = {"screenshot", "user", "api", "notes"}


# ---------- files ----------
def account_dir(account, root=None):
    return os.path.join(root or ROOT, "accounts", account)


def csv_path(account, root=None):
    return os.path.join(account_dir(account, root), "metrics.csv")


def read_rows(account, root=None):
    p = csv_path(account, root)
    if not os.path.exists(p):
        return []
    with open(p, newline="", encoding="utf-8") as f:
        return [{c: r.get(c, "") or "" for c in COLS} for r in csv.DictReader(f)]


def write_rows(account, rows, root=None):
    rows = sorted(rows, key=lambda r: (r["slug"], r["platform"], r["checked"]))
    p = csv_path(account, root)
    tmp = p + ".tmp"
    with open(tmp, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLS)
        w.writeheader()
        w.writerows(rows)
    os.replace(tmp, p)


def head_lines(path):
    """Leading `Key: value` lines of a VIDEO.md / ACCOUNT.md (a `# title` is skipped; stops at the first `## `)."""
    out = {}
    if not os.path.exists(path):
        return out
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith("## "):
                break
            m = re.match(r"^([A-Za-z][A-Za-z ]*?):\s*(.*)$", line.rstrip("\n"))
            if m and m.group(1) not in out:
                out[m.group(1)] = m.group(2).strip()
    return out


def series_name(raw):
    """The series a part belongs to, without part notes ("X EP2 of 6, ..." and "X, finale" -> "X"); same rule as the app."""
    return re.sub(r",.*$", "", re.sub(r"\s*\bEP\s?\d+.*$", "", raw or "", flags=re.I)).strip()


def video_info(account, slug, root=None):
    d = os.path.join(account_dir(account, root), slug)
    h = head_lines(os.path.join(d, "VIDEO.md"))
    vote = [x.strip() for x in h.get("Vote", "").split("/") if x.strip()] if h.get("Vote") else []
    won, won_next = "", ""
    if h.get("Vote won"):
        m = re.match(r"^(.*?)\s*(?:->|→)\s*(\S+)\s*$", h["Vote won"])
        won, won_next = (m.group(1).strip(), m.group(2)) if m else (h["Vote won"].strip(), "")
    return {"slug": slug, "status": h.get("Status", ""), "current": h.get("Current", ""), "posted": h.get("Posted", ""),
            "series": series_name(h.get("Series", "")), "vote": vote, "vote_won": won, "vote_next": won_next, "dir": d}


def posted_at(posted):
    m = re.match(r"^(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?", posted or "")
    if not m or not m.group(2):
        return None  # no time: age cannot be computed honestly
    return dt.datetime.strptime(m.group(1) + " " + m.group(2), "%Y-%m-%d %H:%M")


def video_length(info):
    cur = info["current"]
    if not re.match(r"^v\d+$", cur or ""):
        return ""
    mp4 = os.path.join(info["dir"], "versions", cur + ".mp4")
    if not os.path.exists(mp4):
        return ""
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4],
                             capture_output=True, text=True, timeout=30).stdout.strip()
        return f"{float(out):.1f}"
    except (OSError, ValueError, subprocess.SubprocessError):
        return ""


def num(v):
    try:
        return float(v) if v not in ("", None) else None
    except ValueError:
        return None


def fmt(v, nd=0):
    if v is None:
        return "-"
    return f"{v:,.{nd}f}"


# ---------- add ----------
def cmd_add(a, root=None):
    account, _, slug = a.video.partition("/")
    if not slug:
        sys.exit("give <account>/<slug>")
    platform = PLATFORMS.get(a.platform.lower())
    if not platform:
        sys.exit(f"unknown platform {a.platform!r} (ig, tiktok, facebook, youtube)")
    info = video_info(account, slug, root)
    if not os.path.isdir(info["dir"]):
        sys.exit(f"no video folder {info['dir']}")
    try:
        checked = dt.datetime.strptime(a.checked, "%Y-%m-%d %H:%M")
    except ValueError:
        sys.exit('--checked must be "YYYY-MM-DD HH:MM" (Bangkok time)')
    if a.source and a.source not in SOURCES:
        sys.exit(f"--source must be one of {sorted(SOURCES)}")
    row = {c: "" for c in COLS}
    row.update(slug=slug, platform=platform, checked=a.checked, source=a.source or "user", note=a.note or "")
    fields = {"age_h": a.age_h, "length_s": a.length, "views": a.views, "likes": a.likes, "comments": a.comments,
              "shares": a.shares, "saves": a.saves, "follows": a.follows, "profile_visits": a.profile_visits,
              "clicks": a.clicks, "orders": a.orders, "at3s": a.at3s, "at10s": a.at10s,
              "at1m": a.at1m, "avg_watch_s": a.avg_watch, "skip_rate": a.skip, "vote_a": a.vote_a, "vote_b": a.vote_b}
    for k, v in fields.items():
        if v is not None:
            row[k] = f"{v:g}"
    for k in ("at3s", "at10s", "at1m", "skip_rate"):
        if row[k] and not 0 <= float(row[k]) <= 100:
            sys.exit(f"{k} is a percent between 0 and 100 (got {row[k]})")
    if not row["age_h"]:
        p = posted_at(info["posted"])
        if p:
            row["age_h"] = f"{(checked - p).total_seconds() / 3600:.1f}"
    if not row["length_s"]:
        row["length_s"] = video_length(info)
    if (row["vote_a"] or row["vote_b"]) and len(info["vote"]) != 2:
        print(f"note: {slug}/VIDEO.md has no `Vote: A / B` line, so vote_a/vote_b have no names yet", file=sys.stderr)
    rows = [r for r in read_rows(account, root)
            if not (r["slug"] == slug and r["platform"] == platform and r["checked"] == a.checked)]
    rows.append(row)
    write_rows(account, rows, root)
    print(json.dumps(row, ensure_ascii=False) if a.json else
          f"saved {slug} {platform} {a.checked}: " + ", ".join(f"{k}={row[k]}" for k in COLS[3:-2] if row[k]))


# ---------- compare ----------
COUNTS = ["views", "likes", "comments", "shares", "saves", "follows", "profile_visits", "clicks", "orders"]
RETENTION = ["at3s", "at10s", "at1m", "avg_watch_s", "skip_rate"]
VOTES = ["vote_a", "vote_b"]


def latest(rows):
    """Latest reading per (slug, platform). Each group of fields (counts, retention, votes) comes whole from the latest
    row that has any of them, so a number is never paired with another reading's age: `checked`/`age_h` belong to the
    counts, `retention_checked` and `votes_checked` say when the other groups were read."""
    out = {}
    for r in sorted(rows, key=lambda r: r["checked"]):
        key = (r["slug"], r["platform"])
        cur = out.setdefault(key, {**{c: "" for c in COLS}, "retention_checked": "", "votes_checked": ""})
        if r["length_s"]:
            cur["length_s"] = r["length_s"]
        if any(r[c] for c in COUNTS) or not cur["checked"]:
            for c in COUNTS + ["checked", "age_h", "source", "note"]:
                cur[c] = r[c]
        if any(r[c] for c in RETENTION):
            for c in RETENTION:
                cur[c] = r[c]
            cur["retention_checked"] = r["checked"]
        if any(r[c] for c in VOTES):
            for c in VOTES:
                cur[c] = r[c]
            cur["votes_checked"] = r["checked"]
    return out


def benchmark(account, lat, root=None):
    b = head_lines(os.path.join(account_dir(account, root), "ACCOUNT.md")).get("Benchmark", "")
    m = re.match(r"^\s*([a-z0-9][a-z0-9-]*)\s+(\w+)", b)
    if not m:
        return None
    key = (m.group(1), PLATFORMS.get(m.group(2).lower(), m.group(2).lower()))
    r = lat.get(key)
    if not r or num(r["at3s"]) is None:
        return None
    return {"slug": key[0], "platform": key[1], "at3s": num(r["at3s"]), "at10s": num(r["at10s"]), "at1m": num(r["at1m"])}


def weakest_part(r, b):
    """Which part of the clip lost the most viewers compared with the benchmark.
    hook = the first 3 s; hook2 = 3-10 s (kept share of those at 3 s); ladder = 10 s-1 m (kept share of those at 10 s)."""
    if not b:
        return None, {}
    a3, a10, a1 = num(r["at3s"]), num(r["at10s"]), num(r["at1m"])
    d = {}
    if a3 is not None:
        d["hook 0-3s"] = a3 - b["at3s"]
    if a3 and a10 is not None and b["at10s"] is not None:
        d["hook 3-10s"] = 100 * (a10 / a3 - b["at10s"] / b["at3s"])
    if a10 and a1 is not None and b["at1m"] is not None and b["at10s"]:
        d["ladder 10s-1m"] = 100 * (a1 / a10 - b["at1m"] / b["at10s"])
    if not d:
        return None, d
    w = min(d, key=d.get)
    return (w if d[w] < 0 else None), {k: round(v, 1) for k, v in d.items()}


def engagement(r):
    """Engagement of one reading. er = (likes + comments + shares + saves) / views in %, needs views, likes and comments;
    a missing shares/saves count is left out and named in er_missing (compare such clips with care).
    per1k = each action per 1 000 views (comments = how well the vote works; follows/clicks = conversion)."""
    views = num(r["views"])
    out = {"er": None, "er_missing": [], "per1k": {}}
    if not views:
        return out
    for k in ("comments", "shares", "saves", "follows", "profile_visits", "clicks", "orders"):
        v = num(r[k])
        if v is not None:
            out["per1k"][k] = round(1000 * v / views, 2)
    likes, comments = num(r["likes"]), num(r["comments"])
    if likes is None or comments is None:
        return out
    total = likes + comments
    for k in ("shares", "saves"):
        v = num(r[k])
        if v is None:
            out["er_missing"].append(k)
        else:
            total += v
    out["er"] = round(100 * total / views, 2)
    return out


def compare_data(account, platform=None, root=None):
    rows = read_rows(account, root)
    lat = latest(rows)
    b = benchmark(account, lat, root)
    out = []
    for (slug, plat), r in sorted(lat.items(), key=lambda kv: (video_info(account, kv[0][0], root)["posted"], kv[0])):
        if platform and plat != platform:
            continue
        info = video_info(account, slug, root)
        views, length, avg = num(r["views"]), num(r["length_s"]), num(r["avg_watch_s"])
        votes = [num(r["vote_a"]), num(r["vote_b"])]
        vt = sum(v for v in votes if v is not None) if any(v is not None for v in votes) else None
        weak, deltas = weakest_part(r, b if b and b["platform"] == plat else None)
        out.append({
            "slug": slug, "platform": plat, "series": info["series"], "checked": r["checked"], "age_h": num(r["age_h"]),
            "retention_checked": r["retention_checked"] or None,
            "length_s": length, "views": views, "at3s": num(r["at3s"]), "at10s": num(r["at10s"]),
            "at1m": num(r["at1m"]), "avg_watch_s": avg,
            "avg_watch_pct": round(100 * avg / length, 1) if avg is not None and length else None,
            "skip_rate": num(r["skip_rate"]), "votes": vt,
            "votes_per_1k_views": round(1000 * vt / views, 2) if vt is not None and views else None,
            "vs_benchmark": deltas, "weakest_part": weak,
            "likes": num(r["likes"]), "comments": num(r["comments"]), "shares": num(r["shares"]),
            "saves": num(r["saves"]), "follows": num(r["follows"]), "clicks": num(r["clicks"]), "orders": num(r["orders"]),
            **engagement(r),
        })
    return {"account": account, "benchmark": b, "videos": out}


def cmd_compare(a, root=None):
    plat = PLATFORMS.get(a.platform.lower()) if a.platform else None
    data = compare_data(a.account, plat, root)
    if a.json:
        print(json.dumps(data, ensure_ascii=False, indent=1))
        return
    b = data["benchmark"]
    print(f"benchmark: {b['slug']} {b['platform']} {fmt(b['at3s'])}/{fmt(b['at10s'])}/{fmt(b['at1m'])} %"
          if b else "benchmark: none (ACCOUNT.md `Benchmark: <slug> <platform>` with a reading in metrics.csv)")
    print("age h = age of the views reading; retention columns are the latest reading that has them")
    print("ER % = (likes+comments+shares+saves)/views (* = shares or saves unknown); cm/sh/sv/fl = per 1 000 views")
    hdr = f"{'video':20} {'plat':8} {'age h':>6} {'len s':>6} {'views':>9} {'ER %':>6} {'cm':>5} {'sh':>5} {'sv':>5} " \
          f"{'fl':>5} {'3s':>4} {'10s':>4} {'1m':>4} {'avg%':>5} {'skip':>5}  weakest vs benchmark"
    print(hdr)
    for v in data["videos"]:
        weak = v["weakest_part"] or ("-" if not v["vs_benchmark"] else "none")
        if v["weakest_part"]:
            weak += f" ({v['vs_benchmark'][v['weakest_part']]:+.0f} pt)"
        k = v["per1k"]
        er = (fmt(v["er"], 1) + ("*" if v["er_missing"] else "")) if v["er"] is not None else "-"
        print(f"{v['slug'][:20]:20} {v['platform']:8} {fmt(v['age_h']):>6} {fmt(v['length_s']):>6} "
              f"{fmt(v['views']):>9} {er:>6} {fmt(k.get('comments'), 1):>5} {fmt(k.get('shares'), 1):>5} "
              f"{fmt(k.get('saves'), 1):>5} {fmt(k.get('follows'), 1):>5} {fmt(v['at3s']):>4} {fmt(v['at10s']):>4} "
              f"{fmt(v['at1m']):>4} {fmt(v['avg_watch_pct']):>5} {fmt(v['skip_rate']):>5}  {weak}")


# ---------- votes ----------
def votes_data(account, root=None):
    rows = read_rows(account, root)
    lat = latest(rows)
    parts = []
    for d in sorted(glob.glob(os.path.join(account_dir(account, root), "*", "VIDEO.md"))):
        slug = os.path.basename(os.path.dirname(d))
        info = video_info(account, slug, root)
        if not info["vote"]:
            continue
        a_n, b_n, per = 0.0, 0.0, {}
        for (s, plat), r in lat.items():
            if s != slug or (r["vote_a"] == "" and r["vote_b"] == ""):
                continue
            va, vb = num(r["vote_a"]) or 0, num(r["vote_b"]) or 0
            per[plat] = {"a": va, "b": vb, "checked": r["checked"]}
            a_n, b_n = a_n + va, b_n + vb
        counted = bool(per)
        leader = None
        if counted and len(info["vote"]) == 2 and a_n != b_n:
            leader = info["vote"][0] if a_n > b_n else info["vote"][1]
        parts.append({
            "slug": slug, "series": info["series"], "posted": info["posted"], "options": info["vote"],
            "counts": {"a": a_n, "b": b_n} if counted else None, "per_platform": per, "leader": leader,
            "won": info["vote_won"] or None, "next": info["vote_next"] or None,
            "mismatch": bool(leader and info["vote_won"] and leader != info["vote_won"]),
        })
    unposted = lambda p: not re.match(r"^\d{4}-", p["posted"] or "")
    parts.sort(key=lambda p: (p["series"], unposted(p), p["posted"], p["slug"]))
    return {"account": account, "parts": parts}


def cmd_votes(a, root=None):
    data = votes_data(a.account, root)
    if a.json:
        print(json.dumps(data, ensure_ascii=False, indent=1))
        return
    series = None
    for p in data["parts"]:
        if p["series"] != series:
            series = p["series"]
            print(f"\n{series or '(no series)'}")
        opts = " / ".join(p["options"])
        cnt = (f"{fmt(p['counts']['a'])} / {fmt(p['counts']['b'])}" if p["counts"] else "not counted")
        won = f"won {p['won']}" + (f" -> {p['next']}" if p["next"] else "") if p["won"] else "winner not set"
        flag = "  !! counts say " + p["leader"] if p["mismatch"] else ""
        print(f"  {p['slug']:20} {opts:20} {cnt:18} {won}{flag}")


def cmd_show(a, root=None):
    account, _, slug = a.video.partition("/")
    rows = [r for r in read_rows(account, root) if r["slug"] == slug]
    if a.json:
        print(json.dumps({"info": {k: v for k, v in video_info(account, slug, root).items() if k != "dir"},
                          "rows": rows}, ensure_ascii=False, indent=1))
        return
    if not rows:
        print(f"no readings for {slug}")
    for r in rows:
        print(f"{r['platform']:8} {r['checked']}  " + ", ".join(f"{k}={r[k]}" for k in COLS[3:] if r[k]))


def main(argv=None, root=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("add", help="save one reading of one video on one platform")
    p.add_argument("video", help="<account>/<slug>")
    p.add_argument("--platform", required=True)
    p.add_argument("--checked", required=True, help='"YYYY-MM-DD HH:MM" Bangkok time')
    for name, dest in [("--age-h", "age_h"), ("--length", "length"), ("--views", "views"), ("--likes", "likes"),
                       ("--comments", "comments"), ("--shares", "shares"), ("--saves", "saves"),
                       ("--follows", "follows"), ("--profile-visits", "profile_visits"), ("--clicks", "clicks"),
                       ("--orders", "orders"), ("--at3s", "at3s"), ("--at10s", "at10s"), ("--at1m", "at1m"),
                       ("--avg-watch", "avg_watch"), ("--skip", "skip"), ("--vote-a", "vote_a"),
                       ("--vote-b", "vote_b")]:
        p.add_argument(name, dest=dest, type=float)
    p.add_argument("--source", help="screenshot | user | api | notes (default user)")
    p.add_argument("--note")
    p.add_argument("--json", action="store_true")
    for name, helptext in [("compare", "latest reading per video and platform vs the benchmark"),
                           ("votes", "vote options, counts and winners per series")]:
        q = sub.add_parser(name, help=helptext)
        q.add_argument("account")
        q.add_argument("--json", action="store_true")
        if name == "compare":
            q.add_argument("--platform")
    s = sub.add_parser("show", help="every reading of one video")
    s.add_argument("video")
    s.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    {"add": cmd_add, "compare": cmd_compare, "votes": cmd_votes, "show": cmd_show}[a.cmd](a, root)


if __name__ == "__main__":
    main()
