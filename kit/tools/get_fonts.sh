#!/usr/bin/env bash
# Downloads every font the pipeline draws with (SIL OFL, google/fonts on GitHub) into kit/fonts/ (git-ignored).
# Renders use only these (kit/tools/kitfonts.mjs loads them into the page; subs.py reads them): no system fonts.
#   bash kit/tools/get_fonts.sh      re-runs skip files already there
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)/fonts"; mkdir -p "$D"
BASE="https://github.com/google/fonts/raw/main/ofl"
got=0; skip=0
fetch() { local dir=$1; shift; for f in "$@"; do
  if [ -s "$D/$f" ]; then skip=$((skip+1)); continue; fi
  u=${f//[/%5B}; u=${u//]/%5D}; u=${u//,/%2C}
  curl -fsSL -o "$D/$f.part" "$BASE/$dir/$u" && mv "$D/$f.part" "$D/$f" && { echo "got $f"; got=$((got+1)); } \
    || { rm -f "$D/$f.part"; echo "FAILED $dir/$f" >&2; }
done; }
fetch kanit Kanit-Regular.ttf Kanit-Medium.ttf Kanit-SemiBold.ttf Kanit-Bold.ttf Kanit-Black.ttf
fetch prompt Prompt-Regular.ttf Prompt-Medium.ttf Prompt-SemiBold.ttf Prompt-Bold.ttf
fetch mitr Mitr-Regular.ttf Mitr-Medium.ttf Mitr-SemiBold.ttf
fetch sarabun Sarabun-Regular.ttf Sarabun-Medium.ttf Sarabun-SemiBold.ttf Sarabun-Bold.ttf
fetch notosansthai 'NotoSansThai[wdth,wght].ttf'
fetch mali Mali-Regular.ttf Mali-Medium.ttf Mali-SemiBold.ttf Mali-Bold.ttf      # handwriting (Thai + Latin)
fetch itim Itim-Regular.ttf
fetch sriracha Sriracha-Regular.ttf
fetch trirong Trirong-Regular.ttf Trirong-Bold.ttf Trirong-Italic.ttf Trirong-BoldItalic.ttf   # serif (Thai + Latin)
fetch stixtwotext 'STIXTwoText[wght].ttf' 'STIXTwoText-Italic[wght].ttf'       # math serif (Latin, Greek, symbols)
fetch jetbrainsmono 'JetBrainsMono[wght].ttf'                                    # mono (Latin)
echo "fonts: $got downloaded, $skip already there -> $D"
