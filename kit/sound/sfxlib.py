#!/usr/bin/env python3
"""The SFX library: real recorded/generated samples shared by every short (sounds/sfx/<name>/), used in audio.py
via soundkit.sfx("<name>"). An account can keep its own sounds in accounts/<account>/sounds/sfx/<name>/ (looked up first).

  $PY kit/sound/sfxlib.py list [text]                       # what the library has (free)
  $PY kit/sound/sfxlib.py gen <name> "<prompt>" [--dur 1.5] [--n 3] [--loop] [--influence 0.4] [--dry]
        ElevenLabs text-to-sound-effects (POST /v1/sound-generation). COSTS CREDITS: ask the user first.
        --dry prints the plan only. Each of --n takes is one paid call.
  $PY kit/sound/sfxlib.py pack kit/sound/sfx_pack.json [--only a,b] [--dry]
        Generate every missing entry of a pack file (skips names that already have takes). COSTS CREDITS.
  $PY kit/sound/sfxlib.py fetch <name> "<query>" [--n 3] [--max-dur 6]
        Freesound.org search, CC0 (public domain) only, downloads the HQ previews. Needs FREESOUND_API_KEY (free).
  $PY kit/sound/sfxlib.py add <name> <file>... --source "<where from>" --license "<license>"
        Import files you already own/licensed (e.g. a bought pack). Converted to mp3, provenance kept in meta.json.
  $PY kit/sound/sfxlib.py rm <name> [<take file>]
  --account <account> (before the command) writes to accounts/<account>/sounds/sfx/ instead of the shared library:
  for an account's signature sounds (e.g. its host's gesture), looked up first by soundkit.sfx() inside its videos.

Names are lowercase-kebab (whoosh, pop, door-creak, glass-clink). meta.json records each take's source, prompt or
URL, author and license, so a sponsored post can always show where a sound came from. Keys come from .env and are
never printed.
"""
import argparse, datetime, json, os, re, shutil, subprocess, sys, urllib.parse, urllib.request
from urllib.error import HTTPError

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import soundkit as sk  # noqa: E402

SFX = os.path.join(sk.LIB, "sfx")
AUDIO_EXT = (".mp3", ".wav", ".ogg", ".flac", ".m4a")


def name_ok(n):
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", n): sys.exit(f"bad name '{n}': use lowercase-kebab, e.g. door-creak")
    return n


def meta_path(n): return os.path.join(SFX, n, "meta.json")


def read_meta(n):
    p = meta_path(n)
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {"name": n, "takes": []}


def write_meta(n, m):
    os.makedirs(os.path.join(SFX, n), exist_ok=True)
    with open(meta_path(n), "w", encoding="utf-8") as f: json.dump(m, f, ensure_ascii=False, indent=1); f.write("\n")


def next_file(n, ext=".mp3"):
    d = os.path.join(SFX, n); os.makedirs(d, exist_ok=True)
    k = 1
    while any(os.path.exists(os.path.join(d, f"{n}-{k}{e}")) for e in AUDIO_EXT): k += 1
    return os.path.join(d, f"{n}-{k}{ext}")


def dur_of(path):
    try: return round(len(sk.load(path, 16000)) / 16000, 2)
    except Exception: return None


def today(): return datetime.date.today().isoformat()


