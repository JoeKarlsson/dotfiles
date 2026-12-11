# Astro scripts under a strict CSP

**Scope:** Astro sites whose Content-Security-Policy has `script-src 'self'` with no `'unsafe-inline'` (pearl-site does; check `public/_headers`). Not sites without a CSP.

- A component `<script>` that's small gets inlined into the HTML as `<script type="module">…</script>`, and the CSP blocks it. The build passes and the page fails silently except for one console error. Put the code in an existing `src/scripts/*.js` that the layout loads with `?url`, or check `dist/*.html` for inline `<script type="module">` after building.
- Several classic `<script src defer>` files share one global scope: a second file declaring `const still` throws "Identifier has already been declared" and none of it runs. Wrap the extra file in `(() => { … })()`, or fold it into the existing script.
- On a phone-first page, a new script request can count against Lighthouse's simulated LCP (2026-12-10, pearl-site: +0.2-0.4 s from one 4 KB deferred script). Measure before and after; folding it into the existing script removed the cost.

Learned 2026-12-10 building pearl-site's motion layer: all new tests failed until both were fixed.
