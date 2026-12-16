import { expect, test } from 'claude-code/testing'

import { abandonedServers, claudeStarted, claudeStartedProbe, etimeSeconds, killCommand, leftoverNote, leftovers, PUSH_HOOK_JOB, parseProbe, parseRows, PROBE, scratchHolders, scratchProbe, selfLedInWindows } from '../hooks/leftover-processes'

// Real rows from `ps -axo pid=,ppid=,pgid=,etime=,lstart=,command=` on Joe's Mac, 2026-12-04; this Claude is 91090
const probeOutput = `probe 91090 35279
    1     0     1 02-08:03:53 Wed Dec  2 08:25:40 2026     /sbin/launchd
35282     1 35279       00:01 Fri Dec  4 16:29:32 2026     sleep 302
35290     1 35279       00:01 Fri Dec  4 16:29:32 2026     op daemon
35291     1 35279       00:01 Fri Dec  4 16:29:32 2026     bash /Users/joekarlsson/.claude/skills/continuous-learning-v2/agents/observer-loop.sh
35295     1 35294       00:01 Fri Dec  4 16:29:32 2026     /Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Framework.framework/Versions/158.0.8127.108/Helpers/chrome_crashpad_handler --monitor-self-annotation=ptype=crashpad-handler --database=/Users/joekarlsson/Library/Application Support/Google/Chrome/Crashpad
35297     1 35296       00:01 Fri Dec  4 16:29:32 2026     /Applications/Elgato Stream Deck.app/Contents/Helpers/crashpad_handler --monitor-self-annotation=ptype=crashpad-handler
35299     1 35298       00:01 Fri Dec  4 16:29:32 2026     /Users/joekarlsson/bin/crashpad_handler_wrapper.sh
35301     1 35300       00:01 Fri Dec  4 16:29:32 2026     /Applications/Firefox.app/Contents/MacOS/crashhelper 42826 gecko-crash-server-pipe.42826 /private/var/folders/3h/T/TemporaryItems
42826     1 42826    06:04:46 Fri Dec  4 10:24:47 2026     /Applications/Firefox.app/Contents/MacOS/firefox
91901 91090 91901    01:00:28 Fri Dec  4 15:29:05 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-1.sh && eval 'until gh run list ...'
29881 91090 29881       01:21 Fri Dec  4 16:28:12 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-1.sh && eval 'npm run build'
55555 93122 55555    02:00:00 Fri Dec  4 14:29:05 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-1.sh && eval 'another session'
35279 91090 35279       00:01 Fri Dec  4 16:29:32 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-1.sh && eval 'the probe'
`

test('leftover processes: ps elapsed times read as seconds', async () => {
  expect(etimeSeconds('00:01')).toBe(1)
  expect(etimeSeconds('01:00:28')).toBe(3628)
  expect(etimeSeconds('02-08:03:53')).toBe(2 * 86400 + 8 * 3600 + 3 * 60 + 53)
})

test('leftover processes: a detached server from a shell call and a stuck background shell are flagged; daemons, apps, helpers meant to stay, fresh shells and other sessions are not', async () => {
  const probe = parseProbe(probeOutput)!
  expect(probe.claude).toBe(91090)
  const callRan: [number, number][] = [[Date.parse('Fri Dec  4 16:29:31 2026'), Date.parse('Fri Dec  4 16:29:33 2026')]]
  // 35299 only has crashpad_handler in its name, so it's still this session's
  expect(leftovers(probe, callRan).map(p => p.pid).sort()).toEqual([35282, 35299, 91901])
  // Started outside every shell call of this session: another session's
  expect(leftovers(probe, []).map(p => p.pid)).toEqual([91901])
})

