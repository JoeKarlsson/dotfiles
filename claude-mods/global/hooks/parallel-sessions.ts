import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { checkout, git, inMain } from './git'
import type { Checkout } from './git'

// ~/.claude/knowledge/worktree-workflow.md: sessions in one
// checkout share its index and working tree, so their edits collide and a plain
// `git commit` sweeps in each other's staged files. While another live session
// sits in a repo's main checkout, edits and commits there are refused: work and
// commit from a worktree. Commits with `-- <paths>` used to pass, but they still
// waited on the other session's index.lock and its half-staged files (Joe,
// 2026-11-30: about ten minutes lost in one session). Every check fails open: a
// bug here must never block every edit.

type Peer = { name: string; cwd: string; pid: number }

// A session counts as working in a checkout while its cwd is there, and also for 30 minutes after it
// edits or commits there from elsewhere: on 2026-12-01 a session based in babel-strip edited
// babel-strip-site by absolute path while this session's cwd had moved to dotfiles, so neither saw
// the other and their builds and Lighthouse runs broke each other's.
export const TOUCH_WINDOW_MS = 30 * 60 * 1000
const touchedFile = (home: string, sessionId: string) => `${home}/.claude/sessions/touched/${sessionId}.json`

/** Checkout mains this session edited or committed in, by last time (ms), minus those past the window */
export function freshTouches(touches: Record<string, number>, now: number): Record<string, number> {
  return Object.fromEntries(Object.entries(touches).filter(([, at]) => now - at < TOUCH_WINDOW_MS))
}

async function readTouches($: EngineInterface, home: string, sessionId: string): Promise<Record<string, number>> {
  try {
    return JSON.parse(await $.fs.read(touchedFile(home, sessionId)))
  } catch {
    return {} // never touched a checkout outside its cwd, or the file is mid-write
  }
}

// Called from register.ts's session.end hook, so ended sessions don't leave their record behind.
export async function forgetTouches($: EngineInterface) {
  const file = touchedFile((await $.env.get('HOME')) ?? '', await $.session.id())
  if (await $.fs.exists(file)) await $.fs.remove(file)
}

async function recordTouch($: EngineInterface, main: string) {
  const home = (await $.env.get('HOME')) ?? ''
  const me = await $.session.id()
  const now = Date.now()
  const touches = freshTouches(await readTouches($, home, me), now)
  touches[main] = now
  await $.fs.write(touchedFile(home, me), JSON.stringify(touches))
}

// The directory a `git commit` runs in: the last `cd <dir>` before it, joined with
// its `-C <dir>`, else null for the session's cwd. Returns undefined when the
// command makes no commit, or when that directory hides behind a `$var` or
// backtick and can't be read from the text (fail open).
export const commitDirectory = (command: string) => gitDirectory(command, 'commit')
/** The directory a `git push` runs in, the same way */
export const pushDirectory = (command: string) => gitDirectory(command, 'push')

