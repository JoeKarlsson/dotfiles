import { expect, test } from 'claude-code/testing'

import { DEBUG, debugNote, DELUSIONAL, GRILL, HANDOFF, isAgentOutput, isCdata, joesWords, note, notFromJoe, registerSessionNotes, REPURPOSE, repurposeNote, topicsFor } from '../hooks/session-notes'
import { commitFormatNote } from '../hooks/commit-format'
import { worktreeScriptNote } from '../hooks/worktree-refusal'

test('the git notes go out on the first git command, not on prompts, and again after a compaction', async () => {
  const hooks: Record<string, any> = {}
  registerSessionNotes(((event: string, ...args: unknown[]) => { hooks[event] = args.at(-1) }) as any)
  let first = 'the first prompt'
  const $ = {
    session: {
      cwd: async () => '/Users/j/claude-skills/.claude/worktrees/some-name',
      messages: async () => [{ role: 'user', content: first }],
    },
    process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) },
    fs: { exists: async () => false },
  }
  const prompt = async () => {
    const out = await hooks['prompt.submit']($, { text: 'fix the check' }, async (e: any) => e)
    return (out.context ?? []).includes(worktreeScriptNote)
  }
  const bash = async (command: string) => {
    const out = await hooks['tool.call']($, { command }, async () => ({ text: '' }))
    return [commitFormatNote, worktreeScriptNote].filter(n => (out.context ?? []).includes(n)).length
  }
  expect(await prompt()).toBe(false)
  expect(await bash('ls -la')).toBe(0)
  expect(await bash('git status')).toBe(2)
  expect(await bash('git log -1')).toBe(0)
  first = 'This session is being continued from a previous conversation'
  expect(await prompt()).toBe(false)
  expect(await bash('git status')).toBe(2)
})

test('a subagent report is not a prompt from Joe', async () => {
  expect(isAgentOutput('<task-notification>\n<summary>launch plan for the talk</summary>')).toBe(true)
  expect(isAgentOutput('help me plan the launch of my talk')).toBe(false)
  // a subagent hand-back is model output too (sessions 45e6800d, 8549c0a5, 2026-12-12)
  expect(isAgentOutput('Another Claude session sent a message:\n<agent-message from="a8fc40ecc31581686">\n[Subagent hand-back] launch plan for the talk\n</agent-message>')).toBe(true)
})

const keys = (text: string) => topicsFor(text).map(t => t.key)

test('marketing prompts route to the right reference', async () => {
  expect(keys('help me write a CFP for KubeCon')).toEqual(['talks'])
  expect(keys("I'm launching the new homelab series next week")).toEqual(['launches'])
  expect(keys('give me some blog ideas about MCP')).toEqual(['ideas'])
  expect(keys('what should I write about next?')).toEqual(['ideas'])
  expect(keys('how do I grow my newsletter subscribers')).toEqual(['audience'])
  expect(keys('how do I differentiate from other DevRel voices')).toEqual(['positioning'])
})

test('everyday prompts do not trigger it', async () => {
  expect(keys('fix the failing test in slugify.py')).toEqual([])
  expect(keys('restart the plex container')).toEqual([])
  expect(keys('ship it')).toEqual([])
  expect(keys('push the commit')).toEqual([])
})

test('CData repos are skipped, personal ones are not', async () => {
  expect(isCdata('/Users/j/Documents/dev/cdata/skills')).toBe(true)
  expect(isCdata('/Users/j/Documents/dev/joe/joekarlsson.com')).toBe(false)
})

test('the note names the skill, each reference and the subagent', async () => {
  const n = note(topicsFor('launch my talk at the meetup talk night'))
  expect(n).toContain('personal-marketing')
  expect(n).toContain('references/talks.md')
  expect(n).toContain('references/launches.md')
  expect(n).toContain('marketing-strategist')
})

test('asking for follow-up posts loads /social repurpose mode', async () => {
  expect(REPURPOSE.test('repurpose my Doom post')).toBe(true)
  expect(REPURPOSE.test('can you get more posts out of the MCP servers post')).toBe(true)
  expect(REPURPOSE.test('write some follow-up posts for the DBeaver launch')).toBe(true)
  expect(REPURPOSE.test('turn this blog post into a week of posts')).toBe(true)
  expect(REPURPOSE.test('follow up on the PR')).toBe(false)
  expect(REPURPOSE.test('repurpose the old NUC as a Proxmox node')).toBe(false)
  expect(REPURPOSE.test('repurpose this https://www.joekarlsson.com/blog/doom/')).toBe(true)
  expect(REPURPOSE.test('fix the Postiz scheduler')).toBe(false)
  expect(REPURPOSE.test('how many posts are queued this week')).toBe(false)
  expect(repurposeNote).toContain('skill "social"')
})

