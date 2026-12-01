#!/usr/bin/env python3
"""Posting plan for a daily account: calendar, buffer of ready clips, today's post kit, number readings due, week review.

Data: accounts/<account>/plan.csv (git-tracked). One row = one posting slot:
    date,time,platforms,slug,kind,series,title,product,test,note
    kind: series | standalone | sponsor | basket   (sponsor = a paid placement; basket = a clip with a shop basket/link)
    slug: the video folder (empty = slot still open); product: the sponsor or basket product; test: what this post tests
Account settings: the `Plan:` line of ACCOUNT.md, e.g.
    Plan: daily 18:00 ig,tiktok; week series 4, standalone 2, sale 1; buffer 3
    (sale = sponsor + basket; buffer = approved clips that must be ready ahead)
Whether a clip is made, ready or posted comes from its VIDEO.md and publish/ (never stored twice).
Numbers come from metrics.csv (kit/tools/metrics.py); readings are due at 24 h, 72 h and 7 d after posting.

Usage (from the repo root, PY=.venv/bin/python; dates YYYY-MM-DD, Bangkok time):
    $PY kit/tools/plan.py show   my-account [--from DATE] [--days 14 | --all] [--json]   calendar with each clip's state
    $PY kit/tools/plan.py check  my-account [--today DATE] [--json]              buffer, gaps, mix, warnings
    $PY kit/tools/plan.py add    my-account --date D [--time T] --kind K [--slug S] [--title ..] [--series ..]
                                 [--platforms ig,tiktok] [--product ..] [--test ..] [--note ..] [--replace]
    $PY kit/tools/plan.py move   my-account "D[ T]" "D2[ T2]" [--swap]
    $PY kit/tools/plan.py remove my-account "D[ T]"
    $PY kit/tools/plan.py today  my-account [--date D] [--json]                  the post kit: file, caption, comment, checklist
    $PY kit/tools/plan.py posted my-account/<slug> --at "D T" [--platforms ig,tiktok]   VIDEO.md posted + engine freeze
    $PY kit/tools/plan.py due    my-account [--now "D T"] [--json]               readings to ask the user for
    $PY kit/tools/plan.py week   my-account [--date D | --last] [--json]         one week (Mon-Sun): done vs plan, ER, next
"""
import argparse, csv, datetime as dt, json, os, re, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import metrics as M  # noqa: E402

ROOT = M.ROOT
COLS = ["date", "time", "platforms", "slug", "kind", "series", "title", "product", "test", "note"]
KINDS = ("series", "standalone", "sponsor", "basket")
SALE = ("sponsor", "basket")
PNAMES = {"ig": "Instagram", "tiktok": "TikTok", "facebook": "Facebook", "youtube": "YouTube"}
WINDOWS = [("24h", 24, 72), ("72h", 72, 168), ("7d", 168, 240)]   # same windows as the knowledge sheet


