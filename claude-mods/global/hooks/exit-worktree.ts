import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { git, within } from './git'

// ExitWorktree `remove` counts commits against the local main branch, which `git push origin HEAD:main` from a
// worktree never moves (main-sync fast-forwards it only when the main checkout is clean). So it warns
// "Removing will discard this work permanently" about pushed commits, 19 sessions in the week to 2026-12-04, and
// sessions learned to pass discard_changes: true by reflex, which one day drops real work. When it refuses, this
// checks where the commits really are and says which answer is right.
const REFUSAL = /Worktree has (\d+) commits? on “([^”]+)”/

/** What to do about a refused remove, from `git branch -r --contains HEAD` and `git status --porcelain` */
export function exitNote(count: string, branch: string, remoteBranches: string, status: string): string {
  const remotes = remoteBranches.split('\n').map(l => l.trim()).filter(l => l && !l.includes('->'))
  const changes = status.split('\n').filter(Boolean)
  const head = 'Exit worktree (global mod): '
  if (remotes.length === 0) {
    return `${head}the ${count} commit(s) on ${branch} are on no remote branch, so they exist only here. Push them ` +
      `(\`git push origin HEAD:main\` in Joe's repos, a branch and draft PR elsewhere) or ask Joe; don't pass discard_changes.`
  }
  if (changes.length > 0) {
    return `${head}the commits on ${branch} are on ${remotes[0]}, but the worktree has ${changes.length} uncommitted ` +
      `change(s) (${changes.slice(0, 3).map(c => c.trim()).join(', ')}). Commit and push them, or ask Joe before discarding.`
  }
  return `${head}all ${count} commit(s) on ${branch} are already on ${remotes[0]} and nothing is uncommitted, so ` +
    `nothing would be lost: re-run ExitWorktree with discard_changes: true.`
}

// Editing a Swift file starts a sourcekit-lsp whose cwd is the worktree; it keeps rebuilding .build/index-build
// there, so the remove fails with "Directory not empty" and the folder stays (followspot, twice on 2026-12-04).
const KEPT = /Exited worktree but could not remove it\. It is kept at “([^”]+)”/

/** PIDs from `lsof -a -d cwd -Fn -p ...` output whose working directory is inside `dir` */
export function pidsWithCwdIn(lsof: string, dir: string): string[] {
  const pids: string[] = []
  let pid = ''
  for (const line of lsof.split('\n')) {
    if (line.startsWith('p')) pid = line.slice(1)
    else if (line.startsWith('n') && within(line.slice(1), dir)) pids.push(pid)
  }
  return pids
}

async function removeKeptWorktree($: EngineInterface, dir: string): Promise<string> {
  const head = 'Exit worktree (global mod): '
  const lsps = (await $.process.run(['/usr/bin/pgrep', '-x', 'sourcekit-lsp'])).stdout.split('\n').filter(Boolean)
  const cwds = lsps.length ? await $.process.run(['/usr/sbin/lsof', '-a', '-d', 'cwd', '-Fn', '-p', lsps.join(',')]) : null
  // only builds (their args name the worktree's .build folder), never an editor or shell open on a file there
  const escaped = dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const builds = (await $.process.run(['/usr/bin/pgrep', '-f', `${escaped}/.*\\.build/`])).stdout.split('\n').filter(Boolean)
  const pids = [...new Set([...pidsWithCwdIn(cwds?.stdout ?? '', dir), ...builds])]
  if (pids.length) await $.process.run(['/bin/kill', '-9', ...pids])
  const rm = await $.process.run(['/bin/rm', '-rf', dir])
  if (rm.exitCode !== 0) return `${head}${dir} is still there after stopping ${pids.length} process(es): ${rm.stderr.trim()}`
  return `${head}stopped ${pids.length} process(es) working in ${dir} (sourcekit-lsp and its builds) and deleted the ` +
    `folder. Delete its branch too if \`git branch\` still lists it.`
}

export function registerExitWorktree(on: On) {
  on('tool.call', { tool: 'ExitWorktree' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined) return ran
    const kept = ran.isError ? null : KEPT.exec(ran.text ?? '')
    if (kept?.[1]?.includes('/.claude/worktrees/')) {
      const note = await removeKeptWorktree($, kept[1]).catch(toastFailure($, `removing ${kept[1]}`))
      return note ? { ...ran, context: [...(ran.context ?? []), note] } : ran
    }
    const m = ran.isError ? REFUSAL.exec(ran.text ?? '') : null
    if (!m) return ran
    const dir = await $.session.cwd()
    // a PR branch deleted on GitHub unmerged would still be listed from a stale origin/<branch> and read as safe
    const fetched = await git($, dir, 'fetch', '--prune', '-q', 'origin').catch(toastFailure($, `git fetch in ${dir}`))
    if (fetched?.exitCode !== 0) return ran // offline: stale refs could call lost work safe, so the plain warning stands
    const [contains, status] = (await Promise.all([
      git($, dir, 'branch', '-r', '--contains', 'HEAD'),
      git($, dir, 'status', '--porcelain'),
    ]).catch(toastFailure($, `checking where ${dir}'s commits are`))) ?? []
    if (contains?.exitCode !== 0 || status?.exitCode !== 0) return ran
    const note = exitNote(m[1] ?? '?', m[2] ?? '?', contains.stdout, status.stdout)
    return { ...ran, context: [...(ran.context ?? []), note] }
  })
}
