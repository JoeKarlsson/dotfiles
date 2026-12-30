import type { On } from 'claude-code'

import { gitSubcommand, segments } from './shell'

// The stash stack is shared by every checkout and worktree of a repo, and other sessions push and pop it. An unnamed
// `git stash` with nothing to stash followed by `stash pop` applied an April stash and left 4 files conflicted
// (2026-09-30); plain `git stash` still ran in 30 sessions in the week to 2026-12-04. Refused: an unnamed stash,
// and pop/apply/drop with no stash named (they take the top entry, which may be another session's), and clear.
export function unsafeStash(command: string): string | null {
  for (const seg of segments(command)) {
    const args = gitSubcommand(seg, 'stash')
    if (!args) continue
    const [sub = 'push', ...rest] = args[0]?.startsWith('-') ? ['push', ...args] : args
    const named = rest.some(a => a === '-m' || a === '--message' || a.startsWith('--message=') || /^-\w*m$/.test(a))
    if ((sub === 'push' && !named) || (sub === 'save' && !rest.some(a => !a.startsWith('-')))) return 'an unnamed stash'
    if (['pop', 'apply', 'drop'].includes(sub) && !rest.some(a => !a.startsWith('-'))) return `\`git stash ${sub}\` with no stash named`
    if (sub === 'clear') return '`git stash clear`'
  }
  return null
}

export function registerStashGuard(on: On) {
  // Monitor runs shell commands too (Claude Code mods docs, 2026-12-28).
  on('tool.call', { tool: ['Bash', 'Monitor'] }, async ($, e, next) => {
    const what = unsafeStash(e.command ?? '')
    if (!what) return next(e)
    return {
      deny:
        `Refused ${what}: the stash stack is shared with every other checkout, worktree and session of this repo. ` +
        'Set work aside with a WIP commit instead. If you must stash: `git stash push -u -m "<unique-tag>"`, take its ' +
        "SHA from `git stash list --format='%H %gs'`, restore with `git stash apply <sha>`, then drop that entry by its " +
        'current stash@{n}.',
    }
  })
}
