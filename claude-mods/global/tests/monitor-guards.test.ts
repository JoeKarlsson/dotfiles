import { expect, test } from 'claude-code/testing'

// Monitor runs shell commands as well as Bash, so a guard that matched only Bash missed them
// (Claude Code mods docs, 2026-12-28; found in the context audit 2026-12-30).
test('the blocking guards refuse the same command through Monitor', async ($, on) => {
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('tool.call', { tool: 'Monitor' }, async () => ({ result: { content: [], isError: false }, isError: false, text: '' }) as never)
  const deny = async (command?: string) =>
    ((await $.tool.call({ tool: 'Monitor', command, description: 'watch' } as never)) as { deny?: string }).deny
  expect(await deny('git stash')).toContain('stash')
  expect(await deny('lp a.pdf')).toContain('print')
  expect(await deny('op item delete abc')).toBeDefined()
  expect(await deny('until test -f done; do sleep 5; done')).toBe(undefined)
  expect(await deny(undefined)).toBe(undefined)
})
