#!/usr/bin/env python3
"""TTS voiceover + exact timings -> voice.mp3, work/words.json, work/phrases.json.

Usage (from a video folder (accounts/<account>/<slug>/)):
  $R/.venv/bin/python $R/kit/tools/tts.py script.txt --lang en|th [--provider elevenlabs|paxa]
                                                 [--voice <id>] [--model <id>] [--speed x] [--temperature x]
                                                 [--out work] [--dry] [--sections [--gap 0.5]]
  $R/.venv/bin/python $R/kit/tools/tts.py --list-voices [--provider elevenlabs|paxa]   (free)

Providers (default: config.json "tts.provider", a name or per-language {"en": ..., "th": ...}):
- elevenlabs: POST /v1/text-to-speech/{voice}/with-timestamps (per-character alignment). Key ELEVENLABS_API_KEY.
  Free accounts can only use premade/own voices via the API (no Voice Library voices).
- paxa (Paxa Labs, native Thai/English/Mandarin): POST /v1/tts with timestamps=word. Key PAXA_API_KEY.
  Word spans are mapped back onto the script characters, so phrases follow the script's spaces exactly.
  Delivery tags in the script (Flash v2: [สงสัย ชวนคิด], [pause 300ms], [chuckles], <emph>..</emph>, <whisper>..</whisper>)
  are sent as written and stripped for timing/words/phrases/subs (work/script_tagged.txt keeps the sent text).
  Tags are billed as characters. Docs: https://paxalabs.com/docs (tags: /docs/directions, pauses: /docs/pauses).
- Timings come from the TTS itself (no whisper). Both write the same JSON shapes as timing.py,
  so every later step is the same for TTS and uploaded voices.
- API keys are read from the env or the repo .env and never printed.
- Voice, model and settings default to config.json at the repo root ("tts" section; "tts.paxa" for Paxa).
- --dry prints the request plan and character count (the billing unit) without calling the API.
- --sections: one TTS call per non-empty line of the script, joined with a silence between sections (--gap seconds,
  default 0.5; a line ending in {0.9} sets its own gap after it). A long single take runs its sentences together;
  separate calls end every section naturally. A delivery tag that opens the script is repeated in front of every
  section (tags bill as characters). Takes are cached in work/sections/ by text + voice + settings, so a re-run
  only pays for the lines that changed (delete a file there to re-take that line).
- A word the TTS mispronounces: write `{shown=spoken}` in the script, e.g. `{ไลก์=ไล้ก์}`; the TTS reads the second
  spelling, words.json, phrases and subtitles keep the first (sections and single takes).
- Several voices in one clip (narrator + characters): start a line with `@<speaker>:` (e.g. `@friend: อันนี้ไม่ซ้ำนะ`);
  lines without a prefix are the narrator. Speakers are defined in voices.json, looked up in the video folder, then
  each parent folder up to the repo root (so accounts/<account>/voices.json serves every video of an account):
    {"narrator": {"voice": "tomyum", "speed": 1.2, "temperature": 0.9, "tag": "[เม้าท์ดราม่า]"},
     "friend":   {"voice": "<paxa voice>", "speed": 1.1, "tag": "[หวานแต่ร้าย]", "gain_db": -1.5},
     "boss":     {"provider": "elevenlabs", "voice": "<voice id>"}}
  Files are merged per speaker, the nearer one winning field by field. Every field is optional; a speaker inherits the narrator's provider, model, speed and temperature, the narrator
  inherits config.json and the command line (--voice/--speed/... set the narrator only). `tag` is put in front of
  every line of that speaker that does not open with its own tag (the narrator's tag defaults to the script's
  opening tag, as before). `gain_db` evens out a voice that is louder or quieter than the narrator: the speech level
  of every speaker is printed after the take. A speaker prefix turns --sections on. words.json and phrases.json get a
  "who" field on every entry spoken by a character (none on the narrator), phrases never join across speakers, and
  `subs.py --skip-who friend,mother` leaves a character's lines out of the subtitles (when a speech bubble shows them).
"""
import base64, difflib, json, os, re, sys, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from timing import duration, speech_segments  # noqa: E402

PUNCT = r"[,.;:!?…\"”'’)]"
END = r"[.!?…]"


