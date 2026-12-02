---
name: cartoon-script
description: Use when writing, rewriting or checking the narration script of a cartoon short in this repo (from a picked idea or a topic, or modelled on a reference clip the user attaches), writing scripts ahead without producing them, or adding or changing a script genre (the recipes in genres/). cartoon-produce calls it for its script stage, and cartoon-learn calls it to change a genre after the numbers. Triggers include "เขียนบท", "เขียนสคริปต์", "แก้บท", "ปรับบท", "hook ไม่แรง", "บทยาวไป", "เขียนบทแบบคลิปนี้", "เขียนบทตาม reference", "เขียนบทเก็บไว้", "เพิ่มแนว", "แนวใหม่", "ปรับสูตรการเล่า", "write a script".
---

# Cartoon short: script

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first; originality and paid calls matter most here). The
account must exist (`accounts/<account>/ACCOUNT.md`); if not, `cartoon-account` first.

This skill owns the words of a short: the narration in `SCRIPT.md`, and the **genres** in `genres/`, the recipes a
script is written from. Read only the file the mode below names, plus `craft.md`, which every mode follows.

## Modes

| user asks | mode | file |
|---|---|---|
| a picked idea, a topic, "เขียนบท", `cartoon-produce` stage 3 | write a new script | `write.md` |
| "แก้บท", "hook ไม่แรง", "ยาวไป ตัดให้เหลือ 45 วิ", "ให้เหมือนตอนก่อน", a gallery send-back note about the words | revise a script | `revise.md` |
| a reference clip, link or transcript + "เขียนบทแบบนี้" | write a new script on a reference's shape | `reference.md`, then `write.md` |
| "เพิ่มแนว", "แนวใหม่", a reference + "ทำเป็นแนวใหม่" | add a genre | `genres/README.md` → Adding a genre |
| `cartoon-learn` proposes a recipe change, "ปรับสูตร" | change a genre | `genres/README.md` → Changing a genre |

## Where a script lives
Every script gets its own video folder at once, even one written ahead: `bash kit/tools/setup.sh <account>/<slug>`
(it writes `VIDEO.md` with `Status: script`), then `SCRIPT.md` in it. The gallery lists it under กำลังทำ and
`status.py` names stage 3 until the script is approved. There is no separate list of scripts: ideas live in
`ideas.csv`, scripts in folders, clips in `versions/`.
- Written ahead ("เขียนบทเก็บไว้ 3 เรื่อง"): one folder per script; after approval stop and say "ทำคลิป
  `<account>/<slug>` ต่อ" starts production.
- Given up ("ไม่ทำเรื่องนี้แล้ว"): move the folder to `archive/<account>/<slug>/` (out of the gallery and
  `status.py --all`; move it back to resume) and mark its `ideas.csv` row `dropped`.

## The script fingerprint
The leading lines of `SCRIPT.md` record which recipe made the script, so `cartoon-learn` can tell which part of
which genre a clip's numbers speak about:
```
Title: <video title>
Status: draft                 (approved after the user says yes; status.py reads it)
Genre: <id>                   (a genre in genres/; the account's first Genre: by default)
Hook: <hook id>               (from the genre's ## Hooks)
Ending: <ending id>           (from the genre's ## Endings)
Target: <seconds> s
Shape: ref <YYYY-MM-DD> <what the reference was, in a few words>     (only when written on a reference)
```
A hook or ending that fits no id in the genre gets a new short kebab-case id here and one line in that genre's
`## Hooks` / `## Endings` marked `(new, untested)`: adding an option is not a recipe change.

## The approval stop
Every mode ends by showing the script (`craft.md` → Show the script) and **waiting for the user's yes**. This is
the only stop before paid work (TTS). On yes: `Status: approved` in `SCRIPT.md`, the narration into `script.txt`,
then hand back: inside `cartoon-produce` go on to `stages/4-voice.md`; on its own, stop and say what to type next.
What the user changed or rejected before saying yes is feedback for the genre (`genres/README.md` → Learning loop).

Next: `cartoon-produce` (`stages/4-voice.md`), or the user's next request.
