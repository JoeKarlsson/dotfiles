# Astro dev and preview servers from an agent

Astro 7 detects an AI agent (the `am-i-vibing` package) and then starts `astro dev` and `astro preview` as detached background servers: the command prints JSON with the URL and PID and returns, and the server reparents to PID 1. Nothing in the session owns it, so ending the session doesn't stop it. It runs until someone stops it.

**Scope:** any Claude session that starts an Astro dev or preview server on Joe's Mac (joekarlsson.com, followspot-site, babel-strip-site, screencast-director-site, bechdel-test, rose-hobart, pearl-site). Not `astro build`, which exits on its own.

Since 2026-12-10 `~/.claude/settings.json` sets `ASTRO_DEV_BACKGROUND=0` and `ASTRO_PREVIEW_BACKGROUND=0`, so in Claude Code both stay in the foreground by default: start them with the Bash tool's `run_in_background` and stop that job when done. The detached mode below still applies in other agents and shells without those variables.


Pick one way to run it. Done when, before your final message, `npx astro dev status` and `npx astro preview status` in every root you started one in print "No dev server is running." / "No preview server is running.", or the background job you started has been stopped.

- **Detached (Astro's default for agents):** start with `npx astro dev` or `npx astro preview` from the project root, use the printed URL, and stop it when the task is done with `npx astro dev stop` or `npx astro preview stop`, run from the same root. `status` and `logs` subcommands work the same way. Stop tracks only the server in that root's `.astro/dev.json` or `.astro/preview.json` lock file, so each worktree needs its own stop.
- **Foreground:** `ASTRO_DEV_BACKGROUND=0 npx astro dev` or `ASTRO_PREVIEW_BACKGROUND=0 npx astro preview`, started with the Bash tool's `run_in_background`. The server is then the session's own background job; stop it with TaskStop or `kill <pid>`.

A server another session started is not yours to stop: list it for Joe with its PID, age and folder (`lsof -a -p <pid> -d cwd`). mac-health's `stale-dev-servers.py` flags any dev or preview server older than 12 hours.

Checked against Astro 7.4.14's CLI (`astro dev --help`, `dist/cli/dev/index.js`, `dist/cli/preview/index.js`, `dist/cli/server.js`). `--ignore-lock` also starts a foreground server, but `stop` and `status` can't see it.

**Why:** 2026-12-10, nine Astro servers left by finished sessions were still running, up to 64 hours old: two `astro dev` (joekarlsson.com via `npm run dev:url`, followspot-site) and seven `astro preview` for joekarlsson.com design reviews, four of them started in one worktree with the same `--port`.
