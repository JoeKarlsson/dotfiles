import { expect, test } from 'claude-code/testing'

import { deletedScripts, deletes1PasswordItem } from '../hooks/delete-guard'

test('delete guard: deleting a script or hook from a repo needs a reason', async () => {
  // The 2026-12-06 deletion of the secrets backup script
  expect(deletedScripts('git rm scripts/backup-secrets-to-1password.py scripts/test_backup_secrets_to_1password.py')).toHaveLength(2)
  expect(deletedScripts('git -C /r rm -q .claude/hooks/credential-backup-reminder.py')).toEqual(['.claude/hooks/credential-backup-reminder.py'])
  expect(deletedScripts('rm -f domains/x/bin/sync-music')).toEqual(['domains/x/bin/sync-music'])
  expect(deletedScripts('cd /r && rm tools/report.sh && git add -A')).toEqual(['tools/report.sh'])
})

test('delete guard: what passes', async () => {
  expect(deletedScripts('git rm scripts/old.sh # delete-ok: my change replaced it with new.sh')).toEqual([])
  expect(deletedScripts('rm -f /private/tmp/claude-502/s/1/scratchpad/fix.py /tmp/x.sh')).toEqual([])
  expect(deletedScripts('rm -rf node_modules/foo/index.js docs/old.md data.json')).toEqual([])
  expect(deletedScripts('git rm --cached notes.md')).toEqual([])
  expect(deletedScripts('git log -- scripts/x.sh && echo rm scripts/x.sh')).toEqual([])
  // Relative paths in the scratchpad, by a cd in the line or the session's cwd (2026-12-06 misfire)
  expect(deletedScripts('cd /private/tmp/claude-502/s/1/scratchpad && rm -f fix.py probe.sh && ls')).toEqual([])
  expect(deletedScripts('rm -f fix.py', '/private/tmp/claude-502/s/1/scratchpad')).toEqual([])
  expect(deletedScripts('rm scripts/x.sh', '/Users/j/repo')).toEqual(['scripts/x.sh'])
})

test('delete guard: a 1Password item or document is archived, never deleted', async () => {
  // The 2026-12-07 deletes of the notifiarr and 192.168.0.180 logins
  expect(deletes1PasswordItem('for i in a b; do op --account my.1password.com item delete $i && echo deleted $i; done')).toBe(true)
  expect(deletes1PasswordItem('op item delete abc --vault Personal')).toBe(true)
  expect(deletes1PasswordItem('op document delete abc')).toBe(true)
  expect(deletes1PasswordItem('/opt/homebrew/bin/op item delete abc')).toBe(true)
  expect(deletes1PasswordItem('op --account my.1password.com item delete abc --archive && echo ok')).toBe(false)
  expect(deletes1PasswordItem('op item get abc --include-archive && op item list')).toBe(false)
  expect(deletes1PasswordItem('grep -n "op item delete" scripts/x.py')).toBe(false)
})

test('delete guard: the hook refuses a plain op delete and lets an archive run', async ($, on) => {
  on('session.cwd', async () => ({ value: '/tmp' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  const run = async (command: string) => (await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }
  expect((await run('op item delete abc')).deny).toContain('--archive')
  expect((await run('op item delete abc --archive')).deny).toBe(undefined)
})
