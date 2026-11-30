---
type: Concept
description: "Read before handing work to a subagent or picking a model for a task: Opus 5.5 is the default for everything, Fable 5.2 only for motion (animation templates, motion graphics, video), never for SVGs, page layout or UI prototypes; where each pick is wired in and the evidence behind it"
---
# Model per task

The session model does the work unless a task below says otherwise. To use another model, hand that piece to a subagent with the Agent tool's `model` override and read its diff before calling it done.

| Task | Model | Why |
|------|-------|-----|
| Everyday work: code, writing, reviews, homelab, page builds | Opus 5.5 (session default) | Fast, and the fewest frustrated messages in daily use |
| Motion: animation templates, motion graphics, video animation | Fable 5.2 | Best motion and rendering quality of the models tested |
| SVGs, logos, icons, page layout, UI prototypes | Opus 5.5, never Fable | Fable's SVG and interface work was too inconsistent to trust |

Fable is slow and expensive, so give it only the part where motion quality is the point and keep the data, layout and wiring on the session model.

## Where it's wired in

- Screencast Director's `animate` skill: a new template's `.js` and its test loop go to a Fable subagent.

## Evidence

- Claire Vo's 25-task benchmark and session analysis, How I AI, 2026-11-30 (chatprd.ai/how-i-ai). It's one person's tests, so treat it as a starting point.
- Joe's own numbers: `/context-audit` reports `annoyance_by_model` (annoyed prompts per 100 of his, by model). When those disagree with the table, his numbers win: update the table and note the date.