KEYS = {"elevenlabs": "ELEVENLABS_API_KEY", "paxa": "PAXA_API_KEY"}
ALIASES = {"paxa": ["PAXALABS_API_KEY"]}


def api_key(provider="elevenlabs"):
    for name in [KEYS[provider]] + ALIASES.get(provider, []):
        k = os.environ.get(name)
        p = os.path.join(ROOT, ".env")
        if not k and os.path.exists(p):
            for line in open(p, encoding="utf-8"):
                m = re.match(r"\s*" + name + r"\s*=\s*(.*)\s*$", line)
                if m: k = m.group(1).strip().strip("\"'")
        if k: return k
    return None


def config(lang, provider=None):
    """(provider, provider config, default voice for lang)."""
    c = json.load(open(os.path.join(ROOT, "config.json"), encoding="utf-8"))["tts"]
    prov = c.get("provider", "elevenlabs")  # a name, or per-language {"en": ..., "th": ...}
    provider = provider or (prov.get(lang, "elevenlabs") if isinstance(prov, dict) else prov)
    pc = c if provider == "elevenlabs" else c[provider]
    return provider, pc, pc["voices"].get(lang)


def http_json(url, key_header, body=None, timeout=300):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                                 headers={**key_header, "Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=timeout))


def spans_to_chars(text, spans):
    """Map word spans (model-segmented; may drop spaces/punctuation or normalise e.g. Thai number words
    to digits) onto the characters of `text` with a difflib alignment of the whole text. Returns
    per-character (chars, starts, ends) like ElevenLabs' alignment, so tokens() can be reused.
    equal -> each char takes its time within its span; replace -> the script run is spread over the
    replaced span chars' time; delete (script-only chars) -> collapse onto the previous time."""
    pc, ps, pe = [], [], []  # span characters with interpolated times
    for sp in spans:
        t = "".join(sp["text"].split()); a, b = float(sp["start"]), float(sp["end"])
        for q, ch in enumerate(t):
            pc.append(ch); ps.append(a + (b - a) * q / len(t)); pe.append(a + (b - a) * (q + 1) / len(t))
    pos = [k for k, ch in enumerate(text) if not ch.isspace()]
    S = "".join(text[k] for k in pos)
    n = len(text); st, en = [None] * n, [None] * n
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, S, "".join(pc), autojunk=False).get_opcodes():
        if op == "equal":
            for d in range(i2 - i1):
                st[pos[i1 + d]], en[pos[i1 + d]] = ps[j1 + d], pe[j1 + d]
        elif op == "replace":
            a, b, m = ps[j1], pe[j2 - 1], i2 - i1
            for d in range(m):
                st[pos[i1 + d]] = a + (b - a) * d / m; en[pos[i1 + d]] = a + (b - a) * (d + 1) / m
    prev = next((x for x in st if x is not None), 0.0)
    for k in range(n):  # spaces and script-only chars collapse onto the previous time
        if st[k] is None: st[k] = en[k] = prev
        else: prev = en[k]
    return list(text), st, en


def synth_elevenlabs(text, lang, voice, cfg, key):
    body = {"text": text, "model_id": cfg["model"], "voice_settings": cfg["settings"]}
    # only the v2.5 flash/turbo models accept language_code; multilingual_v2 detects Thai from the text
    if lang == "th" and "v2_5" in cfg["model"]: body["language_code"] = "th"
    r = http_json(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
                  {"xi-api-key": key}, body)
    al = r.get("alignment") or r["normalized_alignment"]
    return (base64.b64decode(r["audio_base64"]),
            (al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]))


TAG = r"\[[^\]]*\]|</?(?:emph|whisper)>"
WHO = r"^\s*@([A-Za-z][\w-]*)\s*:\s*"
RESPELL = r"\{([^{}=]+)=([^{}]+)\}"   # {shown=spoken}: subtitles/timing show the first, the TTS reads the second
shown = lambda t: re.sub(RESPELL, r"\1", t)
spoken = lambda t: re.sub(RESPELL, r"\2", t)
NARRATOR = "narrator"


