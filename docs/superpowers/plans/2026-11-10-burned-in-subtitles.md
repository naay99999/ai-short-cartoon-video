# Burned-in Subtitles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `kit/tools/subs.py` draws voice-synced subtitles (karaoke, pop, boxed, minimal; Thai + English; fonts by name/path/folder) into a transparent `work/subs.mov`, which `finish.sh` overlays in its single encode; the `cartoon-short` skill knows when to use it.

**Architecture:** A small Python package `kit/subs/` (fonts, layout, render, presets) behind one CLI. Timing comes from `work/words.json`; Thai chunks are segmented with pythainlp and their time split by grapheme count. Frames are drawn with Pillow (raqm layout) and piped as raw RGBA to ffmpeg (`-c:v png` in `.mov`). `finish.sh` composites with the built-in `overlay` filter (no libass).

**Tech Stack:** Python 3.15 (`.venv`), Pillow 13 with raqm, pythainlp, ffmpeg/ffprobe, bash, stdlib `unittest`.

**Spec:** `docs/superpowers/specs/2026-11-10-burned-in-subtitles-design.md`

## Global Constraints
- Run Python with `.venv/bin/python` (root) / `$PY` (project). No new deps beyond `pythainlp`.
- Canvas 1080×1920 reference; scale every pixel value by `width/1080` for other sizes.
- Safe area x 90–990, y 250–1500. Min text 60 px; auto-shrink floor 48 px. Line height 1.45 (TH), 1.15 (EN).
- Cue starts at `floor(s * fps)`; holds until `min(next cue start, last word e + 0.25)`.
- Never break inside a word (Thai: pythainlp `newmm` word; EN: space).
- fps: 24 when `piece.json` exists, else 30; `--fps` overrides.
- Thai short + font without Thai glyphs = error. Fallback fonts: `Thonburi` (TH), `Helvetica Neue` (EN), with a warning naming `get_fonts.sh`.
- Output files: `work/subs.mov`, `work/subs.json`, `stills/subs_presets.jpg`. `finish.sh` overlays `work/subs.mov` unless `NOSUBS=1`.
- User rule: **no git commits** unless the user asks. Each task ends with a checkpoint (tests green), not a commit.
- User rule: reply in Thai; code, names, docs in English.

## Review Focus
1. A `words.json` entry with `e <= s`, empty text, or punctuation only (e.g. `"?"`) → skipped or given one frame, never a crash or a negative-length cue. Test: `test_degenerate_words` (Task 2).
2. A single unbreakable token wider than the safe area (a long Thai compound, a URL) → shrinks to 48 px; if still too wide, warns with the cue time and the ink stays inside x 90–990 (clipped by scaling, not by cropping glyphs). Test: `test_long_token_shrinks` (Task 3).
3. Latin words and digits inside Thai narration (`AI`, `1965`) → one cue, Thai joining rules (no space added between Thai words, the original spaces kept), drawn with the same font. Test: `test_mixed_thai_latin` (Task 2).
4. Voice re-generated after subs were made → `status.py` flags `subs.mov` older than `words.json`; `finish.sh` stops on a frame-count mismatch > 1. Test: `test_finish_length_mismatch` (Task 5).
5. A 2D project (24 fps, `frames/f0000.png`) or a project with no frames yet → fps 24 / frame count from `phrases.json` duration. Test: `test_project_fps_and_count` (Task 4).

---

### Task 1: Fonts — resolver, Thai check, downloads

**Files:**
- Create: `kit/subs/__init__.py` (empty), `kit/subs/fonts.py`, `kit/tools/get_fonts.sh`, `kit/tools/test_subs.py`
- Modify: `requirements.txt` (add `pythainlp`), `.gitignore` (add `kit/fonts/`)

