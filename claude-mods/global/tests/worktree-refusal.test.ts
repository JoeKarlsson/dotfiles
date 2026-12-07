import { expect, test } from 'claude-code/testing'

import { inWorktree, worktreeRefusalNote } from '../hooks/worktree-refusal'

test('a session in a worktree gets the script note, the main checkout does not', async () => {
  expect(inWorktree('/Users/j/claude-skills/.claude/worktrees/synthetic-noodling-stearns')).toBe(true)
  expect(inWorktree('/Users/j/claude-skills/.claude/worktrees/x/opentofu')).toBe(true)
  expect(inWorktree('/Users/j/claude-skills')).toBe(false)
  expect(inWorktree('/Users/j/claude-skills/.claude/worktrees')).toBe(false)
})

// The refusal agent-acb2999054a2a0c1f (cdata skills video-craft worktree) got, verbatim.
const REFUSED = 'This session is isolated in the worktree /Users/j/skills/.claude/worktrees/video-craft, but this command is too complex to verify that it stays inside the worktree. Refusing to run it.'

test('a worktree refusal says what works instead of retrying', async () => {
  const note = worktreeRefusalNote(REFUSED)!
  expect(note).toContain('retrying this exact call is refused every time')
  expect(note).toContain('Write tool')
  expect(worktreeRefusalNote('Exit code 1')).toBe(null)
})

// Refusal reasons seen in the week to 2026-12-04, verbatim after "but ".
const W = 'This session is isolated in the worktree /w/.claude/worktrees/x, but '
test('a shell stuck in the shared checkout is told to use EnterWorktree, since even cd is refused', async () => {
  // Verbatim, 2026-12-07, after a `cd` into the main checkout stuck.
  const note = worktreeRefusalNote(`${W}this command's working directory resolved to the shared checkout (/Users/j/claude-skills). Refusing to run it there.`)!
  expect(note).toContain('EnterWorktree')
})

test('each refusal reason gets its own way around', async () => {
  expect(worktreeRefusalNote(`${W}this command names git in a form too complex to verify that it stays inside the worktree. Refusing`)).toContain('its own Bash call')
  expect(worktreeRefusalNote(`${W}this command redirects git to the shared checkout via -C (/w). Refusing`)).toContain('git log <branch>')
  expect(worktreeRefusalNote(`${W}this command's working directory resolved to the shared checkout (/w). Refusing`)).toContain('git log <branch>')
  expect(worktreeRefusalNote(`${W}this command changes directory to a location computed at runtime before running git. Refusing`)).toContain('literally')
  expect(worktreeRefusalNote(`${W}this command does something new. Refusing`)).toContain('plain, single commands inside /w/.claude/worktrees/x')
})

// Verbatim from 2026-12-04 (Claude Code 2.1.336); real paths hold dots, and subagents are "This agent".
const R = '/Users/j/skills/.claude/worktrees'
test('subagent refusals and dotted paths get their own way around', async () => {
  const add = `This session is isolated in the worktree ${R}/a, but this command gives worktree add a path in the shared checkout (${R}/b), where git would write. Refusing to run it`
  expect(worktreeRefusalNote(add)).toContain('git switch -c <branch> origin/main')
  const branchD = `This agent is isolated in the worktree ${R}/agent-1, but this command runs git branch -D, which can move or delete what the user's own checkout shares, the branch it is on among them. Refusing to run it`
  expect(worktreeRefusalNote(branchD)).toContain('put the exact command')
  const sibling = `This session is isolated in the worktree ${R}/a, but this command's working directory (${R}/a) is in a different worktree (${R}/b). Refusing to run it there`
  expect(worktreeRefusalNote(sibling)).toContain('git diff origin/main...<branch>')
  // Verbatim from 2026-12-06: the shared-checkout way (read through your worktree) doesn't fix a config.
  const bare = `This session is isolated in the worktree ${R}/a, but this command sets core.bare in the configuration the shared checkout reads. Refusing to run it`
  expect(worktreeRefusalNote(bare)).toContain('terminal outside Claude Code')
})

test('the note rides along on the refused call only', async ($, on) => {
  let text = REFUSED
  on('session.cwd', async () => ({ value: '/Users/j/skills/.claude/worktrees/video-craft' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: { content: [], isError: true }, isError: true, text }) as never)
  const call = async () => ((await $.tool.call({ tool: 'Bash', command: 'cat > /tmp/x' } as never)) as { context?: string[] }).context ?? []
  expect((await call()).join()).toContain('Worktree isolation')
  text = 'Exit code 1'
  expect(await call()).toEqual([])
})
