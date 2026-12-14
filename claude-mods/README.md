# Claude Code mods

`global/` is the one mod that applies in every repo, on every machine. Mods tied
to one repo live in that repo instead (the homelab mod is
`.claude/mods/homelab` in the homelab repo: `~/claude` on the laptop, `~/claude-skills` on the work Mac). New global behaviour goes in `global/`
as another `hooks/<feature>.ts` registered from `hooks/register.ts`, so the list
of mod folders in settings never changes.

| Feature | File | What it does |
|---------|------|--------------|
| GitHub watch | `gh-watch.ts` | Refuses `gh run watch` polling faster than every 30 s (its default is 3 s): watchers in several sessions used up the account's API limit, and every gh call then failed with 403 (2026-12-03) |
| Parallel sessions | `parallel-sessions.ts` | While another live session is in a repo's main checkout (or edited it in the last 30 minutes): refuses edits there, by Edit/Write or by a shell command that changes files (gitignored files exempt), every `git commit`, and builds and test runs that write `dist/` or test output. Also refuses a push from a worktree that carries commits sitting unpushed on the main checkout's branch (another session's held work) |
| Shell traps | `shell-traps.ts` | Refuses `pgrep -f`/`pkill -f` with a pattern that has no bracketed character (it also matches the shell running it, so a wait loop never ends and pkill kills its own shell), and a script that reads `/dev/urandom` through `head` under `set -o pipefail` (the reader dies of SIGPIPE and `set -e` ends the script without a word). Both cost a round on 2026-12-05 |
| Secret backup | `secret-backup.ts` | Refuses writing a script that makes a password, token or key (`openssl rand`, `ssh-keygen`, `secrets.token_*`, `wg genkey`...) without handing it to `op-save-secret` (`~/.local/bin`: stdin or `--file` into 1Password, vault Personal, archiving the old copy on a re-key) or saying why with a `no-1password: <reason>` comment, and a bare `ssh-keygen` that makes a key. Joe, 2026-12-05: every new password or SSH key gets saved in 1Password |
| Claude Duet status | `duet-status.ts` | When a main-loop turn that changed something ends, appends the reply's first line (time, machine, repo) to today's file in `My Drive/Claude Code status` of the synced Google Drive (on the CData Mac, `Claude Code status` in OneDrive), CData repos included, so Joe's personal-account Claude can see what's done before it briefs him. Machines without that folder skip it |
| Pytest workers | `pytest-workers.ts` | While another live session runs on the machine, refuses a pytest run that would start more than 6 xdist workers, from `-n` or the repo's `addopts` (one memory-hungry test on all 18 cores filled swap and froze every session, 2026-12-01) |
| Push then remove | `push-then-remove.ts` | Refuses a command that both runs `git push` and `git worktree remove`: a rejected push (another session pushed first) still let the removal run, because the push was piped into `grep` and the `&&` saw grep's exit status (2026-10-05, 2026-12-03). Push, read `HEAD -> main`, then remove in a separate call |
| Plumbing commit | `plumbing-commit.ts` | Refuses `git commit-tree` and setting `GIT_INDEX_FILE` (`env -u`/`unset` pass): a commit built that way skips the pre-commit hooks (2026-12-04, a worktree subagent pushed one to main after worktree isolation refused `git worktree add`). Points to `git switch -c <branch> origin/main` + `git commit` |
| Commit format | `commit-format.ts` | Refuses `git commit -m` unless the subject is `feat:`/`fix:`/`chore:` plus an uppercase summary (git's own Merge/Revert subjects pass) |
| PR screenshots | `pr-screenshots.ts` | After `gh pr create` or `az repos pr create` succeeds (on the command line or inside a `.sh` script it runs), tells the session to post labeled before and after screenshots of every visible change on the PR and open it in Firefox. Joe, 2026-12-10: "all PRs moving forward, I want to include images of what it looked like before and after" |
| Unpushed work | `unpushed.ts` | Status line and a line under each answer when commits aren't pushed; "remove it" for a worktree whose work is all on the remote; a macOS notification if a session ends with commits unpushed |
| Global CLAUDE.md guard | `claude-md-guard.ts` | Refuses an Edit or Write that makes the global CLAUDE.md longer (`~/.claude/CLAUDE.md` or its chezmoi source), and shell writes to it, whose size it can't check. Trimming with Edit passes. Joe, 2026-12-03: keep it "as small as humanly possible to reduce token usage"; rules that matter sometimes go in a hook, skill, knowledge file or memory |
| No scheduled jobs | `no-scheduled-jobs.ts` | On the work Mac only (chezmoi `machine = "work"`): refuses starting a launchd job (`launchctl bootstrap/load/kickstart`, a plist written into `Library/LaunchAgents` or `LaunchDaemons`), changing the crontab, `brew services start` and `nohup`/`disown`/`setsid`. Removing or inspecting jobs, installing programs and commands sent over ssh pass. Joe, 2026-12-03, after a session installed a launchd backup job: "adding scheduled tasks on the computer is not a reliable way" to run background processes |
| Delete guard | `delete-guard.ts` | Refuses `git rm` or `rm` of a script or hook in a repo (`.sh/.py/.ts/.js/.tpl`, `bin/` and `hooks/` files) unless the command ends with a `# delete-ok: <reason>` comment (the session's own change made it dead, or Joe said yes). Scratch, `/tmp` and `node_modules` paths pass. 2026-12-06: a session deleted Joe's secrets backup script because he "wasn't running it"; he ran it twice that night |
| Keystroke guard | `keystroke-guard.ts` | Refuses commands that send System Events `keystroke`/`key code` (they type into whatever app is frontmost); AX actions and menu clicks pass |
| Word guard | `word-guard.ts` | Refuses writing a `.docx` (Write/Edit, `cp`, `pack.py`, `pandoc -o`, redirects) while Word has a document of that name open; reads pass, and `timeout`/`nice` wrappers are looked past. Also refuses pointing Word at a file in `/tmp` or `/var/folders` (outside its sandbox, the call hangs on a hidden Grant File Access dialog, 2026-12-07). The first `.docx` command or edit in a session that hasn't loaded the docx skill gets a note to load it |
| Sensitive shell | `sensitive-shell.ts` | Refuses reading a `.env` file with Read; asks before `cat`/`curl`/`base64`/`cp` on one; asks before `tofu apply`/`destroy`/`import`/`state` outside the homelab repo (from the joekarlsson.com security audit: sessions that read web content shouldn't change infrastructure or reach secrets unasked). `ssh`, `scp` and `rsync` run without asking (Joe, 2026-11-13) |
| Private sync | `private-sync.ts` | At session end, runs its `fix-skill-links.sh`, then commits and pushes `~/Documents/dev/joe/claude-private` (the private repo `~/.claude/skills` and the memory folders link into) in a background shell; the next session start toasts if that sync failed |
| Lint config | `lint-config.ts` | Asks Joe before an edit to an existing linter/formatter config or ignore file (eslint, prettier, biome, ruff, vale, pre-commit, markdownlint...), so a failing check gets the code fixed instead of the rule loosened; refused when no one answers |
| Blog checks | `blog-check.ts` | After each write to a blog post (joekarlsson.com blog and newsletter, CData `drafts/`), tells the model what Vale, the humanizer's `ai_tells.py` and the banned-phrase check (em dash, "That's real information") found. `/blog-check <post>` lists everything and starts the full review: humanizer, the repo's voice guide, its review command |

The status line shows only when there's something to act on.

**Guards fail open.** A hook that throws is skipped, so a bug lets a call through
instead of blocking every call. Don't remove a classic hook that a mod overlaps.

**Loading.** `CLAUDE_CODE_PLUGIN_DIRS` in `home/dot_claude/private_settings.json.tmpl` (Macs)
lists the mod folders, `:`-separated, one homelab path per machine (work Mac `~/claude-skills`, personal Mac `~/claude`;
on the work Mac `~/claude` is a symlink to it, and listing both loads the mod twice). Windows sets it in
`home/.chezmoitemplates/claude-settings-windows.json`, `;`-separated: there `:`
is read as part of one path and neither mod loads. claude-dev gets it from the same template,
with its own paths. A folder that doesn't exist on a machine is skipped silently.
Saving a file in a listed folder is meant to hot-reload the mod in running sessions, but don't count on it: on
2026-12-02 a session kept running a hook's old code after saves made with the Edit tool and after `touch`, picked
up one script write, then dropped a later Edit again; a second session missed the script write entirely. New
sessions always load the current code. To check a hook change live, start one (`claude -p "…" --allowedTools Bash`)
and run the command the hook should refuse.

**Why outside `home/`.** chezmoi's symlink mode would make every file here a
symlink, and the plugin loader refuses symlinked hook files. Sessions load these
folders straight from this checkout instead, so a `git pull` is the whole deploy.

**Checking a mod.** `claude plugin validate <folder>` and `claude plugin test <folder>`
(the pre-commit hook runs the tests when a mod's files are staged), plus
`tsc -p <folder>` once a session has loaded it (it writes the types into
`.claude-plugin/types/`, which is gitignored; `.worktreeinclude` copies them into new worktrees).
The engine's load and test-kit rules that cost failed rounds: [mod-hooks.md](../home/dot_claude/knowledge/mod-hooks.md).
