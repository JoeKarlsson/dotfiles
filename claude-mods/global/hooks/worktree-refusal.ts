import type { On } from 'claude-code'

// Context audit 2026-11-25: worktree subagents re-ran the same refused write 13 to 17 times
// (joekarlsson.com agent-a63979ad: 17). The refusal never changes on retry, so the first one
// gets told what works instead. A week of transcripts (to 2026-12-04: 464 refusals in 66 sessions,
// one session 78 retries of one loop) showed a generic "run plain commands" didn't land, so each
// refusal reason gets the specific way around it.

// The check is Claude Code's own (not this mod), so no hook can let these through; the note names the route that works.
// "This agent" is what a subagent gets; the reason runs to ". Refusing", since paths in it hold dots (.claude).
const REFUSAL = /This (?:session|agent) is isolated in the worktree (\S+?), but (?:this command|its working directory)([\s\S]*?)(?:\. Refusing|$)/
// Matched in order against the refusal's reason; the first hit wins.
const WAYS: [RegExp, string][] = [
  [/gives worktree add a path in the shared checkout/, 'A new worktree goes in a scratch directory (`git worktree add -b <branch> <scratchpad path> origin/main`), or start over inside your own: `git switch -c <branch> origin/main`. Then plain `git commit` and `git push origin HEAD:main`.'],
  // 2026-12-06: a hook test's `git init` set core.bare=true on claude-skills; Joe's own `!` fix was refused too.
  [/configuration the shared checkout reads/, 'Not even Joe\'s `!` command can change it, since it runs in this session. Give Joe the exact command to run in a terminal outside Claude Code (for a test that set core.bare=true: `git -C <main checkout> config core.bare false`), and say what changed it.'],
  [/user's own checkout|which can change|in every checkout/, 'Leave it to the parent session: put the exact command (e.g. `git worktree remove <path>`, `git branch -D <branch>`) in your report and it runs it. Never route around it with `git commit-tree` or a custom GIT_INDEX_FILE: that skips the pre-commit hooks.'],
  // The last sentence, 2026-12-07: a `cd` into the main checkout stuck, then every command, a `cd` back included, was refused.
  [/shared checkout|different worktree/,'The main checkout and every sibling worktree under .claude/worktrees count as the shared checkout. Read them through your own worktree: it shares every ref, so `git worktree list` (which branch each is on), `git log <branch>`, `git diff origin/main...<branch>`, `git show <sha>:<path>` and `git branch -r --contains <sha>` work from here. A session (not a subagent) can also run `git worktree remove <path>` and `git branch -D <branch>` from here, and git refuses the removal if that worktree has uncommitted changes. If even a plain `cd` back is refused, the shell itself sits in the shared checkout: call the EnterWorktree tool with `path` set to your own worktree.'],
  [/computed at runtime|-c <runtime|sets HOME|through source/, 'Spell every path out literally: no $VAR, ~, $(…) or eval around the git command.'],
  [/names git|naming git/, 'Run each git command as its own Bash call with literal paths and nothing around it (no $VAR, $(…), loops or pipes). If the command only mentions git in text or a path, put it in a script file instead.'],
  [/too complex/, 'Write the script to a file with the Write tool (the session scratchpad works) and run it as one plain call, like `python3 -I <file> <args>` or `bash <file>`; a heredoc, loop or $(…) inline is what gets refused.'],
]

// Sent with a worktree session's first git command (session-notes.ts), so the next try is a script:
// a session on 2026-12-07 still paid three refusals, one per new inline loop, before each script.
export const worktreeScriptNote =
  'Worktree session (global mod): a Bash call that wraps git in a loop, pipe, $(…), $VAR or heredoc is refused here, ' +
  'and so is `cd` into another repo before git, or writing a file with `cat >> file <<EOF`. ' +
  'Run each git command alone with literal paths (`git -C <path>` for another repo); edit files with Write/Edit; ' +
  'write anything bigger to a script file in the scratchpad and run `bash <file>`.'

export function inWorktree(cwd: string): boolean {
  return /\/\.claude\/worktrees\/[^/]+/.test(cwd)
}

export function worktreeRefusalNote(errorText: string): string | null {
  const m = REFUSAL.exec(errorText)
  if (!m) return null
  const way = WAYS.find(([reason]) => reason.test(m[2] ?? ''))?.[1] ??
    `Run plain, single commands inside ${m[1]}, and write files there with the Write tool.`
  return `Worktree isolation (global mod): retrying this exact call is refused every time. ${way}`
}

export function registerWorktreeRefusal(on: On) {
  on('tool.call', { tool: /^(Bash|Write|Edit)$/ }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined) return ran
    const note = ran.isError ? worktreeRefusalNote(ran.text ?? '') : null
    return note ? { ...ran, context: [...(ran.context ?? []), note] } : ran
  })
}
