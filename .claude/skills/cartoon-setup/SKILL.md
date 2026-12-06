---
name: cartoon-setup
description: Use on the first run of this cartoon-shorts repo on a machine, or when a pipeline tool is missing or fails (bun, Playwright Chromium, the Python .venv, ffmpeg, fonts, FluidSynth soundfont, whisper.cpp, .env API keys). Triggers include "ติดตั้ง", "setup", "เครื่องใหม่", "รันไม่ได้", "หา ffmpeg ไม่เจอ".
---

# Cartoon shorts: setup (preflight)

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first). Inside a video folder: `R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools`.

Run on the first use on a machine, or when a tool fails.

- `bun install` (Playwright) and `bunx playwright install chromium` if the browser is missing.
- `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt` (numpy, Pillow, pythainlp, pedalboard). For Thai uploaded voices also `-r requirements-optional.txt` (faster-whisper).
- Fonts: `bash kit/tools/get_fonts.sh` once (Kanit, Prompt, Mitr, Sarabun, Noto Sans Thai, Mali, Itim, Sriracha, Trirong, STIX Two Text, JetBrains Mono; all SIL OFL, into git-ignored `kit/fonts/`). Required: render, export, langcheck and `subs.py` use only these, never system fonts.
- Sound kit (`cartoon-produce` stage 6): `brew install fluid-synth` and `bash kit/sound/get_soundfont.sh` once (GeneralUser GS, ~32 MB, git-ignored `kit/soundfonts/`); pedalboard comes with requirements.txt. `bash kit/sound/get_soundpacks.sh` fetches the Kenney CC0 packs (git-ignored `kit/soundpacks/`). Optional `FREESOUND_API_KEY` in `.env` for `sfxlib.py fetch`.
- Node >= 22.6 and ffmpeg on PATH. `.env` with `ELEVENLABS_API_KEY` and/or `PAXA_API_KEY` (copy `.env.example`); if missing, ask the user to add it themselves.
- Thai TTS check (`cartoon-produce` stage 4) uses whisper.cpp: `whisper-cli` on PATH (`brew install whisper-cpp`) plus a model. If no `ggml-*.bin` exists, download `ggml-large-v3-turbo.bin` (~1.6 GB, from huggingface.co/ggerganov/whisper.cpp) once into the session scratchpad.
- Git: `git config core.hooksPath .githooks` once per clone (the pre-push guard: only `main` is pushed, never `accounts/`, `archive/`, `sponsors/`, `references/` or `.env`). Daily work goes on a local branch (`git switch -c local`) that is never pushed.
- Check: `$PY kit/ops/status.py --all` lists every account and video and the stage it is at.

Next: back to the skill that needed the tool; on a fresh clone with no account → `cartoon-account`.
