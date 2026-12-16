import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'

// Joe (2026-12-04): "That's totally unacceptable to leave something running like that all day long."
// A forked agent's `until gh run list ...` CI watchers sat in background shells for about five hours,
// and preview servers started with `(npx astro preview &)` outlived the task because
// `pkill -f 'astro preview'` never matched `astro.mjs preview`. So when a main-loop turn ends,
// one `ps` finds what this session left running and the finish check asks for it to be stopped.

// A background shell (run_in_background, an agent's watcher) that has run this long is stuck or forgotten
export const STUCK_SHELL_SECONDS = 30 * 60

// $PPID of the probe's shell is this Claude process; $$ is the probe's own shell. The full ps is
// over 200 KB, which the Bash tool saves to a file instead of returning, so awk keeps only the rows
// leftovers() can flag: children of this Claude, and detached processes outside their own group, plus
// every Claude session's shell, so a detached process's live group leader shows which session it's from.
// Only Joe's own processes: a root daemon that happened to start during a shell call (GoogleUpdater's
// crash handler, 2026-12-04) isn't this session's.
// Then every Claude's pid and the working directory of each Claude and each detached row: once an
// orphan's group leader has exited, the session whose directory holds the orphan's is the trail left
// (another session's git push hook, 2026-12-05). pgrep -a: macOS leaves out the probe's ancestors, this
// Claude among them. lsof -b: the NAS SMB mount hangs whatever stats it. || :: lsof exits 1 when a
// listed process exited after ps, yet prints the rest; a failed probe would skip the whole check.
// Last, the pid and start of each orphan that leads its own group ("s" rows): apps, but also a process
// that re-launched itself, as Firefox does on a moved profile (see scratchHolders).
export const PROBE =
  'echo "probe $PPID $$"; ps -o command= -p $$ | grep -o \'shell-snapshots/[^ ]*\' | head -1 | sed \'s/^/snapshot /\'; rows=$(ps -x -U "$(id -u)" -o pid=,ppid=,pgid=,etime=,lstart=,command= | awk -v c="$PPID" \'$2 == c || ($2 == 1 && $3 != $1) || /shell-snapshots/\'); ' +
  'echo "$rows"; claudes=$(pgrep -a -x claude | paste -sd, -); echo "claudes $claudes"; ' +
  'ps -x -U "$(id -u)" -o pid=,ppid=,pgid=,lstart= | awk \'$2 == 1 && $1 == $3 {print "s", $1, $4, $5, $6, $7, $8}\'; ' +
  'lsof -b -w -a -d cwd -Fpn -p "$({ echo "$claudes" | tr , \'\\n\'; echo "$rows" | awk \'$2 == 1 {print $1}\'; } | paste -sd, -)" || :'

// 2026-12-10: a headless Firefox test on a profile copy in the scratchpad re-launched itself into its own
// group, outside both `timeout` and the group rule above, and ran at 90% CPU for 39 minutes. An app Joe
// opens never holds a file in Claude's temp root, so a self-led orphan that started during a shell call
// and does is this session's. lsof runs only on those few: on all ~430 self-led processes it takes 21 s.
export const scratchProbe = (pids: number[]) =>
  `ps -o pid=,ppid=,pgid=,etime=,lstart=,command= -p ${pids.join(',')} || :; lsof -b -w -Fpn -p ${pids.join(',')} || :`

/**
 * Pids with an open file in a scratchpad or this session's folder under /private/tmp/claude-<uid>/, from
 * `lsof -Fpn` output. Other sessions keep their task output there too, under their own id: not ours.
 */
