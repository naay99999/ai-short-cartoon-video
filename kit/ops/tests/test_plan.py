#!/usr/bin/env python3
"""Offline tests for plan.py (temp account folders; no status.py, no browser)."""
import contextlib, io, json, os, sys, tempfile, unittest
import datetime as dt

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import plan  # noqa: E402
import metrics  # noqa: E402


def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def run(root, *argv, mod=plan):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        mod.main(list(argv), root=root)
    return buf.getvalue()


class Plan(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        r = self.root = self.tmp.name
        self.acc = f"{r}/accounts/acc"
        w(f"{self.acc}/ACCOUNT.md", "# acc\n\nPlan: daily 18:00 ig,tiktok; week series 4, standalone 2, sale 1; buffer 2\n")
        # ready: approved + publish mp4; prod: script stage; old: posted with time
        w(f"{self.acc}/ready1/VIDEO.md", "Status: approved\nCurrent: v1\nPosted: -\n\n## Versions\n")
        w(f"{self.acc}/ready1/publish/ready1.mp4", "x")
        w(f"{self.acc}/ready1/publish/caption.txt", "line one\n#tag\n")
        w(f"{self.acc}/ready1/publish/comments.json",
          json.dumps({"options": [{"id": "a", "text": "pin me", "recommended": True}], "chosen": None}))
        w(f"{self.acc}/ready2/VIDEO.md", "Status: approved\nCurrent: v1\nPosted: -\n\n## Versions\n")
        w(f"{self.acc}/ready2/publish/ready2.mp4", "x")
        w(f"{self.acc}/prod/VIDEO.md", "Status: script\nCurrent: -\nPosted: -\n\n## Versions\n")
        w(f"{self.acc}/old/VIDEO.md", "Status: posted\nCurrent: v1\nPosted: 2026-11-20 18:00 Instagram, TikTok\n\n## Versions\n")

    def tearDown(self):
        self.tmp.cleanup()

    def test_settings(self):
        s = plan.settings("acc", self.root)
        self.assertEqual((s["time"], s["platforms"], s["buffer"]), ("18:00", ["ig", "tiktok"], 2))
        self.assertEqual(s["mix"], {"series": 4, "standalone": 2, "sale": 1})

    def test_add_defaults_and_clash(self):
        run(self.root, "add", "acc", "--date", "2026-11-26", "--kind", "series", "--slug", "ready1")
        r = plan.read_plan("acc", self.root)[0]
        self.assertEqual((r["time"], r["platforms"]), ("18:00", "ig,tiktok"))
        with self.assertRaises(SystemExit):
            run(self.root, "add", "acc", "--date", "2026-11-26", "--kind", "standalone")
        with self.assertRaises(SystemExit):   # the same clip twice
            run(self.root, "add", "acc", "--date", "2026-11-27", "--kind", "series", "--slug", "ready1")

    def test_move_swap(self):
        run(self.root, "add", "acc", "--date", "2026-11-26", "--kind", "series", "--slug", "ready1")
        run(self.root, "add", "acc", "--date", "2026-11-27", "--kind", "sponsor", "--slug", "ready2", "--product", "can")
        with self.assertRaises(SystemExit):
            run(self.root, "move", "acc", "2026-11-26", "2026-11-27")
        run(self.root, "move", "acc", "2026-11-26", "2026-11-27", "--swap")
        rows = {r["slug"]: r["date"] for r in plan.read_plan("acc", self.root)}
        self.assertEqual(rows, {"ready1": "2026-11-27", "ready2": "2026-11-26"})

    def test_check_warnings(self):
        run(self.root, "add", "acc", "--date", "2026-11-26", "--kind", "sponsor", "--slug", "ready1")
        run(self.root, "add", "acc", "--date", "2026-11-27", "--kind", "basket", "--slug", "prod", "--product", "x")
        d = json.loads(run(self.root, "check", "acc", "--today", "2026-11-26", "--json"))
        ws = "\n".join(d["warnings"])
        self.assertEqual((d["ready_queued"], d["ready_days_ahead"]), (1, 1))
        self.assertIn("buffer: 1 ready", ws)
        self.assertIn("2026-11-27: prod is not ready", ws)
        self.assertIn("sponsor slot without a product", ws)
        self.assertIn("two sale clips on consecutive days", ws)
        self.assertIn("next 7 days: 2 sale clips, target 1", ws)
        self.assertIn("2026-11-28: no slot", ws)
        self.assertIn("ready but not scheduled: ready2", ws)

    def test_today_kit(self):
        run(self.root, "add", "acc", "--date", "2026-11-26", "--kind", "basket", "--slug", "ready1", "--product", "mug")
        s = json.loads(run(self.root, "today", "acc", "--date", "2026-11-26", "--json"))["slots"][0]
        self.assertEqual(s["state"], "ready")
        self.assertEqual(s["kit"]["mp4"], "accounts/acc/ready1/publish/ready1.mp4")
        self.assertEqual((s["kit"]["caption"], s["kit"]["comment"]), ("line one\n#tag", "pin me"))
        self.assertTrue(any("basket" in t and "mug" in t for t in s["todo"]))

    def test_posted_and_due(self):
        run(self.root, "add", "acc", "--date", "2026-11-26", "--kind", "series", "--slug", "ready1")
        run(self.root, "posted", "acc/ready1", "--at", "2026-11-26 18:05")
        vm = plan.readtext(f"{self.acc}/ready1/VIDEO.md")
        self.assertIn("Status: posted\n", vm)
        self.assertIn("Posted: 2026-11-26 18:05 Instagram, TikTok\n", vm)
        self.assertTrue(vm.endswith("## Versions\n"))
        d = json.loads(run(self.root, "due", "acc", "--now", "2026-11-27 19:00", "--json"))
        got = {(x["slug"], x["platform"], x["window"]) for x in d["due"]}
        self.assertEqual(got, {("ready1", "ig", "24h"), ("ready1", "tiktok", "24h"), ("old", "ig", "7d"),
                               ("old", "tiktok", "7d")})
        run(self.root, "add", "acc/ready1", "--platform", "ig", "--checked", "2026-11-27 19:00", "--views", "100",
            mod=metrics)
        d = json.loads(run(self.root, "due", "acc", "--now", "2026-11-27 19:30", "--json"))
        self.assertNotIn(("ready1", "ig", "24h"), {(x["slug"], x["platform"], x["window"]) for x in d["due"]})

    def test_week(self):
        run(self.root, "add", "acc", "--date", "2026-11-20", "--kind", "series", "--slug", "old", "--test", "hook A")
        run(self.root, "add", "acc/old", "--platform", "ig", "--checked", "2026-11-21 18:00", "--views", "1000",
            "--likes", "90", "--comments", "10", "--shares", "0", "--saves", "0", mod=metrics)
        d = json.loads(run(self.root, "week", "acc", "--date", "2026-11-20", "--json"))
        self.assertEqual(d["week"], "2026-11-16..2026-11-22")
        self.assertEqual((d["posted"], d["planned"]), (1, 1))
        self.assertEqual(d["best_er"], [10.0, "old", "ig"])
        self.assertEqual(d["tests"], [{"slug": "old", "test": "hook A"}])


if __name__ == "__main__":
    unittest.main()
