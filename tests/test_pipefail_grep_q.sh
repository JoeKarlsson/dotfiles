#!/usr/bin/env bash
# Tests home/dot_config/git/hooks/executable_pipefail-grep-q in a throwaway repo.
set -uo pipefail
HOOK="$(cd "$(dirname "$0")/.." && pwd)/home/dot_config/git/hooks/executable_pipefail-grep-q"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
# pre-commit runs this with GIT_DIR and GIT_INDEX_FILE set; without this the test writes into dotfiles.
unset $(git rev-parse --local-env-vars)
fails=0
check() { # name, expected exit of the hook on what's staged now
    local name=$1 want=$2 got
    (cd "$T/r" && ${HOOK_BASH:-bash} "$HOOK" >/dev/null 2>&1); got=$?
    if [[ $got == "$want" ]]; then echo "  PASS  $name"; else echo "  FAIL  $name (exit $got, want $want)"; fails=$((fails + 1)); fi
}
stage() { # path, lines...
    local path=$1; shift
    mkdir -p "$(dirname "$T/r/$path")"; printf '%s\n' "$@" > "$T/r/$path"; git -C "$T/r" add "$path"
}
git init -q "$T/r" || exit 1

stage a.sh 'set -euo pipefail' 'if git diff --name-only | grep -qE "^x"; then :; fi'
check "a piped grep -qE under pipefail is refused" 1
stage a.sh 'set -euo pipefail' 'if grep -qE "^x" <<<"$(git diff --name-only)"; then :; fi'
check "the here-string form passes" 0
stage a.sh 'set -euo pipefail' 'printf "%s\n" "$x" | grep -iq --fixed-strings y && echo hit'
check "flags after other flags are caught" 1
stage a.sh 'set -euo pipefail' 'ps aux | grep -q sshd  # pipe-grep-ok: a few hundred lines'
check "a marked tiny producer passes" 0
stage a.sh 'set -euo pipefail' 'test -f x || grep -q y z' '# docs: run cmd | grep -q x' 'cmd | grep -c x'
check "|| grep, comments and grep -c pass" 0
stage a.sh 'set -eu' 'cmd | grep -q x'
check "a script without pipefail passes" 0
stage hooks/pre-commit '#!/usr/bin/env bash' 'set -o pipefail' 'cmd | grep --quiet x'
check "a shebang script without .sh is checked" 1
git -C "$T/r" rm -q --cached hooks/pre-commit a.sh
stage notes.md 'set -o pipefail' 'cmd | grep -q x'
check "Markdown is ignored" 0
git -C "$T/r" rm -q --cached notes.md
stage old.sh 'set -euo pipefail' 'cmd | grep -q x'
git -C "$T/r" -c commit.gpgsign=false -c user.name=t -c user.email=t@t commit -q --no-verify -m base
stage old.sh 'set -euo pipefail' 'cmd | grep -q x' 'echo new line'
check "an old line stays allowed when the file changes" 0
echo "$fails failed"; exit $((fails > 0))
