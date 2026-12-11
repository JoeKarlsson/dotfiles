---
type: Rule
title: "Website launch checklist"
description: "Run before calling any new site or page ready to ship, and again before a redesign ships: head metadata, social cards, dark mode, security, consistency (spacing, headers, type), phones, big screens (centered column, capped grids), accessibility, performance, SEO, tests (e2e, visual, axe, coverage), analytics, and the domain/DNS/email setup in Cloudflare (TLS 1.2, HSTS, Email Routing, DMARC, DNSSEC, redirect rules, managed WAF, Search Console and Bing). Check each item on the built site, not from memory."
tags: [web, launch, seo, metadata, mobile, security, accessibility, testing, checklist]
sources:
  - {resource: "Joe, 2026-11-06: Punc review, 'you've been missing some basic stuff for getting a site ready'"}
  - {resource: "Joe, 2026-11-06: Punc on a 4K ultra-wide, 'the site looks terrible on my ultra-wide 4K monitor'; content ran edge to edge, hero covers were huge, two rows of books a page, a cramped pager"}
  - {resource: "https://github.com/thedaviddias/Front-End-Checklist"}
  - {resource: "https://web.dev/articles/vitals"}
  - {resource: "https://scotthelme.co.uk/launching-report-uri-js/ (CSP on GitHub Pages)"}
  - {resource: "https://www.w3.org/TR/WCAG22/"}
  - {resource: "nutlope/hallmark v2.0.0 gates 34, 50, 62 (MIT), adopted by Joe 2026-11-13"}
  - {resource: "Joe, 2026-11-18: domain cleanup, 'make sure notes about how to set these up in Cloudflare are captured for our web standards so that we do this automatically moving forward for any new site'"}
  - {resource: "Joe, 2026-12-04: 'test passing isn't the goal. The goal is, like, having empathy for our users' and 'Why do we have to shrink the text down? That feels bad'"}
generated: {by: claude-code, at: "2026-11-06T08:30:00-06:00"}
stale_after: "2027-11-06T00:00:00-06:00"
---

# Website launch checklist

Use this for every new site, and again before a big redesign ships. Check each item against the built output (view source, fetch the files, screenshot at phone width), not from memory. Report each section as pass, fail, not tested, or doesn't apply (with the reason). Anything you can automate goes in the site's tests so it stays true after launch; see "Tests".

## Done means the live site

The goal is a good experience for the people visiting the site; a green test is evidence of that, never the goal. A change to a live site is done when it has been checked where visitors meet it:

- **On the live URL**, after the deploy has finished (not a local server, not `astro preview`), at the widths and in the browsers the change touches. Local servers load files differently: on 2026-12-04 linger's fonts arrived before first paint locally (HTTP/1.0 delayed the stylesheet) and 30 ms after it live (HTTP/2 loaded everything at once), so the fix "worked" twice before it did.
- **In Linux Chromium too, for layout near a width limit** (text that must fit a box, a row of links): Linux draws the same font about 9% wider than macOS, so a fit measured on the Mac breaks in CI and on some phones. Run the check in the CI's Playwright image (`mcr.microsoft.com/playwright:<version>`) before pushing.
- **By looking at it as a visitor**: is the page better at that width? A fix that turns the test green by making the page worse (smaller text, cramped columns) is the wrong fix.

## Head metadata (every page)

- `<meta charset="utf-8">` and `<meta name="viewport" content="width=device-width, initial-scale=1">` first in `<head>`; `<html lang>` set
- A unique `<title>` and `<meta name="description">` per page (under ~155 characters), written for that page
- `<link rel="canonical">` with the full https URL
- `<meta name="theme-color">` matching the background (or one per scheme with `media="(prefers-color-scheme: …)"`)
- `<meta name="author">`
- No leftover `noindex` from development, unless the page should be hidden (404, drafts)

## Social sharing

- Open Graph: `og:type`, `og:site_name`, `og:url`, `og:title`, `og:description`, `og:image` (absolute URL, 1200x630), `og:image:width`, `og:image:height`, `og:image:alt`, `og:locale`
- Twitter: `twitter:card` = `summary_large_image`, title, description, image, image alt, `twitter:site` / `twitter:creator` (@joekarlsson1)
- Pages people share on their own (posts, items, books) get their own share image, not just the site-wide one. Render them from the site's own markup with Playwright, at build or by script.
- Test a real share: opengraph.xyz, the Bluesky composer, the LinkedIn Post Inspector
- Share links (Bluesky, Threads, LinkedIn, Reddit, HN, X, copy link) where the page is worth sharing
- A GitHub repo's social preview image (1280x640) when the site has a public repo

