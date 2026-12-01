import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

const POST = '/Users/j/Documents/dev/joe/joekarlsson.com/src/content/blog/post.md'

const writePost = (on: On) => {
  on('session.cwd', async () => ({ value: '/Users/j/Documents/dev/joe/joekarlsson.com' }) as never)
  // Home's top-level folders exist (home-clutter guard); ai_tells.py and repo settings don't.
  on('fs.exists', async (_$, e) => ({ value: /^\/Users\/j\/[^/]+$/.test((e as { path: string }).path) }) as never)
  on('fs.read', async () => ({ value: 'A clean line.' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'ok' }) as never)
}

const notes = async ($: { tool: { call: (c: never) => Promise<unknown> } }) =>
  (((await $.tool.call({ tool: 'Write', file_path: POST, content: 'A clean line.' } as never)) as { context?: string[] }).context ?? []).join('\n')

test('a linter that fails to run is reported, not dropped', async ($, on) => {
  writePost(on)
  on('process.run', async () => ({ value: { exitCode: 2, stdout: '', stderr: 'E100 [loadStyles] Runtime error\nmore' } }) as never)
  const text = await notes($)
  expect(text).toContain("Checks that didn't run")
  expect(text).toContain('Vale: exit 2: E100 [loadStyles] Runtime error')
})

test('a linter that cannot start is reported too', async ($, on) => {
  writePost(on)
  // git answers; vale's run rejects, as when it is not installed.
  on('process.run', async (_$, e) => {
    if ((e as { argv: string[] }).argv[0] === 'vale') throw new Error('vale: command not found')
    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  const text = await notes($)
  expect(text).toContain("Checks that didn't run")
  expect(text).toMatch(/\n {2}Vale: \S/)
})

test('vale exit 1 is findings, not a failure', async ($, on) => {
  writePost(on)
  const alerts = { 'post.md': [{ Line: 1, Severity: 'warning', Check: 'Joe.Hedge', Message: 'cut it' }] }
  on('process.run', async (_$, e) =>
    ((e as { argv: string[] }).argv[0] === 'vale'
      ? { value: { exitCode: 1, stdout: JSON.stringify(alerts), stderr: '' } }
      : { value: { exitCode: 1, stdout: '', stderr: '' } }) as never)
  const text = await notes($)
  expect(text).not.toMatch(/\n {2}Vale: /)
  expect(text).toContain('L1 warning Joe.Hedge: cut it')
})

test('a missing ai_tells.py is reported, not skipped', async ($, on) => {
  writePost(on)
  on('process.run', async () => ({ value: { exitCode: 0, stdout: '{}', stderr: '' } }) as never)
  const text = await notes($)
  expect(text).toContain("Checks that didn't run")
  expect(text).toMatch(/\n {2}ai_tells\.py: not found at /)
})

test('git failing to start still runs the checks, and says so', async ($, on) => {
  writePost(on)
  const toasts: string[] = []
  on('ui.toast', async (_$, e) => {
    toasts.push(e.text)
    return { value: undefined } as never
  })
  const alerts = { 'post.md': [{ Line: 1, Severity: 'warning', Check: 'Joe.Hedge', Message: 'cut it' }] }
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    if (argv[0] === 'git' && argv.includes('--show-toplevel')) throw new Error('git: command not found')
    return { value: { exitCode: argv[0] === 'vale' ? 1 : 0, stdout: argv[0] === 'vale' ? JSON.stringify(alerts) : '{}', stderr: '' } } as never
  })
  const text = await notes($)
  expect(text).toContain('L1 warning Joe.Hedge: cut it')
  expect(toasts.join('\n')).toContain('blog-check: git rev-parse in /Users/j/Documents/dev/joe/joekarlsson.com/src/content/blog failed: ')
})
