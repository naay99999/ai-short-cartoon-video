#!/usr/bin/env bash
# Creates a new video folder inside this repo:  bash kit/tools/setup.sh <account>/<slug>   (or _sandbox/<slug> for tests,
#   or <account>/<slug>/lang/<xx> for a language variant)
#   The account's cast (accounts/<account>/cast/cast.js: its recurring characters) is copied to web/cast.js.
#   A _sandbox test can borrow one: CAST=<account> bash kit/tools/setup.sh _sandbox/<slug>
#   -> accounts/<account>/<slug>/  (web/ engine + story, work/, stills/, frames/, out/, versions/, VIDEO.md)
# The account needs accounts/<account>/ACCOUNT.md (its look, voice, subs, language): a template is written if missing.
# Offline: three.js r160 and toon.ts are vendored in kit/vendor/. Needs node >= 22.6, ffmpeg,
# `bun install` (playwright) and .venv (numpy, Pillow) at the repo root.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; ROOT="$(dirname "$KIT")"
SLUG="${1:?usage: setup.sh <account>/<slug> | _sandbox/<slug> [--style <2d style>]}"
case "$SLUG" in
  _sandbox/*) P="$ROOT/$SLUG" ;;
  */*) P="$ROOT/accounts/$SLUG"; ACC="$ROOT/accounts/${SLUG%%/*}"
       if [ ! -f "$ACC/ACCOUNT.md" ]; then mkdir -p "$ACC"; printf '# %s\n\nPlatform: -\nNiche: -\nLook: 3d\nLanguage: th\nVoice: paxa kaprao (speed 1.2)\nSound: cozy (kit/sound/music.py --list)\nSubs: -\nHashtags: -\n\n## Notes\n' "${SLUG%%/*}" > "$ACC/ACCOUNT.md"
         echo "new account: wrote $ACC/ACCOUNT.md (fill it in)"; fi ;;
  *) echo "usage: setup.sh <account>/<slug> | _sandbox/<slug>  (accounts: $(ls "$ROOT/accounts" 2>/dev/null | tr '\n' ' '))"; exit 2 ;;
esac
video_md() { [ -f "$P/VIDEO.md" ] || printf 'Status: script\nCurrent: -\nPosted: -\n\n## Versions\n' > "$P/VIDEO.md"; }
# 2D styles (kit/animate, cth9191/animate, MIT): bash kit/tools/setup.sh <slug> --style pixel
#   -> accounts/<account>/<slug>/piece.json + src/ copied from the style's demo (its kit stays in kit/animate/styles/)
if [ "${2:-}" = "--style" ]; then
  STYLE="${3:?usage: setup.sh <slug> --style <$(ls "$KIT/animate/styles" | grep -v README | tr '\n' ' ')>}"
  D="$KIT/animate/styles/$STYLE/demo"; [ -d "$D/src" ] || { echo "no 2D style '$STYLE' (kit/animate/styles/)"; exit 1; }
  if [ -e "$P/piece.json" ] || [ -e "$P/web/main.js" ]; then echo "exists: $P (not overwriting)"; exit 1; fi
  mkdir -p "$P/work" "$P/stills" "$P/out" "$P/versions"; video_md
  cp -R "$D/src" "$P/src"; cp "$D/piece.json" "$P/piece.json"
  sed -i '' -e "s|\"name\": *\"[^\"]*\"|\"name\": \"$SLUG\"|" "$P/piece.json"
  echo "ready: ${P#$ROOT/} (2D, style: $STYLE; starter = the style's demo)"
  echo "  build: node \"\$R/kit/animate/tools/build.mjs\" ."
  exit 0
fi
if [ -e "$P/web/main.js" ]; then echo "exists: $P (not overwriting)"; exit 1; fi
mkdir -p "$P/web/lib" "$P/work" "$P/stills" "$P/frames" "$P/out" "$P/versions"; video_md
cp "$KIT"/engine/*.js "$KIT"/engine/index.html "$P/web/"
cp "$KIT"/example/soldier/story.js "$P/web/story.js"    # starting point: rewrite for the new story
cp "$KIT"/sound/audio_template.py "$P/audio.py"       # starting point: rewrite the music cues + SFX (kit/sound/README.md)
cp "$KIT"/vendor/three.module.js "$P/web/lib/"
# toon base: the Pen / head / face library (mromidev/claude-animated-shorts, MIT), types stripped
node -e "const m=require('node:module'),fs=require('fs'),src=fs.readFileSync(process.argv[1],'utf8');let o;for(const mode of ['strip','transform']){try{o=m.stripTypeScriptTypes(src,{mode});break}catch(e){}}if(!o)throw new Error('cannot strip toon.ts types (node >= 22.6 needed)');fs.writeFileSync(process.argv[2],o)" \
  "$KIT/vendor/toon.ts" "$P/web/toonbase.js"
CASTACC="${CAST:-${ACC:+$(basename "$ACC")}}"; CASTJS="$ROOT/accounts/$CASTACC/cast/cast.js"
if [ -n "$CASTACC" ] && [ -f "$CASTJS" ]; then cp "$CASTJS" "$P/web/cast.js"; echo "cast: accounts/$CASTACC/cast/cast.js (see its CAST.md)"
else printf '// no account cast (accounts/<account>/cast/cast.js)\n' > "$P/web/cast.js"; fi
cat "$P/web/toonbase.js" "$P/web/roman.js" "$P/web/cast.js" > "$P/web/toon.js"
# an account with its own engine (accounts/<account>/sets/main.js): link web/ to it instead of copies (acct_engine.py)
if [ -n "${ACC:-}" ] && [ -f "$ACC/sets/main.js" ]; then
  [ -f "$ACC/sets/tour.story.js" ] && cp "$ACC/sets/tour.story.js" "$P/web/story.js"
  "$ROOT/.venv/bin/python" "$KIT/tools/acct_engine.py" link "${SLUG}"
  echo "engine: linked to accounts/$(basename "$ACC")/sets (freeze it when posting: acct_engine.py freeze ${SLUG})"
fi
echo "ready: ${P#$ROOT/}"
echo "  after editing cast code: cat web/toonbase.js web/roman.js web/cast.js > web/toon.js"