# ---------- files ----------
def readtext(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def plan_path(account, root=None):
    return os.path.join(M.account_dir(account, root), "plan.csv")


def read_plan(account, root=None):
    p = plan_path(account, root)
    if not os.path.exists(p):
        return []
    with open(p, newline="", encoding="utf-8") as f:
        return [{c: (r.get(c) or "").strip() for c in COLS} for r in csv.DictReader(f)]


def write_plan(account, rows, root=None):
    rows = sorted(rows, key=lambda r: (r["date"], r["time"] or "99:99"))
    p = plan_path(account, root)
    with open(p + ".tmp", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLS)
        w.writeheader()
        w.writerows(rows)
    os.replace(p + ".tmp", p)


def settings(account, root=None):
    line = M.head_lines(os.path.join(M.account_dir(account, root), "ACCOUNT.md")).get("Plan", "")
    s = {"time": "", "platforms": ["ig", "tiktok"], "mix": {}, "buffer": 3, "line": line}
    m = re.search(r"\b(\d{1,2}:\d{2})\b", line)
    if m:
        s["time"] = m.group(1).zfill(5)
    m = re.search(r"\d{1,2}:\d{2}\s+([a-z, ]+?)(?:;|$)", line)
    if m:
        s["platforms"] = parse_platforms(m.group(1))
    for k, n in re.findall(r"\b(series|standalone|sale|sponsor|basket)\s+(\d+)", line):
        s["mix"][k] = int(n)
    m = re.search(r"\bbuffer\s+(\d+)", line)
    if m:
        s["buffer"] = int(m.group(1))
    return s


def parse_platforms(text):
    out = []
    for x in re.split(r"[,; ]+", text or ""):
        p = M.PLATFORMS.get(x.strip().lower())
        if p and p not in out:
            out.append(p)
    return out


def parse_when(text):
    m = re.match(r"^\s*(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?\s*$", text or "")
    if not m:
        sys.exit(f'give a date "YYYY-MM-DD" or "YYYY-MM-DD HH:MM" (got {text!r})')
    dt.date.fromisoformat(m.group(1))
    return m.group(1), (m.group(2) or "").zfill(5) if m.group(2) else ""


def find(rows, date, time):
    hits = [i for i, r in enumerate(rows) if r["date"] == date and (not time or r["time"] == time)]
    if not hits:
        sys.exit(f"no slot on {date} {time}".strip())
    if len(hits) > 1:
        sys.exit(f"{len(hits)} slots on {date}: give the time too")
    return hits[0]


# ---------- the clip's state (VIDEO.md + publish/; status.py only for the real repo) ----------
def clip(account, slug, root=None):
    if not slug:
        return {"slug": "", "exists": False, "status": "", "ready": False, "posted": False, "stage": "", "posted_at": None,
                "posted_platforms": [], "title": ""}
    info = M.video_info(account, slug, root)
    d = info["dir"]
    st = (info["status"] or "").lower()
    mp4 = os.path.join(d, "publish", f"{slug}.mp4")
    pa = M.posted_at(info["posted"])
    stage = ""
    if root is None and os.path.isdir(d):
        try:
            import status as S  # noqa: E402
            stage = S.result(d)[0]["stage"]
        except Exception:  # noqa: BLE001  (a broken folder must not break the calendar)
            stage = "?"
    title = ""
    sm = os.path.join(d, "SCRIPT.md")
    if os.path.exists(sm):
        m = re.search(r"^Title:\s*(.+)$", readtext(sm), re.M)
        title = m.group(1).strip() if m else ""
    return {"slug": slug, "exists": os.path.isdir(d), "status": st, "stage": stage,
            "ready": st in ("approved", "posted") and os.path.exists(mp4), "posted": st == "posted",
            "posted_at": pa.strftime("%Y-%m-%d %H:%M") if pa else None,
            "posted_platforms": parse_platforms(" ".join(re.findall(r"instagram|tiktok|facebook|youtube|\big\b|\bfb\b",
                                                                      info["posted"].lower()))),
            "title": title}


def slot_view(account, r, root=None):
    c = clip(account, r["slug"], root)
    state = ("posted" if c["posted"] else "ready" if c["ready"] else
             "open" if not r["slug"] else "missing" if not c["exists"] else "in production")
    return {**r, "platforms": parse_platforms(r["platforms"]), "state": state, "clip": c,
            "title": r["title"] or c["title"]}


# ---------- show ----------
def show_data(account, start, days, root=None):
    end = start + dt.timedelta(days=days - 1)
    rows = [r for r in read_plan(account, root) if start.isoformat() <= r["date"] <= end.isoformat()]
    slots = [slot_view(account, r, root) for r in rows]
    have = {r["date"] for r in rows}
    empty = [(start + dt.timedelta(days=i)).isoformat() for i in range(days)
             if (start + dt.timedelta(days=i)).isoformat() not in have]
    return {"account": account, "from": start.isoformat(), "to": end.isoformat(), "slots": slots, "empty_days": empty}


def cmd_show(a, root=None):
    if a.all:
        rows = read_plan(a.account, root)
        d = {"account": a.account, "from": rows[0]["date"] if rows else None, "to": rows[-1]["date"] if rows else None,
             "slots": [slot_view(a.account, r, root) for r in rows], "empty_days": []}
        if a.json:
            print(json.dumps(d, ensure_ascii=False, indent=1))
            return
        start = dt.date.fromisoformat(d["from"]) if rows else dt.date.today()
        a.days = (dt.date.fromisoformat(d["to"]) - start).days + 1 if rows else 1
    else:
        start = dt.date.fromisoformat(a.from_) if a.from_ else dt.date.today() - dt.timedelta(days=3)
        d = show_data(a.account, start, a.days, root)
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    by_date = {}
    for s in d["slots"]:
        by_date.setdefault(s["date"], []).append(s)
    today = dt.date.today().isoformat()
    for i in range(a.days):
        day = (start + dt.timedelta(days=i))
        k = day.isoformat()
        mark = ">" if k == today else " "
        if k not in by_date:
            print(f"{mark}{k} {day.strftime('%a')}  -- no slot --")
            continue
        for s in by_date[k]:
            stage = f" [{s['clip']['stage']}]" if s["state"] == "in production" and s["clip"]["stage"] else ""
            print(f"{mark}{k} {day.strftime('%a')} {s['time'] or '--:--'} {s['kind']:10} {s['state']:13}{stage} "
                  f"{s['slug'] or '-':18} {s['title'][:40]}" + (f"  test: {s['test']}" if s["test"] else ""))


# ---------- check ----------
def check_data(account, today, root=None):
    cfg = settings(account, root)
    rows = read_plan(account, root)
    future = [slot_view(account, r, root) for r in rows if r["date"] >= today.isoformat()]
    warnings = []
    # buffer: consecutive days from today that have a ready clip
    ahead, day = 0, today
    by_date = {}
    for s in future:
        by_date.setdefault(s["date"], []).append(s)
    while any(s["state"] in ("ready", "posted") for s in by_date.get(day.isoformat(), [])):
        ahead += 1
        day += dt.timedelta(days=1)
    ready_queued = sum(1 for s in future if s["state"] == "ready")
    if ready_queued < cfg["buffer"]:
        warnings.append(f"buffer: {ready_queued} ready clip(s) scheduled ahead, target {cfg['buffer']}")
    for i in range(7):
        k = (today + dt.timedelta(days=i)).isoformat()
        if k not in by_date:
            warnings.append(f"{k}: no slot")
    for s in future:
        lead = (dt.date.fromisoformat(s["date"]) - today).days
        if s["state"] == "open" and lead <= 7:
            warnings.append(f"{s['date']}: slot has no clip yet ({s['kind']})")
        elif s["state"] in ("in production", "missing") and lead <= 2:
            warnings.append(f"{s['date']}: {s['slug']} is not ready ({s['clip']['stage'] or s['state']})")
        if s["kind"] == "sponsor" and not s["product"]:
            warnings.append(f"{s['date']}: sponsor slot without a product")
    dates = sorted(by_date)
    for d0, d1 in zip(dates, dates[1:]):
        if (dt.date.fromisoformat(d1) - dt.date.fromisoformat(d0)).days == 1 and \
                any(s["kind"] in SALE for s in by_date[d0]) and any(s["kind"] in SALE for s in by_date[d1]):
            warnings.append(f"{d0} and {d1}: two sale clips on consecutive days")
    # mix of the next 7 days vs the weekly target
    nxt = [s for s in future if s["date"] < (today + dt.timedelta(days=7)).isoformat()]
    mix = {k: sum(1 for s in nxt if s["kind"] == k) for k in KINDS}
    mix["sale"] = mix["sponsor"] + mix["basket"]
    for k, n in cfg["mix"].items():
        if mix.get(k, 0) > n:
            warnings.append(f"next 7 days: {mix[k]} {k} clips, target {n}")
    # ready clips that are in no slot
    planned = {r["slug"] for r in rows if r["slug"]}
    unplanned = []
    adir = M.account_dir(account, root)
    for name in sorted(os.listdir(adir)) if os.path.isdir(adir) else []:
        if os.path.exists(os.path.join(adir, name, "VIDEO.md")) and name not in planned:
            c = clip(account, name, root)
            if c["ready"] and not c["posted"]:
                unplanned.append(name)
    if unplanned:
        warnings.append("ready but not scheduled: " + ", ".join(unplanned))
    return {"account": account, "today": today.isoformat(), "settings": cfg, "ready_days_ahead": ahead,
            "ready_queued": ready_queued, "next7_mix": mix, "unplanned_ready": unplanned, "warnings": warnings}


def cmd_check(a, root=None):
    d = check_data(a.account, dt.date.fromisoformat(a.today) if a.today else dt.date.today(), root)
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    mix = d["next7_mix"]
    print(f"ready clips scheduled ahead: {d['ready_queued']} (target {d['settings']['buffer']}); "
          f"covered days from today: {d['ready_days_ahead']}")
    print(f"next 7 days: series {mix['series']}, standalone {mix['standalone']}, sale {mix['sale']} "
          f"(target {d['settings']['mix'] or 'not set: ACCOUNT.md Plan: line'})")
    print("\n".join("! " + w for w in d["warnings"]) or "no warnings")


# ---------- edit ----------
def cmd_add(a, root=None):
    cfg = settings(a.account, root)
    date, time = parse_when(a.date + (" " + a.time if a.time else ""))
    if a.kind not in KINDS:
        sys.exit(f"--kind must be one of {KINDS}")
    rows = read_plan(a.account, root)
    time = time or cfg["time"]
    clash = [i for i, r in enumerate(rows) if r["date"] == date and r["time"] == time]
    if clash and not a.replace:
        sys.exit(f"{date} {time} already has a slot ({rows[clash[0]]['slug'] or rows[clash[0]]['kind']}); --replace")
    if a.slug and not os.path.isdir(os.path.join(M.account_dir(a.account, root), a.slug)):
        print(f"note: no folder accounts/{a.account}/{a.slug} yet", file=sys.stderr)
    if a.slug and any(r["slug"] == a.slug for i, r in enumerate(rows) if i not in clash):
        sys.exit(f"{a.slug} is already in the plan (move that slot instead)")
    rows = [r for i, r in enumerate(rows) if i not in clash]
    plats = parse_platforms(a.platforms) if a.platforms else cfg["platforms"]
    rows.append({"date": date, "time": time, "platforms": ",".join(plats), "slug": a.slug or "", "kind": a.kind,
                 "series": a.series or "", "title": a.title or "", "product": a.product or "", "test": a.test or "",
                 "note": a.note or ""})
    write_plan(a.account, rows, root)
    print(f"planned {date} {time} {a.kind} {a.slug or '(open)'}")


def cmd_move(a, root=None):
    rows = read_plan(a.account, root)
    d0, t0 = parse_when(a.src)
    d1, t1 = parse_when(a.dst)
    i = find(rows, d0, t0)
    t1 = t1 or rows[i]["time"]
    other = [j for j, r in enumerate(rows) if j != i and r["date"] == d1 and r["time"] == t1]
    if other and not a.swap:
        sys.exit(f"{d1} {t1} already has a slot; --swap to exchange them")
    for j in other:
        rows[j]["date"], rows[j]["time"] = rows[i]["date"], rows[i]["time"]
    rows[i]["date"], rows[i]["time"] = d1, t1
    write_plan(a.account, rows, root)
    print(f"moved {d0} {t0} -> {d1} {t1}".replace("  ", " ") + (" (swapped)" if other else ""))


def cmd_remove(a, root=None):
    rows = read_plan(a.account, root)
    d, t = parse_when(a.when)
    i = find(rows, d, t)
    r = rows.pop(i)
    write_plan(a.account, rows, root)
    print(f"removed {r['date']} {r['time']} {r['kind']} {r['slug']}")


# ---------- today ----------
def today_data(account, date, root=None):
    rows = [r for r in read_plan(account, root) if r["date"] == date.isoformat()]
    out = []
    for r in rows:
        s = slot_view(account, r, root)
        kit = {"mp4": None, "cover": None, "caption": None, "comment": None, "stories": []}
        if r["slug"]:
            pub = os.path.join(M.account_dir(account, root), r["slug"], "publish")
            rel = lambda p: os.path.relpath(p, root or ROOT)  # noqa: E731
            if os.path.exists(os.path.join(pub, f"{r['slug']}.mp4")):
                kit["mp4"] = rel(os.path.join(pub, f"{r['slug']}.mp4"))
            if os.path.exists(os.path.join(pub, "cover.jpg")):
                kit["cover"] = rel(os.path.join(pub, "cover.jpg"))
            if os.path.exists(os.path.join(pub, "caption.txt")):
                kit["caption"] = readtext(os.path.join(pub, "caption.txt")).strip()
            if os.path.isdir(os.path.join(pub, "story")):
                kit["stories"] = [rel(os.path.join(pub, "story", n)) for n in sorted(os.listdir(os.path.join(pub, "story")))]
            cj = os.path.join(pub, "comments.json")
            if os.path.exists(cj):
                try:
                    c = json.loads(readtext(cj))
                    opts = c.get("options") or []
                    pick = next((o for o in opts if o.get("id") == c.get("chosen")), None) or \
                        next((o for o in opts if o.get("recommended")), None) or (opts[0] if opts else None)
                    kit["comment"] = pick.get("text") if pick else None
                except (ValueError, AttributeError):
                    pass
        todo = [f"upload {kit['mp4'] or '(no publish/ mp4 yet)'} to " +
                ", ".join(PNAMES.get(p, p) for p in s["platforms"]) + f" at {r['time'] or 'the planned time'}",
                "paste caption.txt; set cover.jpg as the cover"]
        if kit["comment"]:
            todo.append("post and pin the comment")
        if kit["stories"]:
            todo.append("post the story images (Instagram)")
        if r["kind"] == "sponsor":
            todo.append(f"turn on the paid-partnership label ({r['product'] or 'sponsor'})")
        if r["kind"] == "basket":
            todo.append(f"attach the basket / product link: {r['product'] or '(product not set)'}")
        if r["slug"]:
            todo.append(f"then tell Claude the exact time: plan.py posted {account}/{r['slug']} --at \"{date} HH:MM\"")
        out.append({**s, "kit": kit, "todo": todo})
    return {"account": account, "date": date.isoformat(), "slots": out}


def cmd_today(a, root=None):
    d = today_data(a.account, dt.date.fromisoformat(a.date) if a.date else dt.date.today(), root)
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    if not d["slots"]:
        print(f"{d['date']}: no slot planned")
    for s in d["slots"]:
        print(f"{d['date']} {s['time']} {s['kind']} {s['slug'] or '(open)'}: {s['state']}  {s['title']}")
        for t in s["todo"]:
            print("  - " + t)
        if s["kit"]["caption"]:
            print("  caption:\n    " + s["kit"]["caption"].replace("\n", "\n    "))
        if s["kit"]["comment"]:
            print("  comment:\n    " + s["kit"]["comment"].replace("\n", "\n    "))


# ---------- posted ----------
def set_lines(path, values):
    """Set leading `Key: value` lines of VIDEO.md (replaced in place, or added after the last leading line)."""
    text = readtext(path)
    lines = text.split("\n")
    end = next((i for i, l in enumerate(lines) if l.startswith("## ") or l.strip() == ""), len(lines))
    for k, v in values.items():
        idx = next((i for i in range(end) if lines[i].startswith(k + ":")), None)
        if idx is None:
            lines.insert(end, f"{k}: {v}")
            end += 1
        else:
            lines[idx] = f"{k}: {v}"
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    os.replace(path + ".tmp", path)


def cmd_posted(a, root=None):
    account, _, slug = a.video.partition("/")
    d = os.path.join(M.account_dir(account, root), slug)
    vm = os.path.join(d, "VIDEO.md")
    if not os.path.exists(vm):
        sys.exit(f"no {vm}")
    date, time = parse_when(a.at)
    if not time:
        sys.exit('--at needs the time too: "YYYY-MM-DD HH:MM" (readings are timed from it)')
    slot = next((r for r in read_plan(account, root) if r["slug"] == slug), None)
    plats = parse_platforms(a.platforms) if a.platforms else parse_platforms(slot["platforms"]) if slot else []
    if not plats:
        sys.exit("--platforms needed (no plan slot for this clip)")
    set_lines(vm, {"Status": "posted", "Posted": f"{date} {time} " + ", ".join(PNAMES.get(p, p) for p in plats)})
    if slot and slot["date"] != date:
        print(f"note: planned for {slot['date']}, posted {date}", file=sys.stderr)
    if root is None and os.path.islink(os.path.join(d, "web", "main.js")):
        subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "acct_engine.py"), "freeze",
                        f"{account}/{slug}"], check=False)
    at = dt.datetime.strptime(f"{date} {time}", "%Y-%m-%d %H:%M")
    print(f"{slug}: posted {date} {time} on {', '.join(plats)}; readings due " +
          ", ".join(f"{n} from {(at + dt.timedelta(hours=h)).strftime('%m-%d %H:%M')}" for n, h, _ in WINDOWS))


