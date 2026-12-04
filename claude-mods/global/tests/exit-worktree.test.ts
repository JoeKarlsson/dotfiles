import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { exitNote, pidsWithCwdIn } from '../hooks/exit-worktree'

// The refusal joekarlsson.com session c374236f got right after pushing HEAD:main (2026-12-03), verbatim.
const REFUSED = '<tool_use_error>Worktree has 2 commits on “worktree-script-vs-screen-charts”. Removing will discard this work permanently. Confirm with the user, then re-invoke with discard_changes: true — or use action: "keep" to preserve the worktree.</tool_use_error>'

test('pushed and clean: says discarding is safe', async () => {
  const note = exitNote('2', 'wt', '  origin/HEAD -> origin/main\n  origin/main\n', '')
  expect(note).toContain('already on origin/main')
  expect(note).toContain('discard_changes: true')
})

test('on no remote: says not to discard', async () => {
  const note = exitNote('2', 'wt', '', '')
  expect(note).toContain('exist only here')
  expect(note).toContain("don't pass discard_changes")
})

test('pushed but with uncommitted changes: names them', async () => {
  const note = exitNote('1', 'wt', '  origin/main\n', ' M a.ts\n?? b.ts\n')
  expect(note).toContain('2 uncommitted change(s) (M a.ts, ?? b.ts)')
  expect(note).not.toContain('re-run ExitWorktree')
})

function fakeRefusal(on: On, ran: string[][], fetchExit = 0) {
  on('session.cwd', async () => ({ value: '/r/.claude/worktrees/wt' }) as never)
  on('tool.call', { tool: 'ExitWorktree' }, async () => ({ result: { content: [], isError: true }, isError: true, text: REFUSED }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    ran.push(argv)
    return { value: { exitCode: argv[3] === 'fetch' ? fetchExit : 0, stdout: argv[3] === 'branch' ? '  origin/main\n' : '', stderr: '' } } as never
  })
  on('ui.toast', async () => ({ value: undefined }) as never)
}

test('the note rides along on the refusal, read from the session worktree after a prune', async ($, on) => {
  const ran: string[][] = []
  fakeRefusal(on, ran)
  const result = (await $.tool.call({ tool: 'ExitWorktree', action: 'remove' } as never)) as { context?: string[] }
  expect(result.context?.join()).toContain('all 2 commit(s) on worktree-script-vs-screen-charts are already on origin/main')
  expect(ran.every(a => a[2] === '/r/.claude/worktrees/wt')).toBe(true)
  expect(ran[0]?.slice(3)).toEqual(['fetch', '--prune', '-q', 'origin'])
})

test('offline, the plain warning stands with no note', async ($, on) => {
  fakeRefusal(on, [], 128)
  const result = (await $.tool.call({ tool: 'ExitWorktree', action: 'remove' } as never)) as { context?: string[] }
  expect(result.context ?? []).toEqual([])
})

const KEPT = 'Exited worktree but could not remove it. It is kept at “/r/.claude/worktrees/wt”. Session is now back in “/r”.'

test('reads the PIDs whose working directory is inside the worktree', async () => {
  const lsof = 'p10\nfcwd\nn/r/.claude/worktrees/wt\np11\nfcwd\nn/elsewhere\np12\nfcwd\nn/r/.claude/worktrees/wt/macos\n'
  expect(pidsWithCwdIn(lsof, '/r/.claude/worktrees/wt')).toEqual(['10', '12'])
})

test('a kept worktree: stops its sourcekit-lsp and builds, then deletes the folder', async ($, on) => {
  const ran: string[][] = []
  on('tool.call', { tool: 'ExitWorktree' }, async () => ({ result: { content: [] }, text: KEPT }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    ran.push(argv)
    const out: Record<string, string> = {
      '/usr/bin/pgrep -x sourcekit-lsp': '10\n11\n',
      '/usr/sbin/lsof': 'p10\nfcwd\nn/elsewhere\np11\nfcwd\nn/r/.claude/worktrees/wt\n',
      '/usr/bin/pgrep -f ': '20\n',
    }
    const key = Object.keys(out).find(k => argv.join(' ').startsWith(k))
    return { value: { exitCode: 0, stdout: key ? out[key] : '', stderr: '' } } as never
  })
  const result = (await $.tool.call({ tool: 'ExitWorktree', action: 'remove' } as never)) as { context?: string[] }
  expect(ran).toContainEqual(['/bin/kill', '-9', '11', '20'])
  expect(ran).toContainEqual(['/bin/rm', '-rf', '/r/.claude/worktrees/wt'])
  expect(result.context?.join()).toContain('stopped 2 process(es)')
  const pattern = new RegExp(ran.find(a => a[1] === '-f')?.[2] ?? 'missing')
  expect(pattern.test('swift-build --scratch-path /r/.claude/worktrees/wt/macos/.build/index-build')).toBe(true)
  expect(pattern.test('code /r/.claude/worktrees/wt/README.md')).toBe(false)
  expect(pattern.test('swift-build --scratch-path /r/xclaude/worktrees/wt/macos/.build/x')).toBe(false)
})
