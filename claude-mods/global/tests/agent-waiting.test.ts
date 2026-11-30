import { expect, test } from 'claude-code/testing'

import { withWaitingRule } from '../hooks/agent-waiting'

test('agent waiting: a background brief gets the rule once', async () => {
  const once = withWaitingRule('Move the vacuum.')
  expect(once.startsWith('Move the vacuum.')).toBe(true)
  expect(once).toContain('never end your turn to wait')
  expect(withWaitingRule(once)).toBe(once)
})