export function scratchHolders(lsofText: string, sessionId: string): Set<number> {
  const holders = new Set<number>()
  let pid = 0
  for (const line of lsofText.split('\n')) {
    if (/^p\d+$/.test(line)) pid = +line.slice(1)
    else if (pid && /^n\/private\/tmp\/claude-\d+\//.test(line) && (/^n\/private\/tmp\/claude-\d+\/s\//.test(line) || line.includes(`/${sessionId}/`))) holders.add(pid)
  }
  return holders
}

// Helpers meant to outlive a shell call, each with its own exit: 1Password's `op daemon`, the
// continuous-learning observer, which quits once no session has been active for its idle timeout, and
// an app's Crashpad crash handler (Chrome and Electron apps' chrome_crashpad_handler, Stream Deck's
// crashpad_handler), which the app detaches to launchd by design and which quits with it. Killing Joe's
// Chrome's handler only made Chrome start another, flagged again on every turn (2026-12-04, four rounds).
// Firefox's equivalent is its crashhelper, flagged after a session restarted Joe's Firefox (2026-12-09).
export const MEANT_TO_STAY = /\bop daemon\b|continuous-learning-v2\/agents\/observer-loop\.sh|\/(chrome_)?crashpad_handler( |$)|\/Firefox\.app\/Contents\/MacOS\/crashhelper /

// 2026-12-16: twice, right after a foreground `git push`, "bash .githooks/pre-push origin git@github.com:..."
// was flagged at 0 min and gone by the time anyone looked. claude-skills' pre-push detaches its own follow-up
// on purpose (`( ... ) & disown`: wait for origin to take the push, then sync prxbox1 and fast-forward the main
// checkout), so it sits under launchd in the dead shell's group for seconds to minutes, then exits on its own.
// Like a background shell, one still running past STUCK_SHELL_SECONDS is stuck, and is flagged; and the
// session-end sweep leaves a young one alone, since killing it mid-sync leaves the hosts behind.
export const PUSH_HOOK_JOB = /(^|[\s/])(\.githooks|\.git\/hooks)\/pre-push( |$)/

export type Proc = { pid: number; ppid: number; pgid: number; age: number; start: number; command: string; cwd?: string }

/** Seconds in a ps etime: [[dd-]hh:]mm:ss */
export function etimeSeconds(etime: string): number {
  const [days, clock] = etime.includes('-') ? etime.split('-') : ['0', etime]
  return Number(days) * 86400 + clock!.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)
}

/** ps rows: pid ppid pgid etime, then lstart's five words ("Fri Dec  4 16:27:41 2026"), then the command */
export function parseRows(text: string): Proc[] {
  const procs: Proc[] = []
  const row = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+\s+\S+\s+\d+\s+[\d:]+\s+\d{4})\s+(.*)$/
  for (const line of text.split('\n')) {
    const m = row.exec(line)
    if (!m) continue
    procs.push({ pid: +m[1]!, ppid: +m[2]!, pgid: +m[3]!, age: etimeSeconds(m[4]!), start: Date.parse(m[5]!), command: m[6]! })
  }
  return procs
}

const inWindows = (start: number, windows: [number, number][]) => windows.some(([from, to]) => start >= from - 1000 && start <= to + 1000)

/** Self-led orphans (the probe's "s" rows) that started while one of this session's shell calls ran */
export function selfLedInWindows(text: string, windows: [number, number][]): number[] {
  return [...text.matchAll(/^s (\d+) (\S+ \S+ +\d+ [\d:]+ \d{4})$/gm)].filter(m => inWindows(Date.parse(m[2]!), windows)).map(m => +m[1]!)
}

export function parseProbe(text: string): { claude: number; probe: number; snapshot?: string; procs: Proc[]; claudeCwds: Map<number, string> } | null {
  const head = /^probe (\d+) (\d+)$/m.exec(text)
  if (!head) return null
  const procs = parseRows(text)
  // lsof -Fpn: a "p<pid>" line, then "n<path>" for its cwd
  const cwds = new Map<number, string>()
  let pid = 0
  for (const line of text.split('\n')) {
    if (/^p\d+$/.test(line)) pid = +line.slice(1)
    else if (line.startsWith('n/') && pid) cwds.set(pid, line.slice(1))
  }
  for (const p of procs) p.cwd = cwds.get(p.pid)
  const claudes = (/^claudes ([\d,]*)$/m.exec(text)?.[1] ?? '').split(',').filter(Boolean).map(Number)
  const claudeCwds = new Map(claudes.flatMap(c => (cwds.has(c) ? [[c, cwds.get(c)!] as [number, string]] : [])))
  const snapshot = /^snapshot (shell-snapshots\/\S+)$/m.exec(text)?.[1]
  return { claude: +head[1]!, probe: +head[2]!, snapshot, procs, claudeCwds }
}

