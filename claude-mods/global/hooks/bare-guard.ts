import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { git } from './git'
import { gitDirectory } from './parallel-sessions'

// A checkout with a working tree whose config says core.bare=true: git refuses work-tree commands and every
// session in it is stuck. 2026-12-03: a hook test's `git init` ran with the hook's GIT_DIR and set it on
// claude-skills; nobody noticed until a pull. Checked before any git write, in every repo.
const WRITES = ['commit', 'push', 'pull', 'merge', 'rebase', 'checkout', 'switch', 'reset', 'add', 'restore', 'cherry-pick', 'stash', 'worktree']

// The checkout's .git folder when its config says bare though it has a working tree, else null.
async function wronglyBare($: EngineInterface, where: string): Promise<string | null> {
  const probe = await git($, where, 'rev-parse', '--is-bare-repository', '--absolute-git-dir')
  const [bare, gitDir] = probe.stdout.trim().split('\n')
  return probe.exitCode === 0 && bare === 'true' && gitDir?.endsWith('/.git') ? gitDir : null
}

export async function bareDenial($: EngineInterface, command: string): Promise<string | null> {
  const dir = WRITES.map(sub => gitDirectory(command, sub)).find(d => d !== undefined)
  if (dir === undefined) return null
  const cwd = await $.session.cwd()
  const abs = dir === null ? cwd : dir.startsWith('~') ? dir.replace(/^~(?=\/|$)/, (await $.env.get('HOME')) ?? '~') : dir
  const gitDir = await wronglyBare($, abs.startsWith('/') ? abs : `${cwd}/${abs}`)
  if (gitDir === null) return null
  return (
    `${gitDir} says core.bare=true, but it belongs to a checkout with a working tree, so git writes there fail ` +
    `for every session. Find what set it first (the config file's mtime, a hook test that ran \`git init\` with ` +
    `GIT_DIR exported, a stray "init" commit in \`git log --all\`), tell Joe, then run ` +
    `\`git config --file ${gitDir}/config core.bare false\`.`
  )
}

// The guard speaks only at a session's first git write, and only Joe can fix it, from a terminal outside
// Claude Code. So each session start checks the two shared checkouts whose hook tests set it (claude-skills
// 2026-12-03 and 12-06, dotfiles 2026-12-07) and tells him.
const SHARED_CHECKOUTS = ['claude-skills', 'dotfiles']
export async function toastBareCheckouts($: EngineInterface) {
  const home = await $.env.get('HOME')
  for (const name of SHARED_CHECKOUTS) {
    const gitDir = await wronglyBare($, `${home}/${name}`)
    if (gitDir) $.ui.toast(`${gitDir} says core.bare=true, so git writes there fail for every session. Run in a terminal outside Claude Code: git config --file ${gitDir}/config core.bare false`)
  }
}

export function registerBareGuard(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const denial = await bareDenial($, e.command).catch(toastFailure($, 'checking core.bare before a git write'))
    return denial ? { deny: denial } : next(e)
  })
}
