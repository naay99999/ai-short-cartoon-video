# Write on a reference's shape

Part of the `cartoon-script` skill. The user shows a clip they like ("เขียนบทเรื่อง X แบบคลิปนี้"). Take its
**shape** (how it is built) and write an original script on it. Never its words, plot, characters, names, jokes or
the order of its specific events (`RULES.md` → originality).

## 1. Get the reference
- A video file: keep it under `references/` (git-ignored, private; never publish or copy it anywhere else) and
  transcribe it locally with whisper.cpp (`whisper-cli`, model as in `cartoon-produce` `stages/4-voice.md`; free).
  No whisper (it is optional in `cartoon-setup`): ask the user for a transcript, or offer to install it.
- A transcript or a description: use it as given.
- A link only: ask the user for the file or the transcript; don't download from platforms.
- Several clips of the same kind give a better shape than one; say so if only one is given.

## 2. Extract the shape
A table, one row per beat, with **functions, not content**:

| time | part (hook / build / payoff) | what the beat does | device | words or chars/s |
|---|---|---|---|---|
| 0-2 s | hook | states the ending as a fact | result-first | 11 |
| 2-9 s | hook | consequence bigger than its cause | — | 10 |
| ... | | | ladder rung 1 of 6 (clock time) | |

Then, in one line each: the hook type and ending type (as genre hook/ending ids where they match, else a new id),
total length and pace, the narrator (person, register, sentence length), recurring devices (kickers, a counter, a
ladder, callbacks), where the clip asks the viewer for something, and what you think makes it work.
Show the shape to the user before writing and ask whether it is the part they liked.

## 3. Write on it
- Pick the closest genre for `Genre:` (its Checklist and the account's Rules still apply) and follow the shape's
  beat functions and timings in place of the genre's `## Beats` where they differ.
- Put the shape table into `SCRIPT.md` as `## Shape` (functions only, no quoted lines from the reference) and the
  fingerprint line `Shape: ref <YYYY-MM-DD> <what it was in a few words>`.
- Then `write.md` from step 3. Before showing it, check the script against the reference transcript: no shared
  sentence, name, character or specific event.

## 4. After it is made
If the user wants more clips on this shape ("ทำเป็นแนวใหม่"), turn it into a genre: `genres/README.md` → Adding a
genre, with this shape as its Beats and `Status: testing`. A shape that fits an existing genre becomes a new
hook or ending id in it (an option, not a recipe change).

Next: `write.md` step 3.