/** The Claude whose working directory is the deepest one holding dir, or undefined */
function sessionHolding(dir: string, claudeCwds: Map<number, string>): number | undefined {
  let best: number | undefined
  let depth = -1
  for (const [pid, cwd] of claudeCwds) {
    if ((dir === cwd || dir.startsWith(cwd + '/')) && cwd.length > depth) [best, depth] = [pid, cwd.length]
  }
  return best
}

/**
 * What this session left running: background shells under this Claude process that have run past
 * STUCK_SHELL_SECONDS, and detached processes (parent 1, still in the group of the shell that started
 * them, so not a daemon or an app, which lead their own group) that began while one of its shell calls ran.
 */
export function leftovers(probe: NonNullable<ReturnType<typeof parseProbe>>, windows: [number, number][], minShellAge = STUCK_SHELL_SECONDS): Proc[] {
  const pushHookAtWork = (p: Proc) => PUSH_HOOK_JOB.test(p.command) && p.age < STUCK_SHELL_SECONDS
  const mine = (p: Proc) => p.pid !== probe.probe && p.ppid !== probe.probe && !MEANT_TO_STAY.test(p.command) && !pushHookAtWork(p)
  // Every shell this session starts, its agents' included, sources the session's own snapshot file. A shell
  // outlives its parent when an agent is stopped, so the snapshot, not the parent, says whose it is
  // (2026-12-11: 38 agent shells sat on ship.sh drill waits for over an hour, unflagged)
  const ownShell = (p: Proc) => p.ppid === probe.claude || (probe.snapshot !== undefined && p.command.includes(probe.snapshot))
  const stuckShell = (p: Proc) => /shell-snapshots/.test(p.command) && ownShell(p) && p.age >= minShellAge
  // lstart has whole seconds
  // A group leader that's still alive names the session; once it has exited, the session whose working
  // directory holds the process's names it; failing both, the start time is all that's left
  const leader = (p: Proc) => probe.procs.find(o => o.pid === p.pgid)
  const otherSession = (p: Proc) => {
    const l = leader(p)
    if (l !== undefined) return !ownShell(l)
    const holder = p.cwd === undefined ? undefined : sessionHolding(p.cwd, probe.claudeCwds)
    return holder !== undefined && holder !== probe.claude
  }
  // A leader shell of this session whose own parent is gone (a stopped agent's) settles it: the call windows
  // only cover the main thread's calls
  const ownLeader = (p: Proc) => { const l = leader(p); return l !== undefined && l.ppid === 1 && ownShell(l) }
  const detached = (p: Proc) => p.ppid === 1 && p.pgid !== p.pid && (ownLeader(p) || (!otherSession(p) && inWindows(p.start, windows)))
  return probe.procs.filter(p => mine(p) && (stuckShell(p) || detached(p)))
}

// An orphan's parent is launchd, so its process group (and who else is still in it) is the trail back to what started it
const groupOf = (p: Proc, all: Proc[]) => {
  const others = all.filter(o => o.pgid === p.pgid && o.pid !== p.pid).map(o => `${o.pid} ${o.command.slice(0, 60)}`)
  return `group ${p.pgid}${others.length ? ` with ${others.join('; ')}` : ''}`
}

