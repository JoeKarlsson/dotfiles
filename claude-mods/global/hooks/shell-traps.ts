import type { On } from 'claude-code'

// Two shell traps that each cost a round on 2026-12-05.
//
// pgrep -f / pkill -f match the full command line of every process, including the
// shell running them: Claude's zsh wrapper, a `bash -c '…'` or an `ssh host '…'`
// carries the pattern in its own arguments. A `while pgrep -f "services/wazuh"`
// wait loop on prxbox1 never ended, and pkill -f would kill its own shell. A
// bracketed first character (`[s]ervices/wazuh`) still matches the target but not
// the literal text in the command line.
const PGREP = /\bp(?:grep|kill)((?:\s+-[A-Za-z]+)+)\s+(?:'([^']*)'|"([^"]*)"|([^\s;|&'"]+))/g

export function selfMatchingPgrep(command: string): string | undefined {
  for (const m of command.matchAll(PGREP)) {
    const pattern = m[2] ?? m[3] ?? m[4] ?? ''
    if (/f/.test(m[1] ?? '') && !pattern.includes('[')) return pattern
  }
  return undefined
}

// `tr … </dev/urandom | head -c 20` under `set -o pipefail`: head exits once it
// has its bytes, tr dies of SIGPIPE (exit 141), and pipefail plus `set -e` ends
// the script without a word. The iDRAC user script did that before printing
// anything. `openssl rand` writes a fixed amount and exits on its own.
const PIPEFAIL = /^\s*set\s+(?:-[A-Za-z]*o\s+pipefail|-o\s+pipefail|-[A-Za-z]*\s+-o\s+pipefail)/m
const URANDOM_HEAD = /\/dev\/urandom[^\n]*\|\s*head\b/

export function urandomUnderPipefail(content: string): boolean {
  if (!PIPEFAIL.test(content)) return false
  // Comment lines that name the trap (as the fixed script does) are fine.
  return content.split('\n').some(line => !line.trimStart().startsWith('#') && URANDOM_HEAD.test(line))
}

export function registerShellTraps(on: On) {
  on('tool.call', { tool: 'Bash' }, async (_$, e, next) => {
    const pattern = selfMatchingPgrep(e.command)
    if (pattern === undefined) return next(e)
    return {
      deny:
        `pgrep/pkill -f '${pattern}' also matches the shell running it (Claude's wrapper, bash -c and ssh ` +
        `carry the pattern in their own command line), so a wait loop never ends and pkill kills its own shell. ` +
        `Bracket the first character: '[${pattern.slice(0, 1)}]${pattern.slice(1)}'.`,
    }
  })
  on('tool.call', { tool: ['Write', 'Edit'] }, async ($, e, next) => {
    const added = e.tool === 'Write' ? e.content : e.new_string
    if (!URANDOM_HEAD.test(added)) return next(e)
    // Only now read the file (for its `set -o pipefail`): other edits never call $.
    const after = e.tool === 'Write' ? e.content
      : ((await $.fs.exists(e.file_path)) ? await $.fs.read(e.file_path) : '').replace(e.old_string, e.new_string)
    if (!urandomUnderPipefail(after)) return next(e)
    return {
      deny:
        `${e.file_path} reads /dev/urandom through head under pipefail: head exits early, the reader dies of ` +
        `SIGPIPE (141) and set -e ends the script silently. Use openssl rand, e.g. ` +
        `$(openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | cut -c1-20).`,
    }
  })
}
