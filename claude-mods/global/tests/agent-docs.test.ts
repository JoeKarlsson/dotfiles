import { expect, test } from 'claude-code/testing'

import { AGENT_DOC } from '../hooks/agent-docs'

test('documents agents read are matched', async () => {
  for (const p of [
    '/Users/j/.claude/skills/wizard/SKILL.md',
    '/Users/j/dotfiles/home/dot_claude/private_CLAUDE.md',
    '/Users/j/repo/CLAUDE.md',
    '/Users/j/repo/AGENTS.md',
    '/Users/j/repo/.claude/agents/design-reviewer.md',
    '/Users/j/repo/.claude/commands/social.md',
    '/Users/j/claude-private/skills/video/agents/reviewer.md',
    '/Users/j/repo/knowledge/proxmox/alerting-policy.md',
  ])
    expect(AGENT_DOC.test(p)).toBe(true)
})

test('ordinary files are not', async () => {
  for (const p of ['/Users/j/repo/README.md', '/Users/j/site/src/posts/agents.md', '/Users/j/repo/src/knowledge.ts', '/Users/j/repo/docs/commands.md'])
    expect(AGENT_DOC.test(p)).toBe(false)
})
