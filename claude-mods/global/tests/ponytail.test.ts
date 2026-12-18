import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { codeLines, commitDir, isCodeFile, isCommit, isRevert, recordCommit, resetPonytail, skillName, takeReviewNotes } from '../hooks/ponytail'

test('code files: source yes, docs, data and vendored code no', async () => {
  expect(isCodeFile('/r/scripts/newsletter.py')).toBe(true)
  expect(isCodeFile('/r/opentofu/services/x/provision.sh.tpl')).toBe(true)
  expect(isCodeFile('/r/hooks/ponytail.ts')).toBe(true)
  expect(isCodeFile('/r/README.md')).toBe(false)
  expect(isCodeFile('/r/config.json')).toBe(false)
  expect(isCodeFile('/r/web/node_modules/x/index.js')).toBe(false)
})

test('commit detection: real commits only', async () => {
  expect(isCommit('git commit -m "feat: X"')).toBe(true)
  expect(isCommit('git -C ~/r commit -q -m "fix: Y" && git push')).toBe(true)
  expect(isCommit('git add a && git commit --only -m "x" -- a')).toBe(true)
  expect(isCommit('git log --grep commit')).toBe(false)
  expect(isCommit('git commit --dry-run')).toBe(false)
})

test('commit dir: -C, then a leading cd, then cwd', async () => {
  expect(commitDir('git -C /a/b commit -m x', '/cwd')).toBe('/a/b')
  expect(commitDir('cd /c/d && git commit -m x', '/cwd')).toBe('/c/d')
  expect(commitDir('git commit -m x', '/cwd')).toBe('/cwd')
  expect(commitDir('git -C sub commit -m x', '/cwd')).toBe('/cwd/sub')
})

test('code lines count code files and skip binaries and docs', async () => {
  const numstat = '10\t2\tsrc/a.py\n5\t5\tREADME.md\n-\t-\timg.png\n3\t0\thooks/b.ts\n'
  expect(codeLines(numstat)).toEqual({ lines: 15, files: 2 })
})

test('skill names drop a plugin prefix', async () => {
  expect(skillName('ponytail')).toBe('ponytail')
  expect(skillName('someplugin:ponytail-review')).toBe('ponytail-review')
})

test('restored files and reverts do not ask for a review', async () => {
  const numstat = '120\t0\tscripts/backup.py\n3\t1\tsrc/a.py\n'
  expect(codeLines(numstat, new Set(['scripts/backup.py']))).toEqual({ lines: 4, files: 1 })
  expect(isRevert('Revert "feat: X"')).toBe(true)
  expect(isRevert('fix: Revert the pin')).toBe(false)
})

// git as the engine runs it: each commit moves HEAD on by one and adds 60 lines of code.
function fakeRepo(on: On) {
  let commits = 0
  on('session.cwd', async () => ({ value: '/r' }) as never)
  on('session.id', async () => ({ value: 's1' }) as never)
  on('fs.list', async () => ({ value: [] }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async () => ({ value: { kind: 'dir' } }) as never)
  on('tool.call', { tool: 'Bash' }, async () => { commits += 1; return { result: 'committed' } as never })
  on('tool.call', { tool: 'Skill' }, async () => ({ result: 'reviewed' }) as never)
  on('process.run', async (_$, e) => {
    const args = (e as { argv: string[] }).argv.slice(3)
    const stdout = args[0] === 'rev-parse' ? `c${commits}\n` : args.includes('--numstat') ? 'feat: X\n15\t0\tsrc/a.py\n' : ''
    return { value: { exitCode: 0, stdout, stderr: '' } } as never
  })
}

test('commits in a task get no note of their own', async ($, on) => {
  fakeRepo(on)
  const first = (await $.tool.call({ tool: 'Bash', command: 'git commit -m "feat: A"' })) as { context?: string[] }
  expect((first.context ?? []).join('\n')).not.toContain('Code review')
})

test("a task's commits add up to one review note per repo at the turn end", async () => {
  resetPonytail()
  recordCommit('/r', 'c0', 'c1', 15, 1)
  recordCommit('/r', 'c1', 'c2', 15, 1)
  recordCommit('/s', 'd0', 'd1', 5, 1)
  const notes = takeReviewNotes()
  expect(notes.length).toBe(1)
  expect(notes[0]).toContain('30 lines of code in /r (c0..c2)')
  expect(notes[0]).toContain('Review that range once, inline')
  expect(takeReviewNotes()).toEqual([])
  recordCommit('/s', 'd1', 'd2', 60, 2)
  expect(takeReviewNotes()[0]).toContain('Run the ponytail-review skill once on that range')
})
