import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { blockingFiles, pushDir, staleNote } from '../hooks/main-sync'

test('a push runs where its -C or last cd points, else in the session cwd', async () => {
  expect(pushDir('git status', '/r', '/Users/j')).toBe(null)
  expect(pushDir('git push origin HEAD:main', '/r/wt', '/Users/j')).toBe('/r/wt')
  expect(pushDir('git -C /r/wt push -q', '/r', '/Users/j')).toBe('/r/wt')
  expect(pushDir('cd ~/r-wt && git commit -qm x && git push origin HEAD:main', '/r', '/Users/j')).toBe('/Users/j/r-wt')
  expect(pushDir('W=~/r-wt && git worktree add $W && cd $W && git push origin HEAD:main 2>&1 | tail -1', '/r', '/Users/j')).toBe('/Users/j/r-wt')
  expect(pushDir('cd "$(git rev-parse --show-toplevel)" && git push', '/r/wt', '/Users/j')).toBe('/r/wt')
})

// git as the engine runs it: a worktree at /r/wt of the main checkout /r, which is 2 behind.
function fakeGit(on: On, mergeStderr: string, ran: string[][], hookOutput = '', unreadable = '') {
  on('session.cwd', async () => ({ value: '/r' }) as never)
  on('session.id', async () => ({ value: 's1' }) as never)
  // register.ts redraws the status bar after any git command; no other sessions are live.
  on('fs.list', async () => ({ value: [] }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async (_$, e) => {
    if ((e as { path: string }).path === unreadable) throw new Error('EACCES')
    return { value: { kind: 'dir' } } as never
  })
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'pushed' }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    ran.push(argv)
    const sub = argv[3]
    const stdout = sub === 'worktree' ? 'worktree /r\nHEAD a\n\nworktree /r/wt\nHEAD b\n' : sub === 'rev-list' ? '2\n' : ''
    const refused = sub === 'merge' && mergeStderr !== ''
    const stderr = refused ? mergeStderr : sub === 'merge' ? hookOutput : ''
    return { value: { exitCode: refused ? 1 : 0, stdout, stderr } } as never
  })
}

const merges = (ran: string[][]) => ran.filter(a => a[3] === 'merge').map(a => a[2])

test('a push from a worktree fast-forwards a clean main checkout without a note', async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, '', ran)
  const result = (await $.tool.call({ tool: 'Bash', command: 'git -C /r/wt push origin HEAD:main' })) as { context?: string[] }
  expect(merges(ran)).toEqual(['/r'])
  expect((result.context ?? []).join('\n')).not.toContain('Main checkout sync')
})

test("the main checkout's post-merge hook output reaches the session", async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, '', ran, '[post-merge] report code changed: rendering the newest real snapshot\n1 failed in 9.1s\n')
  const result = (await $.tool.call({ tool: 'Bash', command: 'git -C /r/wt push origin HEAD:main' })) as { context?: string[] }
  const note = result.context?.join('\n') ?? ''
  expect(note).toContain('fast-forwarded /r by 2 commits')
  expect(note).toContain('Its post-merge hook said:\n[post-merge] report code changed')
  expect(note).toContain('1 failed in 9.1s')
})

test("another session's edits to a file the push changes: git refuses, and Joe isn't asked", async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, 'error: Your local changes to the following files would be overwritten by merge:\n\thooks/x.ts\n', ran)
  const result = (await $.tool.call({ tool: 'Bash', command: 'git -C /r/wt push origin HEAD:main' })) as { context?: string[] }
  expect(merges(ran)).toEqual(['/r'])
  const note = result.context?.join('\n') ?? ''
  expect(note).toContain('next push retries')
  expect(note).not.toContain('Tell Joe')
})

test('a push from the main checkout itself leaves it alone', async ($, on) => {
  const ran: string[][] = []
  fakeGit(on, '', ran)
  await $.tool.call({ tool: 'Bash', command: 'git push' })
  expect(merges(ran)).toEqual([])
})

test('a fast-forward blocked by a stale edit names the file instead of waiting on the next push', async () => {
  // 2026-12-18: rule-reversals.md, edited 12-17 14:21 and never committed, held claude-skills 118 commits behind.
  const stderr = 'error: Your local changes to the following files would be overwritten by merge:\n\tknowledge/homelab/rule-reversals.md\nPlease commit your changes or stash them before you merge.\nAborting'
  expect(blockingFiles(stderr)).toEqual(['knowledge/homelab/rule-reversals.md'])
  expect(staleNote('/Users/j/claude-skills', '118 commits', ['knowledge/homelab/rule-reversals.md'])).toContain('rule-reversals.md there has an uncommitted edit')
})

test('an edit whose age cannot be read says so instead of passing as another session at work', async ($, on) => {
  fakeGit(on, 'error: Your local changes to the following files would be overwritten by merge:\n\thooks/x.ts\n', [], '', '/r/hooks/x.ts')
  const toasts: string[] = []
  on('ui.toast', async (_$, e) => {
    toasts.push((e as { text: string }).text)
    return { value: undefined } as never
  })
  await $.tool.call({ tool: 'Bash', command: 'git -C /r/wt push origin HEAD:main' })
  expect(toasts.join('\n')).toContain('checking how old the edit to /r/hooks/x.ts is failed')
})
