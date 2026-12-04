import { expect, test } from 'claude-code/testing'

// The status bar's `git status` after every git command held index.lock for ~1s in a big worktree, and the session's
// next commit failed with "index.lock: File exists" (20 sessions, week to 2026-12-04; repro: 17/30 collisions, 0/30
// with optional locks off). The mod's git calls are reads it makes on its own, so none may take that lock. Driven
// through a hook, since every mod git call goes through hooks/git.ts.
test('every mod git call runs without optional locks', async ($, on) => {
  const envs: (Record<string, string> | undefined)[] = []
  on('session.cwd', async () => ({ value: '/r/.claude/worktrees/wt' }) as never)
  on('ui.toast', async () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'ExitWorktree' }, async () =>
    ({ result: { content: [], isError: true }, isError: true, text: 'Worktree has 1 commit on “wt”. Removing will discard' }) as never)
  on('process.run', async (_$, e) => {
    envs.push((e as { init?: { env?: Record<string, string> } }).init?.env)
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  await $.tool.call({ tool: 'ExitWorktree', action: 'remove' } as never)
  expect(envs.length).toBeGreaterThan(0)
  expect(envs.every(env => env?.GIT_OPTIONAL_LOCKS === '0')).toBe(true)
})
