import type { On } from 'claude-code'

// Joe, 2026-12-05: "whenever we generate new SSH [keys] ... or passwords or
// anything, they get saved in 1Password for future reference." Scripts had made
// new device accounts whose passwords existed only in env files.
//
// A script that makes a secret must hand it to op-save-secret (or op item/document
// create) in the same file, or say why not with a `no-1password: <reason>` comment
// (a test fixture, a nonce, a key the service regenerates on rebuild).

// ssh-keygen is judged by bareKeygen: -R (forget a host) and -l (fingerprint) make nothing
const GENERATOR =
  /\bopenssl\s+rand\b|\/dev\/urandom|\bsecrets\.token_|\btoken_urlsafe\b|\bpwgen\b|\bcrypto\.randomBytes\b|\bwg\s+genkey\b|\bage-keygen\b/
const SAVED = /\bop-save-secret\b|\bop\s+(?:--account\s+\S+\s+)?(?:item|document)\s+create\b|no-1password:/
const SCRIPT = /\.(?:sh|bash|zsh|py|ts|js|mjs|tpl|tmpl)$|\/bin\/[^/.]+$|\/executable_[^/.]+$/

// ssh-keygen flags that read, list or edit keys rather than make one; a
// non-interactive generation always passes -t (type) or -N (new passphrase)
const KEYGEN_READ = /\s-[A-Za-z]*[lRFyLeiYHpBQ]/
const KEYGEN_MAKE = /\s-[A-Za-z]*[tN]\b/

export function generatesWithoutBackup(filePath: string, content: string): boolean {
  if (!SCRIPT.test(filePath) || /\.test\.[jt]s$/.test(filePath)) return false
  const lines = content.split('\n').filter(line => !/^\s*(?:#|\/\/)/.test(line) || /no-1password:/.test(line))
  const code = lines.join('\n')
  const temp = mktempVars(code)
  return (GENERATOR.test(code) || lines.some(line => bareKeygen(line, temp))) && !SAVED.test(code)
}

// Shell variables assigned from mktemp (`d=$(mktemp -d)`).
const mktempVars = (code: string) => new Set([...code.matchAll(/\b([A-Za-z_]\w*)=\$\(mktemp\b/g)].map(m => m[1] ?? ''))

// A key written into a temp dir is a throwaway (a test's rejected key, 2026-12-07), not one to keep.
const TEMP_DIR = /^["']?(?:\/tmp\/|\/private\/tmp\/|\/var\/folders\/|\$\{?TMPDIR\b)/
function writesToTemp(args: string, temp: Set<string>): boolean {
  const out = /\s-f\s*(\S+)/.exec(args)?.[1]
  if (!out) return false
  const v = /^["']?\$\{?([A-Za-z_]\w*)/.exec(out)?.[1]
  return TEMP_DIR.test(out) || (v !== undefined && temp.has(v))
}

export function bareKeygen(command: string, temp: Set<string> = mktempVars(command)): boolean {
  for (const m of command.matchAll(/\bssh-keygen\b([^;&|\n]*)/g)) {
    const args = m[1] ?? ''
    if (KEYGEN_MAKE.test(args) && !KEYGEN_READ.test(args) && !writesToTemp(args, temp) && !SAVED.test(command)) return true
  }
  return false
}

const HOW =
  'Pipe a password into `op-save-secret --title "<what it unlocks>" --username <u> --url <where>` ' +
  '(stdin, so it stays out of ps), or `op-save-secret --title <t> --file <key>` for a key. ' +
  'If it truly needs no backup, add a `no-1password: <reason>` comment.'

export function registerSecretBackup(on: On) {
  on('tool.call', { tool: 'Bash' }, async (_$, e, next) => {
    if (!bareKeygen(e.command)) return next(e)
    return { deny: `ssh-keygen makes a key that would exist only on this machine. Joe wants every new key saved in 1Password. ${HOW}` }
  })
  on('tool.call', { tool: ['Write', 'Edit'] }, async ($, e, next) => {
    const added = e.tool === 'Write' ? e.content : e.new_string
    if (!GENERATOR.test(added) && !bareKeygen(added)) return next(e)
    const after = e.tool === 'Write' ? e.content
      : ((await $.fs.exists(e.file_path)) ? await $.fs.read(e.file_path) : '').replace(e.old_string, e.new_string)
    if (!generatesWithoutBackup(e.file_path, after)) return next(e)
    return {
      deny: `${e.file_path} generates a secret (password, token or key) but never saves it to 1Password. ` +
        `Joe wants every one saved there. ${HOW}`,
    }
  })
}
