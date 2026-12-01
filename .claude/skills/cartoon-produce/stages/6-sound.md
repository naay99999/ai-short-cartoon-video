# Stage 6: Sound (`audio.py` → stems → `mix.py`)

Part of the `cartoon-produce` skill. Rules in `.claude/skills/cartoon-short/RULES.md` apply. Inside a video folder: `R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools`, `S=$R/kit/sound`.

Work inside the project: `cd accounts/<account>/<slug>`. Lock picture timing first; any timing change means re-running audio.py and mix.py.

`audio.py` (copied from `kit/sound/audio_template.py` by setup.sh; older shorts keep the soldier synth version, which still works) writes only stems, `music.wav` and `sfx.wav`, with its length read from `work/phrases.json`. Kit reference: `kit/sound/README.md`.

### 6.1 Pick the music source (in this order)
1. **FluidSynth arranger (default, free):** `music.style("<style>", seed=k, cues=CUES).render()`. Choose the style from the story's mood and the account's `Sound:` line in ACCOUNT.md (`$PY $S/music.py --list`): cozy (explainer), mystery (question/dive/suspense), quirky (comedy), march (history), lofi (everyday), upbeat (tips/product), sad (tender beat), thai (Thai flavour). If a style fits but feels samey across clips, change `seed` (new tune) and/or `bpm`/`key`, not the style.
2. **Eleven Music (paid):** only when the user asks, or for a sponsored/hero short and the user says yes after you name the cost (one take ≈ the clip length). `$PY $S/music_ai.py "<English prompt: genre, instruments, mood, tempo, no vocals>" --dry` → confirm → run once → `work/music_ai.mp3` → in audio.py `bed = fit(load("work/music_ai.mp3"))`. Re-fitting (`--from`) is free; never re-generate to fix timing.
3. **Old numpy synth bed:** only to match an older short of the same series.

### 6.2 Cue the music to the picture
`CUES = [(sec, mode), ...]`, times from `web/story.js` frames via `F(frame)` (frames/30). Modes: `intro` (pad+comp), `build` (+bass), `full`, `nodrums`, `soft` (pad+lead), `pad`, `drums`, `drone` (low held root), `hit` (one orchestral stab + crash, then silence), `stop` (real silence), or parts joined by `+`.
- The score grows with the story: thin at the question, fullest at the payoff.
- The twist line: `hit` on its first word (or `stop` + a library `sting`), then `drone` or silence. A payoff sits in a pause: put a `stop` before it so the hit lands in silence.
- Quieter sections are arranged with modes (drop drums, pad only), never by ducking.
- A loop short ends on the frame-0 mode so the cut back to frame 0 is seamless.

### 6.3 SFX
On events (frames/30): whooshes on big moves, a zoom-in on the dive, pops on appearances, thunk on stamps, rumble+crash on collapses, ting/sparkle on reveals, sting on the twist, ambience loops under a setting (room tone, water, city, nature).
- `place(s, sfx_or("<name>", lambda: synth.<fallback>(...)), t, gain)`: library sample first, synth fallback. Repeated `sfx("x")` calls rotate through takes, so three hits sound different. `sfx("x", semitones=±2)` varies a pitch.
- `$PY $S/sfxlib.py list [text]` shows the library (account sounds first, then shared). The account's core sounds (its ACCOUNT.md `Sound:` line) are the user's picks: use them as they are, never swap them for a new source.
- A sound the story needs that is missing: get it from the first source that can make it, add it to the library, reuse it after:

| kind of sound | source (free first) | how |
|---|---|---|
| musical cartoon cue: ding, sparkle, slide whistle, xylophone run, wah-wah fail, sting, riser, drum roll, music box | FluidSynth stingers | `$PY $S/stingers.py list`; in audio.py `stingers.render("<name>", key=<music key>)` (matches the bed's key) or `stingers.py make <name> --to-lib` |
| UI-like: click, switch, tick, pop, drop, confirm, error, question, glass | Kenney packs (CC0) | `bash $S/get_soundpacks.sh` once → files in `kit/soundpacks/` → `sfxlib.py add <name> <file> --source "kenney <pack>" --license CC0` |
| real world: whoosh, water, bubbles, footsteps, paper, ambience loops | Freesound CC0 | `sfxlib.py fetch <name> "<query>" --n 3` (needs `FREESOUND_API_KEY`; missing → ask the user to add it, meanwhile the synth fallback) |
| heavy synthetic: rumble, drone, crash | `synth.py` | `synth.<fn>(...)`, nothing to store |
| specific/hard: a zombie groan, a motorbike pass-by, a creature, a product's exact sound | ElevenLabs SFX (paid) | `sfxlib.py gen <name> "<English prompt>" --dur <s> --n 2 --dry` → **ask the user, naming the calls** → run once |

  You can't hear the candidates: when a new sound will recur (a core sound, a series sound), render 2-4 candidates into `_sandbox/sound-test/` and let the user pick before adding it. A one-off sound can go straight in; say which one you used.
- Effects (`fx.reverb`, `fx.radio`, `fx.underwater`, `fx.eq`, `fx.delay`, `fx.chorus`) shape a sound to its space: a phone voice, a cave, underwater after the dive.

### 6.4 Mix
`$PY audio.py && $PY $K/mix.py voice.mp3 music.wav sfx.wav`. When `ACCOUNT.md` has a `Mix:` line, pass its levels (e.g. `--music-db -9`); it overrides the 50 % default. Confirm it prints music at −6.0 dB vs voice and SFX at or below −6 dB. Tell the user which music style/seed (or AI take) and which library sounds were used; they listen to the result (you can't hear it).

Next: `7-render.md`.
