import { expect, test } from 'claude-code/testing'

import { GLOBAL_CLAUDE_MD, shellWritesClaudeMd } from '../hooks/claude-md-guard'

test('claude md guard: which files it covers', async () => {
  expect(GLOBAL_CLAUDE_MD.test('/Users/j/.claude/CLAUDE.md')).toBe(true)
  expect(GLOBAL_CLAUDE_MD.test('/Users/j/dotfiles/.claude/worktrees/x/home/dot_claude/private_CLAUDE.md')).toBe(true)
  expect(GLOBAL_CLAUDE_MD.test('/Users/j/Documents/dev/joe/bechdel-test/CLAUDE.md')).toBe(false)
})

test('claude md guard: shell writes to it are refused, reads pass', async () => {
  expect(shellWritesClaudeMd('echo "- new rule" >> ~/.claude/CLAUDE.md')).toBe(true)
  expect(shellWritesClaudeMd("sed -i '' 's/a/b/' ~/dotfiles/home/dot_claude/private_CLAUDE.md")).toBe(true)
  expect(shellWritesClaudeMd('cp /tmp/x.md ~/.claude/CLAUDE.md')).toBe(true)
  expect(shellWritesClaudeMd('grep -n "CI or deploy" ~/.claude/CLAUDE.md | cut -c1-120')).toBe(false)
  expect(shellWritesClaudeMd('chezmoi apply ~/.claude/CLAUDE.md')).toBe(false)
  expect(shellWritesClaudeMd('sed -n 1,40p ~/.claude/CLAUDE.md')).toBe(false)
})

// End to end, with the Edit that added the scheduled-jobs rule on 2026-12-03 and the one that took it out
for (const [label, old_string, new_string, blocked] of [
  ['adding a rule', '- Build only what was asked.\n', '- Build only what was asked.\n- A repo\'s automation runs in its CI...\n', true],
  ['removing a rule', '- Build only what was asked.\n- A repo\'s automation runs in its CI...\n', '- Build only what was asked.\n', false],
] as const) {
  test(`claude md guard: ${label} ${blocked ? 'is refused' : 'passes'}`, async ($, on) => {
    on('fs.exists', async () => ({ value: true }) as never)
    on('process.run', async () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }) as never)
    // Past every guard the test engine has no Edit tool to run, so getting that far is a pass
    const result = (await $.tool.call({ tool: 'Edit', file_path: '/Users/j/.claude/CLAUDE.md', old_string, new_string } as never).catch(
      (err: Error) => ({ deny: err.message.includes('no implementation') ? '' : err.message }),
    )) as { deny?: string }
    expect(String(result?.deny ?? '').includes('Global CLAUDE.md guard')).toBe(blocked)
  })
}