# ---------------- list ----------------
def cmd_list(a):
    rows = []
    for base, scope in [(SFX, "shared")] + [(os.path.join(sk.ROOT, "accounts", acc, "sounds", "sfx"), acc)
                                           for acc in sorted(os.listdir(os.path.join(sk.ROOT, "accounts")))
                                           if os.path.isdir(os.path.join(sk.ROOT, "accounts", acc))]:
        if not os.path.isdir(base): continue
        for n in sorted(os.listdir(base)):
            d = os.path.join(base, n)
            if not os.path.isdir(d): continue
            takes = [f for f in os.listdir(d) if f.lower().endswith(AUDIO_EXT)]
            m = json.load(open(os.path.join(d, "meta.json"), encoding="utf-8")) if os.path.exists(os.path.join(d, "meta.json")) else {}
            srcs = sorted({t.get("source", "?") for t in m.get("takes", [])})
            desc = m.get("desc") or next((t.get("prompt") or t.get("title") for t in m.get("takes", []) if t.get("prompt") or t.get("title")), "")
            rows.append((scope, n, len(takes), ",".join(srcs), desc))
    q = (a.text or "").lower()
    rows = [r for r in rows if not q or q in r[1] or q in (r[4] or "").lower()]
    for scope, n, k, src, desc in rows:
        print(f"{n:22s} {k:>2} takes  {scope:10s} {src:18s} {desc[:70]}")
    print(f"{len(rows)} sounds" + ("" if rows else "  (empty: see kit/sound/sfx_pack.json and `sfxlib.py pack --dry`)"))


# ---------------- ElevenLabs ----------------
def eleven_sfx(prompt, dur, loop, influence, model):
    key = sk.env_key("ELEVENLABS_API_KEY")
    if not key: sys.exit("ELEVENLABS_API_KEY missing in .env (ask the user to add it)")
    body = {"text": prompt, "prompt_influence": influence, "loop": bool(loop)}
    if dur: body["duration_seconds"] = max(0.5, min(30.0, float(dur)))
    if model: body["model_id"] = model
    req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128",
                                 data=json.dumps(body).encode(), headers={"xi-api-key": key, "Content-Type": "application/json"})
    try:
        return urllib.request.urlopen(req, timeout=180).read()
    except HTTPError as e:
        sys.exit(f"ElevenLabs error {e.code}: {e.read()[:300].decode(errors='replace')}")


def gen(n, prompt, dur=None, takes=1, loop=False, influence=0.4, model=None, dry=False, desc=None):
    name_ok(n)
    plan = f"gen {n}: {takes} take(s) x {dur or 'auto'} s{' loop' if loop else ''}  \"{prompt}\""
    if dry: print("DRY", plan); return 0
    print(plan)
    m = read_meta(n)
    if desc: m["desc"] = desc
    for _ in range(takes):
        audio = eleven_sfx(prompt, dur, loop, influence, model)
        f = next_file(n); open(f, "wb").write(audio)
        m["takes"].append({"file": os.path.basename(f), "source": "elevenlabs-sfx", "prompt": prompt, "duration": dur_of(f),
                           "loop": bool(loop), "model": model or "default", "license": "ElevenLabs generated (account terms)",
                           "created": today()})
        write_meta(n, m); print("  +", os.path.relpath(f, sk.ROOT))
    return takes


def cmd_gen(a):
    gen(a.name, a.prompt, a.dur, a.n, a.loop, a.influence, a.model, a.dry, a.desc)


def cmd_pack(a):
    pack = json.load(open(a.file, encoding="utf-8"))
    only = set(a.only.split(",")) if a.only else None
    calls = secs = 0
    for e in pack["sounds"]:
        n = e["name"]
        if only and n not in only: continue
        d = os.path.join(SFX, n)
        have = [f for f in os.listdir(d) if f.lower().endswith(AUDIO_EXT)] if os.path.isdir(d) else []
        if have and not a.force: continue
        k = e.get("takes", pack.get("takes", 2))
        calls += k; secs += k * (e.get("dur") or 2)
        gen(n, e["prompt"], e.get("dur"), k, e.get("loop", False), e.get("influence", 0.4), e.get("model"), a.dry, e.get("desc"))
    print(f"{'DRY: would make' if a.dry else 'made'} {calls} paid call(s), ~{secs:.0f} s of audio")


