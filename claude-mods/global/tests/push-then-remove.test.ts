import { expect, test } from 'claude-code/testing'

import { pushesAndRemovesWorktree } from '../hooks/push-then-remove'

test('a push and a worktree removal in one command are caught', async () => {
  // the 2026-12-03 command: the pipe hid the rejected push from the &&
  expect(pushesAndRemovesWorktree('git commit -q -am x && git push -q origin HEAD:main 2>&1 | grep -v pre-push; git log --oneline -1 && git worktree remove $W && git branch -D -q b')).toBe(true)
  expect(pushesAndRemovesWorktree('git -C $W push origin HEAD:main && git -C /repo worktree remove $W')).toBe(true)
  expect(pushesAndRemovesWorktree('git push; git worktree remove --force .claude/worktrees/x')).toBe(true)
})

test('a push alone, a removal alone and other git commands pass', async () => {
  expect(pushesAndRemovesWorktree('git push origin HEAD:main')).toBe(false)
  expect(pushesAndRemovesWorktree('git -C /repo worktree remove /repo/.claude/worktrees/x && git -C /repo branch -D -q x')).toBe(false)
  expect(pushesAndRemovesWorktree('git worktree add -q .claude/worktrees/x -b x origin/main && git -C x push origin HEAD:main')).toBe(false)
  expect(pushesAndRemovesWorktree('git log --grep push && git worktree list')).toBe(false)
})
