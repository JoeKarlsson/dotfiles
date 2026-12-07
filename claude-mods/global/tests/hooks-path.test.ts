import { expect, test } from 'claude-code/testing'

// EnterWorktree rewrote claude-skills' `.githooks` to /Users/j/skills/.githooks (2026-12-03), and
// `claude -w` does the same at launch (2026-12-07). Like Claude Code, the fake git answers a plain
// `config --get` with the `-c core.hooksPath=/dev/null` it runs mods under; only `--local` reads
// the repo's own value.
function fakeGit(on: never, opts: { current: string; tracked: boolean }) {
  const o = on as (...a: unknown[]) => void
  const state = { current: opts.current, sets: [] as string[] }
  o('session.cwd', async () => ({ value: '/Users/j/skills' }))
  o('fs.exists', async () => ({ value: true }))
  o('fs.stat', async () => ({ value: { kind: 'dir' } }))
  o('process.run', async (_$: unknown, e: { argv: string[] }) => {
    const argv = e.argv
    const out = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } })
    if (argv.includes('worktree')) return out('worktree /Users/j/skills\nHEAD a\n\nworktree /Users/j/skills/.claude/worktrees/w\nHEAD b\n')
    if (argv.includes('ls-files')) return out(opts.tracked ? '.githooks/pre-commit\n' : '')
    if (argv.at(-2) === 'core.hooksPath') { state.current = argv.at(-1)!; state.sets.push(state.current); return out('') }
    return out(argv.includes('--local') ? `${state.current}\n` : '/dev/null\n')
  })
  return state
}

async function enter($: never, on: never, opts: { before: string; after: string; tracked: boolean }) {
  const state = fakeGit(on, { current: opts.before, tracked: opts.tracked })
  ;(on as (...a: unknown[]) => void)('tool.call', { tool: 'EnterWorktree' }, async () => { state.current = opts.after; return { result: 'ok' } })
  await ($ as { tool: { call: (e: unknown) => Promise<unknown> } }).tool.call({ tool: 'EnterWorktree', name: 'x' })
  return state.sets
}

test('a relative hooksPath that EnterWorktree made absolute is put back', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.githooks', after: '/Users/j/skills/.githooks', tracked: true })).toEqual(['.githooks'])
})

test("husky's generated, untracked folder: the absolute path stays", async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.husky/_', after: '/Users/j/skills/.husky/_', tracked: false })).toEqual([])
})

test('a relative hooksPath EnterWorktree left unchanged is left alone', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.githooks', after: '.githooks', tracked: true })).toEqual([])
})

// `claude -w` leaves the absolute path in place before the session starts: the same rule fixes it.
test('an absolute path to the tracked folder is put back', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '/Users/j/skills/.githooks', after: '/Users/j/skills/.githooks', tracked: true })).toEqual(['.githooks'])
})

test('an absolute path outside the checkout is left alone', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '/Users/j/shared-hooks', after: '/Users/j/shared-hooks', tracked: true })).toEqual([])
})
