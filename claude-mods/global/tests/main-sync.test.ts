import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { pushDir } from '../hooks/main-sync'

test('a push runs where its -C or last cd points, else in the session cwd', async () => {
  expect(pushDir('git status', '/r', '/Users/j')).toBe(null)
  expect(pushDir('git push origin HEAD:main', '/r/wt', '/Users/j')).toBe('/r/wt')
  expect(pushDir('git -C /r/wt push -q', '/r', '/Users/j')).toBe('/r/wt')
  expect(pushDir('cd ~/r-wt && git commit -qm x && git push origin HEAD:main', '/r', '/Users/j')).toBe('/Users/j/r-wt')
  expect(pushDir('W=~/r-wt && git worktree add $W && cd $W && git push origin HEAD:main 2>&1 | tail -1', '/r', '/Users/j')).toBe('/Users/j/r-wt')
  expect(pushDir('cd "$(git rev-parse --show-toplevel)" && git push', '/r/wt', '/Users/j')).toBe('/r/wt')
})

// git as the engine runs it: a worktree at /r/wt of the main checkout /r, which is 2 behind.
function fakeGit(on: On, dirty: string, ran: string[][]) {
  on('session.cwd', async () => ({ value: '/r' }) as never)
  on('session.id', async () => ({ value: 's1' }) as never)
  // register.ts redraws the status bar after any git command; no other sessions are live.
  on('fs.list', async () => ({ value: [] }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async () => ({ value: { kind: 'dir' } }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'pushed' }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    ran.push(argv)
    const sub = argv[3]
    const stdout = sub === 'worktree' ? 'worktree /r\nHEAD a\n\nworktree /r/wt\nHEAD b\n' : sub === 'rev-list' ? '2\n' : sub === 'status' ? dirty : ''
    return { value: { exitCode: 0, stdout, stderr: '' } } as never
  })
}

const merges = (ran: string[][]) => ran.filter(a => a[3] === 'merge').map(a => a[2])

test('a push from a worktree fast-forwards a clean main checkout', async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, '', ran)
  const result = (await $.tool.call({ tool: 'Bash', command: 'git -C /r/wt push origin HEAD:main' })) as { context?: string[] }
  expect(merges(ran)).toEqual(['/r'])
  expect(result.context?.join('\n')).toContain('fast-forwarded /r by 2 commits')
})

test("a main checkout with another session's changes is named, not touched", async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, ' M hooks/x.ts\n', ran)
  const result = (await $.tool.call({ tool: 'Bash', command: 'git -C /r/wt push origin HEAD:main' })) as { context?: string[] }
  expect(merges(ran)).toEqual([])
  expect(result.context?.join('\n')).toContain('was not fast-forwarded')
})

test('a push from the main checkout itself leaves it alone', async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, '', ran)
  await $.tool.call({ tool: 'Bash', command: 'git push' })
  expect(merges(ran)).toEqual([])
})
