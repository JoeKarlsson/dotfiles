import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { checkout, git, inMain } from './git'

// ~/.claude/knowledge/worktree-workflow.md: a push from a worktree leaves the main checkout
// behind, and the skills, scripts and git hooks that run from it keep the old code until it is
// pulled (2026-12-01: the excuse audit and pre-commit kept the old comment patterns after three
// pushes). After a push from a worktree, the main checkout is fast-forwarded to its upstream.
// Another session's uncommitted edits there don't stop it: `merge --ff-only` keeps them as they
// are, and refuses as a whole when an incoming commit touches one of those files (Joe,
// 2026-12-04: skipping every dirty checkout left it behind all day and warned on every push).

const PUSH = /\bgit\b((?:\s+-C\s+\S+)*)\s+push\b/

// The folder a command's `git push` runs in: its `git -C`, else the last `cd` before it, else
// the session's cwd. `~`, $HOME and variables assigned earlier in the command are expanded.
export function pushDir(command: string, cwd: string, home: string): string | null {
  const push = PUSH.exec(command)
  if (!push) return null
  const before = command.slice(0, push.index)
  const vars = new Map<string, string>([['HOME', home]])
  for (const [, name = '', value = ''] of before.matchAll(/(?:^|[\s;&|(])(\w+)=("[^"]*"|'[^']*'|[^\s;&|]+)/g)) vars.set(name, value)
  const dashC = [...(push[1] ?? '').matchAll(/-C\s+(\S+)/g)].at(-1)?.[1]
  const cd = [...before.matchAll(/(?:^|[;&|(]\s*)cd\s+([^\s;&|)]+)/g)].at(-1)?.[1]
  if (!(dashC ?? cd)) return cwd
  const expand = (s: string): string => s.replace(/^["']|["']$/g, '').replace(/^~(?=\/|$)/, home)
    .replace(/\$\{?(\w+)\}?/g, (whole, name: string) => (vars.has(name) ? expand(vars.get(name)!) : whole))
  const dir = expand(dashC ?? cd ?? '')
  if (dir.includes('$')) return cwd
  return dir.startsWith('/') ? dir.replace(/\/$/, '') : `${cwd.replace(/\/$/, '')}/${dir}`
}

// After a push from `dir`: a note when the session needs to know what happened to the main
// checkout (its post-merge hook spoke, or the fast-forward was held or failed), else null.
export async function syncMainAfterPush($: EngineInterface, dir: string): Promise<string | null> {
  const co = await checkout($, dir)
  if (!co || inMain(dir, co)) return null
  const main = co.main
  // No upstream (or a detached HEAD) leaves nothing to fast-forward to.
  const behind = await git($, main, 'rev-list', '--count', 'HEAD..@{u}')
  if (behind.exitCode !== 0) return null
  const n = Number(behind.stdout.trim() || 0)
  if (!n) return null
  const commits = `${n} commit${n > 1 ? 's' : ''}`
  const merged = await git($, main, 'merge', '--ff-only', '-q', '@{u}')
  if (merged.exitCode === 0) {
    // With -q the merge prints nothing of its own, so any output is the checkout's post-merge hook (git sends a hook's
    // stdout to stderr). A failing post-merge hook can't undo the merge; its output is the only report of the failure.
    // A clean fast-forward needs nothing from the session, so it says nothing (context audit 2026-12-18:
    // 171 "fast-forwarded" notes in 3 days, 14 of them inside subagent output).
    const hook = `${merged.stdout}${merged.stderr}`.trim().split('\n').slice(-15).join('\n')
    return hook ? `Main checkout sync (global mod): fast-forwarded ${main} by ${commits}.\nIts post-merge hook said:\n${hook}` : null
  }
  if (/would be overwritten/.test(merged.stderr)) {
    const stale = await staleBlockers($, main, merged.stderr)
    if (stale.length) return staleNote(main, commits, stale)
    return `Main checkout sync (global mod): ${main} stays ${commits} behind for now: an incoming commit changes a file ` +
      "another session is editing there. The next push retries; nothing for Joe to do."
  }
  return `Main checkout sync (global mod): fast-forwarding ${main} failed (${merged.stderr.trim()}); it is ${commits} behind. Tell Joe.`
}

// git lists the files that block the merge, one per tab-indented line.
export const blockingFiles = (stderr: string) => [...stderr.matchAll(/^\t(.+)$/gm)].map(m => (m[1] ?? '').trim())

// An edit nobody touched for STALE_MS isn't a live session's work in progress: on 2026-12-18 two uncommitted
// rule-reversal rows from 12-15 (file untouched since 12-17 14:21) held the claude-skills checkout 118 commits
// behind for a day while every push said "nothing for Joe to do" (context audit 2026-12-18).
const STALE_MS = 3 * 60 * 60 * 1000
async function staleBlockers($: EngineInterface, main: string, stderr: string): Promise<string[]> {
  const stale: string[] = []
  for (const file of blockingFiles(stderr)) {
    const st = await $.fs.stat(`${main}/${file}`).catch(toastFailure($, `checking how old the edit to ${main}/${file} is`))
    if (st && Date.now() - st.mtimeMs > STALE_MS) stale.push(file)
  }
  return stale
}

export const staleNote = (main: string, commits: string, files: string[]) =>
  `Main checkout sync (global mod): ${main} stays ${commits} behind: ${files.join(', ')} there ${files.length > 1 ? 'have' : 'has'} ` +
  'an uncommitted edit untouched for over 3 hours, which blocks every fast-forward. Keep the edit: diff it against ' +
  "the checkout's HEAD (`git show <HEAD sha>:<file>`, read from your worktree), commit what it adds in your worktree and push, " +
  'then copy the HEAD version back over the file there so the next push fast-forwards.'

export function registerMainSync(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || !PUSH.test(e.command)) return ran
    const dir = pushDir(e.command, await $.session.cwd(), (await $.env.get('HOME')) ?? '')
    if (!dir) return ran
    const note = await syncMainAfterPush($, dir).catch(toastFailure($, `syncing the main checkout after a push from ${dir}`))
    return note ? { ...ran, context: [...(ran.context ?? []), note] } : ran
  })
}
