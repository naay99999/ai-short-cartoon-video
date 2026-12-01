#!/usr/bin/env python3
"""Tests for the subtitle tools (kit/subs/, kit/tools/subs.py, finish.sh overlay).

  .venv/bin/python kit/tools/tests/test_subs.py -v
No network, no TTS. Needs the fonts from kit/tools/get_fonts.sh and ffmpeg on PATH."""
import json, os, shutil, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.path.insert(0, os.path.join(ROOT, "kit"))

from subs import fonts  # noqa: E402


def non_thai_font():
    for f in fonts.list_fonts():
        if not f.thai and f.path.lower().endswith((".ttf", ".otf")):
            return f
    return None


class FontTests(unittest.TestCase):
    def test_resolve_by_name(self):
        f = fonts.resolve("Kanit Bold")
        self.assertTrue(f.path.endswith("Kanit-Bold.ttf"))
        self.assertTrue(f.thai)

    def test_resolve_family_prefers_regular(self):
        self.assertEqual(fonts.resolve("kanit").style, "Regular")

    def test_resolve_by_path_and_file(self):
        p = fonts.resolve("Kanit Bold").path
        self.assertEqual(fonts.resolve(p).path, p)
        self.assertEqual(fonts.resolve("kanit-bold.ttf").path, p)

    def test_font_dir_first(self):
        tmp = tempfile.mkdtemp()
        try:
            shutil.copy(fonts.resolve("Kanit Bold").path, tmp)
            self.assertTrue(fonts.resolve("Kanit Bold", font_dir=tmp).path.startswith(tmp))
        finally:
            shutil.rmtree(tmp)

    def test_thai_check(self):
        self.assertTrue(fonts.resolve("Sarabun Medium").thai)
        nt = non_thai_font()
        self.assertIsNotNone(nt, "need one installed font without Thai")
        self.assertFalse(fonts.has_thai(nt.path, nt.index))
        with self.assertRaises(fonts.FontError) as e:
            fonts.resolve(nt.path, need_thai=True)
        self.assertIn("Kanit", str(e.exception))

    def test_no_system_fonts(self):
        kit = os.path.realpath(fonts.KIT_FONTS)
        for f in fonts.list_fonts():
            self.assertTrue(os.path.realpath(f.path).startswith(kit + os.sep), f.path)
        with self.assertRaises(fonts.FontError):
            fonts.resolve("Thonburi")

    def test_missing_font(self):
        with self.assertRaises(fonts.FontError):
            fonts.resolve("No Such Font 123")

    def test_resolve_first_warns(self):
        f, w = fonts.resolve_first(["No Such Font 123", "Sarabun Medium"], need_thai=True)
        self.assertIn("Sarabun", f.name)
        self.assertIn("get_fonts.sh", w)
        f, w = fonts.resolve_first(["Kanit Bold"], need_thai=True)
        self.assertIsNone(w)


from subs import layout  # noqa: E402

W = layout.Word


