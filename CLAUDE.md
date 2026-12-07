# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is
A self-contained workspace that makes vertical (1080x1920) animated cartoon shorts end to end, in Thai or English:
idea → script → TTS voice → picture (three.js in headless Chromium, or a 2D canvas style) → music (FluidSynth arranger or Eleven Music) + SFX library (`kit/sound/`, `sounds/`; tool table and levels in `kit/sound/README.md`) →
`versions/vN.mp4`. Plus a local gallery web app (`app/`) over the produced videos.

**Making or changing a short always goes through the project skills** in `.claude/skills/`, one per phase:
`cartoon-short` (router; `RULES.md` = content rules: originality, sponsors, Thai-only on-screen text, audio levels,
never re-timing the voice), `cartoon-setup`, `cartoon-account`, `cartoon-ideas`, `cartoon-script` (writes and revises
scripts, also on a reference clip's shape; owns `genres/` = script recipes, whose recipe sections change only with the
user's yes, logged in each genre's `## Changelog`; `SCRIPT.md` records `Genre:`/`Hook:`/`Ending:` for `cartoon-learn`),
`cartoon-produce` (intake → script → voice → picture → sound → render, one `stages/*.md` file at a time, plus a change
table that maps "render ใหม่", "แก้เสียง", "ใส่ซับ" to the stage to start from), `cartoon-publish` (publish kit,
posting plan) and `cartoon-learn` (numbers, lessons). TTS calls cost the user credits: one take per approved script.

## Commands
Package manager is **bun** (root `bun.lock`, workspaces `app/*`). Python is always `.venv/bin/python` (`$PY`).

```bash
# setup (once; full list in .claude/skills/cartoon-setup): bun install; bunx playwright install chromium;
#   python3 -m venv .venv && .venv/bin/pip install -r requirements.txt; bash kit/tools/get_fonts.sh; cp .env.example .env;
#   git config core.hooksPath .githooks   (pre-push guard)

$PY kit/ops/status.py --all                 # every account/video: VIDEO.md status, current version, pipeline stage
$PY kit/ops/status.py <account>/<slug>      # ✓/✗ per stage artifact + NEXT stage file (add --json for machine output)
$PY kit/ops/metrics.py compare <account>    # IG/TikTok/FB readings vs the benchmark (metrics.csv); `votes`, `add`, `show`
$PY kit/ops/plan.py check <account>          # daily posting plan (plan.csv): buffer, gaps, mix; show/add/move/today/posted/due/week
$PY kit/ops/acct_engine.py status <account>  # account engine (sets/main.js): videos linked / frozen / legacy; `link`, `freeze`, `diff`
$PY kit/ops/storage.py report [<account>]  # disk free + size per video; `clean <account>[/<slug>] [--yes]` clears posted clips' rebuildable files
bash kit/tools/setup.sh <account>/<slug>      # new video folder (--style <2d style> for a 2D piece)

# Gallery UI
bun run app          # dev: web http://localhost:47311 (Vite, proxies /api,/media) + API 127.0.0.1:47310
bun run app:start    # build web, serve everything on http://127.0.0.1:47310

# Tests / checks (CI: .github/workflows/test.yml runs `bun run check` + `bun run test`)
bun run test                                       # everything: app tests + kit Python tests (needs .venv, fonts, ffmpeg)
bun run check                                      # typecheck (server + web) + lint
bun run app:test                                   # server (bun test) + web unit tests
cd app/server && bun test test/media.test.ts       # one file;  bun test -t "range a-b"  for one test
cd app/web && bun test src                          # web unit tests only
cd app/server && bun run typecheck
cd app/web && bun run typecheck && bun run lint    # typecheck runs `tsr generate` first; lint = oxlint
bun run test:kit                                   # all Python tests: kit/ops/tests + kit/tools/tests (unittest discover)
$PY kit/ops/tests/test_plan.py -v                  # one file (each test file runs standalone; test_subs needs fonts + ffmpeg)
$PY kit/ops/tests/test_status.py StatusText.test_text_unchanged   # one unittest (Class.method)
```
`kit/ops/tests/testdata/status_golden.json` is the golden text of `status.py`; regenerate it only on purpose with
`$PY kit/ops/tests/test_status.py --write-golden` (the skill parses that text, so changes must be deliberate).

