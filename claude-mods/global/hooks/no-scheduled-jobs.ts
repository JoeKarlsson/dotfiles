import type { EngineInterface, On } from 'claude-code'

import { segments, words } from './shell'

// Sessions kept setting up scheduled jobs and background processes on the work
// MacBook (a launchd backup job for bechdel-test, 2026-12-03). Joe: "adding scheduled
// tasks on the computer is not a reliable way to, like, as background processes",
// and "I fucking hate when you add shit on this computer". Installing programs is
// fine. Only the work Mac (chezmoi machine = "work") is guarded: claude-dev runs
// cron jobs on purpose, and commands sent over ssh to another host pass.

export const REASON = (what: string) =>
  `No scheduled jobs on the work Mac (global mod): this would ${what}. Joe: "adding scheduled tasks on the computer ` +
  'is not a reliable way" to run background processes. Installing programs is fine. A repo\'s automation runs in its ' +
  "CI or deploy pipeline, or stays a command Joe runs; a standing background job anywhere needs a very good reason he agrees to first."

const LAUNCHD_DIR = /\/Library\/Launch(Agents|Daemons)\//
const LAUNCHCTL_STARTS = new Set(['bootstrap', 'load', 'kickstart', 'enable', 'submit', 'start'])
const BREW_SERVICE_STARTS = new Set(['start', 'restart', 'run'])
const FILE_WRITERS = new Set(['cp', 'mv', 'ln', 'tee', 'install', 'ditto', 'rsync', 'touch'])
const DETACHERS = new Set(['nohup', 'disown', 'setsid'])

// What a shell line would schedule or leave running, or null.
export function schedulingAction(command: string): string | null {
  for (const segment of segments(command)) {
    let w = words(segment)
    while (w[0] === 'sudo' || /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0] ?? '')) w = w.slice(1)
    const cmd = (w[0] ?? '').split('/').pop() ?? ''
    if (cmd === 'ssh') continue
    if (cmd === 'launchctl' && LAUNCHCTL_STARTS.has(w[1] ?? '')) return `start a launchd job (launchctl ${w[1]})`
    if (cmd === 'crontab' && !(w.length === 2 && w[1] === '-l')) return 'change the crontab'
    if (cmd === 'brew' && w[1] === 'services' && BREW_SERVICE_STARTS.has(w[2] ?? '')) return `start a background service (brew services ${w[2]})`
    if (DETACHERS.has(cmd)) return `leave a process running after the session (${cmd})`
    if (FILE_WRITERS.has(cmd) && w.some(a => LAUNCHD_DIR.test(a))) return 'install a launchd job'
    if (/>\s*["']?[^\s"']*\/Library\/Launch(Agents|Daemons)\//.test(segment)) return 'install a launchd job'
  }
  return null
}

// A prompt about automating or scheduling repo work gets the rule before anything is proposed (2026-12-03:
// a session suggested a homelab job after Joe said no). Kept out of CLAUDE.md, which every session loads.
// Verbs only: "triggered automatically", HA "automations" and scheduling posts misfired (2026-12-04).
// "every day" needs a verb asking for a run, and cron ends as a word: "Cronenberg", "are my mixes still
// updating every day?" and "fix everything it finds every week" misfired (2026-12-24).
export const SCHEDULING = /\b(automat(e|es|ed|ing)|schedul\w*\b[^.?!\n]{0,25}\b(jobs?|tasks?|runs?|backups?|scripts?|syncs?|checks?)|cron(tab|jobs?)?|launchd|background (jobs?|process\w*|tasks?)|recurring|nightly|(run|sync|back ?up|check|refresh|update|rebuild|scan|pull) [^.?!\n]{0,25}\b(every|each) (day|night|week|hour|morning))\b/i

export const schedulingNote =
  "Automation (global mod): a repo's automation runs in its CI or deploy pipeline, or stays a command Joe runs. " +
  'Never set up or suggest a scheduled job or constant background process for it (launchd, cron, a homelab service) ' +
  'without a very good justification Joe agrees to first. Joe: "That\'s a crazy pick for you to like decide to do."'

export const writesLaunchdJob = (path: string) => LAUNCHD_DIR.test(path)

const HOME_OF = /^(\/Users\/[^/]+)(?=\/|$)/

async function isWorkMac($: EngineInterface): Promise<boolean> {
  const home = HOME_OF.exec(await $.session.cwd())?.[1] ?? (await $.env.get('HOME'))
  if (!home?.startsWith('/Users/')) return false
  const config = await $.fs.read(`${home}/.config/chezmoi/chezmoi.toml`)
  return /^\s*machine\s*=\s*"work"/m.test(String(config))
}

export function registerNoScheduledJobs(on: On) {
  on('tool.call', { tool: ['Write', 'Edit'] }, async ($, e, next) =>
    writesLaunchdJob(e.file_path) && (await isWorkMac($)) ? { deny: REASON('install a launchd job') } : next(e),
  )

  // Monitor runs shell commands too (Claude Code mods docs, 2026-12-28).
  on('tool.call', { tool: ['Bash', 'Monitor'] }, async ($, e, next) => {
    const action = schedulingAction(e.command ?? '')
    return action && (await isWorkMac($)) ? { deny: REASON(action) } : next(e)
  })
}
