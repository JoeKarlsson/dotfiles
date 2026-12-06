#!/bin/bash
# The claude-private sync (claude-mods/global/hooks/private-sync.ts, SYNC_SCRIPT) commits files
# left alone for 10+ minutes and leaves ones changed more recently, which another session may
# still be editing, for a later sync. Runs the script exactly as the hook builds it.
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

SCRIPT=$(node -e '
const s = require("fs").readFileSync(process.argv[1], "utf8")
const m = s.match(/export const SYNC_SCRIPT = (`[\s\S]*?\n`)/)
const STATUS = ".git/claude-sync-status"
process.stdout.write(eval(m[1]))
' "$HERE/claude-mods/global/hooks/private-sync.ts")

git init -q --bare "$TMP/origin.git"
git clone -q "$TMP/origin.git" "$TMP/repo" 2>/dev/null
cd "$TMP/repo"
git -c user.name=t -c user.email=t@t commit -q --allow-empty -m init
git push -q -u origin HEAD 2>/dev/null
echo old > settled.md
touch -t 202601010000 settled.md
echo new > being-edited.md

GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t sh -c "$SCRIPT" sync "$TMP/repo"

fail=0
committed=$(git show --name-only --format= HEAD)
[ "$committed" = "settled.md" ] || { echo "FAIL: expected only settled.md committed, got: $committed"; fail=1; }
[ "$(git status --porcelain)" = "?? being-edited.md" ] || { echo "FAIL: being-edited.md should stay uncommitted: $(git status --porcelain)"; fail=1; }
grep -q " ok$" .git/claude-sync-status || { echo "FAIL: status: $(cat .git/claude-sync-status)"; fail=1; }
[ "$fail" = 0 ] && echo "PASS: private sync commits settled files and leaves ones edited in the last 10 min"
exit "$fail"
