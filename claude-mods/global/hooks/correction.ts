// Joe's corrections kept getting overcorrected: he narrowed one thing and Claude undid
// or stopped everything else ("Again, you massively overcorrected", screencast-director
// 74f8445b, 2026-11-27; "Wait, no, you overcorrected again. Why'd you delete everything?",
// claude-skills 7da46d05, 2026-11-28). Two feedback memories said so and didn't hold, so a
// prompt that opens with a correction gets this note. Called from session-notes.ts's one
// prompt.submit hook, for each prompt Joe types.

export const CORRECTION = /^\s*(no[,.!]|nope\b|wait,? no\b|that'?s not\b|not what i\b|i didn'?t (ask|say|want)\b)/i

export const correctionNote =
  "Joe's prompt opens with a correction (global mod). Change only what he named here; keep everything " +
  "else he approved, and don't undo, delete or stop other work unless he says to."
