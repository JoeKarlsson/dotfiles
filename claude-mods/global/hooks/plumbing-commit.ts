import type { On } from 'claude-code'

import { segments, words } from './shell'

// On 2026-12-04 a worktree subagent refused `git worktree add` built a signed commit on origin/main through a
// temporary GIT_INDEX_FILE and `git commit-tree`, then pushed it: no pre-commit hook ran on it. Both are refused
// here so the only route to a commit is `git commit`, which runs the hooks.
export function plumbingCommit(command: string): string | null {
  for (const seg of segments(command)) {
    // also inside $(…), where words() leaves `$(git` as one word. The two option forms
    // must not overlap (`-\S+` alone also matched `-C`), or the regex backtracks exponentially.
    if (/(?:^|[\s(`])git(?:\s+-[Cc]\s+\S+|\s+-(?![Cc]\s)\S+)*\s+commit-tree\b/.test(seg)) return '`git commit-tree`'
    // an assignment ahead of the program, or anywhere after export/env (whose options like -i come first)
    const w = words(seg)
    const program = w.findIndex(x => !/^[A-Za-z_]\w*=/.test(x))
    const prefix = w[0] === 'export' || w[0] === 'env' || program === -1 ? w : w.slice(0, program)
    if (prefix.some(word => /^GIT_INDEX_FILE=/.test(word))) return 'a custom GIT_INDEX_FILE'
  }
  return null
}

export function registerPlumbingCommit(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const what = plumbingCommit(e.command)
    if (!what) return next(e)
    return {
      deny:
        `Refused ${what}: a commit built that way skips the pre-commit hooks. Commit with plain \`git commit\` on a ` +
        'branch of your own: inside your worktree `git switch -c <branch> origin/main` (or `git worktree add -b ' +
        '<branch> <scratchpad path> origin/main`), commit, then `git push origin HEAD:main`. If worktree isolation ' +
        'refuses a step, say so in your report with the exact command, and the parent session runs it.',
    }
  })
}
