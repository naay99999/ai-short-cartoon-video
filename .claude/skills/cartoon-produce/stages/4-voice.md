# Stage 4: Voice + timing

Part of the `cartoon-produce` skill. Rules in `.claude/skills/cartoon-short/RULES.md` apply. Inside a video folder: `R=$(git rev-parse --show-toplevel)`, `PY=$R/.venv/bin/python`, `K=$R/kit/tools`.

**4a. TTS (default).** The provider comes from `config.json` `tts.provider` per language (default: en → ElevenLabs, th → Paxa Labs); `--provider elevenlabs|paxa` overrides. **Thai works with both**: Paxa `khanomkrok` (default) or ElevenLabs `Duang` (`jucSqawHKM1rUNf78oZQ`, a Thai professional voice in the account, `config.json` `voices.th`). Use the provider chosen at intake. Never use an English premade voice for Thai. List voices for free with `$PY $K/tts.py --list-voices --provider paxa|elevenlabs`. Save the approved narration (plain text) to `accounts/<account>/<slug>/script.txt`, then:
```
cd accounts/<account>/<slug> && $PY $K/tts.py script.txt --lang en|th [--provider elevenlabs|paxa]
```
It writes `voice.mp3`, `work/words.json`, `work/phrases.json` (timings from the TTS alignment: ElevenLabs characters, or Paxa word spans mapped onto the script) and prints the phrase table. Voice and settings come from `config.json`; `--voice <id>` overrides. If the length misses the target by more than ~15 %, trim or extend the script and regenerate once (tell the user). Claude cannot hear audio: after a Thai TTS, check it with whisper.cpp (`whisper-cli -l auto`; model `~/.cache/whisper/ggml-large-v3-turbo.bin`; without a model, say so and check that the TTS word spans map onto every script phrase instead); if the detected language is not Thai, the voice is unusable.

**4a, several voices (narrator + characters).** A character's spoken line goes on its own line of `script.txt`
with a speaker prefix; lines without one are the narrator, who stays the same voice all the way:
```
เธอบอกว่า {0.15}
@friend: [หวานแต่ร้าย] อันนี้ไม่ซ้ำนะ
แล้วคุณก็...
```
- Speakers live in `voices.json` (`narrator` + one entry per character: `voice`, optional `provider`, `model`, `speed`,
  `temperature`, `tag`, `gain_db`). `tts.py` merges every `voices.json` from the video folder up to the repo root, the
  nearer winning field by field: `accounts/<account>/voices.json` is the account's voice cast, `<slug>/voices.json` adds
  or changes voices for one video. Pick character voices with `--list-voices` (free), never the narrator's voice.
- A speaker prefix turns `--sections` on. Each line is one paid call with that speaker's voice and settings, cached in
  `work/sections/` as before, so re-voicing one character re-pays only that character's lines. Before paying, run
  `--dry`: it lists every section with its speaker and voice and the characters to pay for.
- The narrator's lead-in to a quote ("เธอบอกว่า") ends with a short gap `{0.15}`-`{0.25}`, or the quote arrives late.
  Keep a character to 1-2 lines in a row before the narrator returns (genre rule).
- After the take, `tts.py` prints each speaker's speech level against the narrator; more than ±3 dB → set that
  speaker's `gain_db` in `voices.json` and run again (cached sections are re-levelled for free).
- `work/words.json` and `work/phrases.json` carry `"who": "<speaker>"` on every character entry (the narrator has
  none), and phrases never join across speakers. Use it for mouths and speech bubbles in the picture, and for
  `subs.py --skip-who <a,b>` when a bubble already shows a character's words.

**4a, a mispronounced word.** Write `{shown=spoken}` in `script.txt`, e.g. `{ไลก์=ไล้ก์}` (Paxa read ไลก์ with the
wrong tone, copycat-friend 2026-11-22): the TTS reads the second spelling, `words.json`, phrases and subtitles keep the
first. With `--sections` only the lines that contain it are re-taken. Thai loanwords spelled with ร์ are the usual
trap: write them as they are said, `{การ์ด=ก้าด}`, `{บอร์ด=บอด}`, and fix every occurrence in the file, not only the
line the user named.

**4a, delivery tags: tone words only.** Before the `--dry` run, read every tag in `script.txt` and keep only tone
directions (หวาน, ประชด, เหน็บแนม, เย็นชา, ชัดถ้อยชัดคำ, เสียงเบา, ลุ้นระทึก, เล่าเรื่อง). Remove any tag that asks for a
non-speech sound or an airy delivery: หัวเราะ / หัวเราะในลำคอ, ยิ้ม / ยิ้มเยาะ, ขำ…, ลากเสียง, กระซิบ, `[laughs]`
`[chuckles]` `[sighs]` `[gasps]`, `<whisper>`. The TTS turns them into breathy laughs and breaths that drag through
the line and its gaps, and the only fix is a paid re-take. This must print nothing (it looks inside the tags only,
so narration such as "คุณยิ้ม" is fine): `grep -noE '\[[^]]*(หัวเราะ|ยิ้ม|ขำ|ลากเสียง|กระซิบ)[^]]*\]|\[(laughs|chuckles|sighs|gasps)\]|<whisper>' script.txt`. A character's age or
type goes in the tag as words (`[ผู้หญิงวัยกลางคน ...]`) together with a voice that fits it; a line meant to match the
lines before it gets the same tag as they have.
After the take, check each section for leftover breath: a run of 0.4 s or more at 18-40 dB below the section's
speech level (30 ms RMS frames over `work/sections/*.mp3`) is a breath or a laugh; re-take only that section.