# ---------- due ----------
def due_data(account, now, root=None):
    rows = M.read_rows(account, root)
    plan = {r["slug"]: r for r in read_plan(account, root) if r["slug"]}
    out, unknown = [], []
    adir = M.account_dir(account, root)
    for name in sorted(os.listdir(adir)) if os.path.isdir(adir) else []:
        if not os.path.exists(os.path.join(adir, name, "VIDEO.md")):
            continue
        c = clip(account, name, root)
        if not c["posted"]:
            continue
        if not c["posted_at"]:
            unknown.append(name)
            continue
        at = dt.datetime.strptime(c["posted_at"], "%Y-%m-%d %H:%M")
        age = (now - at).total_seconds() / 3600
        plats = c["posted_platforms"] or (parse_platforms(plan[name]["platforms"]) if name in plan else [])
        for label, lo, hi in WINDOWS:
            if not lo <= age < hi:
                continue
            for p in plats:
                got = [r for r in rows if r["slug"] == name and r["platform"] == p and r["age_h"]
                       and lo <= float(r["age_h"]) < hi]
                if not got:
                    out.append({"slug": name, "platform": p, "window": label, "age_h": round(age, 1),
                                "window_closes": (at + dt.timedelta(hours=hi)).strftime("%Y-%m-%d %H:%M")})
    return {"account": account, "now": now.strftime("%Y-%m-%d %H:%M"), "due": out, "posted_time_unknown": unknown}


