import type { EngineInterface } from 'claude-code'

import { toastFailure } from './failure'

export type Checkout = { main: string; worktrees: string[] }

export const within = (path: string, dir: string) => path === dir || path.startsWith(`${dir.replace(/\/$/, '')}/`)

export const inMain = (path: string, co: Checkout) =>
  within(path, co.main) && !co.worktrees.some(w => within(path, w))

export function parseWorktrees(porcelain: string): Checkout | null {
  const [main, ...worktrees] = [...porcelain.matchAll(/^worktree (.+)$/gm)].map(m => m[1] ?? '')
  return main ? { main, worktrees } : null
}

// GIT_OPTIONAL_LOCKS=0: these are background reads (the status bar runs `git status` after every git command), and
// a `git status` that refreshes the index holds index.lock for about a second in a big worktree, failing the
// session's next commit with "index.lock: File exists" (20 sessions in the week to 2026-12-04).
export function git($: EngineInterface, dir: string, ...args: string[]) {
  return $.process.run(['git', '-C', dir, ...args], { env: { GIT_OPTIONAL_LOCKS: '0' } })
}

// The checkout holding `path` (a file that may not exist yet), or null outside git. When
// git itself can't run, it toasts and answers null too, so the guards fail open but visibly.
export async function checkout($: EngineInterface, path: string): Promise<Checkout | null> {
  let dir = path
  while (dir.length > 1 && !(await $.fs.exists(dir))) dir = dir.replace(/\/[^/]*$/, '') || '/'
  // git -C needs a directory: on an existing file it exits 128, which hid every edit of one from the guard
  const stat = dir.length > 1 ? await $.fs.stat(dir).catch(toastFailure($, `checking whether ${dir} is a folder`)) : null
  if (stat && stat.kind !== 'dir') dir = dir.replace(/\/[^/]*$/, '') || '/'
  const out = await git($, dir, 'worktree', 'list', '--porcelain').catch(toastFailure($, `git worktree list in ${dir}`))
  return out?.exitCode === 0 ? parseWorktrees(out.stdout) : null
}
