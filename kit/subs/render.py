"""Draw subtitle frames (RGBA, transparent) from cues and a preset. Sizes are given at 1080 wide and scaled.

Renderer(preset, cues, thai, width, height, fps, font_dir).frame(n) -> PIL image or None (nothing on screen).
state_key(n) is equal for frames that look identical, so the encoder can reuse a frame."""
import copy
import json
import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from . import fonts
from .layout import graphemes, line_text, wrap

PRESETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "presets")
SAFE_X0, SAFE_X1 = 120, 840     # at 1080 wide: the TikTok + Reels safe zone (TikTok's right-hand buttons start at 840)
SAFE_Y0, SAFE_Y1 = 250, 1500    # at 1920 tall
MIN_PX = 48
STRIP = ".,!?;:"


def preset_names():
    return sorted(os.path.splitext(f)[0] for f in os.listdir(PRESETS) if f.endswith(".json"))


def load_preset(name_or_path, overrides):
    p = name_or_path if os.path.isfile(name_or_path) else os.path.join(PRESETS, f"{name_or_path}.json")
    if not os.path.isfile(p):
        raise ValueError(f"no preset {name_or_path!r} (have: {', '.join(preset_names())})")
    pr = json.load(open(p, encoding="utf-8"))
    o = {k: v for k, v in (overrides or {}).items() if v is not None}
    if "font" in o: pr["font"] = o["font"]
    if "size" in o: pr["size"] = round(pr["size"] * float(o["size"]))
    if "y" in o: pr["y"] = int(o["y"])
    if o.get("y_at"): pr["y_at"] = [[float(t0), float(t1), int(y)] for t0, t1, y in o["y_at"]]   # [[from s, to s, y], ...] by cue start
    if "color" in o: pr["color"] = o["color"]
    if "hl" in o: pr["hl"] = [o["hl"]] if isinstance(o["hl"], str) else list(o["hl"])
    if "words" in o: pr["words"] = int(o["words"])
    if "gap" in o: pr["gap"] = float(o["gap"])
    if o.get("box") == "dark":
        pr["box"] = {**(pr.get("box") or {"radius": 18, "pad_x": 22, "pad_y": 6}), "fill": "#000000", "alpha": 0.7}
        pr["color"] = "#FFFFFF"
    elif o.get("box") == "light":
        pr["box"] = {**(pr.get("box") or {"radius": 18, "pad_x": 22, "pad_y": 6}), "fill": "#FFFFFF", "alpha": 1.0}
        pr["color"] = "#111111"
    return pr


def _rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _ease(age, frames, a, b):
    if frames <= 0 or age >= frames:
        return b
    t = age / frames
    return a + (b - a) * (1 - (1 - t) ** 3)


