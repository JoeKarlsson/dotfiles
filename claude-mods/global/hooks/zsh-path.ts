import type { On } from 'claude-code'

import { blankNonShellHeredocs } from './parallel-sessions'
import { segments, words } from './shell'

// In zsh, `path` is the array form of PATH: `for path in …`, `read -r path` or `path=…`
// replaces PATH, so every command after it is "command not found" (a tar check once
// reported 13 checksum mismatches that were tar missing, 2026-08-01). Quoted code run by
// bash -c or ssh is another shell and stays allowed; so does editing the array itself, and a
// python or node heredoc is that program's code (`path = …` in one was refused about 14 times by 2026-12-24).
const ASSIGNS = /^path(\[[^\]]*\])?\+?=(?!\()/

export function clobbersPath(command: string): boolean {
  return segments(blankNonShellHeredocs(command)).some(seg => {
    let w = words(seg)
    if (w[0] === 'while' || w[0] === 'until' || w[0] === 'do' || w[0] === 'then') w = w.slice(1)
    // Leading NAME=value words are assignments; the first other word is the command.
    const lead = w.findIndex(x => !/^\w+(\[[^\]]*\])?\+?=/.test(x))
    const assigns = lead === -1 ? w : w.slice(0, lead)
    if (assigns.some(x => ASSIGNS.test(x))) return true
    const head = lead === -1 ? [] : w.slice(lead)
    if ((head[0] === 'for' || head[0] === 'select') && head[1] === 'path') return true
    if (head[0] === 'read') return head.slice(1).filter(x => !x.startsWith('-')).includes('path')
    if (['local', 'typeset', 'declare', 'export', 'readonly', 'integer'].includes(head[0] ?? '')) return head.slice(1).some(x => x === 'path' || ASSIGNS.test(x))
    return false
  })
}

export function registerZshPath(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (!clobbersPath(e.command) || !((await $.env.get('SHELL')) ?? '').endsWith('/zsh')) return next(e)
    return {
      deny:
        "This shell is zsh, where `path` is tied to PATH: using it as a variable (for path in, read path, path=) " +
        "wipes PATH and every later command fails with \"command not found\". Rename the variable (p, file, target).",
    }
  })
}
