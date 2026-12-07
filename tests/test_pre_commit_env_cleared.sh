#!/usr/bin/env bash
# .githooks/pre-commit clears git's hook variables (GIT_DIR, GIT_INDEX_FILE) for every test it runs,
# so a test that builds a throwaway repo can't write into dotfiles, while the hook's own git calls
# still see the commit's staged files. Runs the hook's block as a throwaway repo's hook during
# `git commit --only` (git's temporary index) and checks what each side sees.
# Run with: bash tests/test_pre_commit_env_cleared.sh
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
unset $(git rev-parse --local-env-vars)   # pre-commit runs this test too
block=$(sed -n '/^# Git exports GIT_DIR and GIT_INDEX_FILE to hooks/,/^git()/p' "$ROOT/.githooks/pre-commit")
[[ -n "$block" ]] || { echo "FAIL: clearing block not found in .githooks/pre-commit"; exit 1; }
git init -q "$T/repo"
git -C "$T/repo" config user.name t; git -C "$T/repo" config user.email t@t; git -C "$T/repo" config commit.gpgsign false
{ echo '#!/usr/bin/env bash'; echo "$block"
  echo 'git diff --cached --name-only > "$OUT/staged"'
  echo 'env | grep -E "^GIT_(DIR|INDEX_FILE|WORK_TREE)=" | cut -d= -f1 | sort | tr "\n" " " > "$OUT/child"'
} > "$T/repo/.git/hooks/pre-commit"
chmod +x "$T/repo/.git/hooks/pre-commit"
: > "$T/repo/base"; git -C "$T/repo" add base; git -C "$T/repo" commit -qm base --no-verify
echo a > "$T/repo/a"; echo b > "$T/repo/b"; git -C "$T/repo" add a b
mkdir "$T/out"
OUT="$T/out" git -C "$T/repo" commit -qm "only a" --only -- a || { echo "FAIL: commit failed"; exit 1; }
fails=0
check() { if [[ "$2" == "$3" ]]; then echo "  PASS  $1"; else echo "  FAIL  $1: got [$2], want [$3]"; fails=$((fails + 1)); fi; }
check "a child sees none of git's hook variables" "$(cat "$T/out/child")" ""
check "the hook's own git sees only the files this commit takes" "$(cat "$T/out/staged")" "a"
echo "$fails failed"; exit $((fails > 0))
