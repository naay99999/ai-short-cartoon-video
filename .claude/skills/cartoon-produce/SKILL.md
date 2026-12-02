---
name: cartoon-produce
description: Use when making or changing one cartoon short in this repo, from a picked idea, a topic, a script or a voiceover file to the finished MP4 (intake, script, TTS voice, 3D or 2D picture, music and SFX, render, subtitles), or when the user asks to re-render, re-voice, fix a shot, change the music, add subtitles, loop it or make another language of an existing short. Triggers include "ทำคลิปเรื่อง X", "render ใหม่", "แก้ช็อต", "แก้เสียง", "เปลี่ยนเสียง", "ใส่ซับ", "แก้เพลง", "ทำภาษาอังกฤษ".
---

# Cartoon short: produce (intake → script → voice → picture → sound → MP4)

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first). The script stage is the `cartoon-script` skill.
The account must exist (`accounts/<account>/ACCOUNT.md`); if not, run `cartoon-account` first. No topic yet →
`cartoon-ideas` first.

## Stages: read one file at a time
Before a stage, read its file in `stages/` (only that one). Each file ends with the next file to read.

| stage | file | produces | done when |
|---|---|---|---|
| 1 intake | `stages/1-intake.md` | language, length, starting point | asked once |
| 3 script | `stages/3-script.md` → the `cartoon-script` skill | `SCRIPT.md` (fingerprint, facts, narration) | **user approves** → `Status: approved` |
| 4 voice | `stages/4-voice.md` | `voice.mp3`, `work/phrases.json` | length OK, Thai verified by whisper |
| 5-7 (2D look) | `stages/5-build-2d.md` | `piece.json`, `src/`, `voice.json`, frames, mix, mp4 | QA clean |
| 5 build | `stages/5-build.md` | `work/PLAN.md`, `web/*.js`, `stills/sheet_*.jpg` | look check passes |
| 6 sound | `stages/6-sound.md` | `audio.py` (kit/sound) → `music.wav`, `sfx.wav`, `mix_raw.wav` | levels −6 dB |
| 7 render | `stages/7-render.md` | `frames/`, `versions/vN.mp4`, VIDEO.md | QA clean |

Script approval in stage 3 is the only stop. After it, run to the end without asking unless something is truly
blocked. Engine internals (shader passes, ink, DOF) are in `reference/engine.md`; read it only when editing
`kit/engine/` or the passes in `main.js`. When the user approves a version for posting → `cartoon-publish`.

## Resume or change an existing short
Run `$PY kit/ops/status.py <account>/<slug>`: it prints the stage and `NEXT: <stage file>`. Start there, skipping
intake. When the user names a change, go straight to the stage that owns it, then re-run every later stage it
invalidates. For a 2D project (`piece.json` in it) every picture, sound and render change goes to `5-build-2d.md`
(its steps 2D.3-2D.7):

| user asks | start at | then |
|---|---|---|
| "ทำต่อ" / continue | what `status.py` says | onward |
| "ทำต่อ" on a finished short | done: give the latest `versions/vN.mp4`, offer tweaks, subtitles (`subs.py`) or the next idea | — |
| "render ใหม่" | 7 render | — |
| "แก้ช็อต", change the picture | 5 build (5.6 look check) | 7 |
| "ใส่ซับ", "เปลี่ยนซับ", "ซับแบบอื่น", "เปลี่ยนฟอนต์ซับ", "เอาซับออก" | subs (`7-render.md` → Subtitles; 2D: `5-build-2d.md` 2D.7) | `finish.sh` only (frames stay) |
| "แก้เพลง", "แก้ SFX", "เปลี่ยนแนวเพลง", "เพลงซ้ำ", "เพิ่มเสียงประกอบ" | 6 sound (style/seed/cues, library sounds, `fx`) | 7 (`finish.sh` only, frames stay) |
| "ทำเพลงด้วย AI", "ใช้ Eleven Music" | 6.1 option 2 (`music_ai.py --dry` → confirm cost → one take) | 6.4 mix, 7 (`finish.sh` only) |
| "เพิ่มเสียงในคลัง", "สร้าง SFX", "ทำคลังเสียง" | `kit/sound/README.md` → `sfxlib.py gen/pack/fetch/add` (paid gen: `--dry` + confirm) | — (library only) |
| "แก้เสียง", "เปลี่ยนเสียง", change the script (words: `cartoon-script` `revise.md` first) | 4 voice (confirm first: costs credits; keep the old take in `work/vN/`) | picture: don't re-time shots by hand, drive the existing `story.js` through `kit/engine/warp.js` (`web/storyWarp.js`, anchors old→new frame per phrase); 6 (`audio.py` cue times through the same anchors), subs, 7 |
| "ทำภาษาอังกฤษ", another language of the same video | copy the folder to `<slug>/lang/<xx>/` (without frames/out/versions), new `script.txt` + voice + `pauses.py` | warp the picture as above, translate the on-screen tags, subs, langcheck `--lang <xx>`, 7; its own `VIDEO.md` |
| "เพิ่มเสียงตัวละคร", "หลายเสียง", "ให้ตัวละครพูดเอง", "เปลี่ยนเสียงตัวละคร" | 3 script (`cartoon-script` `revise.md`: `@speaker:` lines) + `voices.json`, then 4 voice (`4-voice.md` → several voices; `--dry` first, only changed lines cost) | warp, subs (`--skip-who` under bubbles), 6, 7 |
| "เพิ่มช่วงเว้น", "เว้นจังหวะ", pauses in the voice | `pauses.py` (free, no new take) | subs, picture timing (warp), 6, 7 |
| "ให้คลิปวนลูป", loop | 5: a last shot that ends on the frame-0 camera with the frame-0 action about to happen (e.g. objects at the apex they fall from); `pauses.py` adds a tail after the last word for it | 6, 7 |
