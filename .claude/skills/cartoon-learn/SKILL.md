---
name: cartoon-learn
description: Use after a cartoon short from this repo is posted, to record and read its numbers (Instagram, TikTok, Facebook, YouTube insights from the user's screenshots, comment votes), compare clips against the account's benchmark and against each other by script recipe (genre, hook, ending), review a week, write lessons into ACCOUNT.md and the genre files, and propose genre recipe changes for the user to approve. Triggers include "ดูสถิติ", "วิเคราะห์คลิป X", "คลิปไหนได้ผลดี", "ยอดวิว", "สรุปสัปดาห์", "weekly review", "อ่านตัวเลข".
---

# Cartoon short: learn from the numbers

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first). Readings are due ~24 h, ~72 h and ~7 d after
posting: `$PY kit/ops/plan.py due <account>` lists which clips need one now (accounts with `plan.csv`).

## Readings (Instagram / TikTok / Facebook / YouTube)
Numbers live in `accounts/<account>/metrics.csv` (local only, never in git; one row = one video × platform × reading) through
`kit/ops/metrics.py`; vote options and winners in each part's `VIDEO.md` (`Vote: A / B`, `Vote won: A -> <next slug>`).
Readings: at ~24 h, ~72 h and ~7 d after posting; retention is noisy before 24 h.

1. **Get the numbers.** Ask the user for screenshots of each platform's insights for the clip, and read them yourself
   (the user does not type numbers):
   - Instagram Reel insights: views, likes, comments, shares, saves, follows, skip rate, average watch time, the
     retention graph (read the % at 3 s, 10 s and 1 m off the curve; say they are read off a graph).
   - TikTok analytics: views, likes, comments, shares, saves, average watch time, watched full video %, new followers,
     the retention graph (3 s / 10 s / 1 m).
   - Facebook Reels insights and YouTube Studio (Shorts): the same fields where they exist.
   Read back what you read in one short table and fix what the user corrects. A number you cannot read stays empty.
2. **Count the vote.** The comment count for each of the two words (`Vote:` line) per platform: from screenshots of the
   comments, or counts the user gives. Say how they were counted (all comments, or the first N). Then
   `--vote-a` / `--vote-b` in the same reading.
3. **Save**: `$PY kit/ops/metrics.py add <account>/<slug> --platform ig|tiktok|facebook|youtube --checked "YYYY-MM-DD HH:MM"
   --views … --at3s … --at10s … --at1m … --avg-watch <s> --skip <%> --vote-a … --vote-b … --source screenshot`.
   Percent as percent (73, not 0.73). Age is computed from the `Posted:` date and time; without a time give `--age-h`.
   Length comes from the `Current:` version; if another version was posted, pass `--length`.
   Set `Posted:` with the time (`2026-11-25 18:00 Instagram, TikTok`) when the user says when it went up.
4. **Read**: `$PY kit/ops/metrics.py compare <account>` (one row per video × platform: retention vs the
   `Benchmark:` of `ACCOUNT.md`, average watch %, skip, votes per 1 000 views, and the **weakest part**: hook 0-3 s,
   hook 3-10 s or ladder 10 s-1 m) and `metrics.py votes <account>` (each part's options, counts, the winner the next
   part followed; `!!` when the next part did not follow the comments). Map the weakest part onto `work/phrases.json`
   and the shot in `work/PLAN.md`.
   - **Read drops by part** (`.claude/skills/cartoon-script/craft.md` → Structure): at 3 s = the first line/picture, 3-10 s = the hook's
     consequence, 10 s-1 m = the ladder's pace, the end = the payoff. Compare with the account's benchmark (a
     `Benchmark:` note in `ACCOUNT.md`, e.g. `Benchmark: <slug> ig`: that clip's latest reading is the yardstick)
     and name the weakest part, not only the weakest phrase.
   - Look for patterns across clips, not single clips. Group the clips by their script fingerprint (the leading
     `Genre:` / `Hook:` / `Ending:` / `Target:` / `Shape:` lines of each `SCRIPT.md`) and compare within one genre:
     hook ids at 3 s and 10 s, ending ids by comments and votes per 1 000 views, length by average watch %. Also
     topic and music style. A clip without a fingerprint (older scripts): infer the hook and ending from its
     narration and say so.
5. Write 2-5 dated, concrete lessons. About the kind of clip (hook, length, ending, pacing) → the genre's `## Lessons`
   in `.claude/skills/cartoon-script/genres/<id>.md`, naming the hook or ending ids it is about (see
   `.claude/skills/cartoon-script/genres/README.md` → Learning loop); about this account only →
   `accounts/<account>/ACCOUNT.md`: `## Rules` when proven (several clips agree), `## Testing` when one clip or a
   hunch, with what will prove or kill it (accounts without those sections: `## Notes`), e.g.
   `2026-11-20: question hooks keep 3 s retention 85 % vs 62 % for statement hooks (<slug-a> vs <slug-b>)`. No secrets.
   Say how sure it is (few clips = a hunch).
6. **Propose recipe changes, never apply them alone.** When a genre's lessons now point the same way (3 or more clips
   agree, none against) or the user's feedback says a recipe line is wrong, propose the change as in
   `.claude/skills/cartoon-script/genres/README.md` → Changing a genre: one change per question, before → after, the
   evidence and how sure. Apply only what the user says yes to, with a `## Changelog` line. Same for a genre's
   `Status:` (testing → in use → dropped).
7. Offer to apply a lesson to the next idea (`cartoon-ideas`) or to fix the weakest phrase of this clip (`cartoon-script`
   `revise.md`; a new voice take costs credits: confirm first).

## Week review ("สรุปสัปดาห์")
1. `$PY kit/ops/plan.py week <account> --last` (done vs plan, ER per clip, what each slot's `test` was meant to show)
   and `$PY kit/ops/metrics.py compare <account>`.
2. Name the best and the lowest clip by ER and retention, and what each `test` showed (or that it needs more clips).
3. Lessons and proposals as in steps 5-6 above. Then offer next week's slots (`cartoon-publish` → plan) and ideas that use the
   lessons (`cartoon-ideas`).

Next: `cartoon-ideas` (the next pitch reads these lessons) or `cartoon-script` (the next script does).
