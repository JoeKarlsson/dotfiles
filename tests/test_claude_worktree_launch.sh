#!/usr/bin/env bash
# Tests the `claude` function in home/dot_zshrc: a session started in a repo's main checkout
# gets `-w` once the repo is trusted; untrusted repos, worktrees, other folders, subcommands,
# -p and resume pass through untouched.
set -uo pipefail
unset $(git rev-parse --local-env-vars)   # the pre-commit runs this with GIT_DIR set
ZSHRC="$(cd "$(dirname "$0")/.." && pwd)/home/dot_zshrc"
fn=$(sed -n '/^claude() {$/,/^}$/p' "$ZSHRC")
[[ -n "$fn" ]] || { echo "FAIL: claude() not found in home/dot_zshrc"; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/bin" "$T/plain"
printf '#!/bin/sh\necho "$*"\n' > "$T/bin/claude"; chmod +x "$T/bin/claude"
git init -q -b main "$T/repo"
git -C "$T/repo" -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -q --allow-empty -m init
git -C "$T/repo" worktree add -q "$T/repo/.claude/worktrees/x" -b x 2>/dev/null
git init -q -b main "$T/untrusted"
mkdir -p "$T/config"
jq -n --arg p "$(git -C "$T/repo" rev-parse --show-toplevel)" '{projects: {($p): {hasTrustDialogAccepted: true}}}' > "$T/config/.claude.json"
fails=0
run() { (cd "$1" && shift && PATH="$T/bin:$PATH" CLAUDE_CONFIG_DIR="$T/config" zsh -fc "$fn"$'\n''claude "$@"' claude "$@"); }
check() { if [[ "$2" == "$3" ]]; then echo "  PASS  $1"; else echo "  FAIL  $1 (got [$2], want [$3])"; fails=$((fails + 1)); fi; }

check "main checkout: own worktree"            "$(run "$T/repo")" "-w"
check "main checkout with a prompt"            "$(run "$T/repo" 'fix the bug')" "-w fix the bug"
check "a subfolder of the main checkout"       "$(mkdir -p "$T/repo/sub" && run "$T/repo/sub")" "-w"
check "untrusted repo: no -w until trust"     "$(run "$T/untrusted" 2>/dev/null)" ""
check "already inside a worktree"              "$(run "$T/repo/.claude/worktrees/x")" ""
check "outside any repo"                       "$(run "$T/plain")" ""
check "headless -p passes through"             "$(run "$T/repo" -p hi)" "-p hi"
check "resume passes through"                  "$(run "$T/repo" --resume)" "--resume"
check "an explicit -w name is kept"            "$(run "$T/repo" -w mine)" "-w mine"
check "subcommands pass through"               "$(run "$T/repo" plugin test .)" "plugin test ."
echo "$fails failed"; exit $((fails > 0))
