---
name: cartoon-publish
description: Use when a cartoon short from this repo is approved for posting or is being posted, or to plan an account's posting calendar - building the publish kit (mp4, caption, cover, pinned-comment options), freezing the account engine, today's post kit, marking a clip as posted, and filling or moving plan.csv slots. Triggers include "พร้อมลง", "อนุมัติ", "ผ่านแล้ว", "วันนี้ลงอะไร", "ลงคลิป", "ลงแล้ว", "วางแผน", "แผนสัปดาห์", "ลงอะไรดี", "คลิปพอไหม", "เช็คพื้นที่", "เคลียร์พื้นที่", "ดิสก์เต็ม".
---

# Cartoon short: publish and plan

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first). The user uploads to the platforms by hand; this
skill prepares everything and records what went up. The gallery (`bun run app`) shows the kit on each video's post
tab.

## 1. Approve a version ("พร้อมลง", "อนุมัติ v3")
Inside `accounts/<account>/<slug>/` (`R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`):
1. Copy the approved `versions/vN.mp4` to `publish/<slug>.mp4` and set `VIDEO.md` `Current: vN`.
2. `publish/caption.txt`: first line = the post title (or `publish/title.txt` for a separate Shorts title), then
   2-4 short lines that make people comment (the vote, a question), then the `Hashtags:` of `ACCOUNT.md`
   (+ `#สปอนเซอร์` when the clip has a `Sponsor:` line). A series part says which part it is.
3. `publish/cover.jpg`: a frame from the video (a clear face, eyes open: check the blink, the frame next to it often
   has one) with as little text as possible: a chip with the part number (`EP2`) and ONE short click-bait line (two
   lines at most, ~110 px Kanit Black with an ink stroke) on a dark gradient behind the text. Keep the text inside the
   middle 3:4 that Instagram crops on the profile grid (y 240-1680 at 1080x1920) and off the faces. Long cover copy
   (recaps, the vote, hashtags) belongs in the caption. Keep the frame-only cover as `cover_plain.jpg`. A series can
   keep a small `work/covers.py` that draws its covers.
4. `publish/comments.json`: 2-3 pinned-comment options, the recommended one first:
   `{"options": [{"id": "a", "text": "...", "why": "...", "recommended": true}], "chosen": null}`. The gallery's post
   tab lets the user pick one and saves it as `chosen`.
5. `VIDEO.md` `Status: approved`. A video linked to an account engine (`web/ENGINE` says linked):
   `$PY kit/ops/acct_engine.py freeze <account>/<slug>` so later engine changes never alter it.
6. Optional, to save space: delete `frames/`, `out/` and `stills/` (versions/ and publish/ keep the result;
   `status.py` then reports `done (cleared)`; re-render frames before any later change).

Do not commit unless asked.

## 2. Plan the calendar (accounts with a `Plan:` line)
`Plan:` in `ACCOUNT.md`, e.g. `Plan: daily 18:00 ig,tiktok; week series 4, standalone 2, sale 1; buffer 3`
(`sale` = sponsor + basket clips; `buffer` = approved clips ready ahead). The slots live in `accounts/<account>/plan.csv`.
- `$PY kit/ops/plan.py check <account>`: buffer, empty days, mix against `Plan:`, warnings. `plan.py show <account>`
  for the calendar with each clip's state.
- Fill empty slots from approved clips first, then from `ideas.csv` (`queued`, then `open`):
  `plan.py add <account> --date D [--time T] --kind series|standalone|sponsor|basket [--slug S] [--title ..]
  [--series ..] [--product ..] [--test "what this post tests"]`. Move with `plan.py move <account> "D T" "D2 T2" [--swap]`
  (the gallery's plan page drags slots the same way).
- Too few ready clips for the buffer → offer `cartoon-ideas` / `cartoon-produce` for the open slots, oldest first.

## 3. Post day ("วันนี้ลงอะไร")
1. `$PY kit/ops/plan.py today <account>` gives the file, caption, chosen pinned comment and the checklist. Give
   them to the user; no plan → give `publish/<slug>.mp4`, `caption.txt`, `cover.jpg` and the chosen comment.
2. When the user says it is up: `$PY kit/ops/plan.py posted <account>/<slug> --at "YYYY-MM-DD HH:MM"
   [--platforms ig,tiktok]` (sets `Status: posted` + `Posted:`, freezes the engine). Without `plan.py`: set
   `Status: posted` and `Posted: 2026-11-25 18:00 Instagram, TikTok` in `VIDEO.md` by hand.
3. Then free its disk space: `$PY kit/ops/storage.py clean <account>/<slug>` (dry run) and tell the user how much it
   frees; run it again with `--yes` only on their yes. It clears frames/, stills/, old versions, subs.mov and mix stems;
   voice takes, script, web/, music, mix_raw.wav and publish/ stay, so a re-render needs no new TTS.
   "เช็คพื้นที่" / "ดิสก์เต็ม": `$PY kit/ops/storage.py report` (disk free, size per video), then offer
   `storage.py clean <account>` for the posted clips (dry run first, `--yes` on the user's yes).

Next: `cartoon-learn` at ~24 h, ~72 h and ~7 d after posting (`plan.py due <account>` lists what is due).
