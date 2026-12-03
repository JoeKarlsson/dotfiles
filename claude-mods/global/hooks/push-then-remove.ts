import type { On } from 'claude-code'

import { segments, words } from './shell'

// A push rejected because another session pushed first still let the same command remove the
// worktree: `git push … | grep -v …` hands grep's exit status to the next `&&` (2026-10-05,
// 2026-12-03). Removing only in a later call, after reading `HEAD -> main`, can't lose a commit.
function gitSubcommand(segment: string): string[] {
  const w = words(segment)
  const git = w.findIndex(x => x === 'git' || x.endsWith('/git'))
  if (git === -1) return []
  let i = git + 1
  while (i < w.length && w[i]?.startsWith('-')) i += w[i] === '-C' || w[i] === '-c' ? 2 : 1
  return w.slice(i, i + 2)
}

export function pushesAndRemovesWorktree(command: string): boolean {
  const subs = segments(command).map(gitSubcommand)
  return subs.some(s => s[0] === 'push') && subs.some(s => s[0] === 'worktree' && s[1] === 'remove')
}

export function registerPushThenRemove(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (!pushesAndRemovesWorktree(e.command)) return next(e)
    return {
      deny:
        'This command pushes and removes a worktree in one go. If the push is rejected (another session ' +
        'pushed first), the removal still runs and the unpushed commit is stranded. Push first, check the output ' +
        'shows `HEAD -> main`, then remove the worktree in a separate call.',
    }
  })
}