test('leftover processes: a detached process whose group leader is another session\'s live shell is not flagged, even when it started during this session\'s shell call', async () => {
  // 2026-12-05: another session's tofu queue test detached a flock runner while one of this session's calls ran
  const probe = parseProbe(`probe 91090 35279
35562 80172 35562       00:04 Fri Dec  4 16:29:32 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-2.sh && eval 'bash test_pre_push_apply_chain.sh'
35688     1 35562       00:04 Fri Dec  4 16:29:32 2026     /bin/bash flock tofu-auto-apply-runner.lock auto-apply-queue.sh --run
`)!
  const callRan: [number, number][] = [[Date.parse('Fri Dec  4 16:29:31 2026'), Date.parse('Fri Dec  4 16:29:33 2026')]]
  expect(leftovers(probe, callRan).map(p => p.pid)).toEqual([])
})

test('leftover processes: a detached process whose group leader has exited is not flagged when another session\'s directory holds its working directory', async () => {
  // 2026-12-05: the main-checkout session's git push left its pre-push hook running (leader gone) while
  // a worktree session's call ran; the worktree session was told to kill it
  const rows = `probe 91090 35279
40111     1 39134       00:35 Fri Dec  4 16:29:32 2026     bash /Users/joekarlsson/claude-skills/.githooks/pre-push origin git@github.com:x/y.git
40222     1 39200       00:35 Fri Dec  4 16:29:32 2026     sleep 300
claudes 91090,44550
p91090
fcwd
n/Users/joekarlsson/claude-skills/.claude/worktrees/spark
p44550
fcwd
n/Users/joekarlsson/claude-skills
p40111
fcwd
n/Users/joekarlsson/claude-skills
p40222
fcwd
n/Users/joekarlsson/claude-skills/.claude/worktrees/spark/sub
`
  const callRan: [number, number][] = [[Date.parse('Fri Dec  4 16:29:31 2026'), Date.parse('Fri Dec  4 16:29:33 2026')]]
  // 40222 sits in this session's (deeper) directory, so it's still this session's
  expect(leftovers(parseProbe(rows)!, callRan).map(p => p.pid)).toEqual([40222])
})

test('leftover processes: a self-led orphan that started during a shell call is checked for files in Claude\'s temp root; only one holding one is flagged', async () => {
  // 2026-12-10: a headless Firefox test re-launched itself on a profile copy in the scratchpad and ran for 39 min
  const probeText = `probe 91090 35279
s 88855 Thu Dec 10 11:11:46 2026
s 88900 Thu Dec 10 11:11:47 2026
s 52429 Thu Dec 10 10:55:00 2026
`
  const callRan: [number, number][] = [[Date.parse('Thu Dec 10 11:11:40 2026'), Date.parse('Thu Dec 10 11:12:00 2026')]]
  // Joe's own Firefox (52429) started outside every call, so lsof never looks at it
  expect(selfLedInWindows(probeText, callRan)).toEqual([88855, 88900])
  expect(scratchProbe([88855, 88900])).toContain('lsof -b -w -Fpn -p 88855,88900')
  // 88900 is an app Joe opened during the call: no file under the temp root
  const scratchText = `88855     1 88855    39:18 Thu Dec 10 11:11:46 2026     /Applications/Firefox.app/Contents/MacOS/firefox
88900     1 88900    39:17 Thu Dec 10 11:11:47 2026     /Applications/Path Finder.app/Contents/MacOS/Path Finder
p88855
fcwd
n/
f12
n/private/tmp/claude-502/s/135331928331/scratchpad/ffcopy/.parentlock
p88900
fcwd
n/
f9
n/Users/joekarlsson/Library/Preferences/com.cocoatech.PathFinder.plist
`
  expect([...scratchHolders(scratchText, '1306dd2b')]).toEqual([88855])
  expect(parseRows(scratchText).map(p => p.pid)).toEqual([88855, 88900])
})

test('leftover processes: a file in this session\'s own temp folder counts; one in another session\'s task output does not', async () => {
  const lsofText = `p70001
n/private/tmp/claude-502/-Users-joekarlsson-claude-skills/1306dd2b/tasks/b1.output
p70002
n/private/tmp/claude-502/-Users-joekarlsson-claude-skills/ca26fd6e/tasks/b2.output
`
  expect([...scratchHolders(lsofText, '1306dd2b')]).toEqual([70001])
})

