#!/usr/bin/env bash
# Tests home/dot_config/git/hooks/executable_no-absolute-symlinks in a throwaway repo.
set -uo pipefail
HOOK="$(cd "$(dirname "$0")/.." && pwd)/home/dot_config/git/hooks/executable_no-absolute-symlinks"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
# pre-commit runs this with GIT_DIR and GIT_INDEX_FILE set; without this, the adds and
# the commit below land in dotfiles itself (2026-12-07: a "base" commit did).
unset $(git rev-parse --local-env-vars)
fails=0
check() { # name, expected exit of the hook on what's staged now
    local name=$1 want=$2 got
    (cd "$T/r" && sh "$HOOK" >/dev/null 2>&1); got=$?
    if [[ $got == "$want" ]]; then echo "  PASS  $name"; else echo "  FAIL  $name (exit $got, want $want)"; fails=$((fails + 1)); fi
}
git init -q "$T/r" && cd "$T/r" || exit 1
echo x > file && git add file;                     check "a plain file passes" 0
ln -s file rel && git add rel;                     check "a relative symlink passes" 0
ln -s /etc/hosts abs && git add abs;               check "an absolute symlink is refused" 1
git rm -q --cached abs;                            check "unstaging it passes again" 0
ln -s "$T/r/abs" loop && git add loop;             check "a self-loop (worktree link) is refused" 1
git rm -q --cached loop
git -c commit.gpgsign=false -c user.name=t -c user.email=t@t commit -q --no-verify -m base
rm file && ln -s /etc/hosts file && git add file;  check "a committed file turned absolute symlink is refused" 1
git reset -q file
ln -s '~/x' "tilde path" && git add "tilde path";  check "a ~ symlink with a space in its name is refused" 1
echo "$fails failed"; exit $((fails > 0))
