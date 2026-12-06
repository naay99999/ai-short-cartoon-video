# AI Short Cartoon Video

A workspace and a set of AI-agent skills that make vertical animated cartoon shorts **end to end**:
channel setup → idea → script → voiceover (ElevenLabs or Paxa Labs) → 3D or 2D cartoon picture → music + SFX →
finished MP4 → publish kit → reading the numbers. English or Thai.

The look: flat 2D bean-head characters with ink outlines in a colourful, inked, painted three.js world, with
depth of field and gliding cameras. 1080x1920, 30 fps. Rendered locally in headless Chromium on the Mac GPU
(about 0.02-0.1 s per frame on Apple silicon). No AI video generator and no Remotion.

## Install

### 1. Requirements
| Tool | Needed for | macOS | Linux (Debian/Ubuntu) |
|---|---|---|---|
| Bun | package manager, gallery app | `brew install oven-sh/bun/bun` | `curl -fsSL https://bun.sh/install \| bash` |
| Node.js >= 22.6 | render and check scripts (`*.mjs`) | `brew install node` | from nodejs.org or nvm |
| Python 3 (3.12 tested in CI) | TTS, timing, mix, subtitles, status tools | `brew install python` | `apt install python3 python3-venv` |
| ffmpeg | audio and video encode, QA | `brew install ffmpeg` | `apt install ffmpeg` |
| FluidSynth | free music (sound stage) | `brew install fluid-synth` | `apt install fluidsynth` |
| whisper.cpp (optional) | checking Thai TTS takes | `brew install whisper-cpp` | build from github.com/ggerganov/whisper.cpp |

Rendering uses the GPU through headless Chromium (`GL=metal`, the default, on macOS). Without a GPU, set
`GL=swiftshader` when running `kit/tools/render.mjs` (CPU, slower).

### 2. Install the project
Run every command from the repository root.
```bash
bun install                                         # JS dependencies (Playwright, gallery app)
bunx playwright install chromium                    # the headless browser used for rendering
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt           # numpy, Pillow, pythainlp, pedalboard
.venv/bin/pip install -r requirements-optional.txt  # optional: faster-whisper, for uploaded Thai voiceovers
bash kit/tools/get_fonts.sh                         # required: OFL fonts into kit/fonts/ (renders never use system fonts)
bash kit/sound/get_soundfont.sh                     # required for music: GeneralUser GS soundfont (~32 MB) into kit/soundfonts/
bash kit/sound/get_soundpacks.sh                    # optional: Kenney CC0 sound packs into kit/soundpacks/
```
Downloaded fonts, soundfonts, sound packs and `.venv/` are git-ignored.

### 3. Add API keys
```bash
cp .env.example .env
```
Fill in `.env` (never commit it):
| Key | Needed for |
|---|---|
| `ELEVENLABS_API_KEY` | English voices (default), ElevenLabs SFX and Eleven Music (all paid) |
| `PAXA_API_KEY` (or `PAXALABS_API_KEY`) | Thai voices (default) |
| `FREESOUND_API_KEY` (optional, free) | downloading CC0 sound effects with `kit/sound/sfxlib.py fetch` |

At least one TTS key is required. Every TTS call costs credits; the workflow makes one take per approved script.

The TTS provider per language is set in `config.json`: `tts.provider` (default `en` → ElevenLabs, `th` → Paxa Labs),
ElevenLabs voices in `tts.voices.en` / `tts.voices.th`, Paxa voices in `tts.paxa.voices`. List voices for free:
`.venv/bin/python kit/tools/tts.py --list-voices --provider paxa`.

### 4. Check the install
```bash
bun run check                               # typecheck + lint
bun run test                                # app tests + Python tests (no network, no API calls)
.venv/bin/python kit/ops/status.py --all    # lists accounts and videos (empty on a fresh clone)
```

### 5. Your data and branches
`main` is the public tool: engine, pipeline, skills and the gallery. Your channels are not part of it.
- **Channel data stays on your machine.** `accounts/`, `archive/` and `sponsors/` (and `references/`, `_sandbox/`,
  `.env`) are git-ignored entirely: scripts, voices, renders, `ACCOUNT.md`, `VIDEO.md`, cast, plans and numbers.
  Git does not back them up; copy those folders yourself if you want a backup.
