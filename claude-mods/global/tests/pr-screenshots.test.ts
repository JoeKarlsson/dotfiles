import { expect, test } from 'claude-code/testing'

import { SCREENSHOTS_NOTE, opensPr } from '../hooks/pr-screenshots'

test('PR creation commands are recognised', async () => {
  expect(opensPr('az repos pr create --title "WEB-2409: x" --source-branch fix/x')).toBe(true)
  expect(opensPr('gh pr create -R JoeKarlsson/site --fill')).toBe(true)
  expect(opensPr('az repos pr list --creator joe')).toBe(false)
  expect(opensPr('gh pr view 12')).toBe(false)
})

test('a PR opened, directly or from a script, gets the screenshots note; a failed one does not', async ($, on) => {
  // 2026-12-10: PR 13980 went up from `bash pr_create.sh` with no before/after images
  const files: Record<string, string> = { '/s/pr_create.sh': 'az repos pr create --org o --title "WEB-1: x"\n' }
  // the other Bash hooks look at the session and home folder; give them a quiet one
  on('session.cwd', async () => ({ value: '/r' }) as never)
  on('session.id', async () => ({ value: 's1' }) as never)
  on('fs.list', async () => ({ value: [] }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async (_$, e) => ({ value: (e as { path: string }).path in files }) as never)
  on('fs.read', async (_$, e) => ({ value: files[(e as { path: string }).path] }) as never)
  let fail = false
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ok', isError: fail }) as never)
  const run = async (command: string) =>
    ((await $.tool.call({ tool: 'Bash', command } as never)) as { context?: string[] }).context ?? []

  expect(await run('az repos pr create --title "WEB-1: x"')).toContain(SCREENSHOTS_NOTE)
  expect(await run('bash /s/pr_create.sh')).toContain(SCREENSHOTS_NOTE)
  expect(await run('bash /no/such/pr_create.sh')).not.toContain(SCREENSHOTS_NOTE)
  expect(await run('git status')).not.toContain(SCREENSHOTS_NOTE)
  fail = true
  expect(await run('az repos pr create --title "WEB-1: x"')).not.toContain(SCREENSHOTS_NOTE)
})
