---
name: cartoon-short
description: Use first for any work on vertical animated cartoon shorts in this repo (Thai or English; 3D toon or a 2D style), when the user's request does not clearly belong to one phase, or to continue a short ("ทำคลิป X ต่อ", "ทำต่อ", "ทำ short", "ทำคลิปการ์ตูน", "make a short about ..."). Routes to the phase skills cartoon-setup, cartoon-account, cartoon-ideas, cartoon-script, cartoon-produce, cartoon-publish and cartoon-learn, and holds the shared rules (RULES.md).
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
| (3) script | `cartoon-script` | called by produce for its script stage; on its own: write or fix a script, write scripts ahead, a reference clip's shape, add or change a genre | `SCRIPT.md` approved; `genres/` |
| 4 publish | `cartoon-publish` | the user approves a version; "พร้อมลง", "วันนี้ลงอะไร", "วางแผน" | `publish/` kit, `Status: approved` → `posted` |
| 5 learn | `cartoon-learn` | ~24 h / 72 h / 7 d after posting; "ดูสถิติ", "สรุปสัปดาห์" | `metrics.csv` readings, lessons in `ACCOUNT.md` / genres, proposed genre changes |

Learn feeds back into ideas and scripts (the next pitch and the next script read the lessons; recipe changes need the user's yes). Each phase skill and each stage file ends with a `Next:` line; at the end of every phase tell the user what
comes next and what to type (`RULES.md` → End of every phase).

## Where is a short at?
`$PY kit/ops/status.py <account>/<slug>` prints one ✓/✗ line per stage artifact, the title for `finish.sh`, and
`NEXT: <stage file>` (a file in `.claude/skills/cartoon-produce/stages/`). `--all` lists every account and video with
its `VIDEO.md` status. A short with `Status: approved` or `posted` belongs to `cartoon-publish` / `cartoon-learn`.

## VIDEO.md status and series (the gallery shows exactly these lines)
`Status:` is one word from this list; a note may follow it (`shelved (vote 1 = B won)`), any other word shows as
กำลังทำ with a warning. Nothing reads the platforms: a status only changes when someone writes it.

| Status | Set when | By |
|---|---|---|
| `script` | the clip folder exists (`setup.sh`), or the gallery sent a version back | setup.sh / gallery |
| `review` | a new `versions/vN.mp4` is delivered | `cartoon-produce` (7-render) |
| `approved` | the publish kit is built (`cartoon-publish` step 6); the gallery's "ผ่าน" sets it itself when `publish/` already holds that version | agent / gallery |
| `posted` | the user says it is up: `plan.py posted <acct>/<slug> --at "YYYY-MM-DD HH:MM"` (date, time and platforms in `Posted:`) | agent, or the user in the gallery |
| `shelved` | a part that will not go up (the losing vote branch, a dropped clip) | agent |

- A user word is the trigger: "ผ่าน/ok/พร้อมโพสต์" → build the kit and set `approved` in the same turn; "โพสต์แล้ว/ลงแล้ว"
  (or numbers or screenshots of a clip, which prove it is up) → `posted` with its time; never leave a clip at
  `review` after the user approved it. Ask for the post time when it is missing; the gallery asks "ลงแล้วหรือยัง?" on
  clips that stayed `approved` for 2+ days, and so should the agent when it sees one.
- `Series:` is the story's name, the exact same text in every part (finale and side branches too), nothing after it;
  part notes go on a `Part:` line (`cartoon-script` craft.md → Series line). A standalone clip has no `Series:`.

## No short named ("ทำต่อ", "วันนี้ทำอะไรดี", "มีอะไรค้าง", a new session)
The agent does not remember earlier sessions; the files do. Build the picture before choosing:
1. `$PY kit/ops/status.py --all`: every account and video with its `VIDEO.md` status and pipeline stage.
2. For each account with `plan.csv`: `$PY kit/ops/plan.py due <account>` (number readings due now) and
   `$PY kit/ops/plan.py check <account>` (empty slots, too few ready clips).
3. No account at all → `cartoon-setup` check, then `cartoon-account`.

Summarise in a short list, most urgent first, each with the skill it goes to and what to type:
readings due (`cartoon-learn`) → today's post or approved clips not posted yet (`cartoon-publish`) → shorts waiting
for review (`Status: review`, the user watches `versions/vN.mp4`; a `Review: passed vN` line means the user already
passed it in the gallery → `cartoon-publish` for that version) → shorts sent back from the gallery (`Review: returned vN
DATE — note`, `Status: script`: the note is the change to make, `cartoon-produce` change table) → unfinished shorts (`cartoon-produce` at the stage
`status.py` names) → empty plan slots or no open ideas (`cartoon-ideas`). Recommend one and ask which to do.

## Request → skill

| user asks | skill (and where inside it) |
|---|---|
| "ติดตั้ง", setup, a tool fails | `cartoon-setup` |
| "สร้าง account", "ช่องใหม่", "เปลี่ยน niche/look/เสียงประจำช่อง", "ออกแบบตัวละครประจำช่อง" | `cartoon-account` |
| "หาไอเดีย", "ทำคลิปอะไรดี", "เรื่องสั้นจบในตอน", "1 ep", "ทำภาค 2" | `cartoon-ideas` |
| "เขียนบท", "แก้บท", "เขียนบทแบบคลิปนี้", "เขียนบทเก็บไว้" | `cartoon-script` |
| "เพิ่มแนว", "แนวใหม่", "ปรับสูตรการเล่า", study another channel's storytelling | `cartoon-script` → `genres/README.md` (add or change a genre) |
| "ทำคลิป X ต่อ" | what `status.py <account>/<slug>` says (usually `cartoon-produce`) |
| "ทำต่อ", "วันนี้ทำอะไรดี", "มีอะไรค้าง" (no short named) | the overview above |
| a topic, a script, a voice file, "ทำคลิปเรื่อง X" | `cartoon-produce` (stage 1 intake) |
| "render ใหม่", "แก้ช็อต", "แก้เสียง", "เปลี่ยนเสียง", "ใส่ซับ", "แก้เพลง", "แก้ SFX", "ทำภาษาอังกฤษ", "ให้คลิปวนลูป" | `cartoon-produce` → its change table |
| "พร้อมลง", "อนุมัติ", "วันนี้ลงอะไร", "ลงคลิปแล้ว", "วางแผน", "แผนสัปดาห์", "คลิปพอไหม" | `cartoon-publish` |
| "ดูสถิติ", "วิเคราะห์คลิป X", "คลิปไหนได้ผลดี", "สรุปสัปดาห์" | `cartoon-learn` |
