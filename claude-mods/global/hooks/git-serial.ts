import type { On } from 'claude-code'

// Git writes sent as parallel tool calls (commit, fetch, rebase and push in one batch) race for the checkout's
// index.lock: 20 sessions hit "Unable to create '.../index.lock': File exists" in the week to 2026-12-04, 17 of
// them from one parallel batch, and lint-staged then aborted the commit while the push ran anyway. Each such
// call waits here for the one before it, in the order they were sent, so a batch runs as if chained.
const GIT_WRITE = /\bgit\s+(?:-C\s+\S+\s+)?(?:add|commit|push|pull|fetch|rebase|merge|reset|checkout|switch|stash|cherry-pick|revert|tag|am|apply|rm|mv|restore|worktree|gc)\b/

export const writesGit = (command: string) => GIT_WRITE.test(command)

let last: Promise<unknown> = Promise.resolve()

/** Runs `run` after every call queued before it has settled; a failure doesn't stop the ones behind it. */
export function inTurn<T>(run: () => Promise<T>): Promise<T> {
  const mine = last.then(run)
  last = mine.catch(() => undefined)
  return mine
}

export function registerGitSerial(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => (writesGit(e.command) ? inTurn(() => next(e)) : next(e)))
}
