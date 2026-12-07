import { expect, test } from 'claude-code/testing'

import { endsOnStep3, isChangeCommand, promiseNote, reportsSweep, takeFinishNote } from '../hooks/finish-check'

// 2026-12-07: replies ending neatly on "Needs you: nothing" skipped the sweep and said "Also fixed: nothing this turn".
test('finish check: a changing turn must report its sweep, and a bare "nothing" is not a report', async () => {
  expect(reportsSweep('Done.\nAlso fixed: dotfiles: the footer link.\n\nNeeds you: nothing.')).toBe(true)
  expect(reportsSweep('Done.\nAlso fixed along the way: the refusal note names EnterWorktree.')).toBe(true)
  expect(reportsSweep('Done.\n**Also fixed:** nothing found (checked: the hook and its tests).')).toBe(true)
  expect(reportsSweep('Done.\nAlso fixed: nothing this turn.\n\nNeeds you: nothing.')).toBe(false)
  expect(reportsSweep('Done.\n\nNeeds you: nothing.')).toBe(false)
})

test('finish check: a closing question with a one-line recommendation counts as ending on the question', async () => {
  expect(endsOnStep3('Report.\n\nApply all 9? My recommendation is yes.')).toBe(true)
  expect(endsOnStep3('Report.\n\nDeploy now?')).toBe(true)
  expect(endsOnStep3('Report.\n\nDone. The tests pass.')).toBe(false)
  // 2026-12-07: a 140-character recommendation tripped the old 80-character limit
  expect(endsOnStep3('Report.\n\nDo you want to run that restart now? I recommend it: otherwise the old prompt can keep teaching the tool-choice instinct until the loops restart on their own.')).toBe(true)
  expect(endsOnStep3('Report.\n\nRestart now? I recommend it. Then I will check the logs.')).toBe(false)
})

test('finish check: a reply ending on a promise of more work gets the do-it-now note', async () => {
  // a4531150 (2026-12-04): ended here, Joe typed "cont".
  const a4531150 = 'Committed and pushed.\n\n**Needs you:**\n- **Plausible:** errors still open.\n- **Next:** I\'ll send UniFi syslog and CrowdSec decisions into Wazuh, then build the OpenCanary honeypot.'
  expect(takeFinishNote(a4531150)).toBe(promiseNote)
  expect(takeFinishNote('Scratch is cleaned up.\nI\'m waiting on the deploy (CI is still running).')).toBe(promiseNote)
  expect(takeFinishNote('Report.\n\nSay yes and I\'ll apply all 9?')).toBeUndefined()
})

test('finish check: a reply ending on "Needs you:" is done; the old "Anything else:" list is not', async () => {
  expect(endsOnStep3('Done.\n\n**Needs you:**\n1. **Medium:** pick the new header color; I recommend teal.')).toBe(true)
  expect(endsOnStep3('Done. Also fixed: a stale lockfile.\n\nNeeds you: nothing.')).toBe(true)
  expect(endsOnStep3('Done.\n\nAnything else:\n1. **Cleanup:** prune old branches; I recommend it.')).toBe(false)
})

// Joe (2026-12-07): too many items, and no sense of which mattered.
test('finish check: a "Needs you:" list over 3 items or with an untagged item gets the note', async () => {
  expect(endsOnStep3('Done.\n\nNeeds you:\n1. **Big:** a.\n2. **Medium:** b.\n3. **Medium:** c.\n4. **Medium:** d.')).toBe(false)
  expect(endsOnStep3('Done.\n\nNeeds you:\n1. **Big:** backups fail.\n2. Rename the niche flag.')).toBe(false)
  expect(endsOnStep3('Done.\n\nNeeds you:\n1. **Big:** backups fail.\n\nRerun the drill now?')).toBe(true)
  expect(endsOnStep3('Done.\n\nNeeds you:\n1. **Big:** backups fail.\n   Restore drill is red since Friday.\n2. **Medium:** tidy the menu.')).toBe(true)
})

test('finish check: commands that change things count, reads do not', async () => {
  for (const c of ['git commit -m "x"', 'git -C /r push', 'git worktree add ../w', 'make deploy-main-dashboard WORK=/t', 'tofu apply', 'scripts/utils/ha_git.sh commit "fix: x" dashboards/main', 'mkdir -p /tmp/x']) expect(isChangeCommand(c)).toBe(true)
  for (const c of ['git status', 'git log --oneline -3', 'git diff', 'cat README.md', 'make audit-dashboards', 'grep -n commit x.ts']) expect(isChangeCommand(c)).toBe(false)
})
