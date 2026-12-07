import { expect, test } from 'claude-code/testing'

import { toastBareCheckouts } from '../hooks/bare-guard'

test('a git write in a checkout whose config says core.bare=true is refused (2026-12-03)', async ($, on) => {
  const probed: string[] = []
  on('session.cwd', async () => ({ value: '/Users/j/skills' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: false }) as never)
  on('fs.stat', async () => ({ value: { kind: 'dir' } }) as never)
  on('fs.list', async () => ({ value: [] }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    const dir = argv[2] ?? ''
    if (argv.includes('--is-bare-repository')) probed.push(dir)
    const out = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } }) as never
    if (dir === '/Users/j/skills') return out('true\n/Users/j/skills/.git\n')
    if (dir === '/srv/mirror.git') return out('true\n/srv/mirror.git\n')
    return out('false\n/Users/j/site/.git\n')
  })
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ok' }) as never)
  const call = async (command: string) => ((await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }).deny
  expect(await call('git pull --ff-only')).toContain('git config --file /Users/j/skills/.git/config core.bare false')
  expect(await call('git -C ~/skills commit -m "fix: X"')).toContain('core.bare=true')
  // a healthy checkout, a real bare mirror, reads and the repair itself pass
  expect(await call('cd /Users/j/site && git push')).toBe(undefined)
  expect(await call('git -C /srv/mirror.git push origin main')).toBe(undefined)
  expect(await call('git log --oneline -3')).toBe(undefined)
  expect(await call('git config --file /Users/j/skills/.git/config core.bare false')).toBe(undefined)
  expect(probed).toEqual(['/Users/j/skills', '/Users/j/skills', '/Users/j/site', '/srv/mirror.git'])
})

test('a session start tells Joe which shared checkout says core.bare=true (2026-12-07)', async () => {
  const toasts: string[] = []
  const $ = {
    env: { get: async () => '/Users/j' },
    process: {
      run: async (argv: string[]) => ({
        exitCode: 0,
        stderr: '',
        stdout: argv[2] === '/Users/j/dotfiles' ? 'true\n/Users/j/dotfiles/.git\n' : 'false\n/Users/j/claude-skills/.git\n',
      }),
    },
    ui: { toast: (text: string) => void toasts.push(text) },
  }
  await toastBareCheckouts($ as never)
  expect(toasts.length).toBe(1)
  expect(toasts[0]).toContain('git config --file /Users/j/dotfiles/.git/config core.bare false')
})
