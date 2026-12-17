# Pitching Connect AI x Doom

Joe's verdicts on how to talk about Connect AI x Doom (the Doom level built from MCP data that Claude plays), collected from every repo where he gave them. He has had to repeat these about 10 times (2026-12-17: "Every single time I talk about this project, it's like you have the same conversation over and over again").

**Scope:** anything written about the project for people: talk titles and CFPs, blog posts, video scripts, social posts, READMEs, page copy. Not the game's code.

## The lead

Open on the news, in the first sentence: **the first playable Doom levels built from MCP data, and Claude plays them.** It turns your MCP data into a Doom level; each app becomes a room, each record a monster. Joe, 2026-12-17: "it's like we built out the world's first doom levels built by MCP data ... You like bury the lead and you lead with the most boring fucking details."

- Never open on a problem setup ("MCP data is boring to look at", "agents show their work as JSON"), a design takeaway, or a mechanism (tics, tool names, line counts). Those come after the lead, as how it works.
- Say "MCP data", never "company data" or "app data".
- The blog hedges "first" with "as far as I can find" (a 2026-11-12 correction).

## Titles

Name the thing people will see: MCP data turned into a Doom level that Claude plays. Never an abstract takeaway or a clever phrase about the design ("Three Verbs, 30 Lines" was out: "That doesn't fucking mean anything to anybody, even me"). Good: "I Turned MCP Data Into a Doom Level and Let Claude Play It", "I Wired Doom to Two MCP Servers and Let Claude Play It".

## What stays minor

- The red door / PII refusal and the Gemini results: one sentence at most, never the lead or the climax.
- The booth and conference story, and the marketing angle: out of personal content.
- Governance isn't the climax unless Joe asks.

## Where the rest lives

- Game and page verdicts: `DECISIONS.md` in the connect-doom repo (local only).
- Source facts: the post at `~/Documents/dev/joe/joekarlsson.com/src/content/blog/doom-mcp-server.md`.