## Architecture

### Video folders are the database
- `accounts/`, `archive/`, `sponsors/` are channel data: local only, git-ignored entirely, never pushed.
- `accounts/<account>/ACCOUNT.md`: niche, look, voice, subs, hashtags as leading `Key: value` lines + Notes.
- `accounts/<account>/<slug>/` (local only): `SCRIPT.md`, `script.txt`, `voice.mp3`,
  `work/` (phrases.json/words.json timing, PLAN.md, subs.mov), `web/` (the 3D project: `story.js` shot plan +
  copied engine) or `piece.json` + `src/` (2D), `frames/`, `music.wav`/`sfx.wav`/`mix_raw.wav`, `versions/vN.mp4`,
  `publish/` (`<slug>.mp4`, `caption.txt`, `cover.jpg`), and `lang/<xx>/` language variants with the same layout.
- `VIDEO.md`: leading `Status:` / `Current:` / `Posted:` (+ Sponsor, Todo, `Series:`, `Review:` …) lines and a `## Versions` log
  (`- vN YYYY-MM-DD  note`). `finish.sh` appends versions; the skill and the gallery set Status. Indented lines continue
  the field above. `Review:` is the gallery's review-queue decision: `passed vN DATE` (Status stays review until
  `cartoon-publish`) or `returned vN DATE — note` (with `Status: script`; the note is the change to make).
- Account engine: an account with `sets/main.js` shares one 3D engine; new videos link `web/` to it
  (`kit/ops/acct_engine.py`, symlinks; `story.js` exports `SETS`), posted ones are frozen to copies, older ones are legacy copies.
- `archive/<account>/` (optional) holds accounts set aside (same layout and git rules): not shown in the gallery or `status.py --all`; move a folder back to `accounts/` to work on it again.
- `_sandbox/` holds tests and showcase clips, never shown as accounts. Paths inside a video folder use
  `R=$(git rev-parse --show-toplevel)` because folders sit at different depths.

### Pipeline (`kit/`)
`kit/tools/` is the per-video pipeline; `kit/ops/` holds the account-level scripts that only read video folders
(`status.py`, `plan.py`, `metrics.py`, `acct_engine.py`). `kit/engine/` is the 3D renderer, `kit/animate/` the vendored
2D engine, `kit/sound/` and `kit/subs/` the audio and subtitle libraries.
`tts.py` (ElevenLabs/Paxa per `config.json`, writes timings; several voices per clip via `@speaker:` lines + `voices.json`) → `pauses.py` → build `web/story.js` on `kit/engine/`
(`main.js` renderer and shader passes, `paint.js`, `roman.js` cast, `motion.js`, `warp.js` to re-drive a finished
story with a new/translated take) → `render.mjs` (Playwright; `GL=metal` default, `GL=swiftshader` for CPU; `RESUME=1`) → `mix.py` (level-locked) →
`subs.py` (Pillow → transparent `work/subs.mov`) → `langcheck.mjs` → `finish.sh` (one loudness gain + limiter, single
encode with subs overlay, QA, version + VIDEO.md log). 2D pieces use `kit/animate/` and `cartoon-produce/stages/5-build-2d.md`
instead of stages 5-7. `status.py` decides the stage purely from which files exist and their mtimes; the first
failing check is the stage.

Skills and code are coupled in one place: `status.py` (`STAGES`) prints `NEXT: .claude/skills/cartoon-produce/stages/<file>`
and `--json` returns the file name, which the gallery shows (`PipelineChecklist`). Renaming or moving a stage file
means updating `status.py` and regenerating the golden file.

