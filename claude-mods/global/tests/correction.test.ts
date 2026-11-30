import { expect, test } from 'claude-code/testing'

import { CORRECTION } from '../hooks/correction'

test("Joe's real corrections trigger the note", async () => {
  // 7da46d05 (2026-11-28) and 74f8445b (2026-11-27), verbatim openings.
  expect(CORRECTION.test("No, your masks feel were correct. You've been doing that a lot recently.")).toBe(true)
  expect(CORRECTION.test("Wait, no, you overcorrected again. Why'd you delete everything?")).toBe(true)
  expect(CORRECTION.test('No, I said I wanted the signature in new to be in my text font.')).toBe(true)
  expect(CORRECTION.test("that's not what I meant, keep the header")).toBe(true)
  expect(CORRECTION.test("I didn't ask you to remove the footer")).toBe(true)
})

test('everyday prompts do not', async () => {
  expect(CORRECTION.test('now add the footer link')).toBe(false)
  expect(CORRECTION.test('notes from the board meeting')).toBe(false)
  expect(CORRECTION.test('nothing else, ship it')).toBe(false)
  expect(CORRECTION.test('2,3,4 - do those')).toBe(false)
})