test('handoff: closing or resuming a session loads the handoff skill', async () => {
  for (const t of ['I am going to have to close this session and work on this again tomorrow', 'Can you pull and figure out what was left', 'pick up where we left off', 'let us hand this off']) expect(HANDOFF.test(t)).toBe(true)
  for (const t of ['close the garage door', 'continue', 'what is left in the queue']) expect(HANDOFF.test(t)).toBe(false)
})

test('grill: asking to stress-test a plan loads the grill-me skill', async () => {
  for (const t of ['grill me on the NAS migration plan', 'can you poke holes in this', 'stress test this plan before I start', 'run a pre-mortem on the site rebuild', 'what could go wrong with this plan?']) expect(GRILL.test(t)).toBe(true)
  for (const t of ['grill the burgers at 6', 'run the stress test on the UPS', 'what went wrong with the backup?']) expect(GRILL.test(t)).toBe(false)
})

test('delusional: asking to think huge loads the be-delusional skill', async () => {
  for (const t of ['be delusional about the newsletter', 'think huge here', 'think bigger about the talk', 'ok, think huge', '10x this', 'can you push this harder']) expect(DELUSIONAL.test(t)).toBe(true)
  for (const t of ['he was being delusional', 'I think huge files slow it down', 'push it to main']) expect(DELUSIONAL.test(t)).toBe(false)
})

test('debug: a broken thing loads the diagnosing-bugs skill', async () => {
  for (const t of ['debug this', 'can you debug the Plex scan', 'the HA dashboard is not working', 'why is the Roku app crashing on launch?', 'the Plex scan keeps failing', 'Music Follows Me stopped working', "the garage sensor doesn't work anymore", 'why does the backup job hang at night']) expect(DEBUG.test(t)).toBe(true)
  for (const t of ['restart the plex container', 'write a post about failing fast', 'why did we pick Loki?', 'add a debounce to the search box', 'The debug trigger can fire on a scheduling reply like "Tuesday doesn\'t work"', 'have context-audit count how often diagnosing-bugs and wizard actually load']) expect(DEBUG.test(t)).toBe(false)
})


test('topic notes go by what Joe typed, not plugin prompts, other sessions, summaries or pasted notes', async () => {
  // Context audit 2026-12-18: the debug note fired in 43 sessions in two weeks, mostly on these, and the skill loaded in 5.
  expect(notFromJoe('The global plugin sent a message:\nFinish check (global mod)\n\nThe deploy is failing')).toBe(true)
  expect(notFromJoe('Another Claude session sent a message: <cross-session-message from="uds:/tmp/x.sock">why is the build failing')).toBe(true)
  expect(notFromJoe('This session is being continued from a previous conversation that ran out of context.')).toBe(true)
  expect(notFromJoe('Stop hook feedback:\nUnfinished work in worktrees')).toBe(true)
  expect(notFromJoe('why is the build failing?')).toBe(false)
  const meeting = '<pasted_content id="2c84">Meeting Title: Discuss Developer Motion. The sync is still broken for Amit.</pasted_content>\n\nSave these as a content backlog'
  expect(joesWords(meeting).includes('broken')).toBe(false)
  // A paste with no words of his own is his request (8560922e: "llms-full.txt is still broken", the skill loaded).
  expect(joesWords('<pasted_content id="ade0">llms-full.txt is still broken.</pasted_content>').includes('broken')).toBe(true)

  const hooks: Record<string, any> = {}
  registerSessionNotes(((event: string, ...args: unknown[]) => { hooks[event] = args.at(-1) }) as any)
  let cwd = '/Users/j/claude-skills'
  const $ = {
    session: { cwd: async () => cwd, messages: async () => [{ role: 'user', content: 'first' }] },
    process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) },
    fs: { exists: async () => false },
  }
  const debugFor = async (text: string) =>
    ((await hooks['prompt.submit']($, { text }, async (e: any) => e)).context ?? []).includes(debugNote)
  expect(await debugFor('The global plugin sent a message:\nFinish check (global mod)\n\nThe deploy is failing')).toBe(false)
  expect(await debugFor(meeting)).toBe(false)
  cwd = '/Users/j/Sync/Documents/Notes'
  expect(await debugFor('why is the build failing?')).toBe(false)
  cwd = '/Users/j/claude-skills'
  expect(await debugFor('why is the build failing?')).toBe(true)
})
