import type { EngineInterface, On } from 'claude-code'

import { commitFormatNote } from './commit-format'
import { CORRECTION, correctionNote } from './correction'
import { decisionsForPrompt, resendDecisions } from './decisions'
import { noteTaskNotification } from './finish-check'
import { resetHandoffNote } from './handoff-compact'
import { SCHEDULING, schedulingNote } from './no-scheduled-jobs'
import { numberedAnswerNote } from './numbered-answers'
import { takeFollowUpContext } from './open-outputs'
import { videoNote, videoTopicsFor } from './video'
import { inWorktree, worktreeScriptNote } from './worktree-refusal'

// The mod's one prompt.submit hook: the notes a prompt or a session start earns (commit
// format, worktree scripts, decisions, skill pointers). Named marketing.ts until 2026-12-07.
//
// personal-marketing (~/.claude/skills/personal-marketing) merges six personal-brand
// skills that were never loaded in 60 days (2026-09-11 to 2026-11-10). A prompt
// about ideas, launches, talks, audience growth or positioning now gets a note
// naming the skill and the one reference to read. Personal brand only: prompts
// in CData repos are skipped, its marketing skills are separate.

export type Topic = { key: string; ref: string; re: RegExp }

export const TOPICS: Topic[] = [
  {
    key: 'talks',
    ref: 'talks.md',
    re: /\b(cfp|call for (papers|proposals|speakers)|conference talk|talk (abstract|proposal|outline|slides)|my talk|speaking (slot|proposal|gig)|keynote|meetup talk|lightning talk|rehears\w+)\b/i,
  },
  {
    key: 'launches',
    ref: 'launches.md',
    re: /\b(launch\w*|announc\w*|ship\w*)\b[^.?!\n]{0,40}\b(project|post|series|repo|tool|site|newsletter|talk|course|app|library|plugin)\b/i,
  },
  {
    key: 'ideas',
    ref: 'ideas.md',
    re: /\b(blog|post|newsletter|article|video|content) ideas?\b|\bwhat should i (write|blog|post) about\b|\bideas? for (a |my |the )?(blog|post|newsletter|article)\b/i,
  },
  {
    key: 'audience',
    ref: 'audience.md',
    re: /\b(grow\w*|more|get|gain\w*)\b[^.?!\n]{0,30}\b(subscribers|audience|followers|readers|signups)\b/i,
  },
  {
    key: 'positioning',
    ref: 'positioning.md',
    re: /\b(positioning|differentiat\w+|stand out|my niche|personal brand)\b/i,
  },
]

export const isCdata = (cwd: string) => /\/dev\/cdata(\/|$)/.test(cwd)
// Synced documents aren't code or marketing: everyday wording there set off the debug note (context audit 2026-12-30).
export const isDocuments = (cwd: string) => /\/Sync\/Documents(\/|$)/.test(cwd)

// A finished subagent arrives as a prompt; its report is not Joe asking (10 of 44 pointer injections, week of 2026-11-12).
// A SubagentHandback report arrives as an <agent-message> from "another Claude session".
export const isAgentOutput = (text: string) =>
  /^\s*(?:<task-notification>|(?:Another Claude session sent a message:\s*)?<agent-message\b)/.test(text)

// Prompts Joe didn't type: a plugin's between-turn prompt, another session's message, a compaction summary,
// stop-hook feedback. The debug note fired on these in most of its 43 sessions over two weeks, and the
// skill loaded in 5 (context audit 2026-12-18).
export const notFromJoe = (text: string) =>
  /^\s*(?:The global plugin sent a message:|Another Claude session sent a message:|This session is being continued from a previous conversation|Stop hook feedback:)/.test(text)

// Joe's own words in a prompt: pasted blocks (meeting notes, logs) only count when he typed nothing else.
export function joesWords(text: string): string {
  const own = text.replace(/<pasted_content\b[^>]*>[\s\S]*?<\/pasted_content>/g, '')
  return own.trim() ? own : text
}

export function topicsFor(text: string): Topic[] {
  return TOPICS.filter(t => t.re.test(text))
}