def cmd_due(a, root=None):
    now = dt.datetime.strptime(a.now, "%Y-%m-%d %H:%M") if a.now else dt.datetime.now().replace(second=0, microsecond=0)
    d = due_data(a.account, now, root)
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    if not d["due"]:
        print("no readings due")
    for x in d["due"]:
        print(f"{x['slug']:20} {PNAMES.get(x['platform'], x['platform']):9} {x['window']:4} reading due "
              f"(age {x['age_h']:.0f} h, window closes {x['window_closes']})")
    if d["posted_time_unknown"]:
        print("posted time unknown (no readings scheduled): " + ", ".join(d["posted_time_unknown"]))


# ---------- week ----------
def week_data(account, day, root=None):
    mon = day - dt.timedelta(days=day.weekday())
    sun = mon + dt.timedelta(days=6)
    rows = [r for r in read_plan(account, root) if mon.isoformat() <= r["date"] <= sun.isoformat()]
    slots = [slot_view(account, r, root) for r in rows]
    comp = {(v["slug"], v["platform"]): v for v in M.compare_data(account, None, root)["videos"]}
    clips = []
    for s in slots:
        if not s["slug"]:
            continue
        per = {p: comp[(s["slug"], p)] for p in ("ig", "tiktok", "facebook", "youtube") if (s["slug"], p) in comp}
        clips.append({"date": s["date"], "slug": s["slug"], "kind": s["kind"], "state": s["state"], "test": s["test"],
                      "product": s["product"], "title": s["title"],
                      "platforms": {p: {k: v[k] for k in ("age_h", "views", "er", "er_missing", "per1k", "at3s",
                                                          "at10s", "at1m", "weakest_part")} for p, v in per.items()}})
    ers = [(c["platforms"][p]["er"], c["slug"], p) for c in clips for p in c["platforms"]
           if c["platforms"][p]["er"] is not None]
    mix = {k: sum(1 for s in slots if s["kind"] == k and s["state"] == "posted") for k in KINDS}
    nxt = show_data(account, sun + dt.timedelta(days=1), 7, root)
    return {"account": account, "week": f"{mon.isoformat()}..{sun.isoformat()}", "planned": len(slots),
            "posted": sum(1 for s in slots if s["state"] == "posted"), "posted_mix": mix, "clips": clips,
            "best_er": max(ers) if ers else None, "worst_er": min(ers) if ers else None,
            "tests": [{"slug": c["slug"], "test": c["test"]} for c in clips if c["test"]],
            "next_week": {"slots": len(nxt["slots"]), "ready": sum(1 for s in nxt["slots"] if s["state"] == "ready"),
                          "empty_days": nxt["empty_days"]}}


