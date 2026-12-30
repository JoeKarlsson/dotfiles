import { expect, test } from 'claude-code/testing'

import { numberedAnswerNote } from '../hooks/numbered-answers'

test('a no or a dashed yes in a numbered answer is spelled out', async () => {
  expect(numberedAnswerNote('1y 2n 3y')).toContain('read: 1 yes, 2 NO, 3 yes.')
  expect(numberedAnswerNote('1 y\n2 -y')).toContain('read: 1 yes, 2 yes.')
  expect(numberedAnswerNote('2n')).toContain('read: 2 NO.')
  expect(numberedAnswerNote('1n, 2y, 3y Yes, I wrote all those myself')).toContain('read: 1 NO, 2 yes, 3 yes.')
})

test('plain yeses, other prompts and long text get no note', async () => {
  for (const t of ['1y 2y 3y', '1b, 2y, 3a, 4y,', '1 - y\n2 - y', 'make the 2 new pages', 'there are 3 no-op rules', `1n ${'x'.repeat(300)}`]) {
    expect(numberedAnswerNote(t)).toBe(null)
  }
})
