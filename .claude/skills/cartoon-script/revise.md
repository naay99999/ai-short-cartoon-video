# Revise a script

Part of the `cartoon-script` skill. Follow `craft.md` throughout.

Read the short's `SCRIPT.md` (its fingerprint and narration), its genre file, and what the user wants changed: their
words, or a gallery send-back note (`VIDEO.md` → `Review: returned vN DATE — note`).

## Before the voice exists (`Status: draft`)
Change the script, keep the fingerprint up to date (a new hook → a new `Hook:` id), show it again (`craft.md` →
Show the script) and wait for the yes.

## After the voice exists (`voice.mp3` is there)
The narration is what the voice says, so any change to the words means a new TTS take, which **costs credits**. Say
so and get a yes before anything else, then:
1. Keep the old script: copy `SCRIPT.md` and `script.txt` to `work/vN/` (N = the version they made).
2. Revise as above; the approved text goes into `script.txt`.
3. Hand over to `cartoon-produce`, change table → "แก้เสียง / change the script": a new take, the picture driven
   through `warp.js`, sound, subtitles, render.
A change that only needs pauses (`pauses.py`) or a different voice reading the same words is not a script change:
send it straight to `cartoon-produce`.

## Common requests
| user says | change |
|---|---|
| "hook ไม่แรง" | rewrite the first 10 s only: try a different id from the genre's `## Hooks` and say which |
| "ยาวไป", "ตัดให้เหลือ N วิ" | drop whole beats, weakest first (the one with the smallest open question in the retention map); never speed the voice up instead |
| "ให้เหมือนตอนก่อน" | match the previous part's register line by line (`craft.md` → Same narrator voice) |
| "จบห้วนไป", "จบไวไป" | the genre's ending beat in full (e.g. story Beats 7, the decision beat) |
| "ภาษาแข็ง", "ไม่เป็นธรรมชาติ" | `craft.md` → Natural spoken flow; read the lines aloud |

What the user disliked, in their words, is a lesson candidate (`genres/README.md` → Learning loop).

Next: `craft.md` → Show the script, then the approval stop.
