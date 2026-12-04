---
type: Concept
description: "Read before writing or testing a hook in a Claude Code mod (~/dotfiles/claude-mods/global, the homelab mod): the engine's load rules and test-kit rules that each cost a failed round on 2026-12-04"
---
# Writing and testing mod hooks

The mod's README (`~/dotfiles/claude-mods/README.md`) says where a feature goes and how to check it. These are the rules the engine enforces that you only learn from a failed load or test. The handoff hook (`hooks/handoff-compact.ts`) hit all four in one session.

- **One unmatched hook per event per mod.** A second `on('session.compact', …)` or `on('tool.call', …)` with no matcher fails the whole module load ("registered twice without a matcher"), and every test fails with it. `register.ts` owns the one unmatched hook for such events and calls each feature's exported function; add yours there.
- **`$` goes only to a function defined at the top level of a file** (a function declaration or a `const` bound to one, in this file or imported). A closure returned by a factory fails the load ("$ is passed to …, which is not a function declared at the top of this file"). Keep per-session state in a module variable with an exported reset, called from `register`.
- **Test stand-ins for a call on `$` answer `{ value: … }`.** `on('session.usage', async () => ({ value: usage }))`, like `session.cwd`. A bare object is skipped ("returned neither { value } nor { deny }"). A stand-in for an event the plugin raises (`session.compact`) returns the event's own result, and every hook takes `($, e, next)`: `async e =>` gets `$` as `e`.
- **Register every stand-in before the test's first `$` call.** `on(…)` after it throws. Each `$` call a hook makes needs a stand-in in every test that reaches it. A hook that reads `$.session.usage()` on every tool call breaks other features' tests unless its failure is caught (`toastFailure` in `failure.ts`) rather than skipping the shared hook.

`claude plugin test <mod folder>` runs the tests. `tsc -p <mod folder>` needs the gitignored `.claude-plugin/types/`, which `.worktreeinclude` copies into a new worktree.
