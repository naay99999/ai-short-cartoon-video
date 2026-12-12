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
5. `publish/story/`: the Instagram story images, always (a kit without them is not ready to post; user 2026-12-09).
   1080x1920 frames from the video, drawn by `work/story.py` (copy the last clip's `work/story.py` and change the
   frames and lines): `story-1-*.jpg` = the "new" story (chip `เรื่องใหม่มาแล้ว` or `ภาค 2 มาแล้ว`, the hook line,
   `ดูคลิปเต็มที่โพสต์ล่าสุด`); `story-2-*.jpg` = the vote poll when the clip has a vote (the options at the top, the
   question at the bottom, room for the IG poll sticker), otherwise the closing question with room for the IG question
   sticker. Text in the lower part on a dark gradient, off faces, no spoiler of the payoff, no shop story (the link
   stays in the pinned comment). Check `work/story_preview.jpg` by eye before sending.
6. `VIDEO.md` `Status: approved`. A video linked to an account engine (`web/ENGINE` says linked):
   `$PY kit/ops/acct_engine.py freeze <account>/<slug>` so later engine changes never alter it.
7. Optional, to save space: delete `frames/`, `out/` and `stills/` (versions/ and publish/ keep the result;
   `status.py` then reports `done (cleared)`; re-render frames before any later change).
8. Ask the user when it goes up, always, before calling the kit done (user 2026-12-12: the plan page and the
   gallery must show the real date). Accounts with a `Plan:` line: run `plan.py check <account>` and `plan.py show
   <account>` first, then ask with a suggestion: the slot that already holds this slug, else the next open slot that
   fits its kind and keeps a series in part order (EP2 after EP1's date), e.g. "ลงวันไหนดีครับ แนะนำ 2026-12-14 18:00
   (ช่องว่างถัดไป, ต่อจาก EP1 วันที่ 13)". On the answer: a slug already in the plan at another time → `plan.py move
   <account> "OLD D T" "D T" [--swap]`; otherwise `plan.py add <account> --date D --time T --kind .. --slug <slug>
   [--series ..]` (an open slot at that date and time: add `--replace`). Then `plan.py show` and read the slot back to
   the user. An account without `Plan:` has no calendar: just repeat the date in the hand-over. Never pick the date
   alone; "ไม่รู้ / เดี๋ยวบอก" leaves the clip unscheduled and `plan.py check` will list it in the buffer.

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
   them to the user; no plan → give `publish/<slug>.mp4`, `caption.txt`, `cover.jpg`, the chosen comment and the `story/` images.
2. When the user says it is up, ask the actual post time unless they gave it (do not assume the planned slot or
   now), then: `$PY kit/ops/plan.py posted <account>/<slug> --at "YYYY-MM-DD HH:MM"
   [--platforms ig,tiktok]` (sets `Status: posted` + `Posted:`, freezes the engine). Without `plan.py`: set
   `Status: posted` and `Posted: 2026-11-25 18:00 Instagram, TikTok` in `VIDEO.md` by hand. The user posts by hand
   and may not say so: when handing over a kit, ask them to send the post time once it is up; when a clip is still
   `approved` 2+ days later, or the user reports its views, ask or record it (views prove it is up). A part that will
   not go up: `Status: shelved (why)`. Full status table: `cartoon-short` → VIDEO.md status and series.
3. Then free its disk space: `$PY kit/ops/storage.py clean <account>/<slug>` (dry run) and tell the user how much it
   frees; run it again with `--yes` only on their yes. It clears frames/, stills/, old versions, subs.mov and mix stems;
   voice takes, script, web/, music, mix_raw.wav and publish/ stay, so a re-render needs no new TTS.
   "เช็คพื้นที่" / "ดิสก์เต็ม": `$PY kit/ops/storage.py report` (disk free, size per video), then offer
   `storage.py clean <account>` for the posted clips (dry run first, `--yes` on the user's yes).

Next: `cartoon-learn` at ~24 h, ~72 h and ~7 d after posting (`plan.py due <account>` lists what is due).
