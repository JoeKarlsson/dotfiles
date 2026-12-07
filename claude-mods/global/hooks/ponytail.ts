import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { git } from './git'

// Ponytail (~/.claude/skills/ponytail) is meant for every coding task, but its
// "use on any coding task" trigger never fired: 0 loads in 1,550 sessions
// (2026-09-11 to 2026-11-10). So the first code edit in each agent loop gets a
// note to load it, and a commit with real code changes gets a note to run
// ponytail-review on it (not reverts or restored files).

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

type Loop = { loaded: boolean; nudges: number; reviewPending: boolean }
const loops = new Map<string, Loop>()
const loop = (agentId?: string) => {
  const key = agentId ?? 'main'
  if (!loops.has(key)) loops.set(key, { loaded: false, nudges: 0, reviewPending: false })
  return loops.get(key)!
}

const LOAD_NOTE =
  'Code change (global mod): load the ponytail skill now (Skill tool, skill "ponytail") and follow it for the rest of this coding work. Joe wants it on for all code.'

// Under this many lines a full skill run costs more than the diff; an inline pass over
// the same checklist is enough (2026-12-06, Joe approved after a 40-line hook commit).
export const INLINE_REVIEW_MAX_LINES = 50

export const reviewNote = (lines: number, files: number, sha: string) =>
  // Tag first, like every other note: at the end it read as the commit's repo (2026-12-07).
  `Code review (global mod): commit ${sha} changed ${lines} lines of code in ${files} file${files > 1 ? 's' : ''}. ` +
  (lines < INLINE_REVIEW_MAX_LINES
    ? 'Before you report this done, review it inline against the ponytail-review checklist (logic and edge cases, safety, ' +
      'tests for risky code, needless lines), say in one line what you checked, and fix what you find in a follow-up commit.'
    : 'Before you report this done, run the ponytail-review skill on it, then fix what it finds in a follow-up commit.')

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
    if (name === 'ponytail') loop(e.agentId).loaded = true
    if (name === 'ponytail-review' || name === 'code-review') loop(e.agentId).reviewPending = false
    return next(e)
  })

  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit'] }, async ($, e, next) => {
    const ran = await next(e)
    const path = 'file_path' in e ? e.file_path : 'notebook_path' in e ? e.notebook_path : ''
    const l = loop(e.agentId)
    if (ran.deny !== undefined || ran.isError || l.loaded || l.nudges >= 2 || !isCodeFile(path)) return ran
    l.nudges += 1
    return { ...ran, context: [...(ran.context ?? []), LOAD_NOTE] }
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (!isCommit(e.command)) return next(e)
    const dir = commitDir(e.command, await $.session.cwd())
    const before = await head($, dir)
    const ran = await next(e)
    const after = await head($, dir)
    const l = loop(e.agentId)
    if (ran.deny !== undefined || ran.isError || !after || after === before || l.reviewPending) return ran
    const stat = await git($, dir, 'show', '--numstat', '--format=%s', 'HEAD').catch(toastFailure($, `ponytail: git show HEAD in ${dir}`))
    if (!stat || stat.exitCode !== 0) return ran
    const [subject = '', ...rows] = stat.stdout.split('\n')
    if (isRevert(subject)) return ran
    const { lines, files } = codeLines(rows.join('\n'), await restoredPaths($, dir))
    if (lines < REVIEW_MIN_LINES) return ran
    l.reviewPending = true
    return { ...ran, context: [...(ran.context ?? []), reviewNote(lines, files, after)] }
  })
}