export const note = (topics: Topic[]) =>
  `Personal marketing (global mod): load the personal-marketing skill (Skill tool, skill "personal-marketing") and read only ` +
  `${topics.map(t => `references/${t.ref}`).join(' and ')} for this. For a full plan (launch plan, talk plan, idea slate, ` +
  'audience or positioning review), hand it to the marketing-strategist subagent instead of doing it inline.'

// /social's repurpose mode (follow-up posts from one source, 2026-11-10). /social is
// a slash command, so asking for it in plain words never loaded it.
export const REPURPOSE =
  /\brepurpos\w*\b[^.?!\n]{0,30}\b(this|it|post|blog|talk|article|newsletter|issue|video|thread|recording)\b|\bfollow[- ]up posts?\b|\bmore posts (out of|from)\b|\b(a week|weeks?) of posts\b|\bturn (this|it|that|my|the)\b[^.?!\n]{0,40}\binto (more |several |a few |a week of )?posts\b/i

export const repurposeNote =
  'Repurpose (global mod): load the social skill (Skill tool, skill "social") and follow its "Repurpose: follow-up posts from one source" section.'

// The handoff skill (2026-11-12): sessions lost to closed terminals and timeouts.
export const HANDOFF =
  /\b(close|closing|end|ending|wrap up)\b[^.?!\n]{0,20}\b(this|the) session\b|\b(continue|pick (this|it) (back )?up|work on (this|it)( again)?)\b[^.?!\n]{0,15}\b(tomorrow|later|next time)\b|\bhand(ing)? (this |it )?off\b|\bpick up where (we|you|I) left off\b|\bwhat was left\b|\bsave (the )?state\b/i

export const handoffNote =
  'Handoff (global mod): load the handoff skill (Skill tool, skill "handoff") and follow it: write or read the resume file.'

// grill-me (2026-11-12): stress-tests a plan before Joe commits to it.
export const GRILL =
  /\bgrill (me|this|it|that)\b|\bgrill (the|my) (plan|idea|design|approach|proposal)\b|\bpoke holes\b|\bstress[- ]test (this|the|my|that)? ?(plan|idea|design|approach)\b|\bpre-?mortem\b|\bwhat could go wrong with (this|the|my) (plan|idea|design|approach)\b/i

export const grillNote =
  'Grill (global mod): load the grill-me skill (Skill tool, skill "grill-me") and follow it: interview one question at a time, then a pre-mortem for big or hard-to-undo plans.'

// be-delusional (2026-12-10, adapted from DannyMac180/skills): a 10x-100x rewrite of a task.
export const DELUSIONAL =
  /\bbe delusional\b|\bthink (huge|bigger|10x|100x)( (here|about|on)\b|[.!?,]|$)|\b(10|100)x (this|it|that)\b|\bpush (this|it|that) harder\b/i

export const delusionalNote =
  'Delusional (global mod): load the be-delusional skill (Skill tool, skill "be-delusional") and follow it: the four questions, one rewritten prompt, then stop for his go.'

// diagnosing-bugs (2026-12-04, adapted from mattpocock/skills): a failing command before any theory.
// A bare "debug" or "doesn't work" misfired on Joe quoting a reply ("the debug trigger", "Tuesday doesn't work"), 2026-12-04.
export const DEBUG =
  /\b(debug|diagnose|troubleshoot)\s+(this|it|that|the|my|why|what)\b|\bwhy (is|are|does|do|did|isn'?t|aren'?t|doesn'?t|won'?t)\b[^.?!\n]{0,60}\b(broken|fail\w*|crash\w*|hang\w*|slow|not work\w*|stop\w* working|error\w*|flak\w*)\b|\b(is|are|keeps?|still)\s+(broken|failing|crashing|flaky|hanging)\b|\bstopped working\b|\b(doesn'?t|don'?t) work anymore\b|\b(isn'?t|aren'?t|is not|are not) working\b/i