export const leftoverNote = (procs: Proc[], all: Proc[] = procs) =>
  'Before you report this done (global mod, leftover processes: Joe 2026-12-04, "unacceptable to leave something running ' +
  'like that all day long"): this session left these running:\n' +
  procs.slice(0, 10).map(p => `- PID ${p.pid}, running ${Math.round(p.age / 60)} min (${groupOf(p, all)}): ${p.command.slice(0, 160)}`).join('\n') +
  '\nStop each one now (`kill <PID>`; TaskStop for a background task or a finished agent), then check they are gone. ' +
  'Keep one only if Joe asked for it to keep running, and say which and why in your answer. ' +
  // Joe (2026-12-10): "you say, take a look at it, and 30 seconds later you shut down the preview server"
  // Joe (2026-12-11): "once I've approved it and you've shipped it, you can shut the server down"
  'A dev or preview server whose link you gave Joe to look at counts as asked while he is still looking: keep it running ' +
  'and tell him it is still up at that link. Once he has approved what it shows and it is shipped, stop it.'

const windows: [number, number][] = []
const noted = new Set<string>()
export function resetLeftovers() {
  windows.length = 0
  lastSnapshot = undefined
  noted.clear()
}

/** The note for the turn-end follow-up, once per leftover process; undefined when nothing is left */
export async function takeLeftoverNote($: EngineInterface): Promise<string | undefined> {
  const ran = await $.tool.call({ tool: 'Bash', command: PROBE, description: 'List processes this session left running' } as never)
    .catch(toastFailure($, 'The leftover-process check'))
  if (!ran) return undefined
  const text = (ran as { text?: string }).text ?? ''
  const probe = parseProbe(text)
  if (!probe) {
    $.ui.toast(`The leftover-process check failed: no "probe" line in the ps output (${text.slice(0, 80)})`)
    return undefined
  }
  lastSnapshot = probe.snapshot ?? lastSnapshot
  const found = leftovers(probe, windows)
  const candidates = selfLedInWindows(text, windows)
  if (candidates.length) {
    const scratch = await $.tool.call({ tool: 'Bash', command: scratchProbe(candidates), description: 'Check new processes for files in Claude\'s temp folder' } as never)
      .catch(toastFailure($, 'The leftover-process scratch check'))
    const scratchText = (scratch as { text?: string } | undefined)?.text ?? ''
    const holders = scratchHolders(scratchText, await $.session.id())
    found.push(...parseRows(scratchText).filter(p => holders.has(p.pid) && p.ppid === 1 && p.pgid === p.pid && !MEANT_TO_STAY.test(p.command)))
  }
  // The note shows 10, so only those count as told; the rest come up at the next turn end
  const fresh = found.filter(p => !noted.has(`${p.pid}@${p.start}`)).slice(0, 10)
  for (const p of fresh) noted.add(`${p.pid}@${p.start}`)
  return fresh.length ? leftoverNote(fresh, probe.procs) : undefined
}

// Joe (2026-12-15): "you keep working and abandoning things, and then it just slows my computer down".
// The turn-end note above only asks, and a session closed mid-task never reads it: a preview kept up
// "while Joe looks" outlived its session for good. So the end of a session stops what it left, shells
// of any age included, and every session's start and end stops dev servers that a closed session left.
export const DEV_SERVER = /\b(astro|vite|next|nuxt|wrangler|workerd|mint|mintlify|webpack|parcel|eleventy|hugo|jekyll|docusaurus|storybook|http-server|live-server)\b.*\b(dev|preview|serve|start)\b|\bhttp\.server\b|\bnpm (run|exec) (dev|preview|start)\b/

/**
 * Dev servers no live session owns: detached (parent launchd, not leading its group, so not an app), their
 * group's leader gone or itself orphaned, and no live Claude's directory holding theirs. One without a
 * known directory is left alone.
 */
export function abandonedServers(probe: NonNullable<ReturnType<typeof parseProbe>>): Proc[] {
  const leaderLive = (p: Proc) => probe.procs.some(o => o.pid === p.pgid && o.ppid !== 1)
  return probe.procs.filter(p => p.ppid === 1 && p.pgid !== p.pid && DEV_SERVER.test(p.command) && !leaderLive(p) &&
    p.cwd !== undefined && sessionHolding(p.cwd, probe.claudeCwds) === undefined)
}