def split_who(line):
    """(speaker, text) of a script line: '@friend: ...' -> ('friend', '...'); no prefix -> the narrator."""
    m = re.match(WHO, line)
    return (m.group(1), line[m.end():]) if m else (NARRATOR, line)


def find_voices():
    """Every voices.json from the video folder up to the repo root, merged per speaker (the nearer file wins:
    accounts/<account>/voices.json = the account's cast, <slug>/voices.json = this video's own or changed voices)."""
    d, found = os.getcwd(), []
    while True:
        p = os.path.join(d, "voices.json")
        if os.path.exists(p): found.append(p)
        if os.path.abspath(d) == ROOT or os.path.dirname(d) == d: break
        d = os.path.dirname(d)
    voices = {}
    for p in reversed(found):
        for k, v in json.load(open(p, encoding="utf-8")).items(): voices[k] = {**voices.get(k, {}), **v}
    return voices, " + ".join(os.path.relpath(p) for p in reversed(found)) or None


def speaker_setup(name, voices, narrator):
    """(provider, cfg, voice, tag, gain_db) for one speaker; narrator = the same tuple of the narrator."""
    if name == NARRATOR: return narrator
    if name not in voices: sys.exit(f"NO_SPEAKER: @{name} is not in voices.json")
    v = voices[name]
    provider = v.get("provider", narrator[0])
    if provider == narrator[0]: cfg = dict(narrator[1])
    else: cfg = dict(config("th", provider)[1])
    for k in ("model", "speed", "temperature"):
        if k in v: cfg[k] = v[k]
    if not v.get("voice"): sys.exit(f"NO_VOICE: voices.json {name} needs a voice")
    return provider, cfg, v["voice"], v.get("tag"), float(v.get("gain_db", 0))


def strip_tags(text):
    """Paxa Flash v2 delivery tags ([สงสัย], [pause 300ms], [chuckles], <emph>..</emph>, <whisper>..</whisper>) are
    sent to the API but are not spoken words: remove them for timing, words.json, phrases and subtitles."""
    text = re.sub(r"</?(?:emph|whisper)>", "", text)  # marks sit inside words: no space
    return re.sub(r"\s+", " ", re.sub(TAG, " ", text)).strip()


def synth_paxa(text, lang, voice, cfg, key):
    body = {"text": text, "voice": voice, "model": cfg["model"], "format": "mp3", "timestamps": "word",
            "language": lang}
    for k in ("speed", "temperature"):
        if k in cfg: body[k] = cfg[k]
    r = http_json("https://api.paxalabs.com/v1/tts", {"Authorization": f"Bearer {key}"}, body)
    return base64.b64decode(r["audio"]), spans_to_chars(strip_tags(text), r["timing"]["spans"])


def list_voices(provider, key):
    if provider == "paxa":
        r = http_json("https://api.paxalabs.com/v1/voices", {"Authorization": f"Bearer {key}"}, timeout=60)
        vs = r.get("voices", r.get("data", r)) if isinstance(r, dict) else r
        for v in vs:
            if isinstance(v, str): print(v); continue
            extra = {k: v[k] for k in ("gender", "age", "accent", "language", "languages", "description") if k in v}
            print(v.get("id") or v.get("voice_id"), "|", v.get("name", ""), "|", json.dumps(extra, ensure_ascii=False)[:160])
    else:
        r = http_json("https://api.elevenlabs.io/v1/voices", {"xi-api-key": key}, timeout=60)
        for v in r["voices"]:
            l = v.get("labels") or {}
            print(v["voice_id"], "|", v["name"], "|", l.get("language", ""), l.get("gender", ""), v.get("category", ""))


def tokens(chars, starts, ends, whos=None):
    """Whitespace-separated tokens with their spoken start/end, from the per-character alignment.
    whos (per character speaker, sections only): characters' tokens get "who"; the narrator's get none."""
    out, cur = [], []
    for k, (ch, s, e) in enumerate(zip(chars, starts, ends)):
        if ch.isspace():
            if cur: out.append(cur); cur = []
        else:
            cur.append((ch, s, e, whos[k] if whos else NARRATOR))
    if cur: out.append(cur)
    res = []
    for t in out:
        text = "".join(x[0] for x in t)
        spoken = [x for x in t if not re.match(PUNCT, x[0])] or t
        w = {"w": text, "s": round(spoken[0][1], 3), "e": round(spoken[-1][2], 3)}
        if t[0][3] != NARRATOR: w["who"] = t[0][3]
        res.append(w)
    return res