export const debugNote =
  'Debug (global mod): load the diagnosing-bugs skill (Skill tool, skill "diagnosing-bugs") and follow it: known-fix search for devices and apps, then one command that fails on this bug before any theory.'

// Notes already sent this session, by key.
const sent = new Set<string>()
// The notes compaction drops (decisions, the working rules, the handoff note) go out again with
// the next prompt: on 2026-12-07 a worktree session hit three refusals after its summary.
// Detected here, not from session.compact or session.append: Claude Code's built-in
// cc-plugin-sec-default passed both on without running the mod's hooks, on two compactions.
// The next request's first message is the summary after a compaction (or a new one after /clear).
let firstMessage: string | undefined
export async function resendIfCompacted($: EngineInterface) {
  const messages = await $.session.messages({ as: 'api' })
  if ('deny' in messages) return
  const first = JSON.stringify(messages[0] ?? null)
  if (firstMessage !== undefined && first !== firstMessage) {
    resendDecisions()
    resetHandoffNote()
    sent.delete('commit-format')
    sent.delete('worktree-scripts')
  }
  firstMessage = first
}

// The commit format and worktree notes go out with the session's first git command, not its
// first prompt: most sessions never commit (context audit 2026-12-18: 354 commit-format and 159
// worktree sends in 3 days, mostly on prompts with no git work in them).
export function registerSessionNotes(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || !/\bgit\b/.test(e.command)) return ran
    const notes: string[] = []
    if (!sent.has('commit-format')) {
      notes.push(commitFormatNote)
      sent.add('commit-format')
    }
    if (!sent.has('worktree-scripts') && inWorktree(await $.session.cwd())) {
      notes.push(worktreeScriptNote)
      sent.add('worktree-scripts')
    }
    return notes.length ? { ...ran, context: [...(ran.context ?? []), ...notes] } : ran
  })
  on('prompt.submit', async ($, e, next) => {
    const followUp = takeFollowUpContext(e)
    if (followUp.length) return next({ ...e, context: [...(e.context ?? []), ...followUp] })
    if (isAgentOutput(e.text)) noteTaskNotification(e.text)
    if (e.command || e.isMeta || isAgentOutput(e.text)) return next(e)
    await resendIfCompacted($)
    const notes: string[] = []
    const decisions = await decisionsForPrompt($)
    if (decisions) notes.push(decisions)
    if (notFromJoe(e.text)) return notes.length ? next({ ...e, context: [...(e.context ?? []), ...notes] }) : next(e)
    const text = joesWords(e.text)
    const cwd = await $.session.cwd()
    if (isDocuments(cwd)) return notes.length ? next({ ...e, context: [...(e.context ?? []), ...notes] }) : next(e)
    const answers = numberedAnswerNote(text)
    if (answers) notes.push(answers)
    const video = videoTopicsFor(text).filter(t => !sent.has(t.key))
    if (video.length) notes.push(videoNote(video))
    const cdata = isCdata(cwd)
    const fresh = cdata ? [] : topicsFor(text).filter(t => !sent.has(t.key))
    if (fresh.length) notes.push(note(fresh))
    const repurpose = !sent.has('repurpose') && !cdata && REPURPOSE.test(text)
    if (repurpose) {
      notes.push(repurposeNote)
      sent.add('repurpose')
    }
    if (HANDOFF.test(text)) notes.push(handoffNote)
    if (SCHEDULING.test(text)) notes.push(schedulingNote)
    if (CORRECTION.test(text)) notes.push(correctionNote)
    if (!sent.has('grill') && GRILL.test(text)) {
      notes.push(grillNote)
      sent.add('grill')
    }
    if (!sent.has('delusional') && DELUSIONAL.test(text)) {
      notes.push(delusionalNote)
      sent.add('delusional')
    }
    if (!sent.has('debug') && DEBUG.test(text)) {
      notes.push(debugNote)
      sent.add('debug')
    }
    if (!notes.length) return next(e)
    for (const t of [...video, ...fresh]) sent.add(t.key)
    return next({ ...e, context: [...(e.context ?? []), ...notes] })
  })
}