class LayoutTests(unittest.TestCase):
    def test_split_thai_sums_and_monotonic(self):
        ws = layout.split_thai([W("มีบ้านน้อยๆ", 4.38, 5.055, " ")])
        self.assertGreater(len(ws), 1)
        self.assertAlmostEqual(ws[0].s, 4.38)
        self.assertAlmostEqual(ws[-1].e, 5.055)
        for a, b in zip(ws, ws[1:]):
            self.assertAlmostEqual(a.e, b.s)
        for w in ws:
            self.assertLess(w.s, w.e)
        self.assertEqual("".join(w.text for w in ws), "มีบ้านน้อยๆ")
        self.assertEqual(ws[-1].sep, " ")
        self.assertNotIn("ๆ", [w.text for w in ws])   # ๆ joins the word it repeats

    def test_mixed_thai_latin(self):
        ws = layout.split_thai([W("ปีหนึ่งเก้าหกห้า AI ชนะ", 0, 2, " ")])
        self.assertIn("AI", [w.text for w in ws])
        self.assertEqual(layout.line_text(ws, list(range(len(ws)))), "ปีหนึ่งเก้าหกห้า AI ชนะ")

    def test_english_passes_through(self):
        ws = layout.split_thai([W("hello", 0, 1, " ")])
        self.assertEqual([(w.text, w.s, w.e) for w in ws], [("hello", 0, 1)])

    def test_english_words_mode(self):
        ws = [W(t, i * 0.3, i * 0.3 + 0.25, " ") for i, t in enumerate("the quick brown fox jumps over".split())]
        cues = layout.build_cues(ws, "words", 3, 22, 2)
        self.assertEqual([len(c.words) for c in cues], [3, 3])
        self.assertAlmostEqual(cues[0].e, cues[1].s)
        self.assertAlmostEqual(cues[-1].e, ws[-1].e + 0.25)

    def test_words_mode_char_limit(self):
        ws = [W(t, i, i + 0.5, " ") for i, t in enumerate(["aaaaaaaaaa", "bbbbbbbbbb", "cccccccccc"])]
        self.assertEqual([len(c.words) for c in layout.build_cues(ws, "words", 4, 22, 2)], [2, 1])

    def test_hold_capped_by_gap(self):
        ws = [W("a", 0, 0.5, " "), W("b", 3.0, 3.5, " ")]
        cues = layout.build_cues(ws, "words", 1, 22, 2)
        self.assertAlmostEqual(cues[0].e, 0.75)

    def test_phrase_breaks_on_gap_and_stop(self):
        ws = [W("one", 0, 0.3, " "), W("two!", 0.35, 0.6, " "), W("three", 0.65, 0.9, " "),
              W("four", 1.5, 1.8, " ")]
        cues = layout.build_cues(ws, "phrase", 4, 26, 2)
        self.assertEqual([[w.text for w in c.words] for c in cues], [["one", "two!"], ["three"], ["four"]])

    def test_cues_never_split_words(self):
        src = [W("ไผว่าปลาแดกมีไว้ใส่ตำหมากหุ่ง?", 0.03, 2.273, " "), W("สมัยก่อนมันคืออาวุธลับเด้อ!", 2.41, 4.274, " ")]
        ws = layout.split_thai(src)
        for mode, n in (("words", 3), ("words", 1), ("phrase", 4)):
            cues = layout.build_cues(ws, mode, n, 22, 2)
            got = [w for c in cues for w in c.words]
            self.assertEqual([id(w) for w in got], [id(w) for w in ws])

    def test_phrase_keeps_chunks_and_stays_short(self):
        src = [W("มีบ้านน้อยๆ", 4.38, 5.05, " "), W("อยู่กลางท่งนา", 5.23, 6.88, " "), W("บ่มีปืน", 6.98, 7.73, " "),
               W("บ่มีทหาร", 7.83, 8.93, " "), W("มีแต่ไหปลาแดก", 8.98, 10.36, " "),
               W("อยู่หลังเฮือนทุกหลัง.", 10.4, 11.83, " ")]
        cues = layout.build_cues(layout.split_thai(src), "phrase", 4, 26, 2)
        texts = [layout.line_text(c.words, list(range(len(c.words)))) for c in cues]
        self.assertIn("อยู่หลังเฮือนทุกหลัง.", texts)      # a spoken chunk is never cut
        for t in texts:
            self.assertTrue(layout.graphemes(t) <= 26 or t in [w.text for w in src], t)
        self.assertGreater(len(cues), 2)

    def test_phrase_english_fills_two_lines_and_breaks_at_commas(self):
        text = "Drop two cans of soda into water. All that sugar makes the drink heavier than plain water, so the can sinks."
        ws = [W(t, i * 0.3, i * 0.3 + 0.25, " ") for i, t in enumerate(text.split())]
        cues = layout.build_cues(ws, "phrase", 4, 26, 2)
        texts = [" ".join(w.text for w in c.words) for c in cues]
        self.assertEqual(texts[0], "Drop two cans of soda into water.")       # a sentence that fits 2 lines stays whole
        self.assertTrue(any(t.endswith("plain water,") for t in texts), texts)  # the comma ends a cue
        self.assertEqual(texts[-1], "so the can sinks.")
        for t in texts:
            self.assertLessEqual(layout.graphemes(t), 52, t)

    def test_phrase_splits_overlong_chunk_at_words(self):
        long = W("กองทัพเหล็กยกมาเป็นหมื่นรถถังเต็มท่งผู้ใหญ่บ้านเอิ้นประชุมบ่มีไผเว้าจักคำ", 0, 6, " ")
        cues = layout.build_cues(layout.split_thai([long]), "phrase", 4, 26, 2)
        self.assertGreater(len(cues), 1)
        for c in cues:
            self.assertLessEqual(sum(layout.graphemes(w.text) for w in c.words), 52)

    def test_wrap(self):
        ws = [W("aaaa", 0, 1, " ")] * 3
        self.assertIsNone(layout.wrap(ws, len, 5, 2))
        self.assertEqual(layout.wrap(ws, len, 9, 2), [[0, 1], [2]])
        self.assertEqual(layout.wrap([W("x" * 20, 0, 1, " ")], len, 5, 2), [[0]])
        # no orphan: two even lines, and a Thai break at the spoken space beats one inside a chunk
        th = [W("aaaaa", 0, 1, ""), W("aaaaaa", 0, 1, " "), W("aaaa", 0, 1, ""), W("aaaa", 0, 1, ""), W("aaaaaaaa", 0, 1, ""), W("aa", 0, 1, " ")]
        self.assertEqual(layout.wrap(th, len, 26, 2), [[0, 1], [2, 3, 4, 5]])

    def test_degenerate_words(self):
        tmp = tempfile.mkdtemp()
        p = os.path.join(tmp, "words.json")
        json.dump([{"w": "", "s": 0, "e": 1}, {"w": "?", "s": 1, "e": 1}, {"w": "ok", "s": 2, "e": 1.9}], open(p, "w"))
        ws = layout.load_words(p)
        shutil.rmtree(tmp)
        self.assertEqual([w.text for w in ws], ["ok"])   # a leading "?" has no word to join
        self.assertTrue(all(w.e > w.s for w in ws))
        cues = layout.build_cues(layout.split_thai(ws), "phrase", 4, 26, 2)
        self.assertTrue(all(c.e > c.s for c in cues))

    def test_punct_only_joins_previous(self):
        tmp = tempfile.mkdtemp()
        p = os.path.join(tmp, "words.json")
        json.dump([{"w": "Wait", "s": 0, "e": 0.5}, {"w": "...", "s": 0.6, "e": 1.4}, {"w": "what?", "s": 1.5, "e": 2}],
                  open(p, "w"))
        ws = layout.load_words(p)
        shutil.rmtree(tmp)
        self.assertEqual([w.text for w in ws], ["Wait...", "what?"])
        self.assertAlmostEqual(ws[0].e, 1.4)

    def test_real_projects_keep_text(self):
        import glob
        for p in glob.glob(os.path.join(ROOT, "accounts", "*", "*", "work", "words.json")):
            if not layout.is_thai(open(p, encoding="utf-8").read()):
                continue
            for w in layout.load_words(p):
                parts = layout.split_thai([w])
                self.assertEqual("".join(x.text + x.sep for x in parts).strip(), w.text)


