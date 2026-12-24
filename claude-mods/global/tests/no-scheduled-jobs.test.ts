import { expect, test } from 'claude-code/testing'

import { SCHEDULING, schedulingAction, writesLaunchdJob } from '../hooks/no-scheduled-jobs'

test('no scheduled jobs: what sets up a scheduled or background job', async () => {
  // The commands that installed the bechdel-test backup job on 2026-12-03
  expect(schedulingAction('launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/io.joekarlsson.bechdel-backup.plist')).toContain('launchctl bootstrap')
  expect(schedulingAction('chmod +x x && launchctl kickstart gui/501/io.joekarlsson.bechdel-backup && echo started')).toContain('kickstart')
  expect(schedulingAction('launchctl load -w ~/Library/LaunchAgents/x.plist')).toContain('load')
  expect(schedulingAction('cp ops/com.x.plist ~/Library/LaunchAgents/')).toBe('install a launchd job')
  expect(schedulingAction('cat > ~/Library/LaunchAgents/x.plist <<EOF')).toBe('install a launchd job')
  expect(schedulingAction('crontab -e')).toBe('change the crontab')
  expect(schedulingAction('echo "0 3 * * * x" | crontab -')).toBe('change the crontab')
  expect(schedulingAction('brew services start syncthing')).toContain('brew services start')
  expect(schedulingAction('nohup ./server &')).toContain('nohup')
  expect(schedulingAction('sudo launchctl bootstrap system /Library/LaunchDaemons/x.plist')).toContain('bootstrap')
})

test('no scheduled jobs: what passes', async () => {
  // Removing and inspecting jobs, installing programs, and anything sent to another host
  expect(schedulingAction('launchctl bootout gui/501/io.joekarlsson.bechdel-backup')).toBe(null)
  expect(schedulingAction('launchctl print gui/501/x | grep state')).toBe(null)
  expect(schedulingAction('launchctl list')).toBe(null)
  expect(schedulingAction('crontab -l')).toBe(null)
  expect(schedulingAction('ls ~/Library/LaunchAgents && cat ~/Library/LaunchAgents/x.plist')).toBe(null)
  expect(schedulingAction('rm -f ~/Library/LaunchAgents/x.plist')).toBe(null)
  expect(schedulingAction('brew install zizmor && brew services list')).toBe(null)
  expect(schedulingAction('ssh root@192.0.2.216 "crontab -l; systemctl enable --now x"')).toBe(null)
  expect(schedulingAction('git log --format=%s && echo launchctl bootstrap')).toBe(null)
  expect(writesLaunchdJob('/Users/j/Library/LaunchAgents/x.plist')).toBe(true)
  expect(writesLaunchdJob('/Users/j/dotfiles/ops/x.plist')).toBe(false)
})

test('no scheduled jobs: prompts that get the automation note', async () => {
  for (const p of ['Okay, yeah, you can automate it', 'schedule a nightly backup', 'run it every week', 'set up a cron job', 'can we automate the Plex cleanup', 'schedule it as a weekly job', 'schedule the backup script', 'add it to crontab', 'back up the photos every night']) expect(SCHEDULING.test(p)).toBe(true)
  for (const p of ['fix the deploy pipeline', 'clean everything up', 'what is in that work tree', 'Will any of these get triggered automatically?', 'the garage HA automation fires twice', 'schedule the newsletter for Tuesday', 'a scheduling reply like "Tuesday doesn\'t work"', 'this is Cronenberg for babies', 'Are my morning mix still updating every day?', 'No, I wanted to fix everything that it finds every week', 'We can do security updates every day when I run these']) expect(SCHEDULING.test(p)).toBe(false)
})
