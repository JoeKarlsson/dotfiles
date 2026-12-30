import type { On } from 'claude-code'

import { blankNonShellHeredocs } from './parallel-sessions'
import { segments, words } from './shell'

// CUPS says "completed" for jobs the printer dropped, so Joe was told a page had printed when nothing came out, and
// he had to ask for double-sided every time (2026-12-27). The print skill's script sets both and checks the printer's
// page counter. Passing: `printmd -o` (writes a PDF), and lp beside `cupsctl --debug-logging` (diagnosing a drop).
export function rawPrint(command: string): string | null {
  if (/\bcupsctl\s+--debug-logging\b/.test(command)) return null
  for (const seg of segments(blankNonShellHeredocs(command))) {
    const w = words(seg.replace(/^\w+=\$\(\s*/, ''))
    const name = w.find(x => !/^\w+=/.test(x))?.split('/').pop() ?? ''
    if (name === 'lp' || name === 'lpr') return name
    if (name === 'printmd' && !w.some(x => /^-\w*o/.test(x))) return name
  }
  return null
}

export function registerPrintGuard(on: On) {
  // Monitor runs shell commands too (Claude Code mods docs, 2026-12-28).
  on('tool.call', { tool: ['Bash', 'Monitor'] }, async ($, e, next) => {
    const name = rawPrint(e.command ?? '')
    if (!name) return next(e)
    return {
      deny:
        `Refused \`${name}\`: print with \`~/.claude/skills/print/print.sh <file.pdf|file.md>\` (the print skill). ` +
        "It prints double-sided, Joe's default, and proves the paper came out from the printer's own page counter. " +
        'Tell him it printed only on its PRINTED line.',
    }
  })
}
