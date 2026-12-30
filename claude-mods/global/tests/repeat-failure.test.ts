import { expect, test } from 'claude-code/testing'

const context = (r: unknown) => ((r as { context?: string[] }).context ?? []).join()

test('the second failure of the same command loads diagnosing-bugs, once', async ($, on) => {
  let isError = true
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: { content: [], isError }, isError, text: 'Exit code 1' }) as never)
  const run = async (command: string) => context(await $.tool.call({ tool: 'Bash', command } as never))

  expect(await run('make test-scan')).toBe('')
  expect(await run('make lint')).toBe('')
  expect(await run('make  test-scan ')).toContain('diagnosing-bugs')
  expect(await run('make lint')).toBe('')

  isError = false
  expect(await run('ls')).toBe('')
})

test('a passing rerun or a worktree refusal does not count', async ($, on) => {
  let isError = true
  let text = 'This session is isolated in the worktree /Users/j/repo/.claude/worktrees/x, but this command is too complex to verify. Refusing to run it.'
  on('session.cwd', async () => ({ value: '/Users/j/repo/.claude/worktrees/x' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: { content: [], isError }, isError, text }) as never)
  const run = async () => context(await $.tool.call({ tool: 'Bash', command: 'make check' } as never))

  expect(await run()).not.toContain('diagnosing-bugs')
  expect(await run()).not.toContain('diagnosing-bugs')
  isError = false
  text = ''
  expect(await run()).toBe('')
  isError = true
  text = 'Exit code 2'
  expect(await run()).toBe('')
})

test('a guard refusal, an auto mode retry request or a health check with warnings does not count', async ($, on) => {
  let text = ''
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: { content: [], isError: true }, isError: true, text }) as never)
  const twice = async (command: string, output: string) => {
    text = output
    const run = async () => context(await $.tool.call({ tool: 'Bash', command } as never))
    return (await run()) + (await run())
  }
  expect(await twice('make deploy', 'PreToolUse:Bash hook error: BLOCKED: not allowed here.')).toBe('')
  expect(await twice('make push', 'This is not a judgement against Bash. Repeat the identical Bash call once now; it will be reviewed with the repository it runs in.')).toBe('')
  expect(await twice('scripts/health-checks/run-all.sh --latest', 'Exit code 1\nHealth Score: 98/100')).toBe('')
  expect(await twice('make test-scan', 'Exit code 2')).toContain('diagnosing-bugs')
})
