#!/usr/bin/env bash
# Tests bin/refresh-age-key with throwaway age keys and a stub op that serves a chosen key.
# no-1password: the keys are throwaway test fixtures, deleted with the temp dir.
set -uo pipefail
SCRIPT="$(cd "$(dirname "$0")/.." && pwd)/bin/refresh-age-key"
command -v age-keygen >/dev/null || PATH="$PATH:/opt/homebrew/bin"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
fails=0
check() { if [[ "$2" == "$3" ]]; then echo "  PASS  $1"; else echo "  FAIL  $1 (got [$2], want [$3])"; fails=$((fails + 1)); fi; }

age-keygen -o "$T/old.txt" 2>/dev/null
age-keygen -o "$T/new.txt" 2>/dev/null
want=$(age-keygen -y "$T/new.txt")
mkdir -p "$T/bin" "$T/home/.config/chezmoi"
# Stub op: copies $SERVE to the --out-file path and logs the call.
cat > "$T/bin/op" <<'EOF'
#!/bin/bash
echo called >> "$T/op.log"
while [ $# -gt 0 ]; do [ "$1" = --out-file ] && cp "$SERVE" "$2" && echo "$2"; shift; done
EOF
chmod +x "$T/bin/op"
key="$T/home/.config/chezmoi/key.txt"
run() { HOME="$T/home" PATH="$T/bin:$PATH" T="$T" SERVE="$1" "$SCRIPT" "$want" >/dev/null 2>&1; echo $?; }

check "no key: exits 0" "$(run "$T/new.txt")" 0
check "no key: op not called" "$([ -e "$T/op.log" ] && echo called)" ""

cp "$T/old.txt" "$key"
check "stale key, 1Password has a wrong one: fails" "$(run "$T/old.txt")" 1
check "stale key kept" "$(age-keygen -y "$key")" "$(age-keygen -y "$T/old.txt")"
check "no .new left behind" "$([ -e "$key.new" ] && echo left)" ""

check "stale key: nothing on stdout" "$(HOME="$T/home" PATH="$T/bin:$PATH" T="$T" SERVE="$T/new.txt" "$SCRIPT" "$want" 2>/dev/null)" ""
cp "$T/old.txt" "$key"
check "stale key: exits 0" "$(run "$T/new.txt")" 0
check "stale key replaced" "$(age-keygen -y "$key")" "$want"

rm -f "$T/op.log"
check "current key: exits 0" "$(run "$T/old.txt")" 0
check "current key: op not called" "$([ -e "$T/op.log" ] && echo called)" ""

[[ $fails == 0 ]] && echo "refresh-age-key: all passed" || { echo "refresh-age-key: $fails failed"; exit 1; }
