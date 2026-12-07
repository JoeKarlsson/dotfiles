import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { checkout, git } from './git'

// Claude Code rewrites a relative core.hooksPath (claude-skills' and dotfiles' `.githooks`) to the
// main checkout's absolute path in the shared config, both on EnterWorktree and when `claude -w`
// makes the session's worktree at launch (seen in a scratch repo, 2026-12-07). Commits in every
// worktree then run main's hook scripts, not their branch's (2026-12-03: main's old pre-commit ran
// a test the branch had deleted), and a moved repo runs no hooks at all (2026-10-01). An absolute
// path to a tracked folder inside the checkout goes back to relative, so every worktree has it;
// husky's generated `.husky/_` isn't tracked, and there the absolute path is the one that works.
// --local: Claude Code runs a mod's git with `-c core.hooksPath=/dev/null`, which a plain
// `git config --get` reports instead of the repo's value.
export async function relativizeHooksPath($: EngineInterface, dir: string): Promise<void> {
  const main = (await checkout($, dir))?.main
  if (!main) return
  const current = (await git($, main, 'config', '--local', '--get', 'core.hooksPath')).stdout.trim()
  if (!current.startsWith(`${main}/`)) return
  const relative = current.slice(main.length + 1)
  const tracked = (await git($, main, 'ls-files', '--', relative)).stdout.trim()
  if (tracked) await git($, main, 'config', '--local', 'core.hooksPath', relative)
}

// Called from register.ts's session.start hook, for the `claude -w` case.
export async function relativizeHooksPathAtStart($: EngineInterface): Promise<void> {
  await relativizeHooksPath($, await $.session.cwd()).catch(toastFailure($, 'restoring core.hooksPath at session start'))
}

export function registerHooksPath(on: On) {
  on('tool.call', { tool: 'EnterWorktree' }, async ($, e, next) => {
    const mainDir = await $.session.cwd()
    const ran = await next(e)
    if (!ran.isError) {
      await relativizeHooksPath($, mainDir).catch(toastFailure($, 'restoring core.hooksPath after EnterWorktree'))
    }
    return ran
  })
}
