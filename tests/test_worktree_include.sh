#!/usr/bin/env bash
# Tests home/dot_config/git/hooks/executable_worktree-include as a config hook in a
# throwaway repo, with the real ~/.gitconfig shut out.
set -uo pipefail
# The pre-commit runs this with GIT_DIR/GIT_INDEX_FILE set; left in place, they aim every
# git call below at the repo being committed (2026-12-03: a stray commit and branches).
unset $(git rev-parse --local-env-vars)
HOOK="$(cd "$(dirname "$0")/.." && pwd)/home/dot_config/git/hooks/executable_worktree-include"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export GIT_CONFIG_GLOBAL="$T/gitconfig" GIT_CONFIG_NOSYSTEM=1
git config --global hook.wi.command "bash $HOOK"
git config --global hook.wi.event post-checkout
git config --global user.name t; git config --global user.email t@t; git config --global commit.gpgsign false
fails=0
check() { if [[ "$2" == "$3" ]]; then echo "  PASS  $1"; else echo "  FAIL  $1 (got [$2], want [$3])"; fails=$((fails + 1)); fi; }

git init -q -b main "$T/main" && cd "$T/main" || exit 1
printf 'secrets/\nscratch.log\n.claude/worktrees/\n' > .gitignore
printf 'secrets/*.env\n' > .worktreeinclude
git add .gitignore .worktreeinclude && git commit -qm init
mkdir -p secrets && echo token=abc > secrets/ha.env && echo noise > scratch.log

git worktree add -q .claude/worktrees/one -b one 2>/dev/null
check "listed secret copied into the new worktree" "$(cat .claude/worktrees/one/secrets/ha.env 2>/dev/null)" "token=abc"
check "ignored file not in .worktreeinclude left out" "$(test -e .claude/worktrees/one/scratch.log && echo yes || echo no)" "no"
git worktree add -q .claude/worktrees/two -b two 2>/dev/null
check "a second worktree doesn't pick up files from the first" "$(find .claude/worktrees/two -name ha.env | wc -l | tr -d ' ')" "1"
check "an ordinary branch checkout copies nothing" "$(git -C .claude/worktrees/one checkout -q -b three 2>&1)" ""
rm .worktreeinclude
git worktree add -q .claude/worktrees/four -b four 2>/dev/null
check "a repo without .worktreeinclude is left alone" "$(test -e .claude/worktrees/four/secrets && echo yes || echo no)" "no"
echo "$fails failed"; exit $((fails > 0))
