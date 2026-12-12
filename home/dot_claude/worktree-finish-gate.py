#!/usr/bin/env python3
"""Stop hook: no turn ends while a worktree this session made holds uncommitted or unpushed work.

Joe, 2026-12-11: "I want all my work in a work tree to be finished ... I just want it where it's
supposed to be at the end of a session." Sessions ended with work only on this Mac, nobody knew
what it was, and every later session called it someone else's: 29 worktrees held such work that
day. A rule to finish was skipped; this blocks the stop instead, once per stop (stop_hook_active
lets the second one through, so a session waiting on Joe can still end its turn and say why).

A worktree is this session's if it is the session's working directory (a session started with
`claude --worktree` gets it before its transcript exists), or git created it after the transcript
was, and no other live session holds its lock. worktree-hygiene.sh removes it once its work is on a remote.
"""
import json
import os
import subprocess
import sys
from pathlib import Path


def git(*args, cwd):
    r = subprocess.run(["git", "--no-optional-locks", "-C", str(cwd), *args], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def repos():
    listed = os.environ.get("WORKTREE_HYGIENE_REPOS")
    home = Path.home()
    paths = [Path(p) for p in listed.split()] if listed else [
        home / "claude-skills", home / "dotfiles", *home.glob("Documents/dev/*/*")]
    return [p for p in paths if (p / ".git/worktrees").is_dir()]


def ancestors():
    pids, pid = set(), os.getpid()
    while pid > 1:
        pids.add(pid)
        out = subprocess.run(["ps", "-o", "ppid=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
        pid = int(out) if out.isdigit() else 1
    return pids


def held_by_another_session(lock, mine):
    if "(pid " not in lock:
        return False
    pid = int(lock.split("(pid ", 1)[1].split()[0])
    try:
        os.kill(pid, 0)
    except OSError:
        return False
    return pid not in mine


def unfinished(started, cwd):
    mine = ancestors()
    for repo in repos():
        listing = git("worktree", "list", "--porcelain", cwd=repo) or ""
        for block in listing.strip().split("\n\n")[1:]:
            fields = dict((line.split(" ", 1) + [""])[:2] for line in block.splitlines())
            wt = Path(fields.get("worktree", ""))
            admin = repo / ".git/worktrees" / wt.name
            # The session's own launch worktree (`claude --worktree`) predates its transcript
            launched_here = cwd is not None and (cwd == wt.resolve() or wt.resolve() in cwd.parents)
            if not wt.is_dir() or not admin.is_dir() or (admin.stat().st_birthtime < started and not launched_here):
                continue
            if held_by_another_session(fields.get("locked", ""), mine):
                continue
            status = git("status", "--porcelain", cwd=wt)
            ahead = git("rev-list", "--count", "HEAD", "--not", "--remotes", cwd=wt)
            if status is None or ahead is None:
                yield f"{wt} (git can't read it)"
                continue
            dirty, unpushed = len(status.splitlines()), int(ahead)
            if dirty or unpushed:
                yield f"{wt} ({dirty} uncommitted, {unpushed} unpushed)"


def main():
    event = json.load(sys.stdin)
    transcript = Path(event.get("transcript_path") or "")
    if event.get("stop_hook_active") or not transcript.is_file():
        return
    cwd = Path(event["cwd"]).resolve() if event.get("cwd") else None
    left = list(unfinished(transcript.stat().st_birthtime, cwd))
    if left:
        print(json.dumps({"decision": "block", "reason": (
            "Unfinished work in worktrees this session made: " + "; ".join(left) + ". Finish it before "
            "stopping: commit, push it where it belongs (Joe's own repos: main; anyone else's: a branch "
            "and a draft PR), then remove the worktree. If it must stay (waiting on Joe, an embargo), "
            "say so in your reply.")}))


if __name__ == "__main__":
    main()