## Icons and app

- `favicon.svg` plus a 32px PNG, `apple-touch-icon.png` (180px), `site.webmanifest` with 192 and 512 icons, `theme_color` and `background_color`

## Files and URLs

- A `404.html` in the site's look, with a way back and `noindex`. It uses the same page header as every other page, not a one-off layout, and it offers the closest real page for the missed path (joekarlsson.com matches the slug by edit distance, `src/scripts/closest-post.ts`). After launch, pull the 404 paths from analytics and add a 301 for each one that a real visitor hit more than once. Test the 404 with a conditional request too (`curl -H 'If-None-Match: <etag>'` against the origin): Caddy's `handle_errors` + `rewrite * /404.html` + `file_server` answers a revalidation with a 404 and an empty body, and Cloudflare then serves that blank page (joekarlsson.com, 2026-11-10). Strip `If-None-Match` and `If-Modified-Since` inside the error handler. On a GitHub Pages project site it's served at any missing path, so set `<base href="/repo/">` or use absolute links.
- `sitemap.xml` listing every public page. `robots.txt` pointing at it, at the domain root, with only directives crawlers know (Lighthouse's SEO score drops for unknown lines, so put extras like `llms.txt` pointers in comments) (a GitHub Pages project site can't have one; submit the sitemap in Search Console instead).
- Structured data (JSON-LD) when the content is a known type: a person, article, event, book, product. Check it with Google's Rich Results Test.
- The sitemap leaves out every `noindex` page, redirect stub and tool-only page (PDF render sources, previews), and every indexable page is in it. Cross-check the two lists over the built output.
- One URL per page: http goes to https, www and bare domain go to one of them, trailing slashes are consistent, and old URLs redirect
- `curl -I` all four of `http://` and `https://` on the bare and `www` hosts. Each must end on the canonical https URL. joekarlsson.com (2026-11-06) redirected the bare domain but served `http://www.` as a plain 200, so the "http goes to https" check passed on the host that was tried and failed on the canonical one. HSTS sent over http is ignored by browsers. A browser that visited the site before upgrades http itself, so test with curl or a fresh profile, not your own browser. Behind Cloudflare, origin redirects (NPM "Force SSL", Caddy) never see the http request; turn on "Always Use HTTPS", then purge the cache, since pages already cached for http keep coming back as plain 200s until purged.
- Redirects land in one hop: an old URL goes straight to the final URL, trailing slash included, not through a second slash redirect
- Old URLs redirect with a server 301, not only a meta-refresh page
- `/.well-known/security.txt` with a contact and an `Expires` date, plus a test that fails before it lapses. On GitHub Pages, dot folders are dropped unless the Actions upload sets `include-hidden-files: true` on `upload-pages-artifact`, and a branch-built site needs a `.nojekyll` file; curl the live URL to check (Babel Strip and Linger both served 404 until 2026-12-09)
- RSS or Atom for anything with posts, with `<link rel="alternate">` autodiscovery, and a validator run on it
- Cache-busting on CSS and JS (a content hash in the URL), and long `Cache-Control` on hashed assets, images and video (check the headers; video often comes back with none)

## Dark and light

- Decide: dark only, light only, or both.
- A dark-only site sets `color-scheme: only dark` in `:root` and `<meta name="color-scheme" content="only dark">`, plus `<meta name="darkreader-lock">`. Plain `dark` didn't stop iPhone browsers with their own dark mode (Firefox and Brave for iOS run on Dark Reader) from turning paper-white boxes brown and black text white, on joekarlsson.com (2026-11-05) and Punc (2026-11-06).
- A site with both themes uses `light dark` and real `prefers-color-scheme` styles, with every color from tokens redefined for each scheme
- Test with the system set to light and to dark, and with forced dark mode on (Chromium `--enable-features=WebContentsForceDark`). Emulation is not enough: open it on a real iPhone in Safari and in one browser with its own dark mode.
- Form controls, scrollbars and autofill take the right scheme
- Check images, SVGs and the favicon on both backgrounds

## Security

Static sites have a small attack surface, but these are cheap:

