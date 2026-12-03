import { expect, test } from 'claude-code/testing'

import { watchInterval } from '../hooks/gh-watch'

test('a gh run watch reports the interval it polls at, 3 s when unset', async () => {
  // 2026-12-03: the watcher that, with others, used up the API limit
  expect(watchInterval('gh run watch 47041002204 --exit-status >/dev/null 2>&1; echo exit $?')).toBe(3)
  expect(watchInterval('gh run watch 1 --interval 60')).toBe(60)
  expect(watchInterval('gh run watch 1 --interval=45 --exit-status')).toBe(45)
  expect(watchInterval('gh run watch 1 -i 10')).toBe(10)
  expect(watchInterval('cd /r && gh run watch 1 -i30')).toBe(30)
})

test('other gh commands watch nothing', async () => {
  expect(watchInterval('gh run view 1 --json status')).toBe(null)
  expect(watchInterval('gh run list --limit 3')).toBe(null)
  expect(watchInterval('echo "gh run watch"')).toBe(null)
  // an interval in a variable can't be read, so it passes
  expect(watchInterval('gh run watch 1 --interval "$WAIT"')).toBe(null)
})
