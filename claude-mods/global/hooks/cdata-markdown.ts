import type { On } from 'claude-code'

import { segments, words } from './shell'

// www.cdata.com serves every page as Markdown to agents (Cloudflare Markdown for Agents) when the request asks
// for it: `curl -s -H 'Accept: text/markdown' <url>`. Plain curl, Python and headless scripts asking for HTML get
// Cloudflare's "Just a moment..." challenge (403). Joe has had to say this again and again (memory
// reference-cdata-site-markdown); the 2026-11-18 /social session still pointed Playwright at a CData blog post for a
// screenshot, so now it's a guard.
// WebFetch is left alone: retested 2026-11-30 with Claude Code 2.1.332, it sends `Accept: text/markdown, text/html,
// */*` with a Claude-User agent and gets the Markdown page back. Chrome stays refused: the Markdown is the page in a
// fraction of the tokens, and a Chrome session for a page read is the habit this guard exists to stop.

export const REASON =
  "cdata.com guard (global mod): every www.cdata.com page is served as Markdown to agents. Read it with " +
  "`curl -s -H 'Accept: text/markdown' <url>` (WebFetch also works: it asks for Markdown); plain curl, Python and headless " +
  "scripts asking for HTML hit Cloudflare's bot check, and Chrome spends a browser session on what the Markdown already has. " +
  'For post media, build cards from the Markdown (code-card.mjs) or download the images it links. ' +
  "To show Joe a page, `open -a Firefox <url>`."

// A cdata.com page URL; images, video and other files it links are fine to download directly.
const PAGE_URL = /https?:\/\/(www\.)?cdata\.com(\/[^\s'"<>)]*)?/gi
const FILE_EXT = /\.(webp|png|jpe?g|gif|svg|mp4|webm|pdf|zip|txt|xml|css|js)(\?[^\s'"]*)?$/i
const pageUrls = (text: string) => (text.match(PAGE_URL) ?? []).filter(u => !FILE_EXT.test(u))

const MARKDOWN_ACCEPT = /accept:\s*text\/markdown/i
// Fetchers, and scripts handed a page URL (a headless browser or a plain fetch). `open`, grep and
// friends only show or mention the URL, so they pass.
const FETCHERS = /^(curl|wget|node|npx|bun|deno|python3?|playwright|chromium|lynx|w3m|http)$/
// Agent test harnesses (Driver AEO weekly agent run) put the URL in the agent's prompt; how the agent reads the
// page is what's under test, so refusing them made Joe start every run from his own terminal (2026-12-02).
const AGENT_HARNESS = /\bharness\/run_(agent|codex)\.py\b/

export function bashDenial(command: string): string | null {
  for (const segment of segments(command)) {
    const cmd = (words(segment)[0] ?? '').split('/').pop() ?? ''
    if (AGENT_HARNESS.test(segment)) continue
    if (FETCHERS.test(cmd) && pageUrls(segment).length && !MARKDOWN_ACCEPT.test(segment)) return REASON
  }
  return null
}

export const urlDenial = (url: string) => (pageUrls(url).length ? REASON : null)

export function registerCdataMarkdown(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const reason = bashDenial(e.command)
    return reason ? { deny: reason } : next(e)
  })
  on('tool.call', { tool: 'mcp__claude-in-chrome__navigate' }, async ($, e, next) => {
    const url = (e as { url?: unknown }).url
    const reason = typeof url === 'string' ? urlDenial(url) : null
    return reason ? { deny: reason } : next(e)
  })
}