- **Turn on the push guard once per clone:**
  ```bash
  git config core.hooksPath .githooks
  ```
  `.githooks/pre-push` refuses any branch other than `main` and any commit that touches the folders above or a
  `.env` file. Contributors who push feature branches to a fork can allow them:
  `git config shorts.pushBranches "main feat/my-change"`.
- **Work daily on a local branch** that is never pushed:
  ```bash
  git switch -c local
  ```
  To share a tool fix with everyone, commit it on `local`, then
  `git switch main && git cherry-pick <sha> && git push`, and `git switch local && git rebase main`.

## Use

Work happens through an AI coding agent opened in the repository root. The workflow lives in `.claude/skills/`:
Claude Code loads it automatically; other agents (Codex, Gemini CLI, Cursor, ...) read `AGENTS.md`, which points
to `CLAUDE.md` and the same skills (`.agents/skills` is a symlink to `.claude/skills`).

### Phases
| # | Phase (skill) | What it does | Example request |
|---|---|---|---|
| 0 | `cartoon-setup` | checks and installs the tools above | "Set up this repo" |
| 1 | `cartoon-account` | creates a channel: niche, genre, look (3D or a 2D style), voice, subtitles, music, hashtags, recurring characters, posting plan → `accounts/<account>/ACCOUNT.md` | "Create a new account for a Thai science-facts channel" |
| 2 | `cartoon-ideas` | pitches 10 fact-checked ideas in the account's genre → `ideas.csv` | "Give me ideas for the next clip" |
| 3 | `cartoon-produce` | intake → script → **you approve the script** → voice → picture → music and SFX → render → `versions/vN.mp4` | "Make idea 3", "Make a 30 s short about the man who sold the Eiffel Tower" |
| (3) | `cartoon-script` | the script stage of `cartoon-produce`, also on its own: write scripts ahead, rewrite one, write on the shape of a reference clip you like, add or change a genre (script recipe) | "Write 3 scripts for later", "Write it like this clip", "Add a ranking genre" |
| 4 | `cartoon-publish` | after you approve a version: `publish/` kit (mp4, caption, cover, pinned-comment options), posting calendar, marks a clip as posted | "Approve v2 for posting", "What do I post today?" |
| 5 | `cartoon-learn` | reads platform numbers from your screenshots into `metrics.csv`, compares clips (also by genre, hook and ending), writes lessons into the account and genre files, and proposes genre recipe changes for you to approve | "Here are the 24 h insights for clip X", "Weekly review" |

The router skill `cartoon-short` picks the phase from the request, so you can also just say what you want. Requests
work in English or Thai (e.g. "สร้าง account ใหม่", "หาไอเดียคลิปถัดไป", "ทำคลิปการ์ตูน short ภาษาไทย 30 วิ").

### Stops and costs
- The only stop in production is the script: nothing paid runs until you approve it. After approval the agent runs
  voice → render → finished MP4 without asking.
- Paid extras (ElevenLabs SFX, Eleven Music) always run a `--dry` plan first and wait for your yes. Music defaults to
  the free FluidSynth arranger.
- The agent never posts for you: it prepares `publish/` and you upload by hand.

### Changing an existing short
Name the short and the change; the agent restarts at the stage that owns it and redoes only what follows:
"render `<slug>` again", "change the voice of `<slug>`", "add subtitles to `<slug>`", "change the music",
"fix shot 4", "make an English version", "make it loop". `.venv/bin/python kit/ops/status.py <account>/<slug>`
prints where a short is and which stage comes next.

