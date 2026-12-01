"""Find subtitle fonts by path, file name or "Family Style", and check Thai coverage.

Search order: --font-dir, then kit/fonts/ (SIL OFL, bash kit/tools/get_fonts.sh). System fonts (Thonburi, Helvetica...)
are never searched: they are licensed with the OS, not for use in published videos."""
import os
from dataclasses import dataclass

from PIL import Image, ImageDraw, ImageFont

KIT_FONTS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "fonts")
EXTS = (".ttf", ".otf", ".ttc")
THAI_PROBE = "กี่"   # ก ี ่ : a consonant, an upper vowel, a tone mark


class FontError(Exception):
    pass


@dataclass
class FontInfo:
    path: str
    index: int
    family: str
    style: str
    thai: bool

    @property
    def name(self):
        return f"{self.family} {self.style}"


def search_dirs(font_dir=None):
    ds = [font_dir, KIT_FONTS]
    out = []
    for d in ds:
        if d and os.path.isdir(d) and os.path.realpath(d) not in [os.path.realpath(x) for x in out]:
            out.append(os.path.expanduser(d))
    return out


def _glyph(f, ch):
    im = Image.new("L", (80, 80))
    ImageDraw.Draw(im).text((20, 10), ch, font=f, fill=255)
    return im.tobytes() if im.getbbox() else None


def has_thai(path, index=0):
    try:
        f = ImageFont.truetype(path, 40, index=index, layout_engine=ImageFont.Layout.BASIC)
        notdef = _glyph(f, "￿")
        for ch in THAI_PROBE:
            g = _glyph(f, ch)
            if g is None or g == notdef:
                return False
        return True
    except Exception:
        return False


def _faces(path):
    n = 32 if path.lower().endswith(".ttc") else 1
    for i in range(n):
        try:
            fam, sty = ImageFont.truetype(path, 40, index=i).getname()
        except Exception:
            break
        yield i, fam or os.path.basename(path), sty or "Regular"


_cache = {}


def list_fonts(font_dir=None):
    key = font_dir or ""
    if key not in _cache:
        out = []
        for d in search_dirs(font_dir):
            for base, _, files in os.walk(d):
                for fn in sorted(files):
                    if fn.lower().endswith(EXTS):
                        p = os.path.join(base, fn)
                        for i, fam, sty in _faces(p):
                            out.append(FontInfo(p, i, fam, sty, has_thai(p, i)))
        _cache[key] = out
    return _cache[key]


def _suggest(font_dir):
    th = list(dict.fromkeys(f.name for f in list_fonts(font_dir) if f.thai))
    return ", ".join(th[:5]) or "none"


def _match(spec, font_dir):
    p = os.path.expanduser(spec)
    if os.path.isfile(p):
        faces = list(_faces(p))
        if not faces:
            raise FontError(f"cannot read font file: {p}")
        i, fam, sty = faces[0]
        return FontInfo(os.path.abspath(p), i, fam, sty, has_thai(p, i))
    s = spec.strip().lower()
    fs = list_fonts(font_dir)
    for f in fs:   # file name, with or without extension
        b = os.path.basename(f.path).lower()
        if s in (b, os.path.splitext(b)[0]):
            return f
    for f in fs:
        if f.name.lower() == s:
            return f
    fam = [f for f in fs if f.family.lower() == s]
    for want in ("regular", "bold"):
        for f in fam:
            if f.style.lower() == want:
                return f
    return fam[0] if fam else None


def resolve(spec, font_dir=None, need_thai=False):
    f = _match(spec, font_dir)
    if f is None:
        raise FontError(f"font not found: {spec!r}. Thai fonts available: {_suggest(font_dir)} "
                        f"(--list-fonts --thai; more: bash kit/tools/get_fonts.sh)")
    if need_thai and not f.thai:
        raise FontError(f"font {f.name!r} has no Thai glyphs. Thai fonts available: {_suggest(font_dir)}")
    return f


def resolve_first(candidates, font_dir=None, need_thai=False):
    errs = []
    for k, c in enumerate(candidates):
        try:
            f = resolve(c, font_dir, need_thai)
        except FontError as e:
            errs.append(str(e))
            continue
        warn = None if k == 0 else (f"font {candidates[0]!r} not available; using {f.name!r} "
                                    f"(get the free fonts: bash kit/tools/get_fonts.sh)")
        return f, warn
    raise FontError(errs[-1] if errs else "no font candidates")