test('leftover processes: the probe lists self-led orphans with their start time', async () => {
  expect(PROBE).toContain('$2 == 1 && $1 == $3 {print "s"')
})

test('leftover processes: the probe also lists every Claude shell, so a detached process\'s live group leader can be traced to its session', async () => {
  expect(PROBE).toContain('/shell-snapshots/')
  expect(PROBE).toContain("pgrep -a -x claude")
  expect(PROBE).toMatch(/\|\| :$/) // lsof exits 1 when a listed process is already gone
})

test('leftover processes: the note names each process and says to stop it', async () => {
  const note = leftoverNote(parseProbe(probeOutput)!.procs.filter(p => p.pid === 35282))
  expect(note).toContain('server whose link you gave Joe to look at counts as asked while he is still looking')
  expect(note).toContain('Once he has approved what it shows and it is shipped, stop it.')
  expect(note).toContain('PID 35282')
  expect(note).toContain('kill <PID>')
})

test('leftover processes: the note names the process group and who else is in it, since an orphan\'s parent is launchd', async () => {
  const all = parseProbe(probeOutput)!.procs
  const note = leftoverNote(all.filter(p => p.pid === 35282), all)
  expect(note).toContain('group 35279 with')
  expect(note).toContain('35290 op daemon')
})

test('leftover processes: the probe lists only Joe\'s own processes', async () => {
  expect(PROBE).toContain('-U "$(id -u)"')
})

test('leftover processes: output without the probe line is not read as "nothing running"', async () => {
  expect(parseProbe('ps: illegal option')).toBe(null)
})

test('leftover processes: a shell sourcing this session\'s snapshot counts as this session\'s after its parent is gone, and so does what it detached', async () => {
  // 2026-12-11: agents' shells sat on ship.sh drill waits for over an hour; once an agent stops, its shell's
  // parent is launchd, and what it started ran outside every call of the main thread
  const probe = parseProbe(`probe 91090 35279
snapshot shell-snapshots/snapshot-zsh-17-mine.sh
70001     1 70001    01:10:00 Fri Dec 11 15:00:00 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-17-mine.sh && eval 'scripts/ship.sh'
70002     1 70001    01:09:59 Fri Dec 11 15:00:01 2026     ssh -o BatchMode=yes root@drill provision-drill.sh --one adguard
70003     1 70003    01:10:00 Fri Dec 11 15:00:00 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-18-other.sh && eval 'their wait'
70004     1 70003    01:09:59 Fri Dec 11 15:00:01 2026     sleep 3600
70005 91090 70005       05:00 Fri Dec 11 16:05:00 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-17-mine.sh && eval 'fresh'
`)!
  expect(probe.snapshot).toBe('shell-snapshots/snapshot-zsh-17-mine.sh')
  expect(leftovers(probe, []).map(p => p.pid).sort()).toEqual([70001, 70002])
})

test('leftover processes: the probe names its own snapshot file', async () => {
  expect(PROBE).toContain("grep -o 'shell-snapshots/[^ ]*'")
})

// Shapes from Joe's Mac on 2026-12-15: a live session's detached astro preview, and the same rows once its session closed
const serverRows = (claudes: string, claudeCwds: string) => `probe 91090 35279
76890     1 76885    10:00 Tue Dec 15 10:00:00 2026     npm exec astro preview --port 4687
76981 76890 76885    10:00 Tue Dec 15 10:00:00 2026     node /Users/joekarlsson/Documents/dev/joe/joekarlsson.com/.claude/worktrees/esp32-gadget/node_modules/.bin/astro preview --port 4687
77891     1 77878    10:00 Tue Dec 15 10:00:00 2026     node /opt/homebrew/lib/node_modules/mint/node_modules/@mintlify/cli/bin/start.js dev --port 3517
77900     1 77878    10:00 Tue Dec 15 10:00:00 2026     sleep 600
claudes ${claudes}
${claudeCwds}p76890
fcwd
n/Users/joekarlsson/Documents/dev/joe/joekarlsson.com/.claude/worktrees/esp32-gadget
p77891
fcwd
n/Users/joekarlsson/.mintlify/mint/apps/client
p77900
fcwd
n/Users/joekarlsson
`

