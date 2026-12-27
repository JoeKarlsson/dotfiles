import { expect, test } from 'claude-code/testing'

import { rawPrint } from '../hooks/print-guard'

test('printing around the print skill is refused', async () => {
  expect(rawPrint('lp a.pdf')).toBe('lp')
  expect(rawPrint('cd /x && /usr/bin/lp -d Brother -o sides=one-sided a.pdf')).toBe('lp')
  expect(rawPrint('id=$(lp a.pdf); echo $id')).toBe('lp')
  expect(rawPrint('lpr a.pdf')).toBe('lpr')
  expect(rawPrint('printmd notes.md')).toBe('printmd')
})

test('the skill, printer reads, PDFs and diagnosis pass', async () => {
  expect(rawPrint('~/.claude/skills/print/print.sh a.pdf')).toBe(null)
  expect(rawPrint('lpstat -o; lpoptions -p Brother -l')).toBe(null)
  expect(rawPrint('printmd -o out.pdf notes.md')).toBe(null)
  expect(rawPrint('cupsctl --debug-logging && lp a.pdf')).toBe(null)
  expect(rawPrint('grep -n "lp " file; echo lp')).toBe(null)
})
