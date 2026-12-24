import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { followUpLabel, isOpenCommand, isViewableOutput, isVisualCheck, opensInFirefox } from '../hooks/open-outputs'
import { postsJoesWords } from '../hooks/outbound-text'
import { keychainDenial } from '../hooks/sensitive-shell'

test('keychain writes are refused, reads pass', async () => {
  expect(keychainDenial('security add-generic-password -s x -a y -w z')).toContain('1Password')
  expect(keychainDenial('security find-generic-password -s x')).toBe(null)
  expect(keychainDenial('keyring set svc user')).toContain('.env.local')
})

test('viewable outputs: deliverables yes, source and scratch no', async () => {
  expect(isViewableOutput('/private/tmp/claude-502/x/scratchpad/report.html')).toBe(true)
  expect(isViewableOutput('/Users/j/Downloads/proposal.docx')).toBe(true)
  expect(isViewableOutput('/Users/j/Desktop/thumb.png')).toBe(true)
  expect(isViewableOutput('/Users/j/claude-skills/drafts/social/doom.md')).toBe(true)
  expect(
    isViewableOutput(
      '/Users/joekarlsson/Documents/dev/joe/joekarlsson.com/.claude/worktrees/reframe-hackers-painters/src/content/blog/hackers-and-painters-ai-agents.md',
    ),
  ).toBe(true)
  expect(isViewableOutput('/Users/j/joekarlsson.com/src/content/blog/post.md')).toBe(true)
  expect(isViewableOutput('/Users/j/other-site/src/content/blog/post.md')).toBe(false)
  expect(isViewableOutput('/Users/j/site/public/og.png')).toBe(false)
  expect(isViewableOutput('/Users/j/site/src/pages/index.html')).toBe(false)
  expect(isViewableOutput('/Users/j/claude/knowledge/x.md')).toBe(false)
  expect(isViewableOutput('/Users/j/.claude/projects/p/memory/x.md')).toBe(false)
  expect(isOpenCommand('open -a Firefox /tmp/x.html')).toBe(true)
  expect(isOpenCommand('cd /x && code README.md')).toBe(true)
  expect(isOpenCommand('git show HEAD --stat')).toBe(false)
})

// A prompt as Joe types it, the way the engine raises it.
const typed = (text: string) => ({ text, wait: false, origin: { kind: 'composer' as const } })

// The follow-up prompts the turn.complete hook submitted.
let followUps: string[] = []
// What the chat shows of each follow-up: its text alone, without the context.
let visible: string[] = []
// The session's background agents, as $.agent.list() answers.
let agents: { kind: string; taskStatus: string }[] = []
// Ends a main-loop turn the way the engine does; returns the follow-up it caused, if any.
const endTurn = async ($: { turn: { complete: (e: never) => Promise<unknown> } }, answer = 'done') => {
  const before = followUps.length
  await $.turn.complete({ answer, durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as never)
  return followUps.length > before ? followUps.at(-1) : undefined
}

// What a session answers for the mod's other hooks (cwd, file checks, turn ends, prompts).
const sessionBase = (on: On) => {
  followUps = []
  visible = []
  on('session.cwd', async () => ({ value: '/Users/j/Documents/dev/joe/site' }) as never)
  // Home's top-level folders exist (home-clutter guard); nothing else does.
  on('fs.exists', async (_$, e) => ({ value: /^\/Users\/j\/[^/]+$/.test((e as { path: string }).path) }) as never)
  on('fs.read', async () => ({ value: '' }) as never)
  on('turn.complete', async (_$, e) => ({ text: (e as { answer: string }).answer }) as never)
  on('prompt.submit', async (_$, e) => {
    const { text, context = [] } = e as { text: string; context?: string[] }
    visible.push(text)
    followUps.push([text, ...context].join('\n\n'))
    return { text } as never
  })
  on('process.run', async () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }) as never)
  agents = []
  on('agent.list', async () => ({ value: agents }) as never)
}

