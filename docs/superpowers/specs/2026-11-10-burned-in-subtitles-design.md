# Burned-in subtitles (subs.py) — design

Date: 2026-11-10 · Status: draft for review

## Goal
Burn narration subtitles, synced to the voice-over, into the finished vertical short. Platform-style presets (karaoke, pop, boxed, minimal), Thai and English, fonts chosen by name or path from several folders. Works for both looks (3D toon and kit/animate 2D) and is wired into the `cartoon-short` skill.

Success: from `projects/<slug>/`, `subs.py --preset <name> [--font ...]` then `finish.sh` gives `out/<slug>.mp4` with subtitles that start on the frame their words start, read well on a phone, stay clear of platform UI, and never break a Thai word across lines. Changing preset or font needs no frame re-render.

## Decisions (from the user)
- Output: burn-in only (no `.srt`, no second clean MP4).
- Presets in the first set: karaoke, pop, boxed, minimal.
- Fonts: several sources, plus free Thai OFL fonts downloaded by `kit/tools/get_fonts.sh`.
- Approach A: a transparent overlay video composited during the existing encode.

## Architecture
```
work/words.json ──► subs.py ──► work/subs.mov (RGBA) ──► finish.sh (overlay in its one encode) ──► out/<slug>.mp4
                      ▲
        kit/subs/presets/*.json  +  kit/subs/fonts.py (kit/fonts/, --font-dir, system)
```

### New files
| file | purpose |
|---|---|
| `kit/tools/subs.py` | CLI. Load timing → build cues → draw each frame with Pillow (raqm layout) → pipe raw RGBA to ffmpeg → `work/subs.mov` (`-c:v png` in mov, keeps alpha). Frames with no subtitle reuse one cached blank frame; frames whose drawn state is unchanged reuse the previous image. |
| `kit/subs/presets/{karaoke,pop,boxed,minimal}.json` | Preset values (size, colours, stroke, shadow, box, y, words per cue, animation). A new preset = copy a JSON and edit; no code change. |
| `kit/subs/fonts.py` | Font resolver and Thai coverage check. |
| `kit/subs/layout.py` | Cue building, Thai segmentation, per-word time split, line wrapping (kept out of the CLI so tests import it). |
| `kit/tools/test_subs.py` | stdlib `unittest` tests. |
| `kit/tools/get_fonts.sh` | Downloads Kanit, Prompt, Mitr, Sarabun, Noto Sans Thai (OFL, from the google/fonts GitHub repo) into `kit/fonts/` (git-ignored) when absent. |

### CLI (from `projects/<slug>/`)
```
$PY $K/subs.py --preset karaoke [--font "Kanit Black"] [--font-dir ~/my-fonts] [--size 1.1] [--y 1180]
               [--color #FFFFFF] [--hl #FFE14D] [--words 3] [--box dark|light] [--fps N]
$PY $K/subs.py --list-fonts [--thai]
$PY $K/subs.py --preview            # every preset on one beat of this project → stills/subs_presets.jpg
$PY $K/subs.py --off                # remove work/subs.mov
bash $K/finish.sh "<Title>"         # overlays work/subs.mov when present; NOSUBS=1 skips it
```
- fps: 24 when `piece.json` exists (2D), else 30; `--fps` overrides. Frame count = the frames in `frames/` when present, else `ceil(duration * fps)` from `phrases.json`.
- Language: Thai when the text has Thai characters, else English.
- The resolved settings (preset, overrides, font file) are written to `work/subs.json`; running `subs.py` with no `--preset` reuses them.

### Timing
- Source: `work/words.json` (`[{w, s, e}]`).
- English (ElevenLabs) entries are real words: used as they are.
- Thai (Paxa) entries are phrase chunks. Each chunk is segmented with `pythainlp` (`newmm`, added to `requirements.txt`). The chunk's `[s, e]` is split across its words in proportion to grapheme count; the pieces sum exactly to the chunk span.
- Cues start on the frame of their first word's `s` (`floor(s * fps)`), no delay. A cue holds until the next cue starts or `e + 0.25 s`, whichever is first.
- Lines break only at word boundaries (Thai: pythainlp words; English: spaces).
- Text is shown as written in `words.json`. Karaoke and pop drop trailing `.,!?` per word; boxed and minimal keep punctuation.

## Presets
Shared rules: canvas 1080×1920 (scaled for other sizes); safe area x 90–990, y 250–1500; minimum text size 60 px (auto-shrink floor 48 px); line height 1.45 for Thai, 1.15 for English.

