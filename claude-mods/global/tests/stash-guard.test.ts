import { expect, test } from 'claude-code/testing'

import { unsafeStash } from '../hooks/stash-guard'

test('unnamed stashes and pops of the top entry are refused', async () => {
  expect(unsafeStash('git stash')).toBe('an unnamed stash')
  expect(unsafeStash('git stash -u')).toBe('an unnamed stash')
  expect(unsafeStash('git -C /r stash push -q')).toBe('an unnamed stash')
  expect(unsafeStash('git stash && git pull --rebase && git stash pop')).toBe('an unnamed stash')
  expect(unsafeStash('git stash pop')).toBe('`git stash pop` with no stash named')
  expect(unsafeStash('git stash apply -q')).toBe('`git stash apply` with no stash named')
  expect(unsafeStash('git stash clear')).toBe('`git stash clear`')
})

test('named stashes, explicit entries and reads pass', async () => {
  expect(unsafeStash('git stash push -u -m "wt-fix-1"')).toBe(null)
  expect(unsafeStash('git stash -um wip')).toBe(null)
  expect(unsafeStash('git stash push --message=wip')).toBe(null)
  expect(unsafeStash('git stash save "old style"')).toBe(null)
  expect(unsafeStash('git stash apply 1a2b3c4')).toBe(null)
  expect(unsafeStash('git stash pop -q stash@{2}')).toBe(null)
  expect(unsafeStash("git stash list --format='%H %gs'")).toBe(null)
  expect(unsafeStash('git log --grep stash')).toBe(null)
  expect(unsafeStash('echo "git stash"')).toBe(null)
})
