# kit/sound: music and SFX for the shorts

Everything writes mono 48 kHz stems for `kit/tools/mix.py` (music −6 dB, SFX ≤ −6 dB under the voice, no ducking).
A video's `audio.py` (from `audio_template.py`) puts it together. The skill's stage 6 (`.claude/skills/cartoon-produce/stages/6-sound.md`) says when to use which tool.

| tool | what | cost |
|---|---|---|
| `music.py` | arranger → MIDI → FluidSynth + GeneralUser GS (real instrument samples). 8 styles, cue modes that follow the picture, new tune per `seed` | free, offline |
| `music_ai.py` | Eleven Music (`/v1/music`), instrumental, by prompt or composition plan; take kept in `work/music_ai.mp3`, fitted to the clip | ElevenLabs credits |
| `sfxlib.py` | shared SFX library `sounds/sfx/<name>/` (+ `accounts/<a>/sounds/sfx/` per account): `gen` (ElevenLabs SFX), `pack` (`sfx_pack.json`, 42 starter sounds), `fetch` (Freesound CC0), `add` (own files), `list`, `rm` | gen/pack: credits; others free |
| `stingers.py` | cartoon musical cues on FluidSynth (idea, ting, sparkle, success, fail, sting, riser, slide whistles, xylophone runs, sneak, drum roll, music box, GM bird/phone/applause/seashore), in any key | free, offline |
| `get_soundpacks.sh` | Kenney CC0 packs into `kit/soundpacks/` (Interface Sounds + UI Audio automatic; other Kenney zips by hand) | free |
| `soundkit.py` | `sfx(name)` (rotating takes), `sfx_or(name, fallback)`, `place`, `fit`, `hard_stop`, `pitch`, `fx.*` (pedalboard: reverb, delay, eq, radio, underwater, chorus), `env_key` | — |
| `synth.py` | the original numpy synth SFX (fallbacks) | free |

## Setup (once)
```bash
brew install fluid-synth
bash kit/sound/get_soundfont.sh            # kit/soundfonts/GeneralUser-GS.sf2 (git-ignored)
.venv/bin/pip install -r requirements.txt  # pedalboard
# optional: FREESOUND_API_KEY=... in .env  (free key from freesound.org/apiv2/apply)
```

## Quick use
```bash
$PY kit/sound/music.py --list
cd accounts/<a>/<slug> && $PY $R/kit/sound/music.py mystery --seed 4 --cues "0:intro 3.2:full 11.9:hit 12.5:drone" --out music.wav
$PY kit/sound/sfxlib.py pack kit/sound/sfx_pack.json --dry       # plan of the starter library (paid; confirm first)
$PY kit/sound/sfxlib.py gen door-creak "old wooden door creaking open slowly" --dur 1.5 --n 2 --dry
$PY kit/sound/sfxlib.py fetch rain "light rain on window" --n 3
$PY kit/sound/music_ai.py "playful pizzicato and glockenspiel, curious, 100 bpm, no vocals" --dry
```

## Licensing / provenance
- Kenney packs: CC0 (each pack's `LICENSE.txt` is kept next to its files).
- GeneralUser GS (S. Christian Collins): free for private and commercial music (`kit/soundfonts/GeneralUser-GS-LICENSE.txt`).
- ElevenLabs SFX/Music: generated under the account's plan terms (commercial use needs a paid plan).
- Freesound: `fetch` takes CC0 only (no attribution needed); author and URL are still kept in `meta.json`.
- `add` requires `--source` and `--license`; every take's provenance lives in its `meta.json`.
- Not used: MusicGen/AudioGen (non-commercial weights), Suno/Udio (unclear rights, no API pipeline).
