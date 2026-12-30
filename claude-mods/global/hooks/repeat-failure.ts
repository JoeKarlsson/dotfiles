import type { On } from 'claude-code'

import { debugNote } from './session-notes'
import { worktreeRefusalNote } from './worktree-refusal'

// The same command failing twice means a fix didn't work: the moment for diagnosing-bugs
// and the global "two failed fixes, then stop" rule (Joe, 2026-12-04). Prompt triggers only
// catch Joe's words, never Claude retrying. Once per session.

// Not a bug to debug: a guard's refusal, auto mode asking for the same call again, or a health check
// that ran fine and exits 1 because it found warnings. All 3 firings in main sessions from
// 2026-12-27 to 12-29 were these, and diagnosing-bugs loaded in none (context audit 2026-12-30).
const REFUSED = /^\s*(?:<tool_use_error>|PreToolUse:\w+ hook error|This is not a judgement against)/
const EXITS_1_ON_FINDINGS = /\bhealth-checks\/run-all\.sh\b/

const isBug = (command: string, output: string) =>
  !REFUSED.test(output) && !worktreeRefusalNote(output) && !EXITS_1_ON_FINDINGS.test(command)

export const commandKey = (command: string) => command.trim().replace(/\s+/g, ' ')

export const repeatNote = `The same command just failed a second time. ${debugNote}`

export function registerRepeatFailure(on: On) {
  const failed = new Set<string>()
  let sent = false
  on('tool.call', { tool: 'Bash' }, async (_$, e, next) => {
    const ran = await next(e)
    if (sent || !ran.isError || ran.deny !== undefined || !isBug(e.command, ran.text ?? '')) return ran
    const key = commandKey(e.command)
    if (!failed.has(key)) {
      failed.add(key)
      return ran
    }
    sent = true
    return { ...ran, context: [...(ran.context ?? []), repeatNote] }
  })
}
