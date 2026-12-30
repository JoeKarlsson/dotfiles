// Joe answers numbered asks in shorthand ("1y 2n 3y", "1 y / 2 -y"), and two sessions acted on the
// opposite: "2 -y" was read as a no (2026-12-10), and a "2n" was read as a yes, so he had to
// say no twice more (2026-12-28).
// Only the readings that went wrong get a note, a no and a dash right before the letter. Plain "1y 2y" passes.
// Called from session-notes.ts's one prompt.submit hook.

const ANSWER = /(?:^|[\s,;])(\d{1,2})(\s*[-.:)]\s*|\s+-?|)(yes|no|y|n)(?=[\s,;.!]|$)/gi

export function numberedAnswerNote(text: string): string | null {
  if (text.length > 300) return null
  const answers = [...text.matchAll(ANSWER)].map(m => ({
    item: m[1] ?? '',
    yes: /^y/i.test(m[3] ?? ''),
    dashed: /-$/.test(m[2] ?? ''),
  }))
  if (!answers.some(a => !a.yes || a.dashed)) return null
  return (
    `Joe's numbered answers (global mod) read: ${answers.map(a => `${a.item} ${a.yes ? 'yes' : 'NO'}`).join(', ')}. ` +
    "The numbers are the ones in your last reply. A no means leave that item as it is; a dash before the letter is punctuation, not a no."
  )
}