**Interfaces:**
- Produces (`kit/subs/fonts.py`):
  - `@dataclass FontInfo: path: str; index: int; family: str; style: str; thai: bool` with `.name -> f"{family} {style}"`
  - `class FontError(Exception)`
  - `search_dirs(font_dir: str | None = None) -> list[str]` — order: `font_dir`, `<repo>/kit/fonts`, `~/Library/Fonts`, `/Library/Fonts`, `/System/Library/Fonts`, `/System/Library/Fonts/Supplemental`; missing dirs dropped.
  - `list_fonts(font_dir=None) -> list[FontInfo]` — recursive scan of `.ttf .otf .ttc`; `.ttc` faces by index until `OSError` (cap 32); unreadable files skipped. Cache per process.
  - `has_thai(path: str, index: int = 0) -> bool` — U+0E01, U+0E35, U+0E48 each render a non-empty mask that differs from U+FFFF's (.notdef) mask.
  - `resolve(spec: str, font_dir=None, need_thai=False) -> FontInfo` — spec is an existing path, a file name (case-insensitive basename match), or `"Family Style"` / `"Family"` (case-insensitive; `"Family"` alone prefers style Regular, then Bold). Raises `FontError` listing up to five Thai-capable `.name`s when not found or when `need_thai` and not `thai`.
  - `resolve_first(candidates: list[str], font_dir=None, need_thai=False) -> tuple[FontInfo, str | None]` — first resolvable candidate; the second value is a warning when it is not `candidates[0]`.
- `kit/tools/test_subs.py` starts with `sys.path.insert(0, <repo>/kit)` and is run as `.venv/bin/python kit/tools/test_subs.py -v`.

- [ ] **Step 1: Install pythainlp, add `kit/fonts/` to `.gitignore`, write `get_fonts.sh`**

`requirements.txt` gets the line `pythainlp`; run `.venv/bin/pip install pythainlp` and check `.venv/bin/python -c "from pythainlp.tokenize import word_tokenize as w; print(w('มีบ้านน้อยๆ', engine='newmm'))"` prints a list of Thai words. If pythainlp fails on Python 3.15, stop and report to the user (do not swap libraries silently).

`get_fonts.sh`: `set -euo pipefail`; target `<repo>/kit/fonts`; for each file below, `curl -fsSL` from `https://github.com/google/fonts/raw/main/ofl/<dir>/<file>` only when absent; print what was fetched and what was skipped.
- `kanit/`: `Kanit-Regular.ttf Kanit-Medium.ttf Kanit-SemiBold.ttf Kanit-Bold.ttf Kanit-Black.ttf`
- `prompt/`: `Prompt-Regular.ttf Prompt-Medium.ttf Prompt-SemiBold.ttf Prompt-Bold.ttf`
- `mitr/`: `Mitr-Regular.ttf Mitr-Medium.ttf Mitr-SemiBold.ttf`
- `sarabun/`: `Sarabun-Regular.ttf Sarabun-Medium.ttf Sarabun-SemiBold.ttf Sarabun-Bold.ttf`
- `notosansthai/`: `NotoSansThai[wdth,wght].ttf`

Run `bash kit/tools/get_fonts.sh`; expected: 17 files in `kit/fonts/`. If a URL 404s, fix the file name from the repo listing.

- [ ] **Step 2: Write failing tests `FontTests`**

```python
class FontTests(unittest.TestCase):
    def test_resolve_by_name(self):
        f = fonts.resolve("Kanit Bold"); self.assertTrue(f.path.endswith("Kanit-Bold.ttf")); self.assertTrue(f.thai)
    def test_resolve_by_path_and_file(self):
        p = fonts.resolve("Kanit Bold").path
        self.assertEqual(fonts.resolve(p).path, p); self.assertEqual(fonts.resolve("kanit-bold.ttf").path, p)
    def test_font_dir_first(self):   # copy Kanit-Bold.ttf into a tempdir; it wins over kit/fonts
        ...; self.assertTrue(fonts.resolve("Kanit Bold", font_dir=tmp).path.startswith(tmp))
    def test_thai_check(self):
        self.assertTrue(fonts.resolve("Thonburi").thai)
        with self.assertRaises(fonts.FontError) as e: fonts.resolve("JetBrains Mono", need_thai=True)
        self.assertIn("Kanit", str(e.exception))
    def test_missing_font(self):
        with self.assertRaises(fonts.FontError): fonts.resolve("No Such Font 123")
    def test_resolve_first_warns(self):
        f, w = fonts.resolve_first(["No Such Font 123", "Thonburi"], need_thai=True)
        self.assertIn("Thonburi", f.name); self.assertIn("get_fonts.sh", w)
```
(`test_thai_check` skips the JetBrains part if that font is not installed — pick any installed font whose `thai` is False instead.)

