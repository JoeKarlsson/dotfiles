---
type: Runbook
title: "Mockups: HTML pages, opened in Joe's browser"
description: "Read before showing Joe any mockup, design option, redesign or visual comparison (sites, pages, emails, dashboards, TV or launcher themes, MagicMirror, anything visual): build it as a local HTML page, never only PNGs; options side by side labeled A/B/C next to the current version, with a recommendation; open it in Firefox in the background (`open -g -a Firefox <page>`) every round before asking for a verdict"
tags: [design, mockups, visual-work]
sources: [{resource: "~/.claude/CLAUDE.md"}]
generated: {by: claude-code, at: "2026-11-13T10:00:00-06:00"}
stale_after: "2027-05-12T00:00:00-06:00"
---

# Mockups: HTML pages, opened in Joe's browser

Joe: "I want you to make HTML pages showing mock-ups, not just PNGs. And you always need to open them up for me by default browser."

## Build

- **One local HTML page per round**, in the repo the design belongs to: `<main checkout>/.mockups/<topic>/index.html` (`.mockups/` is in the global gitignore). Use the main checkout, found with `git rev-parse --path-format=absolute --git-common-dir` (its parent), never a worktree, since worktree cleanup deletes the folder. With no repo, or from a worktree-isolated session (its guard refuses writes into the main checkout), use `~/.local/share/claude/mockups/<project>-<topic>/index.html`. Never a new folder in `~`. Inline CSS, the real fonts, images and copy, no lorem ipsum.
- **Each option is real HTML and CSS**, so hover, focus, motion and phone-width reflow are part of what Joe judges. A PNG goes on the page only for what HTML can't show (a photo of the device, a screenshot of the live site).
- **Not a web thing? Still HTML.** A TV launcher theme, an email, an e-ink or MagicMirror screen is drawn at its real pixel size inside a frame, scaled to fit.
- **The page itself is plain**: a short title, then the options. Design rules for the mockup's content are in [web-design-no-ai-slop.md](/web-design-no-ai-slop.md).

## Lay it out

- **"Now" first**: a screenshot of the live version, so every option is judged against it (memory `feedback-visual-work-compare-to-live-reference`).
- **Options side by side** (stacked on a phone), labeled **A, B, C**, each with one line on what differs.
- **Mark the recommended one** and say why in a sentence.
- Next round updates the same page: drop the rejected options, keep the pick, add the new variations.

## Show it

- **A new design or redesign gets a picky critique and one full redesign pass first.** Screenshot every option at desktop and phone width (or the device's size) and give them to one fresh `picky-designer` agent, never a fork, with the source files, what the design is for, the design system and verdict files, Joe's directions word for word and what's locked. Say nothing about what you think of it. Then redo the page from its notes, once: rethink the layout and the idea of each option it marks Must instead of nudging spacing, keep what it lists under "Keep", and drop or replace an option it calls a repeat of another. Compare with the first screenshots and put back anything that got worse. The design review below runs on the redesign. With the verdict request, tell Joe in a line or two what the critic's biggest note was and what changed. **Scope:** the first round of a new page, site, screen or redesign; not a round that applies Joe's notes, a tweak or a block added to an existing page.
- **A new design or layout passes a design review before Joe sees it.** First read the target's own design system (its DESIGN.md or style guide, its theme notes, the real components it is built from) and apply it, then run the `design-reviewer` agent with those files named and fix what it finds. A round that only applies Joe's own notes gets the design system and your own screenshot, not another review; the reviewer runs once more on the finished design before it ships (Joe: review once, on the finished thing). Joe: "We have whole design systems that tell you how to generate this." **Scope:** mockups shown to Joe; not a screenshot of a live page he asked to see.
- **Open the page in Firefox** (`open -g -a Firefox <page>`) as the last step of every round, before asking for a verdict. Plain `open` uses the Mac's default browser, which isn't Firefox on every Mac (Joe: "you need to open up all mock-ups in Firefox for me to review"). Not a published Artifact, not only a screenshot in the chat, not the Chrome automation tab.
- **Don't steal focus.** Joe types and dictates into other windows while you work, and an app that jumps to the front catches his words. Open everything for review in the background: `open -g -a Firefox <page>` stays behind (tested). VS Code and other Electron apps bring themselves forward even with `-g` (tested), so hand focus back right after: `before=$(osascript -e 'tell application "System Events" to get name of first process whose frontmost is true'); open -g -a "Visual Studio Code" <files...>; sleep 1; osascript -e "tell application \"System Events\" to set frontmost of process \"$before\" to true"`. Word: `open -g`. Then tell Joe what's open and where. **Scope:** any file or page a session opens for Joe to look at; not an app he asked to bring forward.
- Screenshot it yourself first and fix what's off; Joe is not the QA step.
- **Show where a new block sits on the page, not only a crop of it.** List the page's headings in rendered order (or add a full-page shot) with the block marked, so its placement gets a verdict too. On marketing pages, setup or how-to steps go after the sections that explain the product, never under the hero. Joe: "We have to explain what it is first ... I told you this over and over and over again." **Scope:** mockups of a block added to an existing page; not a whole new page shown in full.
- **Keep the verdict request to what he needs to pick**: where the page is open, a line per option, your pick with one reason, the critic's note, and the question. About 120 words, or one table when there are several cards. Data oddities the mockup turned up get fixed, or go in "Needs you" when they're truly his; test methods and worktree state stay out unless something failed. **Why:** mockup replies were the longest he got (median 314 words against 188 for other work, 2026-12-30 to 2027-01-02), and he has called long replies "way too much information". **Scope:** the chat reply that asks for a verdict; not the mockup page itself.
- Ask for the verdict by label ("A, B or C?"). Record each verdict in the repo's `DECISIONS.md` the moment he gives it.
