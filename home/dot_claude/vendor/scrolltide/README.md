# Scrolltide scroll patterns (vendored)

From [scrolltide/ai-studio-skill](https://github.com/scrolltide/ai-studio-skill) at commit
`c8f31ea93ee21ffc1531f7acdcc9a76d9775f062` (2026-12-16), MIT (see `LICENSE`). Only the MIT parts are
here: five patterns and the checkpoint script. The library builds, the house style and the skill
itself were left out; the house style breaks the AI-slop bans and the builds aren't redistributable.

- `scripts/scrollshot.mjs`: screenshots at scroll checkpoints on desktop and phone, flags
  checkpoints identical to the one before (a pinned stage that stopped moving), plus a
  `--reduced` pass. Needs Playwright from the project (`npm i -D playwright`) or globally.
- `patterns/engine.md`: one `requestAnimationFrame` loop, pinned stages, beats as scroll windows.
- `patterns/drawn.md`: a path that draws itself, with a rider and a counter.
- `patterns/reel.md`: a section that scrolls sideways past 3-6 items.
- `patterns/layers.md`: depth from one render cut into layers.
- `patterns/type.md`: a wordmark fitted to the width by measurement, live readouts, a nav that
  reads over changing backgrounds. Its "serif word" section is banned (#3); skip it.

How and when to use them: `~/.claude/knowledge/web-motion.md`, "Scroll-driven stages".
Refresh by hand: clone the repo, diff these files against it, copy what changed, update the commit above.