- HTTPS only, with "Enforce HTTPS" on (GitHub Pages) and no mixed content (every `http://` asset is a failure)
- Response headers where the host lets you set them (Netlify `_headers`, Cloudflare, Vercel): `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (deny camera, microphone, geolocation unless used), and `frame-ancestors 'none'` or `X-Frame-Options: DENY`
- GitHub Pages can't set headers. Use a CSP `<meta http-equiv>` as early in `<head>` as possible (it only covers what comes after it), plus `<meta name="referrer" content="strict-origin-when-cross-origin">`. `frame-ancestors`, `report-uri`, `X-Frame-Options` and `Permissions-Policy` don't work from a meta tag; say so rather than claiming clickjacking protection. Put a CDN or worker in front if the site needs them.
- The CSP lists the real third parties (fonts, analytics, CDNs) and nothing wider. No `unsafe-inline` for scripts when it can be avoided (move inline scripts to files, or use hashes).
- Third-party scripts and styles: pinned exact versions, with `integrity` (SRI) and `crossorigin` where the CDN supports it; as few as possible
- `target="_blank"` links carry `rel="noopener noreferrer"`
- No secrets, tokens or private URLs in the client bundle or the repo (`git grep` for keys before the first public push)
- `npm audit --omit=dev` clean for what ships; Dependabot (or Renovate) on. Open `.github/dependabot.yml` and check it names a real `package-ecosystem`: GitHub's starter template leaves it `''`, which looks like it's on and updates nothing.
- GitHub Actions workflows pass [zizmor](https://docs.zizmor.sh): copy `.github/workflows/zizmor.yml` from any of Joe's repos (linger has it), which fails on any finding. Every `uses:` is pinned to a full commit SHA with the version in a comment, checkout sets `persist-credentials: false` (or `true` with a comment, when a later step runs `git push`), the workflow defaults to `permissions: contents: read` and only the deploy job gets `pages: write` and `id-token: write`, and `dependabot.yml` has a `github-actions` entry. Every entry there gets `cooldown: default-days: 7`. Same-repo actions use GitHub's self-repository syntax `uses: $/.github/actions/…` (not `./`), which runs the action at the running commit; actionlint 1.7.12 doesn't know `$/` yet and rejects it. `zizmor --fix=all` does most of this, but read its diff: its cache-poisoning fix adds `lookup-only: true`, which stops the cache from restoring, so skip the cache on release builds instead (`if: ${{ !startsWith(github.ref, 'refs/tags/') }}` plus `# zizmor: ignore[cache-poisoning]`). Re-run zizmor after any hand edit.
- The new repo's GitHub settings match the rest, so `/sync`'s security check (`~/.claude/skills/sync/security-setup-check.sh`) prints no MISSING line for it: secret scanning and push protection, Dependabot alerts and security updates, CodeQL default setup, "Require SHA pinning", a read-only default workflow token that can't approve PRs, private vulnerability reporting, the "Protect default branch" ruleset (blocks force pushes and deletion), and approval for every outside contributor's fork PR workflows. A repo that publishes release files also gets immutable releases and `actions/attest-build-provenance` in its release job (followspot has both).
- User input (search, uploads, forms, URL params) is never written into the page as HTML without escaping. Uploaded files are parsed as data and never executed. Forms post over HTTPS and are validated on the server.
- Scan the live site: Mozilla HTTP Observatory and securityheaders.com. Explain any grade that a static host keeps from being better.

## Domain, DNS and email (Cloudflare)

Every domain Joe owns follows one setup (set up 2026-11-18 on joekarlsson.com, joekarlsson.io, joekarlsson.dev, bechdel.io). A new domain or subdomain gets all of this before launch. Registration stays at Namecheap; DNS lives in Joe's one Cloudflare account. Test against Cloudflare's own nameservers (`dig … @ollie.ns.cloudflare.com`), since a laptop's resolver caches old answers for up to a day after a move.

- **DNS host.** Add the domain to the Cloudflare account on the Free plan, then set Namecheap → Domain → Nameservers → Custom DNS to `ollie.ns.cloudflare.com` and `seamus.ns.cloudflare.com`. Before switching, check Namecheap's Domain tab for "Redirect Email" forwards and recreate them first (moving the nameservers silently turns Namecheap's forwarding off). Delete what Cloudflare's import scan copies over: wildcard `*` records, Namecheap `eforward*` MX, the `spf.efwd.registrar-servers.com` SPF, and any NS records for `registrar-servers.com` inside the zone.
- **Subdomain on GitHub Pages:** a DNS-only (grey cloud) CNAME to `joekarlsson.github.io`, with the domain verified in GitHub (`_github-pages-challenge-joekarlsson` TXT) so nobody else can claim it. Cloudflare's Security Insights flags these as "Unproxied CNAME"; archive those warnings, because proxying breaks GitHub's certificate.
- **Redirect-only domain:** keep proxied A records for `@` and `www` (any address), then Rules → Redirect Rules → "Redirect to a different domain" template, All incoming requests, 301. Use Dynamic `concat("https://target", http.request.uri.path)` when old paths exist on the target, or Static `https://target/` when they don't (a Dynamic expression won't accept a plain string). Namecheap's own URL redirect can't do HTTPS, so don't use it.
- **When a host is retired** (Heroku, Rebrandly, an old VPS), delete its CNAME and A records the same day. A dangling CNAME to a service where the app name can be re-registered lets someone take over the subdomain (bechdel.io had three to Heroku).
- **SSL/TLS → Edge Certificates:**
  - Minimum TLS Version 1.2.
  - Always Use HTTPS on.
  - HSTS on: 12 months, No-Sniff on, Preload off.
  - Include subdomains only when every subdomain serves HTTPS. joekarlsson.com has it; joekarlsson.io doesn't, because of its homelab names.
  - Check with `curl -sI https://domain | grep -i strict` and `curl --tls-max 1.1` (it must fail).
