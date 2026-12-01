---
name: cartoon-short
description: Use first for any work on vertical animated cartoon shorts in this repo (Thai or English; 3D toon or a 2D style), when the user's request does not clearly belong to one phase, or to continue a short ("ทำคลิป X ต่อ", "ทำต่อ", "ทำ short", "ทำคลิปการ์ตูน", "make a short about ..."). Routes to the phase skills cartoon-setup, cartoon-account, cartoon-ideas, cartoon-produce, cartoon-publish and cartoon-learn, and holds the shared rules (RULES.md) and script genres (genres/).
---

# Cartoon short: the router

Making a short runs in phases, one skill each. This skill picks the phase; it does no stage work itself.

**Before any phase:** read `RULES.md` in this folder (looks, repo layout, `PY`/`R`/`K` paths, content rules, audio
levels, API keys and paid calls). Every `cartoon-*` skill follows it.

## The phases

| phase | skill | starts when | ends with |
|---|---|---|---|
| 0 setup | `cartoon-setup` | first run on a machine, or a tool is missing | bun, .venv, ffmpeg, fonts, soundfont, `.env` keys |
| 1 account | `cartoon-account` | no account yet, a new channel, or changing an account's niche, look, voice, cast or plan | `accounts/<account>/ACCOUNT.md` (+ `cast/`, `Plan:`) |
| 2 ideas | `cartoon-ideas` | "หาไอเดีย", "ทำคลิปอะไรดี", the user has no topic | the user picks one idea → `ideas.csv` |
| 3 produce | `cartoon-produce` | a picked idea, a topic, a script or a voice file; any change to a short | `versions/vN.mp4`, `Status: review` |
| 4 publish | `cartoon-publish` | the user approves a version; "พร้อมลง", "วันนี้ลงอะไร", "วางแผน" | `publish/` kit, `Status: approved` → `posted` |
| 5 learn | `cartoon-learn` | ~24 h / 72 h / 7 d after posting; "ดูสถิติ", "สรุปสัปดาห์" | `metrics.csv` readings, lessons in `ACCOUNT.md` / genres |

Learn feeds back into ideas (the next pitch reads the lessons). Each phase skill ends by naming the next one.

## Where is a short at?
`$PY kit/tools/status.py <account>/<slug>` prints one ✓/✗ line per stage artifact, the title for `finish.sh`, and
`NEXT: <stage file>` (a file in `.claude/skills/cartoon-produce/stages/`). `--all` lists every account and video with
its `VIDEO.md` status. A short with `Status: approved` or `posted` belongs to `cartoon-publish` / `cartoon-learn`.

## Request → skill

| user asks | skill (and where inside it) |
|---|---|
| "ติดตั้ง", setup, a tool fails | `cartoon-setup` |
| "สร้าง account", "ช่องใหม่", "เปลี่ยน niche/look/เสียงประจำช่อง", "ออกแบบตัวละครประจำช่อง" | `cartoon-account` |
| "หาไอเดีย", "ทำคลิปอะไรดี", "เรื่องสั้นจบในตอน", "1 ep", "ทำภาค 2" | `cartoon-ideas` |
| "เพิ่มแนว", "แนวใหม่", "ปรับสูตรการเล่า", study another channel's storytelling | `genres/README.md` here (add or edit a genre) |
| "ทำต่อ", "ทำคลิป X ต่อ" | what `status.py` says (usually `cartoon-produce`) |
| a topic, a script, a voice file, "ทำคลิปเรื่อง X" | `cartoon-produce` (stage 1 intake) |
| "render ใหม่", "แก้ช็อต", "แก้เสียง", "เปลี่ยนเสียง", "ใส่ซับ", "แก้เพลง", "แก้ SFX", "ทำภาษาอังกฤษ", "ให้คลิปวนลูป" | `cartoon-produce` → its change table |
| "พร้อมลง", "อนุมัติ", "วันนี้ลงอะไร", "ลงคลิปแล้ว", "วางแผน", "แผนสัปดาห์", "คลิปพอไหม" | `cartoon-publish` |
| "ดูสถิติ", "วิเคราะห์คลิป X", "คลิปไหนได้ผลดี", "สรุปสัปดาห์" | `cartoon-learn` |