from subs import render  # noqa: E402

PRESETS = ["karaoke", "pop", "boxed", "minimal", "outline"]
TH_CHUNKS = [W("ไผว่าปลาแดกมีไว้ใส่ตำหมากหุ่ง?", 0.03, 2.273, " "), W("สมัยก่อนมันคืออาวุธลับเด้อ!", 2.41, 4.274, " "),
             W("มีบ้านน้อยๆ", 4.38, 5.055, " ")]


def cues_for(p, chunks=TH_CHUNKS):
    pr = render.load_preset(p, {})
    return pr, layout.build_cues(layout.split_thai(chunks), pr["mode"], pr["words"], pr["max_chars"], pr["max_lines"])


def ink(im):
    return im.getchannel("A").getbbox()


class RenderTests(unittest.TestCase):
    def test_all_presets_load(self):
        for p in PRESETS:
            pr = render.load_preset(p, {})
            self.assertEqual(pr["kind"], p)
            for k in ("mode", "words", "max_chars", "max_lines", "y", "size", "fonts_th", "fonts_en", "color", "hl"):
                self.assertIn(k, pr)

    def test_overrides(self):
        pr = render.load_preset("boxed", {"size": 1.5, "y": 1000, "hl": "#FF0000", "words": 2, "box": "dark"})
        self.assertEqual(pr["size"], 96)
        self.assertEqual(pr["y"], 1000)
        self.assertEqual(pr["hl"], ["#FF0000"])
        self.assertEqual(pr["words"], 2)
        self.assertEqual(pr["color"], "#FFFFFF")

    def test_frame_inside_safe_area(self):
        for p in PRESETS:
            pr, cues = cues_for(p)
            r = render.Renderer(pr, cues, True, 1080, 1920, 30, None)
            for c in cues:
                for n in (int(c.s * 30) + 2, int(c.s * 30) + 8):
                    x0, y0, x1, y1 = ink(r.frame(n))
                    self.assertGreaterEqual(x0, 90, p); self.assertLessEqual(x1, 990, p)
                    self.assertGreaterEqual(y0, 250, p); self.assertLessEqual(y1, 1500, p)

    def test_y_at_moves_only_its_range(self):
        pr = render.load_preset("outline", {"y": 1205, "y_at": [[0, 2.0, 880]]})
        cues = [layout.Cue([W("หนึ่ง", 1.0, 1.5, " ")], 1.0, 1.75), layout.Cue([W("สอง", 3.0, 3.5, " ")], 3.0, 3.75)]
        r = render.Renderer(pr, cues, True, 1080, 1920, 30, None)
        y_in, y_out = ink(r.frame(35)), ink(r.frame(95))
        self.assertLess(abs((y_in[1] + y_in[3]) / 2 - 880), 40)
        self.assertLess(abs((y_out[1] + y_out[3]) / 2 - 1205), 40)

    def test_blank_between_cues(self):
        pr = render.load_preset("minimal", {})
        cues = [layout.Cue([W("หนึ่ง", 1.0, 1.5, " ")], 1.0, 1.75), layout.Cue([W("สอง", 3.0, 3.5, " ")], 3.0, 3.75)]
        r = render.Renderer(pr, cues, True, 1080, 1920, 30, None)
        self.assertIsNone(r.frame(29))
        self.assertIsNone(r.state_key(29))
        self.assertIsNotNone(r.frame(30))
        self.assertIsNone(r.frame(60))
        self.assertIsNone(r.frame(400))

    def test_starts_on_its_frame(self):
        for p in PRESETS:
            pr, cues = cues_for(p)
            r = render.Renderer(pr, cues, True, 1080, 1920, 30, None)
            n = int(cues[1].s * 30)
            self.assertNotEqual(r.state_key(n), r.state_key(n - 1), p)
            self.assertIsNotNone(r.frame(n), p)

    def test_karaoke_highlight_moves(self):
        pr, cues = cues_for("karaoke")
        r = render.Renderer(pr, cues, True, 1080, 1920, 30, None)
        c = next(c for c in cues if len(c.words) > 1)
        a, b = int(c.words[0].s * 30) + 6, int(c.words[1].s * 30) + 6
        self.assertNotEqual(r.state_key(a), r.state_key(b))
        self.assertNotEqual(r.frame(a).tobytes(), r.frame(b).tobytes())

    def test_same_state_same_image(self):
        pr, cues = cues_for("boxed")
        r = render.Renderer(pr, cues, True, 1080, 1920, 30, None)
        n = int(cues[0].s * 30) + 10
        self.assertEqual(r.state_key(n), r.state_key(n + 1))

    def test_long_token_shrinks(self):
        long = [layout.Cue([W("ก" * 60, 0, 1, " ")], 0, 1)]
        r = render.Renderer(render.load_preset("pop", {}), long, True, 1080, 1920, 30, None)
        x0, _, x1, _ = ink(r.frame(3))
        self.assertGreaterEqual(x0, 90); self.assertLessEqual(x1, 990)
        self.assertTrue(r.warnings)

    def test_english_upper_and_strip(self):
        ws = [W(t, i * 0.3, i * 0.3 + 0.25, " ") for i, t in enumerate(["the", "quick", "brown.", "fox"])]
        pr = render.load_preset("karaoke", {})
        cues = layout.build_cues(ws, pr["mode"], pr["words"], pr["max_chars"], pr["max_lines"])
        r = render.Renderer(pr, cues, False, 1080, 1920, 30, None)
        self.assertEqual(r.cue_text(0), "THE QUICK BROWN")
        pr = render.load_preset("minimal", {})
        r = render.Renderer(pr, layout.build_cues(ws, "phrase", 4, 26, 2), False, 1080, 1920, 30, None)
        self.assertEqual(r.cue_text(0), "the quick brown.")

    def test_english_words_have_visible_gaps(self):
        ws = [W("NOBODY", 0, 0.4, " "), W("BELIEVED", 0.4, 0.8, " ")]
        for p in ("karaoke", "pop"):
            pr = render.load_preset(p, {})
            pr["words"], pr["shadow"], pr["size"] = 2, None, 60   # one line, so columns show the gap
            r = render.Renderer(pr, [layout.Cue(ws, 0, 1)], False, 1080, 1920, 30, None)
            for n in (3, 15):   # first word highlighted, then the second
                a = r.frame(n).getchannel("A")
                x0, y0, x1, y1 = a.getbbox()
                cols = [max(a.crop((x, y0, x + 1, y1)).getdata()) for x in range(x0, x1)]
                gap = max((len(run) for run in "".join("." if c < 40 else "#" for c in cols).split("#")), default=0)
                self.assertGreaterEqual(gap, 12, f"{p} frame {n}: widest gap {gap}px")

    def test_thai_font_required(self):
        nt = non_thai_font()
        pr, cues = cues_for("minimal")
        pr["font"] = nt.path
        with self.assertRaises(fonts.FontError):
            render.Renderer(pr, cues, True, 1080, 1920, 30, None)

    def test_scales_with_width(self):
        pr, cues = cues_for("boxed")
        r = render.Renderer(pr, cues, True, 540, 960, 30, None)
        im = r.frame(int(cues[0].s * 30) + 8)
        self.assertEqual(im.size, (540, 960))
        x0, y0, x1, y1 = ink(im)
        self.assertGreaterEqual(x0, 45); self.assertLessEqual(x1, 495)


