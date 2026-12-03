# Waiting on GitHub Actions runs

Every Claude session on Joe's Mac shares one GitHub API quota: 5,000 core calls an hour for his account. `gh run watch`, `gh run list` and `gh api` all spend it. When it runs out, every `gh` call answers `HTTP 403: API rate limit exceeded`, which a watcher script reports as a failed run.

**Scope:** waiting for a CI run, deploy or workflow_dispatch run to finish from a Claude session. Not reading logs once or one-off `gh` calls.

- Wait with one `gh run watch <id> --interval 60` at a time, or a single check after the run's usual length (read it from a recent run's `run_started_at` and `updated_at`). Don't poll several runs in a loop. The global mod's `gh-watch.ts` refuses a `gh run watch` under `--interval 30`.
- A `gh` 403 that says "rate limit" is not a failed run. Run `gh api rate_limit -q '.resources.core'` to get the reset time, schedule one check just after it, and tell Joe the runs are unconfirmed until then.

**Why:** 2026-12-03 in bechdel-test, a watcher on three runs hit the limit a minute in, because other sessions had already spent the quota. It reported all three as failed while the runs themselves were still going.
