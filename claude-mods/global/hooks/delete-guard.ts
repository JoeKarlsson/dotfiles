import type { EngineInterface, On } from 'claude-code'

import { blankNonShellHeredocs } from './parallel-sessions'
import { segments, words } from './shell'

// 2026-12-06: a session deleted Joe's secrets backup script and its hook because "Joe wasn't
// running it"; he ran it twice that night ("I didn't mean to get rid of the backup script").
// Deleting a script or hook from a repo needs a stated reason: code the session's own change
// made dead, or Joe's OK. Scratch and temp paths pass.

const SCRIPT = /\.(?:sh|bash|zsh|py|ts|js|mjs|tpl)$|(?:^|\/)(?:bin|hooks)\/[^/.]+$/
// ~/.cache holds throwaway clones and worktrees (claude-worktrees, hermes-ci-fix), never a tool Joe runs.
const SCRATCH = /^(?:\/private)?\/(?:tmp|var\/folders)\/|\/scratchpad\/|(?:^|\/)node_modules\/|\/\.cache\//
const OK = /#\s*delete-ok:\s*\S/

// The script paths a shell line would delete, minus scratch ones. Relative paths resolve against
// cwd and any `cd` earlier in the line (2026-12-06: `cd scratchpad && rm fix.py` was refused).
// `S=<dir>; rm $S/x.py` expands S (2026-12-13: scratchpad cleanups behind $S were refused), and a python
// or node heredoc is code, not shell (a heredoc editing pre-commit text that mentions rm was refused).
type Target = { arg: string; full: string }
export function deletedScriptTargets(command: string, cwd = '', home = ''): Target[] {
  if (OK.test(command)) return []
  const hits: Target[] = []
  const vars = new Map<string, string>(home ? [['HOME', home]] : [])
  let dir = cwd
  for (const segment of segments(blankNonShellHeredocs(command))) {
    let w = words(segment)
    if (w.length && w.every(a => /^\w+=/.test(a))) for (const a of w) vars.set(a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1))
    while (w[0] === 'sudo') w = w.slice(1)
    if (w[0] === 'cd' && w[1]) dir = w[1].startsWith('/') ? w[1] : `${dir}/${w[1]}`
    let args: string[] = []
    if (w[0] === 'rm') args = w.slice(1)
    else if (w[0] === 'git') {
      const i = w.indexOf('rm')
      if (i > 0 && w.slice(1, i).every((a, j, all) => a.startsWith('-') || all[j - 1] === '-C')) args = w.slice(i + 1)
    }
    for (const a of args) {
      const x = a.replace(/\$\{?(\w+)\}?/g, (m, v: string) => vars.get(v) ?? m).replace(/^~(?=\/)/, home || '~')
      const full = x.startsWith('/') || !dir ? x : `${dir}/${x}`
      if (!a.startsWith('-') && SCRIPT.test(a) && !SCRATCH.test(full)) hits.push({ arg: a, full })
    }
  }
  return hits
}

export const deletedScripts = (command: string, cwd = '') => deletedScriptTargets(command, cwd).map(t => t.arg)

// A file git neither tracks nor ignores was written this session (probes, *.tmp.mjs: 2026-12-13 audit);
// Joe's hand-run tools are committed, or ignored local tooling, so those still need a reason.
async function isUntrackedScratch($: EngineInterface, full: string): Promise<boolean> {
  const dir = full.slice(0, full.lastIndexOf('/')) || '/'
  const file = full.slice(full.lastIndexOf('/') + 1)
  const tracked = await $.process.run(['git', '-C', dir, 'ls-files', '--error-unmatch', '--', file])
  if (tracked.exitCode === 0 || /not a git repository/.test(tracked.stderr)) return false
  const ignored = await $.process.run(['git', '-C', dir, 'check-ignore', '-q', '--', file])
  return ignored.exitCode === 1
}

// 2026-12-18: ~/.local/bin/hermes was a one-line wrapper exec'ing a ~/.cache clone deleted days
// before; Joe, sick of cruft piling up: "I'm open to having you remove the safety guard". What can't
// run any more passes: a dangling symlink, or a one-line exec wrapper whose target is gone.
export function wrapperTarget(text: string): string | undefined {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
  const [line] = lines
  if (lines.length !== 1 || !line) return undefined
  return /^exec\s+"?(\/[^\s"]+)/.exec(line)?.[1]
}

async function isProvablyDead($: EngineInterface, full: string): Promise<boolean> {
  const exists = async (p: string) => (await $.process.run(['test', '-e', p])).exitCode === 0
  if ((await $.process.run(['test', '-L', full])).exitCode === 0) return !(await exists(full))
  const head = await $.process.run(['head', '-c', '512', full])
  const target = head.exitCode === 0 ? wrapperTarget(head.stdout) : undefined
  return target !== undefined && !(await exists(target))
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
  'Joe: "never delete", "We need to be able to undo anything absolutely at any time". ' +
  'Archive instead: add `--archive`.'

export const REASON = (paths: string[]) =>
  `Delete guard (global mod): this deletes ${paths.join(', ')}. Ask Joe before deleting or retiring a script, hook ` +
  'or tool he runs by hand; "he isn\'t running it" is a guess. ' +
  'If your own change made it dead, or Joe said yes, retry with a `# delete-ok: <reason>` comment at the end of the command.'

export function registerDeleteGuard(on: On) {
  // Monitor runs shell commands too (Claude Code mods docs, 2026-12-28).
  on('tool.call', { tool: ['Bash', 'Monitor'] }, async ($, e, next) => {
    const command = e.command ?? ''
    if (deletes1PasswordItem(command)) return { deny: OP_REASON }
    const paths: string[] = []
    const home = /~|\$\{?HOME/.test(command) ? ((await $.env.get('HOME')) ?? '') : ''
    for (const t of deletedScriptTargets(command, await $.session.cwd(), home)) {
      if (/[$*?]/.test(t.full)) paths.push(t.arg)
      else if (!(await isUntrackedScratch($, t.full)) && !(await isProvablyDead($, t.full))) paths.push(t.arg)
    }
    return paths.length ? { deny: REASON(paths) } : next(e)
  })
}
