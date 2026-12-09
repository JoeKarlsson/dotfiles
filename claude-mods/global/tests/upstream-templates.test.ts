import { expect, test } from 'claude-code/testing'

import { creation, isOwnRepo, templateReads } from '../hooks/upstream-templates'

test('gh issue/pr create is found with its -R target', async () => {
  // 2026-12-08: Tubifarry#251 went in without the bug form and was closed as invalid
  expect(creation('gh issue create -R TypNull/Tubifarry --title "[BUG] x" --body-file b.md')).toEqual({ kind: 'issue', repo: 'typnull/tubifarry' })
  expect(creation('cd /r && gh pr create --repo=https://github.com/Owner/Name --draft')).toEqual({ kind: 'pr', repo: 'owner/name' })
  expect(creation('gh pr create --draft --fill')).toEqual({ kind: 'pr', repo: null })
  expect(creation('gh issue view 251 -R TypNull/Tubifarry')).toBe(null)
  expect(creation('echo "gh issue create"')).toBe(null)
})

test('reading a repo’s .github templates is recorded for that repo', async () => {
  expect(templateReads('gh api repos/TypNull/Tubifarry/contents/.github/ISSUE_TEMPLATE --jq ".[].name"')).toEqual(['typnull/tubifarry'])
  expect(templateReads("gh api repos/a/b/contents/.github -H 'Accept: application/vnd.github.raw'")).toEqual(['a/b'])
  expect(templateReads('curl https://raw.githubusercontent.com/a/b/main/README.md')).toEqual([])
  expect(templateReads('gh api repos/a/b/contents/README.md')).toEqual([])
})

test('a create waits for a template read, and a 404 on .github counts as read', async ($, on) => {
  on('session.cwd', async () => ({ value: '/tmp' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'HTTP 404', isError: true }) as never)
  const run = async (command: string) => (await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }
  expect((await run('gh issue create -R someone/norepo-tpl --title x --body y')).deny).toContain('Template first')
  await run('gh api repos/someone/norepo-tpl/contents/.github')
  expect((await run('gh issue create -R someone/norepo-tpl --title x --body y')).deny).toBe(undefined)
})

test('a cd before an unnamed create needs -R', async ($, on) => {
  on('session.cwd', async () => ({ value: '/tmp' }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  const r = (await $.tool.call({ tool: 'Bash', command: 'cd ~/dev/fork && gh pr create --fill' } as never)) as { deny?: string }
  expect(r.deny).toContain('Name the target')
})

test('only JoeKarlsson repos skip the check', async () => {
  expect(isOwnRepo('joekarlsson/dotfiles')).toBe(true)
  expect(isOwnRepo('typnull/tubifarry')).toBe(false)
})
