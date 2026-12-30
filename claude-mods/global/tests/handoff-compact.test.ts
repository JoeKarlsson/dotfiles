import { expect, test } from 'claude-code/testing'

import { compactInstructions } from '../hooks/handoff-compact'

const context = (r: unknown) => ((r as { context?: string[] }).context ?? []).join()

test("a compaction is told to keep the handoff's sections, after Joe's own instructions", async ($, on) => {
  const messages = [{ role: 'user' as const, text: 'the summary', toolUses: [] }]
  let told: string | undefined
  on('session.compact', async (_$, e) => {
    told = e.instructions
    return { messages }
  })

  await $.session.compact({ trigger: 'auto', messages } as never)
  expect(told).toBe(compactInstructions)

  await $.session.compact({ trigger: 'manual', messages, instructions: 'the plan' } as never)
  expect(told).toBe(`the plan\n\n${compactInstructions}`)

  await $.session.compact({ trigger: 'auto', messages, agentId: 'a1' } as never)
  expect(told).toBeUndefined()
})

test('a filling context points the main loop at the handoff skill once per fill, never a subagent', async ($, on) => {
  let tokens = 200_000 // of a 1M window that compacts at 370k
  const messages = [{ role: 'user' as const, text: 'the summary', toolUses: [] }]
  on('session.compact', async () => ({ messages }))
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  let first = 'the first prompt'
  on('session.messages', async () => ({ value: [{ role: 'user', content: first }] }) as never)
  on('prompt.submit', async (_$, e) => ({ text: (e as { text: string }).text }) as never)
  on('session.usage', async () => ({ value: { startedAt: 0, context: { tokens, window: 1_000_000, percent: tokens / 10_000, breakdown: { autoCompactThreshold: 370_000 } }, rateLimits: {}, cost: {} } }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: { content: [], isError: false }, isError: false, text: '' }) as never)
  const run = async (agentId?: string) => context(await $.tool.call({ tool: 'Bash', command: 'ls', agentId } as never))

  expect(await run()).toBe('')
  tokens = 280_000
  expect(await run('a1')).toBe('')
  expect(await run()).toContain('76% of the way to auto-compaction')
  expect(await run()).toBe('')

  await $.prompt.submit({ text: 'keep going' } as never)
  first = 'the summary' // compacted: the next request opens on the summary
  await $.prompt.submit({ text: 'and the nav' } as never)
  expect(await run()).toContain('handoff skill')
})
