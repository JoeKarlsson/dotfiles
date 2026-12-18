import { expect, test } from 'claude-code/testing'

import { deletedScripts, deletes1PasswordItem, wrapperTarget } from '../hooks/delete-guard'

// 2026-12-18: ~/.local/bin/hermes exec'd a deleted ~/.cache/hermes-ci-fix clone and was refused
test('delete guard: what can no longer run passes', async ($, on) => {
  expect(deletedScripts('rm -rf /Users/j/.cache/claude-worktrees/x/scripts/a.sh')).toEqual([])
  expect(wrapperTarget('#!/bin/sh\nexec /Users/j/.cache/h/bin/hermes "$@"\n')).toBe('/Users/j/.cache/h/bin/hermes')
  expect(wrapperTarget('#!/bin/sh\nset -e\nexec /usr/bin/x "$@"\n')).toBe(undefined)
  expect(wrapperTarget('#!/usr/bin/env python3\nprint(1)\n')).toBe(undefined)

  const gone = new Set(['/Users/j/.cache/h/bin/hermes', '/Users/j/.local/bin/dangling'])
  const links = new Set(['/Users/j/.local/bin/dangling', '/Users/j/.local/bin/live-link'])
  const bodies: Record<string, string> = {
    '/Users/j/.local/bin/hermes': '#!/bin/sh\nexec /Users/j/.cache/h/bin/hermes "$@"\n',
    '/Users/j/.local/bin/live': '#!/bin/sh\nexec /usr/bin/true "$@"\n',
  }
  on('session.cwd', async () => ({ value: '/Users/j' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: false }) as never)
  on('ui.toast', async () => ({ value: undefined }) as never)
  on('process.run', async (_$, e) => {
    const [cmd, a, b = '', c = ''] = (e as { argv: string[] }).argv
    const code =
      cmd === 'git' ? (a === '-C' && b && c === 'ls-files' ? 0 : 1)
      : cmd === 'test' && a === '-L' ? (links.has(b) ? 0 : 1)
      : cmd === 'test' && a === '-e' ? (gone.has(b) ? 1 : 0)
      : 0
    return { value: { exitCode: code, stdout: cmd === 'head' ? (bodies[c] ?? '') : '', stderr: '' } } as never
  })
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  const deny = async (command: string) => ((await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }).deny
  expect(await deny('rm /Users/j/.local/bin/hermes')).toBe(undefined)
  expect(await deny('rm /Users/j/.local/bin/dangling')).toBe(undefined)
  // ~ and $HOME resolve to the real path (the live run of 2026-12-18 checked /cwd/~/.local/bin/...)
  expect(await deny('rm ~/.local/bin/hermes')).toBe(undefined)
  expect(await deny('rm $HOME/.local/bin/dangling')).toBe(undefined)
  expect(await deny('rm ~/.local/bin/live')).toContain('live')
  // a wrapper or link whose target still runs is a tool Joe may use: still needs a reason
  expect(await deny('rm /Users/j/.local/bin/live')).toContain('live')
  expect(await deny('rm /Users/j/.local/bin/live-link')).toContain('live-link')
})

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

// Context audit 2026-12-13 trial: 113 refusals in 77 sessions; these were false ones.
test('delete guard: scratch behind a variable, macOS TMPDIR and heredoc code pass', async () => {
  // c98037b7, 008c3078: the scratchpad behind $S
  expect(deletedScripts('S=/private/tmp/claude-502/s/4/scratchpad; rm -rf $S/wheel $S/*.py $S/*.sh; ls $S')).toEqual([])
  expect(deletedScripts('D=/private/tmp/claude-502/s/4/scratchpad; rm -f ${D}/agq.py')).toEqual([])
  expect(deletedScripts('S=/Users/j/repo; rm -f $S/tools/run.sh')).toEqual(['$S/tools/run.sh'])
  // e32ca0d6: mktemp -d on macOS
  expect(deletedScripts('rm /var/folders/3h/h2j/T/tmp.koQ/build_insights.py')).toEqual([])
  // 9df49892, 20b6e04a: a python heredoc editing a file whose text mentions rm
  expect(deletedScripts("python3 - <<'EOF'\np='.githooks/pre-commit'\ns='''\nrm -f .githooks/tests/x.sh\n'''\nEOF")).toEqual([])
  expect(deletedScripts("bash <<'EOF'\nrm -f scripts/x.sh\nEOF")).toEqual(['scripts/x.sh'])
})

test('delete guard: a file git does not track or ignore is the session\'s own scratch', async ($, on) => {
  // 54fbd57e, 0db33ac2, bd55396a: probes the session wrote into the repo minutes before
  on('session.cwd', async () => ({ value: '/Users/j/site' }) as never)
  on('fs.exists', async () => ({ value: false }) as never)
  on('ui.toast', async () => ({ value: undefined }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    const file = argv.join(' ')
    const untracked = /zz-|\.tmp\.|shot/.test(file)
    const ignored = file.includes('.mac-dev')
    const code = argv.includes('ls-files') ? (untracked || ignored ? 1 : 0) : argv.includes('check-ignore') ? (ignored ? 0 : 1) : 0
    return { value: { exitCode: code, stdout: '', stderr: '' } } as never
  })
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  const deny = async (command: string) => ((await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }).deny
  expect(await deny('cp /tmp/s/live-shot.mjs ./.live-shot.tmp.mjs && node ./.live-shot.tmp.mjs; rm ./.live-shot.tmp.mjs')).toBe(undefined)
  expect(await deny('rm tests/zz-debug.spec.mjs && npx playwright test')).toBe(undefined)
  // tracked, or ignored local tooling Joe may run by hand, still needs a reason
  expect(await deny('git rm -q domains/proxmox/scripts/verify-media.sh')).toContain('verify-media.sh')
  expect(await deny('rm /Users/j/app/.mac-dev/shot.sh')).toContain('shot.sh')
})
