#!/usr/bin/env bash
# SessionStart and SessionEnd hook: tidy the Claude worktrees in .claude/worktrees/.
# At session end it does the same tidy and prints nothing (no one reads it then).
#
# One worktree per concurrent session (global CLAUDE.md rule) means they pile up:
# a session that crashed, or exited with "keep", leaves its worktree, its branch
# and its copied credentials (.worktreeinclude) behind. On every session start:
#   - skip a worktree whose owning session is still running (the lock Claude
#     Code writes names its pid)
#   - REMOVE one that is clean, has no commits missing from origin's default
#     branch, and was last touched over IDLE_MIN minutes ago (default 60): nothing
#     in it can be lost, and the hour only guards a worktree a session is still
#     setting up
#   - REPORT one older than STALE_DAYS that still holds uncommitted changes or
#     unpushed commits, so a person decides
#   - git worktree prune (drops records of worktree dirs already deleted)
# Never fetches (must stay fast) and never touches the main checkout. Silent
# unless it did or found something.
set -uo pipefail

# Hooks pass their event as JSON on stdin; a hand run has a terminal there.
event=""; [[ -t 0 ]] || event=$(sed -n 's/.*"hook_event_name" *: *"\([A-Za-z]*\)".*/\1/p')

# --no-optional-locks: its `git status` must not take index.lock under a live session (2026-12-04)
G() { /usr/bin/git --no-optional-locks -C "$1" "${@:2}"; }
STALE_DAYS="${WORKTREE_STALE_DAYS:-7}"
IDLE_MIN="${WORKTREE_IDLE_MIN:-60}"
now=$(date +%s)
removed=() report=()

# Every repo of Joe's, not only this session's project: sessions mostly start in ~/Documents/dev/joe,
# which isn't a repo, so sweeping only the project left 65 finished worktrees by 2026-12-11.
project=$(git -C "${CLAUDE_PROJECT_DIR:-.}" rev-parse --show-toplevel 2>/dev/null)
repos=()
for r in $project ${WORKTREE_HYGIENE_REPOS:-"$HOME/claude-skills" "$HOME/dotfiles" "$HOME"/Documents/dev/*/*}; do
    [[ -d "$r/.claude/worktrees" && " ${repos[*]-} " != *" $r "* ]] && repos+=("$r")
done

sweep() {
ROOT=$(G "$1" rev-parse --show-toplevel 2>/dev/null) || return 0   # git reports real paths: /var is /private/var
base=$(G "$ROOT" symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)
repo_name=${ROOT##*/}
while IFS= read -r line; do
    case "$line" in
        "worktree "*) wt=${line#worktree }; branch=""; lock="" ;;
        "branch "*) branch=${line#branch refs/heads/} ;;
        "locked"*) lock=${line#locked}; lock=${lock# } ;;
        "")
            [[ "${wt:-}" == "$ROOT/.claude/worktrees/"* && -d "${wt:-}" ]] || { wt=""; continue; }
            name=${wt##*/}
            # live session? its lock reads "claude session <name> (pid N start ...)"
            pid=$(sed -nE 's/.*\(pid ([0-9]+) .*/\1/p' <<< "$lock")
            if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then wt=""; continue; fi
            dirty=$(G "$wt" status --porcelain 2>/dev/null | wc -l | tr -d ' ')
            ahead=0
            [[ -n "$branch" ]] && ahead=$(G "$wt" rev-list --count "$base..HEAD" 2>/dev/null || echo 0)
            # Last activity: the worktree's own reflog (commits, checkouts, resets)
            # or a change to its top-level entries. Not the index: `git status`
            # above refreshes it.
            admin=$(sed -n 's/^gitdir: //p' "$wt/.git" 2>/dev/null)
            touched=$(stat -f %m "$wt" 2>/dev/null || echo "$now")
            reflog=$(stat -f %m "$admin/logs/HEAD" 2>/dev/null || echo 0)
            (( reflog > touched )) && touched=$reflog
            age_days=$(( (now - touched) / 86400 ))
            if [[ "$dirty" == 0 && "$ahead" == 0 ]] && (( now - touched > IDLE_MIN * 60 )); then
                [[ -n "$lock" ]] && G "$ROOT" worktree unlock "$wt" 2>/dev/null
                if G "$ROOT" worktree remove "$wt" 2>/dev/null; then
                    [[ -n "$branch" ]] && G "$ROOT" branch -q -d "$branch" 2>/dev/null
                    removed+=("$repo_name/$name")
                fi
            elif (( age_days >= STALE_DAYS )); then
                report+=("$repo_name/$name (${age_days}d old: ${dirty} uncommitted, ${ahead} unpushed commits)")
            fi
            wt="" ;;
    esac
done < <(G "$ROOT" worktree list --porcelain 2>/dev/null; echo)
G "$ROOT" worktree prune 2>/dev/null
}
for r in "${repos[@]+"${repos[@]}"}"; do sweep "$r"; done

(( ${#removed[@]} + ${#report[@]} )) && [[ "$event" != SessionEnd ]] || exit 0
msg=""
(( ${#removed[@]} )) && msg+="Removed ${#removed[@]} finished worktree(s): ${removed[*]}. "
(( ${#report[@]} )) && msg+="Stale worktrees with unfinished work in <repo>/.claude/worktrees/: $(IFS='; '; echo "${report[*]}"). Ask Joe before removing (git worktree remove <path>)."
python3 -c 'import json,sys; m=sys.argv[1]; print(json.dumps({"systemMessage": "worktree-hygiene: " + m, "hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": m}}))' "$msg"
