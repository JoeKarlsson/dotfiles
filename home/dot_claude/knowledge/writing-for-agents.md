---
type: Concept
description: "Read before writing or editing anything an agent reads (a skill, a CLAUDE.md, an agent, a slash command, a knowledge concept, a memory, a hook's note): trigger-first pointers wired to a hook, context vs cognitive load, steps vs disclosed reference, checkable done-conditions, leading words, positive targets over bans, a check instead of a prose rule for mechanical mistakes, not hobbling the model (no verification rituals, boosters, scripted reasoning or mandated sub-agents), and pruning no-ops and duplicates"
---
# Writing for agents

Adapted from Matt Pocock's `writing-for-agents` skill in [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). The agent should take the same *process* every run; these are the levers that make it do that.

## Pointers

A **pointer** is a line in an agent's context that names material elsewhere and says when to reach it: a skill's description, an index line in a knowledge bundle, a line in CLAUDE.md naming a concept. The pointer's wording, not its target, decides whether the agent reaches the material. A must-have target behind a weak pointer is a bug: sharpen the wording first, inline the material only if that fails.

- **Front-load the trigger.** The first words do the triggering work ("Read before writing any HTML...").
- **One trigger per branch.** Synonyms that rename one case are one case written twice; keep only cases that differ.
- **Cut identity the body already carries.**
- **A description alone rarely fires a skill.** Wire it to the moment its work starts: a prompt or tool-call hook in `~/dotfiles/claude-mods/global/hooks` (or the homelab mod), or a "load X" step in the command that owns that moment. Slash commands skip prompt hooks, so a command needs the step in its own text.

## The two loads

- **Context load**: always-loaded text (CLAUDE.md, every skill description, every index line) costs tokens and attention every turn whether or not it fires. Spend it only on pointers. The global CLAUDE.md is guarded: it may shrink, never grow.
- **Cognitive load**: what Joe has to remember exists. A skill only he starts can set `disable-model-invocation: true`: zero context load, but he is the index.

## What goes where

A document holds **steps** (ordered actions) and **reference** (rules and facts consulted on demand). Rank each piece by how soon the agent needs it:

1. In-file step: what the agent does, in order.
2. In-file reference: consulted on demand. A flat list of rules is fine.
3. Disclosed reference: a separate file behind a pointer, loaded only when the pointer fires.

Inline what every case needs; push behind a pointer what only some cases reach. Keep a concept's definition, rules and caveats under one heading so reading one part brings the rest. A document too long even when every line is live is **sprawl**: split it by case or by sequence.

## Done-conditions

End every step on a condition that says it's done.

- **Checkable**: the agent can tell done from not done. "Understanding reached" invites rushing to the next step; "one command you have already run that fails on this bug" doesn't.
- **Demanding**: "every caller accounted for" drives the digging that "make a change list" doesn't.

If a step is still rushed after its condition is sharp, hide the later steps behind a real context boundary (a subagent or a separate skill). An inline call clears nothing.

## Leading words

A **leading word** is a short concept the model already knows (*tight* loop, *red* test, *tracer bullet*, *relentless*) used as a token instead of a sentence. Repeated, it anchors the same behaviour each time it appears, and in a pointer it matches the words Joe uses in prompts. Replace triads and restated sentences with one; prefer an existing word to a coined one, which needs a definition.

## Positive targets over bans

Naming the forbidden thing puts it in context and makes it more likely. State the target behaviour ("write one-line comments"). Keep a ban only as a hard guardrail you can't phrase positively, and pair it with the target. NEVER and ALWAYS only when Joe said them.

## Mechanical mistakes get a check, not a rule

