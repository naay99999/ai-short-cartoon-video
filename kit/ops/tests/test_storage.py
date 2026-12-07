#!/usr/bin/env python3
"""Offline tests for storage.py (temp video folders; nothing outside the temp dir is touched)."""
import contextlib, io, json, os, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import storage  # noqa: E402
import status  # noqa: E402


def w(path, text="x"):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def run(root, *argv):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        storage.main(list(argv), root=root)
    return buf.getvalue()


def video(d, status, current="-"):
    w(f"{d}/VIDEO.md", f"Status: {status}\nCurrent: {current}\nPosted: -\n\n## Versions\n")


KEPT = ["versions/v2.mp4", "work/v1/voice.mp3", "work/words.json", "out/qa_sheet.jpg", "out/T.mp4", "mix_raw.wav", "music.wav",
        "voice.mp3", "voice_raw.mp3", "publish/done.mp4", "VIDEO.md", "web/story.js"]
GONE = ["frames/f0000.jpg", "stills/a.jpg", "versions/v1.mp4", "work/subs.mov", "out/Old.mp4", "mix.wav", "stem_sfx.wav",
        "lang/en/frames/f0000.jpg", "lang/en/versions/v1.mp4"]


class Storage(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        r = self.root = os.path.join(self.tmp.name, "repo")
        self.outside = os.path.join(self.tmp.name, "outside")
        a = self.acc = f"{r}/accounts/acc"
        d = f"{a}/done"
        video(d, "posted", "v2")
        for p in KEPT + GONE:
            if p != "VIDEO.md": w(f"{d}/{p}", "data" * 100)
        os.utime(f"{d}/out/Old.mp4", (1, 1))   # status.title() reads the newest out/*.mp4 name: keep that one
        video(f"{d}/lang/en", "posted")
        w(f"{d}/lang/en/versions/v2.mp4")
        video(f"{a}/wip", "script"); w(f"{a}/wip/frames/f0000.jpg")
        video(f"{a}/shelf", "shelved (vote 1 = B won; kept)"); w(f"{a}/shelf/frames/f0000.jpg"); w(f"{a}/shelf/versions/v1.mp4")
        video(f"{a}/nover", "posted"); w(f"{a}/nover/frames/f0000.jpg")
        w(f"{a}/sets/main.js", "engine" * 1000)
        w(f"{self.outside}/f0000.jpg")
        video(f"{a}/linked", "posted"); w(f"{a}/linked/versions/v1.mp4")
        os.symlink(f"{a}/sets", f"{a}/linked/web")
        os.symlink(self.outside, f"{a}/linked/frames")

    def tearDown(self):
        self.tmp.cleanup()

    def clean_json(self, *extra):
        return json.loads(run(self.root, "clean", "acc", "--json", *extra))

    def entry(self, data, slug):
        return next(v for v in data["videos"] if v["path"] == f"accounts/acc/{slug}")

    def test_dry_run_deletes_nothing(self):
        out = run(self.root, "clean", "acc")
        for p in KEPT + GONE:
            self.assertTrue(os.path.exists(f"{self.acc}/done/{p}"), p)
        self.assertIn("frames", out)
        self.assertIn("versions/v1.mp4", out)
        self.assertIn("--yes", out)

    def test_yes_deletes_only_list(self):
        data = self.clean_json("--yes")
        self.assertTrue(data["deleted"])
        for p in GONE:
            self.assertFalse(os.path.exists(f"{self.acc}/done/{p}"), p)
        for p in KEPT:
            self.assertTrue(os.path.exists(f"{self.acc}/done/{p}"), p)
        self.assertTrue(os.path.exists(f"{self.acc}/done/lang/en/versions/v2.mp4"))
        self.assertGreater(data["freed"], 0)

    def test_non_posted_skipped(self):
        data = self.clean_json("--yes")
        self.assertTrue(os.path.exists(f"{self.acc}/wip/frames/f0000.jpg"))
        self.assertIn("script", self.entry(data, "wip")["skipped"])

    def test_include_shelved(self):
        run(self.root, "clean", "acc", "--yes")
        self.assertTrue(os.path.exists(f"{self.acc}/shelf/frames/f0000.jpg"))
        run(self.root, "clean", "acc", "--include", "shelved", "--yes")
        self.assertFalse(os.path.exists(f"{self.acc}/shelf/frames"))

    def test_no_versions_skipped(self):
        data = json.loads(run(self.root, "clean", "acc/nover", "--yes", "--json"))
        self.assertTrue(os.path.exists(f"{self.acc}/nover/frames/f0000.jpg"))
        self.assertIn("versions", data["videos"][0]["skipped"])

    def test_status_cleared_after_clean(self):
        d = f"{self.acc}/note"
        w(f"{d}/VIDEO.md", "Status: posted (IG only)\nCurrent: v1\n")
        w(f"{d}/versions/v1.mp4"); w(f"{d}/frames/f0000.jpg")
        run(self.root, "clean", "acc/note", "--yes")
        status.ROOT = self.root
        self.assertEqual(status.result(d)[0]["stage"], "done (cleared)")

    def test_current_version_kept(self):
        d = f"{self.acc}/cur"
        w(f"{d}/VIDEO.md", "Status: posted\nCurrent: v1\n")
        for v in ("v1", "v2", "v3"): w(f"{d}/versions/{v}.mp4")
        run(self.root, "clean", "acc/cur", "--yes")
        self.assertEqual(sorted(os.listdir(f"{d}/versions")), ["v1.mp4", "v3.mp4"])

    def test_scope_stays_in_areas(self):
        w(f"{self.root}/kit/example/x/VIDEO.md", "Status: posted\n"); w(f"{self.root}/kit/example/x/frames/f.jpg")
        video(f"{self.root}/accounts/kit/y", "posted"); w(f"{self.root}/accounts/kit/y/versions/v1.mp4")
        data = json.loads(run(self.root, "clean", "kit", "--json"))
        self.assertEqual([v["path"] for v in data["videos"]], ["accounts/kit/y"])
        with self.assertRaises(SystemExit):
            run(self.root, "clean", "../outside")
        video(f"{self.root}/accounts/travel_archive/z", "posted")
        data = json.loads(run(self.root, "clean", "travel_archive", "--json"))
        self.assertEqual([v["path"] for v in data["videos"]], ["accounts/travel_archive/z"])

    def test_symlinked_lang_variant_skipped(self):
        other = os.path.join(self.tmp.name, "otherlang")
        video(other, "posted"); w(f"{other}/frames/f.jpg"); w(f"{other}/versions/v1.mp4")
        os.makedirs(f"{self.acc}/nover/lang", exist_ok=True)
        os.symlink(other, f"{self.acc}/nover/lang/fr")
        run(self.root, "clean", "acc", "--yes")
        self.assertTrue(os.path.exists(f"{other}/frames/f.jpg"))

    def test_broken_out_link_ok(self):
        os.symlink("/nonexistent/x.mp4", f"{self.acc}/done/out/broken.mp4")
        data = self.clean_json("--yes")
        self.assertGreater(data["freed"], 0)

    def test_symlinks_untouched(self):
        run(self.root, "clean", "acc", "--yes")
        self.assertTrue(os.path.exists(f"{self.acc}/sets/main.js"))
        self.assertTrue(os.path.exists(f"{self.outside}/f0000.jpg"))
        rep = json.loads(run(self.root, "report", "acc/linked", "--json"))
        v = rep["accounts"][0]["videos"][0]
        self.assertLess(v["size"], 1000)

    def test_twice_is_zero(self):
        self.clean_json("--yes")
        self.assertEqual(self.clean_json("--yes")["freed"], 0)

    def test_report_json(self):
        rep = json.loads(run(self.root, "report", "--json"))
        self.assertGreater(rep["disk"]["free"], 0)
        acc = next(a for a in rep["accounts"] if a["account"] == "acc")
        self.assertGreater(acc["reclaimable"], 0)
        wip = next(v for v in acc["videos"] if v["path"] == "accounts/acc/wip")
        self.assertEqual(wip["reclaimable"], 0)

    def test_report_text(self):
        out = run(self.root, "report")
        self.assertIn("free", out)
        self.assertIn("accounts/acc/done", out)


if __name__ == "__main__":
    unittest.main()
