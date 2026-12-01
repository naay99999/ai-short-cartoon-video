# kit

Engine and tools used by the `cartoon-*` skills (`.claude/skills/`, start at `cartoon-short/SKILL.md`).
Based on cartoon-short-kit (three.js in headless Chromium, no Remotion) and the Pen/toon library of
[mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT).

- `engine/` renderer (`main.js`), painted textures (`paint.js`), cast (`roman.js`), motion helpers (`motion.js`),
  time warp (`warp.js`: drive a finished `story.js` with a re-voiced or translated take)
- `vendor/` three.js r160 (MIT, see `three.LICENSE`) and `toon.ts`
- `example/soldier/` "The Soldier Who Never Left": `story.js` shot plan (copied into every new project) + its original numpy-synth `audio.py`
- `sound/` the sound kit (stage 6): FluidSynth music styles (`music.py`), the SFX library (`sfxlib.py` → `sounds/`),
  Eleven Music (`music_ai.py`), helpers and effects (`soundkit.py`), synth fallbacks (`synth.py`); see `sound/README.md`
- `example/sugar-gate/` "ไขมันโดนใส่ร้าย" (Thai, 52 s): five sets in one scene, a 1960s cast (`roman.js`), Thai sign painters (`paint.js`), `SCRIPT.md` with sources and `PLAN.md`. Reference only, not copied by `setup.sh`
- `animate/` the 2D engine: 7 styles (cut-paper, crosshatch, riso, sketchbook, math, pixel, isometric) from
  [cth9191/animate](https://github.com/cth9191/animate) (MIT), with Thai text support (local changes: `animate/LOCAL.md`),
  used by `cartoon-produce/stages/5-build-2d.md`. `tools/animate_voice.py` turns our voice into a 2D piece's `voice.json`.
- `showcase/` one 9 s story in every look, `1-3d-toon` … `9-isometric-dark`; `render-all.sh` writes `_sandbox/styles/*.mp4` (not in git)
- `tools/` `setup.sh <account>/<slug>` (new video folder; `--style <2d style>` for a 2D piece), `tts.py` (ElevenLabs or Paxa voice + timings),
  `pauses.py` (silence after chosen phrases, timings shifted), `timing.py` (timings for uploaded voices),
  `render.mjs` (frames, Metal GPU with CPU fallback), `sheet.py` (contact sheets), `mix.py` (level-locked mix),
  `finish.sh` (loudness, encode, QA; overlays `work/subs.mov`; keeps `versions/vN.mp4` + logs `VIDEO.md`), `subs.py` (burned-in subtitles), `get_fonts.sh` (subtitle fonts); tests in `tools/tests/`
- `ops/` account work on top of the video folders: `status.py` (stage of every account and video), `plan.py` (posting plan,
  `plan.csv`), `metrics.py` (platform numbers, `metrics.csv`), `acct_engine.py` (one shared 3D engine per account); tests in `ops/tests/`
- `subs/` subtitles synced to the voice, drawn with Pillow (raqm) into a transparent `work/subs.mov` that `finish.sh`
  overlays in its one encode (no libass needed). Timing from `work/words.json`; Thai chunks are cut into words with
  pythainlp and share the chunk's time by grapheme count; lines break only between words.

## Subtitles

From `accounts/<account>/<slug>/`: `$PY $K/subs.py --preview` (all presets on the short's frames → `stills/subs_presets.jpg`),
`$PY $K/subs.py --preset karaoke [--font "Kanit Black"]`, then `finish.sh`. `--help` lists every flag.

| preset | look |
|---|---|
| `karaoke` | 2-4 words, bold white with a black outline, the spoken word turns yellow and grows |
| `pop` | one big word at a time in the middle, bouncing in; every 4th word yellow or green |
| `boxed` | the phrase on rounded boxes hugging each line (TikTok's own caption look); `--box dark` for white on black |
| `minimal` | the phrase low on the frame, plain white with a soft shadow |
| `outline` | the boxed layout without the box: white with a dark outline and soft shadow (reads over busy close-ups) |

English (space-separated) phrase cues follow clauses: they break at commas, sentence ends and pauses and fill up to
two lines; a long clause splits into even pieces. Thai keeps one spoken chunk line per cue.

- **New preset:** copy a file in `subs/presets/` and edit it. Keys: `kind` (which drawing: karaoke, pop, boxed,
  minimal, outline), `mode` (`words` = N words a cue, `phrase` = spoken chunks), `words`, `max_chars`, `max_lines`, `y`, `size`
  (px at 1080x1920), `fonts_th` / `fonts_en` (tried in order), `color`, `hl` + `hl_every`, `stroke`, `stroke_color`,
  `shadow` (`blur`, `alpha`, `dy`), `box` (`fill`, `alpha`, `radius`, `pad_x`, `pad_y`), `upper_en`, `strip_punct`,
  `anim` (`type` hl/pop/rise/fade, `frames`, `peak`). Use it with `--preset <path to the json>` or drop it in `subs/presets/`.
- **Fonts:** `--font` takes a name (`"Kanit Bold"`), a file name or a path. Search order: `--font-dir`, `kit/fonts/`
  (`bash kit/tools/get_fonts.sh` fills it with free Thai fonts), `~/Library/Fonts`, `/Library/Fonts`, system fonts.
  A Thai short refuses a font without Thai glyphs. `subs.py --list-fonts --thai` shows what is usable.
- **Tests:** `.venv/bin/python kit/tools/tests/test_subs.py -v` (needs the fonts and ffmpeg; no network).
