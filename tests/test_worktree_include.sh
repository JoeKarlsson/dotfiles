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
printf 'secrets/*.env\nsecrets/.gitignore\n.claude/settings.local.json\n' > .worktreeinclude
git add .gitignore .worktreeinclude && git commit -qm init
mkdir -p secrets .claude && echo token=abc > secrets/ha.env && echo '*' > secrets/.gitignore && echo noise > scratch.log && echo '{}' > .claude/settings.local.json

git worktree add -q .claude/worktrees/one -b one 2>/dev/null
check "a listed .gitignore is copied, since git won't read a linked one" \
    "$(test -f .claude/worktrees/one/secrets/.gitignore && ! test -L .claude/worktrees/one/secrets/.gitignore && echo copy)" "copy"
check "listed secret readable in the new worktree" "$(cat .claude/worktrees/one/secrets/ha.env 2>/dev/null)" "token=abc"
check "it is a relative link to the main checkout's file" "$(readlink .claude/worktrees/one/secrets/ha.env)" "../../../../secrets/ha.env"
echo token=restored >> secrets/ha.env
check "a secret added in the main checkout later shows in the worktree" "$(tail -1 .claude/worktrees/one/secrets/ha.env)" "token=restored"
check "settings.local.json left to Claude Code, which reads the main checkout's" \
    "$(test -e .claude/worktrees/one/.claude/settings.local.json && echo yes || echo no)" "no"
check "ignored file not in .worktreeinclude left out" "$(test -e .claude/worktrees/one/scratch.log && echo yes || echo no)" "no"
git worktree add -q .claude/worktrees/two -b two 2>/dev/null
check "a second worktree doesn't pick up files from the first" "$(find .claude/worktrees/two -name ha.env | wc -l | tr -d ' ')" "1"
check "an ordinary branch checkout copies nothing" "$(git -C .claude/worktrees/one checkout -q -b three 2>&1)" ""
rm .worktreeinclude
git worktree add -q .claude/worktrees/four -b four 2>/dev/null
check "a repo without .worktreeinclude is left alone" "$(test -e .claude/worktrees/four/secrets && echo yes || echo no)" "no"
check "no package.json, no node_modules" "$(test -e .claude/worktrees/four/node_modules && echo yes || echo no)" "no"

# node_modules: a real folder, one relative link per package, caches left out
printf 'node_modules/\n' >> .gitignore && echo '{}' > package.json && git add .gitignore package.json && git commit -qm pkg
mkdir -p node_modules/astro node_modules/@scope/pkg node_modules/.bin node_modules/.cache node_modules/.astro
echo 1 > node_modules/astro/index.js
git worktree add -q .claude/worktrees/five -b five 2>/dev/null
NM=.claude/worktrees/five/node_modules
check "node_modules is a real folder, not one link" "$(test -d $NM && ! test -L $NM && echo yes || echo no)" "yes"
check "a package resolves through its link" "$(cat $NM/astro/index.js 2>/dev/null)" "1"
check "scoped packages and .bin are linked" "$(ls -A $NM | sort | tr '\n' ' ')" ".bin @scope astro "
check "links are relative" "$(readlink $NM/astro)" "../../../../node_modules/astro"
# a package.json below the root (dotfiles' claude-mods/global) gets its own node_modules
mkdir -p mods/global/node_modules/typescript && echo '{}' > mods/global/package.json && git add mods/global/package.json && git commit -qm nested
echo 2 > mods/global/node_modules/typescript/tsc.js
git worktree add -q .claude/worktrees/seven -b seven 2>/dev/null
check "a nested package's modules resolve through its link" "$(cat .claude/worktrees/seven/mods/global/node_modules/typescript/tsc.js 2>/dev/null)" "2"
check "the root node_modules is still linked beside it" "$(cat .claude/worktrees/seven/node_modules/astro/index.js 2>/dev/null)" "1"
git worktree add -q --no-checkout .claude/worktrees/six -b six 2>/dev/null
check "a no-checkout worktree gets nothing" "$(test -e .claude/worktrees/six/node_modules && echo yes || echo no)" "no"
# made from elsewhere with -C, and through a symlink to the repo: git reports the main checkout's path
# differently inside the hook (a stray /./, the link's path), and the .claude/worktrees check must still match
(cd / && git -C "$T/main" worktree add -q .claude/worktrees/seven -b seven 2>/dev/null)
check "a worktree added with -C from elsewhere gets node_modules" "$(cat .claude/worktrees/seven/node_modules/astro/index.js 2>/dev/null)" "1"
ln -s "$T/main" "$T/main-link"
(cd / && git -C "$T/main-link" worktree add -q .claude/worktrees/eight -b eight 2>/dev/null)
check "a worktree added through a symlinked path gets node_modules" "$(cat .claude/worktrees/eight/node_modules/astro/index.js 2>/dev/null)" "1"
# deploy.sh-style temporary copy outside .claude/worktrees links its own node_modules
git worktree add -q --detach "$T/build" 2>/dev/null
check "a script's temporary worktree is left to the script" "$(test -e "$T/build/node_modules" && echo yes || echo no)" "no"
echo "$fails failed"; exit $((fails > 0))
