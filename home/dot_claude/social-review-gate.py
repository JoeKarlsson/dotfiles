#!/usr/bin/env python3
"""Stop hook: no turn ends with a changed social draft that the reader-reviewer hasn't read.

Joe, 2026-11-24: four rewrites of one thread buried the lead, and /social's own step
("run the reader-reviewer on the first draft and any rewrite of the opener") was skipped every
time. Rules in a file get skipped; this blocks the stop instead. It reads the session transcript,
finds the last tool call that wrote a draft in drafts/social/, and blocks unless an Agent call
to reader-reviewer comes after it. A draft that matches the version Joe approved passes: on
2026-11-30 his own edit to an approved, scheduled post set off yet another review.
"""
import json
import re
import sys
from pathlib import Path

DRAFTS_ROOT = Path.home() / 'claude-skills'

DRAFT = re.compile(r'drafts/social/(?:work/)?[^/\s"\'*]+\.md\b(?!\.approved)')
SHELL_WRITE = re.compile(r'sed -i|>\s*\S*drafts/social/|\bmv\b|\bcp\b|\btee\b|write_text')


def drafts_written(block):
    """The drafts (paths under ~/claude-skills) a tool call writes, or none."""
    name, args = block.get('name'), block.get('input') or {}
    if name in ('Write', 'Edit'):
        return DRAFT.findall(args.get('file_path', ''))
    if name == 'Bash':
        command = args.get('command', '')
        return DRAFT.findall(command) if SHELL_WRITE.search(command) else []
    return []


def approved_as_is(draft):
    """Joe approved exactly this version: approval_lock.py's <draft>.approved copy matches it."""
    path = DRAFTS_ROOT / draft
    try:
        return Path(f'{path}.approved').read_text() == path.read_text()
    except OSError:
        return False


AGENT_ID = re.compile(r'agentId: (\w+)')


def is_reader_review(block):
    return block.get('name') == 'Agent' and (block.get('input') or {}).get('subagent_type') == 'reader-reviewer'


def tool_result_text(block):
    content = block.get('content')
    if isinstance(content, list):
        return ' '.join(part.get('text', '') for part in content if isinstance(part, dict))
    return content if isinstance(content, str) else ''


def unreviewed(transcript_lines):
    """Drafts written since the last reader review. Resuming a reader-reviewer with SendMessage
    counts as a review: on 2026-12-16 a resumed reviewer re-read and passed the draft, and the
    gate still blocked because it only knew fresh Agent calls."""
    written_since_review = set()
    review_calls, reviewer_ids = set(), set()
    for line in transcript_lines:
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        content = (entry.get('message') or {}).get('content')
        if not isinstance(content, list):
            continue
        if entry.get('type') == 'user':
            for block in content:
                if isinstance(block, dict) and block.get('type') == 'tool_result' and block.get('tool_use_id') in review_calls:
                    reviewer_ids.update(AGENT_ID.findall(tool_result_text(block)))
            continue
        if entry.get('type') != 'assistant':
            continue
        for block in content:
            if block.get('type') != 'tool_use':
                continue
            resumed_reviewer = block.get('name') == 'SendMessage' and (block.get('input') or {}).get('to') in reviewer_ids
            if is_reader_review(block) or resumed_reviewer:
                review_calls.add(block.get('id'))
                written_since_review.clear()
            else:
                written_since_review.update(drafts_written(block))
    return any(not approved_as_is(draft) for draft in written_since_review)


def main():
    event = json.load(sys.stdin)
    if event.get('stop_hook_active'):
        return
    try:
        with open(event['transcript_path']) as f:
            lines = f.readlines()
    except (KeyError, OSError):
        return
    if unreviewed(lines):
        print(json.dumps({
            'decision': 'block',
            'reason': 'A social draft changed and the reader-reviewer has not read it since. Run the '
                      'reader-reviewer agent on it now (/social Step 3), checking that post 1 opens on the '
                      "surprising finding a stranger understands, then Joe's take on why, with Joe never "
                      'the hook. Fix what it finds before showing Joe.',
        }))


if __name__ == '__main__':
    main()