- **Email:** every domain gets Email Routing with a catch-all to joekarlsson1@gmail.com.
  - Order matters: delete the old MX records first. Onboarding refuses to activate while foreign MX records exist.
  - After activation, check the SPF. It must read `v=spf1 include:_spf.mx.cloudflare.net ~all`, because onboarding left bechdel.io's old Namecheap SPF in place.
  - Then edit the catch-all to "Send to an email" and toggle it Active (it starts as Drop / Disabled).
- **DMARC** (`_dmarc` TXT):
  - **Domains that never send mail:** `v=DMARC1; p=reject; adkim=s; aspf=s`.
  - **Domains that send** (the newsletter through Brevo): `v=DMARC1; p=quarantine; rua=mailto:rua@dmarc.brevo.com`, plus Brevo's two `brevoN._domainkey` CNAMEs and the `brevo-code` TXT.
- **DNSSEC:**
  - Cloudflare → DNS → Settings → Enable DNSSEC, then open "DS Record".
  - In Namecheap → Advanced DNS → DNSSEC, turn it on and add the key tag (2371 so far), algorithm "13 ECDSA/SHA-256", digest type "2 SHA-256" and the digest.
  - Check that the registry publishes it: `dig +short DS domain @$(dig +short NS tld. | head -1)`. .com publishes within a minute; .io and .dev take longer.
  - Turn DNSSEC off in Cloudflare and remove the DS before ever moving DNS away again, or the domain stops resolving.
- **Firewall (Pro zones):** Security → Security rules → Deploy managed ruleset → Cloudflare Managed Ruleset. Set the ruleset action to Log for the first week, check Security → Analytics for false positives, then set it back to Default to block. joekarlsson.com went to Log on 2026-11-18 and back to Default on 2026-11-25 (a week of logs was all scanners: /.env, /.git, wp-config backups).
- **Leave off:** Bot Fight Mode, Super Bot Fight Mode and AI Labyrinth. Joe wants search and AI crawlers to read his sites.
- **Search engines and analytics:** follow "Search, analytics and indexing" below. On a site whose tests treat every `.html` file as a page, exclude Google's `google*.html` verification file (bechdel.io's deploy broke on it).
- **After any change,** open Cloudflare → Security insights and clear or explain what's left.
- Source audit: before a site's first launch, and again after it gains a backend, form, upload or other visitor input, run the `security-audit` skill ("security audit this repo, quick profile"; "standard" once there's a backend). Reports go to `~/.local/state/security-audit/<repo>/run-N`, never into the repo, since most of Joe's repos are public. Fix confirmed High/Medium findings before shipping. `/security-review` covers single diffs between audits.

## Consistency

The page should look like one system: every page shares the same building blocks.

