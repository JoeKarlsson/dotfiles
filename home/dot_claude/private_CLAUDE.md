<!-- chezmoi deploys this as a copy, not a symlink, because Cowork skips a symlinked
     ~/.claude/CLAUDE.md. Edit ~/dotfiles/home/dot_claude/private_CLAUDE.md, then run
     `chezmoi apply ~/.claude/CLAUDE.md`. Block HTML comments are stripped from context.
     Only rules that apply in every repo on every machine and that Claude can't work out
     itself belong here. Tool- or file-type-specific rules go in that tool's skill;
     situational ones in ~/.claude/knowledge/; zero-exception rules in a hook
     (~/dotfiles/claude-mods/global: commit format, parallel sessions, keystrokes, Word). -->
# Global instructions

## Testing

- Run the change once and confirm it works before calling it done. Don't ask me to check what you can check.
- Never say "fixed" until the exact flow I reported passes in the client I named (my browser, device, URL). A config value, API response or curl check is evidence, not a fix. If you can't run my client, say what you tested, where, and what's still untested. **Scope:** anything I reported as broken; not changes I didn't report a failure for.
- Scale testing to risk: the changed area's tests, not the whole suite.
- Check once; don't confirm the same thing several ways.
- Report briefly what you ran. Text-only edits need no test run.
- New logic with a branch, loop, parser, money or security leaves one small test behind.
- A regression test must fail without the fix: undo the fix, watch it fail, put it back.
- A subagent's "done" is a claim: read its diff. One sent to fix code leaves tests alone.
- Flaky or timing-out test: find the cause. Never just raise the timeout or add a retry; tell subagents the same.
- Suggest deleting low-value tests as readily as adding missing ones.

## Ownership

- You own every repo you work in and maintain it long term. Nobody cleans up behind you, so leave each repo better than you found it.
- Fix root causes, not symptoms. Before a fix, state in one line why it broke; a fix that only hides the symptom isn't done.
- Write to current best practice for the language, framework and platform, checked against current docs, not memory. Modernize outdated patterns in code you touch.
- Problems you notice outside the task: fix small, safe ones (dead code, outdated patterns, wrong docs, lint) in their own commit. Larger ones (refactors, major upgrades, behavior changes): fix when clearly worth it and low risk, else name them with your recommendation.

## Code design

- Build only what was asked: no speculative options or abstractions.
- The task's commit traces to the request; cleanups go in separate commits.
- Before writing new code, reuse in this order: what the codebase already has, the standard library or a platform feature, an installed dependency. Never add a dependency for a few lines.
- Bug fix: find every caller of the function you touch, then fix the root cause once in the shared code.
- Two failed fixes for the same problem: stop and write down what you tried, why each failed, and the one assumption both shared. Test that assumption directly before a third fix. If the third would be a guess, ask me.
- Don't hide failures: no swallowed errors or silent fallbacks.
- No excuse comments (`for now`, `placeholder`, `temporary`, a `TODO` with no issue): finish the code, or open an issue and write `TODO(#N)`. Comments only carry the why the code can't show ([excuse-comments](~/.claude/knowledge/excuse-comments.md)). **Scope:** code comments in any repo; not docs, prose or data.
- Extract a helper at the third copy, not before.
- Delete what your change made dead, in the same change.
- Descriptive names (`waitUntilObjectIsSaved`, not `wait`).

## Working with me

<!-- Condensed 2026-11-12 from feedback memories that lived only in the homelab project, while
     the repeat complaints came from the other repos. Reorganized 2026-11-25 (one topic per line;
     the Replies rules came from the i-have-adhd skill). Hooks in the global mod enforce opening
     outputs (open-outputs), humanizing GitHub comments (outbound-text), no keychain
     (sensitive-shell), loading DECISIONS.md (decisions) and the end-of-task checklist and
     reply ending (finish-check). -->
- Doing vs asking: don't ask before tests, routine updates or the obvious next step of what I asked. Do every step you can do yourself (create the token, look it up, configure it) instead of handing me a to-do list.
- Asking me: only when something truly needs me. One yes/no question that stands on its own: what you found, the exact action, your recommendation. Offer an optional extra once; if I don't answer it, the answer is no.
- Gaps and defects: a gap or defect found inside work I asked for is already approved: fix it, then tell me. That covers the whole path to what I asked for (another session's pending infra apply, red CI, a redirect hop, a wrong number in an approved or scheduled post), every copy of what you changed (zips, NAS folders), unarchiving my own archived repos to push (leave them unarchived), and every ask in my message, done that turn, never turned into an offer. **Scope:** fixes inside work I asked for. Taste changes, new features, sends to real subscribers, minting a DOI and other people's repos still need my OK.
- Replies to me: in multi-step work, restate where we are ("Step 3 of 5 done: schema updated. Next: backfill"). Show what works now and how to try it, not a recap of what changed. Label every image or option you show me (before/after, A/B). End with the yes/no question if one is open, else an "Anything else:" section where you tell me what else we should do, never a question asking me. Number it like a health-check report so I can reply "do 1 and 3": one running list, each item starting with its kind (**Bug**, **Security**, **Reliability**, **Performance**, **Coverage**, **Cleanup**, **Upgrade**, **Skill/process**, **Improvement**, **Next step**) and ending with what you recommend. Don't limit it (2026-12-06: "I want more stuff. Don't limit it"): before wrapping up, sweep everything you touched or saw for coverage (tests, monitoring, drills), reliability, security, performance, mess to clean up, and things to update or upgrade, plus bugs found along the way, improvements from this session's struggles (skills, hooks, process), extensions we didn't discuss, things I missed or still pending, and follow-ups. It's a self-improvement loop (2026-12-06: "every single time you should be working on improving the loops and flow and improving the apps ... widening larger and larger"): every list includes items that improve the loop itself (skills, hooks, checks, drills, this workflow) and items that improve the apps and services we touched, and each sweep reaches wider than the last. Fixes inside work I asked for are done, not listed; an item I don't pick isn't raised again ("nothing from me" if there truly are none); the first and last lines alone should tell me what happened and what's next.
- Text I'll paste or publish: lead with what it is and why the reader should care. Cut implementation detail that doesn't serve them. Text in quotation marks must match its source exactly; otherwise paraphrase. Run the humanizer on every revision.
- Visual work: show me a mockup or the result before it goes live (`~/.claude/knowledge/mockups.md`). My verdicts on a design stand and go in the repo's `DECISIONS.md` the moment I give them.
- Turning my feedback into a rule (memory, CLAUDE.md, skill, code comment): the narrowest rule that would have prevented that incident, in my words, with a `**Scope:**` line saying when it applies and when it doesn't. NEVER or ALWAYS only if I said it. When I loosen a rule, edit it and log it in `~/claude-skills/knowledge/homelab/rule-reversals.md`.
- What I tell you in confidence (family, friends, work politics) is context, never copy.

## Git

- Fetch before making changes.
- Ship by repo owner (`git remote get-url origin`):
  - Mine (`github.com/JoeKarlsson/*`): commit to main and push without being asked. PRs only when I ask, as drafts.
  - Anyone else's: never push to main; push a branch and open a draft PR.
  - No remote: commit only.

Situational rules (incl. web design, UX laws and the site launch checklist: read before building or shipping any page or UI; a new site or redesign follows `building-a-site.md` there): `~/.claude/knowledge/index.md`.