def cmd_week(a, root=None):
    day = dt.date.fromisoformat(a.date) if a.date else dt.date.today()
    if a.last:
        day -= dt.timedelta(days=7)
    d = week_data(a.account, day, root)
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    print(f"week {d['week']}: posted {d['posted']} of {d['planned']} planned  "
          + ", ".join(f"{k} {n}" for k, n in d["posted_mix"].items()))
    for c in d["clips"]:
        nums = "; ".join(f"{p} {M.fmt(v['views'])} views, ER {M.fmt(v['er'], 1)}" for p, v in c["platforms"].items())
        print(f"  {c['date']} {c['kind']:10} {c['slug']:18} {c['state']:13} {nums or 'no numbers yet'}"
              + (f"  test: {c['test']}" if c["test"] else ""))
    if d["best_er"]:
        print(f"best ER {d['best_er'][0]} % ({d['best_er'][1]} {d['best_er'][2]}), "
              f"lowest {d['worst_er'][0]} % ({d['worst_er'][1]} {d['worst_er'][2]})")
    n = d["next_week"]
    print(f"next week: {n['slots']} slots, {n['ready']} ready, empty days: {', '.join(n['empty_days']) or 'none'}")


def main(argv=None, root=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("show"); s.add_argument("account"); s.add_argument("--from", dest="from_")
    s.add_argument("--days", type=int, default=14); s.add_argument("--json", action="store_true")
    s.add_argument("--all", action="store_true", help="every slot in plan.csv (no empty days)")
    c = sub.add_parser("check"); c.add_argument("account"); c.add_argument("--today"); c.add_argument("--json", action="store_true")
    p = sub.add_parser("add"); p.add_argument("account")
    for n in ("--date", "--time", "--kind", "--slug", "--title", "--series", "--platforms", "--product", "--test", "--note"):
        p.add_argument(n, required=n in ("--date", "--kind"))
    p.add_argument("--replace", action="store_true")
    m = sub.add_parser("move"); m.add_argument("account"); m.add_argument("src"); m.add_argument("dst")
    m.add_argument("--swap", action="store_true")
    r = sub.add_parser("remove"); r.add_argument("account"); r.add_argument("when")
    t = sub.add_parser("today"); t.add_argument("account"); t.add_argument("--date"); t.add_argument("--json", action="store_true")
    o = sub.add_parser("posted"); o.add_argument("video"); o.add_argument("--at", required=True); o.add_argument("--platforms")
    d = sub.add_parser("due"); d.add_argument("account"); d.add_argument("--now"); d.add_argument("--json", action="store_true")
    w = sub.add_parser("week"); w.add_argument("account"); w.add_argument("--date"); w.add_argument("--last", action="store_true")
    w.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    {"show": cmd_show, "check": cmd_check, "add": cmd_add, "move": cmd_move, "remove": cmd_remove, "today": cmd_today,
     "posted": cmd_posted, "due": cmd_due, "week": cmd_week}[a.cmd](a, root)


if __name__ == "__main__":
    main()