import importlib.util  # noqa: E402
import subprocess  # noqa: E402
from PIL import Image  # noqa: E402

PY = sys.executable
CLI = os.path.join(ROOT, "kit", "tools", "subs.py")


def cli_module():
    spec = importlib.util.spec_from_file_location("subs_cli", CLI)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


EN_WORDS = [{"w": t, "s": round(0.1 + i * 0.3, 2), "e": round(0.35 + i * 0.3, 2)}
            for i, t in enumerate("the quick brown fox jumps over".split())]


def make_project(root, words=EN_WORDS, duration=2.0, frames=0, ext="jpg", size=(1080, 1920), piece=False):
    P = os.path.join(root, "proj")
    os.makedirs(os.path.join(P, "work"), exist_ok=True)
    if words is not None:
        json.dump(words, open(os.path.join(P, "work", "words.json"), "w"))
    json.dump({"duration": duration, "segments": [], "phrases": []}, open(os.path.join(P, "work", "phrases.json"), "w"))
    if piece:
        json.dump({"name": "x", "format": {"fps": 24}}, open(os.path.join(P, "piece.json"), "w"))
    if frames:
        os.makedirs(os.path.join(P, "frames"))
        im = Image.new("RGB", size, (40, 90, 140))
        for n in range(frames):
            im.save(os.path.join(P, "frames", f"f{n:04d}.{ext}"))
    return P


