---
type: Procedure
title: "Picky critique, then a full rewrite"
description: "Read when a writing pipeline reaches its picky-editor step (blog posts, newsletter issues, social and community posts, talk abstracts and outlines, video scripts, film reviews, work posts): a fresh subagent critiques the first full draft as a picky expert, then you rewrite the whole piece from its notes, once, before the specialist reviewers and the humanizer"
tags: [writing, editing, agents]
---

# Picky critique, then a full rewrite

Joe, 2026-12-28: "make a fresh sub-agent, critique it like a picky expert, and then... take another full pass at rewriting it again based on the critiques."

A first draft gets one hard read from someone who didn't write it, then one complete rewrite. The specialist reviewers, humanizer, fact check and lint all run after it, on the rewritten text. In that order, nobody checks text that's about to be replaced, and nothing the rewrite adds goes unchecked.

**When:** once per piece, on the first full draft, before Joe sees it, and again only if the piece is started over. **Scope:** drafts Claude wrote. Skip it for a revision Joe asked for, a refresh of dates and facts, and a draft Joe wrote himself that is only being converted; those re-check what changed, as each pipeline says.

## Steps

1. **Keep a copy** of the draft in the scratchpad (`<slug>-before.md`), to compare against in step 5.
2. **Spawn a new `picky-editor` agent.** Never a fork, and never one that has already read this piece: both know what you meant, so they miss what the page doesn't say. If the agent type isn't found, give a general-purpose agent `~/.claude/agents/picky-editor.md` to follow. Film reviews use `film-critic` and video scripts use `video-retention-reviewer`. Put in the brief:
   - the draft path, the format and platform, and who reads it
   - paths to the source: Joe's notes or brief, the post, repo or script it's based on
   - Joe's directions for this piece, word for word, and what's locked (the approved outline, the hook he picked, lines that are his own words)
   - nothing about what you think is weak or strong

   Several short posts from one source go to one agent in one brief.
3. **Sort the notes.** Take every Must unless it contradicts Joe, a locked choice or the source; take each Should that makes the piece better. Write down what you skipped and why. "For Joe" questions go to him with the draft; never fill one with an invented detail.
4. **Rewrite the whole piece.** Go back to the source and Joe's words with the notes as the brief, and write the body again from the first line to the last. Editing the old draft sentence by sentence isn't this step: it keeps the old order and rhythm, which is usually what the notes are about. Carry over the lines under "Keep" and Joe's own lines as they are. Stay inside the approved outline, the voice rules and the word budget, and add no fact, feeling or opinion that isn't in the source.
5. **Compare with the copy.** Every accepted note is dealt with, no fact, link or image was lost by accident, and nothing new is unsourced. Where a section came out worse than before, put the old one back.
6. **Go on to the pipeline's next step.** Don't send the rewrite back to the editor: it gets one round.

## What Joe sees

Two or three lines with the draft: the editor's biggest note, what the rewrite changed because of it, and any Must you skipped with the reason. The full critique stays out of the summary unless he asks.
