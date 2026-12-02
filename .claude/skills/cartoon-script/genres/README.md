# Script genres

A genre is a **script recipe**: how a kind of clip is pitched (`cartoon-ideas`) and written (`cartoon-script`), plus
what the numbers taught about it. Genres are not proven formulas. Each says where it came from and how sure it is,
and it gets better through the learning loop below. Add your own: the three here are only a starting set.

| id | file | what it is | length | status |
|---|---|---|---|---|
| `knowledge` | `knowledge.md` | short explainer: an everyday question, shown and answered | 20-40 s | in use |
| `story` | `story.md` | told story / drama / suspense, a standalone one-shot or a series in parts | 1:15-1:45 one-shot, up to 10 min a part | in use |
| `whatif` | `whatif.md` | Thai what-if / เรื่องสมมุติ: a type or a world rule, deadpan consequences | 55-65 s | in use |

## Which genre a script uses
- `ACCOUNT.md` has `Genre: <id>` (one or more, comma-separated; the first is the default). The account's own lines
  (Episode shape, Length, Voice, `## Rules` / `## Testing`) refine the genre and win where they differ.
- A video may use another genre: its `SCRIPT.md` says `Genre: <id>`, and why in one line.
- No `Genre:` line: ask the user once, then write it into `ACCOUNT.md`.

## Shape of a genre file
Copy `_template.md`. Every genre has the same sections, in this order:
1. `# <Name>` + one paragraph: what makes this kind of clip spread.
2. Leading lines: `Status: testing | in use | dropped` and `Source:` (where the recipe came from, in one line).
3. `## Premise`: how to find and pitch ideas (what each of the 10 ideas in `cartoon-ideas` must name).
4. `## Beats`: the narration recipe in order, with timings.
5. `## Hooks` and `## Endings`: the options, one line each, `` `id` `` + what it is + an example + how sure. These
   ids go into each script's fingerprint (`SKILL.md`), so the numbers can be compared per option.
6. `## Length and pace`.
7. `## Checklist` before showing a script.
8. `## Mistakes` (mistake → fix), optional.
9. `## Lessons`: dated notes not yet in the recipe: `- 2026-11-20 (3 clips, hunch): ... (slug-a vs slug-b)`.
10. `## Changelog`: dated recipe changes the user approved: `- 2026-12-10: Hooks: result-first is now the default (lesson 2026-11-28, 4 clips). Approved by the user.`

## Adding a genre
When the user wants a new kind of clip ("คลิปจัดอันดับ", "คลิปเปรียบเทียบ", "ข่าวสั้น"), or a reference shape is
worth repeating (`reference.md` → After it is made):
1. Start from what the user gives: 2-5 reference clips (extract their shape with `reference.md` step 2: hooks,
   beats, timings, endings; never their lines, plots or characters), or the user's own description of the kind of
   clip. Ask what the user wants it to do (make people laugh, learn, comment, share) if it is not clear.
2. Copy `_template.md` to `<id>.md` (short kebab-case id), fill every section, `Status: testing`, and a `Source:`
   line (e.g. `Source: shape of 3 clips the user attached, 2026-12-02` or `Source: the user's description`).
3. Add a row to the table above, show the new file to the user and change what they ask for.
4. Set `Genre:` in the accounts that will use it. The first clips in a testing genre are tests: say so in their
   `VIDEO.md` (`Todo: test of genre <id>`).

## Changing a genre (always ask first)
The recipe sections (Premise, Beats, Hooks, Endings, Length and pace, Checklist, Mistakes) and the `Status:` line
change **only after the user says yes to that one change**. For each change, show:
- the section, the text before and the text after;
- why: the lessons or clips behind it, with how many clips and how sure;
- what it will change in the next scripts.
Ask one change per question (AskUserQuestion: apply / not now / never). On yes: edit the section, remove the lessons
it absorbed from `## Lessons`, and add a `## Changelog` line. On "never": keep the lesson and add `(user: keep the
recipe as is)` to it so it is not proposed again for the same reason. Without the user, never edit a recipe section.

Not recipe changes (no question needed, but say what was written):
- a new dated line in `## Lessons`;
- a new hook or ending option marked `(new, untested)`, added while writing a script.

## Learning loop
1. **Every script records its recipe**: `Genre`, `Hook`, `Ending`, `Target` (and `Shape`) in `SCRIPT.md`.
2. **Feedback collects as lessons**, each dated with its evidence and how sure:
   - numbers (`cartoon-learn`: readings compared by fingerprint, e.g. hook `result-first` vs `question` at 3 s);
   - the user's words: what they changed or rejected before approving a script, a gallery send-back note, a comment
     like "ยาว ทนดูไม่จบ";
   - a study of other channels (say so: their numbers are not ours).
   About the **kind of clip** → that genre's `## Lessons`. About **one account** (its host, look, audience) →
   `ACCOUNT.md` (`## Rules` when proven, `## Testing` when not yet).
3. **Proposals, not edits**: when lessons point the same way (a rule of thumb: 3 or more clips agree, none against),
   or one strong piece of user feedback says a recipe line is wrong, `cartoon-learn` (or this skill) proposes the
   change as in "Changing a genre" and the user decides. Same for `Status:`: `testing → in use` after a few clips
   the user is happy with; `→ dropped` when the numbers stay below the account's median or the user stops using it.
4. **Newer wins**: when a newer lesson contradicts an older one, the proposal says which it replaces; the Changelog
   keeps the history.
