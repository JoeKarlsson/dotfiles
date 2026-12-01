import { expect, test } from 'claude-code/testing'

import { added, checksFile, excuses } from '../hooks/excuse-comments'

test('real excuse comments from the 2026-11-30 audit are caught', async () => {
  expect(excuses('    # For now, just ensure the service is healthy')).toHaveLength(1)
  expect(excuses('        # Placeholder: We need to implement proper API querying')).toHaveLength(1)
  expect(excuses('  // TODO: support other db')).toHaveLength(1)
  expect(excuses('x = 1  # quick hack until upstream ships')).toHaveLength(1)
  expect(excuses('/* will fix this later */')).toHaveLength(1)
  expect(excuses('# temporarily disabled, flaky')).toHaveLength(1)
})

test('decision records, prose and data are not excuses', async () => {
  expect(excuses('# TODO(#42): drop once the fleet is on trixie')).toEqual([])
  expect(excuses('// workaround for https://github.com/org/repo/issues/9')).toEqual([])
  expect(excuses('# written only when the todo list is fully drained')).toEqual([])
  expect(excuses('# Penalize hacks, betas, protos, translations')).toEqual([])
  expect(excuses('# write to a temporary file, then rename over the target')).toEqual([])
  expect(excuses('<input placeholder="Search">')).toEqual([])
  expect(excuses('// render a placeholder image while the poster loads')).toEqual([])
  expect(excuses('const label = "for now"')).toEqual([])
  expect(excuses('# (Pre-fix failures for now-valid certs are not actionable)')).toEqual([])
  expect(excuses('# NVIDIA driver versions are XXX.YY.ZZ')).toEqual([])
  expect(excuses('# Placeholder .env (real one pushed by push_config)')).toEqual([])
  expect(excuses('# Fails on excuse comments ("for now", "placeholder")')).toEqual([])
  expect(excuses('# open an issue and write TODO(#N) next to it')).toEqual([])
})

test('Jinja {# #} comments are read like any other comment', async () => {
  expect(excuses('{# TODO: handle the guest room #}')).toEqual(['{# TODO: handle the guest room #}'])
  expect(excuses('{{ x }} {#- for now, skip the patio -#}')).toHaveLength(1)
  expect(excuses('{# TODO(#12): handle the guest room #}')).toEqual([])
  expect(excuses('{{ states | count }}')).toEqual([])
})

test('every line inside a multi-line Jinja comment is a comment, and none after it', async () => {
  expect(excuses('{#\n  Room lookup.\n  TODO: handle the guest room\n#}')).toEqual(['TODO: handle the guest room'])
  expect(excuses('{# Room lookup.\n   Returns a list. #}\n{% set hacky = 1 %}')).toEqual([])
  expect(excuses('n=${#arr[@]}  # count them\necho hacky >&2')).toEqual([])
})

test('every line inside a multi-line /* */ or <!-- --> comment is a comment, and none after it', async () => {
  expect(excuses('/*\n  Card grid.\n  TODO: support dark mode\n*/')).toEqual(['TODO: support dark mode'])
  expect(excuses('<!--\n  Nav links.\n  TODO: add search\n-->')).toEqual(['TODO: add search'])
  expect(excuses('/* Header parser.\n   Returns a map. */\nconst label = hacky()')).toEqual([])
  expect(excuses('ls /*  # list the root\necho hacky >&2')).toEqual([])
})

test('a quote wrapped across comment lines stays quoted', async () => {
  expect(excuses('// a comment like "For now, just report\n// what we found" lets it pass')).toEqual([])
  expect(excuses('// like "report\n// it" and then, for now, skip')).toEqual(['// it" and then, for now, skip'])
  expect(excuses('# fits a 27" monitor\n# for now, skip it')).toEqual(['# for now, skip it'])
})

test('only newly added excuse lines count', async () => {
  const before = 'a()\n# For now, skip it\n'
  expect(added(before, before + 'b()\n')).toEqual([])
  expect(added(before, before + '# TODO: later\n')).toEqual(['# TODO: later'])
  expect(added('', '# good enough\n')).toEqual(['# good enough'])
})

test('code, config and web files are checked; docs and vendored code are not', async () => {
  expect(checksFile('/r/scripts/a.py')).toBe(true)
  expect(checksFile('/r/opentofu/services/x/provision.sh.tpl')).toBe(true)
  expect(checksFile('/r/.github/workflows/ci.yml')).toBe(true)
  expect(checksFile('/r/index.html')).toBe(true)
  expect(checksFile('/r/custom_templates/rooms.jinja')).toBe(true)
  expect(checksFile('/r/templates/motd.j2')).toBe(true)
  expect(checksFile('/r/README.md')).toBe(false)
  expect(checksFile('/r/node_modules/x/index.js')).toBe(false)
  expect(checksFile('/r/site/scripts/check-comments.sh')).toBe(false)
  expect(checksFile('/r/tests/excuse-comments.test.ts')).toBe(false)
})

test('an Edit that adds an excuse comment is denied before it runs', async ($, on) => {
  on('fs.exists', async () => ({ value: false }) as never)
  on('process.run', async () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }) as never)
  const result = (await $.tool.call({ tool: 'Edit', file_path: '/r/app.py', old_string: 'return []', new_string: '# For now, skip\nreturn []' } as never)) as { deny?: string }
  expect(result.deny).toContain('excuse-comments.md')
})
