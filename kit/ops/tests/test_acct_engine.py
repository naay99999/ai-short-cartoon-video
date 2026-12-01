#!/usr/bin/env python3
"""Offline tests for acct_engine.py (a temp repo layout; no browser)."""
import contextlib, io, json, os, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import acct_engine as E  # noqa: E402


def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


def run(root, *argv):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        E.main(list(argv), root=root)
    return buf.getvalue()


class AcctEngine(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        r = self.root = self.tmp.name
        for n in ("main.js", "motion.js", "warp.js", "roman.js", "paint.js"):
            w(f"{r}/kit/engine/{n}", f"// kit {n}\n")
        w(f"{r}/accounts/acc/sets/main.js", "// account main\n")
        w(f"{r}/accounts/acc/sets/condo.js", "// condo\n")
        w(f"{r}/accounts/acc/sets/paint.js", "// account paint\n")
        w(f"{r}/accounts/acc/sets/tour.story.js", "// starter\n")
        w(f"{r}/accounts/acc/cast/cast.js", "// cast\n")
        self.web = f"{r}/accounts/acc/v1/web"
        for n in ("main.js", "motion.js", "warp.js", "roman.js"):   # setup.sh starter copies of kit/engine
            w(f"{self.web}/{n}", f"// kit {n}\n")
        w(f"{self.web}/paint.js", "// edited for this video\n")
        w(f"{self.web}/toonbase.js", "// base\n")
        w(f"{self.web}/story.js", "// story\n")
        w(f"{r}/accounts/acc/v1/VIDEO.md", "Status: script\n")

    def tearDown(self):
        self.tmp.cleanup()

    def test_link_keeps_local_edits_and_builds_toon(self):
        out = run(self.root, "link", "acc/v1")
        self.assertIn("kept as local copies", out)
        self.assertFalse(os.path.islink(f"{self.web}/paint.js"))      # edited: kept
        for n in ("main.js", "condo.js", "cast.js", "motion.js", "roman.js"):
            self.assertTrue(os.path.islink(f"{self.web}/{n}"), n)
        self.assertFalse(os.path.exists(f"{self.web}/tour.story.js"))
        self.assertEqual(open(f"{self.web}/main.js").read(), "// account main\n")
        self.assertEqual(open(f"{self.web}/toon.js").read(), "// base\n// kit roman.js\n// cast\n")
        st = json.loads(run(self.root, "status", "acc", "--json"))[0]
        self.assertEqual((st["mode"], st["local"]), ("linked", ["paint.js"]))

    def test_force_moves_edit_to_local(self):
        run(self.root, "link", "acc/v1", "--force")
        self.assertTrue(os.path.islink(f"{self.web}/paint.js"))
        self.assertEqual(open(f"{self.web}/_local/paint.js").read(), "// edited for this video\n")

    def test_freeze_and_posted_warning(self):
        run(self.root, "link", "acc/v1", "--force")
        w(f"{self.root}/accounts/acc/v1/VIDEO.md", "Status: posted\n")
        st = json.loads(run(self.root, "status", "acc", "--json"))[0]
        self.assertIn("posted but still linked: run freeze", st["warnings"])
        run(self.root, "freeze", "acc/v1")
        self.assertFalse(any(os.path.islink(os.path.join(self.web, n)) for n in os.listdir(self.web)))
        self.assertEqual(open(f"{self.web}/main.js").read(), "// account main\n")
        st = json.loads(run(self.root, "status", "acc", "--json"))[0]
        self.assertEqual((st["mode"], st["warnings"]), ("frozen", []))
        with self.assertRaises(SystemExit):   # a frozen video is not re-linked by accident
            run(self.root, "link", "acc/v1")


if __name__ == "__main__":
    unittest.main()
