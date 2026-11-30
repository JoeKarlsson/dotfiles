import { expect, test } from 'claude-code/testing'

import { inMain, parseWorktrees } from '../hooks/git'
import { commitDirectory } from '../hooks/parallel-sessions'

test('every commit is caught, with or without -- <paths>', async () => {
  expect(commitDirectory('git commit -m "fix: X"')).toBe(null)
  expect(commitDirectory('git -C ~/repo commit -am wip')).toBe('~/repo')
  expect(commitDirectory('git commit -m "fix: X" -- a.ts b.ts')).toBe(null)
  expect(commitDirectory('git commit --only -q -m y -- a.ts')).toBe(null)
  expect(commitDirectory('git log --grep commit')).toBe(undefined)
  expect(commitDirectory('git add x && git commit -m y; git push')).toBe(null)
  // a ; & | inside the quoted message must not end the command early
  expect(commitDirectory('cd /r && git commit -m "fix: a; cd /x" -- a.ts')).toBe('/r')
  expect(commitDirectory('git commit -m "a; b"')).toBe(null)
})

test('a cd before the commit sets its directory; unreadable paths fail open', async () => {
  expect(commitDirectory('cd /tmp/clones && git -C repo commit -am wip')).toBe('/tmp/clones/repo')
  expect(commitDirectory('cd /tmp/clones/repo && git commit -m y')).toBe('/tmp/clones/repo')
  expect(commitDirectory('cd /a && git -C /b commit -m y')).toBe('/b')
  expect(commitDirectory('cd sub; git commit -m y')).toBe('sub')
  expect(commitDirectory('cd /a && git commit -m y -- x; cd /b')).toBe('/a')
  expect(commitDirectory('git -C $r commit -am wip')).toBe(undefined)
  expect(commitDirectory('cd "$B" && git commit -m y')).toBe(undefined)
})

test('worktrees under the main checkout are not the main checkout', async () => {
  const co = parseWorktrees(
    'worktree /r\nHEAD abc\nbranch refs/heads/main\n\nworktree /r/.claude/worktrees/a\nHEAD def\nbranch refs/heads/a\n',
  )
  expect(co).toEqual({ main: '/r', worktrees: ['/r/.claude/worktrees/a'] })
  expect(inMain('/r/src/x.ts', co!)).toBe(true)
  expect(inMain('/r/.claude/worktrees/a/src/x.ts', co!)).toBe(false)
  expect(inMain('/rx/y', co!)).toBe(false)
})