- Tokens in `:root` for colors, font families, type sizes, the gutter and a spacing scale (for example 0.25, 0.5, 1, 1.5, 2, 3, 4, 6rem). Grep the CSS for raw hex values and one-off `px`/`rem` margins outside the tokens and fold them in.
- One page header for every major page, sub-pages and the 404 included: same nav position, same page-title style, same column, and the same distance from the top of the viewport to the `h1`. A back link above the header on some pages counts as a second pattern (joekarlsson.com, 2026-11-10: Talks and Resume dropped theirs and light up their parent in the nav instead). Check it by screenshotting the top of each major page at the same viewport side by side, and by a test that measures each page's `h1` top and font size (see "Tests").
- One gutter: every page's content lines up on the same left edge at every width, including full-bleed sections that break out on purpose
- One button style, one link style, one form-field style, one caption style
- Interactive widgets (dialog, drawer, menu, combobox, date input, data table, command palette) aren't hand-rolled from scratch: a React app uses a tested library, and a static site copies that library's keyboard and ARIA behavior in its own markup. Options and when each fits: [ui-component-libraries](ui-component-libraries.md)
- Headings use one case convention, with no terminal periods. Nav labels match the page titles they lead to.
- Vertical rhythm: the same space before every section heading and after every page title, from the spacing scale
- Fonts: only the families the design names, each in its job. Grep for `font-family` values outside the tokens.
- A web font with `font-display: swap` gets a metric-matched local fallback (`@font-face { src: local('Georgia'); size-adjust: …% }`, measured per weight on the page's own lowercase text with canvas `measureText`), or the headline rewraps on a slow phone and shoves the page down. Lighthouse often misses it because the font beats first paint; test it by delaying `*.woff2` in Playwright and summing `layout-shift` (followspot-site, 2026-12-09: 0.056 to under 0.01).
- Run the slop scan in [web-design-no-ai-slop](web-design-no-ai-slop.md)

## Phones

- Screenshot every page type at 390px and 320px wide, full length, and look at it. Also check landscape.
- No sideways scroll (`scrollWidth === innerWidth`). Anything wider scrolls in its own frame and says so. Set `overflow-x: clip` (not `hidden`, which breaks `position: sticky`) on both `html` and `body`, and never size anything in `100vw` (it includes the scrollbar); use `width: 100%`.
- Display headings carry `overflow-wrap: break-word; min-width: 0` so one long word can't push the page sideways at 320px.
- When text doesn't fit on a small phone, change the layout before the text: fewer grid columns (`repeat(auto-fill, minmax(<min>, 1fr))`, capped with `max(<min>, (100% - gaps) / 3)`), a deliberate wrap (four nav links as a 2-by-2 grid), or stacking. Smaller text is the last resort. Bechdel shrank its tape titles to 13px and its nav to 15px at 320px to pass a layout test; the fix that stuck lets the shelf drop to two columns below about 385px and keeps every title at 17px.
- Tap targets of at least 24px (WCAG 2.2), 44px for primary actions, with space between them
- Copy works for touch: "tap", not "click" or "drop" on its own; nothing that only works on hover
- Text at least 16px; form inputs at least 16px so iOS Safari doesn't zoom on focus
- Use `svh`/`dvh`, not `vh`, for screen-height layouts (iOS toolbars). Respect `env(safe-area-inset-*)` for anything fixed to an edge.
- A canvas or map with `touch-action: none` must leave page above and below it to scroll by, and the wheel only zooms with Ctrl or a pinch
- Long lists and pages: a phone shouldn't have to scroll through everything (a "show more", pagination or shorter sections)
- Anything shown only above a breakpoint (a sidebar table of contents, a filter rail, hover previews) gets a stand-in below it. joekarlsson.com hid its post contents at `xl` only, so phones and laptops under 1280px had none on a 23-minute post; it now folds into an "On this page" `<details>` above the text.
- Padding that makes a tap target big on phones often gets stripped at `md:` (`md:p-0`), leaving a 22px icon on desktop. Measure targets at every width, not just the phone one.
- Real device pass: iPhone Safari and one other browser (Chrome or Firefox), dark mode on

## Big screens

Joe works on a 4K ultra-wide. A layout that only looked right at 1280px fails there, so check the top end as hard as the phone end.

- Screenshot every page type at 2560px wide (and 1280px), and look at it. At 2560 nothing should run from screen edge to screen edge except deliberate full-bleed bands (a footer color, a background).
- One centered column for the whole site, the way joekarlsson.com does it: a `--page-max` token (about 1440px) and padding of `max(var(--gutter), calc((100% - var(--page-max)) / 2))` on the header, `main` and footer. Every page uses it, set once in the shared CSS, never per page. Background bands stay full width; their content sits in the column.
- Grids of images or cards don't stretch without limit. `repeat(auto-fit, minmax(X, 1fr))` with a handful of items blows each one up on a wide screen (four book covers became posters). Cap the column (`minmax(230px, 300px)`) or the item's `max-width`. Tracks that hold images use `minmax(0, 1fr)`, not bare `1fr`, so a wide image can't blow its column out.
- Use the room: on a computer, show more per page than a phone does (Punc: 72 books a page on a computer, 24 on a phone; pick a count that divides evenly into the likely column counts).
- Pagination lists many page numbers on a computer (all of them when they fit in a row or two) with compact buttons (about 2.5rem), not "1 2 3 … 41" with huge buttons. A phone gets a few either side of the current page.
- Measure line length: body text stays under about 70ch even inside the wide column. Résumés, gear lists and section intros are where it slips (joekarlsson.com /resume/ ran 115 characters a line until capped at `max-w-[65ch]`).
- The homepage is the page most likely to skip the column: its sections get written outside the shared container. At 2560 check that the nav is still on the first screen and every section sits in the column.
- Huge display titles sized to fill a panel (`100cqw / ratio`) need a measured ratio: wide letters (W, M) overflow an estimate. Compare the title's text box to its panel at 1440 and 390.

## Platform standards

- Run the `web-standards-reviewer` agent in full mode on the built site: it checks HTML, CSS, accessibility, security, forms and every hand-built widget against Google's Modern Web Guidance ([modern-web-guidance](modern-web-guidance.md)) and flags JS the platform now does natively. Fix its High and Medium findings and turn the testable ones into tests.

- Run the `agent-readiness-reviewer` agent on the live site: it checks whether AI crawlers, AI search and browser agents can reach, read and use the site, against the evidence-graded standard in [agent-readiness](agent-readiness.md). Fix its High and Medium findings; Tier 3 items (WebMCP, AI preference signals) stay optional.

## Accessibility

- Automated: axe (`@axe-core/playwright`, tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`, `best-practice`) on every page type, in the e2e suite, with zero violations. Pin the axe version. The WCAG tags alone passed Pearl's home page with two regions sharing one name (`landmark-unique`). axe only scans what's on screen at load, so open each dialog or menu once and scan it too. axe can't see a `<dialog>`'s `::backdrop` and measures contrast against the page behind it, so check a contrast failure inside a modal with a screenshot before fixing it. It catches only about a third of problems, so the manual pass still matters.
- A skip link, landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, headings in order
- Keyboard only: every control reachable in a sensible order, visible focus, nothing trapped, and focus never hidden under a sticky header (WCAG 2.2, 2.4.11)
- Anything shown on hover is also shown on `:focus-visible` (heading `#` anchors at opacity 0 were ~30 invisible Tab stops a post). A menu closes when focus leaves it.
- Nothing transparent sits over a link: a huge display title's line box can swallow clicks on the back link above it. Hit-test the middle of each link with `elementFromPoint`.
- Run the `design-reviewer` agent (`~/.claude/agents/design-reviewer.md`) on every page type before launch: it covers the UX laws (`ux-laws.md`), the slop rules and this checklist's phone, big-screen and accessibility items with measurements, and turns up what a single-page review misses. Turn each of its measurable findings (tap targets, header position, overflow) into an e2e assertion so it stays fixed; the joekarlsson.com tap-target test caught a 42px contents link the same day it was added.
- Screen reader pass with VoiceOver on the main flow (iPhone and Mac)
- Alt text that says what the image means, `alt=""` on decoration; canvases and charts get a text description or a table
- Charts, data tables, diagrams and animated figures: run the `dataviz-reviewer` agent (`~/.claude/agents/dataviz-reviewer.md`, standard in [dataviz-sources](dataviz-sources.md)) on each page that has one. It checks every number against the data, the framing a skeptical reader will attack, contrast, phone layouts and alt text. Fix its High and Medium findings before launch, and again whenever a figure changes.
- Body text contrast at least 4.5:1, large text and UI parts at least 3:1, in every theme
- Zoom to 200% and reflow at 320px without losing content
- `prefers-reduced-motion` stops ambient animation; nothing flashes
- Content is visible with JavaScript off: a reveal class that sets `opacity: 0` or `visibility: hidden` and waits for a script ships a blank page when the script fails. Hide only under a class the script adds (`.js .reveal`), or animate from visible with `@starting-style`. Check by loading the page with JS disabled.
- Form fields have labels; errors are announced; status changes use `aria-live`

## Performance

The standard, with sources, is [web-performance](web-performance.md); the `performance-reviewer` agent applies it. Before launch:

- Run the `performance-reviewer` agent in full mode on the live site plus the repo. Fix its High and Medium findings, turn each measurable one into a gate (a Lighthouse CI metric assertion, an e2e check, a WebKit smoke page), and bring Joe its re-architecture recommendations to decide on.
- Core Web Vitals good at the 75th percentile, phone and desktop separately: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1. New sites have no field data yet, so the lab runs stand in until CrUX does.
- Always read the mobile run, never only desktop: joekarlsson.com scored 99 on desktop and 82 on mobile with a 4.6s LCP on the same page.
- Lighthouse mobile run on each page type: performance, accessibility, best practices and SEO all above 90, or a reason why not, against the live URL as well as the build (the CDN, compression and cache headers only show up live).
- Lighthouse CI asserts the metrics (LCP, CLS, TBT) next to the category scores, from measured medians; a WebKit smoke run loads the heaviest pages as an iPhone, since Lighthouse can't see iPhone crashes.

## SEO and content

- One `h1` per page that says what the page is; descriptive link text (not "click here")
- Internal links between related pages; no orphan pages
- Registered in Search Console, Bing and Plausible, with the sitemap submitted: follow "Search, analytics and indexing" below. Check the coverage report a few days after launch
- Spelling and grammar checked; no placeholder text; copy run through the `humanizer` skill
- A privacy note if the site collects anything (analytics, uploads, forms)

## Tests

Automate what can drift, so the checklist stays true after launch. Run them in CI before every deploy.

- **End to end (Playwright):** one smoke test per page type (it loads, no console errors, no failed requests, nav works), and one test per interactive feature (search, filters, uploads, downloads, share buttons, zoom). Run them in a desktop project and a phone project (an iPhone in WebKit and a Pixel in Chromium).
- **Metadata:** a test over every built page (not a sample of page types) that it has a title, a description under ~160 characters, a canonical, an og:image that exists, the color-scheme and darkreader-lock metas, and exactly one `h1`; that no two indexable pages share a title or description; and that the sitemap matches the indexable pages both ways. Content pages break these one at a time: a Markdown `# ` heading in a post body adds a second `h1`, and imported posts bring 200-character descriptions.
- **Images in content:** Markdown and CMS images get `width`/`height` too, not just images from components. Unsized images in post bodies are the usual source of CLS on a blog.
- **CI runs the browser tests:** the e2e, axe and header tests run in CI, not only on a laptop. A suite that only runs locally stops running.
- **Header consistency:** a test that loads each major page at one viewport and asserts the same `h1` font size, the same `h1` top offset and the same nav position
- **Visual regression:** `toHaveScreenshot` for each page type at phone and desktop width, with animations disabled, changing content masked, a small `maxDiffPixelRatio`, and baselines from one pinned browser. Prefer element screenshots (header, a card, the footer) to whole pages, so one change fails one test. Commit every baseline: with `updateSnapshots: 'missing'` a baseline that isn't in the repo is drawn fresh on each CI run and the test always passes (Bechdel ran ten such tests for weeks). Check a new baseline catches a change by breaking the style once (a red background, not a near-black one: the per-pixel `threshold` ignores small shade shifts).
- **Accessibility:** the axe test above, plus what axe can't see (pearl-site `preview/tests/a11y.spec.mjs` is the model): every page with WCAG 1.4.12 reader spacing injected (no sideways scroll, no text cut off by its box or covered), a Tab walk of every page (each stop has a visible focus ring and comes on screen, and Tab leaves the page without revisiting a stop), and `emulateMedia({ forcedColors: 'active' })` checking that every button drawn by its fill keeps a border (pearl-site 2026-12-11: product thumbnails had no focus ring, the sticker sheet put its buttons in the Tab order twice, every buy button lost its edge)
- **Uncaught errors:** the smoke test listens for `pageerror` as well as console errors; an uncaught exception is not a console message (pearl-site missed it until 2026-12-10)
- **Served headers:** where the host sets headers (Cloudflare `_headers`, a Worker, Caddy), a test fetches every page and the 404 and checks the security headers came back, not just that the config file has them
- **Links:** a link checker over the built site (lychee, or a crawl in Playwright) for broken internal and external links, run weekly on a schedule as well as on push, since outside links die between commits. lychee needs `--root-dir` for root-relative links, and its action can't run in a `container:` job. Sites that block checkers (Instagram answers 429) go in `exclude` with a dated reason.
- **Secrets and dependencies:** a gitleaks scan of the whole history (`fetch-depth: 0`) and an osv-scanner scan of every lockfile, on push, pull request and weekly; a dismissed advisory goes in `osv-scanner.toml` with `ignoreUntil` and the reason. pearl-site `.github/workflows/audit.yml` is the model.
- **Types and dead code:** `astro check` (or `tsc --noEmit`) and `knip` in CI
- **Phones:** the no-sideways-scroll test on every page type at 390px and 320px
- **Big screens:** at 2560px, a test that every page's `main` content stays inside the centered column (no element's box left of or right of it), and visual baselines at a wide viewport for the front page
- **Unit tests** for logic with branches, loops, parsing, math or money, next to the code
- **Coverage:** measure it (`jest --coverage`, `c8`, or Playwright's JS coverage) and read the report for untested risky code rather than chasing a percentage. Every bug fix leaves a test behind.

## Search, analytics and indexing

Every public host goes in Plausible and Bing. Only content sites go in Search Console (Joe, 2026-11-18):

| Host | Plausible | Bing | Search Console |
|---|---|---|---|
| **Content site** (a project, post or page meant to be found) | yes | yes | yes |
| **Public infrastructure** (Plausible, Seer at requests, Postiz, listmonk, link pages, admin UIs) | yes | yes | no |
| **Redirect-only host** (bechdel.io, joekarlsson.io, joekarlsson.dev apex) | no pages to track | no | no |

- **Public infrastructure** stays out of search results: send `X-Robots-Tag: noindex, nofollow` on every response. Behind NPM, put `more_set_headers 'X-Robots-Tag: noindex, nofollow';` in the host's advanced config. `add_header` is dropped inside `location /`, because NPM's `proxy.conf` sets its own `add_header`. Check with `curl -sI`. A robots.txt `Disallow` alone doesn't keep a linked URL out of results, and it stops Google from ever seeing the noindex.
- **Stale demos** still served from archived repos get no property of their own. The Domain property already covers them. Leave them up unless Joe asks.
- **Never Google Analytics.** Plausible only.

For a content site on a joekarlsson.com subdomain (public infrastructure skips steps 1, 2 and 6):

1. **Search Console** on Joe's personal Google account (`search.google.com/u/1/`): `sc-domain:joekarlsson.com` is verified by the apex TXT record in Cloudflare, so keep that record. Add the URL-prefix property `https://<sub>.joekarlsson.com/`; it auto-verifies. A new apex domain needs its own Domain property: pick "Any DNS provider" and add the TXT record by hand in the Cloudflare dashboard, rather than letting Google sign in to Cloudflare.
2. **Sitemap:** submit it in that property.
3. **Bing Webmaster Tools** (same Microsoft login as the other sites): a content site comes in through Add a site, Import from Google Search Console (a read-only Google consent; tick only the new site). It needs no tag and Bing picks up the sitemap from Search Console. Public infrastructure isn't in Search Console, so add it by hand and verify it with Bing's CNAME record in Cloudflare DNS, which needs no change to the app. Submit the sitemap if the host has one.
4. **Plausible tag:** copy `analytics.js` from a recent site (`nothing-but-corners/analytics.js` or `linger/analytics.js`). It skips bots and headless browsers and sends `404` and `JS Error` events. Set `data-domain` to the exact host, load the script on every page including the 404, and allow `https://plausible.joekarlsson.io` in the CSP's `script-src` and `connect-src`. Outbound links, downloads and key buttons get tagged as events. An infrastructure app Joe doesn't build gets the tag through its own custom-script setting where it has one (listmonk's `appearance.public.custom_js`). Check the app doesn't already send to Plausible before adding another tracker: a second one double-counts (listmonk, 2026-11-12).
5. **Plausible site:** create it in the Plausible UI with the same domain. Add a goal for every custom event the tag sends, and register every event prop under Custom properties, or the dashboard can't break events down by it. CE has no Sites API. A tag without a site silently drops every event: six sites lost their data this way until 2026-11-18.
6. **Link Search Console in Plausible:** Settings, Integrations, Continue with Google, then pick the josephcarlson1 account. The "Google hasn't verified this app" screen is Joe's own OAuth client, so continue. Pick the matching URL-prefix property and Save.
7. **Copy:** if the site, its README or its works page on joekarlsson.com (`src/data/projects.ts`) says there are no analytics, change that text in the same change.
8. **Verify:** open the live site in a normal browser and see the visit in Plausible's realtime view. The link shows in Plausible's database: `select s.domain, g.property from sites s left join google_auth g on g.site_id = s.id;` on `plausible-plausible_db-1`.

Explain any OAuth consent screen to Joe before clicking through it. Each one should name exactly what it grants.

## Monitoring

- 404s show up somewhere (a Plausible event on the 404 page)
- An uptime check on the live URL for anything people rely on
- JS errors on the live site get noticed (a `window.onerror` event to analytics, or an error tracker)
- Tracking stays alive: the homelab health check `checks/plausible.sh` (daily, and Phase 0 of joekarlsson.com's `/analytics`) checks every Plausible site for the tag, a working Search Console link, and a link at all on joekarlsson.com content sites

## After launch

- After every push, confirm the deploy that carries your commit finished (`gh run list`), then load the live page at 2560px and phone width before saying it shipped. GitHub Pages cancels an in-progress deploy when a newer push lands, so a pushed commit may not be live yet; the user may also need a hard refresh.
- Share a real link on one network and look at the card
- Open it on a real phone, in dark mode, on cellular
- Check Search Console and analytics after a few days
