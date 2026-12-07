import { expect, test } from 'claude-code/testing'

import { bareKeygen, generatesWithoutBackup } from '../hooks/secret-backup'

test('a script that makes a secret and never saves it is caught', async () => {
  expect(generatesWithoutBackup('/r/user.sh', "pw=$(openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | cut -c1-20)\n")).toBe(true)
  expect(generatesWithoutBackup('/r/provision.sh.tpl', 'ssh-keygen -t ed25519 -f /root/.ssh/id -N ""\n')).toBe(true)
  expect(generatesWithoutBackup('/r/mk.py', 'import secrets\nkey = secrets.token_urlsafe(32)\n')).toBe(true)
  expect(generatesWithoutBackup('/r/home/dot_local/bin/executable_mk', 'wg genkey > k\n')).toBe(true)
})

test('saving it, a no-1password reason, docs, tests and comments pass', async () => {
  expect(generatesWithoutBackup('/r/user.sh', 'pw=$(openssl rand -hex 16)\nprintf "%s\\n" "$pw" | op-save-secret --title x\n')).toBe(false)
  expect(generatesWithoutBackup('/r/user.sh', 'pw=$(openssl rand -hex 16)\nop --account my.1password.com item create - <t\n')).toBe(false)
  expect(generatesWithoutBackup('/r/run.sh', '# no-1password: request nonce, never reused\nn=$(openssl rand -hex 8)\n')).toBe(false)
  expect(generatesWithoutBackup('/r/README.md', 'run openssl rand -hex 16\n')).toBe(false)
  expect(generatesWithoutBackup('/r/tests/x.test.ts', 'openssl rand -hex 16\n')).toBe(false)
  expect(generatesWithoutBackup('/r/user.sh', '# Not `tr </dev/urandom | head -c`: SIGPIPE\n')).toBe(false)
  expect(generatesWithoutBackup('/r/reip.sh', 'ssh-keygen -R "$ip" >/dev/null\nssh-keygen -lf /etc/ssh/k.pub\n')).toBe(false)
  // a commented-out save doesn't count
  expect(generatesWithoutBackup('/r/user.sh', 'pw=$(openssl rand -hex 16)\n# op-save-secret --title x\n')).toBe(true)
})

test('ssh-keygen that makes a key is caught; reading, listing and known_hosts edits pass', async () => {
  expect(bareKeygen('ssh-keygen -t ed25519 -f ~/.ssh/id_new -N ""')).toBe(true)
  expect(bareKeygen('ssh host "ssh-keygen -q -t rsa -f /etc/k"')).toBe(true)
  expect(bareKeygen('ssh-keygen -lf /root/.ssh/id_ed25519.pub')).toBe(false)
  expect(bareKeygen('ssh-keygen -R host.example')).toBe(false)
  expect(bareKeygen('ssh-keygen -y -f key > key.pub')).toBe(false)
  expect(bareKeygen('ssh-keygen -t ed25519 -f k -N "" && op-save-secret --title k --file k')).toBe(false)
  expect(bareKeygen('grep ssh-keygen notes.txt')).toBe(false)
})

test('a throwaway key written into a temp dir passes; a key kept anywhere else is still caught', async () => {
  expect(bareKeygen('ssh-keygen -q -t ed25519 -N "" -f /tmp/k')).toBe(false)
  expect(bareKeygen('ssh-keygen -t ed25519 -N "" -f "$TMPDIR/k"')).toBe(false)
  expect(bareKeygen('d=$(mktemp -d); ssh-keygen -q -t ed25519 -N "" -f "$d/k"')).toBe(false)
  expect(generatesWithoutBackup('/x/test.sh', 'd=$(mktemp -d)\nssh-keygen -q -t ed25519 -N "" -f "$d/k"\nrm -rf "$d"')).toBe(false)
  expect(bareKeygen('ssh-keygen -t ed25519 -N "" -f "$HOME/.ssh/k"')).toBe(true)
  expect(bareKeygen('d=$HOME/keys; ssh-keygen -t ed25519 -N "" -f "$d/k"')).toBe(true)
})

test('the hooks refuse the command and the file', async ($, on) => {
  on('fs.exists', async () => ({ value: false }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'wrote' }) as never)
  const bash = (await $.tool.call({ tool: 'Bash', command: 'ssh-keygen -t ed25519 -f k -N ""' } as never)) as { deny?: string }
  expect(bash.deny).toContain('op-save-secret')
  const write = (await $.tool.call({ tool: 'Write', file_path: '/tmp/u.sh', content: 'p=$(openssl rand -hex 9)\n' } as never)) as { deny?: string }
  expect(write.deny).toContain('1Password')
  const ok = (await $.tool.call({ tool: 'Write', file_path: '/tmp/u.md', content: 'openssl rand\n' } as never)) as { deny?: string }
  expect(ok.deny).toBe(undefined)
})
