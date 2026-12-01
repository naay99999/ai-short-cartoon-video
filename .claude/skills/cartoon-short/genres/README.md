# Script genres

Every short is written in one genre. A genre file holds how to pitch (`cartoon-ideas`) and write (`cartoon-produce` stage 3) that kind of clip,
plus the lessons learned across all accounts. Genres grow: edit them when the numbers teach something, add a new one
when a new kind of clip is tried.

| id | file | what it is | accounts |
|---|---|---|---|
| `knowledge` | `knowledge.md` | short explainer: an everyday question, shown and answered (20-40 s) | — |
| `whatif` | `whatif.md` | Thai what-if / เรื่องสมมุติ: a type or a world rule, deadpan consequences (60-110 s) | — |
| `story` | `story.md` | told story / drama / suspense, one-off or a series in parts (2-10 min) | — |
| `dilemma` | `dilemma.md` | ถ้าเป็นคุณ: second-person horror/survival one-off in a Thai place, ends on a two-bad-options choice (50-66 s) | - (to try) |
| `challenge` | `challenge.md` | Day N/30: an underdog with a deadline, comments vote tomorrow's task (85-95 s, daily) | - (to try) |

## Which genre
- `ACCOUNT.md` has `Genre: <id>` (one or more, comma-separated; the first is the default). The account's own lines
  (Episode shape, Script, Voice, Length, Notes) refine the genre and win where they differ.
- A video may use another genre: put `Genre: <id>` in its `SCRIPT.md` under `Title:` and say why in one line.
- No `Genre:` line: ask the user once, then write it into `ACCOUNT.md`.

## Shape of a genre file
Keep these sections so every genre reads the same:
1. `# <Name>` + one paragraph: what makes this kind of clip spread.
2. `## Premise` how to find and pitch ideas (what each of the 10 ideas in `cartoon-ideas` must name).
3. `## Beats` the narration recipe in order, with timings.
4. `## Length and pace`.
5. `## Checklist` before showing a script.
6. `## Mistakes` (mistake → fix), optional.
7. `## Lessons` dated, with evidence and how sure: `- 2026-11-20 (3 clips, hunch): ... (slug-a vs slug-b)`.

## Adding a genre
When the user wants a new kind of clip (e.g. "คลิปจัดอันดับ", "คลิปเปรียบเทียบ", "ข่าวสั้น"), or a study of other
channels shows one worth trying:
1. Study 2-5 strong examples (views, structure, hook, ending; never copy their lines, plots or characters).
2. Write `genres/<id>.md` in the shape above, add a row to the table, and give the source in one line.
3. Set `Genre:` in the accounts that will use it. A first clip in a new genre is a test: say so in its `VIDEO.md`.

## Learning loop
- After `cartoon-learn` (numbers) or a study of other channels: a lesson about the **kind of clip** (hooks, length, endings,
  pacing) goes into the genre's `## Lessons`; a lesson about **one account** (its host, its look, its audience) goes
  into that account's `ACCOUNT.md` (`## Rules` when proven, `## Testing` when not yet; older accounts: Notes).
- When a lesson is proven (several clips agree), move it from `## Lessons` into the recipe itself and delete the line;
  when a newer lesson contradicts an older one, keep the newer one and say what replaced what.
