import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { git } from './git'

// EnterWorktree rewrites a relative core.hooksPath (claude-skills' `.githooks`) to the main
// checkout's absolute path, in the shared config. Commits in every worktree then run main's
// hook scripts, not their branch's (2026-12-03: main's old pre-commit ran a test the branch
// had deleted), and a moved repo runs no hooks at all (2026-10-01). Put the relative value
// back when the new worktree has that folder; husky's generated `.husky/_` isn't in a fresh
// worktree, so there the absolute path is the one that works and stays.
async function hooksPath($: EngineInterface, dir: string): Promise<string> {
  return (await git($, dir, 'config', '--get', 'core.hooksPath')).stdout.trim()
}

export async function restoreRelativeHooksPath($: EngineInterface, mainDir: string, before: string): Promise<void> {
  if (!before || before.startsWith('/')) return
  const after = await hooksPath($, mainDir)
  const worktree = await $.session.cwd()
  if (after === before || !(await $.fs.exists(`${worktree.replace(/\/$/, '')}/${before}`))) return
  await git($, mainDir, 'config', 'core.hooksPath', before)
}

export function registerHooksPath(on: On) {
  on('tool.call', { tool: 'EnterWorktree' }, async ($, e, next) => {
    const mainDir = await $.session.cwd()
    const before = await hooksPath($, mainDir).catch(() => '')
    const ran = await next(e)
    if (!ran.isError) {
      await restoreRelativeHooksPath($, mainDir, before).catch(toastFailure($, 'restoring core.hooksPath after EnterWorktree'))
    }
    return ran
  })
}