### Gallery app (`app/`)
- `app/server` (Elysia on Bun, binds 127.0.0.1): reads the files directly; its only pipeline coupling is the
  `kit/ops/` scripts run with `--json` (`status.py`; `plan.py`/`metrics.py` for the plan page), spawned through
  `src/kit/run.ts` (the single place that spawns processes; SIGKILL on timeout) and cached per video in `src/kit/status.ts` (in-flight dedupe, generation guard, max 4
  parallel). `src/catalog.ts` assembles accounts/videos; `src/fs/video-md.ts` rewrites only the `Status:`/`Posted:`
  lines (atomic, keeps CRLF). `src/live/watch.ts` (recursive fs.watch on `accounts/`, 1 s debounce per video) →
  invalidates the cache → bus → SSE `/api/events`. `/media` serves only `versions/` and `publish/` (realpath
  containment, Range). Status rules live in `src/status-rules.ts` (approved needs `publish/<slug>.mp4`). `publish/comments.json` holds the pinned-comment options (`src/fs/comments.ts`); the post tab picks one and `PUT /api/videos/:a/:s/comment` saves it as `chosen`. `Series:` in VIDEO.md groups the parts of one story on the account page (`web/src/lib/series.ts`).
- Docs page `/docs` (คู่มือ): every workflow in short Thai with prompts to copy, the look gallery and the genres. Its content
  is `web/src/lib/docs.ts`; keep it in step with the skills and README when a phase, trigger phrase, 2D style or genre
  changes. Look images come from `GET /api/samples/3d|2d/<name>` (`kit/example/<name>/stills.jpg`, `kit/animate/styles/<name>/sample.png`).
- Plan page `/<account>/plan` (accounts with a `Plan:` line): calendar (drag a slot to move it; `plan.py move --swap`),
  pipeline board, engagement table, week review. Server `src/kit/plan.ts` + `routes/plan.ts` only run `plan.py` /
  `metrics.py --json` through the runner; `plan.csv`/`metrics.csv` changes (also their `.tmp` renames) emit `account.changed`.
- `app/web` (Vite + React + TanStack Router file routes + TanStack Query + shadcn `base-nova`, i.e. Base UI
  primitives, not Radix): typed client `src/lib/api.ts` via Eden Treaty importing `type App` from `@shorts/server`
  (UI types from `@shorts/server/types`). Eden is created with `parseDate: false` (otherwise date strings become
  `Date`). `src/lib/live.ts` maps SSE events to query keys (`["video", a, s, lang|null]`, `["account", a]`,
  `["accounts"]`) and reconnects itself.
- Media URLs carry `?t=<mtime>` so re-renders bypass the browser cache. The PATCH status union in
  `routes/videos.ts` is written out by hand and must match `STATUSES` in `status-rules.ts`.
- Future direction: the UI runs pipeline stages itself (jobs on top of `app/server/src/kit/run.ts`); `kit/` stays CLI + JSON.

## Conventions specific to this repo
- This file is the main instruction file. `AGENTS.md` points other AI agents here and adds only what differs for
  them; `.agents/skills` is a symlink to `.claude/skills` (one copy of the skills). Change rules here, not there.
- Never print or copy values from `.env` (`ELEVENLABS_API_KEY`, `PAXA_API_KEY`/`PAXALABS_API_KEY`,
  `FREESOUND_API_KEY`).
- Any reference media added under `references/` (frames, videos, transcripts) is private style-study material: keep it git-ignored, never publish or copy it.
- `main` is the public tool for others; daily work happens on the local `local` branch, which is never pushed.
  `.githooks/pre-push` (enable with `git config core.hooksPath .githooks`) refuses branches outside
  `git config shorts.pushBranches` (default `main`) and any commit touching `accounts/`, `archive/`, `sponsors/`,
  `references/`, `_sandbox/` or `.env`. Never `git add -f` channel data; to publish a tool fix, cherry-pick it onto `main`.
- Vendored code (`kit/vendor/`, `kit/animate/` with its `LOCAL.md` change log) keeps its MIT licenses.
