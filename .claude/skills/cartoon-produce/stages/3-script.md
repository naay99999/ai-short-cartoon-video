# Stage 3: Script

Part of the `cartoon-produce` skill. Rules in `.claude/skills/cartoon-short/RULES.md` apply. Inside a video folder: `R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools`.

`bash kit/tools/setup.sh <account>/<slug>` (short kebab-case slug), then write `accounts/<account>/<slug>/SCRIPT.md`: a `Title: <video title>` line (used by `finish.sh`), a `Status: draft` line, facts with sources, then the narration.

Write in the video's genre: `Genre:` in `SCRIPT.md`, else the first `Genre:` of `ACCOUNT.md` (`.claude/skills/cartoon-short/genres/README.md`). Read `.claude/skills/cartoon-short/genres/<id>.md` and follow its `## Beats`, `## Length and pace` and `## Checklist`; the account's own lines (Episode shape, Script, Voice, Length, Rules/Testing or Notes) refine it. The rules below (Thai, numbers, read-back) apply to every genre.

## Structure: hook → build-up → payoff (every genre)
The genre's `## Beats` say what goes in each part; these targets say how fast. Source: the best-retaining
clip of a test account (Instagram; one clip, and a series part with EP1's audience behind it, so treat these as a
benchmark, not a law).
- **Hook, 0-3 s**: the hardest line or image of the clip, no setup. Best in a character's own voice at full emotion
  (EP2: the shout "พอกันที เก็บของ แล้วออกไปจากห้องฉันเดี๋ยวนี้").
- **Hook, 3-10 s**: a consequence far bigger than its cause, or a question only the rest of the clip answers
  ("คุณพูดประโยคนี้แค่ครั้งเดียว แต่เช้าวันต่อมา คนทั้งประเทศเกลียดคุณ"). A new viewer understands the stakes by 10 s
  without any earlier part. If the viewer had a hand in it (their vote, their choice), say so.
- **Build-up**: something new every ≤ 8 s, and every beat does at least one of: raises the stakes, lands a small twist
  at its end (the kicker: "ค่ารถ...ยังตัดจากบัตรคุณอีก สี่ร้อยยี่สิบบาท"), or opens a new question.
  - A **ladder** of 5+ rungs the viewer can count: clock times (ตีหนึ่ง → เจ็ดโมง → แปดโมง → เที่ยง → บ่ายโมง), days, money,
    or a circle that comes closer to the hero (strangers → neighbour → old classmates → the rice stall → the boss).
  - Around 35-45 s, a line that tells the viewer trouble is coming that the hero does not see
    ("โดยไม่รู้เลยว่า นั่นคือคืนสุดท้าย ที่ชีวิตคุณยังปกติ"): it carries people past the 1-minute drop.
  - A deadline before the payoff ("เรียกคุณเข้าไปคุยตอนบ่ายสอง" → "บ่ายโมงห้าสิบเก้า").
  - Callbacks to earlier parts or earlier beats (ป้าห้องข้างๆ, บิลค่าไฟ, ผ้าม่าน) reward the viewers who stayed.
- **Payoff**: answer the hook's question with a turn the viewer did not expect (EP2: she is coming back tonight, with
  the boyfriend), then open the next question in ≤ 10 s: a cliffhanger or a one-word vote. Nothing after the peak: no
  summary, no long ask (EP1's 13 s vote ask after the climax lost 40 → 15 %).
  But not abrupt: a part that ends on a vote ends on the genre's decision beat (story.md Beats 7: weapons on screen,
  deadline, each option with its consequence, the one-line ask over the vote card, 2-3 s hold), ~10-15 s after the
  cliff line. A reveal followed only by "คิดว่าใคร คอมเมนต์มาคำเดียว" felt rushed (a story EP1, user 2026-11-25).
- **Vote bookkeeping** (a part that ends on a vote): write `Vote: <word A> / <word B>` into its `VIDEO.md` (the exact
  two words the narrator says). Before writing the next part, check the counts (`kit/tools/metrics.py votes <account>`,
  the `cartoon-learn` skill); the next part follows the winner, says so in its opening in words (what the two options were and which one won, never the bare number or word, which a new viewer cannot place), and the previous part gets
  `Vote won: <word> -> <next slug>`.

Narration only (no stage directions in the spoken text). A line that a character says in their own voice goes on its
own line as `@<speaker>: ...` (see `4-voice.md` → several voices); the narrator stays one voice the whole clip. Show
these prefixes in the script you send for approval, so the user sees who says what.

Length:
- **English:** about 3.7 words/s (20 s ≈ 75 words, 30 s ≈ 110, 60 s ≈ 220). Plain spoken English, contractions, sentences of 8-15 words, numbers written as words.
- **Thai:** about 9-10 Thai characters/s without spaces (20 s ≈ 190, 30 s ≈ 280). Spoken Thai (ภาษาพูด, not formal), short sentences, a space between phrases (this is how phrases are timed), numbers written as Thai words (สามร้อย, not 300). The real length is measured after TTS.
- Never describe what the viewer already sees.

Reply with the script in a copyable block (word or character count + estimated length), a one-paragraph visual plan,
and a **retention map**: one row per beat, `time (est.) | part (hook / build / payoff) | open question in the viewer's
head | what lands`. A row with no open question, or a gap of more than 8 s with nothing new, is a hole: fix it before
showing the script (TTS costs credits). **Wait for approval. This is the only stop.** On approval write `Status: approved` into the status line of `SCRIPT.md` (`status.py` reads it) and save the narration to `script.txt`. Then: after approval, run everything to the end without asking ("just do it"), unless something is truly blocked.

Read it back as the viewer would before showing it:
- **Natural spoken flow**: sentences that run on as spoken Thai with linking words, not fragments; spaces only where the narrator breathes. Natural is not gossip: no stacked chatty particles and asides (แก, อะ, เป๊ะ, "คือมันเป็นงี้นะ"), which turn the narrator into a friend dishing gossip and get rejected.
- **Same narrator voice across a series**: before showing a new part, put its narration next to the previous approved part's `script.txt` and match its register (sentence length, particles, how it addresses คุณ); a part that changes the narrator's voice gets rewritten, because the approved voice is the one already proven with the audience.
- **One name per thing**: keep the same word for the same object all the way (e.g. always กระป๋อง, never switching to ใบ).
- **Numbers say exactly what the source says**: 98.28 % is "กว่าเก้าสิบแปด", not "เกือบเก้าสิบแปด". "ราว" for typical values.
- **Sponsored**: the product appears as the example that proves the point, by what its label says; end on a viewer call to action ("ลองดู แล้วมาบอก…"), not a pitch.
- **Room to breathe**: a question to the viewer ("ลองทายก่อน") gets a ~1.2 s pause and section ends ~0.8 s (`pauses.py` after the TTS).
- **Loop** (if wanted): the last line hands back to the first ("…กระป๋องไหนจม" → "ถ้าโยน…").

Run the genre's checklist before showing the script. If writing it taught something new about the genre, add a dated line to its `## Lessons`.

Next: `4-voice.md`.
