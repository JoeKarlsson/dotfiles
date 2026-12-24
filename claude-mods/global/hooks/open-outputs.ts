import type { EngineInterface, On, PromptSubmitInput } from 'claude-code'

import { runningBackgroundWork, takeFinishNote } from './finish-check'
import { takeLeftoverNote } from './leftover-processes'
import { takeReviewNotes } from './ponytail'
import { takeSubagentNote } from './verification'

// Memory `feedback-open-outputs-for-joe`: open any page, image, video or doc made
// for Joe before calling it done. It lived only in the homelab project's memory, and
// "open it again" / "you didn't open it" came up 41 times in a month of sessions
// (2026-10-13 to 2026-11-12), most in other repos. So: when the main loop wrote or
// edited such a file and the turn ends without opening anything, a follow-up
// prompt names the paths to open.

const DOCS = /\.(html?|pdf|docx|xlsx|pptx)$/i
const MEDIA = /\.(png|jpe?g|gif|webp|svg|mp4|mov|webm|m4a|mp3|wav)$/i
// Source trees: a page or asset written there is code, seen through a dev server or deploy.
const SOURCE = /\/(node_modules|dist|build|src|public|components|assets|static|tests?|fixtures|\.claude|\.git)\//
// Places files go for Joe to look at.
const HANDOFF = /\/(Downloads|Desktop|Movies|drafts)\/|^\/(private\/)?tmp\//
const SCRATCH_SKIP = /\/(tool-results|memory)\//
// Markdown Joe reads in VS Code: handoff folders, social and newsletter drafts, and joekarlsson.com
// blog posts (in its checkout or a worktree), which he reviews there before they ship.
const READ_MARKDOWN =
  /\/(Downloads|Desktop|drafts\/social|drafts\/newsletter)\/|\/joekarlsson\.com\/(\.claude\/worktrees\/[^/]+\/)?src\/content\/blog\/[^/]+\.md$/

export function isViewableOutput(path: string): boolean {
  if (SCRATCH_SKIP.test(path)) return false
  if (DOCS.test(path)) return !SOURCE.test(path) || HANDOFF.test(path)
  if (MEDIA.test(path)) return HANDOFF.test(path)
  if (/\.md$/i.test(path)) return READ_MARKDOWN.test(path)
  return false
}

// A shell command that shows Joe something: open (Finder, a browser, VS Code), code, cursor, qlmanage.
export const isOpenCommand = (command: string) => /(^|[\s;&|(])(open|code|cursor|qlmanage)\s/.test(command)

const OPENING_TOOLS = /^(Artifact|mcp__claude-in-chrome__(navigate|tabs_create_mcp))$/

// Screenshots Claude made and looked at. A Playwright script writes them through Bash, so the Write
// hook never sees them; reading one is the moment it becomes something to show Joe. Joe, 2026-12-13,
// after pearl-site footer screenshots went out as scratchpad PNG paths with no page opened: "You have
// clear instructions to do that ... fix the hook so it doesn't happen again".
const IMAGE = /\.(png|jpe?g|gif|webp)$/i
export const isVisualCheck = (path: string) => IMAGE.test(path) && !SCRATCH_SKIP.test(path) && !SOURCE.test(path)
// mockups.md: visuals go to Joe as an HTML page opened in Firefox, so only that (or an Artifact) clears them.
export const opensInFirefox = (command: string) => isOpenCommand(command) && /-a\s+"?Firefox\b/.test(command)

let pending: string[] = []
let pendingVisuals: string[] = []
export const resetOpenOutputs = () => { pending = []; pendingVisuals = [] }

// The note is only for a reply that hands Joe the images. Fired on every image read, it cost an extra
// turn 137 times in 3 days, 119 of them for Claude's own checks (2026-12-24).
export const mentionsImages = (answer: string) => /screen ?shots?\b|\.(png|jpe?g|gif|webp)\b/i.test(answer)

export const openNote = (paths: string[]) =>
  `Before you stop (global mod, memory feedback-open-outputs-for-joe): you made ${paths.length > 1 ? 'these' : 'this'} for Joe ` +
  `and didn't open ${paths.length > 1 ? 'them' : 'it'}: ${paths.slice(0, 5).join(', ')}. ` +
  'Open it now (`open <path>`, or `code <path>` for text Joe reviews), then finish. If it truly is not for Joe to see, say so in one line.'

export const visualNote = (paths: string[]) =>
  `Before you stop (global mod, ~/.claude/knowledge/mockups.md): you looked at ${paths.length > 1 ? 'these screenshots' : 'this screenshot'} ` +
  `(${paths.slice(0, 3).join(', ')}) and opened no page for Joe. Put the visuals on one local HTML page, the live version ("now") ` +
  'next to the change, in `<main checkout>/.mockups/<topic>/index.html`, and open it with `open -g -a Firefox <page>`. PNG paths ' +
  'in the reply are not enough. If the screenshots were only your own check and nothing visual changed for Joe, say so in one line.'

export function registerOpenOutputs(on: On) {
  on('tool.call', { tool: ['Write', 'Edit'] }, async ($, e, next) => {
    const ran = await next(e)
    if (!e.agentId && !ran.isError && ran.deny === undefined && isViewableOutput(e.file_path) && !pending.includes(e.file_path)) {
      pending.push(e.file_path)
    }
    return ran
  })
  on('tool.call', { tool: 'Read' }, async ($, e, next) => {
    const ran = await next(e)
    if (!e.agentId && !ran.isError && isVisualCheck(e.file_path) && !pendingVisuals.includes(e.file_path)) pendingVisuals.push(e.file_path)
    return ran
  })
}

// Called from register.ts's one unmatched tool.call hook, for the main loop's calls that ran.
export function clearPendingOnOpen(e: { tool: string; command?: string }) {
  if (OPENING_TOOLS.test(e.tool) || (e.tool === 'Bash' && isOpenCommand(e.command ?? ''))) pending = []
  if (e.tool === 'Artifact' || (e.tool === 'Bash' && opensInFirefox(e.command ?? ''))) pendingVisuals = []
}

// turn.complete + a follow-up prompt, not classic.Stop: Claude Code's built-in security
// plugin answers Stop first and skipped the old Stop hook in every session until 2026-11-24.
let followingUp = false
let followUpNotes: string[] = []
export const followUpLabel = 'Finish check (global mod)'

// All Joe sees of the follow-up: the checklist itself filled his screen after every turn (2026-11-27).
// The checklist rides as context, read by the mod's one prompt.submit hook (session-notes.ts).
export function takeFollowUpContext(e: PromptSubmitInput): string[] {
  if (!followUpNotes.length || e.origin?.kind !== 'plugin') return []
  const notes = followUpNotes
  followUpNotes = []
  return notes
}

// Called from register.ts's one turn.complete hook, for each main-loop turn's end.
export async function followUpAtTurnEnd($: EngineInterface, reason: string, answer: string) {
  const wasFollowUp = followingUp
  followingUp = false
  // The follow-up's own turn ends without another one, as stop_hook_active did.
  if (wasFollowUp || reason !== 'answer') return
  const notes = [pending.length ? openNote(pending) : undefined, pendingVisuals.length && mentionsImages(answer) ? visualNote(pendingVisuals) : undefined, takeSubagentNote(), ...takeReviewNotes(), await takeLeftoverNote($), takeFinishNote(answer, await runningBackgroundWork($))].filter(
    (n): n is string => !!n,
  )
  pending = []
  pendingVisuals = []
  if (!notes.length) return
  followingUp = true
  followUpNotes = notes
  await $.prompt.submit({ text: followUpLabel })
}
