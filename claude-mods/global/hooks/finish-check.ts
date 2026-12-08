import type { EngineInterface, On } from 'claude-code'

// Joe (2026-11-13): when a task is finished, clean up everything (worktrees, temp files,
// tabs, background jobs). The long "Anything else" list of everything found overwhelmed him (2026-12-07),
// so safe fixes get done and only what needs him ends the reply, under "Needs you:".
// So a main-loop turn that changed something gets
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
  '3) Triage for Joe, never hand him the pile (Joe, 2026-12-07: "if you spot a bug, fucking fix it ... help me triage ' +
  'these as opposed to just giving me all this information"). Sweep what you touched for what he didn\'t think to ask ' +
  'about (Joe, 2026-12-07: "things that were caught that I didn\'t think to ask about that would make this more secure ' +
  'or more reliable, faster, better ... fill a gap that I didn\'t foresee"). Look as the owner who maintains this repo ' +
  'and its hooks for years: bugs, security holes, reliability gaps, inconsistencies with the rest of the repo, code ' +
  'that will be hard to maintain, slow paths, missing tests or monitoring, mess, outdated things, and the gaps nobody ' +
  'planned for. A bigger improvement or new feature you\'d recommend, Big or Medium, goes under Needs you with your pick. Keep the loop self-improving (Joe, 2026-12-07: "if you see ' +
  'low-hanging like skill updates, just go ahead and do them"): every turn that hit friction fixes the skill, hook, ' +
  'memory or knowledge concept behind it. Reach wider each time (Joe, 2026-12-07: "expanding out the scope of what ' +
  'we\'re improving to improve the resiliency of every single project I\'m working on"): the same bug, gap or missing ' +
  'guard in his other repos and services gets fixed too. Hand that cross-repo part to one background agent ' +
  '(run_in_background) with a narrow brief naming the bug and where to look, so this session stays on his task (Joe ' +
  'picked this 2026-12-07); its fixes join "Also fixed" when it reports. The scope grows; what he reads doesn\'t. Anything safe ' +
  'and reversible: do it now, without asking, and name it under "Also fixed:", one short line per project in plain ' +
  'words ("homeassistant-config: the garage alert no longer fires twice"), however many fixes it holds. Every reply after a turn that changed things carries that line: if a real sweep ' +
  'found nothing, write "Also fixed: nothing found (checked: <what you looked at>)". Only what is truly his (taste, ' +
  'new features, sends to real people, money, other people\'s repos, deleting real data, hard to undo) goes to him. ' +
  'Drop FYIs, no-action items and niche ideas (Joe, 2026-12-07: "super niche ... I don\'t fucking need that"); don\'t mention them. ' +
  'End on "Needs you:" with at most 3 numbered items, biggest first, each tagged by impact so he can see its importance ' +
  '("what\'s the level of impact on these things?"): **Big** = breaks or risks something he uses, his data, security or money; ' +
  '**Medium** = he\'d notice it in a normal week (saves time, fixes an annoyance). Anything smaller is dropped. Each item: the ' +
  'tag, what the thing is in plain words (never only a commit or shorthand), one line on why it matters to him, and your pick. ' +
  'If the facts already settle it, decide it yourself instead of asking; an item carried from an earlier reply is restated in ' +
  'full or answered, never dropped without a word (Joe, 2026-12-08: "you didn\'t tell me what they were ... and then you just ' +
  'dropped it"). Or "Needs you: nothing." Keep the reply to a few lines (Joe, 2026-12-07: "I have ADHD ... I need this ' +
  'to be like more concise, actionable"): what works now, no recap of how; do the obvious next step instead of offering it. If this reply already did all of this, just stop.'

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

// Joe (2026-12-07): "what's the level of impact on these things?" Each item he's asked about carries one.
const isImpactTagged = (item: string) => /\*\*(Big|Medium)\b/.test(item)

// The answer already ends on step 3: a "Needs you:" section (only its bullets after it, at most 3, each tagged) or
// a question for Joe. Then the follow-up would only repeat it, an extra turn each time (2026-12-01).
// A question may be followed by one recommendation sentence ("Apply all 9? My recommendation is yes.",
// context audit 2026-12-07), which used to read as not ending on a question. A second sentence fails.
export function endsOnStep3(answer: string): boolean {
  const lines = answer.trimEnd().split('\n')
  const at = lines.findLastIndex(l => /^\s*(\*\*)?Needs you\b/i.test(l))
  if (at >= 0) {
    const after = lines.slice(at + 1)
    // A list item starts a line; an indented continuation line doesn't.
    const items = after.filter(l => /^([-*]|\d+\.)\s/.test(l))
    if (after.every(l => /^(\s|[-*]\s|\d+\.\s|$)/.test(l)) && items.length <= 3 && items.every(isImpactTagged)) return true
  }
  const lastLine = lines.at(-1) ?? ''
  if (!lastLine.includes('?')) return false
  const afterQuestion = lastLine.slice(lastLine.lastIndexOf('?') + 1).trim()
  return afterQuestion === '' || (/[.!]$/.test(afterQuestion) && !/[.!]\s/.test(afterQuestion))
}

// A changing turn reports its sweep: an "Also fixed:" line naming fixes, or "nothing found (checked: ...)".
// Replies that ended neatly on "Needs you: nothing" skipped the sweep: of the sessions in the 4 hours after the
// 2026-12-07 rewrite, one reported a real fix and the rest said "Also fixed: nothing this turn" or left it out.
export function reportsSweep(answer: string): boolean {
  const line = /^\s*\**Also fixed\b\**:?\**(.*)$/im.exec(answer)
  if (!line) return false
  const rest = (line[1] ?? '').trim()
  return !/^(nothing|none)\b/i.test(rest) || /\bchecked\b/i.test(rest)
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
  return endsOnStep3(answer) && reportsSweep(answer) ? undefined : finishNote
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
