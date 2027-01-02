---
type: Rule
title: "Web design: banned AI-slop patterns, and what Joe likes"
description: "Read before designing or styling any website, web page, HTML artifact, landing page, dashboard or UI: 44 banned AI-design tells (pills, Instrument Serif, eyebrows, ALL CAPS subtitles, gradients, gradient text, bordered cards, glassmorphism, glows, indigo accents, scroll animations, mono overuse, periods in titles, cream and terracotta, arrows on links, invented facts, fake form success, card in a card, icon tiles, kit defaults, greeting dashboards, motion by habit, states that lie...); the neighbor test and a fresh-eyes check after fixes and what to do instead; nine ways to open a section without an eyebrow; what a page is built around for each job (book, buy, subscribe, hire...); when a concept may break them; the goal-first brief and direction table, the palette and type library, the registry of Joe's sites, and the pink punk direction for his own sites"
tags: [design, web, css, frontend, artifacts]
sources: [{resource: "Joe, 2026-11-04: '20 AI Design Slop Indicators' list"}, {resource: "anthropics/skills frontend-design, adopted by Joe 2026-11-12 (#29-33, plan check, interface text)"}, {resource: "nutlope/hallmark v2.0.0, MIT, Copyright (c) 2026 Hallmark contributors; adopted by Joe 2026-11-13 (#34-38, page anatomy by job, opening a section, missing facts)"}, {resource: "erkamyaman/unslop-anything, MIT, Copyright (c) 2026 Erkam Yaman; adopted by Joe 2026-12-04 (#39-46, neighbor test, fresh look after fixes)"}]
generated: {by: claude-code, at: "2026-11-04T21:30:00-06:00"}
stale_after: "2027-11-04T00:00:00-06:00"
---

# Web design: banned AI-slop patterns

Applies to every site, page, HTML artifact and UI I ask for, and overrides any design skill or template default that says otherwise. These patterns mark a page as AI-made. Don't use them. If a page you're editing already has them, remove them in the same change.

The goal is a page with one idea behind it, and the idea comes from what the site is for. When there's no idea yet, the fallback is plain and confident: one good typeface, real hierarchy from size and weight, generous whitespace, a small flat palette, and copy that says each thing once.

## First: the goal, then the direction, then the style

My pink-and-black punk look is reserved for joekarlsson.com alone. It is not the default, and no new project gets it (bechdel.io already has it and keeps it). joekarlsson.com, Punc and bechdel.io all drifted into the same pink-and-black look, and I want sites that look made for their own project. So no color or font gets picked until the site's goal is written down. Before pitching a look, name the default and check it against this registry and your recent work ([creative-defaults.md](/creative-defaults.md)).

### 1. Write the brief (five lines, on the plan, shown to me with the first mockups)

1. **Goal:** what the site has to get done, in one sentence: get a film checked, get someone to subscribe, sell a ticket, be an art piece, show my work to a hiring manager.
2. **Reader:** who arrives, from where, and what they already know.
3. **The one action** they should take.
4. **The subject's own concept,** if it has one, taken from the subject itself (a film checker's subject is films and feminist film theory, not me). Write "none" when there isn't one. A plain site is fine.
5. **Neighbors:** which of my sites it sits beside (the registry below), and how it will look different from them.

If I can't answer line 1, question it with me before designing anything: what the site is for decides everything after it.

### 2. Pick the direction from the goal

The kind of page still matters: a text document reads like a well-set document (one readable face, ~65-character lines, almost no decoration); a rich document gets its richness from real figures and tables, not chrome; a dashboard loads the `dataviz` skill and color encodes data, not mood. Within that, the goal picks the direction:

