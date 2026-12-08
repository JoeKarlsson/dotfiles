import type { EngineInterface, On } from 'claude-code'

import { segments, words } from './shell'

// The docx skill, "Editing an existing .docx": a document open in Word must not
// be written on disk. Word (and OneDrive) silently replace the file with their
// copy and AutoSave over it (2026-09-25: edits that passed every check vanished).

const DOC = /\.(docx|docm|doc|dotx)$/i
const READERS = new Set(['ls', 'stat', 'cat', 'file', 'md5', 'shasum', 'mdls', 'open', 'osascript', 'unzip', 'qlmanage', 'du', 'head', 'tail', 'grep', 'strings', 'xxd', 'xattr', 'echo', 'test', 'find', 'fileproviderctl', 'diff', 'cmp', 'wc'])
// `py` is the docx skill's venv wrapper (scripts/py).
const RUNNERS = /^(python3?(\.\d+)?|py|node|bash|sh|zsh|uv|uvx|ruby|bun|npx)$/
// word_guard.py closes a document through Word itself, so it never writes the file on disk.
const WRAPPERS = /^(\/usr\/bin\/)?(g?timeout|nice)$/
const READ_SCRIPT = /unpack|read|validate|check|word_guard|inspect|extract|thumbnail|dump|list|to_?(md|text|markdown)/i
const WRITE_SCRIPT = /(?<!un)pack|save|write|edit|apply|fix|update|insert|replace/i

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function mentions(segment: string, name: string): boolean {
  return segment.includes(name) || segment.includes(name.split(' ').join('\\ '))
}

const ASSIGNMENT = /^(\w+)=(.*)$/s

// `$F` and `${F}` replaced by values assigned earlier in the same command.
const expandVars = (seg: string, vars: Map<string, string>) =>
  seg.replace(/\$\{(\w+)\}|\$(\w+)/g, (m, a, b) => vars.get(a ?? b) ?? m)

// Each segment of the command with earlier variables expanded, and its words. A bare
// `F="/path/Plan.docx"` only sets a variable: it is remembered, not yielded, so a later `cp x "$F"` is still seen.
function* expandedSegments(command: string): Generator<[string, string[]]> {
  const vars = new Map<string, string>()
  for (const raw of segments(command)) {
    const seg = expandVars(raw, vars)
    const w = words(seg)
    if (w.length && w.every(x => ASSIGNMENT.test(x))) {
      for (const x of w) {
        const [, key, value] = x.match(ASSIGNMENT) ?? []
        if (key) vars.set(key, value ?? '')
      }
      continue
    }
    yield [seg, w]
  }
}

// Whether the command could write the document `name` (the file name Word shows).
export function writesDoc(command: string, name: string): boolean {
  for (const [seg, segWords] of expandedSegments(command)) {
    let w = segWords
    if (!mentions(seg, name)) continue
    if (new RegExp(`>\\s*['"]?[^\\s|;&]*${escape(name)}`).test(seg)) return true
    while (w.length && (/^\w+=/.test(w[0] ?? '') || w[0] === 'sudo' || w[0] === 'env')) w = w.slice(1)
    // `timeout 120 python3 word_guard.py close` runs word_guard.py: skip the wrapper, its flags and its duration.
    if (WRAPPERS.test(w[0] ?? '')) {
      w = w.slice(1)
      while (w.length && (/^-/.test(w[0] ?? '') || /^\d+(\.\d+)?[smhd]?$/.test(w[0] ?? '')))
        w = w.slice(/^-[sn]$|^--signal$/.test(w[0] ?? '') ? 2 : 1)
    }
    const tool = w[0]?.split('/').pop() ?? ''
    if (READERS.has(tool)) continue
    if (RUNNERS.test(tool)) {
      const script = w.slice(1).find(x => /\.(py|js|mjs|ts|sh|rb)$/.test(x))?.split('/').pop() ?? ''
      if (script && READ_SCRIPT.test(script) && !WRITE_SCRIPT.test(script)) continue
    }
    if (tool === 'pandoc') {
      const out = w.findIndex(x => x === '-o' || x === '--output')
      if (out < 0 || !mentions(w[out + 1] ?? '', name)) continue
    }
    return true
  }
  return false
}

// Document names one at a time, plus window titles: Word can't name a
// Compatibility Mode document, and `name of every document` then fails outright,
// which made this guard see nothing open (found 2026-10-28). A window title is the
// bare stem, which matches more commands, never fewer.
async function openDocuments($: EngineInterface): Promise<string[]> {
  const running = await $.process.run(['/usr/bin/pgrep', '-x', 'Microsoft Word'])
  if (running.exitCode !== 0) return []
  const out = await $.process.run(
    [
      '/usr/bin/osascript',
      '-e', 'set n to {}',
      '-e', 'tell application "Microsoft Word"',
      '-e', 'repeat with i from 1 to (count documents)',
      '-e', 'try',
      '-e', 'set end of n to (name of document i) as text',
      '-e', 'end try',
      '-e', 'end repeat',
      '-e', 'repeat with i from 1 to (count windows)',
      '-e', 'try',
      '-e', 'set end of n to (name of window i) as text',
      '-e', 'end try',
      '-e', 'end repeat',
      '-e', 'end tell',
      '-e', 'set AppleScript\'s text item delimiters to linefeed',
      '-e', 'return n as text',
    ],
    { timeoutMs: 5000 },
  )
  return out.exitCode === 0 ? openNames(out.stdout) : []
}

