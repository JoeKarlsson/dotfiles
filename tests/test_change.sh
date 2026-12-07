#!/usr/bin/env bash
# Tests bin/change in a throwaway clone of a throwaway remote.
set -uo pipefail
# The pre-commit runs this with GIT_DIR/GIT_INDEX_FILE set; left in place, they aim every
# git call below at the repo being committed.
unset $(git rev-parse --local-env-vars)
SCRIPT="$(cd "$(dirname "$0")/.." && pwd)/bin/change"
# Resolved: git reports macOS's /var/folders as /private/var/folders
T=$(cd "$(mktemp -d)" && pwd -P); trap 'rm -rf "$T"' EXIT
export GIT_CONFIG_GLOBAL="$T/gitconfig" GIT_CONFIG_NOSYSTEM=1
git config --global user.name t; git config --global user.email t@t; git config --global commit.gpgsign false
git config --global init.defaultBranch main
fails=0
check() { if [[ "$2" == "$3" ]]; then echo "  PASS  $1"; else echo "  FAIL  $1 (got [$2], want [$3])"; fails=$((fails + 1)); fi; }

git init -q --bare "$T/remote.git"
git clone -q "$T/remote.git" "$T/dot" 2>/dev/null
mkdir -p "$T/dot/bin" && cp "$SCRIPT" "$T/dot/bin/change"
printf '.claude/worktrees/\n' > "$T/dot/.gitignore"
git -C "$T/dot" add . && git -C "$T/dot" commit -qm init && git -C "$T/dot" push -q origin main
C="$T/dot/bin/change"

wt=$(bash "$C" start one)
check "start prints the new worktree" "$wt" "$T/dot/.claude/worktrees/one"
echo x > "$wt/a.txt"
bash "$C" finish one >/dev/null 2>&1
check "finish refuses with uncommitted changes" "$?" "1"
check "and keeps the worktree" "$(test -d "$wt" && echo yes)" "yes"

git -C "$wt" add a.txt && git -C "$wt" commit -qm "add a"
bash "$C" finish one >/dev/null
check "finish pushes the commit to main" "$(git -C "$T/remote.git" log -1 --format=%s main)" "add a"
check "and removes the worktree" "$(test -d "$wt" && echo yes || echo no)" "no"
check "and the branch" "$(git -C "$T/dot" branch --list one)" ""

wt=$(bash "$C" start two)
echo y > "$wt/b.txt"; git -C "$wt" add b.txt; git -C "$wt" commit -qm "add b"
mv "$T/remote.git" "$T/gone.git"
bash "$C" finish two >/dev/null 2>&1
check "a failed push exits non-zero" "$?" "128"
check "and keeps the worktree with its commit" "$(git -C "$wt" log -1 --format=%s 2>/dev/null)" "add b"
mv "$T/gone.git" "$T/remote.git"

bash "$C" finish two >/dev/null 2>&1
wt=$(bash "$C" start three)
echo z > "$wt/c.txt"; git -C "$wt" add c.txt; git -C "$wt" commit -qm "add c"
bash "$wt/bin/change" finish three >/dev/null
check "the worktree's own copy finishes it too" "$(git -C "$T/remote.git" log -1 --format=%s main)" "add c"
check "and removes it" "$(test -d "$wt" && echo yes || echo no)" "no"

check "a bad name is refused" "$(bash "$C" start '../x' >/dev/null 2>&1; echo $?)" "2"

[[ $fails -eq 0 ]] && echo "All passed" || { echo "$fails failed"; exit 1; }
