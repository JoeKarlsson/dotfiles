import type { EngineInterface, On } from 'claude-code'

import { words } from './shell'
import { creation } from './upstream-templates'

// Joe, 2026-12-10: "all PRs moving forward, I want to include images of what it looked like
// before and after". PR 13980 went up with no images and he had to ask. So once a PR is
// opened, the session is told to post labeled before and after screenshots on it.

const AZ_PR_CREATE = /\baz\s+repos\s+pr\s+create\b/

export const opensPr = (text: string) => AZ_PR_CREATE.test(text) || creation(text)?.kind === 'pr'

// The command plus any local .sh file it names: a PR opened from `bash pr_create.sh` hides the
// create call from the command line (2026-12-10, the same way past the WEB Jira-key hook).
async function withScripts($: EngineInterface, command: string): Promise<string> {
  const texts = [command]
  for (const w of words(command)) {
    if (w.endsWith('.sh') && (await $.fs.exists(w))) texts.push(await $.fs.read(w))
  }
  return texts.join('\n')
}

export const SCREENSHOTS_NOTE =
  'PR opened (global mod): post labeled before and after screenshots of every visible change on it now, desktop and phone where ' +
  'layout moved, and look at each image first (Joe, 2026-12-10: "all PRs moving forward, I want to include images of what it ' +
  'looked like before and after"). Shoot the before from the base branch. app-cdata: `.mac-dev/pr-screenshots.py <pr-id> ' +
  '"Before: <page> (desktop)=<png>" "After: <page> (desktop)=<png>"`; GitHub: images in a PR comment. A PR with no visible ' +
  'change says so in its description. Then open the PR in Firefox for Joe.'

export function registerPrScreenshots(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.isError || !opensPr(await withScripts($, e.command))) return ran
    return { ...ran, context: [...(ran.context ?? []), SCREENSHOTS_NOTE] }
  })
}
