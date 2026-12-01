"""Music + SFX stems for this short -> music.wav, sfx.wav (then: $PY $K/mix.py voice.mp3 music.wav sfx.wav).

Rewrite the CUES/MUSIC and SFX sections for the story; keep the imports. Times are seconds; F(frame) converts
frames/30 from web/story.js. Length comes from work/phrases.json (the voice).
Kit: kit/sound/README.md (styles: `$PY $R/kit/sound/music.py --list`, library: `$PY $R/kit/sound/sfxlib.py list`).
"""
import os, subprocess, sys
import numpy as np
R = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
sys.path.insert(0, os.path.join(R, "kit", "sound"))
from soundkit import SR, DUR, N, F, buf, load, place, sfx, sfx_or, has_sfx, fx, fit, hard_stop, write  # noqa: E402,F401
import synth, music  # noqa: E402

# ---------------- music ----------------
# A: FluidSynth arranger (free). Pick the style for the story's mood; cues follow the picture.
#    modes: intro build full nodrums soft pad drums drone hit stop, or parts joined by "+" (e.g. "pad+lead")
CUES = [(0.0, "intro"), (F(60), "full"), (DUR - 2.0, "soft")]
bed = music.style("cozy", seed=1, cues=CUES).render()
# B: Eleven Music take (paid, made once by kit/sound/music_ai.py -> work/music_ai.mp3):
#    bed = fit(load("work/music_ai.mp3")); bed = hard_stop(bed, 14.2)
# C: the old numpy synth bed: copy it from kit/example/soldier/audio.py
mus = bed

# ---------------- sfx ----------------
# Library first (real samples, rotating takes), synth fallback so this runs with an empty library.
s = buf()
place(s, sfx_or("whoosh", lambda: synth.whoosh(0.6)), F(18), 0.5)        # e.g. the hook camera move
place(s, sfx_or("ting", synth.ting), F(90), 0.5)                         # e.g. the reveal glint
# ambience loops: tile a library loop under a scene
# if has_sfx("room-tone"): amb = sfx("room-tone"); place(s, fit(np.tile(amb, int(DUR / (len(amb) / SR)) + 1)), 0, 0.2)
# effects on one sound or a whole stem: fx.reverb(x), fx.radio(x), fx.underwater(x), fx.eq(x, lowcut=200)

# stems only: levels are set by mix.py (music −6 dB, SFX ≤ −6 dB under the voice, no ducking)
write("music.wav", mus); write("sfx.wav", s)
print("stems ok", round(N / SR, 2), "s -> music.wav, sfx.wav")
