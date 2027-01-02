import type { EngineInterface, ToolCallResult } from 'claude-code'

import { toastFailure } from './failure'

// A compaction drops the reasoning, the files read, the approaches tried and anything Joe
// said only in chat; the handoff skill names what has to survive (2026-12-04, adapted from
// The Adam Repo's context-primer). Its description alone rarely fired, so two moments are
// wired: the summarizer is told to keep the handoff's sections (compact-instructions.txt, printed by
// the PreCompact hook in hooks.json), and the main loop is told once, as the context fills, to write a
// handoff at its next phase boundary while it still holds the details (here).
// A settings hook, not session.compact: Claude Code's built-in cc-plugin-sec-default passes that event
// on past this mod, so the instructions never reached a summary (context audit 2027-01-02).

// Share of the auto-compaction point, not of the model's window: auto-compaction ran at about 370k tokens
// of a 1M window, so 70% of the window was never reached and the note never went out (context audit
// 2026-12-30: 77 compactions in 3 days, no notes).
export const HANDOFF_THRESHOLD_PERCENT = 70

export const handoffNote = (percent: number) =>
  `Context is ${percent}% of the way to auto-compaction, so a compaction is coming. At the next phase boundary (not halfway through one ` +
  'change), run the handoff skill to write the resume file while you still hold the details.'

let sent = false
let compactsAt: number | undefined
// Called from register.ts when the mod registers, and from session-notes.ts at the first prompt after a compaction, so each fill gets its one note.
export const resetHandoffNote = () => { sent = false; compactsAt = undefined }

// Called from register.ts's one unmatched tool.call hook, for the main loop only.
export async function withHandoffNote($: EngineInterface, ran: ToolCallResult): Promise<ToolCallResult> {
  if (sent || ran.deny !== undefined) return ran
  const usage = await $.session.usage().catch(toastFailure($, 'Reading the context fill for the handoff note'))
  // One toast per session, not one per tool call: a failed read stops the checks.
  if (!usage) {
    sent = true
    return ran
  }
  const { tokens, window } = usage.context
  if (tokens === undefined) return ran
  if (compactsAt === undefined) {
    const detailed = await $.session.usage({ breakdown: 'summary' }).catch(toastFailure($, 'Reading the auto-compaction point for the handoff note'))
    compactsAt = detailed?.context.breakdown?.autoCompactThreshold ?? window
  }
  const percent = Math.round((100 * tokens) / compactsAt)
  if (percent < HANDOFF_THRESHOLD_PERCENT) return ran
  sent = true
  return { ...ran, context: [...(ran.context ?? []), handoffNote(percent)] }
}