def run_cli(*args):
    return subprocess.run([PY, CLI, *args], capture_output=True, text=True)


def count_frames(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                          "stream=nb_read_frames,pix_fmt,width,height", "-of", "json", path], capture_output=True, text=True)
    return json.loads(out.stdout)["streams"][0]


class CliTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_project_fps_and_count(self):
        m = cli_module()
        P = make_project(os.path.join(self.tmp, "a"), piece=True)
        self.assertEqual(m.project_video(P, None), (1080, 1920, 24, 48))
        P = make_project(os.path.join(self.tmp, "b"), frames=10, size=(540, 960))
        self.assertEqual(m.project_video(P, None), (540, 960, 30, 10))
        P = make_project(os.path.join(self.tmp, "c"), frames=5, ext="png", piece=True)
        self.assertEqual(m.project_video(P, None), (1080, 1920, 24, 5))
        self.assertEqual(m.project_video(P, 30)[2], 30)

    def test_encode_frame_count(self):
        P = make_project(self.tmp)
        r = run_cli("--preset", "boxed", "--project", P)
        self.assertEqual(r.returncode, 0, r.stderr)
        st = count_frames(os.path.join(P, "work", "subs.mov"))
        self.assertEqual(int(st["nb_read_frames"]), 60)
        self.assertIn("rgba", st["pix_fmt"])
        cfg = json.load(open(os.path.join(P, "work", "subs.json")))
        self.assertEqual(cfg["preset"], "boxed")
        self.assertEqual(cfg["frames"], 60)

    def test_reuse_subs_json(self):
        P = make_project(self.tmp)
        self.assertEqual(run_cli("--preset", "minimal", "--y", "1300", "--project", P).returncode, 0)
        os.remove(os.path.join(P, "work", "subs.mov"))
        r = run_cli("--project", P)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("minimal", r.stdout)
        self.assertEqual(json.load(open(os.path.join(P, "work", "subs.json")))["overrides"]["y"], 1300)

    def test_no_preset_no_config(self):
        P = make_project(self.tmp)
        r = run_cli("--project", P)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("--preset", r.stderr)

    def test_missing_words(self):
        P = make_project(self.tmp, words=None)
        r = run_cli("--preset", "pop", "--project", P)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("stage 4", r.stderr)

    def test_bad_preset(self):
        r = run_cli("--preset", "nope", "--project", make_project(self.tmp))
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("karaoke", r.stderr)

    def test_off(self):
        P = make_project(self.tmp)
        run_cli("--preset", "pop", "--project", P)
        self.assertTrue(os.path.exists(os.path.join(P, "work", "subs.mov")))
        self.assertEqual(run_cli("--off", "--project", P).returncode, 0)
        self.assertFalse(os.path.exists(os.path.join(P, "work", "subs.mov")))

    def test_preview(self):
        P = make_project(self.tmp, frames=60)
        r = run_cli("--preview", "--project", P)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue(os.path.exists(os.path.join(P, "stills", "subs_presets.jpg")))
        self.assertFalse(os.path.exists(os.path.join(P, "work", "subs.mov")))

    def test_list_fonts_thai(self):
        r = run_cli("--list-fonts", "--thai")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("Kanit", r.stdout)
        self.assertNotIn("JetBrains", r.stdout)


