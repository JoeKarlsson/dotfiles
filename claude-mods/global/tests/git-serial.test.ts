import { expect, test } from 'claude-code/testing'

import { inTurn, writesGit } from '../hooks/git-serial'

test('git writes are recognized, reads and other commands are not', async () => {
  expect(writesGit('git commit -qm x -- a.ts')).toBe(true)
  expect(writesGit('git -C /r push origin HEAD:main')).toBe(true)
  expect(writesGit('git fetch -q && git rebase origin/main')).toBe(true)
  expect(writesGit('git log --oneline -3')).toBe(false)
  expect(writesGit('git status --short')).toBe(false)
  expect(writesGit('npm run build')).toBe(false)
})

// d7e3135f (2026-11-28): commit, fetch, rebase and push sent as one parallel batch collided on index.lock.
test('queued calls run one at a time, in the order sent, past a failure', async () => {
  const started: string[] = []
  const finish: Record<string, (ok: boolean) => void> = {}
  const step = (name: string) => () =>
    new Promise<string>((resolve, reject) => {
      started.push(name)
      finish[name] = ok => (ok ? resolve(name) : reject(new Error(name)))
    })
  const settle = async () => { for (let i = 0; i < 10; i++) await null }
  const all = Promise.allSettled([inTurn('main', step('commit')), inTurn('main', step('fetch')), inTurn('main', step('push'))])
  const other = inTurn('agent-1', step('agent push'))
  await settle()
  expect(started).toEqual(['commit', 'agent push'])
  finish['agent push']?.(true)
  await other
  finish.commit?.(false)
  await settle()
  expect(started).toEqual(['commit', 'agent push', 'fetch'])
  finish.fetch?.(true)
  await settle()
  finish.push?.(true)
  expect((await all).map(r => r.status)).toEqual(['rejected', 'fulfilled', 'fulfilled'])
})
