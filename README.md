# Claude Animated Shorts

A project-local Claude Code skill that makes vertical animated cartoon shorts **end to end**:
idea → script → voiceover (ElevenLabs or Paxa Labs) → 3D cartoon picture → music + SFX → finished MP4.
English or Thai.

The look: flat 2D bean-head characters with ink outlines in a colourful, inked, painted three.js world, with
depth of field and gliding cameras. 1080x1920, 30 fps. Rendered locally in headless Chromium on the Mac GPU
(about 0.02-0.1 s per frame on Apple silicon). No AI video generator and no Remotion.

## Setup (once)
Needs macOS (or Linux), Node >= 22.6, Bun, Python 3, ffmpeg.
```bash
bun install                                   # Playwright
bunx playwright install chromium              # if the browser is missing
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cp .env.example .env                          # then put ELEVENLABS_API_KEY and/or PAXA_API_KEY in .env
```
Optional: `.venv/bin/pip install -r requirements-optional.txt` (faster-whisper) for timing uploaded Thai voiceovers.
Pick the TTS provider per language in `config.json` (`tts.provider`, default en → ElevenLabs, th → Paxa Labs), ElevenLabs voices in `tts.voices.en` / `tts.voices.th` and Paxa voices in `tts.paxa.voices`. List voices with `.venv/bin/python kit/tools/tts.py --list-voices --provider paxa`.

## Use
Open Claude Code in this folder and say, for example:
- *"สร้าง account ใหม่ ช่องความรู้วิทยาศาสตร์"*, *"หาไอเดียคลิปถัดไป"*
- *"ทำคลิปการ์ตูน short ภาษาไทย 30 วิ"*
- *"Make a cartoon short about the man who sold the Eiffel Tower"*
- *"ทำคลิป sample-clip ต่อ"*, *"render sample-clip ใหม่"*, *"แก้เสียง sample-clip"* (picks up an existing short)

The skills in `.claude/skills/` (one per phase: setup → account → ideas → produce → publish → learn; start at
`cartoon-short/SKILL.md`) set up the channel, give you 10 ideas, write the script, and **stop once for your approval**. Then it generates the voice, builds and renders the video, mixes the sound and writes
`accounts/<account>/<slug>/versions/vN.mp4`. `.venv/bin/python kit/ops/status.py --all` shows every account and video with its status, current version and pipeline stage.

## Gallery UI
A local web app over `accounts/`: every account, its videos with status and pipeline stage, versions, caption and
script, a player, and status changes (written to `VIDEO.md`). Pages update live when files change.
```bash
bun install
bun run app          # dev: http://localhost:47311 (Vite) + API on 127.0.0.1:47310
bun run app:start    # build the web app, then serve everything on http://127.0.0.1:47310
bun run app:test     # server tests
```
`app/server` (Elysia) reads the files and calls `kit/ops/status.py --json` for the stage; `app/web` is Vite + React +
shadcn/ui + TanStack Router/Query with a typed Eden client. It binds to `127.0.0.1` only.

## Layout
| Path | What it is |
|---|---|
| `AGENTS.md`, `.agents/skills` | For AI agents other than Claude Code: `AGENTS.md` points to `CLAUDE.md`; `.agents/skills` links to `.claude/skills` |
| `.claude/skills/` | Phase skills: `cartoon-short` (router, `RULES.md`, `genres/`), `cartoon-setup`, `cartoon-account`, `cartoon-ideas`, `cartoon-produce` (`stages/`), `cartoon-publish`, `cartoon-learn` |
| `kit/` | Engine, vendored libraries, worked example, tools (see `kit/README.md`) |
| `app/server`, `app/web` | Gallery UI (Elysia API + React app) over `accounts/` |
| `accounts/<account>/ACCOUNT.md` | One folder per social account: niche, look, voice, subs, hashtags (tracked) |
| `accounts/<account>/<slug>/` | One folder per video: work files, `versions/vN.mp4`, `publish/`, `lang/<xx>/` variants (local only; `VIDEO.md` with status and version log is tracked) |
| `_sandbox/` | Tests and style showcase clips (local only) |
| `references/` | Your own reference media for style study (git-ignored); the look values live in `.claude/skills/cartoon-produce/reference/look.md` |
| `config.json` | TTS provider per language, models, voices and settings |

## License
Code and docs: MIT (see `LICENSE`). Built on [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)
(MIT) and three.js (MIT).