FINISH = os.path.join(ROOT, "kit", "tools", "finish.sh")


def mp4_frame(path, n):
    png = path + f".{n}.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"select=eq(n\\,{n})", "-frames:v", "1", png], check=True)
    return Image.open(png).convert("RGB")


def band_diff(a, b, y0, y1):
    from PIL import ImageChops, ImageStat
    box = (0, y0, a.width, y1)
    return sum(ImageStat.Stat(ImageChops.difference(a.crop(box), b.crop(box))).mean) / 3


class FinishTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.P = make_project(os.path.join(self.tmp, "repo", "projects"), frames=30, size=(270, 480))

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def finish(self, **env):
        return subprocess.run(["bash", FINISH, "T"], cwd=self.P, capture_output=True, text=True,
                              env={**os.environ, **env})

    def subs(self):
        r = run_cli("--preset", "boxed", "--project", self.P)
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_finish_keeps_versions(self):
        r = self.finish(NOTE="first cut")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertTrue(os.path.exists(os.path.join(self.P, "versions", "v1.mp4")))
        md = open(os.path.join(self.P, "VIDEO.md"), encoding="utf-8").read()
        self.assertIn("Current: v1", md); self.assertIn("first cut", md)
        r = self.finish()                                   # same picture and sound: no new version
        self.assertIn("unchanged", r.stdout)
        self.assertFalse(os.path.exists(os.path.join(self.P, "versions", "v2.mp4")))
        r = self.finish(NOVERSION="1")
        self.assertIn("NOVERSION", r.stdout)

    def test_finish_overlays_subs(self):
        self.subs()
        r = self.finish()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("subs: overlaid", r.stdout)
        src = Image.open(os.path.join(self.P, "frames", "f0015.jpg")).convert("RGB")
        got = mp4_frame(os.path.join(self.P, "out", "T.mp4"), 15)
        self.assertGreater(band_diff(src, got, 290, 335), 10)   # boxed sits at y 1250/1920
        self.assertLess(band_diff(src, got, 0, 200), 3)          # the rest is untouched

    def test_finish_length_mismatch(self):
        self.subs()
        im = Image.open(os.path.join(self.P, "frames", "f0000.jpg"))
        for n in range(30, 40):
            im.save(os.path.join(self.P, "frames", f"f{n:04d}.jpg"))
        r = self.finish()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("re-run subs.py", r.stdout + r.stderr)

    def test_nosubs(self):
        self.subs()
        r = self.finish(NOSUBS="1")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertNotIn("subs: overlaid", r.stdout)
        src = Image.open(os.path.join(self.P, "frames", "f0015.jpg")).convert("RGB")
        self.assertLess(band_diff(src, mp4_frame(os.path.join(self.P, "out", "T.mp4"), 15), 290, 335), 3)

    def test_finish_stale_words(self):
        self.subs()
        t = os.path.getmtime(os.path.join(self.P, "work", "subs.mov")) + 60
        os.utime(os.path.join(self.P, "work", "words.json"), (t, t))
        r = self.finish()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("re-run subs.py", r.stdout + r.stderr)

    def test_without_subs_unchanged(self):
        r = self.finish()
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertNotIn("subs:", r.stdout)


