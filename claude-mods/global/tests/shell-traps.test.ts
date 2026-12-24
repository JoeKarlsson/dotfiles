import { expect, test } from 'claude-code/testing'

import { bracketedTextElsewhere, findFromRoot, selfMatchingPgrep, unboundedRemoteFollow, unboundedRemoteWait, urandomUnderPipefail } from '../hooks/shell-traps'

test('find from the filesystem root is caught', async () => {
  expect(findFromRoot("cd /x && find / -path '*node_modules/claude-code*' -name '*.d.ts' 2>/dev/null | head")).toBe(true)
  expect(findFromRoot('sudo find -L / -name foo')).toBe(true)
  expect(findFromRoot('/usr/bin/find /* -maxdepth 1')).toBe(true)
})

test('find under a folder, mdfind and a / in the expression pass', async () => {
  expect(findFromRoot('find ~/.claude -name "*.jsonl"')).toBe(false)
  expect(findFromRoot('find . -path / -prune')).toBe(false)
  expect(findFromRoot('mdfind -name foo')).toBe(false)
  expect(findFromRoot('grep -rn find / x')).toBe(false)
})

test('a wait loop over ssh with no timeout is caught', async () => {
  expect(unboundedRemoteWait(
    "ssh root@192.0.2.236 'f=$(ls -t /var/log/tofu-apply/app-* | head -1); until grep -q APPLY_RC $f; do sleep 10; done'",
  )).toBe(true)
  expect(unboundedRemoteWait("ssh host 'while pgrep -x tofu >/dev/null; do sleep 15; done; echo done'")).toBe(true)
})

test('a bounded remote wait, a local loop and a plain ssh pass', async () => {
  expect(unboundedRemoteWait("ssh host 'timeout 1800 bash -c \"until grep -q APPLY_RC f; do sleep 10; done\"'")).toBe(false)
  expect(unboundedRemoteWait('until curl -sf localhost:8080; do sleep 2; done')).toBe(false)
  expect(unboundedRemoteWait("ssh host 'tail -5 /var/log/x.log'")).toBe(false)
})

const FOLLOWED = `ssh -o BatchMode=yes host 'for c in 1 2; do docker exec $c tail -n0 -F /var/log/x.log 2>&1 | grep -E "OK|FAILED" & done; wait' 2>&1; echo "watch ended"`

test('a log followed over ssh with no remote timeout is caught', async () => {
  expect(unboundedRemoteFollow(FOLLOWED)).toBe(true)
  expect(unboundedRemoteFollow("ssh host 'journalctl -u app -f'")).toBe(true)
  expect(unboundedRemoteFollow("ssh host 'docker logs --tail 5 -f app' | grep x")).toBe(true)
  expect(unboundedRemoteFollow("timeout 600 ssh host 'tail -f /var/log/x.log'")).toBe(true)
})

test('a bounded remote follow, a local one and a plain read pass', async () => {
  expect(unboundedRemoteFollow("ssh host 'timeout 1800 tail -F /var/log/x.log'")).toBe(false)
  expect(unboundedRemoteFollow("ssh host 'uptime' > x.log; tail -f x.log")).toBe(false)
  expect(unboundedRemoteFollow("ssh host 'tail -n 50 /var/log/x-f.log'")).toBe(false)
  expect(unboundedRemoteFollow("ssh host 'tail -5 /var/log/x.log; rm -f /tmp/y'")).toBe(false)
})

test('Monitor and Bash both refuse an unbounded remote follow', async ($, on) => {
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  on('tool.call', { tool: 'Monitor' }, async () => ({ result: 'ran' }) as never)
  for (const tool of ['Bash', 'Monitor']) {
    const call = async (command: string) => (await $.tool.call({ tool, command, description: 'x' } as never)) as { deny?: string }
    expect((await call(FOLLOWED)).deny).toContain('timeout 1800')
    expect((await call("ssh host 'timeout 60 tail -F /var/log/x.log'")).deny).toBe(undefined)
  }
})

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