test('a turn that wrote a page and never opened it gets one follow-up naming it', async ($, on) => {
  sessionBase(on)
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'ok' }) as never)
  await $.tool.call({ tool: 'Write', file_path: '/Users/j/Downloads/report.html', content: '<p>x</p>' })
  expect(await endTurn($)).toContain('/Users/j/Downloads/report.html')
  expect(await endTurn($)).toBe(undefined) // the follow-up's own turn
  expect(await endTurn($)).toBe(undefined)
})

test('opening it clears the follow-up', async ($, on) => {
  sessionBase(on)
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'ok' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: '' }) as never)
  await $.tool.call({ tool: 'Write', file_path: '/Users/j/Downloads/report.html', content: '<p>x</p>' })
  await $.tool.call({ tool: 'Bash', command: 'open /Users/j/Downloads/report.html' })
  // the finish check still asks for cleanup after a Write; only the open note must be gone
  expect((await endTurn($)) ?? '').not.toContain('feedback-open-outputs')
})

test('a screenshot Claude looked at needs a page opened in Firefox, not PNG paths or a plain open', async ($, on) => {
  sessionBase(on)
  on('tool.call', { tool: 'Read' }, async () => ({ result: 'image' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: '' }) as never)
  const shot = '/private/tmp/claude-502/s/1/scratchpad/footer-desk.png'
  await $.tool.call({ tool: 'Read', file_path: shot })
  await $.tool.call({ tool: 'Bash', command: `open ${shot}` })
  const note = (await endTurn($, 'Here are the before and after screenshots.')) ?? ''
  expect(note).toContain('mockups.md')
  expect(note).toContain(shot)
})

test('a screenshot Claude only checked its own work with gets no note', async ($, on) => {
  // 2026-12-24: 119 of 137 notes in 3 days followed replies that never mentioned an image
  sessionBase(on)
  on('tool.call', { tool: 'Read' }, async () => ({ result: 'image' }) as never)
  await $.tool.call({ tool: 'Read', file_path: '/private/tmp/claude-502/s/1/scratchpad/footer-desk.png' })
  expect((await endTurn($, 'The footer is fixed on phones and pushed.')) ?? '').not.toContain('mockups.md')
})

test('opening the mockup page in Firefox clears the screenshot note', async ($, on) => {
  sessionBase(on)
  on('tool.call', { tool: 'Read' }, async () => ({ result: 'image' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: '' }) as never)
  await $.tool.call({ tool: 'Read', file_path: '/private/tmp/claude-502/s/1/scratchpad/footer-desk.png' })
  await $.tool.call({ tool: 'Bash', command: 'open -g -a Firefox /Users/j/site/.mockups/footer/index.html' })
  expect((await endTurn($)) ?? '').not.toContain('mockups.md')
})

test('reading a repo snapshot or a tool result is not a screenshot for Joe', async () => {
  expect(isVisualCheck('/Users/j/site/preview/tests/__screenshots__/footer-phone.png')).toBe(false)
  expect(isVisualCheck('/private/tmp/claude-502/x/tool-results/shot.png')).toBe(false)
  expect(isVisualCheck('/Users/j/site/.mockups/footer/now.png')).toBe(true)
  expect(opensInFirefox('open -g -a Firefox /x/index.html')).toBe(true)
  expect(opensInFirefox('open /x/index.html')).toBe(false)
})

test('outbound text: comments and reviews with a body, not reads or marked text', async () => {
  expect(postsJoesWords('gh pr comment 12 --body "Fixed the header"')).toBe(true)
  expect(postsJoesWords('gh issue comment 187 -R mjcumming/wiim -b "thanks"')).toBe(true)
  expect(postsJoesWords('gh pr review 5 --comment -b "LGTM"')).toBe(true)
  expect(postsJoesWords('gh api repos/o/r/pulls/5/comments/9/replies -f body="done"')).toBe(true)
  expect(postsJoesWords('gh api repos/o/r/issues/5/comments')).toBe(false)
  expect(postsJoesWords('gh pr view 12 --comments')).toBe(false)
  expect(postsJoesWords('HUMANIZED=1 gh pr comment 12 --body "x"')).toBe(false)
})

