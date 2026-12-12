# Cartoon shorts: shared rules and layout

Every `cartoon-*` skill follows this file. Read it once per session before the first stage.

Two looks, chosen per account (`Look:` in `ACCOUNT.md`) or per video at intake. **3D toon (default):** flat 2D bean-head cartoon characters (canvas-drawn "cards" with plum outlines) in a colourful 3D world with black ink outlines, painted textures, depth of field and gliding cameras. The output is 1080x1920, 30 fps, exactly as long as the voiceover. Music comes from the sound kit (`kit/sound/`: a FluidSynth arranger with real instrument samples by default, an Eleven Music take when the user pays for one) and SFX from a shared sample library with synth fallbacks; both sit at **50 % of the voice level**. **2D styles:** cut-paper, crosshatch, riso, sketchbook, math, pixel, isometric from `kit/animate/` (cth9191/animate, MIT), one canvas, worlds joined by shape morphs, same voice and mix rules; `cartoon-produce` stage `5-build-2d.md` replaces 5-7. Worked examples (3D): `kit/example/soldier/` (19.7 s, 8 shots, one set) and `kit/example/sugar-gate/` (52 s, Thai, 15 shots, five sets: multi-set world in `main.js`, a 1960s cast with seated pose and props in `roman.js`, Thai sign painters in `paint.js`).

Everything lives in this repo. Work from the repo root unless a step says `cd accounts/<account>/<slug>`.
```
kit/engine/        renderer (main.js), painters (paint.js), cast (roman.js), motion helpers (motion.js), time warp (warp.js)
kit/vendor/        three.js r160, toon.ts (Pen/head/face library, mromidev/claude-animated-shorts, MIT)
kit/example/soldier/  story.js shot plan (the starting point of every new short) + its original numpy-synth audio.py
kit/sound/         sound kit: audio_template.py (every new audio.py), music.py (FluidSynth styles + cues), sfxlib.py (SFX
                 library: ElevenLabs/Freesound/own files), music_ai.py (Eleven Music), stingers.py (FluidSynth cartoon cues), get_soundpacks.sh (Kenney CC0),
                 soundkit.py (sfx, fx, place), synth.py
sounds/            the shared SFX library (sounds/sfx/<name>/takes + meta.json, git-tracked; empty in a fresh clone, see sounds/README.md); accounts/<account>/sounds/ overrides
.claude/skills/   cartoon-short (router, this RULES.md), cartoon-setup, cartoon-account, cartoon-ideas, cartoon-script,
                 cartoon-produce (stages/), cartoon-publish, cartoon-learn
.claude/skills/cartoon-script/genres/  script genres (recipes): README.md (index, adding and changing one, learning loop),
                 _template.md, knowledge.md, story.md, whatif.md; ACCOUNT.md `Genre:` picks one
kit/example/sugar-gate/  a finished multi-set Thai short to borrow sets, cast and cameras from
kit/tools/         pipeline: setup.sh tts.py pauses.py timing.py render.mjs sheet.py mix.py finish.sh animate_voice.py subs.py get_fonts.sh
kit/ops/           account work: status.py (stage of a video) plan.py (posting plan) metrics.py (numbers) acct_engine.py (shared engine)
kit/showcase/      one 9 s story in every look (1-3d-toon … 9-isometric-dark); render-all.sh → _sandbox/styles/*.mp4
kit/subs/          subtitle presets (presets/*.json), font finder, Thai word timing; kit/fonts/ = downloaded OFL fonts (git-ignored)
kit/animate/       2D engine + 7 styles (cth9191/animate, MIT; local changes in LOCAL.md)
references/        private style-study material (git-ignored; never published). Look values: cartoon-produce/reference/look.md
accounts/<account>/ACCOUNT.md  one folder per social account: niche, look, voice, subs, language, hashtags (local only)
accounts/<account>/cast/  the account's recurring characters (local only): cast.js (outfits on kit/engine/roman.js; setup.sh
                 copies it to web/cast.js), CAST.md (character bible: look, personality, gestures, do/don't), sheet.png
                 (reference, kit/tools/castsheet.mjs). sets/: the account's reusable sets. ideas.csv: offered ideas (cartoon-ideas)
                 plan.csv: posting plan (cartoon-publish). metrics.csv: readings (cartoon-learn)
accounts/<account>/<slug>/   one folder per video (local only, like all of accounts/, archive/ and sponsors/: never in git):
    VIDEO.md       Status (idea|script|voice|picture|review|approved|posted), Current vN, Posted, version log
    versions/vN.mp4  every finish.sh result (NOTE="what changed" logs it; unchanged = no new version)
    publish/       when approved: the mp4 to post + caption.txt + cover.jpg + comments.json + story/ (always)
    lang/<xx>/     the same video in another language (its own voice, subs, versions, VIDEO.md)
_sandbox/<slug>/   tests and showcase clips (not an account)
config.json        TTS provider per language (en → elevenlabs, th → paxa), models, voice ids, settings
```
`PY=.venv/bin/python` at the root; inside a video folder `R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools` (folders sit at different depths, so never use `../../`).

