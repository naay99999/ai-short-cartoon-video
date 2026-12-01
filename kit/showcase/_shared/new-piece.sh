#!/bin/sh
# usage: _shared/new-piece.sh <dir> <style> <fonts.js body...>   creates <dir>/piece.json (+ src/fonts.js from stdin)
set -e
d="$1"; style="$2"; mkdir -p "$d/src"
cat > "$d/piece.json" <<J
{
  "name": "showcase-$d",
  "title": "Showcase: $d",
  "format": { "width": 1080, "height": 1920, "fps": 24, "bpm": 120, "duration": 9.0, "frames": 216 },
  "storyFormat": "showcase (1 era, in-scene payoff)",
  "style": "$style",
  "build": ["../_shared/head.html", "src/fonts.js", "kit/core.js", "style", "src/scenes.js", "../_shared/bridges.js", "kit/morph.js", "kit/board.js", "kit/score-head.js", "../_shared/score.js", "kit/score-tail.js"],
  "review": { "safe": { "top": 240, "bottom": 420, "right": 140 }, "refs": {} }
}
J
cat > "$d/src/fonts.js"
