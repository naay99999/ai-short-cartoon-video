---
name: cartoon-account
description: Use when creating a new social account (channel) for cartoon shorts in this repo, or changing an existing account's niche, genre, look/style, voice, subtitles, music, hashtags, recurring characters (cast) or posting plan. Writes accounts/<account>/ACCOUNT.md and optionally cast/ and the Plan line. Triggers include "สร้าง account", "เปิดช่องใหม่", "ช่องใหม่", "ตั้งค่าช่อง", "เปลี่ยน niche", "เปลี่ยนสไตล์ช่อง", "เปลี่ยนเสียงประจำช่อง", "ออกแบบตัวละครประจำช่อง", "new channel".
---

# Cartoon shorts: create or change an account

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first). An account is one social channel:
`accounts/<account>/` (kebab-case name, e.g. `science-cat`). Its `ACCOUNT.md` holds the defaults every video of the
account inherits (intake only asks what it leaves open), and its `## Rules` / `## Testing` collect what the numbers
taught (`cartoon-learn`). Existing accounts: `ls accounts/`, `$PY kit/ops/status.py --all`.

## 1. Ask (one AskUserQuestion batch, skip what the user already said)
- **Niche and audience**: what the channel is about, who watches, platforms (TikTok / Reels / Shorts / Facebook).
- **Genre**: one or more from `.claude/skills/cartoon-script/genres/README.md` (knowledge, story, whatif, and any the
  user added). Read the table to the user in one line each; a new kind of clip → add a genre first (`cartoon-script`,
  that README → Adding a genre). New channels: standalone clips before series (`genres/story.md` → Lessons).
  Write the bare id (`Genre: story`); skills find `genres/<id>.md` themselves.
- **Language**: Thai or English (variants in other languages are made per video later).
- **Look**: 3D toon (default) or a 2D style. Show them before asking: the 2D gallery
  `node kit/animate/tools/gallery.mjs <scratchpad>/styles.png` (one frame per style; look at it with the user), and
  the showcase clips when rendered (`kit/showcase/README.md`: `bash kit/showcase/render-all.sh` →
  `_sandbox/styles/*.mp4`, the same 9 s story in every look).
- **Voice**: `$PY kit/tools/tts.py --list-voices [--provider paxa|elevenlabs]` (free). Thai defaults: Paxa
  `khanomkrok` (calm documentary), `kaprao` (easygoing male, quiz/experiment), `mooping` (ads/shorts), `nomyen`
  (bright female), ElevenLabs `Duang`; speed (e.g. 1.2). No TTS call here (it costs credits).
- **Subtitles**: none · `karaoke` · `pop` · `boxed` · `minimal` · `outline` (`kit/subs/presets/`), optional font.
- **Music**: a default style from `$PY kit/sound/music.py --list` (free FluidSynth).
- **Hashtags**, and whether the account takes sponsors.
- **Posting rhythm** (optional): daily or not, time, platforms, the mix of clip kinds → the `Plan:` line.

## 2. Write `accounts/<account>/ACCOUNT.md`
Leading `Key: value` lines (the gallery and the tools read them), then sections:
```
# <account>

Platform: TikTok / Reels / Shorts (handles: -)
Niche: <one line: topic, audience, tone>
Genre: <id>[, <id>]
Look: 3d            (or: 2d <style>)
Language: th
Voice: paxa khanomkrok, speed 1.2
Sound: <music style>
Subs: outline [font]            (or: -)
Hashtags: #... #...
Plan: daily 18:00 ig,tiktok; week series 4, standalone 2, sale 1; buffer 3     (only when the user wants a plan)

## Rules
(proven by several clips; filled by cartoon-learn)

## Testing
(one clip or a hunch, with what will prove or kill it)

## Notes
- Sponsors: ... (claims only from the label, #สปอนเซอร์ in the caption; see RULES.md)
```
Other optional lines the skills read: `Cast:` (recurring characters, step 3), `Mix: --music-db -9` (override the 50 %
music level), `Benchmark: <slug> <platform>` (set by `cartoon-learn` once a clip sets the bar), `Loop:` (clips loop
back to frame 0), an `Episode shape:` for a recurring host format. `setup.sh` also writes a bare template when a
video is created in a new account; fill it in with this step rather than leaving `-` values.

## 3. Recurring characters (optional, 3D look)
For a host or a cast that appears in every clip:
1. Design options as flat card sheets (vary glasses, outfit, colours; outfits and poses are the `OUTFITS` of
   `kit/engine/roman.js`, see `cartoon-produce` `stages/5-build.md` → 5.4) and let the user pick.
2. Store the pick in `accounts/<account>/cast/`: `cast.js` (outfits on `roman.js`, a `CAST_SHEET` of poses),
   `CAST.md` (character bible: look, personality, gestures, do/don't), and the reference sheet
   `node kit/tools/castsheet.mjs <account>` → `cast/sheet.png`. Add `Cast: <names> (cast/CAST.md)` to `ACCOUNT.md`.
3. `setup.sh` copies `cast/cast.js` into every new video's `web/cast.js`.

Sets the account reuses go into `accounts/<account>/sets/` after the first short; once it has `sets/main.js`, new
videos link to it as one shared engine (`kit/ops/acct_engine.py`, `cartoon-produce` `stages/5-build.md`).

## 4. Changing an account
Edit only the lines the user changes. A new look or host affects new videos only; a finished short is re-made through
`cartoon-produce` (5.9 in `stages/5-build.md`) only when the user asks. Posted videos linked to the account engine
are frozen copies, so engine changes never reach them.

Next: `cartoon-ideas` (the first 10 ideas for the account).
