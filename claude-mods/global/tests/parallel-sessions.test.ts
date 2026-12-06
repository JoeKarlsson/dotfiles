import { expect, test } from 'claude-code/testing'

import { inMain, parseWorktrees } from '../hooks/git'
import { buildDirectory, commitDirectory, pushDirectory, worktreeHow, writeDirectory } from '../hooks/parallel-sessions'

test('every commit is caught, with or without -- <paths>', async () => {
  expect(commitDirectory('git commit -m "fix: X"')).toBe(null)
  expect(commitDirectory('git -C ~/repo commit -am wip')).toBe('~/repo')
  expect(commitDirectory('git commit -m "fix: X" -- a.ts b.ts')).toBe(null)
  expect(commitDirectory('git commit --only -q -m y -- a.ts')).toBe(null)
  expect(commitDirectory('git log --grep commit')).toBe(undefined)
  expect(commitDirectory('git add x && git commit -m y; git push')).toBe(null)
  // a ; & | inside the quoted message must not end the command early
  expect(commitDirectory('cd /r && git commit -m "fix: a; cd /x" -- a.ts')).toBe('/r')
  expect(commitDirectory('git commit -m "a; b"')).toBe(null)
})

test('a cd before the commit sets its directory; unreadable paths fail open', async () => {
  expect(commitDirectory('cd /tmp/clones && git -C repo commit -am wip')).toBe('/tmp/clones/repo')
  expect(commitDirectory('cd /tmp/clones/repo && git commit -m y')).toBe('/tmp/clones/repo')
  expect(commitDirectory('cd /a && git -C /b commit -m y')).toBe('/b')
  expect(commitDirectory('cd sub; git commit -m y')).toBe('sub')
  expect(commitDirectory('cd /a && git commit -m y -- x; cd /b')).toBe('/a')
  // a cd on the line after a heredoc's EOF starts a command too
  expect(commitDirectory("python3 - <<'X'\nprint(1)\nX\ncd /r && git commit -m y")).toBe('/r')
  expect(buildDirectory('cat <<X\nhi\nX\ncd /site && npm run build')).toBe('/site')
  expect(commitDirectory('git -C $r commit -am wip')).toBe(undefined)
  expect(commitDirectory('cd "$B" && git commit -m y')).toBe(undefined)
})

test('worktrees under the main checkout are not the main checkout', async () => {
  const co = parseWorktrees(
    'worktree /r\nHEAD abc\nbranch refs/heads/main\n\nworktree /r/.claude/worktrees/a\nHEAD def\nbranch refs/heads/a\n',
  )
  expect(co).toEqual({ main: '/r', worktrees: ['/r/.claude/worktrees/a'] })
  expect(inMain('/r/src/x.ts', co!)).toBe(true)
  expect(inMain('/r/.claude/worktrees/a/src/x.ts', co!)).toBe(false)
  expect(inMain('/rx/y', co!)).toBe(false)
})

test('git failing to start lets the edit through and says the session check was skipped', async ($, on) => {
  const toasts: string[] = []
  on('ui.toast', async (_$, e) => {
    toasts.push(e.text)
    return { value: undefined } as never
  })
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async (_$, e) => ({ value: { kind: (e as { path: string }).path.endsWith('.ts') ? 'file' : 'dir' } }) as never)
  on('fs.read', async () => ({ value: '' }) as never)
  on('fs.list', async () => ({ value: [] }) as never)
  on('process.run', async (_$, e) => {
    if ((e as { argv: string[] }).argv.includes('worktree')) throw new Error('git: command not found')
    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'ok' }) as never)
  const ran = (await $.tool.call({ tool: 'Write', file_path: '/Users/j/repo/a.ts', content: 'x' } as never)) as { deny?: string }
  expect(ran.deny).toBe(undefined)
  expect(toasts.join('\n')).toContain('git worktree list in /Users/j/repo failed: ')
})

