import { expect, test } from 'claude-code/testing'

// EnterWorktree rewrote claude-skills' `.githooks` to /Users/j/skills/.githooks (2026-12-03).
// Like Claude Code, the fake git answers a plain `config --get` with the `-c core.hooksPath=/dev/null`
// it runs mods under; only `--local` reads the repo's own value.
async function enter($: never, on: never, opts: { before: string; after: string; tracked: boolean }) {
  const o = on as (...a: unknown[]) => void
  const engine = $ as { tool: { call: (e: unknown) => Promise<unknown> } }
  let current = opts.before
  const sets: string[] = []
  o('session.cwd', async () => ({ value: '/Users/j/skills' }))
  o('process.run', async (_$: unknown, e: { argv: string[] }) => {
    const argv = e.argv
    const out = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } })
    if (argv.includes('ls-files')) return out(opts.tracked ? `${opts.before}/pre-commit\n` : '')
    if (argv.at(-2) === 'core.hooksPath') { current = argv.at(-1)!; sets.push(current); return out('') }
    return out(argv.includes('--local') ? `${current}\n` : '/dev/null\n')
  })
  o('tool.call', { tool: 'EnterWorktree' }, async () => { current = opts.after; return { result: 'ok' } })
  await engine.tool.call({ tool: 'EnterWorktree', name: 'x' })
  return sets
}

test('a relative hooksPath that EnterWorktree made absolute is put back', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.githooks', after: '/Users/j/skills/.githooks', tracked: true })).toEqual(['.githooks'])
})

test("husky's generated, untracked folder: the absolute path stays", async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.husky/_', after: '/Users/j/site/.husky/_', tracked: false })).toEqual([])
})

test('an absolute hooksPath is left alone', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '/Users/j/skills/.githooks', after: '/Users/j/skills/.githooks', tracked: true })).toEqual([])
})

test('a relative hooksPath EnterWorktree left unchanged is left alone', async ($, on) => {
  expect(await enter($ as never, on as never, { before: '.githooks', after: '.githooks', tracked: true })).toEqual([])
})