def phrases(words, lang):
    """English: break after , . ; : ! ?  Thai (no word spaces): every space-separated chunk is a phrase, except
    chunks under 0.6 s, which join the neighbour they are spoken closer to ("ช้าๆ กันครับ" stays together)."""
    def phrase(g):
        p = {"text": " ".join(x["w"] for x in g), "s": g[0]["s"], "e": g[-1]["e"]}
        if "who" in g[0]: p["who"] = g[0]["who"]
        return p
    if lang != "th":
        out, cur = [], []
        for i, w in enumerate(words):
            cur.append(w)
            if re.search(PUNCT + "$", w["w"]) or i == len(words) - 1 or words[i + 1].get("who") != w.get("who"):
                out.append(phrase(cur)); cur = []
        return out
    groups = [[w] for w in words]
    short = lambda g: g[-1]["e"] - g[0]["s"] < 0.6 and not re.search(PUNCT + "$", g[-1]["w"])
    same = lambda a, b: a[0].get("who") == b[0].get("who")
    i = 0
    while i < len(groups) and len(groups) > 1:
        g = groups[i]
        if not short(g): i += 1; continue
        gp = g[0]["s"] - groups[i - 1][-1]["e"] if i > 0 and same(g, groups[i - 1]) and not re.search(PUNCT + "$", groups[i - 1][-1]["w"]) else None
        gn = groups[i + 1][0]["s"] - g[-1]["e"] if i + 1 < len(groups) and same(g, groups[i + 1]) else None
        if gp is not None and (gn is None or gp <= gn): groups[i - 1] += g; del groups[i]; i -= 1
        elif gn is not None: groups[i + 1] = g + groups[i + 1]; del groups[i]
        else: i += 1
    return [phrase(g) for g in groups]