### Output
`accounts/<account>/<slug>/versions/vN.mp4` (1080x1920, 30 fps; each finished render that changed something becomes a new version,
logged in `VIDEO.md`) and, once approved, `accounts/<account>/<slug>/publish/`. Everything under `accounts/` stays on your machine and is never tracked by git
(see [Your data and branches](#your-data-and-branches)).

## AI skills

### How to start a skill
| Agent | How |
|---|---|
| Claude Code | Say what you want in plain words; Claude picks the skill from its `description`. Or call one directly as a slash command: `/cartoon-short` (router, use when unsure), `/cartoon-setup`, `/cartoon-account`, `/cartoon-ideas`, `/cartoon-produce`, `/cartoon-publish`, `/cartoon-learn`. Text after the command is passed on, e.g. `/cartoon-ideas science-cat`. |
| Codex, Gemini CLI, Cursor, others | The agent reads `AGENTS.md` → `CLAUDE.md`. Ask in plain words; if it does not pick a skill by itself, tell it: "Read `.claude/skills/cartoon-short/SKILL.md` and follow it." Tools that discover skills in `.agents/skills/` see the same files. |

### Workflow
```mermaid
flowchart TD
    R["cartoon-short (router)<br/>reads the request and status.py"] --> S0
    S0["cartoon-setup<br/>tools, fonts, keys"] --> A
    A["cartoon-account<br/>ACCOUNT.md, cast/, Plan:"] --> I
    I["cartoon-ideas<br/>10 ideas → ideas.csv"] -->|user picks one| P
    subgraph P["cartoon-produce"]
      direction TB
      P1["1 intake<br/>language, look, voice, subs, length"] --> P3["3 script (cartoon-script)<br/>SCRIPT.md + genre, hook, ending"]
      P3 -->|"user approves<br/>(only stop)"| P4["4 voice<br/>voice.mp3 + timings (paid TTS)"]
      P4 --> P5["5 build<br/>3D web/story.js or 2D piece"]
      P5 --> P6["6 sound<br/>music.wav, sfx.wav, mix"]
      P6 --> P7["7 render<br/>versions/vN.mp4, Status: review"]
    end
    P -->|user approves a version| U["cartoon-publish<br/>publish/ kit, plan.csv, Status: posted"]
    U -->|"24 h, 72 h, 7 d after posting"| L["cartoon-learn<br/>metrics.csv, lessons"]
    L -->|lessons shape the next pitch| I
    L -->|"recipe changes<br/>(you approve each)"| G["cartoon-script genres/<br/>script recipes"]
    G --> P3
```
Rules for every hand-off:
- No account yet → `cartoon-account` runs first, then the skill that was asked for continues.
- A topic, a script or a voice file of your own skips `cartoon-ideas` and enters `cartoon-produce` at intake.
- A finished short that you want changed goes back into `cartoon-produce` at the stage that owns the change, and
  every later stage is redone (see "Changing an existing short").
- `kit/ops/status.py <account>/<slug>` decides where an unfinished short resumes ("continue X").
- "Continue" or "what should I do today?" with no short named: the router lists what is pending across all accounts
  (readings due, clips to post, shorts to review, unfinished shorts, empty plan slots) and recommends one.
- At the end of every phase the agent says what is done, what comes next and what to type. It cannot wake itself up,
  so time-based steps (reading the numbers 24 h after posting) come back as a reminder you act on.
- `RULES.md` (shared rules) is read before every phase; the genre files by account, ideas, produce and learn. Each
  phase otherwise reads only its own files (`cartoon-produce` one stage file at a time).

### Example session
| You say | The agent does |
|---|---|
| "Create a new account for a Thai science-facts channel" | `cartoon-account`: asks one batch of questions (niche, genre, look with a style gallery, voice, subtitles, music, hashtags, posting plan), writes `accounts/science-cat/ACCOUNT.md`. |
| "Give me ideas" | `cartoon-ideas`: reads the genre and past lessons, checks facts on the web, lists 10 numbered ideas (title, hook, twist, why it animates well). |
| "3" | Saves the list to `ideas.csv`, then `cartoon-produce`: asks only what the account leaves open (e.g. length), writes `SCRIPT.md` with sources, and **waits**. |
| "OK, go" | Voice (one paid TTS take), shot plan and 3D build with still checks, music and SFX at fixed levels, render, QA. Replies with `versions/v1.mp4` and what each shot shows. |
| "Make the hook shot closer" | Rebuilds that shot, re-renders, keeps the voice: `versions/v2.mp4`. |
| "Approve v2" | `cartoon-publish`: `publish/<slug>.mp4`, `caption.txt`, `cover.jpg`, pinned-comment options; `Status: approved`. |
| "Posted at 18:00 on TikTok and IG" | Marks the clip posted (`Status: posted`, `Posted:` line; a video linked to the account engine is frozen). |
| "Here are the 24 h insights" (screenshots) | `cartoon-learn`: reads the numbers into `metrics.csv`, names the weakest part (hook, build-up, ending), writes lessons for the next ideas. |

### Skill files and how to extend them
```
.claude/skills/
  cartoon-short/     SKILL.md (router), RULES.md (shared rules: originality, sponsors, on-screen text, audio levels,
                     paid calls)
  cartoon-script/    SKILL.md (modes), write.md, revise.md, reference.md, craft.md (pace, read-back, retention map),
                     genres/ (script recipes: how each kind of clip is pitched and written, its hook and ending
                     options, lessons and changelog; _template.md for a new one)
  cartoon-setup/     SKILL.md
  cartoon-account/   SKILL.md
  cartoon-ideas/     SKILL.md
  cartoon-produce/   SKILL.md (stage table + change table), stages/1-intake.md … 7-render.md, 5-build-2d.md,
                     reference/ (engine notes, look values)
  cartoon-publish/   SKILL.md
  cartoon-learn/     SKILL.md
```
- Each `SKILL.md` starts with front matter; its `description` decides when an agent picks the skill. Keep trigger
  phrases (English and Thai) in it.
- Edit skills only in `.claude/skills/` (`.agents/skills` is a link to it). Project facts and conventions belong in
  `CLAUDE.md`; `AGENTS.md` only adds what other agents need.
- New kind of clip (ranking, news, comparison, ...): ask the agent ("เพิ่มแนวจัดอันดับ") or follow
  `cartoon-script/genres/README.md` → "Adding a genre" (from reference clips or a description, `Status: testing`), then
  set `Genre:` in the accounts that use it.
- A stage file in `cartoon-produce/stages/` is renamed or added: update `STAGES` and the stage names in
  `kit/ops/status.py`, then `.venv/bin/python kit/ops/tests/test_status.py --write-golden` (the golden text is what
  the skills and the gallery read).
- Lessons learned from posted clips are written by `cartoon-learn` into the genre file (`## Lessons`) or the
  account's `ACCOUNT.md` (`## Rules` / `## Testing`), so the next pitch and script use them. Every script records its
  genre, hook and ending (`SCRIPT.md`), so clips can be compared by recipe. A change to the recipe itself (Beats,
  Hooks, Length, Checklist, Status) is always proposed first and made only after you say yes; it is logged in the
  genre's `## Changelog`.

## Gallery UI
A local web app over `accounts/`: every account, its videos with status and pipeline stage, versions, caption and
script, a player, and status changes (written to `VIDEO.md`). Pages update live when files change.
```bash
bun install
bun run app          # dev: http://localhost:47311 (Vite) + API on 127.0.0.1:47310
bun run app:start    # build the web app, then serve everything on http://127.0.0.1:47310
bun run app:test     # server + web tests
```
`app/server` (Elysia) reads the files and calls `kit/ops/status.py --json` for the stage; `app/web` is Vite + React +
shadcn/ui + TanStack Router/Query with a typed Eden client. It binds to `127.0.0.1` only.

## Layout
| Path | What it is |
|---|---|
| `AGENTS.md`, `.agents/skills` | For AI agents other than Claude Code: `AGENTS.md` points to `CLAUDE.md`; `.agents/skills` links to `.claude/skills` |
| `.claude/skills/` | Phase skills: `cartoon-short` (router, `RULES.md`), `cartoon-setup`, `cartoon-account`, `cartoon-ideas`, `cartoon-script` (`genres/`), `cartoon-produce` (`stages/`), `cartoon-publish`, `cartoon-learn` |
| `kit/` | Engine, vendored libraries, worked example, tools (see `kit/README.md`) |
| `app/server`, `app/web` | Gallery UI (Elysia API + React app) over `accounts/` |
| `.githooks/pre-push` | Push guard: only `main` (or `shorts.pushBranches`) and never channel data or `.env` |
| `accounts/<account>/ACCOUNT.md` | One folder per social account: niche, look, voice, subs, hashtags (local only) |
| `accounts/<account>/<slug>/` | One folder per video: work files, `versions/vN.mp4`, `publish/`, `lang/<xx>/` variants, `VIDEO.md` with status and version log (local only) |
| `archive/<account>/` | Accounts set aside, same layout (local only) |
| `sponsors/` | Sponsor briefs and product art (local only) |
| `_sandbox/` | Tests and style showcase clips (local only) |
| `references/` | Your own reference media for style study (git-ignored); the look values live in `.claude/skills/cartoon-produce/reference/look.md` |
| `config.json` | TTS provider per language, models, voices and settings |

## License
Code and docs: MIT (see `LICENSE`). Built on [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)
(MIT) and three.js (MIT).