test('a session that edited this repo from another cwd in the last 30 minutes still blocks edits here', async ($, on) => {
  const now = Date.now()
  const files: Record<string, string> = {
    '/Users/j/.claude/sessions/1.json': JSON.stringify({ sessionId: 'peer', kind: 'interactive', name: 'babel-strip-fb', cwd: '/Users/j/other', pid: 42 }),
    '/Users/j/.claude/sessions/touched/peer.json': JSON.stringify({ '/Users/j/repo': now - 5 * 60 * 1000 }),
  }
  on('session.id', async () => ({ value: 'me' }) as never)
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async (_$, e) => ({ value: { kind: (e as { path: string }).path.endsWith('.ts') ? 'file' : 'dir' } }) as never)
  on('fs.read', async (_$, e) => {
    const text = files[(e as { path: string }).path]
    if (text === undefined) throw new Error('ENOENT')
    return { value: text } as never
  })
  on('fs.write', async () => ({ value: undefined }) as never)
  on('fs.list', async () => ({ value: [{ name: '1.json' }] }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    // like real git, -C on a file fails: the guard must run git in the file's directory
    if (argv.includes('worktree')) return { value: argv[2] === '/Users/j/repo' ? { exitCode: 0, stdout: 'worktree /Users/j/repo\nHEAD a\nbranch refs/heads/main\n', stderr: '' } : { exitCode: 128, stdout: '', stderr: 'Not a directory' } } as never
    if (argv[0] === '/bin/ps') return { value: { exitCode: 0, stdout: '42\n', stderr: '' } } as never
    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  on('tool.call', { tool: 'Write' }, async () => ({ result: 'ok' }) as never)
  const ran = (await $.tool.call({ tool: 'Write', file_path: '/Users/j/repo/a.ts', content: 'x' } as never)) as { deny?: string }
  expect(ran.deny).toContain('babel-strip-fb is also working in /Users/j/repo')

  files['/Users/j/.claude/sessions/touched/peer.json'] = JSON.stringify({ '/Users/j/repo': now - 31 * 60 * 1000 })
  const later = (await $.tool.call({ tool: 'Write', file_path: '/Users/j/repo/a.ts', content: 'x' } as never)) as { deny?: string }
  expect(later.deny).toBe(undefined)
})

test('builds, e2e and Lighthouse runs are caught, with the directory they run in', async () => {
  expect(buildDirectory('npm run build')).toBe(null)
  expect(buildDirectory('cd /r && npm run build >/dev/null 2>&1 && npm test')).toBe('/r')
  expect(buildDirectory('npx playwright test -g "hero" --reporter=line')).toBe(null)
  expect(buildDirectory('npx lhci autorun --collect.staticDistDir=/tmp/d')).toBe(null)
  expect(buildDirectory('pnpm build')).toBe(null)
  expect(buildDirectory('npm run lighthouse')).toBe(null)
  expect(buildDirectory('npm test')).toBe(undefined)
  expect(buildDirectory('git log --grep "npm run build"')).toBe(undefined)
  expect(buildDirectory('npm run build:icons')).toBe(null)
  expect(buildDirectory('cd "$R" && npm run build')).toBe(undefined)
})

test('the refusal offers a fence-free worktree for a session with background agents (2026-12-02)', async () => {
  const how = worktreeHow('/r')
  expect(how).toContain('EnterWorktree')
  expect(how).toContain('background Bash jobs')
  expect(how).toContain('git -C /r worktree add .claude/worktrees/<name>')
})

test('a subagent is never told to call EnterWorktree, which it cannot (2026-11-30)', async () => {
  const how = worktreeHow('/r', true)
  expect(how).toContain("Subagents can't call EnterWorktree")
  expect(how).not.toContain('Call EnterWorktree')
  expect(how).toContain('git -C /r worktree add .claude/worktrees/<name>')
})

test('a heredoc read by python or node is its code, not shell; one read by a shell still counts (2026-12-04)', async () => {
  // the refused script: python comparing against '>>' was taken for a shell append into the session's cwd
  expect(writeDirectory("python3 -I - /tmp/x.txt <<'EOF'\nfor l in open(sys.argv[1]):\n    if '>>' in l: print(l)\nEOF")).toBe(undefined)
  expect(writeDirectory("node - <<'JS'\nif (a > b) console.log(a)\nJS")).toBe(undefined)
  // an apostrophe in the body must not unbalance the quotes and hide a write after the heredoc
  expect(writeDirectory("python3 - <<'EOF'\nprint(\"don't\")\nEOF\necho x > out.txt")).toBe(null)
  expect(writeDirectory("bash <<'EOF'\necho x > out.txt\nEOF")).toBe(null)
  expect(writeDirectory("cd /site && python3 - <<'EOF'\nopen(p,'w').write(s)\nEOF")).toBe('/site')
  // the same for commits and builds a script only mentions
  expect(commitDirectory("python3 - <<'EOF'\nprint('run: git commit -m x')\nEOF")).toBe(undefined)
  expect(buildDirectory("node - <<'JS'\nconsole.log('npm run build')\nJS")).toBe(undefined)
  expect(commitDirectory("bash <<'EOF'\ngit commit -m x\nEOF")).toBe(null)
})

test('a shell command that changes files counts as an edit in the directory it cds to', async () => {
  // 2026-12-02: the edit that got past the guard
  expect(writeDirectory("cd /site && python3 - <<'EOF'\ns=open(p).read()\nopen(p,'w').write(s)\nEOF")).toBe('/site')
  expect(writeDirectory("cd /site && sed -i '' 's/a/b/' x.css")).toBe('/site')
  expect(writeDirectory('cd /site && mkdir -p src/pages/x && cat > src/pages/x/a.astro <<EOF\nhi\nEOF')).toBe('/site')
  expect(writeDirectory('git checkout -- src')).toBe(null)
  expect(writeDirectory('rm -r out')).toBe(null)
  // reads, and writes outside the repo, change nothing
  expect(writeDirectory('cd /site && git status 2>&1 | head && npm test >/dev/null 2>&1')).toBe(undefined)
  expect(writeDirectory('cd /site && node x.mjs > /tmp/claude-502/b.log 2>&1')).toBe(undefined)
  expect(writeDirectory("cd /site && grep -n 'a > b' x && node -e 'const f = (x) => x'")).toBe(undefined)
  expect(writeDirectory("cd /site && python3 - <<'EOF'\nprint(open(p).read())\nEOF")).toBe(undefined)
  // the cd before the first write counts, and an unreadable one fails open
  expect(writeDirectory('cd /a && ls; cd /b && touch x')).toBe('/b')
  expect(writeDirectory('cd "$W" && touch x')).toBe(undefined)
  // 2026-12-03: a script written into a scratch folder held in $S was refused as an edit of the session's cwd
  expect(writeDirectory("S=/private/tmp/x; cat > $S/shots.mjs <<EOF\nconst a = 1\nEOF\nnode $S/shots.mjs")).toBe(undefined)
  // with no cd, an absolute path writes where it points: 2026-12-03, a new worktree's symlink was refused as a cwd edit
  expect(writeDirectory('git -C /d worktree add -q /d/.claude/worktrees/x -b x origin/main && ln -s /d/m /d/.claude/worktrees/x/m')).toBe('/d/.claude/worktrees/x/m')
  expect(writeDirectory('ln -s /d/m /d/.claude/worktrees/x/m')).toBe('/d/.claude/worktrees/x/m')
  expect(writeDirectory('sed -i "" s/a/b/ src/x.css')).toBe(null)
  // with no cd, Python's write goes wherever its code says: 2026-12-03, a path passed as sys.argv[1] into a worktree
  expect(writeDirectory(`W=/r/.claude/worktrees/x; python3 - "$W/D.md" <<'PY'\nimport sys\np=sys.argv[1]; open(p,'w').write('x')\nPY`)).toBe(undefined)
})

test("a worktree's push that carries commits held unpushed on the main checkout is refused (2026-12-02)", async ($, on) => {
  const W = '/r/.claude/worktrees/w'
  let pushing = 'b1\nh2\nh1\n' // the worktree started from local main, so it carries h1 and h2
  on('session.id', async () => ({ value: 'me' }) as never)
  on('session.cwd', async () => ({ value: W }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async () => ({ value: { kind: 'dir' } }) as never)
  on('fs.list', async () => ({ value: [] }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    const out = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } }) as never
    if (argv.includes('worktree')) return out(`worktree /r\nHEAD h2\nbranch refs/heads/main\n\nworktree ${W}\nHEAD b1\nbranch refs/heads/w\n`)
    if (argv.includes('rev-parse')) return out('origin/main\n')
    if (argv[2] === '/r') return out('h2 h2s feat: round 4\nh1 h1s chore: DECISIONS\n')
    return out(pushing)
  })
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ok' }) as never)
  const ran = (await $.tool.call({ tool: 'Bash', command: 'git push origin HEAD:main' } as never)) as { deny?: string }
  expect(ran.deny).toContain('carries 2 commit(s)')
  expect(ran.deny).toContain('h2s feat: round 4; h1s chore: DECISIONS')
  expect(ran.deny).toContain(`git -C ${W} rebase --onto origin/main h2s`)

  pushing = 'b1\n' // rebased onto origin/main: only its own commit
  const rebased = (await $.tool.call({ tool: 'Bash', command: 'git push origin HEAD:main' } as never)) as { deny?: string }
  expect(rebased.deny).toBe(undefined)
  expect(pushDirectory('git -C /x push -q origin HEAD:main')).toBe('/x')
  expect(pushDirectory('git log --grep push')).toBe(undefined)
})

