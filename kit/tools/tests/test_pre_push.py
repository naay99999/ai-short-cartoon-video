#!/usr/bin/env python3
"""Tests for .githooks/pre-push (public main, local branches, no channel data or secrets pushed).

  .venv/bin/python kit/tools/tests/test_pre_push.py -v
Runs real `git push` into a temporary bare repo; needs only git."""
import os, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
HOOKS = os.path.join(ROOT, ".githooks")


class PrePushTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.remote = os.path.join(self.tmp, "remote.git")
        self.repo = os.path.join(self.tmp, "repo")
        subprocess.run(["git", "init", "-q", "--bare", self.remote], check=True)
        subprocess.run(["git", "init", "-q", "-b", "main", self.repo], check=True)
        for k, v in (("user.name", "t"), ("user.email", "t@example.com"), ("core.hooksPath", HOOKS),
                     ("commit.gpgsign", "false")):
            self.git("config", k, v)
        self.git("remote", "add", "origin", self.remote)
        self.commit("README.md", "tool\n")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def git(self, *args, check=True):
        return subprocess.run(["git", "-C", self.repo, *args], check=check, capture_output=True, text=True)

    def commit(self, path, text):
        full = os.path.join(self.repo, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w") as f:
            f.write(text)
        self.git("add", "-f", path)
        self.git("commit", "-q", "-m", f"add {path}")

    def push(self, *refs):
        return self.git("push", "origin", *refs, check=False)

    def test_main_with_tool_files_passes(self):
        self.assertEqual(self.push("main").returncode, 0)
        self.commit("kit/x.py", "x\n")
        self.commit(".env.example", "KEY=\n")
        self.commit("_sandbox/.gitkeep", "")
        self.assertEqual(self.push("main").returncode, 0)

    def test_local_branch_is_blocked(self):
        self.git("switch", "-q", "-c", "local")
        r = self.push("local")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("local-only branch", r.stderr)

    def test_channel_data_is_blocked(self):
        self.assertEqual(self.push("main").returncode, 0)
        self.commit("accounts/x/ACCOUNT.md", "Niche: x\n")
        r = self.push("main")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("accounts/x/ACCOUNT.md", r.stderr)

    def test_data_on_a_new_branch_is_blocked(self):
        self.git("config", "shorts.pushBranches", "main feat/x")
        self.assertEqual(self.push("main").returncode, 0)
        self.git("switch", "-q", "-c", "feat/x")
        self.commit("sponsors/brand/SPONSOR.md", "x\n")
        r = self.push("feat/x")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("sponsors/brand/SPONSOR.md", r.stderr)

    def test_env_is_blocked(self):
        self.commit(".env", "SECRET=1\n")
        r = self.push("main")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn(".env", r.stderr)

    def test_allow_list_lets_a_feature_branch_through(self):
        self.git("config", "shorts.pushBranches", "main feat/x")
        self.git("switch", "-q", "-c", "feat/x")
        self.commit("kit/y.py", "y\n")
        self.assertEqual(self.push("feat/x").returncode, 0)

    def test_deleting_a_branch_passes(self):
        self.git("config", "shorts.pushBranches", "main feat/x")
        self.git("switch", "-q", "-c", "feat/x")
        self.assertEqual(self.push("feat/x").returncode, 0)
        self.git("config", "shorts.pushBranches", "main")
        self.assertEqual(self.push("--delete", "feat/x").returncode, 0)


if __name__ == "__main__":
    unittest.main()
