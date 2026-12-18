import { expect, test } from 'claude-code/testing'

import { endsOnStep3, handsJoeSteps, isChangeCommand, promiseNote, closesCleanly, rotationNote, stepsNote, suggestsRotation, takeFinishNote } from '../hooks/finish-check'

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

test('a finished task that closes cleanly passes, without the housekeeping lines (Joe, 2026-12-11)', () => {
  expect(closesCleanly('Pushed and live.\n\nAll cleaned up. You\'re good to go.')).toBe(true)
  expect(closesCleanly('Done.\n\nYou’re all set.')).toBe(true)
  expect(closesCleanly('Done.\n\nAlso fixed: nothing found (checked: the hook).')).toBe(false)
  expect(closesCleanly('You\'re good to go.\nI\'ll watch CI next.')).toBe(false)
})

test('finish check: a reply handing Joe steps it could do gets the do-it-yourself note', async () => {
  // 05b86622 and 450efd69 (2026-12-15): Joe answered "No, I want you to restore it" / "No, I want you to do it".
  const restore = 'Your SEMrush login still exists. To get it back, open 1Password, go to **Archive**, open "SEMrush" and choose **Restore**.\n\nEverything\'s committed, so you\'re good to go.'
  expect(takeFinishNote(restore)).toBe(stepsNote)
  // the reply after the note may still need Joe for the steps: no second bounce
  expect(takeFinishNote(restore)).toBeUndefined()
  expect(handsJoeSteps('Until then it uses last week\'s.\n\nHave you logged out of SEMrush in Chrome and done the exporter login yet?')).toBe(true)
  expect(handsJoeSteps('I opened 1Password, went to Archive, opened "SEMrush" and chose Restore.')).toBe(false)
  expect(handsJoeSteps('Try it: open the dashboard, click **Morning Mix** and choose **Play**.')).toBe(false)
  expect(handsJoeSteps('Open http://localhost:4321 to see the new header.')).toBe(false)
  // 7d9969fe: a tool's own text quoted in the reply
  expect(handsJoeSteps('Lines like "STOP: Have you called search_context yet? Call it FIRST."')).toBe(false)
})

test('finish check: a reply suggesting Joe rotate an exposed secret gets the no-rotation note', async () => {
  // 63382eea (2026-12-16, pearl-site): Joe had pasted a Cloudflare token; the reply told him to roll it.
  const pearl = 'I won\'t use that key, and you shouldn\'t either. It\'s the same key as before, and it\'s been pasted into this chat twice now, so treat it as burned.\n\n1. **Roll it.** In the Cloudflare tab, go to **Account API tokens**.'
  expect(suggestsRotation(pearl)).toBe(true)
  expect(suggestsRotation('Want me to rotate the MikroTik router password too?')).toBe(true)
  expect(suggestsRotation('I removed the token from the file and from history.')).toBe(false)
  expect(suggestsRotation('Rolling the deploy back to v1.2.')).toBe(false)
  expect(suggestsRotation('Log rotation keeps 7 days of files.')).toBe(false)
  // False hits from the week before (e58609a0, 4fe89c37, 05e8680d)
  expect(suggestsRotation('It says Lorin can revoke access anytime, and that the secret should come through a password manager.')).toBe(false)
  expect(suggestsRotation('To regenerate the price file locally without handling a key, I\'ll use the Stripe CLI.')).toBe(false)
  expect(suggestsRotation('The connect-doom memory still asked to "remind him to rotate" keys, which contradicts your no-rotations rule.')).toBe(false)
  expect(suggestsRotation('Needs you: 1. **Medium:** rotate the Home Assistant token named "Connect AI gadget".')).toBe(true)
  expect(suggestsRotation('Will you roll the token in Cloudflare and run that command now?')).toBe(true)
  expect(takeFinishNote(pearl)).toBe(rotationNote)
  expect(takeFinishNote(pearl)).not.toBe(rotationNote)
})
