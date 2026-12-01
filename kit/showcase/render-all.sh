#!/usr/bin/env bash
# Style showcase: one 9 s story ("ปลูกเมล็ด -> ต้นไม้ใหญ่") in every style, so the styles compare side by side.
# Builds + exports every piece and writes _sandbox/styles/<n>-<style>.mp4 and _sandbox/styles/all-styles.mp4.
#   bash kit/showcase/render-all.sh            (all)    |    bash kit/showcase/render-all.sh 4-riso   (one, then re-joins)
# 2D pieces: kit/animate (build.mjs, export.mjs). 3D: kit/showcase/1-3d-toon/web (render.mjs) + the shared score.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"; OUT="$ROOT/_sandbox/styles"
A="$ROOT/kit/animate/tools"; mkdir -p "$OUT"
TWO_D="2-cut-paper 3-crosshatch 4-riso 5-sketchbook 6-math 7-pixel 8-isometric 9-isometric-dark"
ONLY="${1:-}"
cd "$HERE"
for p in $TWO_D; do
  [ -n "$ONLY" ] && [ "$ONLY" != "$p" ] && continue
  node "$A/build.mjs" "$p" >/dev/null
  node "$A/export.mjs" "$p" --no-captions
  cp "$p/renders/final.mp4" "$OUT/$p.mp4"
done
if [ -z "$ONLY" ] || [ "$ONLY" = "1-3d-toon" ]; then
  # the 3D piece has no synth of its own: it reuses the shared score (identical cue sheet) from a 2D export
  [ -f 2-cut-paper/renders/audio.wav ] || { node "$A/build.mjs" 2-cut-paper >/dev/null; node "$A/export.mjs" 2-cut-paper --no-captions; }
  sh 1-3d-toon/web/build-toon.sh 2>/dev/null
  ( cd 1-3d-toon && rm -rf frames && NODE_PATH="$ROOT/node_modules" node "$ROOT/kit/tools/render.mjs" frames "0-269" )
  mkdir -p 1-3d-toon/renders
  ffmpeg -v error -y -framerate 30 -i 1-3d-toon/frames/f%04d.jpg -i 2-cut-paper/renders/audio.wav \
    -c:v libx264 -pix_fmt yuv420p -crf 18 -preset slow -c:a aac -b:a 192k -shortest -movflags +faststart 1-3d-toon/renders/final.mp4
  cp 1-3d-toon/renders/final.mp4 "$OUT/1-3d-toon.mp4"
fi
# all-styles.mp4: every clip in order, normalised to 1080x1920 30 fps
LIST=(1-3d-toon $TWO_D); IN=(); F=""
for i in "${!LIST[@]}"; do IN+=(-i "$OUT/${LIST[$i]}.mp4"); F+="[$i:v]fps=30,scale=1080:1920,setsar=1[v$i];[$i:a]aresample=48000[a$i];"; done
for i in "${!LIST[@]}"; do F+="[v$i][a$i]"; done
ffmpeg -v error -y "${IN[@]}" -filter_complex "${F}concat=n=${#LIST[@]}:v=1:a=1[v][a]" -map "[v]" -map "[a]" \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart "$OUT/all-styles.mp4"
ls -l "$OUT"