## Rules
- Stories, characters and shots are always original. Never recreate another creator's video shot for shot. Any reference media you add under `references/` is private study material for the look only: never upload or publish it, never copy its scripts or characters.
- No real, named living people as characters, and no brand mascots or logos. Exception: a **sponsor's own product** that the user supplies (label art wrapped on a prop, its logo on that prop). Then: claims come only from its label (no health claims), the product is a proof point inside the explanation (never a closing sales line), and the caption carries `#สปอนเซอร์`. The label is an image texture, so langcheck does not flag its English.
- A Thai short shows no unintended English on screen. Signs, tags and labels are Thai. English loanwords and terms (API, AI, Wi-Fi) are fine when the approved script writes them that way; digits and math symbols are fine. `kit/tools/langcheck.mjs` proves it before the finish (3D and 2D): it passes Latin words that appear in `script.txt`/`SCRIPT.md` and fails any other.
- No narration subtitles unless the user asks (intake asks once). When asked, always burn them with `kit/tools/subs.py` (presets karaoke, pop, boxed, minimal; see `stages/7-render.md` → Subtitles), never draw them into the scene. (2D styles: their tags, labels and signs are diegetic and fine.) Diegetic text (a carved message, a sign) is fine. It must read correctly (not mirrored). Diegetic text uses only the OFL fonts in `kit/fonts/` (e.g. `Kanit`); no system fonts (Thonburi, Sukhumvit Set, Arial...) and no emoji. `render.mjs`, `export.mjs` and langcheck fail otherwise.
- Never edit or re-time the voice. The picture is timed to it, and every visual reaction lands 0-3 frames before its word.
- **Audio levels:** music at 50 % of the voice (−6 dB gated RMS), SFX at 50 % or less with peaks capped at 0.7× the voice peak. Always mix with `mix.py`, never by hand. No ducking or compression; only one linear gain plus a peak limiter on the whole mix (`finish.sh`).
- API keys live in `.env` (`ELEVENLABS_API_KEY`, `PAXA_API_KEY`/`PAXALABS_API_KEY`, optional `FREESOUND_API_KEY`). Never print, log, commit or copy them. Every TTS call costs the user credits: generate once per approved script, not for experiments.
- Paid sound (ElevenLabs SFX `sfxlib.py gen`/`pack`, Eleven Music `music_ai.py`) also costs credits: run `--dry`, tell the user what it will make, and run only after they say yes. Generated SFX go into the library once and are reused; the free FluidSynth music is the default.
- **End of every phase (and every stop):** tell the user in 1-2 lines what is done (with the file path), what comes next, and an example of what they can type to start it (e.g. "Approve v1 for posting", "ส่ง screenshot insights มาหลังลง 24 ชม."). The agent cannot wake itself up later: anything time-based (number readings at 24 h / 72 h / 7 d, a scheduled post) must be told to the user as a reminder, with the date and time.
- Keep the user informed with a task list. Talk to the user in their language (Thai by default); the video language is chosen at intake.