test('leftover processes: a dev server no live session holds is abandoned; one in a live session\'s directory, and a non-server, are not', async () => {
  const live = parseProbe(serverRows('91090,9081', 'p9081\nfcwd\nn/Users/joekarlsson/Documents/dev/joe/joekarlsson.com\n'))!
  expect(abandonedServers(live).map(p => p.pid)).toEqual([77891])
  const closed = parseProbe(serverRows('91090', ''))!
  expect(abandonedServers(closed).map(p => p.pid)).toEqual([76890, 77891])
})

test('leftover processes: a dev server whose group leader is a live shell is not abandoned', async () => {
  const probe = parseProbe(serverRows('91090', '') + '77878 59321 77878    10:00 Tue Dec 15 10:00:00 2026     /bin/zsh -c source /Users/joekarlsson/.claude/shell-snapshots/snapshot-zsh-9.sh && eval \'mint dev\'\n')!
  expect(abandonedServers(probe).map(p => p.pid)).toEqual([76890])
})

test('leftover processes: at session end every own shell counts, fresh ones too', async () => {
  const probe = parseProbe(probeOutput)!
  expect(leftovers(probe, [], 0).map(p => p.pid).sort()).toEqual([29881, 91901])
})

test('leftover processes: the kill takes a shell\'s whole group, other processes by pid, and never this Claude or the probe', async () => {
  const probe = parseProbe(probeOutput)!
  const pick = (ids: number[]) => probe.procs.filter(p => ids.includes(p.pid))
  expect(killCommand(pick([91901, 35295, 35282]), probe)).toBe('kill -TERM -- 35295 -91901 2>&1 || :')
  expect(killCommand(pick([35279]), probe)).toBe(undefined)
})

test('leftover processes: only a server whose environment carries CLAUDECODE=1 counts as Claude\'s; one Joe started does not', async () => {
  expect(claudeStartedProbe([77891, 2270])).toBe('ps -E -o pid=,command= -p 77891,2270 || :')
  const psText = `77891 node start.js dev --port 3517 PATH=/usr/bin CLAUDECODE=1 HOME=/Users/joekarlsson
 2270 node vite dev PATH=/usr/bin NOTCLAUDECODE=1 HOME=/Users/joekarlsson
`
  expect([...claudeStarted(psText)]).toEqual([77891])
})

test('leftover processes: a git push hook\'s detached follow-up is left to finish; one still running past the stuck age is flagged', async () => {
  // 2026-12-16: right after a foreground `git push`, its pre-push hook's detached sync was flagged at 0 min and
  // exited seconds later. Leader (the push's shell) gone, directory this session's, started during the call.
  const rows = (etime: string) => `probe 91090 35279
45173     1 44461    ${etime} Wed Dec 16 10:00:00 2026     bash .githooks/pre-push origin git@github.com:x/y.git
claudes 91090
p91090
fcwd
n/Users/joekarlsson/claude-skills/.claude/worktrees/spark
p45173
fcwd
n/Users/joekarlsson/claude-skills/.claude/worktrees/spark
`
  const callRan: [number, number][] = [[Date.parse('Wed Dec 16 09:59:50 2026'), Date.parse('Wed Dec 16 10:00:01 2026')]]
  expect(leftovers(parseProbe(rows('00:01'))!, callRan).map(p => p.pid)).toEqual([])
  // The session-end sweep (any age) doesn't kill it mid-sync either
  expect(leftovers(parseProbe(rows('00:01'))!, callRan, 0).map(p => p.pid)).toEqual([])
  expect(leftovers(parseProbe(rows('31:00'))!, callRan).map(p => p.pid)).toEqual([45173])
  expect(PUSH_HOOK_JOB.test('/bin/bash /Users/j/repo/.git/hooks/pre-push origin url')).toBe(true)
  expect(PUSH_HOOK_JOB.test('vim .githooks/pre-push-notes.md')).toBe(false)
})