test('a comment is refused until the humanizer runs in the turn', async ($, on) => {
  sessionBase(on)
  let posted = 0
  on('tool.call', { tool: 'Bash' }, async () => {
    posted++
    return { result: '' } as never
  })
  on('tool.call', { tool: 'Skill' }, async () => ({ result: 'loaded' }) as never)
  await $.tool.call({ tool: 'Bash', command: 'gh pr comment 12 --body "Fixed it"' })
  expect(posted).toBe(0)
  await $.tool.call({ tool: 'Skill', skill: 'humanizer' })
  await $.tool.call({ tool: 'Bash', command: 'gh pr comment 12 --body "Fixed it"' })
  expect(posted).toBe(1)
})

test("a repo's DECISIONS.md rides the first prompt and the first after a compaction", async ($, on) => {
  on('session.cwd', async () => ({ value: '/Users/j/Documents/dev/joe/site' }) as never)
  on('process.run', async () => ({ value: { exitCode: 0, stdout: '/Users/j/Documents/dev/joe/site\n', stderr: '' } }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.read', async () => ({ value: '- 2026-11-04: no blue corner bars' }) as never)
  const seen: string[] = []
  on('prompt.submit', async (_$, e) => {
    seen.push(((e as { context?: string[] }).context ?? []).join('\n'))
    return { text: (e as { text: string }).text } as never
  })
  let first = 'fix the header'
  on('session.messages', async () => ({ value: [{ role: 'user', content: first }] }) as never)
  await $.prompt.submit(typed('fix the header'))
  await $.prompt.submit(typed('now the footer'))
  first = 'the summary' // compacted: the next request opens on the summary
  await $.prompt.submit(typed('and the nav'))
  expect(seen.map(c => c.includes('no blue corner bars'))).toEqual([true, false, true])
})

test('finish check: a turn that committed gets one cleanup follow-up, a read-only turn does not', async ($, on) => {
  sessionBase(on)
  on('ui.status', async () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: '' }) as never)
  await $.tool.call({ tool: 'Bash', command: 'git status' })
  expect(await endTurn($)).toBe(undefined)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Header lines up with the grid"' })
  expect(await endTurn($)).toContain('Needs you:')
  expect(visible.at(-1)).toBe(followUpLabel) // the checklist stays out of the chat
  expect(await endTurn($)).toBe(undefined) // the follow-up's own turn
  expect(await endTurn($)).toBe(undefined)
})

// 2026-12-07: the check asked for the final report at every turn end while background agents still ran.
test('finish check: waits while background agents or shells run, then fires once they finish', async ($, on) => {
  sessionBase(on)
  agents = [{ kind: 'local_agent', taskStatus: 'running' }]
  on('turn.start', async (_$, e) => ({ turnId: (e as { turnId: string }).turnId }) as never)
  on('ui.status', async () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, async (_$, e) =>
    ({ result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: (e as { run_in_background?: boolean }).run_in_background ? 'b1' : undefined } }) as never)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Header lines up with the grid"' })
  await $.tool.call({ tool: 'Bash', command: 'sleep 30', run_in_background: true })
  expect(await endTurn($, 'Two agents are running.')).toBe(undefined)

  agents = [{ kind: 'local_agent', taskStatus: 'completed' }]
  await $.turn.start({ text: '', turnId: 't2' } as never)
  expect(await endTurn($, 'One agent reported.')).toBe(undefined) // the background shell still runs

  await $.prompt.submit({ text: '<task-notification>\n<task-id>b1</task-id>\n<status>completed</status>\n</task-notification>' } as never)
  await $.turn.start({ text: '', turnId: 't3' } as never)
  expect(await endTurn($, 'Everything reported.')).toContain('Needs you:') // this turn changed nothing itself
})

test('finish check: a background shell stopped with TaskStop no longer keeps it quiet', async ($, on) => {
  sessionBase(on)
  on('ui.status', async () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, async (_$, e) =>
    ({ result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: (e as { run_in_background?: boolean }).run_in_background ? 'b2' : undefined } }) as never)
  on('tool.call', { tool: 'TaskStop' }, async () => ({ result: { message: 'stopped', task_id: 'b2', task_type: 'shell' } }) as never)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Footer"', run_in_background: true })
  expect(await endTurn($, 'Running.')).toBe(undefined)
  await $.tool.call({ tool: 'TaskStop', task_id: 'b2' })
  expect(await endTurn($, 'Stopped it.')).toContain('Needs you:')
})

