---
type: Runbook
title: "DESIGN.md: every UI repo's look, written for agents"
description: "Read before writing, updating or relying on a repo's DESIGN.md, and when starting a new site or app with a UI: every one of Joe's repos with a UI keeps a root DESIGN.md describing the look as built (colors, type, layout, responsive behavior, shapes, component states, motion, don'ts, example prompts, known gaps), every value read from the code with its file; DECISIONS.md outranks it; update it in the same commit as any visual change; no YAML token block"
tags: [design, agents, docs]
sources: [{resource: "Joe, 2026-12-08: '1', adding a Responsive behavior section and a preview page"}, {resource: "Joe, 2026-12-08: 'yes add the DESIGN.md files to all my projects with a UI', after a review of github.com/VoltAgent/awesome-design-md"}, {resource: "Joe, 2026-12-08: approved the format pieces (component states, root DESIGN.md, example prompts) and skipping the YAML token block"}]
generated: {by: claude-code, at: "2026-12-08T12:00:00-06:00"}
stale_after: "2027-06-08T00:00:00-06:00"
---

# DESIGN.md: every UI repo's look, written for agents

A `DESIGN.md` at the repo root is the file coding agents and Google Stitch look for to learn how a project should look. The format comes from [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (Google's DESIGN.md format); the looks in that collection are SaaS marketing styles Joe's design rules ban, so only the format is taken.

## Rules

- **Describe what's built, never invent.** Every hex, font, size, radius and timing is read from the code and names its file (`src/styles/global.css`). A state the code doesn't style is written "not styled" and listed under Known gaps. Don't "fix" the design while documenting it.
- **DECISIONS.md outranks DESIGN.md.** Don'ts quote or paraphrase its dated verdicts and cite the date. A brand doc that already exists (joekarlsson.com's `brand/PINK-SCRIBBLE.md`) stays the source; DESIGN.md is then a short pointer plus only what that doc lacks.
- **Update it in the same commit as any visual change.** A new color, font, component or state lands in DESIGN.md with the CSS.
- **No YAML token block.** It would repeat the CSS and drift (Joe, 2026-12-08).
- **No infrastructure details** (hostnames, IPs, CT IDs, LAN paths): these files get pushed.
- **The repo's CLAUDE.md points to it**: one line, "Read DESIGN.md before any visual change; update it in the same commit." Create the CLAUDE.md with that line if the repo has none.
- New site or app: write DESIGN.md at step 5 of [building-a-site.md](/building-a-site.md) from the approved mockup.

## Sections, in this order

1. **Overview**: what the look is in two or three plain sentences, and what it is not.
2. **Colors**: table of name, hex, role, source file. One line on how the accent is rationed.
3. **Typography**: table of role, font, size, weight, line height, where used. Font files or loading source.
4. **Layout**: max width, spacing scale, grid.
5. **Responsive behavior**: each breakpoint and what changes there (nav, columns, type, what hides), how the main pages behave at 320 and 390 px and at 2560 px, tap target size and `(hover: hover)` / `(pointer: coarse)` rules. Check it headless at 320, 390 and 1440 px: no sideways scroll. Games: how the canvas scales; native Mac apps: minimum window sizes and what reflows; video: the output aspect ratios and safe areas (Joe, 2026-12-08).
6. **Shapes and depth**: corner radii, borders, shadows (or "none").
7. **Components**: a table per component type (button, link, card, input, nav, plus anything distinctive), one row per variant, columns for rest, hover, pressed, keyboard focus, disabled. For a native Mac app, use its controls and Apple's semantic colors instead ([macos-apps.md](/macos-apps.md)).
8. **Motion**: durations, easing, what animates and what never does, reduced-motion behavior.
9. **Do's and don'ts**: from DECISIONS.md with dates, plus the patterns the code deliberately avoids.
10. **Example prompts**: three ready-to-paste prompts for this project's most common jobs, each naming the real values ("Add a section header: pink Anton caps, 2.5rem, crayon underline full width").
11. **Known gaps**: what this file doesn't cover yet, states the code doesn't style, values that were guessed.

Length: as long as the project's look needs; a one-page game gets a short file.
