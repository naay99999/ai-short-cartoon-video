#!/usr/bin/env bash
# Downloads the General MIDI SoundFont used by kit/sound/music.py into kit/soundfonts/ (git-ignored, ~32 MB):
#   GeneralUser GS by S. Christian Collins (github.com/mrbumpy409/GeneralUser-GS). License: free for private and
#   commercial music; samples cleared for music production. Also needs FluidSynth: brew install fluid-synth
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)/soundfonts"; mkdir -p "$D"
F="$D/GeneralUser-GS.sf2"
if [ -s "$F" ]; then echo "ok: ${F#$PWD/} exists"; else
  curl -fL --progress-bar -o "$F.part" "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/GeneralUser-GS.sf2"
  mv "$F.part" "$F"
  curl -fsL -o "$D/GeneralUser-GS-LICENSE.txt" "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/documentation/LICENSE.txt" || true
  echo "ok: $F"
fi
command -v fluidsynth >/dev/null || echo "missing fluidsynth: brew install fluid-synth"