test('a file command with spelled-out absolute targets writes where they are, not in the cwd (2026-12-02)', async () => {
  // the scratchpad cleanup refused from inside a shared repo
  expect(writeDirectory('rm -rf /private/tmp/c/scratch/pushguard /private/tmp/c/scratch/ps.bak; git -C ~/d status')).toBe('/private/tmp/c/scratch')
  expect(writeDirectory('cp /tmp/a.ts /Users/j/repo/src/a.ts')).toBe('/Users/j/repo/src/a.ts')
  // relative or quoted targets are the cwd's; targets far apart, or a later write, fail open like any absolute path
  expect(writeDirectory('rm -rf out')).toBe(null)
  expect(writeDirectory('rm "/private/tmp/c/x"')).toBe(null)
  expect(writeDirectory('rm /private/tmp/c/x /Users/j/repo/y')).toBe(undefined)
  expect(writeDirectory("rm /private/tmp/c/x && sed -i '' s/a/b/ src/a.ts")).toBe(undefined)
})

test('a shell write into a git-ignored folder passes, since a worktree has no copy of it (2026-12-03)', async ($, on) => {
  on('session.id', async () => ({ value: 'me' }) as never)
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async () => ({ value: { kind: 'dir' } }) as never)
  on('fs.read', async () => ({ value: JSON.stringify({ sessionId: 'peer', kind: 'interactive', name: 'skills-be', cwd: '/Users/j/repo', pid: 42 }) }) as never)
  on('fs.write', async () => ({ value: undefined }) as never)
  on('fs.list', async () => ({ value: [{ name: '1.json' }] }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    const run = (exitCode: number, stdout = '') => ({ value: { exitCode, stdout, stderr: '' } }) as never
    if (argv.includes('worktree')) return run(0, 'worktree /Users/j/repo\nHEAD a\nbranch refs/heads/main\n')
    if (argv[0] === '/bin/ps') return run(0, '42\n')
    if (argv.includes('check-ignore')) return run(argv.at(-1)!.startsWith('/Users/j/repo/drafts') ? 0 : 1)
    return run(1)
  })
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ok' }) as never)
  const call = async (command: string) => ((await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }).deny
  expect(await call('cd /Users/j/repo/drafts/social && mv a.md b.md')).toBe(undefined)
  expect(await call('rm /Users/j/repo/drafts/social/old.md /Users/j/repo/drafts/social/old.md.approved')).toBe(undefined)
  expect(await call('cd /Users/j/repo/src && mv a.ts b.ts')).toContain('skills-be is also working in /Users/j/repo')
  // a commit from an ignored folder still commits the repo
  expect(await call('cd /Users/j/repo/drafts && git commit -m y')).toContain('index.lock')
})

