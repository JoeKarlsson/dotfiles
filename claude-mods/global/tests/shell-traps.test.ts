import { expect, test } from 'claude-code/testing'

import { bracketedTextElsewhere, selfMatchingPgrep, urandomUnderPipefail } from '../hooks/shell-traps'

test('pgrep -f and pkill -f without a bracketed character are caught', async () => {
  expect(selfMatchingPgrep('while pgrep -f "services/wazuh" >/dev/null; do sleep 10; done')).toBe('services/wazuh')
  expect(selfMatchingPgrep("ssh host 'pgrep -fa idrac-readonly-user'")).toBe('idrac-readonly-user')
  expect(selfMatchingPgrep('pkill -f tofu-auto-apply')).toBe('tofu-auto-apply')
  expect(selfMatchingPgrep('pgrep -l -f python')).toBe('python')
})

test('a bracketed pattern, plain pgrep and other tools pass', async () => {
  expect(selfMatchingPgrep("pgrep -f '[s]ervices/wazuh'")).toBe(undefined)
  expect(selfMatchingPgrep('pgrep -x sshd')).toBe(undefined)
  expect(selfMatchingPgrep('pgrep nginx')).toBe(undefined)
  expect(selfMatchingPgrep('grep -f patterns.txt file')).toBe(undefined)
})

test("a bracketed pattern whose plain text appears elsewhere in the command is caught", async () => {
  expect(bracketedTextElsewhere(
    'while pgrep -f "[a]uto-apply" >/dev/null; do sleep 30; done; for f in /tmp/tofu-auto-apply-*.log; do :; done',
  )).toBe('[a]uto-apply')
  expect(bracketedTextElsewhere("pgrep -f '[s]ervices/wazuh' && echo waiting")).toBe(undefined)
  expect(bracketedTextElsewhere('pgrep -f services/wazuh; cat /opt/services/wazuh')).toBe(undefined)
})

test('/dev/urandom through head under pipefail is caught', async () => {
  expect(urandomUnderPipefail('#!/bin/bash\nset -euo pipefail\npw=$(tr -dc A-Za-z0-9 </dev/urandom | head -c 20)\n')).toBe(true)
  expect(urandomUnderPipefail('set -o pipefail\nhead -c 8 < x; cat /dev/urandom | head -c 8\n')).toBe(true)
})

test('openssl, no pipefail or a comment naming the trap pass', async () => {
  expect(urandomUnderPipefail("set -euo pipefail\npw=$(openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | cut -c1-20)\n")).toBe(false)
  expect(urandomUnderPipefail('set -e\npw=$(tr -dc a-z </dev/urandom | head -c 20)\n')).toBe(false)
  expect(urandomUnderPipefail('set -euo pipefail\n# Not `tr </dev/urandom | head -c`: SIGPIPE\n')).toBe(false)
})

test('the hooks refuse the command and the file', async ($, on) => {
  on('fs.exists', async () => ({ value: false }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'wrote' }) as never)
  const bash = (await $.tool.call({ tool: 'Bash', command: 'pgrep -f idrac' } as never)) as { deny?: string }
  expect(bash.deny).toContain("'[i]drac'")
  const ok = (await $.tool.call({ tool: 'Bash', command: "pgrep -f '[i]drac'" } as never)) as { deny?: string }
  expect(ok.deny).toBe(undefined)
  const write = (await $.tool.call({
    tool: 'Write', file_path: '/tmp/x.sh', content: 'set -euo pipefail\np=$(tr -dc a-z </dev/urandom | head -c 9)\n',
  } as never)) as { deny?: string }
  expect(write.deny).toContain('openssl rand')
})
