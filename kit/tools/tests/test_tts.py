#!/usr/bin/env python3
"""tts.py without the network: speaker lines, voices.json, per-speaker calls, who in words/phrases, subs skip.

  $PY kit/tools/tests/test_tts.py -v
The TTS providers are replaced by a fake that returns a tone (ffmpeg) and an even per-character alignment."""
import json, os, shutil, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # kit/tools
sys.path.insert(0, HERE)
import tts  # noqa: E402

CALLS = []


def fake_synth(text, lang, voice, cfg, key):
    CALLS.append({"text": text, "voice": voice, "cfg": dict(cfg)})
    spoken = tts.strip_tags(text)
    dur = 0.08 * len(spoken) + 0.4
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "a.mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"sine=f=220:d={dur}", "-af",
                        "adelay=200,apad=pad_dur=0.2", "-ac", "1", "-ar", "44100", p], check=True)
        audio = open(p, "rb").read()
    n = len(spoken)
    st = [0.2 + 0.08 * k for k in range(n)]
    return audio, (list(spoken), st, [s + 0.08 for s in st])


class Parse(unittest.TestCase):
    def test_split_who(self):
        self.assertEqual(tts.split_who("@friend: อันนี้ไม่ซ้ำนะ"), ("friend", "อันนี้ไม่ซ้ำนะ"))
        self.assertEqual(tts.split_who("  @ex-bf :ไปละ"), ("ex-bf", "ไปละ"))
        self.assertEqual(tts.split_who("เธอบอกว่า"), ("narrator", "เธอบอกว่า"))
        self.assertEqual(tts.split_who("[ประชด] @x: ไม่ใช่"), ("narrator", "[ประชด] @x: ไม่ใช่"))

    def test_phrases_never_cross_speakers(self):
        w = [{"w": "เธอบอกว่า", "s": 0.0, "e": 0.5}, {"w": "ไม่ซ้ำ", "s": 0.55, "e": 0.8, "who": "friend"},
             {"w": "นะ", "s": 0.85, "e": 0.95, "who": "friend"}]
        ph = tts.phrases(w, "th")
        self.assertEqual([(p["text"], p.get("who")) for p in ph], [("เธอบอกว่า", None), ("ไม่ซ้ำ นะ", "friend")])
        ph = tts.phrases([{"w": "she", "s": 0, "e": 0.2}, {"w": "no", "s": 0.3, "e": 0.5, "who": "friend"}], "en")
        self.assertEqual([p.get("who") for p in ph], [None, "friend"])


class Sections(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp(); self.cwd = os.getcwd(); os.chdir(self.d)
        CALLS.clear()
        self.orig = tts.synth_paxa, tts.synth_elevenlabs, tts.api_key
        tts.synth_paxa = tts.synth_elevenlabs = fake_synth
        tts.api_key = lambda provider="elevenlabs": "test"
        json.dump({"narrator": {"voice": "tomyum", "speed": 1.2, "tag": "[เม้าท์]"},
                   "friend": {"voice": "girl2", "speed": 1.1, "tag": "[หวานแต่ร้าย]", "gain_db": -2}},
                  open("voices.json", "w", encoding="utf-8"), ensure_ascii=False)
        open("script.txt", "w", encoding="utf-8").write(
            "เธอบอกว่า\n@friend: อันนี้ไม่ซ้ำนะ {0.2}\n[ตกใจ] แล้วคุณก็เงียบ\n")

    def tearDown(self):
        tts.synth_paxa, tts.synth_elevenlabs, tts.api_key = self.orig
        os.chdir(self.cwd); shutil.rmtree(self.d)

    def run_tts(self, *extra):
        argv = sys.argv
        sys.argv = ["tts.py", "script.txt", "--lang", "th", "--provider", "paxa", *extra]
        try: tts.main()
        finally: sys.argv = argv

    def test_voices_tags_and_who(self):
        self.run_tts()   # no --sections: a speaker line turns it on
        self.assertEqual([c["voice"] for c in CALLS], ["tomyum", "girl2", "tomyum"])
        self.assertEqual([c["text"] for c in CALLS], ["[เม้าท์] เธอบอกว่า", "[หวานแต่ร้าย] อันนี้ไม่ซ้ำนะ", "[ตกใจ] แล้วคุณก็เงียบ"])
        self.assertEqual([c["cfg"]["speed"] for c in CALLS], [1.2, 1.1, 1.2])
        words = json.load(open("work/words.json", encoding="utf-8"))
        self.assertEqual([(w["w"], w.get("who")) for w in words],
                         [("เธอบอกว่า", None), ("อันนี้ไม่ซ้ำนะ", "friend"), ("แล้วคุณก็เงียบ", None)])
        ph = json.load(open("work/phrases.json", encoding="utf-8"))["phrases"]
        self.assertEqual([p.get("who") for p in ph], [None, "friend", None])
        self.assertTrue(all(a["e"] <= b["s"] for a, b in zip(words, words[1:])))
        self.assertNotIn("@", open("work/script.txt", encoding="utf-8").read())
        self.assertTrue(os.path.exists("voice.mp3"))

    def test_respell(self):
        open("script.txt", "w", encoding="utf-8").write("กด{ไลก์=ไล้ก์} แล้วไป\n@friend: สามพัน{ไลก์=ไล้ก์}\n")
        self.run_tts()
        self.assertEqual([c["text"] for c in CALLS], ["[เม้าท์] กดไล้ก์ แล้วไป", "[หวานแต่ร้าย] สามพันไล้ก์"])
        words = json.load(open("work/words.json", encoding="utf-8"))
        self.assertEqual([w["w"] for w in words], ["กดไลก์", "แล้วไป", "สามพันไลก์"])
        self.assertTrue(all(w["e"] >= w["s"] for w in words))

    def test_cache_and_unknown_speaker(self):
        self.run_tts(); n = len(CALLS)
        self.run_tts(); self.assertEqual(len(CALLS), n)   # every line cached
        open("script.txt", "a", encoding="utf-8").write("@boss: ไล่ออก\n")
        with self.assertRaises(SystemExit) as e: self.run_tts()
        self.assertIn("NO_SPEAKER", str(e.exception))

    def test_voices_json_in_parent(self):
        os.makedirs("vid"); shutil.move("script.txt", "vid/script.txt"); os.chdir("vid")
        self.run_tts("--dry")
        self.assertEqual(CALLS, [])
        json.dump({"friend": {"voice": "girl3"}}, open("voices.json", "w"))   # the video changes one field
        self.run_tts()
        self.assertEqual([(c["voice"], c["cfg"]["speed"]) for c in CALLS][1], ("girl3", 1.1))


class SubsSkip(unittest.TestCase):
    def test_skip_who(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("layout", os.path.join(os.path.dirname(HERE), "subs", "layout.py"))
        layout = importlib.util.module_from_spec(spec); spec.loader.exec_module(layout)
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "words.json")
            json.dump([{"w": "a", "s": 0, "e": 1}, {"w": "b", "s": 1, "e": 2, "who": "friend"}], open(p, "w"))
            self.assertEqual([w.text for w in layout.load_words(p)], ["a", "b"])
            self.assertEqual([w.text for w in layout.load_words(p, ("friend",))], ["a"])


if __name__ == "__main__":
    unittest.main()