Before writing a prose rule against a mistake, classify it. A **mechanical** one (a fixed pattern, a banned API or phrase, a file location, a command shape) gets a deterministic check: a mod hook that denies or notes it, a lint rule, a pre-commit hook or a CI job, whichever the repo already has. Prose rules are for judgment calls no check could make. A guard on shell commands matches both `Bash` and `Monitor`, since Monitor runs shell too ([mods events](https://code.claude.com/docs/en/plugins/mods/events)). A repo with no pre-commit or CI running its lint and tests is itself a finding.

## Don't hobble the model

From Lance Martin's [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) (2026-12-08): structure written to patch an older model's gaps now over-constrains current ones and costs tokens. Its toy benchmark priced a per-step reviewer at +89% cost, a must-delegate line at +55% and a double-check ritual at +23%, each with no accuracy gain. Give the goal, the why and the completion criteria, then get out of the way:

- **Verification:** one check of *finished* work against a clear criterion, with failures fed back and retries capped. No "double-check", no review after every step or edit.
- **Effort:** no boosters (IMPORTANT, MUST, CRITICAL, "be extra careful") and no scripted reasoning ("think step by step", thinking tags). If work comes out shallow, raise the effort level before adding words.
- **Process:** prescribe steps only where their order or completeness matters (a gate before a send, a deploy sequence). Every rule you keep says when it applies and why; delete rules for gaps the model no longer has.
- **Tools:** general tools with simple interfaces (shell, SQL) over overlapping single-purpose ones. Keep a narrow tool or skill only when it enforces a boundary or testing shows it helps.
- **Sub-agents:** say when delegation is worth it. Don't mandate it or fix roles in advance; let the model split work by the context each part needs.
- **Resource signals:** show real time and token limits, and say whether to finish fast or use what's there. Limits too small for the task make the model stop early.
- **Keep going:** generic `don't be lazy`, `be thorough` or `think hard` lines cause over-work. Name the specific early stop you don't want, or end the run on a Stop hook or `/goal` condition.
- **Reviewers:** ask for every finding with its severity and filter afterwards; `only report high-severity` is followed literally and misses things. Tell a reviewer to skip style, since one asked to find problems always finds something.

From Anthropic's later guidance ([Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/), 2026-12-16; [best practices](https://code.claude.com/docs/en/best-practices) and [memory](https://code.claude.com/docs/en/memory) docs):

- **What to write down:** only what Claude can't learn by reading the repo: commands, gotchas, decisions, anything corrected twice. Test each line: could it find this by reading, and would it look? Folder layouts and step-by-step procedures in CLAUDE.md go.
- **Rules that must hold** become a hook, deny rule or CI check; preferences stay prose with their reason. A repeated miss becomes a rule after it happens twice, not once.
- **Injected context** (hook notes, session-start text) states facts ("this repo's main checkout has a peer session"), not commands ("load X now"): imperatives in tool output can trip prompt-injection defenses.
- **Size limits:** CLAUDE.md under 200 lines; a SKILL.md under 500 lines with references one level deep; a skill description at most 1,024 characters, written as when to trigger; only the first 200 lines or 25 KB of MEMORY.md load; hook context over 10,000 characters is cut. `@imports` don't save context.
- **Path-scoped rules** (`.claude/rules/` with `paths:`) load when Claude reads or edits a matching file, not when a shell command such as `sed -i` changes it. A rule that must hold either way loads at session start or is a hook.
- **Contradictions:** Claude may pick either side of two conflicting rules. Run `/doctor prompt-audit` when a rule set grows; since Claude Code 2.1.354 it also reads saved memories.

For Opus 5.6 ([Getting the most out of Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/), 2026-12-21; [prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6)):

- **Prompts that worked on 5.5 stay.** Change one only where you see the behavior it's meant to fix. Effort levels don't carry over between models, so re-pick them.
- **Reply style:** say who reads it and what they need. Compression rules ("sacrifice grammar") make its replies hard to read.
- **Work people will see:** one fresh reviewer that critiques like a picky expert, then one more pass, with the rounds capped (two at most).
- **Reports between agents** are claims to check, not rules. Put a key rule in CLAUDE.md or the agent's own file instead of trusting another agent to relay it.

`scripts/context-audit/harness_slop.py` in claude-skills counts these patterns across every repo; the context audit's weekly unslop pass works through them.

## Pruning

- **One home per fact.** The same meaning in two places costs maintenance and inflates its weight; link instead.
- **The environment is a source of truth.** `package.json`, config files, `--help` and the directory layout answer themselves; a doc restating them is a cache that goes stale. Write down what looking can't find: the unwritten convention, the reason, the gotcha.
- **Hunt no-ops.** A sentence the model already obeys by default ("be careful", "write clean code") pays load to say nothing: delete the whole sentence. A word too weak to beat the default is also a no-op: use a stronger one (*relentless*, not *thorough*).
- **Sediment** is stale layers that settle because adding feels safe and removing feels risky. Each edit is a chance to remove one.
