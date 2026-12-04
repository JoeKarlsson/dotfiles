import type { On } from 'claude-code'

// ~/.claude/knowledge/writing-for-agents.md (2026-12-04, adapted from mattpocock/skills):
// the first edit to a document an agent reads (a skill, CLAUDE.md, an agent, a command,
// a knowledge concept) gets a note to read the guide before the next edit. Once per session.

export const AGENT_DOC =
  /(\/SKILL\.md|\/(private_)?CLAUDE\.md|\/AGENTS\.md|\/(\.claude|dot_claude|skills\/[^/]+)\/(agents|commands)\/[^/]+\.md|\/knowledge\/.+\.md)$/

export const NOTE =
  'Agent doc (global mod): this file is read by agents. Read ~/.claude/knowledge/writing-for-agents.md before your next edit to it: ' +
  'trigger-first pointers, no no-ops, positive targets over bans, one home per fact, a checkable done-condition per step, and a hook over a prose rule for mechanical mistakes.'

export function registerAgentDocs(on: On) {
  let sent = false
  on('tool.call', { tool: ['Edit', 'Write'] }, async (_$, e, next) => {
    const ran = await next(e)
    if (sent || ran.deny !== undefined || ran.isError || !AGENT_DOC.test(e.file_path)) return ran
    sent = true
    return { ...ran, context: [...(ran.context ?? []), NOTE] }
  })
}
