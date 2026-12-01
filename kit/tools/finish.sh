#!/usr/bin/env bash
# Encode frames + mix -> mp4, then QA.   (from a video folder, e.g. accounts/<account>/<slug>/)  bash "$R/kit/tools/finish.sh" "Title Of Short"
# Loudness: ONE linear gain to about -14 LUFS (two-pass loudnorm, linear=true) + a -1 dBFS peak limiter,
# so the voice/music/SFX ratios set by mix.py stay. Writes out/<Title>.mp4 (working encode + QA sheet), then keeps it as the
# next version versions/vN.mp4 and logs it in VIDEO.md (NOTE="what changed" sets the log line; identical to the latest
# version = no new version; NOVERSION=1 skips versioning, e.g. picture tests).
set -euo pipefail
# 2D pieces (kit/animate export) write frames/f0000.png at their own fps: FPS=24 bash finish.sh "Title"
FR="${FRAMES:-frames/f%04d.jpg}"; [ -z "${FRAMES:-}" ] && [ -f frames/f0000.png ] && FR="frames/f%04d.png"; FPS="${FPS:-30}"
T="${1:-short}"; F="out/${T// /-}.mp4"
mkdir -p out
# Subtitles (kit/tools/subs.py): work/subs.mov is overlaid in this same encode. NOSUBS=1 skips it.
SUB_IN=(); VMAP=(-map 0:v:0); SUBS=""
if [ -f work/subs.mov ] && [ -z "${NOSUBS:-}" ]; then
  if [ work/words.json -nt work/subs.mov ]; then
    echo "subs.mov is older than work/words.json (new voice?): re-run subs.py (or NOSUBS=1)"; exit 1; fi
  NF=$(ls "$(dirname "$FR")"/ 2>/dev/null | grep -c "^f[0-9]*\.${FR##*.}$" || true)
  NS=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 work/subs.mov)
  if [ $(( NF > NS ? NF - NS : NS - NF )) -gt 1 ]; then
    echo "subs.mov has $NS frames, video has $NF: re-run subs.py (or NOSUBS=1)"; exit 1; fi
  SUB_IN=(-i work/subs.mov); SUBS=1
fi
if [ ! -f mix_raw.wav ]; then   # picture test: no sound yet -> silent mp4
  [ -n "$SUBS" ] && VMAP=(-filter_complex "[0:v][1:v]overlay=format=auto[v]" -map "[v]")
  ffmpeg -v error -y -framerate "$FPS" -i "$FR" ${SUB_IN[@]+"${SUB_IN[@]}"} "${VMAP[@]}" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart "$F"
  echo "no mix_raw.wav: silent video (picture test)"
else
M=$(ffmpeg -hide_banner -i mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset),alimiter=limit=0.891:level=false" -ar 48000 -ac 2 mix.wav
[ -n "$SUBS" ] && VMAP=(-filter_complex "[0:v][2:v]overlay=format=auto[v]" -map "[v]")
ffmpeg -v error -y -framerate "$FPS" -i "$FR" -i mix.wav ${SUB_IN[@]+"${SUB_IN[@]}"} "${VMAP[@]}" -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$F"
fi
[ -n "$SUBS" ] && echo "subs: overlaid work/subs.mov"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"
echo "--- QA (empty = no black/frozen spans)"; ffmpeg -i "$F" -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
[ -f mix_raw.wav ] && ffmpeg -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2 || true
ffmpeg -v error -y -i "$F" -vf "fps=2,scale=180:-1,tile=10x4" -frames:v 1 out/qa_sheet.jpg
[ -n "${NOVERSION:-}" ] && { echo "$F (NOVERSION: no version kept)"; exit 0; }
mkdir -p versions
LAST=$(ls versions 2>/dev/null | sed -n 's/^v\([0-9][0-9]*\)\.mp4$/\1/p' | sort -n | tail -1); LAST=${LAST:-0}
if [ "$LAST" -gt 0 ] && cmp -s "$F" "versions/v$LAST.mp4"; then echo "$F = versions/v$LAST.mp4 (unchanged, no new version)"; exit 0; fi
N=$((LAST + 1)); cp "$F" "versions/v$N.mp4"
[ -f VIDEO.md ] || printf 'Status: review\nCurrent: -\nPosted: -\n\n## Versions\n' > VIDEO.md
python3 - "$N" "${NOTE:-(add what changed)}" <<'PY'
import re, sys, datetime
n, note = sys.argv[1], sys.argv[2]; s = open("VIDEO.md", encoding="utf-8").read()
s = re.sub(r"(?m)^Current:.*$", f"Current: v{n}", s) if re.search(r"(?m)^Current:", s) else f"Current: v{n}\n" + s
if "## Versions" not in s: s = s.rstrip() + "\n\n## Versions\n"
s = s.rstrip() + f"\n- v{n} {datetime.date.today()}  {note}\n"
open("VIDEO.md", "w", encoding="utf-8").write(s)
PY
echo "$F -> versions/v$N.mp4 (VIDEO.md: Current v$N)"
