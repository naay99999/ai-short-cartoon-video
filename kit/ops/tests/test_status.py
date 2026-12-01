#!/usr/bin/env python3
"""Tests for kit/ops/status.py: the text output stays byte-identical, --json reports the same result.

  .venv/bin/python kit/ops/tests/test_status.py -v
  .venv/bin/python kit/ops/tests/test_status.py --write-golden   (record the golden text from the current status.py)
No network, no renders. Fixture video folders live in a temp dir."""
import json, os, re, subprocess, sys, tempfile, time, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PY = sys.executable
STATUS = os.path.join(ROOT, "kit", "ops", "status.py")
GOLDEN = os.path.join(ROOT, "kit", "ops", "tests", "testdata", "status_golden.json")


def put(path, text="x", t=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    if t is not None:
        os.utime(path, (t, t))


def make_fixtures(tmp):
    """Video folders, one per pipeline situation. Returns {name: path}."""
    now = time.time()
    old, new = now - 1000, now - 10
    ok_script = "# T\n\nTitle: Fixture\nStatus: approved\n"
    story = "// custom story\nexport const TOTAL = 10;\n"
    f = {}

    def d(name):
        p = os.path.join(tmp, name)
        os.makedirs(p, exist_ok=True)
        f[name] = p
        return p

    p = d("no-script"); put(os.path.join(p, "web", "story.js"), story)
    p = d("draft"); put(os.path.join(p, "SCRIPT.md"), "Title: Draft\nStatus: draft\n")
    p = d("voice-missing"); put(os.path.join(p, "SCRIPT.md"), ok_script)

    def mid3d(p):
        put(os.path.join(p, "SCRIPT.md"), ok_script)
        put(os.path.join(p, "voice.mp3"))
        put(os.path.join(p, "work", "phrases.json"), json.dumps({"frames30": 10}), old)
        put(os.path.join(p, "work", "PLAN.md"))
        put(os.path.join(p, "web", "story.js"), story)

    mid3d(d("mid-3d"))
    p = d("subs-wanted"); mid3d(p)
    put(os.path.join(p, "SCRIPT.md"), ok_script + "Subs: outline\n")
    put(os.path.join(p, "stills", "sheet_1.jpg"))
    for n in ("music.wav", "sfx.wav", "mix_raw.wav"):
        put(os.path.join(p, n), "x", new)
    for i in range(10):
        put(os.path.join(p, "frames", f"f{i:04d}.jpg"))
    p = d("done-cleared")
    put(os.path.join(p, "SCRIPT.md"), ok_script)
    put(os.path.join(p, "VIDEO.md"), "Status: approved\nCurrent: v2\nPosted: -\n\n## Versions\n")
    put(os.path.join(p, "versions", "v2.mp4"))
    p = d("mid-2d")
    put(os.path.join(p, "piece.json"), json.dumps({"format": {"fps": 24}}))
    put(os.path.join(p, "SCRIPT.md"), ok_script)
    put(os.path.join(p, "voice.mp3"))
    put(os.path.join(p, "work", "phrases.json"), json.dumps({"duration": 1}))
    return f


def run(*args):
    r = subprocess.run([PY, STATUS, *args], cwd=ROOT, capture_output=True, text=True)
    return r.returncode, r.stdout, r.stderr


def text_of(path):
    _, out, _ = run(path)
    return out.replace(os.path.relpath(path, ROOT), "<P>")


class StatusText(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.fx = make_fixtures(cls.tmp.name)
        with open(GOLDEN, encoding="utf-8") as fh:
            cls.golden = json.load(fh)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_text_unchanged(self):
        self.assertEqual(sorted(self.golden), sorted(self.fx))
        for name, path in self.fx.items():
            with self.subTest(name=name):
                self.assertEqual(text_of(path), self.golden[name])

    def test_json_matches_text(self):
        for name, path in self.fx.items():
            with self.subTest(name=name):
                code, out, err = run("--json", path)
                self.assertEqual(code, 0, err)
                j = json.loads(out)
                text = self.golden[name]
                stage_line = re.search(r"(?m)^STAGE: (.*)$", text).group(1)
                next_line = re.search(r"(?m)^NEXT: (.*)$", text).group(1)
                checks = [{"ok": m.group(1) == "✓", "label": m.group(2)}
                          for m in re.finditer(r"(?m)^([✓✗]) (.*)$", text)]
                self.assertEqual(j["path"], os.path.relpath(path, ROOT))
                self.assertEqual(j["checks"], checks)
                self.assertEqual(j["done"], j["stage"].startswith("done"))
                if j["done"]:
                    self.assertTrue(stage_line.startswith("done"))
                    self.assertIsNone(j["next"])
                else:
                    self.assertEqual(j["stage"], stage_line)
                    self.assertEqual(j["next"], re.search(r"stages/(\S+\.md)", next_line).group(1))
                for k in ("title", "status", "current"):
                    self.assertIsInstance(j[k], str)

    def test_json_done_cleared(self):
        _, out, _ = run("--json", self.fx["done-cleared"])
        j = json.loads(out)
        self.assertEqual((j["stage"], j["done"], j["checks"], j["status"], j["current"], j["title"]),
                         ("done (cleared)", True, [], "approved", "v2", "Fixture"))

    def test_json_all_is_array(self):
        _, text, _ = run("--all")
        code, out, err = run("--json", "--all")
        self.assertEqual(code, 0, err)
        arr = json.loads(out)
        self.assertIsInstance(arr, list)
        self.assertEqual([x["path"] for x in arr], [ln.split()[0] for ln in text.splitlines()[1:]])

    def test_all_text_has_header(self):
        _, text, _ = run("--all")
        self.assertTrue(text.startswith("video "))


def write_golden():
    with tempfile.TemporaryDirectory() as tmp:
        fx = make_fixtures(tmp)
        g = {name: text_of(path) for name, path in fx.items()}
    os.makedirs(os.path.dirname(GOLDEN), exist_ok=True)
    with open(GOLDEN, "w", encoding="utf-8") as fh:
        json.dump(g, fh, ensure_ascii=False, indent=1)
    print(f"wrote {len(g)} entries to {os.path.relpath(GOLDEN, ROOT)}")


if __name__ == "__main__":
    if "--write-golden" in sys.argv:
        write_golden()
    else:
        unittest.main()
