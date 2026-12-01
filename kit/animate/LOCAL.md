# kit/animate: local copy of cth9191/animate

Source: https://github.com/cth9191/animate, `plugins/animate/skills/animate/` at commit `7e5eb56` (v0.4.0), MIT (`LICENSE`).
It is not installed as a plugin. The `cartoon-produce` skill drives it through `.claude/skills/cartoon-produce/stages/5-build-2d.md`.
`SKILL.md` here is the upstream reference for the engine. Our pipeline (intake, voice, mix, finish) overrides its flow.

## Local changes (keep when updating from upstream)
- **OFL fonts only** (was: Thai fallbacks after the upstream system-font stacks). Every font stack names only SIL OFL families from `kit/fonts/` (`bash kit/tools/get_fonts.sh`): hand/marker `"Mali", "Itim", "Sriracha", cursive`; sans `"Prompt", "Kanit", sans-serif`; heavy print (riso) `"Kanit", sans-serif`; serif (math) `"STIX Two Text", "Trirong", serif`; mono `"JetBrains Mono", "Sarabun", monospace`. Files: `kit/core.js`, `kit/board.js`, `styles/*/kit.js`, `styles/*/demo/src/head.html`, `templates/*/src/head.html`, `examples/*/src/head.html`, `tools/gallery.mjs`, the math, isometric and sketchbook `STYLE.md`.
- **`tools/export.mjs`** loads the kit fonts into each page (`kit/tools/kitfonts.mjs`: FontFace from bytes, since `build.mjs` forbids URLs) and fails on text drawn with any other font or a character they lack. Its narration-preview captions use Sarabun from `kit/fonts/`.
- **Pixel style Thai** (`styles/pixel/kit.js`): `FONT5` is Latin-only, so any string containing Thai is rasterised in bold Noto Sans Thai at 14 px per scale step and thresholded to whole pixels (`pixThai`, `pixTextThai`). Noto Sans Thai thresholds as cleanly as Thonburi did; Sarabun stacks marks, Kanit/Prompt/Mitr lose loops. Bubbles, captions and tags grow by the measured height of the marks above and below the line (`pixPadTop`/`pixPadBot`). The typing reveal steps by grapheme cluster (`pixLen`).
- **`tools/build.mjs`** injects `VL(id)` / `VW(id, word, n)` next to `VOICE`. Upstream documents these helpers but ships no code for them. `VW` interpolates inside multi-word chunks (Thai TTS spans).
- **`tools/review.mjs`** works without ffmpeg's `drawtext`, which Homebrew's ffmpeg lacks. Its sheets are then unlabelled.

## Not used here
- `tools/voice.mjs` + `voice_words.py` (English-only faster-whisper, per-line takes). Use `kit/tools/animate_voice.py` instead: it reads `tts.py`/`timing.py` output.
- The `"voice"` / `"music"` mix in `export.mjs`, which ducks the music under the voice. We mix the score stems with `kit/tools/mix.py` and finish with `kit/tools/finish.sh` (`FPS=24`).
