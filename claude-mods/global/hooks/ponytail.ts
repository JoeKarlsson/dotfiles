import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { git } from './git'

// Code committed during a task gets one ponytail-review over all of it when the main loop's
// turn ends, not one per commit (Joe, 2026-12-18: review once, on the finished thing; a
// review per commit ran 68 times in 3 days). Reverts and restored files don't count. The
// old "load the ponytail skill now" nudge on the first code edit is gone the same day:
// global CLAUDE.md "Code design" carries its rules.

const CODE = /\.(py|ts|tsx|js|jsx|mjs|cjs|sh|bash|zsh|go|rs|swift|kt|java|rb|php|c|h|cc|cpp|hpp|cs|sql|tf|hcl|tpl|lua|astro|vue|svelte)$/i
const SKIP = /\/(node_modules|dist|build|vendor|\.next|\.astro|\.terraform)\//
export const REVIEW_MIN_LINES = 25

export const isCodeFile = (path: string) => CODE.test(path) && !SKIP.test(path)

export const skillName = (skill: string) => skill.replace(/^.*:/, '')

// `git commit` that makes a commit (not `git log --grep commit`, not a dry run).
export const isCommit = (command: string) =>
  /\bgit\b(\s+-C\s+\S+)*\s+commit\b/.test(command) && !/--dry-run\b/.test(command)

// The repo a command runs git in: `git -C <dir>`, else a leading `cd <dir> &&`, else cwd.
export function commitDir(command: string, cwd: string): string {
  const dashC = command.match(/\bgit\s+-C\s+("[^"]+"|'[^']+'|\S+)/)?.[1]
  const cd = command.match(/^\s*cd\s+("[^"]+"|'[^']+'|\S+)\s*&&/)?.[1]
  const dir = (dashC ?? cd ?? cwd).replace(/^["']|["']$/g, '')
  return dir.startsWith('/') ? dir : `${cwd}/${dir}`
}

// Lines changed in code files, from `git show --numstat --format= HEAD`. Paths in
// `restored` (files re-added after a deletion) don't count: that code was reviewed
// when it was first written (2026-12-06: restoring a deleted script asked for a review).
export function codeLines(numstat: string, restored: ReadonlySet<string> = new Set()): { lines: number; files: number } {
  let lines = 0
  let files = 0
  for (const row of numstat.split('\n')) {
    const [added, deleted, path] = row.split('\t')
    if (!path || !isCodeFile(`/${path}`) || added === '-' || restored.has(path)) continue
    lines += Number(added) + Number(deleted)
    files += 1
  }
  return { lines, files }
}

// Unreviewed code per repo since the last review: the commit before the first one, the newest one, and their size.
type Unreviewed = { base: string; head: string; lines: number; files: number }
const unreviewed = new Map<string, Unreviewed>()
export const resetPonytail = () => unreviewed.clear()
// git's empty tree: the base of a range that starts at a repo's first commit.
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'

export function recordCommit(dir: string, before: string, after: string, lines: number, files: number) {
  const u = unreviewed.get(dir) ?? { base: before, head: after, lines: 0, files: 0 }
  unreviewed.set(dir, { ...u, head: after, lines: u.lines + lines, files: u.files + files })
}

// Under this many lines a full skill run costs more than the diff; an inline pass over
// the same checklist is enough (2026-12-06, Joe approved after a 40-line hook commit).
export const INLINE_REVIEW_MAX_LINES = 50

export const reviewNote = (dir: string, u: Unreviewed) =>
  // Tag first, like every other note: at the end it read as the commit's repo (2026-12-07).
  `Code review (global mod): this task committed ${u.lines} lines of code in ${dir} (${u.base}..${u.head}). ` +
  (u.lines < INLINE_REVIEW_MAX_LINES
    ? 'Review that range once, inline, against the ponytail-review checklist (logic and edge cases, safety, ' +
      'tests for risky code, needless lines), say in one line what you checked, and fix what you find in a follow-up commit.'
    : 'Run the ponytail-review skill once on that range, then fix what it finds in a follow-up commit.')

// Called from open-outputs' turn-end follow-up: one note per repo with enough unreviewed code.
export function takeReviewNotes(): string[] {
  const notes = [...unreviewed].filter(([, u]) => u.lines >= REVIEW_MIN_LINES).map(([dir, u]) => reviewNote(dir, u))
  for (const [dir, u] of unreviewed) if (u.lines >= REVIEW_MIN_LINES) unreviewed.delete(dir)
  return notes
}

// A `git revert` commit puts back code that was already reviewed.
export const isRevert = (subject: string) => /^Revert "/.test(subject)

// Code files HEAD adds that existed before in HEAD's history: restores, not new code.
async function restoredPaths($: EngineInterface, dir: string): Promise<Set<string>> {
  const added = await git($, dir, 'show', '--format=', '--diff-filter=A', '--name-only', 'HEAD').catch(toastFailure($, `ponytail: git show --diff-filter=A in ${dir}`))
  const restored = new Set<string>()
  if (!added || added.exitCode !== 0) return restored
  for (const path of added.stdout.split('\n').filter((p) => p && isCodeFile(`/${p}`)).slice(0, 20)) {
    const prior = await git($, dir, 'log', '-1', '--format=%H', 'HEAD^', '--', path).catch(toastFailure($, `ponytail: git log ${path} in ${dir}`))
    if (prior?.exitCode === 0 && prior.stdout.trim()) restored.add(path)
  }
  return restored
}

async function head($: EngineInterface, dir: string): Promise<string | null> {
  // A non-zero exit (not a repo, no commits yet) means no HEAD; a rejection means git itself failed.
  const out = await git($, dir, 'rev-parse', '--short', 'HEAD').catch(toastFailure($, `ponytail: git rev-parse HEAD in ${dir}`))
  return out?.exitCode === 0 ? out.stdout.trim() : null
}

export function registerPonytail(on: On) {
  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const name = skillName(e.skill)
    if (name === 'ponytail-review' || name === 'code-review') unreviewed.clear()
    return next(e)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (!isCommit(e.command)) return next(e)
    const dir = commitDir(e.command, await $.session.cwd())
    const before = await head($, dir)
    const ran = await next(e)
    const after = await head($, dir)
    if (ran.deny !== undefined || ran.isError || !after || after === before) return ran
    const stat = await git($, dir, 'show', '--numstat', '--format=%s', 'HEAD').catch(toastFailure($, `ponytail: git show HEAD in ${dir}`))
    if (!stat || stat.exitCode !== 0) return ran
    const [subject = '', ...rows] = stat.stdout.split('\n')
    if (isRevert(subject)) return ran
    const { lines, files } = codeLines(rows.join('\n'), await restoredPaths($, dir))
    if (lines) recordCommit(dir, before ?? EMPTY_TREE, after, lines, files)
    return ran
  })
}
