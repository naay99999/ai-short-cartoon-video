"""Subtitle timing and layout: words.json -> words (Thai chunks split) -> cues -> wrapped lines.

Thai TTS timings (Paxa) come as phrase chunks; split_thai cuts them into words (pythainlp newmm) and shares the
chunk's time by grapheme count. Lines only ever break between words."""
import math
import json
import unicodedata
from dataclasses import dataclass
from typing import Callable

HOLD = 0.25          # a cue stays this long after its last word, unless the next cue starts first
STOPS = ".!?"
JOIN_PREV = "ๆฯ"     # Thai repetition / abbreviation marks belong to the word before


@dataclass(eq=False)
class Word:
    text: str
    s: float
    e: float
    sep: str = " "   # what follows the word when a line is joined ("" between Thai words of one chunk)


@dataclass(eq=False)
class Cue:
    words: list
    s: float
    e: float


def is_thai(text):
    return any("฀" <= c <= "๿" for c in text)


def graphemes(text):
    return sum(1 for c in text if unicodedata.category(c) not in ("Mn", "Me"))


def _punct_only(t):
    return all(unicodedata.category(c)[0] in "PSZ" for c in t)


def load_words(path, skip_who=()):
    """Words of work/words.json; skip_who leaves out the words of those speakers ("who", tts.py voices)."""
    out = []
    for d in json.load(open(path, encoding="utf-8")):
        t = str(d.get("w", "")).strip()
        if not t or d.get("who") in skip_who:
            continue
        s = float(d["s"]); e = max(float(d["e"]), s + 1 / 30)
        if _punct_only(t):   # "...", "?" spoken as a pause: joins the word before (none before: dropped)
            if out:
                out[-1].text += t
                out[-1].e = max(out[-1].e, e)
            continue
        out.append(Word(t, s, e, " "))
    return out


def _tokens(text):
    """[(token, sep)] with Thai segmented by pythainlp and the original spaces kept as seps."""
    from pythainlp.tokenize import word_tokenize
    toks = []
    for t in word_tokenize(text, engine="newmm", keep_whitespace=True):
        if t.isspace():
            if toks:
                toks[-1][1] = " "
            continue
        if toks and toks[-1][1] == "" and (t[0] in JOIN_PREV or _punct_only(t)):
            toks[-1][0] += t
            continue
        toks.append([t, ""])
    return toks


def split_thai(words):
    out = []
    for w in words:
        if not is_thai(w.text):
            out.append(w)
            continue
        toks = _tokens(w.text)
        if len(toks) <= 1:
            out.append(w)
            continue
        n = [max(1, graphemes(t)) for t, _ in toks]
        total, acc, dur = sum(n), 0, w.e - w.s
        for k, ((t, sep), g) in enumerate(zip(toks, n)):
            s = w.s + dur * acc / total
            acc += g
            e = w.e if k == len(toks) - 1 else w.s + dur * acc / total
            out.append(Word(t, s, e, w.sep if k == len(toks) - 1 else sep))
    return out


def _chars(ws):
    return sum(graphemes(w.text) for w in ws)


def _units(words, limit):
    """Spoken chunks (words joined by sep ""), each cut at word boundaries into pieces of <= limit graphemes."""
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if w.sep:
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    out = []
    for c in chunks:
        piece = []
        for w in c:
            if piece and _chars(piece) + graphemes(w.text) > limit:
                out.append(piece); piece = []
            piece.append(w)
        out.append(piece)
    return out


def _spaced_len(ws):
    return _chars(ws) + max(0, len(ws) - 1)


def _clauses(words, cap, gap=0.4):
    """Space-separated text (English): clauses ending at , . ! ? … ; a clause longer than cap is cut into
    the fewest pieces that fit, balanced by length (no lonely last word)."""
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        if w.text.rstrip()[-1:] in ",.!?…" or (nxt is not None and nxt.s - w.e >= gap): out.append(cur); cur = []
    if cur: out.append(cur)
    res = []
    for c in out:
        n = max(1, math.ceil(_spaced_len(c) / cap))
        while n > 1:
            target, piece, pieces = _spaced_len(c) / n, [], []
            for w in c:
                if piece and len(pieces) < n - 1 and _spaced_len(piece + [w]) > target + 3: pieces.append(piece); piece = []
                piece.append(w)
            pieces.append(piece)
            if all(_spaced_len(p) <= cap for p in pieces): res.extend(pieces); break
            if n >= len(c): res.extend([w] for w in c); break  # a single word longer than cap
            n += 1
        else:
            res.append(c)
    return res


def build_cues(words, mode, max_words, max_chars, max_lines, gap=0.4):
    groups = []
    if mode == "words":
        for w in words:
            g = groups[-1] if groups else None
            if g is not None and len(g) < max_words and _chars(g) + graphemes(w.text) <= max_chars:
                g.append(w)
            else:
                groups.append([w])
    elif words and not is_thai("".join(w.text for w in words)):
        # phrase, space-separated (English): clauses fill up to max_lines lines; short clauses share a cue,
        # never across a sentence end or a pause
        cap = max_chars * max_lines - 4
        for u in _clauses(words, cap, gap):
            g = groups[-1] if groups else None
            room = max_chars if g is not None and g[-1].text.rstrip()[-1:] == "," else cap  # after a comma: only one line
            if (g is not None and _spaced_len(g) + 1 + _spaced_len(u) <= room and u[0].s - g[-1].e < gap
                    and g[-1].text.rstrip()[-1:] not in STOPS + "…"):
                g.extend(u)
            else:
                groups.append(list(u))
    else:   # phrase (Thai): whole spoken chunks; several short ones share a cue while they fit on one line
        for u in _units(words, max_chars * max_lines):
            g = groups[-1] if groups else None
            if (g is not None and _chars(g) + _chars(u) <= max_chars and u[0].s - g[-1].e < gap
                    and g[-1].text.rstrip()[-1:] not in STOPS):
                g.extend(u)
            else:
                groups.append(list(u))
    cues = [Cue(g, g[0].s, g[-1].e + HOLD) for g in groups]
    for a, b in zip(cues, cues[1:]):
        a.e = min(a.e, b.s)
    return cues


def line_text(words, idx):
    return "".join(words[i].text + (words[i].sep if k < len(idx) - 1 else "") for k, i in enumerate(idx)).strip()


def wrap(words, measure: Callable[[str], float], max_w, max_lines):
    lines = []
    for i in range(len(words)):
        if lines and measure(line_text(words, lines[-1] + [i])) <= max_w:
            lines[-1].append(i)
        else:
            lines.append([i])
    if len(lines) > max_lines: return None
    if len(lines) == 2: lines = _balance2(words, measure, max_w) or lines
    return lines


def _balance2(words, measure, max_w):
    """Two lines of similar width instead of a greedy fill (no orphan last word); a break at a spoken space
    (between phrases) wins over a break inside a phrase unless it is much less even."""
    best, best_cost = None, None
    for k in range(len(words) - 1, 0, -1):   # ties keep the longer line on top
        a, b = list(range(k)), list(range(k, len(words)))
        wa, wb = measure(line_text(words, a)), measure(line_text(words, b))
        if wa > max_w or wb > max_w: continue
        cost = max(wa, wb) - (0.12 * max_w if words[k - 1].sep.strip() == "" and words[k - 1].sep else 0)
        if best_cost is None or cost < best_cost: best, best_cost = [a, b], cost
    return best
