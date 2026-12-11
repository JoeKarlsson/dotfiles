---
type: Concept
description: "Read before writing or auditing code comments in any repo, or running /delete-comment: the four comment categories (tautology, stale, excuse, decision record) and what to do with each, the banned excuse phrases the hook and linters catch, why decision records stay next to the code instead of moving to an ADR, how each repo enforces it (native lint rule plus a ratchet), and the uncommented shortcuts a comment grep misses"
---
# Excuse comments

A comment like `# For now, just report what we found` lets a half-built feature pass review, and the next agent copies the pattern. A comment audit on claude-skills (2026-11-30) found a weekly job that updated nothing behind `# For now, just ensure the service is healthy` while its Healthchecks ping stayed green. The worst shortcuts had no comment at all (a readiness loop that never failed), so an audit reads the code too, not just the comments.

## The four categories

| Category | What it is | Action |
|---|---|---|
| Tautology | Repeats what the next line already says (`# Wait for the service`, `# Install deps`) | Delete |
| Stale | Points at code, hosts, versions or steps that no longer exist | Delete, or correct it if the fact still matters |
| Excuse | Admits the code is unfinished or wrong (`for now`, `placeholder`, `TODO` with no issue, `we'll enhance this later`) | Finish the code. If it is too big for this change, open an issue and leave `TODO(#123)` or the issue URL |
| Decision record | The why the code cannot show: a trap, an upstream bug, a past incident, a non-obvious constraint | Keep, one line where possible, next to the code it guards |

Decision records stay as comments. An ADR far from the line is how the next agent deletes the guard. Joe's rule is "comment only the why, in one line". Comments aren't banned, only the excuses.

Section banners (`#####` / `# Docker` blocks in long shell scripts) are tautologies by definition, but leave a repo's consistent banner style alone. Churning them buys nothing.

## Banned excuse phrases

Caught in comments by the global `excuse-comments` hook and by each repo's linter:

`for now`, `hack` / `hacky`, `kludge`, `stopgap`, `band-aid`, `quick fix`, `quick hack`, `good enough`, `not (yet) implemented`, `temporary` / `temporarily` + fix, workaround, hack, solution, measure, patch, disable, skip, bypass or hard-code, `placeholder implementation/logic/code/until`, a comment that opens with `Placeholder` and says it needs work (`need to`, `implement`, `later`), `will/to (fix|enhance|implement|handle|clean up|improve) (this) later`, and the case-sensitive markers `TODO`, `FIXME` and `XXX:` (with the colon; a bare triple X is usually digits like `vm-NNN-disk`).

Allowed when the same line links the tracking issue or upstream bug: `TODO(#42)`, `TODO: https://github.com/...`. Prose and data are not excuses: "the todo list", "Penalize hacks", "write to a temporary file", "a placeholder image", a `placeholder=` attribute, "Placeholder .env, the real one is pushed by tofu", and a phrase in double quotes or backticks (a comment talking about the rule). A bare "workaround" isn't banned (it often names a platform limit, which is a decision record), but link the upstream bug when there is one.

The hook is `~/dotfiles/claude-mods/global/hooks/excuse-comments.ts`; claude-skills' pre-commit (`.githooks/excuse-comments.py`) uses the same patterns, so change both together. It checks code, YAML, HTML and CSS files and denies an Edit or Write that adds a new excuse line. Lines already in the file don't block other edits.

## Shortcuts with no comment

Look for these in the same pass. The `silent-failure-hunter` agent covers them in depth:

- A wait or retry loop that falls through without failing after its last try
- `|| true`, `2>/dev/null`, `except: pass`, `.catch(() => {})` on a step whose failure matters
- A health check or metric hard-coded to "up" or "ok"
- A dispatcher (`case` on hostname, a feature switch) whose branches no longer match any real target, so every run does nothing and reports success
- Secrets rendered into world-readable files

## Enforcement per repo

Use the linter the repo already runs. Don't add a linter just for this.

- **ESLint (JS/TS):** core rule `no-warning-comments` with `terms` set to the phrases above and `location: "anywhere"`, at `error`. Ratchet existing hits with ESLint bulk suppressions (`eslint --suppress-rule no-warning-comments`, which writes `eslint-suppressions.json`; `--prune-suppressions` shrinks it as hits are fixed). The rule has no allow pattern, so it flags `TODO(#42)` too: in an ESLint repo, link the issue without a trigger word (`// Left for #42: ...`). Phrase rules like `will ... later` aren't expressible as terms.
- **Ruff (Python):** enable `FIX` (FIX001 to FIX004: FIXME, TODO, XXX, HACK). Ruff has no phrase rule, so a repo with a pre-commit or CI shell step also greps for the phrases.
- **SwiftLint:** `custom_rules` with a regex for the phrases, matching comments only, severity error.
- **No linter (shell, HTML, small repos):** clean every hit and rely on the global hook. Add a grep step only if the repo already has CI or pre-commit.
- **Ratchet:** if hits remain after a sweep, commit a baseline of the remaining ones and fail only on new ones. A later run deletes baseline lines as they get fixed. The baseline never grows.

## Repeat the audit

`/delete-comment [path]` runs this audit on a repo or folder: categorize, act, then report the counts and any issues filed.

`/health-check` runs the `excuse-audit` skill (claude-skills, `.claude/skills/excuse-audit/`) weekly, on the Mac only. It scans claude-skills, cdata-skills and every non-archived JoeKarlsson repo, private ones included, for excuse comments, swallowed errors (`except: pass`, empty JS catches, shell `|| true`, Swift `try?` on a write, each with no reason on the line) and lint suppressions with no reason (`eslint-disable` without `-- why`, bare `@ts-ignore`, `noqa`, `type: ignore`, `shellcheck disable`). A swallow is broad when it catches more than a missing file or a finished process; those come first, since corrupt data takes the same quiet fallback as no data (2026-12-11: all four real bugs in 41 hits were broad). It writes `excuse-audit-<date>.md/.json` to the health-check reports and numbers only what's NEW since last week. Picked numbers get `/delete-comment`.
