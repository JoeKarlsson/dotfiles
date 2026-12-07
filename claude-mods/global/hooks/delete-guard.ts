import type { On } from 'claude-code'

import { segments, words } from './shell'

// 2026-12-06: a session deleted Joe's secrets backup script and its hook because "Joe wasn't
// running it"; he ran it twice that night ("I didn't mean to get rid of the backup script").
// Deleting a script or hook from a repo needs a stated reason: code the session's own change
// made dead, or Joe's OK. Scratch and temp paths pass.

const SCRIPT = /\.(?:sh|bash|zsh|py|ts|js|mjs|tpl)$|(?:^|\/)(?:bin|hooks)\/[^/.]+$/
const SCRATCH = /^(?:\/private)?\/tmp\/|\/scratchpad\/|(?:^|\/)node_modules\//
const OK = /#\s*delete-ok:\s*\S/

// The script paths a shell line would delete, minus scratch ones. Relative paths resolve against
// cwd and any `cd` earlier in the line (2026-12-06: `cd scratchpad && rm fix.py` was refused).
export function deletedScripts(command: string, cwd = ''): string[] {
  if (OK.test(command)) return []
  const hits: string[] = []
  let dir = cwd
  for (const segment of segments(command)) {
    let w = words(segment)
    while (w[0] === 'sudo') w = w.slice(1)
    if (w[0] === 'cd' && w[1]) dir = w[1].startsWith('/') ? w[1] : `${dir}/${w[1]}`
    let args: string[] = []
    if (w[0] === 'rm') args = w.slice(1)
    else if (w[0] === 'git') {
      const i = w.indexOf('rm')
      if (i > 0 && w.slice(1, i).every((a, j, all) => a.startsWith('-') || all[j - 1] === '-C')) args = w.slice(i + 1)
    }
    for (const a of args) {
      const full = a.startsWith('/') || !dir ? a : `${dir}/${a}`
      if (!a.startsWith('-') && SCRIPT.test(a) && !SCRATCH.test(full)) hits.push(a)
    }
  }
  return hits
}

// 2026-12-07: a session ran a plain `op item delete` on two archived NAS logins; Joe: "No, never
// delete", "We need to be able to undo anything absolutely at any time". Archive is the ceiling for
// 1Password items and documents, so there is no override comment.
export function deletes1PasswordItem(command: string): boolean {
  return segments(command).some(segment => {
    const w = words(segment)
    const op = w.findIndex(a => a === 'op' || a.endsWith('/op'))
    if (op < 0) return false
    const rest = w.slice(op + 1)
    const kind = rest.findIndex(a => a === 'item' || a === 'document')
    return kind >= 0 && rest[kind + 1] === 'delete' && !rest.includes('--archive')
  })
}

export const OP_REASON =
  'Delete guard (global mod): a plain `op item delete` or `op document delete` can\'t be undone from op. ' +
  'Joe: "never delete", "We need to be able to undo anything absolutely at any time" (2026-12-07). ' +
  'Archive instead: add `--archive`.'

export const REASON = (paths: string[]) =>
  `Delete guard (global mod): this deletes ${paths.join(', ')}. Ask Joe before deleting or retiring a script, hook ` +
  'or tool he runs by hand; "he isn\'t running it" is a guess (2026-12-06: his secrets backup script was deleted that way). ' +
  'If your own change made it dead, or Joe said yes, retry with a `# delete-ok: <reason>` comment at the end of the command.'

export function registerDeleteGuard(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (deletes1PasswordItem(e.command)) return { deny: OP_REASON }
    const paths = deletedScripts(e.command, await $.session.cwd())
    return paths.length ? { deny: REASON(paths) } : next(e)
  })
}
