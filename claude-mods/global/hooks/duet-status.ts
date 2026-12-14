import type { EngineInterface, On } from 'claude-code'

import { toastFailure } from './failure'
import { isChangeCommand } from './finish-check'

// Claude Duet (2026-12-14): Joe's personal-account Claude reads his Google Drive and briefs him, but can't see
// Claude Code, so it kept nagging him about work already done. A main-loop turn that changed something leaves one
// line in today's file of the "Claude Code status" folder in his synced Drive, CData repos included (Joe asked).
// The CData Mac has no Google Drive, so there the folder is in OneDrive, which Duet reads through Microsoft 365.
// A machine without either folder (claude-dev, a cloud session) skips it.

// The reply's first line says what happened (global CLAUDE.md, "Replies to me"), without markdown, capped.
export function summaryLine(answer: string): string | undefined {
  const first = answer.split('\n').map(l => l.replace(/[*`#>]/g, '').replace(/^\s*(?:-|\d+\.)\s+/, '').trim()).find(Boolean)
  if (!first) return undefined
  return first.length > 300 ? `${first.slice(0, 299)}…` : first
}

// The repo's name, from a main checkout or one of its worktrees.
export const repoName = (cwd: string) => cwd.replace(/\/\.claude\/worktrees\/[^/]+.*$/, '').replace(/\/$/, '').split('/').at(-1) || cwd

// Exit 3: no status folder on this machine. Appends this small are atomic, so parallel sessions don't interleave.
export const APPEND_SCRIPT = [
  'for d in "$HOME"/Library/CloudStorage/GoogleDrive-*/"My Drive/Claude Code status" "$HOME"/Library/CloudStorage/OneDrive-*/"Claude Code status"; do',
  '  [ -d "$d" ] || continue',
  '  f="$d/$(date +%F).md"',
  '  [ -f "$f" ] || printf "# Claude Code status, %s\\n\\n" "$(date +%F)" > "$f"',
  '  printf -- "- %s %s %s: %s\\n" "$(date +%H:%M)" "$(hostname -s)" "$1" "$2" >> "$f"',
  '  exit 0',
  'done',
  'exit 3',
].join('\n')

let changed = false
export const markDuetChanged = () => { changed = true }

export async function noteDuetStatus($: EngineInterface, answer: string) {
  if (!changed) return
  changed = false
  const summary = summaryLine(answer)
  if (!summary) return
  const repo = repoName(await $.session.cwd())
  const ran = await $.process.run(['sh', '-c', APPEND_SCRIPT, 'sh', repo, summary])
  if (ran.exitCode !== 0 && ran.exitCode !== 3) throw new Error(`append exited ${ran.exitCode}: ${ran.stderr}`)
}

export async function noteDuetStatusAtTurnEnd($: EngineInterface, answer: string) {
  await noteDuetStatus($, answer).catch(toastFailure($, 'writing the Claude Duet status line'))
}

export function registerDuetStatus(on: On) {
  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit', 'Bash'] }, async ($, e, next) => {
    const ran = await next(e)
    if (e.agentId || ran.isError || ran.deny !== undefined) return ran
    if (e.tool !== 'Bash' || isChangeCommand((e as { command: string }).command)) markDuetChanged()
    return ran
  })
}