// A server Joe started in his own terminal looks the same once detached; only Claude's shells set
// CLAUDECODE=1, which their children inherit. `ps -E` prints a process's environment after its command.
export const claudeStartedProbe = (pids: number[]) => `ps -E -o pid=,command= -p ${pids.join(',')} || :`

/** Pids from claudeStartedProbe output whose environment has CLAUDECODE=1 */
export function claudeStarted(psText: string): Set<number> {
  return new Set([...psText.matchAll(/^\s*(\d+)\s.*(?:^|\s)CLAUDECODE=1(?:\s|$)/gm)].map(m => +m[1]!))
}

async function abandonedClaudeServers($: EngineInterface, probe: NonNullable<ReturnType<typeof parseProbe>>): Promise<Proc[]> {
  const found = abandonedServers(probe)
  if (!found.length) return []
  const ran = await $.process.run(['/bin/zsh', '-c', claudeStartedProbe(found.map(p => p.pid))]).catch(toastFailure($, 'Checking which servers Claude started'))
  if (!ran) return []
  const ours = claudeStarted(ran.stdout)
  return found.filter(p => ours.has(p.pid))
}

/** One kill command: a shell's whole group (what it started goes with it), any other process by pid */
export function killCommand(procs: Proc[], probe: NonNullable<ReturnType<typeof parseProbe>>): string | undefined {
  const keep = new Set([probe.claude, probe.probe])
  const targets = [...new Set(procs.filter(p => !keep.has(p.pid) && !keep.has(p.pgid)).map(p => (/shell-snapshots/.test(p.command) && p.pgid === p.pid ? `-${p.pid}` : `${p.pid}`)))]
  return targets.length ? `kill -TERM -- ${targets.join(' ')} 2>&1 || :` : undefined
}

/** Stops what killCommand picks and toasts each; the shell call's own failure is toasted, never swallowed */
export async function stopProcesses($: EngineInterface, procs: Proc[], probe: NonNullable<ReturnType<typeof parseProbe>>, why: string) {
  const command = killCommand(procs, probe)
  if (!command) return
  const ran = await $.process.run(['/bin/zsh', '-c', command]).catch(toastFailure($, `Stopping ${why}`))
  if (ran?.stdout.trim()) $.ui.toast(`Stopping ${why}: ${ran.stdout.trim().slice(0, 200)}`)
  $.ui.toast(`Stopped ${why}: ${procs.map(p => `${p.pid} ${p.command.slice(0, 50)}`).join('; ').slice(0, 300)}`)
}

// At session end no tool call runs ("no session is bound"), so these probes go through $.process.run.
// Its shell isn't one of the session's, so it carries no snapshot name: the turn-end probe's is kept.
let lastSnapshot: string | undefined
async function probeNow($: EngineInterface) {
  const ran = await $.process.run(['/bin/zsh', '-c', PROBE]).catch(toastFailure($, 'The leftover-process check'))
  if (!ran) return null
  const probe = parseProbe(ran.stdout)
  if (!probe) {
    $.ui.toast(`The leftover-process check failed: no "probe" line in the ps output (${(ran.stdout + ran.stderr).slice(0, 80)})`)
    return null
  }
  probe.snapshot ??= lastSnapshot
  return probe
}

// Called from register.ts's session.start hook.
export async function stopAbandonedServersAtStart($: EngineInterface) {
  const probe = await probeNow($)
  if (probe) await stopProcesses($, await abandonedClaudeServers($, probe), probe, 'dev servers a closed session left running')
}

// Called from register.ts's one session.end hook: this session's own leftovers, any age, then other closed sessions' servers.
export async function stopLeftoversAtEnd($: EngineInterface) {
  const probe = await probeNow($)
  if (!probe) return
  const own = leftovers(probe, windows, 0)
  const ids = new Set(own.map(p => p.pid))
  await stopProcesses($, [...own, ...(await abandonedClaudeServers($, probe)).filter(p => !ids.has(p.pid))], probe, 'what this session left running')
}

export function registerLeftovers(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const from = Date.now()
    const ran = await next(e)
    windows.push([from, Date.now()])
    return ran
  })
}
