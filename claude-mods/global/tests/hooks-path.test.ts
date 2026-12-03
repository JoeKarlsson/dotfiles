import { expect, test } from 'claude-code/testing'

// EnterWorktree rewrote claude-skills' `.githooks` to /Users/j/skills/.githooks (2026-12-03).
async function enter($: never, on: never, opts: { before: string; after: string; folderInWorktree: boolean }) {
  const o = on as (...a: unknown[]) => void
  const engine = $ as { tool: { call: (e: unknown) => Promise<unknown> } }
  let entered = false
  let current = opts.before
  const sets: string[] = []
  o('session.cwd', async () => ({ value: entered ? '/Users/j/skills/.claude/worktrees/x' : '/Users/j/skills' }))
  o('fs.exists', async (_$: unknown, e: { path: string }) => ({ value: opts.folderInWorktree && e.path === `/Users/j/skills/.claude/worktrees/x/${opts.before}` }))
  o('process.run', async (_$: unknown, e: { argv: string[] }) => {
    const set = e.argv.indexOf('core.hooksPath') === e.argv.length - 2
    if (set) { current = e.argv.at(-1)!; sets.push(current) }
    return { value: { exitCode: 0, stdout: set ? '' : `${current}\n`, stderr: '' } }
  })
  o('tool.call', { tool: 'EnterWorktree' }, async () => { entered = true; current = opts.after; return { result: 'ok' } })
  await engine.tool.call({ tool: 'EnterWorktree', name: 'x' })
  return sets
}

test('a relative hooksPath that EnterWorktree made absolute is put back', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.githooks', after: '/Users/j/skills/.githooks', folderInWorktree: true })).toEqual(['.githooks'])
})

test("husky's generated folder missing from the new worktree: the absolute path stays", async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.husky/_', after: '/Users/j/site/.husky/_', folderInWorktree: false })).toEqual([])
})

test('an absolute or unchanged hooksPath is left alone', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '/Users/j/skills/.githooks', after: '/Users/j/skills/.githooks', folderInWorktree: true })).toEqual([])
})
