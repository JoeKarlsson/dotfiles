import type { On } from 'claude-code'

import { gitSubcommand, segments } from './shell'

// Joe's commit format: `feat: <Summary>`, `fix: <Summary>` or
// `chore: <Summary>`, the summary starting with an uppercase letter.
const FORMAT = /^(feat|fix|chore): [A-Z]/
// Subjects git writes itself.
const GIT_MADE = /^(Merge |Revert "|fixup! |squash! |amend! )/

function subjectOf(message: string): string {
  const heredoc = /^\$\(cat\s+<<-?\s*['"]?(\w+)['"]?\n([\s\S]*?)\n\s*\1\s*\)?/.exec(message)
  return (heredoc ? (heredoc[2] ?? '') : message).trim().split('\n')[0]?.trim() ?? ''
}

// The subject of the first `git commit` in the command given a message with -m, or null.
export function commitSubject(command: string): string | null {
  for (const seg of segments(command)) {
    const args = gitSubcommand(seg, 'commit')
    if (!args) continue
    for (let i = 0; i < args.length; i++) {
      const a = args[i] ?? ''
      if (a === '--') break
      let message: string | undefined
      if (a === '-m' || a === '--message' || /^-[a-zA-Z]*m$/.test(a)) message = args[i + 1]
      else if (a.startsWith('--message=')) message = a.slice('--message='.length)
      else if (/^-m./.test(a)) message = a.slice(2)
      if (message !== undefined) return subjectOf(message)
    }
  }
  return null
}

const RULE =
  `Use feat: <Summary>, fix: <Summary> or chore: <Summary> (chore for changes that aren't user facing), ` +
  `the summary starting with an uppercase letter.`

// Sent once per session with its first git command (session-notes.ts): sessions kept writing
// "fix: lowercase…" or "memory: …" and paying a denied commit each (3 in one session, 2026-12-06).
// A push sent beside a refused commit still ran and went out without it (2026-12-07).
export const commitFormatNote =
  `Commit messages in every repo (global mod): ${RULE} ` +
  `Push in a later call than the commit, never in the same parallel batch: a refused commit doesn't stop a push sent beside it.`

// The subject with only its first summary letter raised, when that alone fixes it.
export function fixedSubject(subject: string): string | null {
  const m = /^(feat|fix|chore): ([a-z])/.exec(subject)
  return m ? `${m[1]}: ${(m[2] ?? '').toUpperCase()}${subject.slice(m[0].length)}` : null
}

// A denied commit doesn't stop the calls sent beside it: on 2026-12-07 a fetch, a
// rebase (autostashing the staged files) and a push ran after "fix: media-repair…"
// was refused, and the push went out without that commit.
export function formatDenial(command: string): string | null {
  const subject = commitSubject(command)
  if (subject === null || FORMAT.test(subject) || GIT_MADE.test(subject)) return null
  const fixed = fixedSubject(subject)
  return (
    `Commit message "${subject}" doesn't follow the format. ${RULE}` +
    (fixed ? ` Retry with: "${fixed}".` : '') +
    ` Nothing was committed: a push or rebase sent alongside this still ran, so check git status before pushing.`
  )
}

export function registerCommitFormat(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const denial = formatDenial(e.command)
    return denial ? { deny: denial } : next(e)
  })
}
