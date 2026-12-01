# Stage 5 (2D): Build, sound and render a 2D-style piece

Part of the `cartoon-produce` skill. Rules in `.claude/skills/cartoon-short/RULES.md` apply. This file replaces stages 5, 6 and 7 when intake chose a **2D look**. Inside a project: `PY=$R/.venv/bin/python`, `K=$R/kit/tools`, `A=$R/kit/animate`.

The 2D engine is `kit/animate/` (cth9191/animate, MIT, local changes listed in `kit/animate/LOCAL.md`). It draws everything on one `<canvas>` with a style kit and joins worlds with shape morphs. Its own docs are the reference: `$A/SKILL.md` (the flow, VOICE, formats, springs), `$A/craft.md` (motion and sound rules), `$A/grammar/` (story formats, frame checklist), `$A/styles/<style>/STYLE.md` (the look's rules and helpers). Read the chosen style's `STYLE.md` and its demo `src/` before drawing. Skip the parts of `$A/SKILL.md` that conflict with this file: we don't use its intake, ElevenLabs connector, `voice.mjs` or its voice mix.

| style | the look | Thai text |
|---|---|---|
| `cut-paper` | torn paper, drop shadows, crayon, characters with faces | Mali (hand) |
| `crosshatch` | sketchy boiling ink, hatch shading, warm paper | Mali (hand) |
| `riso` | three-ink risograph, halftones, misregistration | Kanit Black (heavy) |
| `sketchbook` | graphite and one accent colour, hand lettering | Mali (hand) |
| `math` | manim-style black stage, axes, colour-coded variables | Trirong (serif; Latin math in STIX Two Text) |
| `pixel` | low-res eras, Bayer dither, 4- or 16-colour palettes | rasterised bold Noto Sans Thai, thresholded to whole pixels |
| `isometric` | constant hairline isometric line art, one dark accent | Prompt (sans), JetBrains Mono + Sarabun (mono) |
| `flat` | flat vector comedy (the ถ้าหาก look): no outlines, round-headed people with joined limbs, sign plates and speech bubbles | Kanit (heavy sans) |

Every font is an SIL OFL font from `kit/fonts/` (`bash kit/tools/get_fonts.sh`); no system fonts. The renderer loads them into the page and fails on any text drawn with another font or a character they lack, such as an emoji (`kit/tools/kitfonts.mjs`, also run by langcheck).

### 2D.0 Setup
`bash kit/tools/setup.sh <account>/<slug> --style <style>` (from the repo root) copies the style's demo `piece.json` and `src/` into `accounts/<account>/<slug>/`. Set `"title"` in `piece.json`. Keep `"voice"` and `"music"` **out** of `piece.json`: our mix is done by `mix.py` (no ducking).

### 2D.1 Beat plan (`work/PLAN.md`)
One row per voice line (2D.2 prints the lines): time, what happens, the bridge into the next beat (a morph, a hard cut), the SFX cue. Use `$A/grammar/FORMATS.md` to pick the plot engine (a history is a chronology joined by morphs, a comedy beat-cuts). Illustrate every sentence literally; props carry the jokes. The payoff lands on the last word.

### 2D.2 Voice bridge
`$PY $K/animate_voice.py` → `voice/voice.wav` and `voice.json` (lines `l1..lN` split at sentence ends, words = the TTS word spans; Thai spans are phrases). The build injects it as `VOICE`, plus:
- `VL('l3')` → `{ t0, t1, words }`
- `VW('l3', 'ไขฝา')` → when that word starts, interpolated inside a Thai span by character position. Cue reactions 0-3 frames before it.

In `src/head.html` set `const DURATION = VOICE.duration;` and leave `TIMELINE.narration: []` empty (the score would duck its music under those lines; our mix rule is no ducking). The voice is the clock. Keep `FPS = 24` (the styles animate on 2s). Never re-time the voice.

### 2D.3 Build
Rewrite `src/head.html` (TIMELINE, eras, cameras), `src/scenes.js`, `src/bridges.js` for the story. Draw with the style's kit only (one style per piece). Then:
- `node $A/tools/build.mjs .` → `index.html` (checks: compiles, no URLs or data: URIs).
- `node $A/tools/tile.mjs . stills/tile.png <frames...>` across every morph and cut; it also checks determinism.
- No captions of the narration unless the user asks. Style tags (`Tag(...)`, `pixTag`), signs and labels are fine; they read in Thai.

### 2D.4 Look check
`node $A/tools/still.mjs . <t1,t2,t3> stills/look.png --scale 0.5` for 2-4 of the most different beats, and `node $A/tools/storyboard.mjs` for every beat (`TIMELINE.board`). Look at them against the style's `STYLE.md` checklist and `$A/grammar/FRAME.md`. Run `node $K/langcheck.mjs`: every demo and template draws English (caption strips like `capStrip('the spark wakes up')`, tags, `pixText('SCORE')`), so a leftover string FAILS here. Math symbols are fine: `--allow cos,sin`. Run `node $A/tools/textcheck.mjs .`: Thai is wider than the English demos, so a caption can run off the frame. Shorten the text or lower its scale. Fix what's off before the export.

### 2D.5 Export
`node $A/tools/export.mjs . --no-captions` → `frames/f0000.png...` at 24 fps, `renders/stem-music.wav`, `renders/stem-sfx.wav` (the score in `src/score.js`, see `$A/craft.md` → Sound). `node $A/tools/review.mjs .` gives contact sheets and the cut, morph and text checks; ignore its LUFS line (our mix comes next).

### 2D.6 Sound
`$PY $K/mix.py voice.mp3 renders/stem-music.wav renders/stem-sfx.wav` → `mix_raw.wav` (music −6 dB and SFX ≤ −6 dB under the voice, no ducking). If the score should be quieter, add `--music-db -9`.

The style's score is the default. To use the sound kit (`kit/sound/README.md`; rules and costs in `6-sound.md` 6.1-6.3) on a 2D piece, copy `$R/kit/sound/audio_template.py` to `audio.py` and build from the renders: `mus = fit(load("renders/stem-music.wav"))` or a `music.style(...)` bed instead of it, `s = fit(load("renders/stem-sfx.wav"))` plus library samples on top. Times are seconds from `TIMELINE` (not `F()`, which is frames/30). Then `$PY audio.py && $PY $K/mix.py voice.mp3 music.wav sfx.wav`.

### 2D.7 Finish
`node $K/langcheck.mjs` must PASS. Subtitles (`Subs:` in `SCRIPT.md` or asked): `$PY $K/subs.py --preview`, then `$PY $K/subs.py --preset <p>` (it reads 24 fps from `piece.json`; options in `7-render.md` → Subtitles). Then `FPS=24 bash $K/finish.sh "<Title>"` → `out/<Title>.mp4` kept as the next `versions/vN.mp4` (logged in `VIDEO.md`), loudness, QA. Look at `out/qa_sheet.jpg`. A pixel morph passes through its near-black paper for a few frames, so QA may flag a ~0.25 s `black_start` at each morph. That one is expected; any other black or frozen span is a bug.

`$PY $R/kit/ops/status.py <account>/<slug>` tracks these steps for 2D projects (it sees `piece.json`).

Deliver as in `7-render.md` → Deliver (path, what each scene shows, `Status: review`).

Next: wait for the user to review the MP4. A change → the 2D step that owns it (2D.3-2D.7). Approved for posting → the `cartoon-publish` skill.