- [ ] **Step 3: Run, expect FAIL** — `.venv/bin/python kit/tools/test_subs.py -v` → `ModuleNotFoundError: subs.fonts` / attribute errors.

- [ ] **Step 4: Implement `kit/subs/fonts.py`** per the interface. Family/style from `ImageFont.truetype(path, 40, index=i).getname()`.

- [ ] **Step 5: Run, expect PASS** (all `FontTests`).

- [ ] **Step 6: Checkpoint** — tests green; no commit.

---

### Task 2: Layout — words, Thai split, cues, wrapping

**Files:**
- Create: `kit/subs/layout.py`
- Test: `kit/tools/test_subs.py` (class `LayoutTests`)

**Interfaces:**
- Produces (`kit/subs/layout.py`):
  - `@dataclass Word: text: str; s: float; e: float; sep: str` — `sep` is what follows the word when joined (`" "` or `""`).
  - `@dataclass Cue: words: list[Word]; s: float; e: float`
  - `is_thai(text: str) -> bool` — any char in U+0E00–U+0E7F.
  - `graphemes(text: str) -> int` — count of chars whose `unicodedata.category` is not `Mn`/`Me`.
  - `load_words(path: str) -> list[Word]` — reads `[{w, s, e}]`; drops entries with empty/whitespace text; clamps `e = max(e, s + 1/30)`; `sep = " "`.
  - `split_thai(words: list[Word]) -> list[Word]` — each Thai-containing word is split with `word_tokenize(text, engine="newmm", keep_whitespace=False)`; time split by `graphemes` (pieces contiguous, first `s` and last `e` equal the chunk's); inner pieces `sep=""`, last piece keeps the chunk's `sep`; a piece of punctuation only is merged into the previous piece. Non-Thai words pass through.
  - `build_cues(words: list[Word], mode: str, max_words: int, max_chars: int, max_lines: int, gap: float = 0.4) -> list[Cue]` — `mode="words"`: consecutive groups of ≤ `max_words` words and ≤ `max_chars` graphemes; `mode="phrase"`: merge words while graphemes ≤ `max_chars * max_lines`, the gap to the next word < `gap`, and the previous word does not end in `.!?`. Then holds: `cue.e = min(next.s, last.e + 0.25)` (last cue: `last.e + 0.25`).
  - `wrap(words: list[Word], measure: Callable[[str], float], max_w: float, max_lines: int) -> list[list[int]] | None` — greedy lines of word indices; a line's text is `"".join(w.text + w.sep)` stripped; returns `None` when it needs more than `max_lines` lines (a single word wider than `max_w` still gets its own line).
  - `line_text(words: list[Word], idx: list[int]) -> str`

- [ ] **Step 1: Write failing tests**

```python
class LayoutTests(unittest.TestCase):
    def test_split_thai_sums_and_monotonic(self):
        ws = layout.split_thai([layout.Word("มีบ้านน้อยๆ", 4.38, 5.055, " ")])
        self.assertGreater(len(ws), 1); self.assertAlmostEqual(ws[0].s, 4.38); self.assertAlmostEqual(ws[-1].e, 5.055)
        for a, b in zip(ws, ws[1:]): self.assertAlmostEqual(a.e, b.s); self.assertLess(a.s, a.e)
        self.assertEqual("".join(w.text for w in ws), "มีบ้านน้อยๆ"); self.assertEqual(ws[-1].sep, " ")
    def test_cues_never_split_words(self):   # every cue's text is a concatenation of whole input words
        ...
    def test_mixed_thai_latin(self):
        ws = layout.split_thai([layout.Word("ปีหนึ่งเก้าหกห้า AI ชนะ", 0, 2, " ")])
        self.assertIn("AI", [w.text for w in ws]); self.assertEqual(layout.line_text(ws, list(range(len(ws)))), "ปีหนึ่งเก้าหกห้า AI ชนะ")
    def test_english_words_mode(self):
        ws = [layout.Word(t, i*0.3, i*0.3+0.25, " ") for i, t in enumerate("the quick brown fox jumps over".split())]
        cues = layout.build_cues(ws, "words", 3, 22, 2)
        self.assertEqual([len(c.words) for c in cues], [3, 3]); self.assertAlmostEqual(cues[0].e, cues[1].s)
        self.assertAlmostEqual(cues[-1].e, ws[-1].e + 0.25)
    def test_phrase_breaks_on_gap_and_stop(self): ...   # a 0.5 s gap and a word ending "!" each start a new cue
    def test_wrap_returns_none_when_too_many_lines(self): ...   # measure=len, max_w=5, 3 words of 4 chars, max_lines=2 → None
    def test_degenerate_words(self):   # [{"w":"", ...}, {"w":"?", "s":1,"e":1}, {"w":"ok","s":2,"e":1.9}] in a temp words.json
        ws = layout.load_words(tmp); self.assertEqual(len(ws), 2); self.assertTrue(all(w.e > w.s for w in ws))
        layout.build_cues(ws, "phrase", 4, 26, 2)   # no exception
```
Also load both real files (`projects/plara-war/work/words.json`, `projects/sugar-gate/work/words.json`, skip if absent) and assert `split_thai` keeps the joined text identical per chunk.

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement `kit/subs/layout.py`.**
- [ ] **Step 4: Run, expect PASS** (Font + Layout tests).
- [ ] **Step 5: Checkpoint** — no commit.

---

### Task 3: Presets and frame renderer

**Files:**
- Create: `kit/subs/presets/karaoke.json`, `pop.json`, `boxed.json`, `minimal.json`, `kit/subs/render.py`
- Test: `kit/tools/test_subs.py` (class `RenderTests`)

**Interfaces:**
- Consumes: `fonts.resolve_first`, `layout.Word/Cue/wrap/line_text`.
- Preset JSON keys (all four files use the same keys; values from the spec's preset table):
  `kind` (`karaoke|pop|boxed|minimal`), `mode` (`words|phrase`), `words`, `max_chars`, `max_lines`, `y`, `size`, `fonts_th` (list), `fonts_en` (list), `color`, `hl` (list of colours), `stroke`, `stroke_color`, `shadow` (`{blur, alpha, dy}` or null), `box` (`{fill, alpha, radius, pad_x, pad_y}` or null), `upper_en`, `strip_punct`, `anim` (`{type: "none|hl|pop|rise|fade", frames: int, ...}`).
  Values: karaoke `words`/3, `max_chars` 22, `max_lines` 2, `y` 1180, `size` 84, `stroke` 10, `hl` `["#FFE14D"]`, hl scale 1.08, `fonts_th` `["Kanit Bold","Kanit SemiBold","Thonburi"]`, `fonts_en` `["Kanit Bold","Helvetica Neue"]`, `upper_en` true, `strip_punct` true. pop `words` 1, `y` 960, `size` 120, `stroke` 12, `hl` `["#FFE14D","#4DFF88"]` every 4th word, anim scale 0.6→1.12→1.0 over 5 frames, `fonts_th` `["Kanit Black","Kanit Bold","Thonburi"]`. boxed `phrase`, `max_chars` 26, `y` 1250, `size` 64, black on `#FFFFFF` box (alpha 1.0, radius 18, pad 22/12), `--box dark` = white on `#000000` alpha 0.7, rise 12 px over 4 frames, `fonts_th` `["Prompt SemiBold","Thonburi"]`. minimal `phrase`, `max_chars` 26, `y` 1380, `size` 58, no stroke, shadow blur 6 alpha 0.6, fade 3 frames, `fonts_th` `["Sarabun Medium","Thonburi"]`, `fonts_en` `["Sarabun Medium","Helvetica Neue"]`.
- Produces (`kit/subs/render.py`):
  - `load_preset(name_or_path: str, overrides: dict) -> dict` — name → `kit/subs/presets/<name>.json`; overrides keys `font, size (multiplier), y, color, hl, words, box`.
  - `class Renderer: __init__(self, preset: dict, cues: list[Cue], thai: bool, width: int, height: int, fps: int, font_dir: str | None)`; attributes `font: FontInfo`, `warnings: list[str]`; `frame(n: int) -> PIL.Image.Image | None` (None = transparent); `state_key(n: int) -> tuple` (equal keys ⇒ identical images, used for reuse).
  - Per cue, the renderer lays out once: wrap at the preset size; if `wrap` returns None or a line is wider than 900 px (×scale), step the size down by 4 px to 48 px; if still too wide, append warning `f"cue at {cue.s:.2f}s too wide at 48px"` and scale the line image down to fit 900 px.
  - Text drawing: `ImageDraw.text(..., font=ImageFont.truetype(path, px, index=i, layout_engine=ImageFont.Layout.RAQM), stroke_width, stroke_fill, language="th" if thai)`; shadow = text alpha blurred (`GaussianBlur`) offset by `dy`. Karaoke draws each word at its measured x-offset so the highlighted word can change colour and scale about its own centre.

- [ ] **Step 1: Write failing tests**

```python
class RenderTests(unittest.TestCase):
    def setUp(self):  # Thai cues from a fixed list of 3 chunks via layout.split_thai + build_cues per preset
    def test_all_presets_load(self):
        for p in ["karaoke", "pop", "boxed", "minimal"]: self.assertEqual(render.load_preset(p, {})["kind"], p)
    def test_frame_inside_safe_area(self):
        for p in [...]:
            r = render.Renderer(render.load_preset(p, {}), cues, True, 1080, 1920, 30, None)
            im = r.frame(int(cues[0].s * 30) + 2); x0, y0, x1, y1 = im.getchannel("A").getbbox()
            self.assertGreaterEqual(x0, 90); self.assertLessEqual(x1, 990); self.assertGreaterEqual(y0, 250); self.assertLessEqual(y1, 1500)
    def test_blank_between_cues(self): # a frame before the first cue → None
    def test_karaoke_highlight_moves(self): # two frames inside one cue during different words → different state_key and different pixels
    def test_long_token_shrinks(self):
        r = render.Renderer(render.load_preset("pop", {}), [layout.Cue([layout.Word("ก"*60, 0, 1, " ")], 0, 1)], True, 1080, 1920, 30, None)
        im = r.frame(3); x0, _, x1, _ = im.getchannel("A").getbbox(); self.assertGreaterEqual(x0, 90); self.assertLessEqual(x1, 990)
        self.assertTrue(r.warnings)
    def test_english_upper(self): # karaoke EN cue renders; state uses "QUICK" text (check via r.cue_text(0) == "THE QUICK BROWN")
```
(Add `cue_text(i) -> str` to the Renderer interface for that test: the displayed text of cue i after `upper_en` / `strip_punct`.)

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Write the four JSON presets and `render.py`.**
- [ ] **Step 4: Run, expect PASS.** Then save one frame per preset to the scratchpad and look at them (Thai marks stacked correctly, no tofu boxes).
- [ ] **Step 5: Checkpoint** — no commit.

---

### Task 4: CLI `subs.py` — project detection, encode, preview, list-fonts

**Files:**
- Create: `kit/tools/subs.py`
- Test: `kit/tools/test_subs.py` (class `CliTests`)

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  - `project_video(P: str, fps_arg: int | None) -> tuple[int, int, int, int]` → `(width, height, fps, n_frames)`: fps per Global Constraints; size from `frames/f0000.(png|jpg)` else 1080×1920; `n_frames` = number of `frames/f*.(png|jpg)` when any, else `ceil(phrases.json duration * fps)`.
  - `encode(r: Renderer, w, h, fps, n, out_path) -> None` — `ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s WxH -r fps -i - -c:v png -pix_fmt rgba out_path`; frame bytes reused when `state_key` repeats; non-zero exit → `SystemExit` with the last 20 stderr lines.
  - CLI flags: `--preset`, `--font`, `--font-dir`, `--size`, `--y`, `--color`, `--hl`, `--words`, `--box {dark,light}`, `--fps`, `--list-fonts`, `--thai`, `--preview`, `--off`, `--project DIR` (default cwd).
  - `work/subs.json`: `{preset, overrides, font_path, font_index, fps, width, height, frames}`; no `--preset` → reuse it; neither → error "no --preset and no work/subs.json".
  - `--preview`: for each preset, the frame at the middle of the longest cue drawn over the matching video frame (`frames/` image, else mid-grey), labelled with the preset name, 4 across at 0.33 scale → `stills/subs_presets.jpg`. No `subs.mov` written.
  - `--off`: delete `work/subs.mov` (and say so).
  - Prints: font used, warnings, cue count, output path, elapsed seconds.

- [ ] **Step 1: Write failing tests** (temp project dirs, no network, no TTS)

```python
class CliTests(unittest.TestCase):
    def test_project_fps_and_count(self):
        # 2D: piece.json + phrases.json duration 2.0, no frames → (1080,1920,24,48); 3D: 10 jpg frames 540x960 → (540,960,30,10)
    def test_encode_frame_count(self):
        # run subs.py --preset boxed --project tmp on a synthetic EN words.json, duration 2 s
        # ffprobe -count_frames → 60; pix_fmt rgba; work/subs.json written
    def test_reuse_subs_json(self): # second run with no --preset uses boxed
    def test_missing_words(self):   # exit code != 0 and "stage 4" in stderr
    def test_off(self): ...
```
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement `kit/tools/subs.py`** (`sys.path.insert(0, <repo>/kit)`; argparse; module docstring = usage block from the spec).
- [ ] **Step 4: Run, expect PASS.** Also `.venv/bin/python kit/tools/subs.py --list-fonts --thai` shows Kanit/Prompt/Mitr/Sarabun/Noto/Thonburi.
- [ ] **Step 5: Checkpoint** — no commit.

---

### Task 5: `finish.sh` overlay and `status.py`

**Files:**
- Modify: `kit/tools/finish.sh` (both encode branches), `kit/tools/status.py` (`checks`, `checks_2d`)
- Test: `kit/tools/test_subs.py` (class `FinishTests`)

**Interfaces:**
- `finish.sh`: when `work/subs.mov` exists and `NOSUBS` is unset: count its frames (`ffprobe -count_frames`) and the frame sequence's (`ls frames/f*.(png|jpg) | wc -l`, or `FRAMES` glob); `|a-b| > 1` → print `subs.mov has A frames, video has B: re-run subs.py` and exit 1. Otherwise add `-i work/subs.mov` and `-filter_complex "[0:v][<i>:v]overlay=format=auto[v]" -map "[v]"` (subs input index 1 in the silent branch, 2 in the mixed one). Print `subs: overlaid work/subs.mov` or nothing.
- `status.py`: helper `subs_checks(j, out_path)` yields, only when `SCRIPT.md` has a `^\s*\**subs\**\s*:` line: `(exists(subs.mov) and mtime(subs.mov) >= mtime(words.json), "work/subs.mov newer than the voice timing", "subs (subs.py)", next_file)` and makes the final out check also require `mtime(out) >= mtime(subs.mov)`. `next_file` = `7-render.md` (3D) / `5-build-2d.md` (2D).

- [ ] **Step 1: Write failing tests**

```python
class FinishTests(unittest.TestCase):
    # temp project: 30 jpg frames 108x192 (solid colour), no mix_raw.wav; a projects/<tmp> symlink is not needed:
    # run finish.sh with cwd = temp dir; ROOT computed as ../.. → create the temp dir two levels deep under a temp root
    def test_finish_overlays_subs(self):   # subs.mov from subs.py (--fps 30) → mp4 frame 15 differs from the source jpg in the subtitle band
    def test_finish_length_mismatch(self): # subs.mov with 20 frames vs 30 → exit 1, "re-run subs.py" in output
    def test_nosubs(self):                 # NOSUBS=1 → mp4 frame equals source (PSNR > 40)
    def test_status_flags_stale_subs(self):# SCRIPT.md with "Subs: karaoke", subs.mov older than words.json → status line "✗ work/subs.mov ..."
```
(status test: call `status.checks` via import with `ROOT` monkeypatched to the temp root.)

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Edit `finish.sh` and `status.py`.**
- [ ] **Step 4: Run, expect PASS**; also `.venv/bin/python kit/tools/status.py --all` still runs for the real projects.
- [ ] **Step 5: Checkpoint** — no commit.

---

### Task 6: Skill and docs wiring

**Files:**
- Modify: `.claude/skills/cartoon-short/SKILL.md`, `stages/0-preflight.md`, `stages/1-intake.md`, `stages/5-build-2d.md` (finish step, line ~48), `stages/7-render.md`, `kit/README.md`

Exact content (English, the skill's terse style):
- `SKILL.md`: tool list line adds `subs.py`; rule becomes "No narration subtitles unless the user asks; when asked, always burn them with `kit/tools/subs.py` (presets karaoke, pop, boxed, minimal), never draw them into the scene." Routing rows: `"ใส่ซับ", "เปลี่ยนซับ", "ซับแบบอื่น", "เปลี่ยนฟอนต์ซับ"` → `subs (7-render.md → Subtitles; 2D: 5-build-2d.md)` → `finish.sh only (frames stay)`. "offer tweaks, captions" → "offer tweaks, subtitles (`subs.py`)".
- `0-preflight.md`: requirements now include pythainlp; `bash kit/tools/get_fonts.sh` once (Kanit, Prompt, Mitr, Sarabun, Noto Sans Thai into git-ignored `kit/fonts/`).
- `1-intake.md`: new bullet **Subtitles:** none (default) or karaoke / pop / boxed / minimal (one line each, from the spec table); optional font. Note in `SCRIPT.md` as `Subs: <preset> [font]`.
- `7-render.md`: a **Subtitles** paragraph before the finish bullet: when `SCRIPT.md` has `Subs:` → `$PY $K/subs.py --preview` (look at `stills/subs_presets.jpg`), `$PY $K/subs.py --preset <p> [--font ...]`, then `finish.sh`; changing preset/font = `subs.py` + `finish.sh` only; `--list-fonts --thai`; `--font-dir`; `NOSUBS=1`; voice changed → re-run `subs.py`.
- `5-build-2d.md`: same two commands before `FPS=24 bash $K/finish.sh`, pointing to `7-render.md → Subtitles` for options.
- `kit/README.md`: a **Subtitles** section: what it does, the four presets, add a preset (copy a JSON in `kit/subs/presets/`, keys listed), add fonts (`kit/fonts/` or `--font-dir`), tests (`.venv/bin/python kit/tools/test_subs.py -v`).

- [ ] **Step 1: Make the edits.**
- [ ] **Step 2: Verify** — `grep -n "subs.py" .claude/skills/cartoon-short/SKILL.md .claude/skills/cartoon-short/stages/*.md kit/README.md` shows every file above; every command in the docs runs (`--help`, `--list-fonts --thai`).
- [ ] **Step 3: Checkpoint** — no commit.

---

### Task 7: Real run on `plara-war` (verification only)

- [ ] **Step 1:** `cd projects/plara-war && ../../.venv/bin/python ../../kit/tools/subs.py --preview` → look at `stills/subs_presets.jpg`: all four presets legible, Thai marks correct, inside the safe area, no clash with the scene's own signs. Fix in Task 3 code if not.
- [ ] **Step 2:** For each preset: `subs.py --preset <p>` then `bash ../../kit/tools/finish.sh "<Title from status.py>"` into the scratchpad copy (`cp` the MP4 to the scratchpad as `plara-war-<p>.mp4` after each run, so `out/plara-war.mp4` ends as the user's choice). Finish QA output unchanged (loudness I ≈ −14, no new freeze/black).
- [ ] **Step 3: Sync check:** for 5 cues spread over the video, extract the frame at `floor(s*30)` and at `floor(s*30) - 1` from the MP4; the subtitle (or highlighted word for karaoke) is present on the first and absent/previous on the second. Look at the pairs.
- [ ] **Step 4:** English: synthetic 6-word `words.json` in a temp project with 60 grey frames → karaoke and pop render, uppercase, sync as above.
- [ ] **Step 5:** Full test run `.venv/bin/python kit/tools/test_subs.py -v` → all pass; `bash -n kit/tools/finish.sh kit/tools/get_fonts.sh`; report results truthfully to the user, restore `out/plara-war.mp4` without subs (`NOSUBS=1` finish) unless the user picks a preset, and hand the four sample MP4 paths to the user.