export function gitDirectory(command: string, subcommand: string): string | null | undefined {
  // separators inside quotes (a commit message's "a; b") don't end the command; same length keeps indices valid
  const unquoted = blankNonShellHeredocs(command).replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, q => q.replace(/[;&|\n]/g, ' '))
  const pattern = new RegExp(String.raw`\bgit\b((?:\s+-C\s+\S+|\s+-c\s+\S+|\s+--?[\w-]+(?:=\S+)?)*)\s+${subcommand}\b`, 'g')
  for (const m of unquoted.matchAll(pattern)) {
    const cd = [...command.slice(0, m.index).matchAll(/(?:^|[;&|(\n]\s*)cd\s+([^\s;&|)]+)/g)].at(-1)?.[1]
    const c = /-C\s+(\S+)/.exec(m[1] ?? '')?.[1]
    const parts = [cd, c].filter((p): p is string => !!p).map(p => p.replace(/^['"]|['"]$/g, ''))
    if (parts.some(p => /[$`]/.test(p))) return undefined
    if (parts.length === 0) return null
    return parts.reduce((base, p) => (p.startsWith('/') || p.startsWith('~') ? p : `${base}/${p}`))
  }
  return undefined
}

// Commands that write a repo's build or test output (dist/, test-results/, .lighthouseci/): two sessions
// running them in one checkout delete each other's files mid-run (2026-12-01, babel-strip-site's Lighthouse).
const BUILD = /\b(?:(?:npm|pnpm|yarn)\s+(?:run\s+)?(?:build|e2e|lighthouse)\b|npx\s+(?:astro\s+build|lhci|playwright\s+test)\b|astro\s+build\b)/

// The directory a build command runs in: the last `cd <dir>` before it, else null for the session's cwd.
// Undefined when the command builds nothing, or the directory hides behind a `$var` or backtick.
export function buildDirectory(command: string): string | null | undefined {
  const unquoted = blankNonShellHeredocs(command).replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, q => ' '.repeat(q.length))
  const m = BUILD.exec(unquoted)
  if (!m) return undefined
  const cd = [...command.slice(0, m.index).matchAll(/(?:^|[;&|(\n]\s*)cd\s+([^\s;&|)]+)/g)].at(-1)?.[1]?.replace(/^['"]|['"]$/g, '')
  if (cd && /[$`]/.test(cd)) return undefined
  return cd ?? null
}

// Shell commands that change files, so editing a checkout through Bash counts as an edit: on 2026-12-02 a session
// edited babel-strip-site with `cd <site> && python3 - <<EOF ... open(p, 'w')` while another session worked there,
// and nothing stopped it until its build. A redirect to /dev/null or a temp folder writes nothing in the repo, and one into a $variable path can't be read, so it fails open.
const PYTHON_WRITE = /\bopen\([^)\n]*,\s*['"][wa]/
const SHELL_WRITE = new RegExp(
  [
    String.raw`\bsed\s+(?:-\w+\s+)*-i`,
    String.raw`\btee\b`,
    String.raw`(?:^|[;&|(\n]\s*)(?:cp|mv|rm|rmdir|mkdir|touch|ln)\s`,
    String.raw`\bgit\s+(?:-C\s+\S+\s+)?(?:apply|checkout|restore|mv|rm)\b`,
    String.raw`(?<![\d&>=<-])>>?\s*(?!&|\$|/dev/|/tmp/|/private/tmp/|/var/folders/)[^\s;&|)]`,
  ].join('|'),
)

// A heredoc read by python, node or anything but a shell is that program's code, not shell: on 2026-12-04 a python
// `if '>>' in l` was refused as an append into the session's cwd. Its body becomes spaces (newlines kept, so indices
// and line starts hold) before the shell patterns run; a body read by bash/sh/zsh/ssh stays, since it is shell.
export function blankNonShellHeredocs(command: string): string {
  return command.replace(
    /^([^\n]*?)<<-?\s*(['"]?)([\w.-]+)\2[^\n]*\n([\s\S]*?\n)?(\s*)\3(?=\n|$)/gm,
    (whole, before: string, _q, _tag, body = '') => {
      const reader = /(?:^|[;&|(]\s*)(?:\w+=\S*\s+)*(\S+)[^;&|(]*$/.exec(before)?.[1]?.split('/').pop() ?? ''
      if (/^(?:ba|z)?sh$|^ssh$/.test(reader)) return whole
      const start = whole.indexOf('\n') + 1
      return whole.slice(0, start) + body.replace(/[^\n]/g, ' ') + whole.slice(start + body.length)
    },
  )
}

// The directory a file-changing command runs in: the last `cd <dir>` before the first write, else null for the
// session's cwd. Undefined when the command changes no file, or the directory hides behind a `$var` or backtick.
export function writeDirectory(command: string): string | null | undefined {
  const unquoted = blankNonShellHeredocs(command).replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, q => ' '.repeat(q.length))
  const at = [SHELL_WRITE.exec(unquoted)?.index, PYTHON_WRITE.exec(command)?.index].filter((i): i is number => i !== undefined)
  if (at.length === 0) return undefined
  const cd = [...command.slice(0, Math.min(...at)).matchAll(/(?:^|[;&|(\n]\s*)cd\s+([^\s;&|)]+)/g)].at(-1)?.[1]?.replace(/^['"]|['"]$/g, '')
  if (cd && /[$`]/.test(cd)) return undefined
  if (cd) return cd
  // no cd: Python's open() takes its path from code (often sys.argv), which the text can't place, so it fails open
  // (2026-12-03: a decisions edit into a worktree, path passed as an argument, was refused as a cwd edit)
  if (SHELL_WRITE.exec(unquoted) === null) return undefined
  const target = fileCommandTarget(command.slice(Math.min(...at)))
  if (target) return target
  // no cd: a command naming an absolute path may write anywhere, which the text can't tell, so it fails open
  // (2026-12-03: `ln -s` into a new worktree was refused as an edit of the session's cwd)
  return /(?:^|\s)[~/]/.test(unquoted) ? undefined : null
}

// Where a cp/mv/rm/... with spelled-out absolute paths writes, so `rm -rf /tmp/x` from inside a shared repo isn't
// taken as a write there (2026-12-02: a scratchpad cleanup was refused that way). The common folder of every target
// (cp, mv and ln: the destination); null when a target is relative or quoted, they share no folder deeper than
// /a/b, or anything after the command writes too.
export function fileCommandTarget(write: string): string | null {
  const m = /^[;&|(\n\s]*(cp|mv|rm|rmdir|mkdir|touch|ln)\s+([^;&|)\n]*)/.exec(write)
  if (!m) return null
  const rest = write.slice(m[0].length)
  if (SHELL_WRITE.test(rest) || PYTHON_WRITE.test(rest)) return null
  const paths = (m[2] ?? '').split(/\s+/).filter(a => a && !a.startsWith('-'))
  const targets = /^(?:cp|mv|ln)$/.test(m[1] ?? '') ? paths.slice(-1) : paths
  if (targets.length === 0 || !targets.every(p => /^[/~]/.test(p) && !/[$`*]/.test(p))) return null
  const first = (targets[0] ?? '').split('/')
  let shared = 0
  while (shared < first.length && targets.every(p => p.split('/')[shared] === first[shared])) shared++
  return shared > 3 ? first.slice(0, shared).join('/') : null
}

/** Other live interactive sessions on this machine, optionally only those whose record passes keep. */
export async function liveSessions(
  $: EngineInterface,
  keep: (s: { sessionId: string; cwd: string }, home: string) => Promise<boolean> | boolean = () => true,
): Promise<Peer[]> {
  const home = (await $.env.get('HOME')) ?? ''
  const dir = `${home}/.claude/sessions`
  const me = await $.session.id()
  const peers: Peer[] = []
  for (const { name } of await $.fs.list(dir)) {
    if (!name.endsWith('.json')) continue
    try {
      const s = JSON.parse(await $.fs.read(`${dir}/${name}`))
      if (s.sessionId === me || s.kind !== 'interactive') continue
      if (!(await keep(s, home))) continue
      peers.push({ name: s.name ?? String(s.pid), cwd: s.cwd, pid: s.pid })
    } catch {
      // a file being rewritten; skip it this time
    }
  }
  if (peers.length === 0) return peers
  const alive = await $.process.run(['/bin/ps', '-o', 'pid=', '-p', peers.map(p => p.pid).join(',')])
  const pids = new Set(alive.stdout.split(/\s+/).filter(Boolean).map(Number))
  return peers.filter(p => pids.has(p.pid))
}

export async function peersIn($: EngineInterface, co: Checkout): Promise<Peer[]> {
  const now = Date.now()
  return liveSessions($, async (s, home) => inMain(s.cwd, co) || co.main in freshTouches(await readTouches($, home, s.sessionId), now))
}

// EnterWorktree fences the whole session, background agents included: on 2026-12-02 two agents already
// working in other repos lost Bash the moment their parent entered one, and a run_in_background Bash job
// (a wait-then-restart watcher) died silently the same evening. A plain `git worktree add` has no fence.
// Subagents can't call EnterWorktree at all, so they get only the plain way (11 sessions told to, week to 2026-12-04).
const plainWorktree = (main: string) =>
  `\`git -C ${main} worktree add .claude/worktrees/<name> -b <name> origin/main\` and work by ` +
  `absolute path there, committing with git -C <that worktree>`
export const worktreeHow = (main: string, inAgent = false) =>
  inAgent
    ? `Subagents can't call EnterWorktree: run ${plainWorktree(main)}`
    : `Call EnterWorktree, unless this session has background agents or background Bash jobs running (it would kill or fence them); ` +
      `then instead ${plainWorktree(main)}`

const names = (peers: Peer[]) => `${peers.map(p => p.name).join(', ')} ${peers.length === 1 ? 'is' : 'are'}`

// A refused edit retried as is gets refused again: in two sessions (2026-12-05 context audit) an Edit in a shared
// checkout was retried 12 and 6 times. The second refusal for the same file leads with the command that ends it.
export const repeatEditDenial = (main: string, path: string, name: string) =>
  `Refused again, and every retry of this edit will be refused too while another session works in ${main}. Run ` +
  `\`git -C ${main} worktree add ${main}/.claude/worktrees/${name} -b ${name} origin/main\`, then make the edit in ` +
  `${main}/.claude/worktrees/${name}${path.slice(main.length)} and commit and push from there ` +
  `(~/.claude/knowledge/worktree-workflow.md).`

async function editDenial($: EngineInterface, path: string, inAgent: boolean, refused: Set<string>): Promise<string | null> {
  const co = await checkout($, path)
  if (!co || !inMain(path, co)) return null
  const ignored = await $.process.run(['git', '-C', co.main, 'check-ignore', '-q', path])
  if (ignored.exitCode === 0) return null
  const peers = await peersIn($, co)
  if (peers.length === 0) {
    await recordTouch($, co.main).catch(toastFailure($, `recording this session's work in ${co.main}`))
    return null
  }
  if (refused.has(path)) return repeatEditDenial(co.main, path, `edit-${(await $.session.id()).slice(0, 8)}`)
  refused.add(path)
  return (
    `${names(peers)} also working in ${co.main}. ${worktreeHow(co.main, inAgent)}, and make this edit there ` +
    `(how to ship from it: ~/.claude/knowledge/worktree-workflow.md).`
  )
}

async function shellDenial($: EngineInterface, command: string, inAgent: boolean): Promise<string | null> {
  const commitDir = commitDirectory(command)
  // null is the session's cwd, so these chain on undefined, not ??
  const buildDir = commitDir === undefined ? buildDirectory(command) : undefined
  const dir = commitDir !== undefined ? commitDir : buildDir !== undefined ? buildDir : writeDirectory(command)
  if (dir === undefined) return null
  const cwd = await $.session.cwd()
  const abs = dir === null ? cwd : dir.replace(/^~(?=\/|$)/, (await $.env.get('HOME')) ?? '~')
  const where = abs.startsWith('/') ? abs : `${cwd}/${abs}`
  const co = await checkout($, where)
  if (!co || !inMain(where, co)) return null
  const writeOnly = commitDir === undefined && buildDir === undefined
  // a git-ignored folder (claude-skills' drafts/) has no copy in a worktree, so the edit can't move there; Edit and
  // Write already let these through (2026-12-03: three drafts/ edits handed to Joe)
  if (writeOnly && (await $.process.run(['git', '-C', co.main, 'check-ignore', '-q', where])).exitCode === 0) return null
  const peers = await peersIn($, co)
  if (peers.length === 0) {
    await recordTouch($, co.main).catch(toastFailure($, `recording this session's work in ${co.main}`))
    return null
  }
  if (writeOnly) {
    return (
      `${names(peers)} also working in ${co.main}, and this command changes files there. ${worktreeHow(co.main, inAgent)}, ` +
      `and make the change there (how to ship from it: ~/.claude/knowledge/worktree-workflow.md).`
    )
  }
  if (commitDir === undefined) {
    return (
      `${names(peers)} also in ${co.main}, so a build or test run here can delete or overwrite their dist/ and ` +
      `test output mid-run. ${worktreeHow(co.main, inAgent)}, and run it there (~/.claude/knowledge/worktree-workflow.md).`
    )
  }
  return (
    `${names(peers)} also in ${co.main}, so a commit here waits on their index.lock and can sweep in their ` +
    `staged files, even with -- <paths>. ${worktreeHow(co.main, inAgent)}; redo the change there, and commit and push ` +
    `from it (~/.claude/knowledge/worktree-workflow.md).`
  )
}

// A push from a worktree that carries commits sitting unpushed on the main checkout's branch carries another
// session's held work: on 2026-12-02 a worktree made from babel-strip-site's local main pushed the numbers
// session's round-4 commits, which were waiting on Joe's go. HEAD stands for what's pushed.
async function heldPushDenial($: EngineInterface, command: string): Promise<string | null> {
  const dir = pushDirectory(command)
  if (dir === undefined) return null
  const cwd = await $.session.cwd()
  const abs = dir === null ? cwd : dir.replace(/^~(?=\/|$)/, (await $.env.get('HOME')) ?? '~')
  const where = abs.startsWith('/') ? abs : `${cwd}/${abs}`
  const co = await checkout($, where)
  if (!co || inMain(where, co)) return null
  const upstream = await git($, co.main, 'rev-parse', '--abbrev-ref', '@{upstream}').catch(toastFailure($, `git rev-parse in ${co.main}`))
  if (upstream?.exitCode !== 0) return null // a main checkout with no upstream holds nothing unpushed
  const range = `${upstream.stdout.trim()}..HEAD`
  const [held, pushing] = await Promise.all([
    git($, co.main, 'log', '--format=%H %h %s', range),
    git($, where, 'log', '--format=%H', range),
  ]).catch(toastFailure($, `git log in ${co.main}`)) ?? []
  if (held?.exitCode !== 0 || pushing?.exitCode !== 0) return null
  const ours = new Set(pushing.stdout.split('\n').filter(Boolean))
  const carried = held.stdout.split('\n').filter(l => ours.has(l.split(' ')[0] ?? ''))
  if (carried.length === 0) return null
  return (
    `This push carries ${carried.length} commit(s) that sit unpushed on ${co.main}'s branch, work another session ` +
    `may be holding for Joe's go: ${carried.map(l => l.split(' ').slice(1).join(' ')).join('; ')}. Your branch ` +
    `started from local main instead of ${upstream.stdout.trim()}. Drop them with \`git -C ${where} rebase --onto ` +
    `${upstream.stdout.trim()} ${carried[0]?.split(' ')[1]}\` (then check the log), or, if they're yours, push them ` +
    `from ${co.main} first (~/.claude/knowledge/worktree-workflow.md).`
  )
}

// The status line part: whom this session's checkout is shared with, if anyone.
export async function sharedLabel($: EngineInterface, cwd: string): Promise<string | null> {
  const co = await checkout($, cwd)
  const peers = co && inMain(cwd, co) ? await peersIn($, co) : []
  return peers.length ? `checkout shared with ${peers.map(p => p.name).join(', ')}: use a worktree` : null
}

export function registerParallelSessions(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const denial = (await shellDenial($, e.command, e.agentId !== undefined)) ?? (await heldPushDenial($, e.command))
    return denial ? { deny: denial } : next(e)
  })

  // files this session (main loop or a subagent) has had an edit refused in
  const refusedEdits = new Map<string, Set<string>>()
  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit'] }, async ($, e, next) => {
    const path = e.tool === 'NotebookEdit' ? e.notebook_path : e.file_path
    const caller = e.agentId ?? ''
    const refused = refusedEdits.get(caller) ?? refusedEdits.set(caller, new Set()).get(caller)!
    const denial = path ? await editDenial($, path, e.agentId !== undefined, refused) : null
    return denial ? { deny: denial } : next(e)
  })
}
