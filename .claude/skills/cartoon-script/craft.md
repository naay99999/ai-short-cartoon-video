# Script craft (every genre, every mode)

Part of the `cartoon-script` skill. The genre file says **what** goes in each beat; this file says how fast, how it
sounds and how it is checked. Where a genre file is more specific, it wins.

## Structure: hook → build-up → payoff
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
  But not abrupt: a part that ends on a vote ends on the genre's decision beat (`genres/story.md` Beats 7: weapons on screen,
  deadline, each option with its consequence, the one-line ask over the vote card, 2-3 s hold), ~10-15 s after the
  cliff line. A reveal followed only by "คิดว่าใคร คอมเมนต์มาคำเดียว" felt rushed (a story EP1, user 2026-11-25).
- **Vote bookkeeping** (a part that ends on a vote): write `Vote: <word A> / <word B>` into its `VIDEO.md` (the exact
  two words the narrator says). Before writing the next part, check the counts (`kit/ops/metrics.py votes <account>`,
  the `cartoon-learn` skill); the next part follows the winner, says so in its opening in words (what the two options were and which one won, never the bare number or word, which a new viewer cannot place), and the previous part gets
  `Vote won: <word> -> <next slug>`.
- **Series line** (every part of a series, finale included): `Series: <series name>` in `VIDEO.md`, the exact same
  text in every part, nothing after it. The app and `metrics.py` group parts by this text, so an extra "EP2 of 6" or
  ", finale" (or a missing line) splits the series (user 2026-12-11). Put part notes on a `Part:` line.

## Writing the narration
- Narration only: no stage directions in the spoken text. A line a character says in their own voice goes on its own
  line as `@<speaker>: ...` (`cartoon-produce` `stages/4-voice.md` → several voices); the narrator stays one voice
  the whole clip.
- **English:** about 3.7 words/s (20 s ≈ 75 words, 30 s ≈ 110, 60 s ≈ 220). Plain spoken English, contractions,
  sentences of 8-15 words, numbers written as words.
- **Thai:** about 9-10 Thai characters/s without spaces (20 s ≈ 190, 30 s ≈ 280). Spoken Thai (ภาษาพูด, not
  formal), short sentences, a space between phrases (this is how phrases are timed), numbers written as Thai words
  (สามร้อย, not 300). The real length is measured after TTS.
- Never describe what the viewer already sees.
- Facts presented as true carry a source in `SCRIPT.md` (`## Facts`); a legend is told as a legend.

## Read it back as the viewer would
Before showing a script, read it as a viewer who has never seen the account:
- **Natural spoken flow**: sentences that run on as spoken Thai with linking words, not fragments; spaces only where
  the narrator breathes. Natural is not gossip: no stacked chatty particles and asides (แก, อะ, เป๊ะ, "คือมันเป็นงี้นะ"),
  which turn the narrator into a friend dishing gossip and get rejected.
- **Same narrator voice across a series**: put a new part's narration next to the previous approved part's
  `script.txt` and match its register (sentence length, particles, how it addresses คุณ); a part that changes the
  narrator's voice gets rewritten, because the approved voice is the one already proven with the audience.
- **One name per thing**: keep the same word for the same object all the way (always กระป๋อง, never switching to ใบ).
- **Numbers say exactly what the source says**: 98.28 % is "กว่าเก้าสิบแปด", not "เกือบเก้าสิบแปด". "ราว" for typical values.
- **Sponsored**: the product appears as the example that proves the point, by what its label says; end on a viewer
  call to action ("ลองดู แล้วมาบอก…"), not a pitch (`RULES.md` → sponsors).
- **Room to breathe**: a question to the viewer ("ลองทายก่อน") gets a ~1.2 s pause and section ends ~0.8 s
  (`pauses.py` after the TTS).
- **Loop** (if wanted): the last line hands back to the first ("…กระป๋องไหนจม" → "ถ้าโยน…").

## Show the script
Reply with:
1. The narration in a copyable block, with the word count (English) or character count without spaces (Thai) and
   the estimated length. Show the `@speaker:` prefixes so the user sees who says what.
2. The fingerprint (`Genre`, `Hook`, `Ending`, `Target`, and `Shape` when written on a reference).
3. A one-paragraph visual plan.
4. A **retention map**: one row per beat, `time (est.) | part (hook / build / payoff) | open question in the viewer's
   head | what lands`. A row with no open question, or a gap of more than 8 s with nothing new, is a hole: fix it
   before showing the script (TTS costs credits).
5. The genre's `## Checklist`, in one line: passed, or what was traded off and why.

Then wait for the user's yes (`SKILL.md` → The approval stop).
