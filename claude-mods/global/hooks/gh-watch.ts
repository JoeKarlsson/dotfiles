import type { On } from 'claude-code'

import { segments, words } from './shell'

// `gh run watch` polls the API every 3 seconds by default. On 2026-12-03 several sessions watching
// babel-strip-site's CI on one account used up its 5,000 calls an hour, and every watcher and check
// then failed with HTTP 403 until the reset, which looked like failed CI runs.
export const MIN_WATCH_INTERVAL = 30

/** The interval a `gh run watch` in the command polls at (3 when unset), or null when it watches nothing or the interval is unreadable */
export function watchInterval(command: string): number | null {
  for (const seg of segments(command)) {
    const w = words(seg)
    const at = w.findIndex((x, i) => x === 'gh' && w[i + 1] === 'run' && w[i + 2] === 'watch')
    if (at === -1) continue
    const args = w.slice(at + 3)
    for (let i = 0; i < args.length; i++) {
      const m = /^(?:--interval|-i)(?:=?(\d+))?$/.exec(args[i] ?? '')
      if (!m) continue
      const seconds = Number(m[1] ?? args[i + 1])
      // a value the text can't read ($WAIT) fails open, as every guard here does
      return Number.isNaN(seconds) ? null : seconds
    }
    return 3
  }
  return null
}

export function registerGhWatch(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const interval = watchInterval(e.command)
    if (interval === null || interval >= MIN_WATCH_INTERVAL) return next(e)
    return {
      deny:
        `\`gh run watch\` polls GitHub every ${interval} s, and watchers in several sessions use up the account's ` +
        `API limit (then every gh call fails with 403). Add \`--interval ${MIN_WATCH_INTERVAL}\` or more, or check ` +
        `the run once with \`gh run view <id>\` after its usual run time.`,
    }
  })
}
