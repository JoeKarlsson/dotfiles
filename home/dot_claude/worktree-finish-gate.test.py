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
        call = {"type": "tool_use", "name": "Bash", "input": {"command": f"git worktree add {self.wt} -b task"}}
        self.transcript.write_text(json.dumps({"message": {"role": "assistant", "content": [call]}}) + "\n")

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

    def test_a_subagent_is_judged_by_its_own_transcript(self):
        parent = self.tmp / "parent.jsonl"
        parent.write_text("")  # the parent session never ran the worktree command
        git("commit", "-q", "--allow-empty", "-m", "work", cwd=self.wt)
        event = {"transcript_path": str(parent), "agent_transcript_path": str(self.transcript), "stop_hook_active": False}
        r = subprocess.run(["python3", str(GATE)], capture_output=True, text=True, input=json.dumps(event),
                           env={**os.environ, "WORKTREE_HYGIENE_REPOS": str(self.repo)})
        self.assertEqual(json.loads(r.stdout)["decision"], "block")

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

    def test_ignores_another_sessions_worktree_made_meanwhile(self):
        # app-cdata-connect-agent, 2026-12-11: made by a parallel session, never named in this one
        other = self.repo / ".claude/worktrees/other"
        git("worktree", "add", "-q", str(other), "-b", "other", cwd=self.repo)
        git("commit", "-q", "--allow-empty", "-m", "theirs", cwd=other)
        # this session's own output lists it, which isn't owning it
        with self.transcript.open("a") as t:
            t.write(json.dumps({"message": {"role": "user", "content": [{"type": "tool_result", "content": str(other)}]}}) + "\n")
        self.assertIsNone(self.gate())

    def test_ignores_another_sessions_worktree_this_one_only_read(self):
        # app-cdata-connect-agent again, 2026-12-11: a pearl-site session ran `git -C <it> status` to see whose
        # it was, and the gate then told it to commit and push another session's half-done docs change
        other = self.repo / ".claude/worktrees/other"
        git("worktree", "add", "-q", str(other), "-b", "other", cwd=self.repo)
        git("commit", "-q", "--allow-empty", "-m", "theirs", cwd=other)
        call = {"type": "tool_use", "name": "Bash", "input": {"command": f"git -C {other} status -sb"}}
        with self.transcript.open("a") as t:
            t.write(json.dumps({"message": {"role": "assistant", "content": [call]}}) + "\n")
        self.assertIsNone(self.gate())

    def test_ignores_a_worktree_a_subagent_was_told_to_make(self):
        # 2026-12-11: a brief to a background agent spelled out `git worktree add <site-harden>`, and the
        # parent's stop was blocked on the agent's live worktree three times; the agent's own SubagentStop
        # judges that worktree
        other = self.repo / ".claude/worktrees/agent"
        brief = {"type": "tool_use", "name": "Agent", "input": {"prompt": f"run `git worktree add {other} -b agent`"}}
        with self.transcript.open("a") as t:
            t.write(json.dumps({"message": {"role": "assistant", "content": [brief]}}) + "\n")
        git("worktree", "add", "-q", str(other), "-b", "agent", cwd=self.repo)
        git("commit", "-q", "--allow-empty", "-m", "agent's", cwd=other)
        self.assertIsNone(self.gate())


if __name__ == "__main__":
    unittest.main()
