# Knowledge short (ความรู้สั้น)

One everyday question, shown and answered in 20-40 s. It spreads when the question is about the viewer's own body or
daily life, the answer is something the viewer can see (not just hear), and the ending gives a reason to replay or
comment. Facts are real and sourced. An episode shape with a recurring host (a prop, show devices) is this genre too.

Status: in use
Source: a test account's own clips and analytics (2026-11, 7 clips).

## Premise
Each idea names: the everyday object or moment, the hook question, the one-line answer, the twist that reframes the
hook, how it will be **shown** (the account's device, if any), and the closing question. Fact-check before pitching.
Prefer: the viewer's own experience with a feeling in it, an animal in motion, a habit the viewer can count. Avoid:
two things compared with an abstract answer, answers that are mostly numbers or invisible things.

## Beats
1. **Hook** (sentence 1, no setup, lands inside 5 s, Thai ≤ 50 characters): the absurd fact or the viewer's own
   experience as a question. Address the viewer, name a villain or a paradox, don't spoil the twist.
2. **Setting** in 1-2 lines: when, where, who, a concrete detail. No bridge line ("งั้นมาดู...กันครับ"): the picture
   starts showing right after the hook.
3. **Escalation / explanation**, 2-4 beats, each bigger or one layer deeper. One idea per beat. One exaggeration joke
   (jokes are real facts).
4. **Pivot**: "แต่พอ..." / "ที่จริงแล้ว..." introduces the real mechanism, often with an everyday analogy. A deadpan
   double line ("โชคดีคือ... / โชคร้ายคือ...") works well.
5. **Twist / payoff**: short, ironic, reframes the hook.
6. **Closer**: a question the viewer answers in a second about their OWN habit, ideally a number ("หักนิ้ววันละกี่ครั้ง"),
   or a try-it-yourself line. Then the loop back to frame 0 if the account loops.

## Hooks
- `own-experience`: the viewer's own experience with a feeling in it, as a question ("ทำไมหักนิ้วแล้วมีเสียง").
  (default; best at 3 s on the test account, 7 clips, hunch)
- `animal-motion`: an animal doing something surprising, shown at frame 0. (second best, 7 clips, hunch)
- `paradox`: an absurd fact stated flat, with a villain or a paradox in it. (untested)

## Endings
- `habit-number`: a question the viewer answers with a number from their own day ("หักนิ้ววันละกี่ครั้ง").
  (default; drew many comments, 1 clip, hunch)
- `try-it`: a try-it-yourself line. (untested)
- `loop`: the last line hands back to the first (accounts with `Loop:`). (untested)

## Length and pace
20-40 s (best results 30-35 s). Thai about 9-10 characters/s. A ~1.2 s pause after an opening question, ~0.8 s between
sections (`pauses.py`).

## Checklist
- [ ] Hook inside 5 s, about the viewer or a paradox; no bridge line after it.
- [ ] Every beat can be shown; numbers and invisible things are shown on screen or cut.
- [ ] Twist reframes the hook; closer is a one-second answer about the viewer's own habit.
- [ ] Every fact has a source in SCRIPT.md; numbers say exactly what the source says.

## Mistakes
| mistake | fix |
|---|---|
| "งั้นมาดู...กันครับ" after the hook | answer at once and let the picture start the device |
| a beat of percentages or grams | show it as an object/comparison or drop it |
| closing question that needs knowledge ("เคาะกระป๋องก่อนเปิดไหม") | ask for a number from the viewer's own day |
| 50 s+ for one idea | cut to one mechanism, 30-40 s |

## Lessons
(From a test account's analytics; hunches from a handful of clips.)
- 2026-11-15 (5 clips, hunch): shorter holds better; 31-35 s clips kept clearly more of the audience than 40-53 s ones.
- 2026-11-16 (7 clips): the clip without the bridge line held best at 3 s.
- 2026-11-16 (7 clips): best hooks = own experience with a feeling, then an animal in motion; mid-clip
  drops land on numbers and invisible things.
- 2026-11-16 (1 clip): a number question about a daily habit drew many comments; knowledge questions drew almost none.

## Changelog
- 2026-12-02: moved into `cartoon-script`; Status, Source, Hooks and Endings written from the existing recipe and lessons (no recipe change).
