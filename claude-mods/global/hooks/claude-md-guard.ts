import type { On } from 'claude-code'

import { segments, words } from './shell'

// The global CLAUDE.md loads into every session, so every line costs tokens in every
// conversation. Sessions kept adding rules to it that only matter sometimes (2026-12-03:
// a scheduled-jobs rule). Joe: "keep that goddamn CLAUDE.md file as small as humanly
// possible to reduce token usage". Edits that shrink it pass; edits that grow it, and
// shell edits (their size can't be checked), are refused.

export const GLOBAL_CLAUDE_MD = /(\/\.claude\/CLAUDE\.md|\/home\/dot_claude\/private_CLAUDE\.md)$/

export const REASON =
  'Global CLAUDE.md guard (global mod): Joe keeps the global CLAUDE.md as small as possible, since it loads into every ' +
  'session. Do not add to it. Put a rule where it fires only when needed: a hook in claude-mods/global (on a prompt or a ' +
  "tool call), a skill, a knowledge file, or the repo's memory. Trimming it with the Edit tool is fine. If Joe asked for " +
  'this exact text in CLAUDE.md, ask him to confirm in your reply.'

// Commands that write a file they name. cat, echo and printf write only through a redirect, caught below.
const WRITERS = new Set(['python', 'python3', 'perl', 'tee', 'cp', 'mv', 'awk'])
const REDIRECT_INTO = />>?\s*["']?[^\s"']*(\/\.claude\/CLAUDE\.md|\/home\/dot_claude\/private_CLAUDE\.md)\b/

// A shell line that writes to the global CLAUDE.md (a redirect into it, or a writer naming it).
export function shellWritesClaudeMd(command: string): boolean {
  return segments(command).some(segment => {
    const w = words(segment)
    const cmd = (w[0] ?? '').split('/').pop() ?? ''
    const names = w.some(a => GLOBAL_CLAUDE_MD.test(a))
    return REDIRECT_INTO.test(segment) || (names && (WRITERS.has(cmd) || (cmd === 'sed' && w.includes('-i'))))
  })
}

export function registerClaudeMdGuard(on: On) {
  on('tool.call', { tool: 'Edit' }, async (_$, e, next) =>
    GLOBAL_CLAUDE_MD.test(e.file_path) && e.new_string.length > e.old_string.length ? { deny: REASON } : next(e),
  )

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    if (!GLOBAL_CLAUDE_MD.test(e.file_path)) return next(e)
    const current = String((await $.fs.read(e.file_path)) ?? '')
    return e.content.length > current.length ? { deny: REASON } : next(e)
  })

  // Monitor runs shell commands too (Claude Code mods docs, 2026-12-28).
  on('tool.call', { tool: ['Bash', 'Monitor'] }, async (_$, e, next) => (shellWritesClaudeMd(e.command ?? '') ? { deny: REASON } : next(e)))
}
