import { expect, test } from 'claude-code/testing'

import { clobbersPath } from '../hooks/zsh-path'

test('using path as a variable is caught', async () => {
  expect(clobbersPath('for path in a b; do md5 "$path"; done')).toBe(true)
  expect(clobbersPath('git ls-files | while IFS= read -r path; do wc -l "$path"; done')).toBe(true)
  expect(clobbersPath('path=/tmp/x; tar -tf "$path"')).toBe(true)
  expect(clobbersPath('local path=$1')).toBe(true)
  expect(clobbersPath('IFS= read -r name path')).toBe(true)
})

test('other names, the PATH array itself and other shells pass', async () => {
  expect(clobbersPath('for p in a b; do md5 "$p"; done')).toBe(false)
  expect(clobbersPath('path+=(/opt/bin); path=(/usr/bin $path)')).toBe(false)
  expect(clobbersPath('export PATH=/usr/bin:$PATH')).toBe(false)
  expect(clobbersPath(`bash -c 'for path in a b; do echo $path; done'`)).toBe(false)
  expect(clobbersPath(`ssh host 'while read path; do ls "$path"; done < f'`)).toBe(false)
  expect(clobbersPath('git diff --name-only -- path/to/x; echo path')).toBe(false)
  expect(clobbersPath('curl -d path=/x https://example.com')).toBe(false)
  expect(clobbersPath("python3 - <<'E'\npath=None\nE")).toBe(false)
  expect(clobbersPath("cat > a.py <<'E'\npath = 'x'\nE\npython3 a.py")).toBe(false)
  expect(clobbersPath("python3 - <<'E'\nx=1\nE\npath=/tmp/x")).toBe(true)
})

test('the hook refuses it under zsh only', async ($, on) => {
  let shell = '/bin/zsh'
  on('env.get', async () => ({ value: shell }) as never)
  on('session.cwd', async () => ({ value: '/tmp' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  const run = async () => (await $.tool.call({ tool: 'Bash', command: 'for path in a; do :; done' } as never)) as { deny?: string }
  expect((await run()).deny).toContain('tied to PATH')
  shell = '/bin/bash'
  expect((await run()).deny).toBe(undefined)
})
