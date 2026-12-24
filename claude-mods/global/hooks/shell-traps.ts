import type { On } from 'claude-code'

import { segments, words } from './shell'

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

// The bracket only hides the pattern's own text. On 2026-12-08 a wait loop on
// `pgrep -f "[a]uto-apply"` ran for an hour after its job ended: the same command
// also read /tmp/tofu-auto-apply-*.log, so the shell's command line still held
// "auto-apply" and matched.
export function bracketedTextElsewhere(command: string): string | undefined {
  for (const m of command.matchAll(PGREP)) {
    const pattern = m[2] ?? m[3] ?? m[4] ?? ''
    if (!/f/.test(m[1] ?? '') || !pattern.includes('[')) continue
    const plain = pattern.replace(/\[([^\]])\]/g, '$1')
    if (plain !== pattern && command.replace(m[0], '').includes(plain)) return pattern
  }
  return undefined
}

// A wait loop run over ssh outlives its session: the remote `bash -c` gets no SIGHUP
// when the local ssh dies. On 2026-12-07 `until grep -q APPLY_RC <log>; do sleep 10;
// done` on prxbox1 waited 23 h on a manual apply log that never got that line. A
// `timeout <seconds>` in front bounds it whatever it waits for.
const SSH = /\bssh\b/
const WAIT_LOOP = /\b(?:until|while)\b[^\n]*?;\s*do\b[^\n]*?\bsleep\b/
const TIMEOUT = /\btimeout\s+\d/

export function unboundedRemoteWait(command: string): boolean {
  return SSH.test(command) && WAIT_LOOP.test(command) && !TIMEOUT.test(command)
}

// A followed log never ends by itself. On 2026-12-23 a Monitor's `ssh host '… tail -F …'` hit its
// 30-minute limit, which ended only the local ssh; the remote tail ran 9 h. Only a timeout on the
// remote side stops it, so one in front of ssh doesn't count.
const FOLLOW = /\btail\s(?:[^|;&\n]*\s)?(?:-[a-zA-Z]*[fF]\b|--follow)|\b(?:journalctl|logs)\s(?:[^|;&\n]*\s)?(?:-[a-zA-Z]*f\b|--follow)/

export function unboundedRemoteFollow(command: string): boolean {
  return segments(command).some(seg => {
    const at = seg.search(SSH)
    return at !== -1 && FOLLOW.test(seg.slice(at)) && !TIMEOUT.test(seg.slice(at))
  })
}

const FOLLOW_DENY =
  `This follows a log over ssh with no time limit on the remote side. When the local ssh ends (a Monitor or Bash ` +
  `timeout, the session closing), the remote tail keeps running: one ran 9 h. Put the timeout inside ` +
  `the ssh command, e.g. ssh host 'timeout 1800 tail -F /var/log/x.log'; for a loop or pipeline, ` +
  `ssh host 'timeout 1800 bash -c "…"'.`

// no-1password: this hook only recognizes secret-generating commands; it makes none.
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

// `find /` walks every mounted disk, and Defender scans each file it opens. On
// 2026-12-09 a subagent's `find / -path '*node_modules/claude-code*' | head` hit the
// Bash timeout; the shell died but the find did not, and it ran orphaned at ~300% CPU
// (plus ~220% Defender) until Joe killed it, slowing every page load on the Mac.
const FINDERS = new Set(['find', 'gfind', 'bfs'])
const PREFIXES = new Set(['sudo', 'command', 'exec', 'time', 'nice', 'nohup'])

export function findFromRoot(command: string): boolean {
  return segments(command).some(seg => {
    const w = words(seg)
    const at = w.findIndex(x => !PREFIXES.has(x) && !/^\w+=/.test(x))
    if (at === -1 || !FINDERS.has(w[at]!.split('/').pop() ?? '')) return false
    // Start paths sit between the option flags (-L, -H...) and the first expression word.
    const starts: string[] = []
    for (const x of w.slice(at + 1)) {
      if (!starts.length && /^-[HLPEXdsx]+$/.test(x)) continue
      if (/^[-(!]/.test(x)) break
      starts.push(x)
    }
    return starts.some(x => x === '/' || x === '/*')
  })
}

export function registerShellTraps(on: On) {
  on('tool.call', { tool: 'Bash' }, async (_$, e, next) => {
    if (findFromRoot(e.command)) {
      return {
        deny:
          "`find /` walks every disk and Defender scans each file it opens; if the Bash timeout kills the shell, " +
          "the find keeps running orphaned at high CPU. Search a specific folder " +
          "(~/.claude, /opt/homebrew/lib/node_modules, the repo), or use `mdfind -name <name>` for a whole-disk lookup.",
      }
    }
    const bracketed = bracketedTextElsewhere(e.command)
    if (bracketed !== undefined) {
      return {
        deny:
          `pgrep/pkill -f '${bracketed}' still matches the shell running it: the same command also contains ` +
          `'${bracketed.replace(/\[([^\]])\]/g, '$1')}' elsewhere, and the bracket only hides the pattern's own text. ` +
          `Match a pattern whose text appears nowhere else in the command (or pgrep -x on the process name).`,
      }
    }
    if (unboundedRemoteWait(e.command)) {
      return {
        deny:
          `This wait loop runs over ssh with no time limit. If what it waits for never happens, the remote ` +
          `shell keeps polling after this session ends (no SIGHUP over ssh): one ran 23 h on prxbox1. Put ` +
          `\`timeout <seconds>\` in front of the loop (e.g. ssh host 'timeout 1800 bash -c "until …; do sleep 10; done"'), ` +
          `or wait for a tofu apply with scripts/wait-tofu-apply.sh.`,
      }
    }
    if (unboundedRemoteFollow(e.command)) return { deny: FOLLOW_DENY }
    const pattern = selfMatchingPgrep(e.command)
    if (pattern === undefined) return next(e)
    return {
      deny:
        `pgrep/pkill -f '${pattern}' also matches the shell running it (Claude's wrapper, bash -c and ssh ` +
        `carry the pattern in their own command line), so a wait loop never ends and pkill kills its own shell. ` +
        `Bracket the first character: '[${pattern.slice(0, 1)}]${pattern.slice(1)}'.`,
    }
  })
  on('tool.call', { tool: 'Monitor' }, async (_$, e, next) =>
    unboundedRemoteFollow(e.command ?? '') ? { deny: FOLLOW_DENY } : next(e))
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
