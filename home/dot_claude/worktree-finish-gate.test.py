"""worktree-finish-gate.py blocks a turn from ending while a worktree this session made holds
uncommitted or unpushed work. Run: python3 worktree-finish-gate.test.py"""
import json
import os
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

GATE = Path(__file__).with_name("worktree-finish-gate.py")


def git(*args, cwd):
    subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True)


class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        origin = self.tmp / "a.git"
        git("init", "-q", "--bare", "-b", "main", str(origin), cwd=self.tmp)
        self.repo = self.tmp / "a"
        git("clone", "-q", str(origin), str(self.repo), cwd=self.tmp)
        git("commit", "-q", "--allow-empty", "-m", "init", cwd=self.repo)
        git("push", "-q", "origin", "main", cwd=self.repo)
        self.transcript = self.tmp / "session.jsonl"
        self.transcript.write_text("")
        time.sleep(1.1)  # the worktree must be born after the session started
        self.wt = self.repo / ".claude/worktrees/task"
        git("worktree", "add", "-q", str(self.wt), "-b", "task", cwd=self.repo)

    def tearDown(self):
        subprocess.run(["rm", "-rf", str(self.tmp)])

    def gate(self, active=False, cwd=None):
        event = {"transcript_path": str(self.transcript), "stop_hook_active": active}
        if cwd:
            event["cwd"] = str(cwd)
        r = subprocess.run(["python3", str(GATE)], capture_output=True, text=True, input=json.dumps(event),
                           env={**os.environ, "WORKTREE_HYGIENE_REPOS": str(self.repo)})
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout) if r.stdout.strip() else None

    def test_blocks_on_an_unpushed_commit(self):
        git("commit", "-q", "--allow-empty", "-m", "work", cwd=self.wt)
        out = self.gate()
        self.assertEqual(out["decision"], "block")
        self.assertIn("1 unpushed", out["reason"])

    def test_blocks_on_uncommitted_changes(self):
        (self.wt / "draft.txt").write_text("x")
        self.assertIn("1 uncommitted", self.gate()["reason"])

    def test_passes_once_the_work_is_pushed(self):
        git("commit", "-q", "--allow-empty", "-m", "work", cwd=self.wt)
        git("push", "-q", "origin", "task", cwd=self.wt)
        self.assertIsNone(self.gate())

    def test_lets_the_second_stop_through(self):
        git("commit", "-q", "--allow-empty", "-m", "work", cwd=self.wt)
        self.assertIsNone(self.gate(active=True))

    def test_ignores_a_worktree_from_before_the_session(self):
        git("commit", "-q", "--allow-empty", "-m", "work", cwd=self.wt)
        self.transcript.unlink()
        time.sleep(1.1)
        self.transcript.write_text("")
        self.assertIsNone(self.gate())

    def test_checks_the_worktree_the_session_was_started_in(self):
        # `claude --worktree` makes the worktree before the transcript exists (pearl-site, 2026-12-11)
        git("commit", "-q", "--allow-empty", "-m", "work", cwd=self.wt)
        self.transcript.unlink()
        time.sleep(1.1)
        self.transcript.write_text("")
        self.assertEqual(self.gate(cwd=self.wt)["decision"], "block")


if __name__ == "__main__":
    unittest.main()
