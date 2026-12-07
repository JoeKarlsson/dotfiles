import { expect, test } from 'claude-code/testing'

import { deletedScripts } from '../hooks/delete-guard'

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