def synth_sections(lines, gap0, setup, lang, out, dry=False):
    """One call per line -> a joined voice (wav bytes at 44.1 kHz mono) + per-character timing (and speaker) of the
    whole script. setup(name) -> (provider, cfg, voice, tag, gain_db) for each `@name:` line (narrator: no prefix)."""
    import hashlib, subprocess, wave
    import numpy as np
    SR, sd = 44100, os.path.join(out, "sections")
    os.makedirs(sd, exist_ok=True)
    chars, starts, ends, whos, pcm, t, paid = [], [], [], [], [], 0.0, 0
    level, keys = {}, {}
    for i, line in enumerate(lines):
        m = re.search(r"\{([\d.]+)\}\s*$", line)
        gap = float(m.group(1)) if m else gap0
        who, body = split_who(re.sub(r"\s*\{[\d.]+\}\s*$", "", line).strip())
        provider, cfg, voice, lead, gain = setup(who)
        if provider != "paxa": body, lead = strip_tags(body), None
        shownT = body if re.match(r"\s*\[", body) or not lead else f"{lead} {body}"
        tagged = spoken(shownT); shownT = shown(shownT)
        h = hashlib.sha1(json.dumps([tagged, lang, voice, cfg], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
        mp3, tj = os.path.join(sd, f"{i:02d}-{h}.mp3"), os.path.join(sd, f"{i:02d}-{h}.json")
        if not (os.path.exists(mp3) and os.path.exists(tj)):  # same text at another line number (lines added/removed): reuse it
            old = sorted(n for n in os.listdir(sd) if n.endswith(f"-{h}.mp3") and os.path.exists(os.path.join(sd, n[:-4] + ".json")))
            if old: mp3, tj = os.path.join(sd, old[0]), os.path.join(sd, old[0][:-4] + ".json")
        if not (os.path.exists(mp3) and os.path.exists(tj)):
            paid += len(tagged)
            if dry: print(f"  section {i:2d}: {len(tagged):4d} chars (new take)  {who:>9s} {provider}/{voice}  {strip_tags(tagged)[:40]}"); continue
            if provider not in keys:
                keys[provider] = api_key(provider)
                if not keys[provider]: sys.exit(f"NO_KEY: put {KEYS[provider]}=... in the repo .env (see .env.example)")
            audio, al = (synth_paxa if provider == "paxa" else synth_elevenlabs)(tagged, lang, voice, cfg, keys[provider])
            open(mp3, "wb").write(audio); json.dump([list(x) for x in al], open(tj, "w", encoding="utf-8"), ensure_ascii=False)
        elif dry: print(f"  section {i:2d}: cached  {who:>9s}"); continue
        c, s0, e0 = json.load(open(tj, encoding="utf-8"))
        if shownT != tagged:   # a respelled word: the timing was taken on the spoken text, map it onto the shown text
            c, s0, e0 = spans_to_chars(strip_tags(shownT), [{"text": ch, "start": a_, "end": b_} for ch, a_, b_ in zip(c, s0, e0) if not ch.isspace()])
        segs, D = speech_segments(mp3)
        a0, a1 = max(0.0, (segs[0][0] if segs else 0.0) - 0.04), min(D, (segs[-1][1] if segs else D) + 0.08)
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-ss", f"{a0}", "-to", f"{a1}", "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True).stdout
        x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
        n = int(0.015 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
        if gain: x = x * 10 ** (gain / 20)
        loud = x[np.abs(x) > 0.02]
        if len(loud): level.setdefault(who, []).append(float(np.sqrt(np.mean(loud ** 2))))
        if chars: chars.append(" "); starts.append(t); ends.append(t); whos.append(who)
        for ch, s1, e1 in zip(c, s0, e0): chars.append(ch); starts.append(round(max(0.0, s1 - a0) + t, 3)); ends.append(round(max(0.0, e1 - a0) + t, 3)); whos.append(who)
        pcm.append(x); t += len(x) / SR
        if i < len(lines) - 1: pcm.append(np.zeros(int(gap * SR), dtype=np.float32)); t += gap
    print(f"tts sections: {len(lines)} lines, {paid} characters to pay for" + (" (dry)" if dry else ""))
    if dry: return None, None
    if len(level) > 1 or NARRATOR not in level:
        import math
        ref = np.median(level.get(NARRATOR, [1.0]))
        for who, v in level.items():
            d = 20 * math.log10(np.median(v) / ref)
            print(f"  speech level {who:>9s}: {d:+5.1f} dB vs narrator" + ("  <- set gain_db in voices.json" if abs(d) > 3 else ""))
    wavp = os.path.join(sd, "_joined.wav")
    with wave.open(wavp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(np.concatenate(pcm), -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wavp, "-c:a", "libmp3lame", "-b:a", "192k", "voice.mp3"], check=True)
    os.remove(wavp)
    return None, (chars, starts, ends, whos)


def main():
    a = sys.argv[1:]
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    if "--list-voices" in a:
        provider = config(opt("--lang", "th"), opt("--provider"))[0]
        key = api_key(provider)
        if not key: sys.exit(f"NO_KEY: put {KEYS[provider]}=... in the repo .env (see .env.example)")
        return list_voices(provider, key)
    if not a or a[0].startswith("--"): print(__doc__); sys.exit(2)
    script_path, lang, out = a[0], opt("--lang", "en"), opt("--out", "work")
    if lang not in ("en", "th"): sys.exit("--lang must be en or th")
    raw_script = open(script_path, encoding="utf-8").read()
    multi = any(re.match(WHO, l) for l in raw_script.splitlines())
    if multi and "--sections" not in a: print("tts: speaker lines (@name:) found: taking the script in sections"); a.append("--sections")
    sections = "--sections" in a
    sec_lines = [l.strip() for l in raw_script.splitlines() if l.strip()] if sections else None
    text = re.sub(r"\s+", " ", re.sub(r"\{[\d.]+\}", " ", "\n".join(split_who(l)[1] for l in raw_script.splitlines())) if sections else raw_script).strip()
    respelled = spoken(text) if not sections else None   # one take: the API reads the respelling, timing maps back
    text = shown(text)
    tagged = text
    provider, cfg, voice = config(lang, opt("--provider"))
    voice = opt("--voice", voice)
    cfg = dict(cfg)
    if opt("--model"): cfg["model"] = opt("--model")
    for k in ("speed", "temperature"):
        v = opt(f"--{k}")
        if v == "none": cfg.pop(k, None)
        elif v: cfg[k] = float(v)
    if not voice: sys.exit(f"NO_VOICE: set tts voices.{lang} for {provider} in config.json or pass --voice")
    if re.search(TAG, tagged) and provider != "paxa":
        print("tts: delivery tags are Paxa-only; sending the text without them"); tagged = strip_tags(tagged)
    text = strip_tags(tagged)
    voices, vpath = find_voices() if sections else ({}, None)
    nv = voices.get(NARRATOR, {})
    if nv:   # voices.json narrator: overrides config.json, the command line overrides it
        if "provider" in nv and not opt("--provider"): provider, cfg, voice = config(lang, nv["provider"]); cfg = dict(cfg)
        if nv.get("voice") and not opt("--voice"): voice = nv["voice"]
        for k in ("model", "speed", "temperature"):
            if k in nv and not opt(f"--{k}"): cfg[k] = nv[k]
    lead = (re.match(r"\s*(\[[^\]]*\])", split_who(sec_lines[0])[1]) or [None, None])[1] if sections and provider == "paxa" else None
    if lead and re.match(r"\[pause", lead): lead = None
    if sections and provider == "paxa" and nv.get("tag"): lead = nv["tag"]
    print(f"tts: provider={provider} lang={lang} voice={voice} model={cfg['model']} chars={len(tagged)}"
          + (f" (spoken {len(text)}, tags {len(tagged) - len(text)})" if tagged != text else ""))
    narrator = (provider, cfg, voice, lead, float(nv.get("gain_db", 0)))
    setup = lambda who: speaker_setup(who, voices, narrator)
    if multi:
        names = sorted({split_who(l)[0] for l in sec_lines})
        print(f"tts: speakers {', '.join(names)} (voices: {vpath or 'none'})")
        for n in names: setup(n)   # fail early on an unknown speaker
    if "--dry" in a:
        if sections: synth_sections(sec_lines, float(opt("--gap", "0.5")), setup, lang, out, dry=True)
        return
    whos = None
    try:
        if sections: audio, (chars, starts, ends, whos) = synth_sections(sec_lines, float(opt("--gap", "0.5")), setup, lang, out)
        else:
            key = api_key(provider)
            if not key: sys.exit(f"NO_KEY: put {KEYS[provider]}=... in the repo .env (see .env.example)")
            sent = respelled if (provider == "paxa" or not re.search(TAG, respelled)) else strip_tags(respelled)
            audio, (chars, starts, ends) = (synth_paxa if provider == "paxa" else synth_elevenlabs)(sent, lang, voice, cfg, key)
            if sent != tagged: chars, starts, ends = spans_to_chars(text, [{"text": ch, "start": a_, "end": b_} for ch, a_, b_ in zip(chars, starts, ends) if not ch.isspace()])
    except urllib.error.HTTPError as e:
        sys.exit(f"{provider} HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    if audio is not None: open("voice.mp3", "wb").write(audio)
    words = tokens(chars, starts, ends, whos)
    phr = phrases(words, lang)
    segs, D = speech_segments("voice.mp3")
    os.makedirs(out, exist_ok=True)
    json.dump(words, open(os.path.join(out, "words.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    json.dump({"duration": D, "frames30": int(round(D * 30)), "source": f"{provider} {cfg['model']} {voice} ({lang})",
               "segments": segs, "phrases": phr}, open(os.path.join(out, "phrases.json"), "w", encoding="utf-8"),
              indent=1, ensure_ascii=False)
    open(os.path.join(out, "script.txt"), "w", encoding="utf-8").write(text + "\n")
    if tagged != text: open(os.path.join(out, "script_tagged.txt"), "w", encoding="utf-8").write(tagged + "\n")
    print(f"voice.mp3 duration={D:.2f}s frames={int(round(D * 30))}")
    for p in phr: print(f"{p['s']:6.2f}-{p['e']:6.2f}  f{int(p['s'] * 30):4d}-{int(p['e'] * 30):4d}  " + (f"@{p['who']}: " if "who" in p else "") + p["text"])


if __name__ == "__main__":
    main()