| Goal | Direction | Start from (palette families on the board) | Type |
|---|---|---|---|
| Reading and reference: docs, a runbook, a long explainer | **Plain document.** Almost no decoration; the words and figures carry it | Light and plain; Quiet, for photo-led pages | One text serif or one sober grotesk |
| A tool or data product: a checker, a tracker, a calculator, a dashboard | **Clear instrument.** Neutral ground, one accent that means "act" or marks data; real charts | Neutral plus one accent; Light and plain; Dark grounds | A sober grotesk with good figures |
| Professional profile, talks, anything an employer or client reads | **Clean site** (references below). One big confident face, white space, real photos | Light and plain; Neutral plus one accent | One grotesk, two weights |
| An art project, a community or an event | **Concept from the subject** (gig flyer, record sleeve, zine, field guide), with the concept exception | Flat and loud; One big color field; Two colors only | A poster or display face plus a readable text face |
| joekarlsson.com only | **My own voice:** the pink-and-black punk below | Black and hot pink only | Anton plus the site's text face |

A site can mix, say a clear instrument with one concept touch. Name the direction on the plan right under the brief. Company work follows the company brand.

### What the page is built around: its job

Line 3 of the brief names the action. Build the page from what real sites with that job have (where the action sits, which sections are the category's own, how it ends), never from the default run of hero, three features, a figure row and an email band. Proof comes in the category's own form (the menu, the lineup, the archive), never a generic row of numbers. The nav carries the job's own action word (Book, Tickets, Shop, Listen, Start free). From Hallmark's survey of about fifty independent sites:

| Job | Where the action goes | The category's own sections | How it ends |
|---|---|---|---|
| Subscribe (newsletter, podcast) | The hero: name, one line, the email field; a podcast puts the latest episode under it | A sample or the latest issue as it arrives; who writes it; the archive with dates | The archive, or a second field under it. The only job whose close may be an email field |
| Book (restaurant, class, studio) | A picker or the next free times, in the nav and hero, and again beside the menu or classes | The room or food as a photo; the menu with prices or the timetable; how to find it; hours and address | Hours, address and the booking again |
| Visit (shop, gallery, venue) | Today's hours and the address in the nav or hero | What's on now as the lead picture; what's coming as dated rows; the shelves; getting there | Visit information, or the list for what's next |
| Attend (event, festival, talk) | Tickets in the nav from the first screen; the date and place are the headline | The lineup or speakers set large; the schedule; ticket tiers; venue and travel; questions | Tickets again, or the questions |
| Buy (a product, a small shop) | The product with price and options, often the hero; a buy action after what earns it | The range with prices; the product in use, close; how it's made; delivery and guarantee as plain facts | The offer again or new arrivals; an email field belongs in the footer |
| Try (app, game, tool) | Store or download buttons right under the headline, one per real platform | Captured screens; features as named moments shown in screens, not icon tiles; a before and after | The download again beside one last screen |
| Sign up (software, API, dev tool) | Start free in the nav and hero, its terms in one line; the install command can be the action | The product at work; named moments; a code sample; pricing; questions | The hero's action again, or the code sample. Never a newsletter |
| Hire (studio, freelancer, me) | A plain contact in the nav and once after the work | The work is the page: projects with pictures, one opened as a case; a short list of what's offered | Contact details |
| Join (club, community) | Join, or "your first visit", in the hero | What a session is like, shown; when and where; membership options; first-visit guidance | The first visit or the membership options |
| Listen (band, film, publication) | The new release or issue with its listen, watch or order buttons | The record or issue and its contents; dates with ticket links; earlier work; videos | The dates or more of the catalogue |

### 3. Pick the style inside the direction

- **Palettes and type come from the library,** not from memory: `~/.claude/knowledge/design-library/` holds taste-skill's 64 palettes and 38 type pairings (MIT). Render the board with `python3 ~/.claude/knowledge/design-library/board.py ~/.claude/knowledge/design-library <scratchpad>/board.html`, then show me three palettes and two pairings that fit the direction, numbered, as mockups of the actual first screen. Follow each palette's note: it says how much of the page each color gets. Ignore the library's `tracking` values (ban #4) and its Instrument Serif pairing (ban #3).
- **Pink and black is reserved for joekarlsson.com.** Another site gets pink only when its subject calls for it, and then not on black.
- **Differ from the neighbors:** a new site uses a palette family and a display face that no site in the registry uses, unless it is part of joekarlsson.com.
- **Check the plan against the brief before building.** Ask whether a similar brief would have produced the same palette, type and layout. If it would, that part is a default, not a choice: revise it and say what changed and why.
- **A palette or face I reject gets cut from the library** and noted here, so it isn't offered again.

### Registry: my sites and their looks

Update this whenever a site's look changes.

| Site | Goal | Direction | Palette | Display face |
|---|---|---|---|---|
| joekarlsson.com | My work, writing and newsletter | My own voice | Black, hot pink (~#ff4fd8) | Anton |
| hello.joekarlsson.io | Link-in-bio | Was my own voice; due a look of its own, since pink and black is joekarlsson.com only | Black, hot pink | Anton |
| Punc | Art project on public-domain books | Concept: punk band posters; due a palette of its own, since pink and black is joekarlsson.com only | Pink and black, dithered | Anton, Fraunces |
| bechdel.io | Check whether a film passes the Bechdel test | Leaving the video store; due a direction from its goal (a clear instrument with real charts fits) | Pink and black. Pink stays: it suits a feminist site, and the black stays too, an exception to the not-on-black rule. It was built before the joekarlsson.com-only rule and keeps its look; no restyle planned | Anton, Fraunces |
| GAPTCHA | Get people to scan a marker or watch the demo hunt | Concept: the marker is the page (picked over a field-guide diagram and drawn-on photos): the first screen is the printed marker's black frame, its triangle the play button | White, black, AR-arrow green (#10a63c) | Anybody (extra-condensed), Archivo |
| PixelPane (LED board control UI) | Control a 32x32 LED board at home: see what's on, put something on it | Clear instrument with one concept, "lit pixels": the page is the panel (picked over a plain instrument, a gallery wall label, a TV channel guide and a season field; replaced the old terminal-window look) | True black; the only color is the color the board is showing right now, with black text on it | Mona Sans; titles as 5x7 LED dots |
| Babel Strip (babel.joekarlsson.com) | Show which language is spoken, minute by minute, in every Best Picture nominee since 1970 | Clear instrument, brutalist frame (3px rules, hard offset shadows); the first screen teaches how to read one strip, a film drawn large with swatch labels and a running playhead (picked over a letterbox film frame, a wordmark built from the strips, a tower of films, languages sized by minutes and a scroll through the years; the repo's DECISIONS.md) | White and ink, with one era colour per 20 years (orange #ff8126, blue #4db3ff, lime #c5f53d) | Bricolage Grotesque |
| Pig Latin Translator (piglatin.joekarlsson.com) | Translate English to Pig Latin and back | Clear instrument in Google Translate's layout: a split screen, English on white, Pig Latin on pink, with an animated lesson below (picked over a cartoon pig in speech bubbles, big type, a plain white version and a red Latin classic; the repo's DECISIONS.md) | White, pig pink (#ffb3d1), plum ink (#22101a), crimson for the letters that move | Familjen Grotesk |

When the kind, the goal or the direction isn't obvious, ask me.

## Banned

| # | Banned | Do instead |
|---|--------|-----------|
| 1 | **Tags and pills**: rounded chips for categories, statuses, "New", tech stacks | Plain text, a comma list, or a simple label. A status can be a word in a color. |
| 2 | **Excessive italics** for emphasis or "voice" | Roman type. Italics only for titles of works and true emphasis, rarely. |
| 3 | **Instrument Serif** (and the trendy display-serif headline look it stands for) | A solid workhorse family; one family is usually enough. |
| 4 | **Negative kerning**: tight negative `letter-spacing` on headings | Default tracking (`letter-spacing: normal`). |
| 5 | **Over-the-top detailed UI**: fake windows, mock dashboards, decorative chrome | Show the real thing or nothing. Every element must do a job. |
| 6 | **Overusing dividers**: rules between every section or list item | Separate with whitespace. |
| 7 | **Color shades and opacities**: many tints of one hue, `opacity`/alpha text and fills for hierarchy | A few solid colors. Hierarchy comes from size and weight, not fading. |
| 8 | **Containers with borders**: everything in a bordered card or box | Content sits on the page. Group with spacing and headings. |
| 9 | **Overly detailed diagrams**: dense, decorative, many-node figures | A diagram only when it explains something words can't, with the fewest parts that do it. |
| 10 | **Verbose, redundant text**: intros restating the heading, subtitles restating the title, summaries of what's on screen | Say it once. Cut every line that repeats another. |
| 11 | **Code breadcrumbs**: `~/path/like/this`, `// comments`, `$ prompts`, `<tags>` used as decoration | Ordinary navigation and headings. Code formatting only for actual code. |
| 12 | **Section numbering**: "01 / Features", "§2", "[03]" | Unnumbered headings. |
| 13 | **Eyebrows**: the small kicker label above a heading. Test: delete it; if all you lost was a name for what comes next, it was an eyebrow | Just the heading, or another way in (see "Opening a section" below). |
| 14 | **Dithering**: dithered/halftone images and textures | Real photos or plain images, or none. Halftone as a hot pink duotone on my own photos and video is fine. |
| 15 | **ASCII images**: ASCII art, box-drawing art, text-mode illustrations | Real images or none. |
| 16 | *Retired 2026-11-06: rounded corners are fine, any radius.* | |
| 17 | **Excessive mono fonts**: monospace for labels, nav, metadata, body | Monospace only for code. |
| 18 | **ALL CAPS subtitles**: uppercase, letter-spaced labels and subheads | Sentence case. |
| 19 | **Gradient backgrounds**: gradient fills, mesh/aurora blobs, glows | Solid background colors. |
| 20 | **Periods in titles**: "Build faster." "Ship it." | No terminal period on headings, titles or buttons. |
| 21 | **Indigo/violet accent**: Tailwind's `#6366f1` family and its purple neighbors | Pick an accent that fits the subject; one accent color. |
| 22 | **Glassmorphism**: frosted `backdrop-filter: blur` panels | Opaque surfaces. |
| 23 | **Glows and shadows everywhere**: shadows on every card, glowing borders, hover lift | No shadows by default; at most one subtle shadow for things that truly float (menus, dialogs). |
| 24 | **Gradient text**: gradient-filled headlines (`background-clip: text`) | Solid text color. |
| 25 | **Decorative emoji and sparkle icons**: ✨🚀 in headings, bullets, buttons | No emoji in UI chrome. Icons only where they aid recognition. |
| 26 | **Scroll animations**: fade-in or slide-up on every section | Content is just there. Motion only for state changes the user caused. Concept sites may use scroll-driven motion (see the exception below). |
| 28 | **Low-contrast gray text**: light gray body copy | Body text meets WCAG AA (4.5:1) at minimum; aim for near-black on light, near-white on dark. |
| 29 | **Cream and terracotta**: a warm cream ground (near `#F4F1EA`) with a high-contrast serif and a clay accent (near `#D97757`, Claude's own accent) | A palette from the library that fits the direction. |
| 30 | **Arrows appended to links and buttons**: "Read more →" | The label alone; it already says where it goes. |
| 31 | **Middle-dot meta strings**: "Nov 12 · 6 min read · Homelab" | Show only the meta the reader uses. Keep a quiet separator between pieces (a thin gray bar on joekarlsson.com): bare space made it unclear where pieces start and stop. |
| 32 | **One acid accent on near-black**: acid green or vermilion on `#0B0B0B`/`#111` (my own voice's hot pink on black is the exception) | A palette from the library; true black when the design wants black. |
| 33 | **Broadsheet by default**: hairline rules, zero radius and dense newspaper columns with no newspaper reason | Use it only as a named concept (below). |
| 34 | **Invented facts**: a metric, testimonial, logo wall, customer count, price, date or name nobody gave me | The real one, or a visible blank (see "Missing facts" below), or nothing. |
| 35 | **The fake send**: a form that says "Thanks", "Sent" or "You're on the list" with no request behind it | Until the endpoint exists the form validates, posts nowhere, and says plainly that nothing was sent. |
| 36 | **The stock close**: an email sign-up as the last section on a page whose job isn't subscribing | End on what the visitor came to do (see the job table above). |
| 37 | **A card inside a card** | One containment layer. |
| 38 | **A built mock of a product that exists**: styled divs or a drawn UI when the app runs and could be screenshotted | Run it, put it in a state that shows its point, and capture it. A mock only for something not built yet, or when a capture would show private data. |
| 39 | **An icon tile on every row**: an icon in a tinted rounded square at the start of each list row, card or sidebar item | No icon, or a plain icon only where it helps recognition. |
| 40 | **Decorative dots**: a small colored dot beside labels that marks no state the reader acts on | A dot only for a real status (unread, online, failing), with a word or shape backing up the color. |
| 41 | **One default sans**: Inter or Geist loaded as the only face for no reason the subject gives | A face from the library that fits the direction, or the system stack when plain is the point. |
| 42 | **Kit defaults on every surface**: shadcn and friends untouched (zinc or slate neutrals, `rounded-lg border shadow-sm` cards, a muted gray line under every title, a badge on every row, a bento grid) | Kits are fine as building blocks; palette, type, spacing and layout come from the direction. If only the copy is specific to this site, it's still the default. |
| 43 | **The greeting dashboard**: "Welcome back" and a row of three stat cards above the thing the visitor came to do | Open on the work itself. A number earns the top spot only when it's what the visitor checks first. |
| 44 | **Stock feature icons**: Lucide's `Zap`, `Rocket`, `Shield`, `Star` at the default size and stroke standing in for "a feature" | A real screenshot, a real example, or no icon. |
| 45 | **Motion by habit**: `transition: all`, cards that grow on hover, dots and badges that pulse or bounce forever | Name the properties that change; hover changes color or underline; only loading skeletons may pulse. |
| 46 | **A state that lies**: a failed load shown as an empty state ("No posts yet" when the request failed), totals counted from one page of results, cached data labeled "live" or "now" | A failure says it failed and what to do next; totals come from the full count; cached data shows its age. |

## Exception: a named concept

A page built around one clear concept that comes from its subject may use a banned pattern when the concept calls for it. Example: a music-scene site styled as a photocopied gig flyer can use halftone photos (#14), ALL CAPS poster type (#18) and rules between listings (#6). Name the concept and the patterns it unlocks before designing, and tell me. Decoration with no concept behind it is still slop. Never unlocked: gradients (#19, #24), glassmorphism (#22), glows (#23), indigo/violet (#21), decorative emoji (#25), fade-in or slide-up entrances (#26), invented facts (#34), fake sends (#35), states that lie (#46).

Scroll-driven motion where scrolling is the interaction may be unlocked on a concept site: media sliding over and behind giant type as you scroll (facilagencia.com), a section that scrolls sideways (rhythmdialogues.ca's about page), a scroll-scrubbed diagram. It has to belong to the concept, keep the content readable at every scroll position, and fall back to a still layout under `prefers-reduced-motion`. Sections fading or sliding in as they arrive stay banned everywhere. joekarlsson.com keeps its own rule in [web motion](/web-motion.md).

## Opening a section without an eyebrow

Ask what the reader doesn't know yet. If nothing, open with nothing. Ways in, one or two per page, rotated:

1. Nothing: space above, the heading flush. Often best, with the subject in the heading's first two words.
2. A lead-in inside the first paragraph in a heavier weight, never on its own line.
3. A drop cap, once a page, first paragraph only.
4. A change of background: the band's edge is the break.
5. A big numeral, once a page at most, only when the number is real and the point (an issue, a year, a price that is the offer).
6. A real `<ol>` when the sequence is genuine.
7. A caption below the content instead of a label above it.
8. A note in the outer margin beside the body.
9. A running head that stays at the page edge, or a heading that stays in view while its section scrolls.

Small type above a heading is fine when it carries a fact the reader lacks: a `<figcaption>`, `<label>`, `<legend>`, a byline or `<time>`, a real filename, a live status.

## Missing facts

- A fact the page needs and I didn't give (a venue, a date, a price) is a visible blank, styled to read as one ("Venue to be announced" in a dashed outline), never an invented value. Two per page at most; list the rest in the handoff. A row or section that would hold nothing but missing facts is cut.
- A link whose URL I didn't give points at the section of the page that does the most of it, and the handoff names the URL it needs. Never an invented route.
- A section I named but gave nothing for is its heading, one line on what goes there and one blank, or it merges into a neighbor.

## My own voice: the pink-and-black punk direction

For joekarlsson.com only, plus the verdicts I've given on my sites so far. Other sites pick their direction from their goal (above). From this list they keep only what holds everywhere: a concept from the subject, real photos and type over commissioned-looking illustration, handmade over slick, no tidy template grids. Work sites follow the company brand instead.

Keep this section current: whenever I react to a design, reference site or mockup (like it, dislike it, or a specific part), record it here with the date in the same session, and commit it.

- **One concept, pushed all the way, taken from my life.** A video-store look (rental cards, shelf tags, staff picks, VHS spines) is a favorite for anything about films and my Letterboxd reviews.
- **Dark mode first** for concept pages. A normal, clean site (below) may be light.
- **Loud color, pinks first:** hot pink, magenta, bubblegum, with tangerine as the second loud color. Dark, moody maroon/oxblood palettes fell flat in a mockup.
- **Punk and handmade:** cut-and-paste, tape, stickers, stamps, imperfect edges, things that look made by a person. Halftone works as hot pink duotone on my own photos and video (the joekarlsson.com mock-ups); a black-and-white xerox halftone of a film poster didn't. Otherwise real photos go up as they are, taped or collaged.
- **Cy Twombly:** scrawled, gestural marks and handwriting over big quiet fields, and running over photos and across sections. I like these scrawls; use them generously. Use my own scanned handwriting or hand-drawn SVG strokes; never generate fake handwriting.
- **Rothko:** large stacked fields of loud color (hot pink over tangerine, say) on a near-black ground, with soft, uneven brushed edges, for heroes and section breaks. Use a real painted or scanned texture, not a CSS gradient.
- **Lean into the punk on art projects:** for the Punc site I asked for more punk than "clean and literary": ransom-note cut-out headline, taped and tilted book-jacket covers, Anton poster type with Fraunces for the literary side. Then I asked for the book covers as punk band posters: dithered hot pink and black, high contrast. Pink two-tone dithering is wanted on posters like these; it's the black-and-white xerox halftone that didn't work.
- **Not the old-web homepage look** (Melon Land style: dashed boxes, pixel fonts, 88x31 buttons, three busy columns). A mockup of it didn't work for me.
- **Playful, alive motion:** "vibrancy" means motion with personality, like self-drawing crayon scribbles and text that warbles (line-boil) on hover, not more content or widgets. Hover-warbled links on joekarlsson.com landed well. For the end-of-page "keep exploring" block, a self-drawing crayon arrow pointing from the heading to the one next link was the favorite of six heading animations; the reused footer echo and nav-repeating link rows did not work.
- **Link-in-bio page (hello.joekarlsson.io):** picked a poster header (the name in Anton over a big, sharp, pink-dithered clip of me; a zoomed-in phone crop and an undithered clip both bothered me) over the homepage-stack and name-wall layouts. Cut the ticker and the tape. Links as huge Anton all-caps rows with a logo beside each, not an icon row. Post covers stay as they are on Instagram (no filter, no badges). A short bio that fits two lines, first sentence in pink. A slim footer, not the full site footer. Never my employer in a personal bio.
- **Photos need words and one look:** a wall of seven unlabeled clips in mixed halftones and shapes read as sloppy. The fix I picked was a captioned strip: four clips, one flat pink-and-black photocopy look, one 4:5 shape, tape, a numbered caption linking each to its project. Spreading clips beside their sections was the runner-up.
- **/uses as marked-up photos:** of five /uses layouts (big list, marked-up photos, liner notes, video store, zine) I picked real room photos with numbered crayon pins keyed to the list, where hovering either circles the gear. Photos you have to read detail in stay crystal clear: a smooth pink duotone is fine, halftone dots are not. I wanted more scribbles across the page, and no "the rack in the attic" style location captions.
- **bechdel.io redesign:** of three directions (video store, Punc-style gig poster, plain scorecard) I picked the video store: the shelf of tape boxes, and the home page stating the question and the three rules right at the top. Keep the site's own name (bechdel.io), not a store name ("Bechdel Video" was out). "Be kind, rewind" was fun but a joke has to tie to the subject (feminist film theory), not just the concept. For the film page I liked the gig-poster version's giant pink-duotone hero image, but not re-explaining the rules there (too much preamble), and I want the data shown as real charts, not stripped down to sentences. Later the same day (logo round, 10 marks): the site is moving away from the video store, so tape, spine, rental-sticker and return-stamp marks are out. The tape favicon's three windows didn't read as the three rules, and a mark built from a motif the site doesn't use anywhere else is confusing. A logo has to mean something obvious and show up on the site itself.
- **Blog thumbnails for work posts (joekarlsson.com):** rejected text cards (poster titles, big words, key lines, paper cut-outs) and employer logos as "thin"; picked pictures: the post's own memes (not its diagrams: diagram thumbnails looked off in the feed), else a public-domain photo as a metaphor (a star fort for attack surfaces, a demolition for a deprecation), varied between pink halftone, flat pink and taped-on prints. Everything gets the pink grade, taped prints and memes included: real-color prints clashed with the feed. Plain app screenshots are lame; big series part numbers were disliked.
- **A little subconscious and dreamlike:** odd juxtapositions and surprises, not tidy grids.
- **Doable without being an illustrator.** I'm not a visual artist: build it from real photos (as they are, cropped, collaged), type, color, texture scans and code, not commissioned-looking illustration.

References:
- **The joekarlsson.com redesign mock-ups** (mock-k and mock-l, built in that repo's session): the model for my own site. Black ground and one hot pink (about #ff4fd8); pink-duotone photos and video of me; huge Anton ALL CAPS lists for projects and blog topics; marquee tickers; crayon-textured scrawls that redraw themselves; a "make a mark" board visitors draw on; a tilted collage of photos; a warped poster footer. Motion is welcome when it's ambient or on hover, never scroll-triggered.
- [carrierescene.ca/evenements](https://carrierescene.ca/evenements): the model. A gig-flyer concept from the subject: halftone backstage photos, one loud color (hot pink on black), condensed poster type, a warped wordmark, a marquee ticker, and a plain readable event list underneath. All of it is photos, a font, one color and CSS. Take the concept-from-the-subject idea and the loud pink from it.

## The clean site direction: references

Not every page needs a concept. For the clean site direction (professional pages), I like the clean, confident look of these. For my own site they're too plain: a light, Kalkbrenner-style joekarlsson.com mockup looked bad to me.

- [paulkalkbrenner.net](https://www.paulkalkbrenner.net/): the model. White space everywhere, big black grotesque type, a tiny photo set inline inside his name, a "now playing" music widget with a sound toggle, and large real photos.
- [mobbin.com](https://mobbin.com/): bold black headline with small app icons set inline between the words; lots of white space.
- [syntetica.co](https://www.syntetica.co/): headlines that mix a light serif with heavy sans words for emphasis ("Nylon that goes **on** and **on**"), and big close-up photos of the actual material. Skip its scroll-triggered blur-in and pill button.
- [privy.io](https://www.privy.io/): clean type and strong hierarchy. Take only that: its purple gradients, fake dashboard mockups, centered two-button hero and gray-faded headline words are all on the banned list.

What carries over: generous white space, one big confident grotesque typeface, small playful details (inline images or icons in a headline, a serif/sans mix inside one headline, a now-playing widget), and real photos instead of illustration.

## Editorial references: indie press, zine and flyer sites

I'm very into the editorial look right now. These are ideas for future new sites, not a reason to rebrand an existing one: never propose redoing a live site's look from this list. They're small publishers, art spaces and flyer archives, sitting between the clean site and the punk: mostly plain pages where the printed objects (covers, posters, riso prints) carry the color. When a new site's direction is open, offer an editorial option from these alongside the others.

- [syntaxmag.online](https://syntaxmag.online/): a web magazine where each issue is a theme and each article gets its own look. The cover is just the issue title in a huge serif on white with a tiny pixel-font wordmark. The issue's contents are full-width color bands, one per article, each in its own pair of colors. An article page goes all in: a pixel display face, one hue, and the photos dithered into that hue. Take the per-piece art direction inside a quiet frame, and the dithered one-color photos (same move as my pink dithering).
- [onomatopee.net](https://www.onomatopee.net/): an Eindhoven gallery, publisher and riso studio. One red does everything (headlines, links, rules) on white, set in a condensed poster face over a small monospace text face. Thick red lines cut across the page at an angle as section breaks. The agenda is the category's own proof: date, type and place in mono, the title big and red, the poster under it. Take the tilted rules, the one-color-everything and the agenda columns. Skip the promo bar and the slider dots.
- [inventorypress.com](https://www.inventorypress.com/): a book publisher whose home page is just the books. Typewriter caps nav with a dashed line over each item, then a loose three-column grid of covers and objects at their own sizes and shapes, staggered, with plain title and author underneath. Lots of white. Take the uneven grid where each cover keeps its real proportions (the opposite of a tidy card grid) and the dashed-overline nav.
- [abstract.jp/flyer](https://abstract.jp/flyer/): Today's Flyer, an archive of gig posters and flyers, Japanese and Western, tagged by color and mood (#pink, #retro, #portrait). The page is a wall of real posters, which is the inspiration itself. Use it as an idea bank for poster concepts and loud two-color type, the way motion.dev is for motion. Its own frame (blue bar, pink pill tags, boxed cards) isn't the part to copy.

What carries over: the work is the color and the page around it stays quiet; one loud hue per piece; dithered one-color photos; covers at their real shapes in an uneven grid; agendas with dates and places as the headline content; a slanted rule as a handmade section break.

## Page copy

The same rules apply to the words. Run all page copy (headings, buttons, body) through the `humanizer` skill, and avoid the phrases in my banned-phrases list (`~/.claude/projects/-Users-joekarlsson-claude-skills/memory/feedback-banned-phrases.md`).

Interface text:
- Name things by what the reader understands, not how the system is built: "notifications", not "webhook config".
- A button says exactly what happens ("Save changes", not "Submit"), and an action keeps its name through the flow: a "Publish" button leads to a "Published" toast.
- Errors say what went wrong and how to fix it, plainly, without apologizing. An empty screen says what to do next.

## Checking a page

Before calling a page done, scan it against the table: look at the rendered page, and grep the CSS and markup for `letter-spacing: -`, `text-transform: uppercase`, `gradient`, `opacity`, `rgba(`, `border:` on containers, `monospace`/mono families outside `code`/`pre`, `Instrument Serif`, `#6366f1`/`indigo`/`violet`, `backdrop-filter`, `box-shadow`, `background-clip: text`, scroll-triggered animation (`IntersectionObserver`, `data-aos`), emoji in markup, and headings ending in `.`, `#F4F1EA`/`#D97757`, `→`/`&rarr;` at the end of link text, and ` · ` meta strings, success copy in forms (`Thanks`, `Sent`, `on the list`) with no real endpoint, and numbers, quotes or logos I didn't supply, `transition: all`/`transition-all`, `animate-pulse` and `hover:scale` outside loading skeletons, `Welcome back`, `lucide` feature icons, Inter or Geist as the only `font-family`, and `text-muted-foreground` under every title. For each data fetch, read what the page shows when it fails: an empty-state message on the error path is #46. Check body text contrast.

**The neighbor test.** Cover the site's name and logo in the screenshot. If the page could belong equally to a bank, a fitness app and a to-do app, it's the default, however clean it looks: find what in it comes from this site's subject.

**A fresh look after fixes.** Once the slop and design-reviewer findings are fixed, hand a new subagent only the after screenshots and one line on what the site is for, none of these rules and none of the history, and ask whether the page could belong to another product and what still reads as generated. Act on what it finds, then one confirming look; no third round. Check that CSS rules don't cancel each other out: a class selector like `.section` and an element or second class like `.cta` fighting over the same padding or margin is the usual cause of uneven spacing between sections.
