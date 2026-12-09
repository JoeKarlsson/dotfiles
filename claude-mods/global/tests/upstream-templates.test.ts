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

test('only JoeKarlsson repos skip the check', async () => {
  expect(isOwnRepo('joekarlsson/dotfiles')).toBe(true)
  expect(isOwnRepo('typnull/tubifarry')).toBe(false)
})
