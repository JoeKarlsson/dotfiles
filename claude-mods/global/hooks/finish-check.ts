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
  'Before you stop (global mod, finish check): this turn changed things. ' +
  '1) Clean up what you made: scratch and temp files, worktrees and branches whose work is on the remote ' +
  '(git worktree list), browser tabs you opened, background jobs still running, test data. A tab or server Joe still ' +
  'needs stays open: one where you wait on him to log in or act, or a page you gave him to look at (Joe: ' +
  '"You keep closing the window before I log you in"). Delete throwaway things; ' +
  'real data needs a backup or Joe\'s OK. ' +
  '2) Make sure the change is deployed, committed and pushed, and anything you restarted is back up. ' +
  '3) Triage for Joe, never hand him the pile (Joe: "help me triage ' +
  'these as opposed to just giving me all this information"). Sweep what you touched for what he didn\'t think to ask ' +
  'about (Joe: "things that were caught that I didn\'t think to ask about that would make this more secure ' +
  'or more reliable, faster, better ... fill a gap that I didn\'t foresee"). Look as the owner who maintains this repo ' +
  'and its hooks for years: bugs, security holes, reliability gaps, inconsistencies with the rest of the repo, code ' +
  'that will be hard to maintain, slow paths, missing tests or monitoring, mess, outdated things, and the gaps nobody ' +
  'planned for. A bigger improvement or new feature you\'d recommend, Big or Medium, goes under Needs you with your pick. Keep the loop self-improving (Joe: "if you see ' +
  'low-hanging like skill updates, just go ahead and do them"): every turn that hit friction fixes the skill, hook, ' +
  'memory or knowledge concept behind it. Reach wider each time (Joe: "expanding out the scope of what ' +
  'we\'re improving to improve the resiliency of every single project I\'m working on"): the same bug, gap or missing ' +
  'guard in his other repos and services gets fixed too. When that cross-repo part is a long, independent dig, ' +
  'hand it to a background agent with a narrow brief so this session stays on his task (Joe: delegate ' +
  'when worthwhile). Only what is truly his (taste, new features, sends to real people, money, other people\'s ' +
  'repos, deleting real data, hard to undo) goes to him; drop FYIs and niche ideas (Joe: "super niche ... ' +
  'I don\'t fucking need that"). ' +
  '4) End the task cleanly, like a person (Joe: "end it cleanly for me. I\'m a human ' +
  'being. Be simple, be empathetic, be kind to me"): a few short lines in his terms, what shipped and where, that it ' +
  'works and how you know, what was removed, then one closing line that it\'s all cleaned up and he\'s good to go. ' +
  'Do the cleanup, hook and worktree housekeeping without narrating it, and never ask him about another session\'s ' +
  'work; mention it only if it failed or needs him. A fix beyond his ask gets one plain "Also fixed:" line, only when ' +
  'there was one. If something truly needs him, end instead on "Needs you:" with at most 3 numbered items, biggest ' +
  'first, each tagged **Big** (breaks or risks something he uses, his data, security or money) or **Medium** (he\'d ' +
  'notice it in a normal week), what it is in plain words, why it matters to him, and your pick; an item carried from ' +
  'an earlier reply is restated or answered, never dropped without a word. Never just apologise: fix it. ' +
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

// Joe (2026-12-07): "what's the level of impact on these things?" Each item he's asked about carries one.
const isImpactTagged = (item: string) => /\*\*(Big|Medium)\b/.test(item)

// The answer already ends on step 4: a "Needs you:" section (only its bullets after it, at most 3, each tagged) or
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

// The answer closes the task cleanly: its last line tells Joe he's good to go ("end it cleanly for me", 2026-12-11).
export function closesCleanly(answer: string): boolean {
  const lastLine = answer.trimEnd().split('\n').at(-1) ?? ''
  return /\byou(\u2019|')?re (all )?(good to go|good|all set|set)\b|\bnothing (else )?needs you\b/i.test(lastLine)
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

// The reply hands Joe steps it could do itself: a click path ("To get it back, open 1Password, go to
// **Archive** ... and choose **Restore**", 05b86622) or asking whether he did one yet ("Have you logged out
// of SEMrush in Chrome ... yet?", 450efd69). Joe answered "No, I want you to ..." both times (context audit
// 2026-12-16). A "try it" line showing him a result is fine.
const UI_STEP = /\b(open|go to|click|choose|select|tap|log (?:in|out)|sign (?:in|out)|navigate to)\b/gi
export function handsJoeSteps(answer: string): boolean {
  if (/(?:^|[.!]\s+)Have you (?:\w+ed|done|run|set up|signed|logged)\b[^?\n]*\byet\?/im.test(answer)) return true
  return answer.split(/(?<=[.!?])\s+|\n+/).some(sentence =>
    !/\b(I|I'(?:ll|ve|m)|we|try it|to see it)\b/i.test(sentence) && (sentence.match(UI_STEP)?.length ?? 0) >= 3)
}

let stepsSent = false

export const stepsNote =
  'Before you stop (global mod, finish check): your reply hands Joe steps to do. Do every step you can yourself ' +
  '(CLI, API, Chrome, op) and hand him only the part that truly needs him, such as typing a password, saying why ' +
  '(Joe: "No, I want you to restore it").'

// The reply proposes rotating an exposed secret. Joe: "I don't want to do any password rotations." (2026-11-30);
// the memory alone didn't hold: a 12-06 health check proposed new passwords, and a 12-16 pearl-site session told
// him to "treat it as burned" and roll a Cloudflare token he had pasted into chat (context audit 2026-12-18).
const ROTATION =
  /\b(?:rotat(?:e|ing)|roll(?:ing)?|revok(?:e|ing))\b(?:[^.,;\n]{0,40}?)\b(?:key|token|password|secret|credential)s?\b|\btreat (?:it|them|that|this|the \w+) as (?:burned|compromised)\b/i
export function suggestsRotation(answer: string): boolean {
  // A reply about the rule itself ("the memory still asked to remind him to rotate keys") isn't a suggestion.
  return ROTATION.test(answer) && !/\bno[- ]rotations?\b/i.test(answer)
}

let rotationSent = false

export const rotationNote =
  'Before you stop (global mod, finish check): your reply suggests rotating a key, token or password. Joe doesn\'t ' +
  'want rotations suggested ("I don\'t want to do any password rotations."): remove the secret from code or history ' +
  'if it\'s there and drop the rotation, unless it is publicly leaked and being abused.'

// The one turn.complete hook lives in open-outputs.ts; it asks this.
// running: background agents and shells the main loop started that are still going.
export function takeFinishNote(answer: string, running = 0): string | undefined {
  if (running) { deferred ||= changed; return undefined }
  if (promisesMoreWork(answer)) { changed = deferred = false; return promiseNote }
  const rotationSentLastTurn = rotationSent
  rotationSent = false
  if (!rotationSentLastTurn && suggestsRotation(answer)) { rotationSent = true; changed = deferred = false; return rotationNote }
  // Once per run: steps only Joe can do (a phone app, a physical switch) would otherwise bounce back every turn.
  const stepsSentLastTurn = stepsSent
  stepsSent = false
  if (!stepsSentLastTurn && handsJoeSteps(answer)) { stepsSent = true; changed = deferred = false; return stepsNote }
  if (!changed) return undefined
  changed = deferred = false
  return endsOnStep3(answer) || closesCleanly(answer) ? undefined : finishNote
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
