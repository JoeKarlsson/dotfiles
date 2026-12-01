import type { On } from 'claude-code'

import { isCodeFile } from './ponytail'

// ~/.claude/knowledge/excuse-comments.md: a comment like "For now, just report
// what we found" lets an unfinished feature pass review, and the next agent
// copies it (2026-11-30: a weekly update job did nothing behind "For now, just
// ensure the service is healthy" while its Healthchecks ping stayed green).
// Edits that ADD such a comment are denied; ones already in the file don't
// block unrelated edits.

// Built from a string so CodeQL doesn't take this one-line comment detector for an
// HTML sanitizer (js/bad-tag-filter wants it to match comments spanning lines).
// `{#` is a Jinja comment (HA custom_templates, Ansible .j2), which can follow code on the same line.
const COMMENT = new RegExp(String.raw`(?:(?:^|\s)(?:#|//|/\*|\*|<!--)|(?<!\$)\{#-?)\s?(.*)$`)
// An opener with no closer after it starts a block comment that runs to the closer. `/*` counts only
// at the start of a line, since `ls /*` is a glob; bash's `${#var}` is a length, not a Jinja comment.
const BLOCK_OPENERS: [RegExp, string][] = [
  [/^\s*\/\*(?!.*\*\/)/, '*/'],
  [/(?:^|\s)<!--(?!.*-->)/, '-->'],
  [/(?<!\$)\{#(?!.*#\})/, '#}'],
]
const EXCUSE =
  /\b(?:for now\b(?!-)|hacky?\b|kludge|stopgap|band-?aid|quick (?:fix|hack)|good enough|not (?:yet )?implemented|temporar(?:y|ily) (?:fix|workaround|hack|solution|measure|patch|disabl|skip|bypass|hard-?cod)|(?:will|we'll|to) (?:fix|enhance|implement|handle|clean up|improve)(?: (?:this|it|that))? later)/i
// Case-sensitive: "the todo list" is prose, "TODO" is a marker. A bare triple X is usually
// digits (vm-NNN-disk), so it only counts with a colon.
const MARKER = /\b(?:TODO|FIXME)\b|\bXXX:/
// "Placeholder .env, real one pushed by tofu" is a decision record; "Placeholder: need to implement" isn't.
const PLACEHOLDER = /\bplaceholder (?:implementation|logic|code|until)\b|^placeholder\b.*\b(?:need to|implement|later)\b/i
// A tracking issue or upstream link on the same line makes it a decision record.
// `TODO(#N)` is the rule's own notation for "an issue number goes here".
const TRACKED = /#(?:\d+|N)\b|https?:\/\//
// A phrase in quotes is being talked about (the rule's own docs), not used.
const QUOTED = /"[^"]*"|“[^”]*”|`[^`]*`/g

const WEB_OR_CONFIG = /\.(ya?ml|html|css|scss|jinja|j2)$/i
// The rule's own patterns, tests and per-repo copies have to name the phrases they ban.
const RULE_FILE = /(^|\/)(check-comments\.sh|excuse[-_]comments[^/]*|test_excuse_[^/]*)$/
export const checksFile = (path: string) =>
  !RULE_FILE.test(path) && (isCodeFile(path) || (WEB_OR_CONFIG.test(path) && !/\/node_modules\//.test(path)))

// Every line of a multi-line block comment (/* */, <!-- -->, Jinja {# #}) counts. A quote opened on one comment line and
// closed on the next is still a quote, so a phrase wrapped across lines stays quoted.
export function excuses(text: string): string[] {
  const found: string[] = []
  let quoteOpen = false
  let closer: string | undefined
  for (const line of text.split('\n')) {
    let raw: string
    if (closer) {
      raw = line.split(closer, 1)[0]!.trim()
      if (line.includes(closer)) closer = undefined
    } else {
      const match = line.match(COMMENT)?.[1]
      if (match === undefined) {
        quoteOpen = false
        continue
      }
      raw = match
      closer = BLOCK_OPENERS.find(([opener]) => opener.test(line))?.[1]
    }
    const carried: string = (quoteOpen ? '"' : '') + raw
    // A last `"` right after a letter or digit (27" monitor) is an inch mark or a closing quote.
    quoteOpen = (carried.match(/"/g)?.length ?? 0) % 2 === 1 && !/\w"[^"]*$/.test(carried)
    if (TRACKED.test(carried)) continue
    const comment = (carried + (quoteOpen ? '"' : '')).replace(QUOTED, '')
    if (EXCUSE.test(comment) || MARKER.test(comment) || PLACEHOLDER.test(comment)) found.push(line.trim())
  }
  return found
}

// Excuse lines in `after` that weren't already in `before`.
export const added = (before: string, after: string) => {
  const old = new Set(excuses(before))
  return excuses(after).filter(line => !old.has(line))
}

export const denial = (path: string, lines: string[]) =>
  `Excuse comment (global mod) in ${path}:\n${lines.map(l => `  ${l}`).join('\n')}\n` +
  'Finish the code instead, or open an issue and write TODO(#N) / the issue URL. ' +
  'A why-comment (trap, upstream bug, past incident) is fine if it says that without the excuse words. ' +
  'Standard: ~/.claude/knowledge/excuse-comments.md'

export function registerExcuseComments(on: On) {
  on('tool.call', { tool: ['Edit', 'Write'] }, async ($, e, next) => {
    const path = e.file_path
    if (!checksFile(path)) return next(e)
    let lines: string[]
    if (e.tool === 'Edit') {
      lines = added(e.old_string, e.new_string)
    } else {
      const before = (await $.fs.exists(path)) ? await $.fs.read(path) : ''
      lines = added(before, e.content)
    }
    return lines.length ? { deny: denial(path, lines) } : next(e)
  })
}