class Renderer:
    def __init__(self, preset, cues, thai, width, height, fps, font_dir=None):
        self.p, self.cues, self.thai, self.W, self.H, self.fps = preset, cues, thai, width, height, fps
        self.k = width / 1080
        self.warnings = []
        cands = [preset["font"]] if preset.get("font") else preset["fonts_th" if thai else "fonts_en"]
        self.font, warn = fonts.resolve_first(cands, font_dir, need_thai=thai)
        if warn: self.warnings.append(warn)
        self.lh = (1.45 if thai else 1.15)
        self._fonts = {}
        self.anim = preset.get("anim") or {"type": "none", "frames": 0}
        peak = float(self.anim.get("peak", 1.0))
        # ink beyond the text itself: box padding, outline, blurred shadow, plus 2px of antialiasing
        edge = (preset["box"]["pad_x"] if preset.get("box") else 0) + preset.get("stroke", 0) \
            + (2 * preset["shadow"]["blur"] if preset.get("shadow") else 0) + 2
        self.max_w = ((SAFE_X1 - SAFE_X0) - 2 * edge) * self.k / max(1.0, peak)
        self.frames = [(math.floor(c.s * fps), 0) for c in cues]
        self.frames = [(a, max(a + 1, math.floor(c.e * fps))) for (a, _), c in zip(self.frames, cues)]
        self.words_before = []
        n = 0
        for c in cues:
            self.words_before.append(n); n += len(c.words)
        self.layouts = [self._layout(i) for i in range(len(cues))]
        self._img = {}

    # ---- text helpers
    def _f(self, px):
        px = max(8, int(round(px)))
        if px not in self._fonts:
            self._fonts[px] = ImageFont.truetype(self.font.path, px, index=self.font.index,
                                                 layout_engine=ImageFont.Layout.RAQM)
        return self._fonts[px]

    def _lang(self):
        return "th" if self.thai else None

    def _measure(self, f, s):
        return f.getlength(s, language=self._lang()) if s else 0.0

    def _extra(self, px):
        """Extra room at each space: outlines eat into the gap, and the karaoke word grows to `peak`."""
        stroke = self.p.get("stroke", 0) * px / self.p["size"]
        return 2 * stroke + 2 * (float(self.anim.get("peak", 1.0)) - 1) * px

    def _width(self, f, px, s):
        return self._measure(f, s) + self._extra(px) * s.count(" ")

    def display(self, w):
        t = w.text
        if self.p.get("strip_punct"): t = t.rstrip(STRIP) or t
        if self.p.get("upper_en") and not self.thai: t = t.upper()
        return t

    def cue_text(self, i):
        c = self.cues[i]
        return line_text([type(w)(self.display(w), w.s, w.e, w.sep) for w in c.words], list(range(len(c.words))))

    def _layout(self, i):
        c = self.cues[i]
        ws = [type(w)(self.display(w), w.s, w.e, w.sep) for w in c.words]
        px = self.p["size"] * self.k
        floor = MIN_PX * self.k
        while True:
            f = self._f(px)
            m = lambda s, f=f, px=px: self._width(f, px, s)
            lines = wrap(ws, m, self.max_w, self.p["max_lines"])
            if lines and all(m(line_text(ws, l)) <= self.max_w for l in lines):
                return {"words": ws, "lines": lines, "px": px, "fit": 1.0}
            if px - 4 * self.k < floor:
                lines = lines or wrap(ws, m, self.max_w, 99)
                widest = max(m(line_text(ws, l)) for l in lines)
                self.warnings.append(f"cue at {c.s:.2f}s too wide at {MIN_PX}px; scaled down")
                return {"words": ws, "lines": lines, "px": px, "fit": min(1.0, self.max_w / widest)}
            px -= 4 * self.k

    # ---- timing state
    def _cue_at(self, n):
        for i, (a, b) in enumerate(self.frames):
            if a <= n < b:
                return i
        return None

    def _word_at(self, i, n):
        cur = 0
        for j, w in enumerate(self.cues[i].words):
            if math.floor(w.s * self.fps) <= n:
                cur = j
        return cur

    def state_key(self, n):
        i = self._cue_at(n)
        if i is None:
            return None
        a, b = self.frames[i]
        age, left = n - a, b - n
        fr = int(self.anim.get("frames", 0))
        kind = self.anim.get("type")
        hl = self._word_at(i, n) if kind == "hl" else -1
        out = min(left, fr + 1) if kind == "fade" else 0
        return (i, hl, min(age, fr), out)

    # ---- drawing
    def frame(self, n):
        key = self.state_key(n)
        if key is None:
            return None
        if key not in self._img:
            if len(self._img) > 64: self._img.clear()
            self._img[key] = self._draw(*key)
        return self._img[key]

    def _word_color(self, i, j, hl):
        p = self.p
        if p["kind"] == "karaoke":
            return p["hl"][0] if j == hl else p["color"]
        every = int(p.get("hl_every") or 0)
        if every:
            g = self.words_before[i] + j
            if g % every == every - 1:
                return p["hl"][(g // every) % len(p["hl"])]
        return p["color"]

    def _draw(self, i, hl, age, out):
        L, p, k = self.layouts[i], self.p, self.k
        f, px = self._f(L["px"]), L["px"]
        lh = px * self.lh
        asc, desc = f.getmetrics()
        ws, lines = L["words"], L["lines"]
        y = p["y"]
        for t0, t1, yy in p.get("y_at") or []:   # a cue that starts inside a range sits at that range's y
            if t0 <= self.frames[i][0] / self.fps < t1: y = yy
        cy = y * (self.H / 1920)
        top = cy - lh * len(lines) / 2
        text = Image.new("RGBA", (self.W, self.H))
        boxes = Image.new("RGBA", (self.W, self.H))
        dt, db = ImageDraw.Draw(text), ImageDraw.Draw(boxes)
        stroke = int(round(p.get("stroke", 0) * k * px / (p["size"] * k)))
        peak = float(self.anim.get("peak", 1.0))
        for li, idx in enumerate(lines):
            mid = top + lh * (li + 0.5)
            base = mid + (asc - desc) / 2
            lw = self._width(f, px, line_text(ws, idx))
            x = (SAFE_X0 + SAFE_X1) / 2 * self.k - lw / 2
            if p.get("box"):
                b = p["box"]
                r = _rgb(b["fill"]) + (int(255 * b["alpha"]),)
                db.rounded_rectangle([x - b["pad_x"] * k, mid - lh / 2 - b["pad_y"] * k + 2 * k,
                                      x + lw + b["pad_x"] * k, mid + lh / 2 + b["pad_y"] * k - 2 * k],
                                     radius=b["radius"] * k, fill=r)
            wx = x
            for kk, j in enumerate(idx):
                w = ws[j]
                if kk:
                    prev = ws[idx[kk - 1]]
                    wx += self._measure(f, prev.text) + (self._measure(f, " ") + self._extra(px) if prev.sep else 0)
                col = _rgb(self._word_color(i, j, hl)) + (255,)
                if p["kind"] == "karaoke" and j == hl and peak != 1.0:
                    f2 = self._f(px * peak)
                    ww, ww2 = self._measure(f, w.text), self._measure(f2, w.text)
                    dt.text((wx - (ww2 - ww) / 2, base + (asc - desc) / 2 * (peak - 1) * 0), w.text, font=f2,
                            fill=col, anchor="ls", stroke_width=int(stroke * peak),
                            stroke_fill=_rgb(p["stroke_color"]), language=self._lang())
                else:
                    dt.text((wx, base), w.text, font=f, fill=col, anchor="ls", stroke_width=stroke,
                            stroke_fill=_rgb(p["stroke_color"]), language=self._lang())
        im = Image.new("RGBA", (self.W, self.H))
        sh = p.get("shadow")
        if sh:
            a = text.getchannel("A").filter(ImageFilter.GaussianBlur(sh["blur"] * k))
            a = a.point(lambda v: int(v * sh["alpha"]))
            shadow = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
            shadow.putalpha(a)
            im.alpha_composite(shadow, (0, int(sh["dy"] * k)))
        im.alpha_composite(boxes)
        im.alpha_composite(text)
        return self._animate(im, age, out, L["fit"], cy)

    def _animate(self, im, age, out, fit, cy):
        a = self.anim
        kind, fr = a.get("type"), int(a.get("frames", 0))
        scale, dy, alpha = fit, 0.0, 1.0
        if kind == "pop" and age < fr:
            t = age / fr
            pk, fr0 = float(a.get("peak", 1.12)), float(a.get("from", 0.6))
            scale *= fr0 + (pk - fr0) * (t / 0.5) if t < 0.5 else pk + (1 - pk) * ((t - 0.5) / 0.5)
        if kind == "rise":
            dy = _ease(age, fr, float(a.get("dy", 12)) * self.k, 0.0)
            alpha = _ease(age, fr, 0.0, 1.0) if fr else 1.0
        if kind == "fade" and fr:
            alpha = min(_ease(age, fr, 0.0, 1.0), min(1.0, out / (fr + 1)) if out else 1.0)
        if age == 0 and kind in ("rise", "fade"):
            alpha = max(alpha, 0.35)   # a cue is visible on its first frame
        if scale != 1.0:
            bb = im.getbbox()
            if bb:
                crop = im.crop(bb)
                w, h = max(1, int(crop.width * scale)), max(1, int(crop.height * scale))
                crop = crop.resize((w, h), Image.LANCZOS)
                im = Image.new("RGBA", (self.W, self.H))
                cx, ccy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
                im.alpha_composite(crop, (int(cx - w / 2), int(ccy - h / 2)))
        if dy:
            moved = Image.new("RGBA", (self.W, self.H)); moved.alpha_composite(im, (0, int(dy))); im = moved
        if alpha < 1.0:
            im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
        return im
