# Write a new script

Part of the `cartoon-script` skill. Follow `craft.md` throughout. Inside a video folder:
`R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools`.

## 1. Gather (read, don't ask what the files say)
- `accounts/<account>/ACCOUNT.md`: language, `Genre:`, length, voice register, `Episode shape:`, and the
  `## Rules` / `## Testing` (older accounts: `## Notes`) the numbers taught. These refine the genre and win where
  they differ.
- The genre: `Genre:` given by the user or the idea, else the account's first `Genre:`. Read `genres/<id>.md` whole
  (Premise, Beats, Hooks, Endings, Length, Checklist, Mistakes, Lessons). No `Genre:` anywhere: show the table in
  `genres/README.md` in one line each, ask once, and write the answer into `ACCOUNT.md`.
- The starting point: the picked row of `ideas.csv` (hook, answer, visual, sources), the user's topic, or the user's
  own script (then **tighten only**: keep their story and lines, fix length, flow and the checklist, and say what
  changed). A `Shape` from `reference.md` when the user gave a reference.
- A series part: the previous part's `script.txt` and `VIDEO.md` (its `Vote:` / `Vote won:`; `craft.md` → Vote
  bookkeeping).

## 2. Choose before writing
- **Hook** and **Ending**: one id each from the genre's `## Hooks` / `## Endings`. Prefer what the genre's
  `## Lessons` and the account's `## Rules` favour; when the account is testing something (`## Testing`), say which
  test this script serves. Tell the user the choice in one line when it is not the genre's default.
- **Target length**: the user's, else the account's, else the genre's `## Length and pace`.
- Facts: verify anything presented as true with a web search, and note the sources.

## 3. Write
1. A new folder unless the short already has one: `bash kit/tools/setup.sh <account>/<slug>` (short kebab-case slug;
   `--style <2d style>` for a 2D look). It writes `VIDEO.md` with `Status: script`.
2. `accounts/<account>/<slug>/SCRIPT.md`:
   ```
   # <working title> (<slug>)

   Title: <video title>
   Status: draft
   Genre: <id>
   Hook: <hook id>
   Ending: <ending id>
   Target: <s> s
   Language: <th|en> · Voice: <provider voice> · Look: <3d | 2d style> · Subs: <preset or ->

   ## Facts (verified)
   - ... (or "Fiction; no facts claimed." for an invented story)
   Sources:
   - ...

   ## Narration
   ```
   <the spoken text, @speaker: lines for character voices>
   ```
   ```
   Keep the lines `cartoon-produce` intake added (Look, Voice, Subs) and add `Sequel:` / `Vote:` lines when the
   genre asks for them.
3. Follow the genre's `## Beats` in order, at the pace of `craft.md` → Structure.
4. Read it back (`craft.md`), run the genre's `## Checklist`, fix the holes.

## 4. Show and wait
`craft.md` → Show the script, then `SKILL.md` → The approval stop. If the user asks for changes, apply them
(`revise.md`) and show it again; every round's reason is feedback (`genres/README.md` → Learning loop).

Next: on yes, `cartoon-produce` `stages/4-voice.md` (or stop, when the script was written ahead).
