import type { On } from 'claude-code'

import { debugNote } from './session-notes'
import { worktreeRefusalNote } from './worktree-refusal'

// The same command failing twice means a fix didn't work: the moment for diagnosing-bugs
// and the global "two failed fixes, then stop" rule (Joe, 2026-12-04). Prompt triggers only
// catch Joe's words, never Claude retrying. Refusals (a guard's deny, worktree isolation) aren't bugs. Once per session.

export const commandKey = (command: string) => command.trim().replace(/\s+/g, ' ')

export const repeatNote = `The same command just failed a second time. ${debugNote}`

export function registerRepeatFailure(on: On) {
  const failed = new Set<string>()
  let sent = false
  on('tool.call', { tool: 'Bash' }, async (_$, e, next) => {
    const ran = await next(e)
    if (sent || !ran.isError || ran.deny !== undefined || worktreeRefusalNote(ran.text ?? '')) return ran
    const key = commandKey(e.command)
    if (!failed.has(key)) {
      failed.add(key)
      return ran
    }
    sent = true
    return { ...ran, context: [...(ran.context ?? []), repeatNote] }
  })
}