**4a, gaps only at a line end.** `{0.8}` works only at the end of a line of `script.txt`. Inside a line it is sent
to the TTS and read aloud ("ศูนย์จุดสี่", a story clip, 2026-11-23). For a pause inside a line use `pauses.py`
after the take (split the phrase in `work/phrases_raw.json` first if the two words sit in one phrase).

**4a+. Pauses.** TTS runs sentences together. To give the viewer time (a guess, a section change, a loop tail), add silence after chosen phrases instead of rewriting the script: `$PY $K/pauses.py --list` shows the phrases and their gaps, then `$PY $K/pauses.py "<phrase>=1.2" "<phrase>=0.8" ...` (the untouched take stays in `voice_raw.mp3`; re-running starts from it). Only silence is added, so the voice is not edited. Everything after (subs, picture timing, audio.py) uses the new `work/phrases.json`.

**4b. Uploaded voiceover.** Copy it to `accounts/<account>/<slug>/voice.mp3` (convert with ffmpeg if needed), then `$PY $K/timing.py voice.mp3 script.txt --out work --lang en|th`. English works without whisper (script + silence alignment). Thai needs faster-whisper. Claude cannot hear audio: with no ASR and no script, ask for the script.

Check `work/phrases.json`: pauses should fall at sentence ends. Total frames = `frames30`.

Voice notes (verified):
- Picture before voice (onion-tears): when the user wants to see the picture and subs before paying for TTS, write an estimated `work/phrases.json`/`words.json` (kaprao 1.2 ≈ 16 Thai chars/s of speech, ~0.25 s between phrases, plus the planned pauses; keep a copy in `work/est/`), build and render on it, then after the real take drive `story.js` through `web/storyWarp.js` (anchors = estimated vs real word starts) and write `audio.py` cues in story frames mapped through the same anchors.
- Warp sync check: the page cannot read `work/`, so `web/storyWarp.js` holds its own copy of the anchors. After every anchors rebuild (new take, `pauses.py`), paste `work/anchors.json` into it and confirm before rendering that its last anchor's new frame equals `work/phrases.json` `frames30` (`grep -o '\[[0-9.]*, [0-9.]*\]];' web/storyWarp.js`). A stale copy renders the picture on the old timing while `audio.py` follows the new one (a story EP4, v7-v11).
- ElevenLabs English premade voices (George etc.) read Thai so badly that whisper can't detect the language. For Thai use a Thai voice: ElevenLabs `Duang` (added to the account) or Paxa (`khanomkrok`: calm male documentary voice; `--list-voices` shows the rest, with gender and style). Voice Library voices not added to the account get HTTP 402 through the API on a free plan: add them in the ElevenLabs web app first.
- ElevenLabs Thai: `eleven_multilingual_v2` takes the language from the text; the v2.5 flash/turbo models get `language_code: th` from `tts.py`. Which model sounds best with `Duang` is not verified yet: on the first ElevenLabs Thai short, check the take with whisper as below and note the result here.
- Paxa API docs: https://paxalabs.com/docs (TTS body fields `/docs/api/text-to-speech`, direction tags `/docs/directions`, pauses `/docs/pauses`, emotion tags v1 `/docs/emotion-tags`, credits `/docs/credits`). Flash v2 reads delivery tags in the text: `[สงสัย ชวนคิด]` (natural-language direction in Thai/English, holds until the next one; `[neutral]` resets; weights `[sad:0.5]`, blends `[happy:0.7+sad:0.3]`), sounds `[chuckles]` `[laughs]` `[sighs]` `[gasps]` (not used: see delivery tags), `[pause 300ms]` (max 500 ms; longer gaps → `pauses.py`), `<emph>..</emph>`, `<whisper>..</whisper>`. No volume/pitch field; `speed` 0.5-1.5 is per request only. Tags bill as characters; `timestamps` bills ×1.25. Put the tags in `script.txt`; `tts.py` strips them for timing and subs (`work/script_tagged.txt` keeps what was sent).
- Paxa accepts `PAXA_API_KEY` or `PAXALABS_API_KEY`. Its word spans are model-segmented and may turn number words into digits; `tts.py` aligns them back onto the script with difflib.
- Verify every Thai TTS before building: `ffmpeg -i voice.mp3 -ar 16000 -ac 1 <scratch>/v.wav && whisper-cli -m <model> -f <scratch>/v.wav -l auto`. Expect `auto-detected language: th` and a transcript that matches the script. If not, stop and pick another voice (tell the user; it costs credits).
- A provider error (402, unsupported language, no key) is a real block: tell the user the options instead of retrying.

Next: `5-build.md` (3D look) or `5-build-2d.md` (2D look: `piece.json` in the project, or `Look: 2d` in `SCRIPT.md`).
