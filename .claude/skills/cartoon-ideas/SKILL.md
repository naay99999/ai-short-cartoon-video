---
name: cartoon-ideas
description: Use when the user needs ideas for the next cartoon short of an account in this repo, or wants a one-shot story, a part 2 or a series idea pitched (10 fact-checked ideas in the account's genre, saved to ideas.csv). Triggers include "หาไอเดีย", "ทำคลิปอะไรดี", "ขอไอเดีย", "เรื่องสั้นจบในตอน", "1 ep", "ทำภาค 2", "more ideas".
---

# Cartoon short: 10 video ideas

Rules: `.claude/skills/cartoon-short/RULES.md` (read it first). The account must exist; if not, `cartoon-account` first.

First read `accounts/<account>/ideas.csv` if it exists: rows with `status` `open` are ideas already offered and fact-checked; offer the best of them again alongside new ones (never repeat `picked`/`done`/`dropped` rows).

If the account has `metrics.csv`, read `$PY kit/ops/metrics.py compare <account>` and `metrics.py votes <account>` first (which hooks, lengths and votes worked; see `cartoon-learn`), and the `## Rules` / `## Testing` (or Notes) of `ACCOUNT.md`, and favour what retained or converted best.

Pick the genre: the `Genre:` line of `ACCOUNT.md` (see `.claude/skills/cartoon-script/genres/README.md`; no line → ask once and write it). Read that genre file (`.claude/skills/cartoon-script/genres/<id>.md`): its `## Premise` says what each idea must name, its `## Hooks` the hook options, and its `## Lessons` what has worked. The general rules below apply to every genre; the genre file wins where it is more specific.

Give exactly 10 ideas in one reply, numbered, and ask the user to reply with a number (or "more"). Each idea gets what its genre's `## Premise` asks for; by default:
- **Title** (5-8 words, curiosity-driven, e.g. "The Soldier Who Never Left").
- **Hook line**: the first spoken sentence, a paradox stated as fact ("A man sold the Eiffel Tower. Twice.").
- **The twist** in one line (the ironic payoff that ends the video).
- **Why it animates well**: the 2-3 big visual moments (a collapse, a reveal, a chase).
- **True or legend**: say plainly whether it is documented history, a disputed account or folklore.
- **Device** (when `ACCOUNT.md` lists show devices): the one that fits the answer, and never the device of the account's last clip (its `Devices used` note / the last `done` rows of `ideas.csv`).

Every idea, in any genre, also names its spine (`.claude/skills/cartoon-script/craft.md` → Structure), in one line each:
- **Hook**: the hardest line or image, for the first 3 s, and the bigger-than-its-cause consequence that follows by 10 s,
  with the genre's hook id it uses (`## Hooks`).
- **Ladder**: 5+ countable rungs for the build-up (clock times, days, money, a circle closing in). An idea that cannot
  name five rungs is dropped, not pitched.
- **Payoff**: the turn that answers the hook, and the question it opens next.
- For a standalone (one-part) account or clip, also (`.claude/skills/cartoon-script/genres/story.md` → Standalone one-shot): the **share beat**
  (who the viewer would send it to), the **open-ending line**, and the **sequel premise** in one line. An idea whose
  main question cannot be answered inside one clip is dropped.

What makes an idea right for this format:
- One surprising story with a physical cause and effect you can show, plus a simple everyday analogy that explains it.
- A clear everyman character, stakes that escalate, and a twist in the last line.
- A setting buildable from simple 3D shapes plus cartoon cards (towns, bridges, ships, castles, deserts, labs, palaces).
- Mix the 10 across eras and themes: ancient, medieval, 1800s, modern, science, animals, inventions, disasters, weird laws, lucky accidents. For Thai videos, include some Thai/Asian stories.
- Verify the key facts of anything presented as true with a web search before offering it. Don't present a viral legend as fact; frame it as "legend says".
- No real living people as the butt of a joke, nothing graphic and nothing political.

After the user picks, save every idea to `accounts/<account>/ideas.csv` (local only, never in git; columns `id,status,added,title,hook,answer,visual,device,reuse,truth,sources`): the chosen one `picked` (later `done:<slug>`), ones the user wants made later `queued`, the rest `open`, so they can be chosen later.

Next: `cartoon-produce`. The picked idea is the starting point: intake (`stages/1-intake.md`) skips what the account already sets, then `stages/3-script.md` (the `cartoon-script` skill). To only write the script now: `cartoon-script`.
