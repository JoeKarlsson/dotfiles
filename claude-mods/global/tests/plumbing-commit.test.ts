import { expect, test } from 'claude-code/testing'

import { plumbingCommit } from '../hooks/plumbing-commit'

test('commits built around the pre-commit hooks are refused', async () => {
  // the 2026-12-04 route: a temporary index, write-tree, commit-tree, push
  expect(plumbingCommit('GIT_INDEX_FILE=/tmp/idx git read-tree origin/main')).toBe('a custom GIT_INDEX_FILE')
  expect(plumbingCommit('GIT_DIR=.git GIT_INDEX_FILE=/tmp/idx git add -A')).toBe('a custom GIT_INDEX_FILE')
  expect(plumbingCommit('export GIT_INDEX_FILE=/tmp/idx')).toBe('a custom GIT_INDEX_FILE')
  expect(plumbingCommit('env GIT_INDEX_FILE=/tmp/idx git write-tree')).toBe('a custom GIT_INDEX_FILE')
  expect(plumbingCommit('env -i HOME=/h GIT_INDEX_FILE=/tmp/idx git write-tree')).toBe('a custom GIT_INDEX_FILE')
  expect(plumbingCommit('GIT_INDEX_FILE=/tmp/idx')).toBe('a custom GIT_INDEX_FILE')
  expect(plumbingCommit('git commit-tree -S abc123 -p origin/main -m "x"')).toBe('`git commit-tree`')
  expect(plumbingCommit('C=$(git commit-tree t -p HEAD -m x) && git push origin $C:main')).toBe('`git commit-tree`')
})

test('git options before commit-tree are skipped, in linear time', async () => {
  expect(plumbingCommit('git -C /repo -c user.name=x commit-tree t -m x')).toBe('`git commit-tree`')
  expect(plumbingCommit('git -C/repo --no-pager commit-tree t -m x')).toBe('`git commit-tree`')
  // code-scanning js/redos (dotfiles alert 8): the -C and -<opt> alternatives overlapped,
  // so "git" + " -C -!" repeated backtracked exponentially and hung the hook
  const started = Date.now()
  expect(plumbingCommit('git' + ' -C -!'.repeat(30) + ' x')).toBe(null)
  expect(Date.now() - started).toBeLessThan(500)
})

test('plain commits, unsetting the index and mentions pass', async () => {
  expect(plumbingCommit('git commit -m "fix: x" && git push origin HEAD:main')).toBe(null)
  expect(plumbingCommit('env -u GIT_INDEX_FILE git status')).toBe(null)
  expect(plumbingCommit('unset GIT_DIR GIT_INDEX_FILE')).toBe(null)
  expect(plumbingCommit('grep -rn GIT_INDEX_FILE= scripts')).toBe(null)
  expect(plumbingCommit('git log --grep commit-tree')).toBe(null)
})
