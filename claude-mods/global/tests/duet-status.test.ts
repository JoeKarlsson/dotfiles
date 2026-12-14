import { expect, test } from 'claude-code/testing'

import { markDuetChanged, noteDuetStatus, repoName, summaryLine } from '../hooks/duet-status'

test('duet status: the first line of the reply, without markdown', async () => {
  expect(summaryLine('\n**Step 3 of 5 done:** schema updated.\n\nMore.')).toBe('Step 3 of 5 done: schema updated.')
  expect(summaryLine('- `fix` shipped')).toBe('fix shipped')
  expect(summaryLine('3 files changed.')).toBe('3 files changed.')
  expect(summaryLine('1. Deployed.')).toBe('Deployed.')
  expect(summaryLine('  \n')).toBeUndefined()
  expect(summaryLine('x'.repeat(400))?.length).toBe(300)
})

test('duet status: the repo name, from a main checkout or a worktree', async () => {
  expect(repoName('/Users/joe/claude/.claude/worktrees/zany-chasing-thunder/hooks')).toBe('claude')
  expect(repoName('/Users/joe/Documents/dev/cdata/connect-ai/')).toBe('connect-ai')
})

test('duet status: only a turn that changed something writes, once', async () => {
  const runs: string[][] = []
  const $ = {
    session: { cwd: async () => '/Users/j/dev/cdata/site' },
    process: { run: async (argv: string[]) => { runs.push(argv); return { exitCode: 3, stdout: '', stderr: '' } } },
  } as never
  await noteDuetStatus($, 'Answered a question.')
  expect(runs.length).toBe(0)
  markDuetChanged()
  await noteDuetStatus($, '**Shipped** the fix.')
  await noteDuetStatus($, 'Next turn, nothing changed.')
  expect(runs.map(a => a.slice(-2))).toEqual([['site', 'Shipped the fix.']])
})