export function openNames(osascriptOutput: string): string[] {
  const names = osascriptOutput.split('\n').map(s => s.replace(/\s+-\s+Compatibility Mode$/, '').trim()).filter(Boolean)
  return [...new Set(names)]
}

const denial = (name: string) =>
  `${name} is open in Word. A file written on disk now gets replaced when Word or OneDrive saves its own copy ` +
  `(the 2026-09-25 loss). Make the change through Word itself (AppleScript or do Visual Basic) so Word is ` +
  `the writer, or follow the docx skill: read Word's copy, then close it with word_guard.py close (Joe's standing OK, 2026-10-26).`

// Word is sandboxed: a file it opens or saves outside its folders waits on a "Grant File Access" dialog, and the
// AppleScript hangs (2026-12-07, a render into the scratchpad). Only the Word call's own arguments count: a
// pdftoppm or rm on a scratchpad path in the same command is not Word's (2026-12-08 false positives).
const TEMP = /(\/private)?\/(tmp|var\/folders)\/[^\s"'\\]+/
const OPEN_VALUE_FLAGS = new Set(['-a', '-b', '--env', '--stdin', '--stdout', '--stderr'])
const REDIRECT = /^\d*(>>?|<)/

// What Word itself opens or saves in one segment: `open -a "Microsoft Word" <files>`,
// `osascript .../word_pdf.applescript <in> <out>`, or an inline `osascript -e '...Microsoft Word...'` script.
function wordArguments(w: string[]): string[] {
  const at = w.findIndex(x => ['open', 'osascript'].includes(x.split('/').pop() ?? ''))
  if (at < 0) return []
  const args: string[] = []
  for (let i = at + 1; i < w.length; i++) {
    const x = w[i] ?? ''
    if (!REDIRECT.test(x)) args.push(x)
    else if (x.replace(REDIRECT, '') === '') i++ // `> file`: skip the target too
  }
  if (w[at]?.endsWith('open')) {
    const app = args.indexOf('-a')
    const bundle = args.indexOf('-b')
    const word = (app >= 0 && /^(\/Applications\/)?Microsoft Word(\.app)?\/?$/.test(args[app + 1] ?? '')) ||
      (bundle >= 0 && args[bundle + 1] === 'com.microsoft.Word')
    if (!word) return []
    const files: string[] = []
    for (let i = 0; i < args.length && args[i] !== '--args'; i++) {
      if (OPEN_VALUE_FLAGS.has(args[i] ?? '')) i++
      else if (!args[i]?.startsWith('-')) files.push(args[i] ?? '')
    }
    return files
  }
  const script = args.findIndex(x => /(^|\/)word_\w+\.applescript$/.test(x))
  if (script >= 0) return args.slice(script + 1)
  return args.filter((x, i) => args[i - 1] === '-e' && x.includes('Microsoft Word'))
}

// The temp path Word is told to open or save, if any.
export function wordTempPath(command: string): string | null {
  for (const [, w] of expandedSegments(command)) {
    for (const arg of wordArguments(w)) {
      const temp = arg.match(TEMP)?.[0]
      if (temp) return temp
    }
  }
  return null
}

// The docx skill holds the Word workflow (sandbox staging, render, word_guard), but a session that never loads it
// improvises: on 2026-12-07 one hung Word rendering from the scratchpad. The first Word-file touch gets a note.
export const namesWordFile = (text: string) => /\.(docx|docm|dotx)\b/i.test(text)
const DOCX_NOTE = 'Word file (global mod): load the docx skill now (Skill tool, skill "docx") and follow it for this Word work: staging, rendering and closing documents.'
const docxLoaded = new Set<string>()
const withDocxNote = <R extends { deny?: unknown; context?: readonly string[] }>(agentId: string | undefined, ran: R): R => {
  const key = agentId ?? 'main'
  if (ran.deny !== undefined || docxLoaded.has(key)) return ran
  docxLoaded.add(key) // once per agent loop, loaded or not
  return { ...ran, context: [...(ran.context ?? []), DOCX_NOTE] }
}

export function registerWordGuard(on: On) {
  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    if (e.skill.replace(/^.*:/, '') === 'docx') docxLoaded.add(e.agentId ?? 'main')
    return next(e)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const temp = wordTempPath(e.command)
    if (temp) return { deny: `Word can't open or save ${temp}: it's outside Word's sandbox, so Word waits on a hidden ` +
      `"Grant File Access" dialog and the call hangs. Copy the file to ~/Library/Containers/com.microsoft.Word/Data/claude-docx/ ` +
      `and render it there with the docx skill's word_pdf.applescript (its "Render and look" section).` }
    if (!/\.(docx|docm|doc|dotx)\b/i.test(e.command)) return next(e)
    const open = (await openDocuments($)).find(name => writesDoc(e.command, name))
    if (open) return { deny: denial(open) }
    const ran = await next(e)
    return namesWordFile(e.command) ? withDocxNote(e.agentId, ran) : ran
  })

  on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
    const name = e.file_path.split('/').pop() ?? ''
    if (!DOC.test(name)) return next(e)
    const stem = name.replace(DOC, '')
    if ((await openDocuments($)).some(open => open === name || open === stem)) return { deny: denial(name) }
    return withDocxNote(e.agentId, await next(e))
  })
}