| preset | y (text centre) | per cue | look | motion |
|---|---|---|---|---|
| karaoke | 1180 | 2–4 words, ≤ 22 chars, 1–2 lines | bold (EN uppercase), 84 px, white, 10 px black stroke, soft shadow | the spoken word turns `#FFE14D` and scales to 1.08×; spoken words return to white |
| pop | 960 | 1 word (Thai: one pythainlp word; words < 2 graphemes merge with the next) | bold/black, 120 px, white, 12 px black stroke; every 4th word yellow or green, alternating | scale 0.6× → 1.12× → 1.0× over 5 frames |
| boxed | 1250 | the phrase, ≤ 2 lines, ≤ 26 chars a line | semibold 64 px, black on a white rounded box hugging each line (`--box dark`: white on 70 % black) | fade + rise 12 px over 4 frames |
| minimal | 1380 | the phrase, ≤ 2 lines | regular/medium 58 px, white, 6 px blur shadow at 60 %, no stroke | fade in/out over 3 frames |

Default fonts — Thai: karaoke/pop `Kanit Bold` / `Kanit Black`, boxed `Prompt SemiBold`, minimal `Sarabun Medium`. English uses the same families (they include Latin). If missing: fall back to `Thonburi` (TH) / `Helvetica Neue` (EN) and print a warning naming `get_fonts.sh`.

## Fonts
- Search order: `--font-dir` → `kit/fonts/` → `~/Library/Fonts` → `/Library/Fonts` → `/System/Library/Fonts` (+ `Supplemental`).
- `--font` takes a path, a file name, or a family + style name (`Kanit Bold`); matching is case-insensitive on the font's own family/style names (read with Pillow's `ImageFont.truetype(...).getname()`, no extra dependency), `.ttc` collections included.
- Thai check: the font must render Thai glyphs (U+0E01, U+0E35, U+0E48 have non-empty, non-.notdef masks). A Thai short with a non-Thai font is an error listing the first five Thai-capable fonts found.
- `--list-fonts [--thai]` prints name, style, Thai yes/no and path.

## finish.sh change
When `work/subs.mov` exists and `NOSUBS` is unset, add it as an input and composite with `[0:v][s:v]overlay=format=auto` in the existing encode (silent and mixed branches). Before encoding, compare its frame count with the frame sequence; a difference of more than one frame stops with "re-run subs.py". Everything else (loudness, QA, copy to `<repo>/out/`) is unchanged.

## Skill wiring (`cartoon-short`)
- `stages/1-intake.md`: one question in the intake batch: subtitles? which preset (default none). Stored as a `Subs: <preset> [font]` line in `SCRIPT.md`.
- `stages/7-render.md` and the finish step of `stages/5-build-2d.md`: when `SCRIPT.md` has `Subs:`, run `subs.py --preview`, look at it, run `subs.py`, then `finish.sh`.
- `SKILL.md`: rule stays "no captions unless the user asks", plus "when asked, always use `subs.py`; never draw narration subtitles into the scene". Routing table: "ใส่ซับ", "เปลี่ยนซับ", "ซับแบบอื่น", "เปลี่ยนฟอนต์ซับ" → subs step, then `finish.sh` only (frames stay). Add `subs.py` to the tool list; "offer captions" points to it.
- `status.py`: a ✓/✗ line for `work/subs.mov` only when `SCRIPT.md` has `Subs:`, and a warning when it is older than `work/words.json`.
- `kit/README.md`: a short Subtitles section (add a preset, add fonts).
- `stages/0-preflight.md`: `requirements.txt` now includes `pythainlp`; run `bash kit/tools/get_fonts.sh` once. `.gitignore`: `kit/fonts/`.

## Errors
- No `work/words.json` → error: run stage 4 first.
- Font not found, or no Thai glyphs for a Thai short → error with Thai-capable suggestions.
- A line wider than the safe area after wrapping → shrink to fit down to 48 px; still too wide → warning with the cue time.
- `subs.mov` length mismatch → `finish.sh` stops (see above).
- ffmpeg pipe failure → error with ffmpeg's stderr tail.

## Testing
- `test_subs.py`: Thai and English cue building never split a word; Thai time split sums to the chunk span and is monotonic; font resolution by name, path and `--font-dir`; Thai coverage check (Thonburi yes, an EN-only font no); every preset loads; a rendered frame is non-empty and its alpha bbox sits inside the safe area.
- Real runs: all four presets on `projects/plara-war` (Thai Isan, 54 s) with `--preview`, inspected by eye; frames pulled from the final MP4 at cue start times checked against `words.json`; `finish.sh` QA (loudness, freeze/black) unchanged. English: a short synthetic `words.json` (no TTS call, no credits).

## Out of scope
`.srt`/`.vtt` export, translation/dual-language subs, per-shot repositioning to dodge on-screen action, emoji or keyword icons.
