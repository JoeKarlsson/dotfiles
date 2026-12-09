import { expect, test } from 'claude-code/testing'

import { WAIT_LIMIT_MS } from '../hooks/agent-wait-limit'

type Ran = { deny?: string; result?: { timeout?: number; timeout_ms?: number } }

test("a subagent's waits stop at 10 minutes in all; the main loop and non-sleeping calls are untouched", async ($, on) => {
  let now = 0
  const files: Record<string, string> = {
    '/w/wait-age-out.sh': '#!/bin/bash\nuntil done_yet; do\n  sleep 60\ndone\n',
    '/w/claim-paths.sh': '#!/bin/bash\nuntil mkdir "$lock"; do\n  sleep 0.1\ndone\n',
  }
  on('clock.now', async () => ({ value: now }) as never)
  on('session.cwd', async () => ({ value: '/w' }) as never)
  on('fs.exists', async (_$, e) => ({ value: (e as { path: string }).path in files }) as never)
  on('fs.read', async (_$, e) => ({ value: files[(e as { path: string }).path] }) as never)
  // The engine's own Bash: a sleeping call takes 4 minutes.
  on('tool.call', { tool: ['Bash', 'Monitor'] }, async (_$, e) => {
    if ((e as { command?: string }).command?.includes('sleep')) now += 4 * 60_000
    return { result: e } as never
  })
  const call = async (input: Record<string, unknown>) => (await $.tool.call(input as never)) as Ran

  expect((await call({ tool: 'Bash', command: 'while true; do sleep 30; done', agentId: 'a1', run_in_background: true })).deny).toContain('background command that sleeps')
  expect((await call({ tool: 'Bash', command: 'bash wait-age-out.sh', agentId: 'a1', run_in_background: true })).deny).toContain('background command that sleeps')
  expect((await call({ tool: 'Bash', command: 'make build', agentId: 'a1', run_in_background: true })).deny).toBe(undefined)
  expect((await call({ tool: 'Bash', command: 'grep -rn sleep hooks/', agentId: 'a1', run_in_background: true })).deny).toBe(undefined)

  expect((await call({ tool: 'Bash', command: 'until ok; do sleep 5; done', agentId: 'a1', timeout: 600_000 })).result?.timeout).toBe(WAIT_LIMIT_MS)
  expect((await call({ tool: 'Bash', command: 'until ok; do sleep 5; done', agentId: 'a1', timeout: 600_000 })).result?.timeout).toBe(6 * 60_000)
  // 8 minutes used: a Monitor gets the 2 left, then everything that waits is refused.
  expect((await call({ tool: 'Monitor', command: 'until ok; do sleep 5; done', agentId: 'a1', timeout_ms: 1_800_000 })).result?.timeout_ms).toBe(2 * 60_000)
  expect((await call({ tool: 'Monitor', command: 'tail -f log', agentId: 'a1', timeout_ms: 60_000 })).deny).toContain('used your 10 minutes')
  expect((await call({ tool: 'Bash', command: 'python3 -c "import time; time.sleep(9)"', agentId: 'a1' })).deny).toContain('used your 10 minutes')
  expect((await call({ tool: 'Bash', command: 'ls', agentId: 'a1' })).deny).toBe(undefined)
  // Past the limit, a script that only retries a lock, or a sleeping script that's only read, isn't a wait.
  expect((await call({ tool: 'Bash', command: '/w/claim-paths.sh release x', agentId: 'a1' })).deny).toBe(undefined)
  expect((await call({ tool: 'Bash', command: 'wc -l wait-age-out.sh', agentId: 'a1' })).deny).toBe(undefined)
  expect((await call({ tool: 'Bash', command: 'bash -x wait-age-out.sh', agentId: 'a1' })).deny).toContain('used your 10 minutes')
  expect((await call({ tool: 'Bash', command: 'FOO=1 /w/wait-age-out.sh', agentId: 'a1' })).deny).toContain('used your 10 minutes')
  expect((await call({ tool: 'Bash', command: 'timeout 600 bash wait-age-out.sh', agentId: 'a1' })).deny).toContain('used your 10 minutes')

  // Another agent has its own 10 minutes; the main loop has none.
  expect((await call({ tool: 'Monitor', command: 'x', agentId: 'a2', timeout_ms: 60_000 })).result?.timeout_ms).toBe(60_000)
  expect((await call({ tool: 'Bash', command: 'sleep 600', run_in_background: true })).deny).toBe(undefined)
})