def status_module():
    spec = importlib.util.spec_from_file_location("status_mod", os.path.join(ROOT, "kit", "ops", "status.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class StatusTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.P = make_project(self.tmp)
        self.j = lambda *a: os.path.join(self.P, *a)
        self.st = status_module()

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def script(self, subs_line):
        open(self.j("SCRIPT.md"), "w").write("Title: X\nStatus: approved\n" + subs_line)

    def test_no_subs_line_no_check(self):
        self.script("")
        self.assertEqual(list(self.st.subs_checks(self.j, "7-render.md")), [])

    def test_subs_none_means_no_subs(self):
        for v in ("none", "None", "off", "no", "-"):
            self.script(f"Subs: {v}\n")
            self.assertEqual(list(self.st.subs_checks(self.j, "7-render.md")), [], v)

    def test_flags_missing_and_stale_subs(self):
        self.script("Subs: karaoke\n")
        (ok, label, stage, nxt), = self.st.subs_checks(self.j, "7-render.md")
        self.assertFalse(ok)
        self.assertIn("subs.mov", label)
        open(self.j("work", "subs.mov"), "w").write("x")
        os.utime(self.j("work", "subs.mov"), (1, 1))
        self.assertFalse(next(iter(self.st.subs_checks(self.j, "7-render.md")))[0])
        os.utime(self.j("work", "subs.mov"))
        self.assertTrue(next(iter(self.st.subs_checks(self.j, "7-render.md")))[0])
        self.assertGreater(self.st.subs_mtime(self.j), 1)


if __name__ == "__main__":
    unittest.main()
