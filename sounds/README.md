# Shared SFX library

This folder starts empty in a fresh clone. The `audio.py` template calls `soundkit.sfx_or("<name>", <synth fallback>)`,
which uses a library sample when one exists and a `kit/sound/synth.py` sound otherwise, so every short still renders.
(`soundkit.sfx("<name>")` alone needs the sample.)

Fill it with `kit/sound/sfxlib.py` (see `kit/sound/README.md`):

```bash
PY=.venv/bin/python
$PY kit/sound/sfxlib.py list                                   # what is here (free)
$PY kit/sound/sfxlib.py fetch whoosh "whoosh" --n 3            # Freesound, CC0 only (FREESOUND_API_KEY, free)
$PY kit/sound/sfxlib.py add pop my-pop.wav --source "own recording" --license "own"
$PY kit/sound/sfxlib.py pack kit/sound/sfx_pack.json --dry     # ElevenLabs SFX: costs credits, check --dry first
```

Layout: `sounds/sfx/<name>/` holds the takes (mp3) and `meta.json` (source, prompt or URL, author, license of each
take). The library is meant to be committed with your project, so keep only sounds you may redistribute (CC0, your
own, or licensed for it). An account's own signature sounds go in `accounts/<account>/sounds/sfx/` instead
(`sfxlib.py --account <account> ...`) and are looked up first.