# ---------------- Freesound (CC0 only) ----------------
def cmd_fetch(a):
    name_ok(a.name)
    key = sk.env_key("FREESOUND_API_KEY")
    if not key: sys.exit("FREESOUND_API_KEY missing in .env (free key: freesound.org/apiv2/apply; ask the user to add it)")
    q = urllib.parse.urlencode({"query": a.query, "filter": f'license:"Creative Commons 0" duration:[0 TO {a.max_dur}]',
                                "fields": "id,name,username,license,duration,url,previews", "page_size": max(a.n * 3, 10),
                                "sort": "rating_desc", "token": key})
    try:
        r = json.load(urllib.request.urlopen("https://freesound.org/apiv2/search/text/?" + q, timeout=60))
    except HTTPError as e:
        sys.exit(f"Freesound error {e.code}")
    res = [s for s in r.get("results", []) if "creativecommons.org/publicdomain/zero" in s.get("license", "")][: a.n]
    if not res: sys.exit(f"no CC0 results for '{a.query}'")
    m = read_meta(a.name)
    for s in res:
        if any(t.get("freesound_id") == s["id"] for t in m["takes"]): continue
        f = next_file(a.name)
        urllib.request.urlretrieve(s["previews"]["preview-hq-mp3"], f)
        m["takes"].append({"file": os.path.basename(f), "source": "freesound", "freesound_id": s["id"], "title": s["name"],
                           "author": s["username"], "url": s["url"], "license": "CC0 1.0", "duration": s["duration"],
                           "created": today()})
        write_meta(a.name, m); print("  +", os.path.relpath(f, sk.ROOT), "|", s["name"], "by", s["username"])


# ---------------- add / rm ----------------
def cmd_add(a):
    name_ok(a.name)
    m = read_meta(a.name)
    for src in a.files:
        f = next_file(a.name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "44100", "-b:a", "160k", f], check=True)
        m["takes"].append({"file": os.path.basename(f), "source": a.source, "original": os.path.basename(src),
                           "license": a.license, "duration": dur_of(f), "created": today()})
        write_meta(a.name, m); print("  +", os.path.relpath(f, sk.ROOT))


def cmd_rm(a):
    d = os.path.join(SFX, a.name)
    if not os.path.isdir(d): sys.exit(f"no '{a.name}'")
    if a.take:
        os.remove(os.path.join(d, a.take)); m = read_meta(a.name)
        m["takes"] = [t for t in m["takes"] if t["file"] != a.take]; write_meta(a.name, m)
    else:
        shutil.rmtree(d)
    print("removed", a.name, a.take or "")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--account", help="write to accounts/<account>/sounds/sfx/ instead of sounds/sfx/")
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("list"); p.add_argument("text", nargs="?"); p.set_defaults(f=cmd_list)
    p = sp.add_parser("gen"); p.add_argument("name"); p.add_argument("prompt"); p.add_argument("--dur", type=float)
    p.add_argument("--n", type=int, default=1); p.add_argument("--loop", action="store_true")
    p.add_argument("--influence", type=float, default=0.4); p.add_argument("--model"); p.add_argument("--desc")
    p.add_argument("--dry", action="store_true"); p.set_defaults(f=cmd_gen)
    p = sp.add_parser("pack"); p.add_argument("file"); p.add_argument("--only"); p.add_argument("--force", action="store_true")
    p.add_argument("--dry", action="store_true"); p.set_defaults(f=cmd_pack)
    p = sp.add_parser("fetch"); p.add_argument("name"); p.add_argument("query"); p.add_argument("--n", type=int, default=3)
    p.add_argument("--max-dur", type=float, default=6); p.set_defaults(f=cmd_fetch)
    p = sp.add_parser("add"); p.add_argument("name"); p.add_argument("files", nargs="+")
    p.add_argument("--source", required=True); p.add_argument("--license", required=True); p.set_defaults(f=cmd_add)
    p = sp.add_parser("rm"); p.add_argument("name"); p.add_argument("take", nargs="?"); p.set_defaults(f=cmd_rm)
    a = ap.parse_args()
    if a.account:
        global SFX
        if not os.path.isfile(os.path.join(sk.ROOT, "accounts", a.account, "ACCOUNT.md")): sys.exit(f"no account '{a.account}'")
        SFX = os.path.join(sk.ROOT, "accounts", a.account, "sounds", "sfx")
    a.f(a)


if __name__ == "__main__":
    main()
