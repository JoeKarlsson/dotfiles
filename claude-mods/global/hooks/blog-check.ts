import type { EngineInterface, On } from 'claude-code'

import { errorText, toastFailure } from './failure'

// Joe's writing: joekarlsson.com posts and newsletter issues, CData drafts
// (worktrees included), and the /social and newsletter skill drafts in
// ~/claude-skills/drafts/social and ~/claude-skills/drafts/newsletter (added 2026-11-10: those were linted
// only when the skill remembered to). After each write the model gets what the
// linters found; /blog-check runs them all and starts the full review.

const SITE = /\/joekarlsson\.com\/(?:.+\/)?src\/content\/(?:blog|newsletter)\/.+\.mdx?$/
const CDATA = /\/cdata\/skills[^/]*\/(?:.+\/)?drafts\/.+\.mdx?$/
const SOCIAL = /\/drafts\/social\/(?!backups\/).+\.md$/
const NEWSLETTER = /\/drafts\/newsletter\/(?!backups\/).+\.md$/

export const isPost = (path: string) => SITE.test(path) || CDATA.test(path) || SOCIAL.test(path) || NEWSLETTER.test(path)

// A /social draft's opener on each platform (the first line under `## <Platform>` /
// `### 1`), so the model runs /social Rule 4's first-line tests on every revision.
export function firstLines(text: string): string[] {
  const out: string[] = []
  let platform: string | null = null
  let inFirst = false
  for (const line of text.split('\n')) {
    const h2 = line.match(/^## (.+)/)?.[1]
    if (h2 !== undefined) { platform = h2.trim(); inFirst = false; continue }
    if (/^### /.test(line)) { inFirst = platform !== null && /^### 1\s*$/.test(line); continue }
    if (inFirst && line.trim()) {
      // LinkedIn mention markup shows as @Name, so count what readers see.
      const l = line.trim().replace(/@\[([^\]]+)\]\(urn:[^)]+\)/g, '@$1')
      // Past the fold, show what readers see before "see more": the moment has to start there.
      out.push(
        l.length > 140
          ? `${platform} (${l.length} chars): above the fold "${l.slice(0, 140)}…"`
          : `${platform} (${l.length} chars): "${l}"`,
      )
      inFirst = false
    }
  }
  return out
}

// Banned in all of Joe's writing. Vale misses both on joekarlsson.com (its em
// dash rule covers headings only), so they are checked here everywhere.
const PHRASES: [RegExp, string][] = [
  [/—/, 'em dash: never, no exceptions (use a comma, colon or semicolon, or rewrite)'],
  [/that['’]s real information/i, 'banned phrase "That\'s real information."'],
]

export function phraseFindings(text: string): string[] {
  const out: string[] = []
  let fenced = false
  text.split('\n').forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
    if (fenced) return
    for (const [re, what] of PHRASES) if (re.test(line)) out.push(`L${i + 1} ${what}`)
  })
  return out
}

type ValeAlert = { Line: number; Severity: string; Check: string; Message: string }

// A linter that exited with an error: its exit code and first line of output.
const ranBadly = (out: { exitCode: number; stdout: string; stderr: string }) =>
  new Error(`exit ${out.exitCode}: ${(out.stderr || out.stdout).trim().split('\n')[0] ?? ''}`)

async function vale($: EngineInterface, path: string): Promise<string[]> {
  const dir = path.replace(/\/[^/]*$/, '')
  const out = await $.process.run(['vale', '--output=JSON', path], { cwd: dir, timeoutMs: 30000 })
  if (out.exitCode > 1) throw ranBadly(out) // 1 means alerts; above that Vale itself failed (bad config, missing styles)
  const alerts = (Object.values(JSON.parse(out.stdout || '{}'))[0] ?? []) as ValeAlert[]
  return alerts
    .filter(a => a.Severity !== 'suggestion')
    .sort((a, b) => (a.Severity === 'error' ? 0 : 1) - (b.Severity === 'error' ? 0 : 1) || a.Line - b.Line)
    .map(a => `L${a.Line} ${a.Severity} ${a.Check}: ${a.Message}`)
}

type Tells = { total: number; per_100_words: number; hits: Record<string, string[]> }

// The humanizer skill lives in the homelab repo (~/claude-skills/.claude/skills/humanizer
// on the Mac, reached through the ~/claude symlink; /root/claude-skills-joekarlsson on claude-dev).
const AI_TELLS = '.claude/skills/humanizer/scripts/ai_tells.py'

export async function aiTellsScript($: EngineInterface): Promise<string | null> {
  for (const repo of [`${await $.env.get('HOME')}/claude`, '/root/claude-skills-joekarlsson']) {
    if (await $.fs.exists(`${repo}/${AI_TELLS}`)) return `${repo}/${AI_TELLS}`
  }
  return null
}

async function aiTells($: EngineInterface, path: string): Promise<string[]> {
  const script = await aiTellsScript($)
  if (!script) throw new Error(`not found at ~/claude/${AI_TELLS} or /root/claude-skills-joekarlsson/${AI_TELLS}`)
  const out = await $.process.run(['python3', '-I', script, path, '--json'], { timeoutMs: 30000 })
  if (out.exitCode !== 0) throw ranBadly(out)
  const r = Object.values(JSON.parse(out.stdout) as Record<string, Tells>)[0]
  if (!r?.total) return []
  return [
    `${r.total} AI tells (${r.per_100_words} per 100 words)`,
    ...Object.entries(r.hits).flatMap(([kind, hits]) => hits.slice(0, 3).map(h => `${kind}: "${h.slice(0, 120)}"`)),
  ]
}

