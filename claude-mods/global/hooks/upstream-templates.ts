import type { On } from 'claude-code'

import { segments, words } from './shell'

// 2026-12-08: TypNull closed Tubifarry#251 as invalid because the bug report skipped the repo's
// issue form (versions as v1.2.3, trace logs, the checklist). `gh issue create --body` bypasses
// issue forms and `blank_issues_enabled: false`, so nothing stopped it. Opening an issue or PR in
// someone else's repo is refused until this session has read that repo's .github templates.

const OWN_OWNER = 'joekarlsson'

export type Creation = { kind: 'issue' | 'pr'; repo: string | null }

/** The `gh issue create` / `gh pr create` in the command and its -R/--repo target (null when unnamed) */
export function creation(command: string): Creation | null {
  for (const seg of segments(command)) {
    const w = words(seg)
    const at = w.findIndex((x, i) => x.split('/').pop() === 'gh' && (w[i + 1] === 'issue' || w[i + 1] === 'pr') && w[i + 2] === 'create')
    if (at === -1) continue
    const args = w.slice(at + 3)
    let repo: string | null = null
    for (let i = 0; i < args.length; i++) {
      const m = /^(?:-R|--repo)(?:=(.+))?$/.exec(args[i] ?? '')
      if (m) repo = (m[1] ?? args[i + 1] ?? '').replace(/^https?:\/\/github\.com\//, '').toLowerCase() || null
    }
    return { kind: w[at + 1] === 'issue' ? 'issue' : 'pr', repo }
  }
  return null
}

/** Repos (owner/name, lowercase) whose contribution templates the command reads */
export function templateReads(command: string): string[] {
  if (!/ISSUE_TEMPLATE|PULL_REQUEST_TEMPLATE|contents\/\.github\b/i.test(command)) return []
  const found = new Set<string>()
  for (const m of command.matchAll(/(?:repos\/|github\.com\/|(?:-R|--repo)[ =])([\w.-]+\/[\w.-]+)/g)) found.add(m[1]!.toLowerCase())
  return [...found]
}

export const isOwnRepo = (repo: string) => repo.split('/')[0] === OWN_OWNER

export const readTemplatesFirst = (c: Creation & { repo: string }) =>
  `Template first (global mod): this opens ${c.kind === 'issue' ? 'an issue' : 'a pull request'} in ${c.repo}, and its templates haven't been read this session. ` +
  `Read them: \`gh api repos/${c.repo}/contents/.github/${c.kind === 'issue' ? 'ISSUE_TEMPLATE' : 'PULL_REQUEST_TEMPLATE.md'}\` (list the folder, then each file with ` +
  `\`-H 'Accept: application/vnd.github.raw'\`; check .github/ for a lowercase or root-level template too). For a YAML issue form, write the body as ` +
  'one `### <Label>` section per field in form order, fill every required field in the format it asks for, tick required checkboxes as `- [x]`, ' +
  "and use the form's title prefix and labels. If the repo has no template, reading .github/ still counts."

export const NAME_THE_REPO =
  "Name the target (global mod): this `gh issue|pr create` may run in a checkout with a remote that isn't JoeKarlsson's (or after a `cd`), so gh may open it upstream. " +
  'Rerun with `-R owner/repo` so the template check can see where it goes.'

const templatesRead = new Set<string>()

export function registerUpstreamTemplates(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const c = creation(e.command)
    if (c && !c.repo) {
      // a `cd` in the command moves gh to a checkout whose remotes the session cwd doesn't show
      if (/(?:^|[;&|(\n]\s*)cd\s/.test(e.command)) return { deny: NAME_THE_REPO }
      const remotes = await $.process.run(['git', '-C', await $.session.cwd(), 'remote', '-v'])
      const owners = [...remotes.stdout.matchAll(/github\.com[:/]([\w.-]+)\//g)].map(m => m[1]!.toLowerCase())
      if (owners.some(o => o !== OWN_OWNER)) return { deny: NAME_THE_REPO }
    } else if (c?.repo && !isOwnRepo(c.repo) && !templatesRead.has(c.repo)) {
      return { deny: readTemplatesFirst({ ...c, repo: c.repo }) }
    }
    const ran = await next(e)
    // a 404 on .github is an answer too: the repo has no template
    for (const repo of templateReads(e.command)) templatesRead.add(repo)
    return ran
  })
}
