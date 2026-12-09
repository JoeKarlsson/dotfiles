import type { EngineInterface, On } from 'claude-code'

import { segments, words } from './shell'

// 2026-12-07: a fix agent spent an hour in a sleep loop (a script it ran in the background)
// waiting for old Wazuh events to leave a 6 h window, on a fix that had shipped that morning.
// The waiting rule in its brief said to hand back; nothing made it. A subagent now gets
// WAIT_LIMIT_MS of waiting in all (sleeping Bash calls and Monitor watches), then every
// further wait is refused with the hand-back instruction.
export const WAIT_LIMIT_MS = 10 * 60_000

const handBack =
  'You have used your 10 minutes of waiting in this agent (global mod). Stop waiting: report what you ' +
  'finished and the exact check to run, and from when, so the next session runs it. A wait you ' +
  'sit through blocks the session that sent you (Joe, 2026-12-07: "You spent an hour trying to solve an agent\'s work").'

const backgroundRefusal =
  'A background command that sleeps can outlast your 10 minutes of waiting with nothing to stop it (global mod). ' +
  'Wait with Monitor (an until-condition) or a foreground loop, which count against the 10 minutes, or hand back ' +
  'with the check to run later.'

// A sub-second sleep in a script is a lock retry, not a wait: claim-paths.sh's `sleep 0.1`
// made every run of it (and `wc -l` of any sleeping script) count as waiting, so an agent past
// its 10 minutes couldn't release its claims or read a file (2026-12-09).
const SLEEP_IN_SCRIPT = /(^|[\s;&|(])sleep\s+(?!0*\.\d)|\bsleep\((?!0*\.\d)/m
const SCRIPT = /\.(sh|bash|zsh|py)$/

const LEADS = new Set(['do', 'then', 'else', 'while', 'until', 'if', '!', '{', '(', 'time', 'nice', 'exec'])
const INTERPRETERS = new Set(['bash', 'sh', 'zsh', 'python', 'python3', 'source', '.'])

// Commands that run the rest of the line: `timeout 60 bash wait.sh` still runs wait.sh.
const WRAPPERS = new Set(['timeout', 'nohup', 'env', 'sudo', 'caffeinate'])

/** The script a segment runs: its command word, or an interpreter's first non-flag argument. */
function scriptRun(seg: string[]): string | undefined {
  let i = seg.findIndex(x => !LEADS.has(x) && !/^[A-Za-z_][A-Za-z0-9_]*=/.test(x))
  while (i >= 0 && WRAPPERS.has(seg[i] ?? '')) {
    i++
    while (i < seg.length && /^(-|[0-9.]+[smhd]?$|[A-Za-z_][A-Za-z0-9_]*=)/.test(seg[i] ?? '')) i++
  }
  const cmd = seg[i]
  if (cmd === undefined) return undefined
  if (SCRIPT.test(cmd)) return cmd
  if (!INTERPRETERS.has(cmd.split('/').pop() ?? '')) return undefined
  return seg.slice(i + 1).find(x => !x.startsWith('-') && SCRIPT.test(x))
}

/** True when a command sleeps: `sleep` run as a command or `*.sleep(` in it, or either in a script file it runs. */
export async function sleeps($: EngineInterface, command: string): Promise<boolean> {
  const segs = segments(command).map(words)
  if (segs.some(w => w.find(x => !LEADS.has(x)) === 'sleep')) return true
  const all = segs.flat()
  if (all.some(w => /\bsleep\(/.test(w))) return true
  const cwd = await $.session.cwd()
  for (const w of segs.map(scriptRun).filter((x): x is string => !!x)) {
    const file = w.startsWith('/') ? w : `${cwd}/${w}`
    if ((await $.fs.exists(file)) && SLEEP_IN_SCRIPT.test(await $.fs.read(file))) return true
  }
  return false
}

const spent = new Map<string, number>() // agentId -> ms waited

export function registerAgentWaitLimit(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (!e.agentId || !(await sleeps($, e.command))) return next(e)
    if (e.run_in_background) return { deny: backgroundRefusal }
    const left = WAIT_LIMIT_MS - (spent.get(e.agentId) ?? 0)
    if (left <= 0) return { deny: handBack }
    const start = await $.clock.now()
    try {
      return await next({ ...e, timeout: Math.min(e.timeout ?? 120_000, left) })
    } finally {
      spent.set(e.agentId, (spent.get(e.agentId) ?? 0) + (await $.clock.now()) - start)
    }
  })

  // A watch's time is charged when it starts: it runs on after the call returns.
  on('tool.call', { tool: 'Monitor' }, async ($, e, next) => {
    if (!e.agentId) return next(e)
    const used = spent.get(e.agentId) ?? 0
    const left = WAIT_LIMIT_MS - used
    if (left <= 0) return { deny: handBack }
    const timeout_ms = Math.min(e.timeout_ms ?? 300_000, left)
    spent.set(e.agentId, used + timeout_ms)
    return next({ ...e, timeout_ms })
  })
}