// null when the post isn't in a repo, or (after a toast) when git can't run: the checks still run.
async function repoTop($: EngineInterface, path: string): Promise<string | null> {
  const dir = path.replace(/\/[^/]*$/, '')
  const out = await $.process.run(['git', '-C', dir, 'rev-parse', '--show-toplevel']).catch(toastFailure($, `blog-check: git rev-parse in ${dir}`))
  return out?.exitCode === 0 ? out.stdout.trim() : null
}

// The CData repo's own PostToolUse hook already sends Vale's findings after a write.
async function repoRunsVale($: EngineInterface, top: string | null): Promise<boolean> {
  const settings = `${top}/.claude/settings.json`
  return !!top && (await $.fs.exists(settings)) && /vale-lint/.test(await $.fs.read(settings))
}

export type Report = { sections: string[]; count: number }

export async function checkPost($: EngineInterface, path: string, opts: { vale: boolean; cap?: number }): Promise<Report> {
  const failed: string[] = []
  const didNotRun = (check: string) => (err: unknown) => {
    failed.push(`${check}: ${errorText(err)}`)
    return null
  }
  const [lint, tells, text] = await Promise.all([
    opts.vale ? vale($, path).catch(didNotRun('Vale')) : Promise.resolve(null),
    aiTells($, path).catch(didNotRun('ai_tells.py')),
    $.fs.read(path),
  ])
  const phrases = phraseFindings(text)
  const sections: string[] = []
  if (failed.length) {
    sections.push(["Checks that didn't run (say so when you report; the post isn't clean on them):", ...failed.map(l => `  ${l}`)].join('\n'))
  }
  const openers = SOCIAL.test(path) ? firstLines(text) : []
  if (openers.length) {
    sections.push(
      [
        "Openers (run /social Rule 4's first-line tests on each: would a developer keep reading after five words, does it work as a post alone, what's the specific reason to forward it; the concrete moment must start above the 140-char fold):",
        ...openers.map(l => `  ${l}`),
      ].join('\n'),
    )
  }
  let count = phrases.length
  const add = (title: string, lines: string[]) => {
    if (!lines.length) return
    const shown = opts.cap ? lines.slice(0, opts.cap) : lines
    const more = lines.length - shown.length
    sections.push([`${title}:`, ...shown.map(l => `  ${l}`), ...(more ? [`  … ${more} more (/blog-check lists them all)`] : [])].join('\n'))
  }
  add('Banned (fix every one)', phrases)
  if (lint) {
    count += lint.length
    add('Vale', lint)
  }
  if (tells?.length) {
    count += tells.length - 1
    add("Humanizer's ai_tells.py (judge each; cut the ones that read as AI)", tells)
  }
  return { sections, count }
}

function reviewSteps(path: string, top: string | null, tellsScript: string | null): string {
  const site = SITE.test(path)
  const guides = site
    ? `${top}/STYLE_GUIDE.md`
    : `${top}/.claude/rules/brand-voice.md, ai-writing-safeguards.md and blog-post-spec.md`
  const review = site ? `/write-post --review ${path}` : `/blog-review ${path}`
  return [
    `Run the full review of the blog post ${path}:`,
    '1. Fix the linter findings below that apply. Never use an em dash.',
    '2. Run the humanizer skill on the post and apply what it finds.',
    `3. Check the post against the voice guide: ${guides}.`,
    `4. Run the repo's review (${review}) and apply what it finds.`,
    `5. Re-run the checks (vale --output=line ${path}; python3 ${tellsScript ?? '<homelab repo>/' + AI_TELLS} ${path}; grep -n '—' ${path}) and tell me what's left and why each one stays.`,
  ].join('\n')
}

export const BLOG_COMMAND = {
  name: 'blog-check',
  description: 'Lint a blog post (Vale, humanizer tells, banned phrases), then run the full voice and humanizer review',
  argumentHint: '<post path>',
}

export function registerBlogCheck(on: On) {
  let lastPost: string | null = null

  on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.isError || !isPost(e.file_path)) return ran
    // /blog-check with no path reviews a blog post; drafts get the after-write checks only.
    if (SITE.test(e.file_path) || CDATA.test(e.file_path)) lastPost = e.file_path
    const top = await repoTop($, e.file_path)
    const report = await checkPost($, e.file_path, { vale: !(await repoRunsVale($, top)), cap: 15 })
    if (!report.sections.length) return ran
    const note = [`Writing checks on ${e.file_path} (global mod). Fix what applies before calling it done.`, ...report.sections].join('\n\n')
    return { ...ran, context: [...(ran.context ?? []), note] }
  })

  on('command.run', { command: 'blog-check' }, async ($, e) => {
    const cwd = await $.session.cwd()
    const arg = e.args.trim()
    const path = arg ? (arg.startsWith('/') ? arg : `${cwd}/${arg}`) : lastPost
    if (!path) return { text: 'Usage: /blog-check <post path>' }
    if (!(await $.fs.exists(path))) return { text: `No file at ${path}` }
    const report = await checkPost($, path, { vale: true })
    const findings = report.sections.join('\n\n') || 'No findings.'
    const name = path.split('/').pop()
    const steps = reviewSteps(path, await repoTop($, path), await aiTellsScript($))
    // The steps ride as hidden context and the chat shows the findings once. A command.run hook
    // can't submit (the engine refuses: it would wait on the run it holds), so the review's turn
    // starts once the command returns; until 2026-11-27 it never started.
    $.clock.after(1, () => void $.prompt.submit({ text: `Review ${name} (/blog-check)` }))
    return { text: `${report.count} findings in ${name}. Starting the full review.\n\n${findings}`, context: [steps] }
  })
}