test('finish check: waits for a Monitor until its final notification, not its event lines; a persistent one never holds it', async ($, on) => {
  sessionBase(on)
  on('turn.start', async (_$, e) => ({ turnId: (e as { turnId: string }).turnId }) as never)
  on('ui.status', async () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: '' }) as never)
  on('tool.call', { tool: 'Monitor' }, async (_$, e) =>
    ({ result: { taskId: e.timeout_ms ? 'm1' : 'm2', timeoutMs: e.timeout_ms, persistent: e.timeout_ms ? undefined : true } }) as never)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Header lines up with the grid"' })
  await $.tool.call({ tool: 'Monitor', description: 'apply', timeout_ms: 600000, command: 'until done; do sleep 5; done' })
  expect(await endTurn($, 'Watching the apply.')).toBe(undefined)

  await $.prompt.submit({ text: '<task-notification>\n<task-id>m1</task-id>\n<summary>Monitor event: "plan ok"</summary>\n</task-notification>' } as never)
  await $.turn.start({ text: '', turnId: 't2' } as never)
  expect(await endTurn($, 'Plan is fine.')).toBe(undefined) // an event line: still running

  await $.prompt.submit({ text: '<task-notification>\n<task-id>m1</task-id>\n<status>completed</status>\n<summary>Monitor "apply" ended</summary>\n</task-notification>' } as never)
  await $.turn.start({ text: '', turnId: 't3' } as never)
  expect(await endTurn($, 'Applied.')).toContain('Needs you:')
  expect(await endTurn($)).toBe(undefined) // the follow-up's own turn

  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Footer"' })
  await $.tool.call({ tool: 'Monitor', description: 'tail logs', timeout_ms: 0, command: 'tail -f x' })
  expect(await endTurn($, 'Done.')).toContain('Needs you:')
})

test('finish check: an answer that already ends on "Needs you:" or a question gets no follow-up', async ($, on) => {
  sessionBase(on)
  on('ui.status', async () => ({ value: undefined }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: '' }) as never)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Header lines up with the grid"' })
  expect(await endTurn($, 'Pushed as abc123.\nAlso fixed: dotfiles: the footer link.\n\nNeeds you:\n- **Medium:** watch the next deploy.')).toBe(undefined)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Footer too"' })
  expect(await endTurn($, 'Done.\nAlso fixed: nothing found (checked: the nav and footer).\n\n**Needs you:** nothing from me.')).toBe(undefined)
  expect(await endTurn($, 'Done.\n\n**Needs you:**\n1. **Big:** the footer link 404s.\n   I\'d fix it in one line.\n2. **Medium:** the logo is blurry.')).toBe(undefined)
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Nav too"' })
  expect(await endTurn($, 'Also fixed: site: a dead link.\nFound two stale branches. Delete both?')).toBe(undefined)
  // Mentioning the section mid-answer is not ending on it.
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "fix: Logo too"' })
  expect(await endTurn($, 'The "Needs you:" rule applies here.\n\nPushed.')).toContain('Needs you:')
})

test('/blog-check shows its findings once, sends the steps hidden, and starts the review', async ($, on) => {
  const shown: string[] = []
  on('session.cwd', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.read', async () => ({ value: '# Post\n\nIt is worth noting that this works.\n' }) as never)
  on('process.run', async () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }) as never)
  on('command.run', async () => ({ text: '' }) as never)
  mock.env(on, {})
  const clock = mock.clock(on)
  on('prompt.submit', async (_$, e) => {
    shown.push((e as { text: string }).text)
    return { text: (e as { text: string }).text } as never
  })
  const ran = await $.command.run({
    command: 'blog-check',
    args: '/Users/j/Documents/dev/joe/joekarlsson.com/src/content/blog/post.md',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 120 },
  })
  expect(ran.context?.join('')).toContain('post.md')
  expect(shown).toEqual([]) // a command.run hook can't submit; the review starts after it returns
  await clock.advance(1)
  expect(shown).toEqual(['Review post.md (/blog-check)'])
})
