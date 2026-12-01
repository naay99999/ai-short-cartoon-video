#!/usr/bin/env python3
"""Offline tests for metrics.py (temp account folders, no network, no ffprobe needed)."""
import contextlib, io, json, os, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import metrics  # noqa: E402


def run(root, *argv):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        metrics.main(list(argv), root=root)
    return buf.getvalue()


class Metrics(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = self.tmp.name
        acc = os.path.join(self.root, "accounts", "acc")
        os.makedirs(acc)
        with open(os.path.join(acc, "ACCOUNT.md"), "w") as f:
            f.write("# acc\n\nBenchmark: ep1 ig\n")
        for slug, head in {
            "ep1": "Status: posted\nCurrent: -\nPosted: 2026-11-18 18:00 Instagram\nSeries: S\nVote: ไล่ / ทน\nVote won: ไล่ -> ep2\n",
            "ep2": "Status: posted\nCurrent: -\nPosted: 2026-11-19 (links: to add)\nSeries: S\nVote: แฉ / ยอม\nVote won: ยอม\n",
        }.items():
            os.makedirs(os.path.join(acc, slug))
            with open(os.path.join(acc, slug, "VIDEO.md"), "w") as f:
                f.write(head + "\n## Versions\n")

    def tearDown(self):
        self.tmp.cleanup()

    def test_add_age_and_replace(self):
        run(self.root, "add", "acc/ep1", "--platform", "Instagram", "--checked", "2026-11-19 18:00", "--views", "1000",
            "--at3s", "80", "--at10s", "70", "--at1m", "50")
        run(self.root, "add", "acc/ep1", "--platform", "ig", "--checked", "2026-11-19 18:00", "--views", "1200")
        rows = metrics.read_rows("acc", self.root)
        self.assertEqual(len(rows), 1)  # same video + platform + time replaces
        self.assertEqual(rows[0]["views"], "1200")
        self.assertEqual(rows[0]["age_h"], "24.0")

    def test_no_time_no_age(self):
        run(self.root, "add", "acc/ep2", "--platform", "tiktok", "--checked", "2026-11-20 10:00", "--views", "5")
        self.assertEqual(metrics.read_rows("acc", self.root)[0]["age_h"], "")

    def test_percent_range(self):
        with self.assertRaises(SystemExit):
            run(self.root, "add", "acc/ep1", "--platform", "ig", "--checked", "2026-11-19 18:00", "--at3s", "0.8e3")

    def test_compare_weakest_part(self):
        run(self.root, "add", "acc/ep1", "--platform", "ig", "--checked", "2026-11-19 18:00", "--views", "1000",
            "--at3s", "80", "--at10s", "70", "--at1m", "50", "--length", "100", "--avg-watch", "40")
        # ep2: hook fine, but loses many between 3 s and 10 s
        run(self.root, "add", "acc/ep2", "--platform", "ig", "--checked", "2026-11-21 18:00", "--views", "2000",
            "--at3s", "80", "--at10s", "50", "--at1m", "40", "--vote-a", "30", "--vote-b", "70")
        d = json.loads(run(self.root, "compare", "acc", "--json"))
        self.assertEqual(d["benchmark"]["slug"], "ep1")
        ep1, ep2 = d["videos"]
        self.assertEqual(ep1["avg_watch_pct"], 40.0)
        self.assertIsNone(ep1["weakest_part"])
        self.assertEqual(ep2["weakest_part"], "hook 3-10s")
        self.assertEqual(ep2["votes_per_1k_views"], 50.0)
        self.assertIn("weakest", run(self.root, "compare", "acc"))

    def test_latest_keeps_retention_from_older_row(self):
        run(self.root, "add", "acc/ep1", "--platform", "ig", "--checked", "2026-11-19 18:00", "--at3s", "80")
        run(self.root, "add", "acc/ep1", "--platform", "ig", "--checked", "2026-11-21 18:00", "--views", "9000")
        lat = metrics.latest(metrics.read_rows("acc", self.root))[("ep1", "ig")]
        self.assertEqual((lat["views"], lat["at3s"], lat["checked"]), ("9000", "80", "2026-11-21 18:00"))

    def test_votes_sum_and_mismatch(self):
        run(self.root, "add", "acc/ep1", "--platform", "ig", "--checked", "2026-11-19 18:00", "--vote-a", "500", "--vote-b", "100")
        run(self.root, "add", "acc/ep1", "--platform", "tiktok", "--checked", "2026-11-19 18:00", "--vote-a", "50", "--vote-b", "20")
        run(self.root, "add", "acc/ep2", "--platform", "ig", "--checked", "2026-11-20 18:00", "--vote-a", "300", "--vote-b", "100")
        d = json.loads(run(self.root, "votes", "acc", "--json"))
        p1, p2 = d["parts"]
        self.assertEqual(p1["counts"], {"a": 550, "b": 120})
        self.assertEqual((p1["leader"], p1["won"], p1["next"], p1["mismatch"]), ("ไล่", "ไล่", "ep2", False))
        self.assertTrue(p2["mismatch"])  # comments said แฉ, the next part followed ยอม
        self.assertIn("counts say แฉ", run(self.root, "votes", "acc"))


    def test_engagement(self):
        run(self.root, "add", "acc/ep1", "--platform", "tiktok", "--checked", "2026-11-19 18:00", "--views", "10000",
            "--likes", "800", "--comments", "150", "--shares", "50", "--follows", "20", "--clicks", "30")
        v = json.loads(run(self.root, "compare", "acc", "--json"))["videos"][0]
        self.assertEqual(v["er"], 10.0)                 # (800+150+50)/10000, saves unknown
        self.assertEqual(v["er_missing"], ["saves"])
        self.assertEqual(v["per1k"]["comments"], 15.0)
        self.assertEqual(v["per1k"]["clicks"], 3.0)
        self.assertIn("10.0*", run(self.root, "compare", "acc"))


if __name__ == "__main__":
    unittest.main()
