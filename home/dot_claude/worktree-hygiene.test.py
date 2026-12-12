"""worktree-hygiene.sh sweeps every repo of Joe's, not only the session's project.

Sessions usually start in ~/Documents/dev/joe, which isn't a repo, so the hook exited at once
and never looked at claude-skills, joekarlsson.com or pearl-site: 65 finished worktrees had piled
up by 2026-12-11. Run: python3 worktree-hygiene.test.py
"""
import os
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

HOOK = Path(__file__).with_name("worktree-hygiene.sh")


def git(*args, cwd):
    subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True)


def make_repo(parent, name):
    """A clone with origin/HEAD set and one finished worktree in .claude/worktrees/, idle 2 h."""
    origin = parent / f"{name}.git"
    git("init", "-q", "--bare", "-b", "main", str(origin), cwd=parent)
    repo = parent / name
    git("clone", "-q", str(origin), str(repo), cwd=parent)
    git("commit", "-q", "--allow-empty", "-m", "init", cwd=repo)
    git("push", "-q", "origin", "main", cwd=repo)
    git("remote", "set-head", "origin", "main", cwd=repo)
    wt = repo / ".claude/worktrees/finished"
    git("worktree", "add", "-q", str(wt), "-b", "finished", cwd=repo)
    old = time.time() - 7200
    for p in (wt, repo / ".git/worktrees/finished/logs/HEAD"):
        os.utime(p, (old, old))
    return wt


class SweepsEveryRepo(unittest.TestCase):
    def test_removes_finished_worktrees_outside_the_session_project(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "not-a-repo").mkdir()
            a, b = make_repo(tmp, "a"), make_repo(tmp, "b")
            env = {**os.environ, "CLAUDE_PROJECT_DIR": str(tmp / "not-a-repo"),
                   "WORKTREE_HYGIENE_REPOS": f"{tmp}/a {tmp}/b"}
            r = subprocess.run(["bash", str(HOOK)], input='{"hook_event_name":"SessionStart"}',
                               capture_output=True, text=True, env=env, cwd=tmp / "not-a-repo")
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertFalse(a.exists(), f"a's finished worktree is still there: {r.stdout}")
            self.assertFalse(b.exists(), f"b's finished worktree is still there: {r.stdout}")

    def test_keeps_one_with_uncommitted_work(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            wt = make_repo(tmp, "a")
            (wt / "draft.txt").write_text("unsaved")
            git("add", "draft.txt", cwd=wt)
            env = {**os.environ, "CLAUDE_PROJECT_DIR": str(tmp), "WORKTREE_HYGIENE_REPOS": f"{tmp}/a"}
            subprocess.run(["bash", str(HOOK)], input="{}", capture_output=True, text=True, env=env, cwd=tmp)
            self.assertTrue((wt / "draft.txt").exists())


if __name__ == "__main__":
    unittest.main()