test('the second refusal of an edit to the same file leads with the worktree command and says retries stay refused (2026-12-06)', async ($, on) => {
  on('session.id', async () => ({ value: 'abcdef1234' }) as never)
  on('session.cwd', async () => ({ value: '/Users/j/repo' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async () => ({ value: true }) as never)
  on('fs.stat', async (_$, e) => ({ value: { kind: (e as { path: string }).path.endsWith('.ts') ? 'file' : 'dir' } }) as never)
  on('fs.read', async () => ({ value: JSON.stringify({ sessionId: 'peer', kind: 'interactive', name: 'dots-ab', cwd: '/Users/j/repo', pid: 42 }) }) as never)
  on('fs.write', async () => ({ value: undefined }) as never)
  on('fs.list', async () => ({ value: [{ name: '1.json' }] }) as never)
  on('process.run', async (_$, e) => {
    const argv = (e as { argv: string[] }).argv
    const run = (exitCode: number, stdout = '') => ({ value: { exitCode, stdout, stderr: '' } }) as never
    if (argv.includes('worktree')) return run(0, 'worktree /Users/j/repo\nHEAD a\nbranch refs/heads/main\n')
    if (argv[0] === '/bin/ps') return run(0, '42\n')
    return run(1)
  })
  on('tool.call', { tool: 'Edit' }, async () => ({ result: 'ok' }) as never)
  const edit = async (file_path: string) =>
    ((await $.tool.call({ tool: 'Edit', file_path, old_string: 'a', new_string: 'b' } as never)) as { deny?: string }).deny ?? ''
  const first = await edit('/Users/j/repo/src/a.ts')
  expect(first).toContain('dots-ab is also working in /Users/j/repo')
  expect(first).not.toContain('Refused again')
  const second = await edit('/Users/j/repo/src/a.ts')
  expect(second.startsWith('Refused again, and every retry of this edit will be refused too')).toBe(true)
  expect(second).toContain('Run `git -C /Users/j/repo worktree add /Users/j/repo/.claude/worktrees/edit-abcdef12 -b edit-abcdef12 origin/main`')
  expect(second).toContain('make the edit in /Users/j/repo/.claude/worktrees/edit-abcdef12/src/a.ts')
  // another file's first refusal is still the ordinary one
  expect(await edit('/Users/j/repo/src/b.ts')).not.toContain('Refused again')
})
