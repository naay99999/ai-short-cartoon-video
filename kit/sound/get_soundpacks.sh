#!/usr/bin/env bash
# Free CC0 sample packs -> kit/soundpacks/<pack>/ (git-ignored raw material). Pick takes from them into the library with
#   $PY kit/sound/sfxlib.py add <name> kit/soundpacks/<pack>/<file> --source "kenney <pack>" --license CC0
#
#   bash kit/sound/get_soundpacks.sh                 # auto: Kenney Interface Sounds + UI Audio (GitHub mirrors by Calinou)
#   bash kit/sound/get_soundpacks.sh ~/Downloads/kenney_impact-sounds.zip ...
#        other Kenney packs (kenney.nl/assets: impact-sounds, rpg-audio, digital-audio, sci-fi-sounds, casino-audio)
#        have no direct link: the user downloads the zip in a browser, then pass it here. Each pack is CC0 (check its
#        License.txt; the script prints it).
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)/soundpacks"; mkdir -p "$D"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
unpack() {  # unpack <zip> <pack name>: keep audio files + license, flat
  local z="$1" name="$2" out="$D/$2"
  rm -rf "$TMP/x"; mkdir -p "$TMP/x" "$out"; unzip -q -o "$z" -d "$TMP/x"
  find "$TMP/x" -type f \( -iname '*.ogg' -o -iname '*.wav' -o -iname '*.mp3' -o -iname '*.flac' \) -exec cp {} "$out/" \;
  find "$TMP/x" -type f -iname 'license*' | head -1 | xargs -I{} cp {} "$out/LICENSE.txt"
  echo "ok: $name ($(find "$out" -type f ! -name 'LICENSE.txt' | wc -l | tr -d ' ') files)  license: $(grep -oiE 'CC0|Creative Commons[^.]*' "$out/LICENSE.txt" 2>/dev/null | head -1 || echo '?: read LICENSE.txt')"
}
if [ $# -eq 0 ]; then
  for r in kenney-interface-sounds kenney-ui-audio; do
    curl -fsL -o "$TMP/$r.zip" "https://codeload.github.com/Calinou/$r/zip/refs/heads/master" \
      || curl -fsL -o "$TMP/$r.zip" "https://codeload.github.com/Calinou/$r/zip/refs/heads/main"
    unpack "$TMP/$r.zip" "$r"
  done
else
  for z in "$@"; do n="$(basename "$z" .zip)"; unpack "$z" "${n#kenney_}"; done
fi
