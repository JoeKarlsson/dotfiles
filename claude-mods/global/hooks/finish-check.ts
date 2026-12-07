import type { EngineInterface, On } from 'claude-code'

// Joe (2026-11-13): when a task is finished, clean up everything (worktrees, temp files,
// tabs, background jobs), then end on the open yes/no question when something needs him (2026-11-25), else
// an "Anything else:" line that tells him what else is worth doing, never a question asking him
// (2026-11-27: "it's supposed to be for you to tell me if there's anything else"), including the
// follow-ups he didn't think to ask for. So a main-loop turn that changed something gets
// one follow-up prompt with this checklist when its turn ends (open-outputs' turn.complete).

// A Bash command that changes things, beyond reading: commits, pushes, deploys, file surgery.
export const isChangeCommand = (command: string) =>
  /\bgit\b(\s+-C\s+\S+)*\s+(commit|push|worktree\s+add)\b|\b(make\s+deploy|tofu\s+apply|ansible-playbook|ha_git\.sh\s+commit|scp|rsync|mkdir|mktemp)\b/.test(command)

export const finishNote =
  'Before you stop (global mod, finish check: Joe 2026-11-13): this turn changed things. ' +
  '1) Clean up what you made: scratch and temp files, worktrees and branches whose work is on the remote ' +
  '(git worktree list), browser tabs you opened, background jobs still running, test data. Delete throwaway things; ' +
  'real data needs a backup or Joe\'s OK. ' +
  '2) Make sure the change is deployed, committed and pushed, and anything you restarted is back up. ' +
  '3) End your reply with the open yes/no question if something needs Joe; otherwise with an "Anything else:" section ' +
  'that TELLS Joe what else we should do (never ask him "Anything else?"), numbered like a health-check report so he can ' +
  'reply "do 1 and 3": one running list, each item starting with its kind (**Bug**, **Security**, **Reliability**, ' +
  '**Performance**, **Coverage**, **Cleanup**, **Upgrade**, **Skill/process**, **Improvement**, **Next step**) and ending ' +
  'with what you recommend. Don\'t limit it (Joe, 2026-12-06: "I want more stuff. Don\'t limit it"): sweep everything you ' +
  'touched or saw for coverage (tests, monitoring, drills), reliability, security, performance, mess to clean up, and things ' +
  'to update or upgrade, plus bugs found along the way, skill, hook or process improvements from this session\'s struggles, ' +
  'extensions nobody discussed, things he missed or still pending, follow-ups, and the same bug elsewhere. ' +
  'It\'s a self-improvement loop (Joe, 2026-12-06: "every single time you should be working on improving the loops and ' +
  'flow and improving the apps ... widening larger and larger"): include items that improve the loop itself (skills, ' +
  'hooks, checks, drills, this workflow) and items that improve the apps and services you touched, each sweep wider than the last. ' +
  'Do the ones that are clearly part of the task instead of listing them; ' +
  'offer the rest once. If none, write "Anything else: nothing from me." ' +
  'If this reply already did all of this, just stop.'

let changed = false
// A changing turn that ended while background work ran: its check waits for the turn after it finishes.
let deferred = false
export const resetFinishCheck = () => { changed = deferred }

// The check fired at every turn end while the session's background agents still ran, asking for
// the final report each time (2026-12-07). So it waits for them, background shells and monitors.
const backgroundTasks = new Set<string>()

// A finished background task arrives as a <task-notification> prompt naming its id with a <status>.
// A Monitor also sends one per output line ("Monitor event"), with no <status>: it's still running.
export function noteTaskNotification(text: string) {
  for (const block of text.split('<task-notification>')) {
    const id = /<task-id>([^<]+)<\/task-id>/.exec(block)?.[1]
    if (id && block.includes('<status>')) backgroundTasks.delete(id)
  }
}

export async function runningBackgroundWork($: EngineInterface): Promise<number> {
  const agents = (await $.agent.list()).filter(a => a.parentId === undefined && a.kind === 'local_agent' && (a.taskStatus === 'running' || a.taskStatus === 'pending'))
  return agents.length + backgroundTasks.size
}

// The answer already ends on step 3: an "Anything else:" section (only its bullets after it) or
// a question for Joe. Then the follow-up would only repeat it, an extra turn each time (2026-12-01).
// A question may be followed by one recommendation sentence ("Apply all 9? My recommendation is yes.",
// context audit 2026-12-07), which used to read as not ending on a question. A second sentence fails.
export function endsOnStep3(answer: string): boolean {
  const lines = answer.trimEnd().split('\n')
  const at = lines.findLastIndex(l => /^\s*(\*\*)?Anything else\b/i.test(l))
  if (at >= 0 && lines.slice(at + 1).every(l => /^(\s|[-*]\s|\d+\.\s|$)/.test(l))) return true
  const lastLine = lines.at(-1) ?? ''
  if (!lastLine.includes('?')) return false
  const afterQuestion = lastLine.slice(lastLine.lastIndexOf('?') + 1).trim()
  return afterQuestion === '' || (/[.!]$/.test(afterQuestion) && !/[.!]\s/.test(afterQuestion))
}

// The reply's last line promises work this turn didn't do ("**Next:** I'll send UniFi syslog into Wazuh",
// a4531150; "I'm waiting on the deploy", 9147c138): Joe had to type "cont" both times (context audit 2026-12-07).
// A question ("Say yes and I'll apply them?") is asking, not promising.
export function promisesMoreWork(answer: string): boolean {
  const lastLine = answer.trimEnd().split('\n').at(-1) ?? ''
  return !lastLine.includes('?') && /(^|[\s*:])(I'll|I will|I'm waiting|Next:?\**\s+I)\b/.test(lastLine)
}

export const promiseNote =
  'Before you stop (global mod, finish check): your reply ends by saying what you\'ll do next. Do it now in this turn, ' +
  'or, if it needs Joe, end on the one yes/no question instead.'

// The one turn.complete hook lives in open-outputs.ts; it asks this.
// running: background agents and shells the main loop started that are still going.
export function takeFinishNote(answer: string, running = 0): string | undefined {
  if (running) { deferred ||= changed; return undefined }
  if (promisesMoreWork(answer)) { changed = deferred = false; return promiseNote }
  if (!changed) return undefined
  changed = deferred = false
  return endsOnStep3(answer) ? undefined : finishNote
}

export function registerFinishCheck(on: On) {
  // A stopped shell may send no notification, which would keep the check quiet for the rest of the session.
  on('tool.call', { tool: 'TaskStop' }, async ($, e, next) => {
    const ran = await next(e)
    if (!ran.isError && ran.deny === undefined) backgroundTasks.delete(e.task_id ?? e.shell_id ?? '')
    return ran
  })

  // A persistent monitor runs until the session ends, so waiting for it would silence the check for good.
  on('tool.call', { tool: 'Monitor' }, async ($, e, next) => {
    const ran = await next(e)
    if (!e.agentId && !ran.isError && ran.deny === undefined && ran.result && !ran.result.persistent) backgroundTasks.add(ran.result.taskId)
    return ran
  })

  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit', 'EnterWorktree', 'Bash'] }, async ($, e, next) => {
    const ran = await next(e)
    if (e.agentId || ran.isError || ran.deny !== undefined) return ran
    const shell = e.tool === 'Bash' ? (ran.result as { backgroundTaskId?: string } | undefined)?.backgroundTaskId : undefined
    if (shell) backgroundTasks.add(shell)
    if (e.tool !== 'Bash' || isChangeCommand((e as { command: string }).command)) changed = true
    return ran
  })
}
