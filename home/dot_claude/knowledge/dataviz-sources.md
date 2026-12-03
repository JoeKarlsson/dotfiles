---
type: Rule
title: "Data graphics: sources and checkable rules for charts, tables and motion graphics"
description: "Read before making, changing or reviewing any chart, graph, data table, diagram, data graphic or animated figure on a website, post, newsletter, paper or talk: 81 third-party sources (Tufte, Cleveland & McGill, Heer & Bostock, Wilke, Few, Cairo, Munzner, the FT, Economist, Pew, Urban Institute and Our World in Data desks, Datawrapper, Chartability, WCAG, peer-reviewed perception, deception, causation, uncertainty and animation research) turned into 193 checkable rules, a review checklist, where the sources disagree, and what real readers attacked on a chart that drew a pile-on. The standard the dataviz-reviewer agent applies."
tags: [dataviz, charts, tables, accessibility, color, motion, honesty, uncertainty, scatterplots]
sources:
  - {resource: "Research 2026-12-03: four parallel tracks (canon and perception, newsroom practice, tables/color/accessibility/phones, motion/deception/causation/uncertainty), every source opened and graded read, excerpt or record"}
  - {resource: "Joe, 2026-12-03: after readers on Threads picked apart the script-vs-screen post's charts, research 40 expert sources on data visualization and build a subagent that checks every chart, table, graphic and motion graphic before it ships; then make it a global site reviewer"}
generated: {by: claude-code, at: "2026-12-03T14:00:00-06:00"}
stale_after: "2027-06-03T00:00:00-06:00"
---

# Data graphics sources and checkable rules

The standard the `dataviz-reviewer` agent (`~/.claude/agents/dataviz-reviewer.md`) applies to every chart, data table, diagram, data graphic and animated figure on any of Joe's sites, posts, newsletters, papers and talks. It was built for joekarlsson.com (hand-drawn cut-paper SVG charts on black with a hot-pink accent, separate phone layouts, build-in motion, hover cards), so the dark-background rules in Part C speak to that look; on a light site, read them the other way round.

Why it exists: on 2026-12-03 readers on Threads picked apart joekarlsson.com's script-vs-screen charts after they shipped. Its "Calibration" section below groups what they actually said.

Researched 2026-12-03 in four tracks, each by a separate agent that opened every source with WebFetch. All are third-party: named experts, books, peer-reviewed research, newsrooms, universities and the W3C. No charting-tool product docs (one Datawrapper announcement is cited only to show a disagreement), no SEO listicles, nothing from Joe's own sites.

"Verified" on each source: **read** = text fetched and read; **excerpt** = rules come from an abstract, a section, the author's slides or a quoted passage; **record** = existence confirmed only, so no rule rests on it alone.

## How to cite

Sources keep their track's ID (A1-A18, B1-B22, C1-C26, D1-D18). Rules carry their track's letter: **RA** canon and perception, **RB** newsroom practice, **RC** tables, color, accessibility and phones, **RD** motion, deception, causation and uncertainty. Cite a finding as `RB13 [B9][B13]`.

84 entries, 81 distinct sources: three appear in two tracks (A8 = D7 Correll et al., A13 = D11 Kong et al., C24 = D5 Tse). Four are record only (A18, B21, C20, D8). Where tracks give the same rule, both IDs are listed in the checklist below.

**Precedence.** The repo's `DECISIONS.md` (Joe's standing verdicts) outranks every rule here. On joekarlsson.com the black page, the pink, the cut-paper look, crayon marks, the JK watermark, build-in motion and hover cards are his calls. Review how well a figure works inside a site's chosen look, and when a rule conflicts with a verdict, name the conflict and follow the verdict.

## Review checklist

The rules that matter most, in the order the reviewer works. Each line points at the full rules below.

1. **The claim.** The title or caption states the finding as a sentence, and never claims more than the data shows, exceptions included: RA40, RA41, RB1, RB4, RD22, RD23. The measure, units and scope sit in a subtitle or note: RB2, RB15.
2. **Association, not cause.** A correlation chart says it shows association, uses no causal verbs, and names the likely third variables: RB27, RD18, RD21. Aggregates (medians per band) don't make the link look stronger than the raw points do: RD19, RD20, RA48.
3. **The denominator and the spread.** n for every group or band, spread or raw points behind every median, small groups marked or dropped, intervals labelled: RA39, RB13, RB14, RB23, RD24, RD25, RD29, RA4, RA5, RA26.
4. **Method and source on the figure.** A source line, and a short note on any method that changes the reading (how a share was computed, what was excluded, how quality was checked); data offered next to the chart: RB10, RB11, RB17, RB28, RB30, RC33.
5. **The screenshot test.** The figure image alone carries title, measure, n, method note, source and the site's name, because it will travel without the post: RB33, RB34, RB35. Most misleading charts on social media are real charts reframed, and the errors are reasoning errors (causation, cherry-picking, mismatched data), not axis tricks [B13].
6. **The skeptical reader.** Anticipate the hostile reading and answer it on the chart or right beside it: RB37, RB31, RB32.
7. **Chart choice and encoding.** The chart fits the relationship; the outcome is on the y axis; position on a common scale for the main comparison; no pies, 3D or dual axes: RA1-RA10, RA20, RB18, RB29, RD15.
8. **Axes and bins.** Bars start at zero; non-zero ranges are labelled and fit the effect; truncation isn't fixed by a break glyph; equal-width bins with a stated reason for the cut points: RA11-RA19, RB25, RD12-RD17, RD28, RB20.
9. **Scatters.** No ink blob, a few named points annotated, trend lines styled as estimates with their method: RA24, RA25, RB5, RB8, RB19, RB21, RB22, RB24.
10. **Labels and annotation.** Direct labels over legends, sorted categories, horizontal text, short annotations next to their data: RA22, RA23, RA32-RA38, RB6, RB7, RB26, RB44.
11. **Tables.** Table only when readers look things up; numbers right-aligned in tabular figures with equal decimals; light rules; sorted by the value that matters; real table markup: RC1-RC13, RA55.
12. **Color.** One accent for the point, gray for context, color never the only cue, CVD-safe, marks 3:1 and text 4.5:1 against the page background, in every color scheme the site has: RC14-RC29, RC50-RC56, RA28-RA31, RB41, RB42.
13. **Phones.** A redesigned phone layout, no text under 12px, nothing hidden behind hover, tap targets 24px, the same takeaway as desktop: RC30, RC31, RC40-RC49, RA37, RA51, RA52.
14. **Alt text.** Chart type, data, the main pattern and key numbers; interpretation stays in the body text: RC34-RC37, RB38.
15. **Motion.** Animate only a change in the data, keep marks bound to the same datum, stage transitions about 1 s each, end on the full chart, pausable, never the only way to compare: RD1-RD11, RC38, RB45.
16. **The hand-drawn style.** Wobble never moves a mark off its data position or changes a length, decoration stays off the data, sketchiness never stands in for uncertainty: RA53, RA54, RD31-RD37.

## Calibration: what readers actually said

joekarlsson.com's script-vs-screen post's Threads thread (December 2026, about 16,000 views, 35 replies) is the case this reviewer was built from. Grouped, most common first. It is one worked example, not a template: the objections that matter follow from each site's own data and method (on Punc, OCR noise and mixing Gutenberg texts with HathiTrust counts, not subtitles). Use it for the kinds of reply readers post, and add a new case here whenever a figure draws real replies:

1. **The measure isn't what the label says** (about 10 replies): subtitles are condensed for reading speed, made by post-production assistants, and better on bigger budgets, so "script kept" might measure subtitlers. The post answered this in prose, but nothing on the charts said how the measure was checked. Check the instrument before the chart: RB11, RB28, RB33.
2. **Weak link, and which way it runs** (about 10): "barely a correlation", "the distribution looks vertical", "bad scripts get rewritten and still fail". The title said more than a correlation of 0.26 (about 6.5% of the variance) carries. RA41, RB4, RB27, RD18, RD21, RD22.
3. **The summary marks did the work** ("those pink lines are doing a lot of work"): median steps drawn without the spread behind them made a cloud look like a staircase. RA48, RB23, RD19, RD24.
4. **Which version of the script** (4): shooting script, writer's draft or fan transcript. One cited outlier (Interstellar, 9%) turned out to be an undated early draft. Check every named outlier's provenance before it goes on a chart. RB28, RB30.
5. **Axes the wrong way round** (3): the outcome belongs on the y axis. RA3, RB18.
6. **What's left out** (3): dialogue only, so cut action lines and reordered scenes don't count. Say what the measure can't see on the figure. RB11.
7. **Breakdowns asked for** (2): by genre, and for writer-directors. RA45, RB12.
8. **Unlabelled outliers** ("I need to know what the movie in the top left was"). RB5, RB24.

## Part A: Canon and perception (chart choice, encoding, axes, labels, comparison)

Researched 2026-12-03. Every source below was opened; the "Verified" tag says how much of it was actually read. Quotes are copied from fetched text only.

### Sources

**A1. Graphical Perception: Theory, Experimentation, and Application to the Development of Graphical Methods** - William S. Cleveland & Robert McGill (Journal of the American Statistical Association 79(387):531-544, 1984). DOI https://doi.org/10.1080/01621459.1984.10478080 ; ranking as taught at https://info3312.infosci.cornell.edu/slides/04-graphical-perception.html. The founding experiment ranking how accurately people decode position, length, angle, area and color. _Verified: excerpt_ (full text behind JSTOR; the ranking is from the Cornell INFO 3312 course slides, Healy [A4] and Heer & Bostock's replication [A2]. Ranking as given there: 1 position on a common scale, 2 position on non-aligned scales, 3 length/direction/angle, 4 area, 5 volume/curvature, 6 shading/color saturation. The paper proposes dot charts as replacements for weaker forms, per its abstract.)

**A2. Crowdsourcing Graphical Perception: Using Mechanical Turk to Assess Visualization Design** - Jeffrey Heer & Michael Bostock (ACM CHI 2010, pp. 203-212). https://homes.cs.washington.edu/~jheer/files/2010-MTurk-CHI.pdf. Peer-reviewed replication of A1 plus new experiments on area, gridline contrast, chart height and gridline spacing. _Verified: read_ (PDF text extracted).

**A3. Fundamentals of Data Visualization** - Claus O. Wilke (O'Reilly, 2019; free online). https://clauswilke.com/dataviz/ . Chapters read: proportional-ink, visualizing-amounts, visualizing-associations, overlapping-points, visualizing-trends, boxplots-violins, visualizing-uncertainty, figure-titles-captions, balance-data-context, redundant-coding, small-axis-labels, color-pitfalls, no-3d, telling-a-story. UT Austin professor; the most rule-dense free text in the field. _Verified: read._

**A4. Data Visualization: A Practical Introduction, ch. 1 "Look at data"** - Kieran Healy (Princeton University Press, 2018; free online). https://socviz.co/01-look-at-data.html (the old URL socviz.co/lookatdata.html now 404s). Duke sociologist; the chapter summarizes the perception literature (Cleveland & McGill, Munzner, Bateman et al. on chartjunk, Gestalt). _Verified: read._

**A5. Eenie, Meenie, Minie, Moe: Selecting the Right Graph for Your Message** - Stephen Few (Perceptual Edge, Sept 2004). https://www.perceptualedge.com/articles/ie/the_right_graph.pdf. Few's seven quantitative message types and which marks fit each; Few is the author of Show Me the Numbers. _Verified: read_ (PDF text extracted).

**A6. Dual-Scaled Axes in Graphs: Are They Ever the Best Solution?** - Stephen Few (Perceptual Edge, Visual Business Intelligence Newsletter, March 2008). https://www.perceptualedge.com/articles/visual_business_intelligence/dual-scaled_axes.pdf. _Verified: read._

**A7. Edward Tufte on baselines ("baseline for amount scale")** - Edward Tufte (edwardtufte.com, comment dated 18 Oct 2001). https://www.edwardtufte.com/?p=538 . Plus The Visual Display of Quantitative Information (Graphics Press, 1983/2001), whose data-ink and chartjunk rules are quoted in A3, A4 and A8. _Verified: read_ (the website comment); _excerpt_ (the book, through A3/A4/A8 quotations).

**A8. Truncating the Y-Axis: Threat or Menace?** - Michael Correll, Enrico Bertini, Steven Franconeri (ACM CHI 2020). https://arxiv.org/abs/1907.02035. Crowdsourced experiments on truncated axes, plus a survey of what Huff, Tufte, Cairo, Bergstrom & West and others say about zero. _Verified: read._

**A9. Ten Simple Rules for Better Figures** - Nicolas P. Rougier, Michael Droettboom, Philip E. Bourne (PLOS Computational Biology 10(9): e1003833, 2014). https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003833. _Verified: read._

**A10. Points of View: Bar charts and box plots** - Marc Streit & Nils Gehlenborg (Nature Methods 11:117, Feb 2014). Copy read at https://data.jku-vds-lab.at/papers/2014_PoV_bar_charts_and_box_plots.pdf (author's lab). Nature Methods' long-running visualization column. _Verified: read._

**A11. Points of View: Labels and callouts** - Martin Krzywinski (Nature Methods 10:275, April 2013). Copy read at https://senlab.mgh.harvard.edu/wp-content/uploads/2020/12/labels.pdf. _Verified: read._ (The companion column "Axes, ticks and grids", Nat Methods 10:183, 2013, https://www.nature.com/articles/nmeth.2337, is paywalled: _record_ only.)

**A12. Beyond Bar and Line Graphs: Time for a New Data Presentation Paradigm** - Tracey L. Weissgerber, Natasa M. Milic, Stacey J. Winham, Vesna D. Garovic (PLOS Biology 13(4): e1002128, 2015). https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002128. Systematic review of 703 papers on summary-bar figures hiding small-sample data. _Verified: read._

**A13. Frames and Slants in Titles of Visualizations on Controversial Topics** - Ha-Kyung Kong, Zhicheng Liu, Karrie Karahalios (ACM CHI 2018). https://mail.zcliu.cs.umd.edu/vistitles/CHI18-VisTitles.pdf. Experimental evidence that a chart's title sets what readers take away. _Verified: read._

**A14. Visualization Analysis and Design** - Tamara Munzner (CRC Press / A K Peters, 2014). Book page https://www.cs.ubc.ca/~tmm/vadbook/ ; author's full lecture slides https://www.cs.ubc.ca/~tmm/talks/vad/vadallslides-2021.pdf. UBC professor; channel effectiveness rankings and "rules of thumb" (ch. 5-6). _Verified: excerpt_ (author's own slides, not the book text).

**A15. Bar charts must have a zero baseline** - Cole Nussbaumer Knaflic (storytellingwithdata.com, Sept 2012). https://www.storytellingwithdata.com/blog/2012/09/bar-charts-must-have-zero-baseline. Author of Storytelling with Data (Wiley, 2015). _Verified: read._

**A16. How Charts Lie: Getting Smarter about Visual Information** - Alberto Cairo (W. W. Norton, 2019). Introduction pp. 1-7 read at https://lanekenworthy.net/wp-content/uploads/2020/02/reading-cairo2019pp1to7.pdf (course reading); his zero-baseline rule is quoted verbatim in A8. University of Miami Knight Chair in visual journalism. _Verified: excerpt._

**A17. Lecture notes "Graphical perception"** - Michael Friendly (York University, PSY 6135). https://friendly.github.io/6135/lectures/GraphPerception.pdf. Statistician and historian of graphics; summarizes A1/A2/A14 into encoding lessons. _Verified: read._

**A18. An Economist's Guide to Visualizing Data** - Jonathan A. Schwabish (Journal of Economic Perspectives 28(1):209-234, 2014). https://www.aeaweb.org/articles?id=10.1257/jep.28.1.209. Three principles: show the data, reduce the clutter, integrate the graphics and text. _Verified: record_ (AEA page fetched; the free PDF returned 403 and the three principles come from search snippets only; no rule below rests on it alone).

Not used (record only, nothing fetched worth citing): Kosslyn, Graph Design for the Eye and Mind; Bertin, Semiology of Graphics; Ware, Information Visualization: Perception for Design.

### Rules

Each rule is a check a reviewer can run on the rendered chart. Source tags in brackets; "why" after the dash.

#### Chart choice

RA1. Name the one relationship the chart shows (nominal comparison, ranking, time series, part-to-whole, deviation, distribution, correlation) and confirm the chart type fits it [A5][A9] - Few's mapping: ranking and nominal comparison = bars or dots; distribution = histogram/frequency polygon; correlation = scatter plot "points and a trend line"; time = lines with time on the horizontal axis.
RA2. Two quantitative variables go in a scatter plot, not in bars of binned summaries, unless the binning is the point and is stated [A5][A3] - only a point can encode the intersection of two quantitative scales (Few); Wilke: plot the raw data "rather than abstract, derived quantities."
RA3. Put the outcome (the variable being explained) on the y axis and the explanatory variable on the x axis [A3] - readers read "y against x"; swapping them flips the implied causal story.
RA4. A bar may show a count or a total; a bar showing a mean or median of sampled data needs the spread shown too, or should be a box plot / dots with intervals [A10][A12][A3] - "Bar charts are appropriate for counts, whereas box plots should be used to represent the characteristics of a distribution" (Streit & Gehlenborg); many different distributions produce the same bar (Weissgerber).
RA5. With small groups (roughly under 10-20 items per group) show every observation as dots (jittered strip / univariate scatter), not only a summary [A12][A3] - "summary statistics are only meaningful if there are enough data to summarize" (Weissgerber); Wilke: plot raw points when data are too sparse for violins.
RA6. When a bar chart's bars would all be long and nearly equal, switch to a dot chart with a tightened range [A3][A1] - dots don't need a zero baseline and make small differences visible; Cleveland & McGill offered dot charts as the replacement form.
RA7. No pie, donut, bubble-size or area encoding for a comparison the reader is meant to judge precisely [A1][A2][A3][A9] - area and angle rank below position and length; Heer & Bostock confirmed area judgments are worse than angle and position; Wilke: bubble-size differences "are harder to perceive."
RA8. No 3D, no perspective, no depth effects unless the data are physically 3D [A3][A9][A14] - projection "distorts the data" (Wilke); "No unjustified 3D" (Munzner).
RA9. No dual y-axes; use two aligned panels or index both series to a common scale [A6] - every dual-axis design invites magnitude comparisons between unrelated scales, which Few calls "meaningless"; he could find no case it was the best solution.
RA10. Many states or many series changing at once: use small multiples, not animation [A14] - "Eyes beat memory": comparing side-by-side views beats comparing to memory; animation is fine for a choreographed transition between two states.

#### Axes and scales

RA11. Bars start at zero (or at 1 on a log scale) [A3][A10][A15][A8] - bar length must be proportional to the value ("proportional ink"); Wilke: "Bars on a linear scale should always start at 0"; "Bars on a log scale represent ratios and must always start at 1."
RA12. Any shaded area (bar, band, filled area) has area proportional to the value it encodes [A3] - "The sizes of shaded areas in a visualization need to be proportional to the data values they represent."
RA13. Lines and dots may use a non-zero baseline, but the axis range must be labeled and should match the size of effect that matters [A3][A7][A8][A15][A16] - see disagreements; Correll et al.: "consider the scale of the meaningful effect sizes and variation."
RA14. A truncated axis is not fixed by a break symbol: if the exaggeration matters, change the range [A8] - truncation's effect on perceived effect size persisted "even for designs with explicit visual cues that indicate truncation has taken place."
RA15. Every axis has a title naming the variable and its unit, unless the tick labels are self-explanatory (years, names) [A3] - "it is a bad practice to make your readers guess what you mean."
RA16. Interval bins (rating bands, % kept bands) are equal-width, or unequal widths are called out [A5] - Few: the "most common mistake" with interval scales is unequal intervals, which changes the message.
RA17. The aspect ratio doesn't manufacture a trend: check the slope impression at the phone width and the desktop width [A4] - "The estimation of rates of change in lines or trends is strongly conditioned by the aspect ratio of the graph."
RA18. A paired comparison (script vs screen, before vs after) on a scatter gets an x = y diagonal reference [A3] - systematic differences show as points shifted off the diagonal; Wilke prefers the diagonal to a grid here.
RA19. A deviation chart always shows its reference line (the baseline, mean or expected value) [A5] - "Always include a reference line to compare the measures of deviation against."

#### Encoding

RA20. The quantity the reader must compare most precisely uses position on a common scale; secondary quantities may use length, then angle, then area, then color [A1][A2][A14][A17] - the accuracy ranking; Friendly: "Prefer encodings at the top of the hierarchy."
RA21. Color or saturation is not the only encoding of a quantity the text asks readers to read off [A5][A1] - "it's difficult to tell by how much" with size or color (Few).
RA22. Unordered categories are sorted by value; ordered categories (time, bands) keep their natural order [A3][A5][A10] - "order them by ascending or descending data values" (Wilke); "Order bars by height and boxes by medians... unless there is an implicit item order" (Streit & Gehlenborg).
RA23. Long category labels: horizontal bars, never rotated tick labels [A3][A14] - rotated labels are hard to read; Munzner: "Tilted text isn't legible."
RA24. Overplotted scatter: points get partial transparency or small jitter; heavy overlap gets 2D bins or contours [A3] - stacked points hide density; keep jitter small or it "misrepresents the dataset."
RA25. A trend line or smoother on a scatter states its method, and the conclusion survives a reasonable change of method [A3][A5] - "The same dataset can be smoothed in many different ways"; smoothers misbehave "near the boundaries of the data."
RA26. Any error bar or band states what it is (SD, SE, 95% CI) in the chart or caption [A3][A10] - "you must specify what quantity and/or confidence level the error bars represent"; box plots must annotate the whisker range.
RA27. Readers aren't asked to judge significance from overlapping error bars [A3] - Wilke: those rules of thumb "are not reliable and should be avoided."
RA28. A third variable on a scatter uses color or shape, and color is backed by a second cue (shape, label) [A3][A17] - redundant coding survives small marks and color-vision deficiency; "Don't overload symbols - probably two at most" (Friendly).
RA29. Categorical color: 3-5 colors works best; past about 8 categories label directly instead [A3] - Wilke on qualitative scales; Streit & Gehlenborg put the readable maximum at 8-12.
RA30. No rainbow or non-monotonic color scale for ordered data [A3][A9] - rainbow scales "obscure data features and/or highlight arbitrary aspects of the data."
RA31. Highlight with one strong color on a gray/neutral field; every color must have a job [A9][A3][A17] - "Is there any reason this plot is blue and not black?" (Rougier et al.).

#### Labels and annotation

RA32. Label series and groups directly on the chart; drop the legend when direct labels fit [A3][A11] - "Whenever possible, design your figures so they don't need a legend"; legends add "an extra mental burden."
RA33. If a legend stays, its order matches the visual order of the data [A3] - autogenerated alphabetical legends break the match.
RA34. Point labels on a scatter sit in a consistent position relative to their point, not aligned to each other [A11] - "Labels are annotations and thus are subordinate to their data points, not to other labels."
RA35. Callout lines: horizontal, or one fixed angle (30 or 45 degrees), consistent lengths, ending at the element's edge [A11] - varied callouts read as disorder.
RA36. Labels are short, one typeface and size, common text factored out [A11] - shorter, aligned labels are "parsed much faster."
RA37. Text is legible at the size readers actually see: judge the chart at phone width and 3-5 inches wide, not zoomed on a desktop monitor [A3][A9] - "Always look at scaled-down versions of your figures"; Rougier: adapt the figure to the medium.
RA38. No bubbles, bursts or decorative "trinkets" as annotation [A11][A9] - "variety should be informed by data, not formatting."
RA39. Group sizes (n) appear for any per-group summary [A12][A10] - a median of 3 films and a median of 300 look the same as bars.

#### Titles and captions

RA40. The title (or the caption's first line) states the finding, not the contents [A3][A13] - "The first part of the caption is always the title, not a description of the contents"; Kong et al.: titles that carried the main message were recalled, and 65% of readers' stated main message reflected the title.
RA41. The title's claim must be exactly what the chart shows, including exceptions in the data [A13][A16] - titles steer interpretation and readers rarely notice slant (Kong et al.); Cairo's case: a map that shows territory titled as if it shows citizens. A chart where two genres go the other way can't be titled "in every genre."
RA42. One title only: integrated in the graphic or as the caption's first element, never both [A3].
RA43. Every figure has a caption that says how to read it and the data source [A9][A3] - "Captions Are Not Optional" (Rougier et al.).
RA44. One point per figure; complex figures are preceded by a simpler one [A3][A9] - "Never jump straight to a highly complex figure"; identify the message before drawing.

#### Comparisons

RA45. Things the reader must compare share one axis and one scale, placed next to each other [A1][A17][A14] - position on a common scale beats non-aligned scales; "place things to be compared nearby" (Friendly).
RA46. Small-multiple panels share the y scale unless each is labeled as independent [A1][A6] - unshared scales invite false magnitude comparisons, the same failure Few finds in dual axes.
RA47. For comparing a sub-group across items use grouped or layered bars, not stacked segments [A10][A17] - only the bottom stack segment has a common baseline; "Avoid stacked bars (not aligned), where possible" (Friendly).
RA48. A summary statistic shown alone (mean, median, r) is backed by the raw data in the same or a nearby chart [A3][A12] - different distributions give the same summary; Wilke: "visualize the raw data rather than abstract, derived quantities."

#### Clutter and data-ink

RA49. Remove frames, heavy grids, backgrounds and decoration that carry no data, "within reason" [A3][A7][A9] - Tufte's data-ink ratio as quoted by Wilke; taken too far, points "seem to float in space."
RA50. Keep gridlines light and only in the direction values vary; for scatters a light full grid is fine [A3][A2] - Heer & Bostock corroborate alpha around 0.2 as a "safe" default for gridline contrast.
RA51. Gridlines at least 8 pixels apart at the rendered size [A2] - "The results suggest that gridlines be separated by at least 8 pixels."
RA52. Don't shrink a chart's value axis much below about 80 px on screen [A2] - charts 40 px tall produced significantly more error; accuracy plateaued from 80 px.
RA53. Decoration is allowed when it helps memory and doesn't block reading; check it never sits on or near data marks [A4][A3] - Bateman et al. (via Healy): embellished charts were not harder to interpret and were remembered better; Wilke: "make our figures both memorable and clear." Relevant to the site's cut-paper style.
RA54. Hand-drawn or wobbly marks must not shift a mark's position or length enough to change a reading [A3][A1] - position and length are the precise channels; jitter in a mark's endpoint is a data error (inference from proportional ink, not stated by a source for hand-drawn styles).

#### Tables

RA55. Numbers right-aligned with equal decimal places; text left-aligned; no vertical rules; no rules between data rows; caption above the table [A3] - Wilke's table rules.

### Disagreements between sources

**Zero on the y axis for lines and dots.**

- Bars: everyone agrees on zero [A3][A10][A15][A8][A16][A17]. Streit & Gehlenborg allow "a different reference point" when there is a reason [A10]; Wilke requires 1 for log-scale bars [A3].
- Lines and time series: Tufte says "use a baseline that shows the data not the zero point" and not to "spend a lot of empty vertical space trying to reach down to the zero point" [A7]. Cairo: zero when the encoding is height or length; with a line, "a zero baseline may not always be necessary" (quoted in A8). Bergstrom & West: proportional ink "does not apply" to line charts (quoted in A8). Knaflic: "the zero baseline rule does not hold" for lines, but make the non-zero baseline obvious [A15].
- Against exemptions: Chad Skelton (quoted in A8) argues line graphs should not be a special exemption; the guideline A8 reproduces says "Most line charts should start at zero", with exceptions for an arbitrary zero (temperature) or a small important change. Huff (How to Lie With Statistics, quoted in A8) says all charts of positive values should begin at 0; Brinton (Graphic Presentation, 1939, quoted in A8) says the scale "should normally include the zero value or other principle point of reference."
- Evidence: Correll et al. found truncation inflates perceived effect size for lines as well as bars and that axis-break cues barely help; they reject blanket rules and say to fit the axis to the meaningful effect size [A8].
- Dot charts: Wilke says dots don't need a zero baseline and can be zoomed to the data range [A3]; Friendly's lecture notes say dot charts "start at 0" [A17]. Reviewer stance: allow a non-zero range on a dot chart only when the axis is labeled and the visible gap isn't presented as a ratio.

**Data-ink minimalism vs embellishment.** Tufte (via A3/A4): maximize data-ink, avoid chartjunk. Bateman et al. (summarized in A4): embellished charts were remembered better and not harder to read; Anderson et al. (A4) found Tufte's minimal box plot the hardest to read. Wilke reads Tufte as "within reason" and warns that too little non-data ink makes points "float" [A3]. Rougier et al. side with minimalism but allow elements that "serve a clear purpose" [A9].

**Title on the chart or in the caption.** Wilke puts the title as the first caption element for articles and reserves integrated titles for stand-alone graphics and social posts [A3]; Kong et al. study titles placed on the chart and show they drive recall [A13]. For a blog chart that gets screenshotted to social, the integrated title argument is stronger; either way, one title only [A3].

**Numbers of categorical colors.** Wilke: 3-5 best, direct labels past about 8 [A3]. Streit & Gehlenborg: 8-12 is the most readers can tell apart [A10]. Use Wilke's tighter limit for small marks on a dark background.

**Dual axes.** Few rejects them in every case he could think of [A6]. No source read here defends them; the record-only Schwabish paper [A18] was not checked on this point.

**Angle vs length.** Cleveland & McGill's ranking puts length, direction and angle in one tier [A1]; Munzner's ranking puts length above tilt/angle [A14]. Heer & Bostock found area worse than angle and both significantly worse than position, but did not find angle worse than length, though theory predicts it [A2]. Either way, pies and bubbles lose to bars and dots for precise comparison.

## Part B: Newsroom practice (titles, annotation, context, screenshot-ready charts)

Researched 2026-12-03. Every source was opened with WebFetch unless marked _record_. "read" means the full article came back; "excerpt" means a summary or partial page came back (quotes below come only from what was returned); "record" means only existence was confirmed, so no rule rests on it alone.

### Sources

- **B1. Visual Vocabulary** - Financial Times Visual Journalism Team (FT, 2016+). https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary (README read; the interactive site ft-interactive.github.io/visual-vocabulary returned only its title). The FT's own newsroom chart-selection poster, used in its chart-literacy training. _Verified: read (README)._
- **B2. Urban Institute Data Visualization Style Guide** - Urban Institute (Jonathan Schwabish et al., living doc). https://urbaninstitute.github.io/graphics-styleguide/. A think tank's published house style, widely cited in the field. _Verified: read._
- **B3. What to consider when using text in data visualizations** - Lisa Charlotte Muth (Datawrapper blog, 2022-09-28). https://www.datawrapper.de/blog/text-in-data-visualizations. Expert article (not product docs) by Datawrapper's head of communications, built on newsroom examples (Washington Post). _Verified: read._
- **B4. Better charts: headlines are hypotheses** - Lisa Charlotte Muth (Datawrapper blog, 2017-11-15). https://www.datawrapper.de/blog/better-charts. Same author, on titles, annotation and comparison. _Verified: read._
- **B5. "Simple"? - Amanda Cox talk write-up** - Lisa Charlotte Muth on Amanda Cox (Datawrapper blog, 2024-01-29). https://www.datawrapper.de/blog/amanda-cox-bloomberg. Cox ran NYT graphics and The Upshot, now Bloomberg's data journalism editor. _Verified: read (write-up of the talk, not a transcript)._
- **B6. How a statistics major became graphics editor at The New York Times** - Joshua Benton interviewing Amanda Cox (Nieman Lab, 2012-06-11). https://niemanlab.org/2012/06/how-a-statistics-major-became-graphics-editor-at-the-new-york-times. Cox in her own words on the annotation layer. _Verified: read._
- **B7. John Burn-Murdoch: Reporting on and visualising the pandemic** - John Burn-Murdoch (rstudio::global talk, Posit, 2021-02-18). https://opensource.posit.co/resources/videos/2021-02-18_john-burn-murdoch-reporting-on-and-visualising-the-pandemic-rstudio/. FT chief data reporter whose COVID charts were the most-shared and most-criticized charts on social media of 2020; talk is about exactly that feedback loop. _Verified: excerpt (page summary/transcript notes; the video itself was not watched)._
- **B8. "The key to a good data story is the story itself"** - interview with John Burn-Murdoch (Datawrapper blog, 2017-12-13). https://www.datawrapper.de/blog/interview-jburnmurdoch. _Verified: read._
- **B9. Why Pew Research Center will display margins of error in some graphics** - Courtney Kennedy (Pew Research Center Decoded, 2021-10-25). https://www.pewresearch.org/decoded/2021/10/25/why-pew-research-center-will-display-margins-of-error-in-some-graphics/. Pew's VP of methods; a published rule tying chart display to sample size. _Verified: read._
- **B10. Redesigning our interactive data visualizations** - Marwa Boukarim, Christian Swinehart, Sophia Mersmann (Our World in Data, 2023-10-18). https://ourworldindata.org/redesigning-our-interactive-data-visualizations. OWID charts are among the most-shared charts online; this explains how they keep source and context attached when shared. _Verified: read._
- **B11. Data visualisation: charts** - Analysis Function Central Team, Office for National Statistics (UK Government Analysis Function, 2022-05-19). https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/. Official statistics-producer guidance for UK government charts. _Verified: read._
- **B12. Dueling with axis: the problems with dual axis charts** - Frank Donnarumma (ONS Digital blog, 2019-07-03). https://digitalblog.ons.gov.uk/2019/07/03/dueling-with-axis-the-problems-with-dual-axis-charts. _Verified: read._
- **B13. Misleading Beyond Visual Tricks: How People Actually Lie with Charts** - Maxim Lisnic, Cole Polychronis, Alexander Lex, Marina Kogan (ACM CHI 2023, peer-reviewed; lab summary page). https://vdl.sci.utah.edu/blog/2023/04/17/misleading (paper PDF: https://sci.utah.edu/~vdl/papers/2023_chi_misleading.pdf, not opened). Study of ~10,000 COVID chart posts on Twitter: the closest evidence on how charts get attacked and misused once screenshotted. _Verified: excerpt (lab summary read, not the full paper)._
- **B14. Thoughts on trendlines** - Alex Velez (storytelling with data, 2020-10-20). https://www.storytellingwithdata.com/blog/2020/10/20/thoughts-on-trendlines. Practitioner team founded by Cole Nussbaumer Knaflic. _Verified: read._
- **B15. What is a scatterplot?** - Alex Velez (storytelling with data, 2020-05-27). https://www.storytellingwithdata.com/blog/2020/5/27/what-is-a-scatterplot. _Verified: read._
- **B16. Our tools don't know the story** - Elizabeth Ricks (storytelling with data, 2018-01-16). https://www.storytellingwithdata.com/blog/2018/1/15/our-tools-dont-know-the-story. _Verified: read._
- **B17. Five ways to read a scatterplot** - Lisa Charlotte Muth (Datawrapper blog, 2018-02-08). https://www.datawrapper.de/blog/weekly-chart-lifesatisfaction. _Verified: read._
- **B18. Binned scatter plots** - data.europa.eu Data Visualisation Guide (EU Publications Office, 2023; images by Maarten Lambrechts). https://data.europa.eu/apps/data-visualisation-guide/binned-scatter-plots. Official EU guidance written with a working data journalist. _Verified: read._
- **B19. bbplot** - BBC News Visual and Data Journalism team (GitHub, 2019). https://github.com/bbc/bbplot. The BBC's chart-house-style package; encodes its standalone chart frame. _Verified: read (README). The cookbook at bbc.github.io/rcookbook returned only its title; www.bbc.co.uk blog refused fetches._
- **B20. Alberto Cairo on how charts lie** - Savannah Jacobson interviewing Alberto Cairo (Columbia Journalism Review, 2019-10-17). https://www.cjr.org/the_media_today/alberto-cairo-infographics.php. Cairo is Knight Chair in Visual Journalism, Univ. of Miami, author of _How Charts Lie_. _Verified: read._
- **B21. Mistakes, we've drawn a few** - Sarah Leo (The Economist on Medium, 2019-03-27). https://medium.economist.com/mistakes-weve-drawn-a-few-8cdd8a42d368. The Economist's own audit of its misleading/confusing charts. _Verified: record (medium.economist.com blocked WebFetch and timed out with curl; FlowingData and Boing Boing write-ups returned 403; only search snippets confirm it: three categories, misleading / confusing / failing to make a point, including truncated scales and dual axes). No rule rests on it alone._
- **B22. How not to be fooled by viral charts** - Noah Smith (Noahpinion, 2023-09-13). https://www.noahpinion.blog/p/how-not-to-be-fooled-by-viral-charts. Economist-blogger, not a vis specialist; used only as a reader-side checklist of what social critics look for. _Verified: read._

Not usable / failed: Kaiser Fung's Junk Charts (junkcharts.typepad.com now redirects to a Network Solutions parking page; Typepad shutdown), FlowingData (403), GIJN Burn-Murdoch tips (403), Cairo _How Charts Lie_ intro PDF at knightcenter.utexas.edu (404), Borkin et al. "Beyond Memorability" (IEEE/PubMed pages returned nothing; known only via B7's citation, so _record_).

### Rules

#### Titles and annotation

RB1. The title states the finding as a sentence (what the reader should conclude), not the variables ("Script kept % vs IMDb rating"). Why: readers see the title first and remember text more than marks; a headline is the hypothesis the chart proves. [B3][B4][B7][B11]
RB2. Put the precise definition (measure, units, scope, period) in a subtitle/description under the title, in plain words; the title carries the claim, the subtitle carries the exact data. Why: "Give the main statement first and the precise data explanation later." [B3][B11][B2]
RB3. Avoid jargon in titles ("median", "standard deviation", "correlation") for a general audience; say what it means in everyday words, and define the jargon in the subtitle or note. [B3][B7]
RB4. The title must not claim more than the chart shows (e.g. "every genre" when two genres go the other way). Why: titles that contradict visible patterns are the first thing critics screenshot. [B11][B13][B20]
RB5. On a scatterplot, annotate a few named, recognizable points (about three) and say why they matter. Why: Cox: annotating a few points teaches readers who aren't used to scatterplots how to read it. [B6][B2][B15]
RB6. Annotations explain surprising or important features (outliers, why a band looks odd), sit next to the data they describe, and stay short (about 10 words or fewer when not left-aligned). [B2][B3][B11]
RB7. Label series directly and drop the legend wherever space allows. [B2][B3]
RB8. If a trend line is drawn, label it directly with what it says (the takeaway), not "Trend line," and footnote how it was fitted. [B3 direct labels][B14 footnote the method] (the EU guide's trend-lines page says the same per search snippet but was not opened)
RB9. Text on the chart answers "so what?": a chart that leaves the reader asking "so what?" fails. [B8][B16]

#### Context and sourcing

RB10. Every chart carries a source line naming the original data source (not "Source: my analysis" alone) and, if the author processed it, says so ("Author's analysis of X"). [B2][B11][B19][B5]
RB11. Methodology that affects the reading (how a percentage was computed, what was excluded, how quality was checked) appears as a short gray note on or directly under the chart, not only in the article body. [B2][B3][B14]
RB12. Show the comparison: a lone number or a lone group needs a reference (overall median, average, other groups). Why: "Comparisons are what makes data vis into data vis." [B4][B20]
RB13. Show the denominator: each bar, band or group label states its n (number of films, scripts, etc.), at least in the note. Why: readers assume small groups are as precise as big ones. [B9]
RB14. When any group is small, show its uncertainty (error bar, interval, or visibly fewer dots) or flag it; drop groups too small to publish. Pew's line: error bars when effective n < 100, no estimate at all below raw n 100 / effective n 50 (survey context; adapt the threshold, keep the principle). [B9]
RB15. Units appear once (subtitle or axis title) and are repeated in annotations/tooltips where a number is quoted. [B2][B3]
RB16. Define every abbreviation in the note. [B2]
RB17. Offer the underlying data (CSV or table) next to the chart. Why: lets critics check instead of guess; OWID ships a CSV with every chart; UK government requires an accessible data download. [B10][B11]

#### Scatterplots and distributions

RB18. Use a scatterplot only for two continuous variables; independent variable on x, dependent on y (if script kept % is the predictor, it is the x-axis). [B1][B15]
RB19. With many points, prevent a "big blob of ink": smaller dots, transparency, or binning (hexbin/contour); check that dense regions are still readable at phone width. [B18][B15]
RB20. If binning, test more than one bin width; bin size changes the pattern you see. Report the bin edges and per-bin n. [B18]
RB21. Trend lines and fitted lines are used sparingly, styled as estimates (dashed or light, "only slightly darker than the gridlines"), and the fitting method plus missing-data handling go in a footnote. [B2][B14]
RB22. Give the trend line or the points visual priority, not both: whichever carries the message is emphasized, the other recedes. [B14]
RB23. A summary-by-bin (median per band) must still show the spread or the raw points behind it, or the n per band. Why: a clean median line hides how noisy the scatter is and invites "matter-of-fact" reading. [B14][B9] (inference from both; no source addresses median-by-bin directly - see Disagreements)
RB24. Label outliers and clusters readers will ask about, but not so many that labels clutter. [B2][B17]
RB25. Bars start at zero; dot charts and scatter axes may not, but a non-zero baseline must be obvious. [B2][B11][B15]
RB26. Rank charts (by genre, by director) are sorted by value, and points of interest are highlighted. [B1]

#### Honesty and framing

RB27. A correlation chart says in its title or note that it shows association, not cause. Why: "many readers will assume the relationships you show them to be causal"; causal inference from a chart was the top reasoning error in shared charts. [B1][B13][B20]
RB28. Don't compare groups whose data was collected differently without saying so (e.g. scripts of different draft stages, subtitles of varying quality). Data-validity gaps are a named misuse category. [B13][B20]
RB29. No dual axes; split into small panels or annotate one series instead. [B12][B22][B21-record]
RB30. Don't cherry-pick the range or subset; if a subset is shown (only films with scripts available), say what was left out and why. [B13][B22]
RB31. Show uncertainty or caveats on the chart itself when readers might set their own arbitrary thresholds of "significant." [B13][B9]
RB32. Keep the story above the caveats: caveats go in subtitle/note, not piled into the title. [B8][B9]

#### Standalone / screenshot-ready charts

RB33. The chart image itself (not just the surrounding HTML) contains title, subtitle with measure and period, source, and a note on method/n, so a screenshot keeps its context. Why: most misleading posts were screenshots of legitimate charts reframed in a new caption. [B13][B19][B10] - Note: UK government guidance [B11] says titles/sources belong in HTML text, not in the image, for accessibility. Reconcile by doing both: real text in the page and the same text rendered into the exported/shareable image (see Disagreements).
RB34. Shared previews (og:image / social card for the chart) show the exact chart with its title and source, not a cropped plot. [B10]
RB35. Include the site/author name or URL in the chart frame (BBC puts a logo block bottom right, source bottom left). [B19]
RB36. Design for the mass audience reading it cold: the clearest version beats the cleverest one, simpler methods beat slightly more precise ones (FT chose a 7-day average over a spline after feedback). [B7][B8]
RB37. Anticipate hostile or political readings and pre-empt them with annotation; if readers are confused, "that's on you." Publish a plain explanation of unusual choices (log scales, metric definitions). [B7][B13]
RB38. Provide a text alternative (key message in words directly under the chart) that includes what the annotations say. [B11]

#### Style consistency

RB39. Titles, subtitles, source and notes are left-aligned in a fixed order: title, subtitle, chart, notes, source. [B2][B19]
RB40. Sentence case for all in-chart text (axes, labels, legends). [B2]
RB41. A color means the same group in every chart in the post. [B2]
RB42. Accent/highlight colors (here: hot pink) are used sparingly, for the points of interest only. [B2][B1]
RB43. Secondary text (description, source, notes) is smaller and quieter than the title but still legible; on phones, drop the least important annotations or move them below the chart rather than shrinking them. [B3]
RB44. Horizontal text only; right-align numeric axis labels; thousands separators. [B11]
RB45. Animation is used sparingly, for the one moment that needs it. Why: animated versions drew far more attention, which is a reason to reserve them. [B7]

### Disagreements

- **Text inside the image vs in HTML.** UK Government Analysis Function [B11] says titles, sources and notes go in the page text, never baked into the image, for accessibility. BBC [B19] and OWID [B10] bake title/source into the exported chart so it survives sharing, and Lisnic et al. [B13] show screenshots travel without their page. Recommendation: render both (real HTML text for accessibility, and the same text inside the chart SVG or share image).
- **Trend lines.** storytelling with data [B14][B15] leans against trend lines for general audiences ("more distracting than informative", "may invite more questions than answers"); Urban [B2] allows them "sparingly"; the FT's practice [B7] used smoothed lines heavily but chose the simplest method readers understood. None forbids them; all want them labeled and styled as estimates.
- **How much uncertainty to show.** Pew [B9] shows error bars only when groups are small and says more chart elements make the takeaway harder to find; Cox [B5] notes you often don't need intervals when the difference is obvious; Lisnic et al. [B13] argue for adding uncertainty and warnings to pre-empt misreading. Middle ground: always state n; show intervals when groups are small or differences are close.
- **Minimal vs annotated.** Burn-Murdoch [B7] reports minimalist charts ranked lowest with audiences and favours text-heavy annotation; Cox [B5] says "The right amount of text is the amount that you need to understand it." UK guidance [B11] warns against overusing annotations. They agree on purpose (annotate the story), differ on quantity.
- **Visual tricks vs reasoning errors.** Classic critique (The Economist [B21-record], ONS [B12], Noah Smith [B22]) centres on axes, dual scales and truncation. Lisnic et al. [B13] found such violations in only 11% of misleading posts; most misuse came from reasoning (causal claims, cherry-picking, data validity). A reviewer should check both, but weight the framing/caveat checks at least as heavily as axis checks.
- **Medians by bin.** No source in this track directly endorses or warns against plotting median-by-bin summaries over a scatter; RB23 is an inference from B14 (lines read as fact) and B9 (precision varies with n). Flag for track A (statistics/perception research) to confirm.

## Part C: Tables, color, accessibility and phones

Researched 2026-12-03. Every source below was opened with WebFetch (or downloaded and run through pdftotext). "Read" means the relevant full text was read; "excerpt" means only part of it (abstract, one section, or a truncated page); "record" means existence and bibliographic details only, never the sole basis for a rule.

### Sources

**Tables**

- **C1. Ten Guidelines for Better Tables** - Jonathan Schwabish (Journal of Benefit-Cost Analysis 11(2):151-178, 2020). https://doi.org/10.1017/bca.2020.11 (landing: https://www.cambridge.org/core/journals/journal-of-benefit-cost-analysis/article/ten-guidelines-for-better-tables/74C6FD9FEB12038A52A95B9FBCA05A12). Peer-reviewed; Schwabish is an Urban Institute fellow and author of _Better Data Visualizations_. _Verified: excerpt (abstract only; full text paywalled, both PDF routes failed). The "Rule 3: Right-align numbers and heads" title comes from a search summary, so treat it as record-level and lean on C2 for that rule._
- **C2. Web Typography: Designing Tables to be Read, Not Looked At** - Richard Rutter (A List Apart, 31 Oct 2017; excerpt of his book _Web Typography_). https://alistapart.com/article/web-typography-tables/ . Long-running web-standards publication; Rutter co-founded Clearleft. _Verified: read._
- **C3. What to consider when creating tables** - Lisa Charlotte Muth (Datawrapper blog, 21 May 2019). https://www.datawrapper.de/blog/guide-what-to-consider-when-creating-tables . Muth writes Datawrapper's best-practice series and wrote a book on color in dataviz; an editorial guide, not product docs. _Verified: read._

**Accessibility standards and chart-specific heuristics**

- **C4. Understanding SC 1.4.11 Non-text Contrast** - W3C WAI (WCAG 2.2). https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html . Standards body. _Verified: read._
- **C5. Understanding SC 1.4.1 Use of Color** - W3C WAI (WCAG 2.2). https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html . Standards body. _Verified: read._
- **C6. Understanding SC 1.4.3 Contrast (Minimum)** - W3C WAI (WCAG 2.2). https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html . Standards body. _Verified: read._
- **C7. Understanding SC 2.5.8 Target Size (Minimum)** - W3C WAI (WCAG 2.2). https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html . Standards body. _Verified: read._
- **C8. Chartability (POUR-CAF heuristics workbook)** - Frank Elavsky (chartability.fizz.studio, workbook at chartability.github.io). https://chartability.github.io/POUR-CAF/ (overview: https://chartability.fizz.studio/). 50 heuristics synthesized from standards and research; adopted by WHO, the European Commission's guide and Quebec's design system. _Verified: read (workbook; overview page read too)._
- **C9. How Accessible is my Visualization? Evaluating Visualization Accessibility with Chartability** - Frank Elavsky, Cynthia Bennett, Dominik Moritz (EuroVis / Computer Graphics Forum 41(3):57-70, 2022). https://dig.cmu.edu/publications/2022-chartability.html . Peer-reviewed validation of C8. _Verified: excerpt (abstract page)._
- **C10. Accessible Visualization via Natural Language Descriptions: A Four-Level Model of Semantic Content** - Alan Lundgard, Arvind Satyanarayan (IEEE VIS 2021 / TVCG 2022). https://vis.csail.mit.edu/pubs/vis-text-model/ . Peer-reviewed, MIT Visualization Group, study with blind and sighted readers. _Verified: read (results and discussion sections)._
- **C11. Writing Alt Text for Data Visualization** - Amy Cesal (Nightingale, Data Visualization Society, 23 Jul 2020, updated 5 Aug 2021). https://nightingaledvs.com/writing-alt-text-for-data-visualization . Cesal co-founded the DVS; the formula is the one most dataviz guides cite. _Verified: read._

**Color**

- **C12. The misuse of colour in science communication** - Fabio Crameri, Grace Shephard, Philip Heron (Nature Communications 11:5444, 2020). https://pmc.ncbi.nlm.nih.gov/articles/PMC7595127/ (nature.com URL redirects to a login; PMC copy is the full open-access text). Peer-reviewed. _Verified: read._
- **C13. A detailed guide to colors in data vis style guides** - Lisa Charlotte Muth (Datawrapper blog). https://www.datawrapper.de/blog/colors-for-data-vis-style-guides . _Verified: read (both halves, including the dark-mode section)._
- **C14. How to pick more beautiful colors for your data visualizations** - Lisa Charlotte Muth (Datawrapper blog, 4 Sep 2020). https://www.datawrapper.de/blog/beautifulcolors/ . _Verified: read._
- **C15. Emphasize what you want readers to see with color** - Lisa Charlotte Muth (Datawrapper blog, 24 Jul 2023). https://www.datawrapper.de/blog/emphasize-with-color-in-data-visualizations . _Verified: read._
- **C16. 10 ways to use fewer colors in your data visualizations** - Lisa Charlotte Muth (Datawrapper blog, 16 Feb 2022). https://www.datawrapper.de/blog/10-ways-to-use-fewer-colors-in-your-data-visualizations . _Verified: read._
- **C17. What background color should your data vis have?** - Lisa Charlotte Muth (Datawrapper blog, 30 Jun 2022). https://www.datawrapper.de/blog/background-color-of-data-visualizations . Survey of backgrounds used by The Pudding, Storytelling with Data and Iron Viz. _Verified: read._
- **C18. ColorBrewer scheme guidance** - Cynthia Brewer / Penn State (colorbrewer2.org; method paper Harrower & Brewer, The Cartographic Journal 40(1):27-37, 2003, doi:10.1179/000870403235002042). https://colorbrewer2.org/learnmore/schemes_full.html . The standard cartographic color reference. _Verified: excerpt (scheme-type page read; the 2003 paper is record only)._
- **C19. Modeling Color Difference for Visualization Design** - Danielle Albers Szafir (IEEE VIS / TVCG 24(1), 2018). https://par.nsf.gov/servlets/purl/10074616 (project: https://cmci.colorado.edu/visualab/VisColors/). Peer-reviewed crowdsourced experiments on points, bars, lines. _Verified: read (PDF text: abstract, discussion)._
- **C20. Colorgorical: Creating discriminable and preferable color palettes** - Connor Gramazio, David Laidlaw, Karen Schloss (IEEE VIS 2016 / TVCG 23(1):521-530, 2017). https://connorgr.github.io/pdf/gramazio-2016-ccd.pdf . Peer-reviewed. _Verified: record (search summary only; not opened)._

**Phones and small screens**

- **C21. Techniques for Flexible Responsive Visualization Design** - Jane Hoffswell, Wilmot Li, Zhicheng Liu (CHI 2020, Best Paper). https://idl.uw.edu/papers/responsive-vis (PDF: https://mail.zcliu.cs.umd.edu/responsiveVis/responsive_vis_CHI20.pdf). Corpus of 231 news visualizations plus journalist interviews. _Verified: read (PDF text)._
- **C22. Design Patterns and Trade-Offs in Responsive Visualization for Communication** - Hyeok Kim, Dominik Moritz, Jessica Hullman (EuroVis 2021, CGF 40(3):459-470). https://par.nsf.gov/servlets/purl/10289190 . 378 desktop/phone pairs, 76 strategies. _Verified: read (PDF text: intro, trade-off sections)._
- **C23. Techniques for Data Visualization on both Mobile & Desktop** - Nadieh Bremer (Visual Cinnamon, 17 Apr 2019). https://visualcinnamon.com/2019/04/mobile-vs-desktop-dataviz . Award-winning data-viz designer, worked examples from her own commissioned pieces. _Verified: read._
- **C24. Why We Are Doing Fewer Interactives** - Archie Tse, Deputy Graphics Director, The New York Times (Malofiej 2016 slides). https://github.com/archietse/malofiej-2016 (raw PDF: https://raw.githubusercontent.com/archietse/malofiej-2016/master/tse-malofiej-2016-slides.pdf). _Verified: read (full slide text)._
- **C25. Data Visualisation Guide: Responsiveness - adapting annotations, axes and legends** - data.europa.eu (Publications Office of the EU, eu|academy, 2023). https://data.europa.eu/apps/data-visualisation-guide/responsiveness-adapting-annotations-axes-and-legends ; dark-mode page https://data.europa.eu/apps/data-visualisation-guide/dark-mode . Public-sector guide built partly on Chartability. _Verified: excerpt (two pages read)._
- **C26. Datawrapper becomes mobile-first charting tool** - David Kokkelink (Datawrapper blog, 3 Nov 2016). https://www.datawrapper.de/blog/datawrapper-becomes-mobile-first-charting-tool . Product announcement, so cited only for the disagreement on legends; _Verified: read._

### Rules

House facts the reviewer should keep in mind: the site draws charts on black with a hot-pink accent, as inline SVG with a separate phone layout. Compute every ratio from the actual hex values in the SVG, not by eye.

#### Tables

RC1. Use a table, not a chart, when readers will look up their own row or need exact values; use a chart when the point is a pattern or outlier. [C1][C3] Why: tables are for exact values and lookup; charts for shape.
RC2. Right-align every numeric column and its header; left-align text columns and their headers; never center or justify. [C2][C1] Why: right-aligned digits put the same place values in a column, so magnitudes can be compared by scanning down.
RC3. Give every number in a column the same decimal places; if precision must vary, align on the decimal point. [C2] Why: mixed precision breaks the alignment RC2 depends on.
RC4. Set numeric cells in tabular lining figures (`font-variant-numeric: lining-nums tabular-nums`) or a monospace face; fail if the body font's proportional numerals are used. [C2] Why: equal-width digits keep columns straight.
RC5. Round to what the reader needs: 1.3m not 1,300,000, 0.1 not 0.1129302; move repeated units and words into the header. [C3] Why: shorter numbers mean narrower columns and faster reading, especially on phones.
RC6. No box border around the table; any rules run in one direction only, thin, and lighter than the text. [C2] Why: alignment and white space group the data; heavy grids add noise.
RC7. Zebra stripes only on long tables with many columns, and then subtle; none on short tables. [C3][C2] (see Disagreements) Why: stripes help the eye track across wide rows and only add noise on short ones.
RC8. Sort by the most important value, not alphabetically, unless the table is a lookup list. [C3] Why: the default order should carry the story.
RC9. Highlight only the key row, column or extreme values; if bars or heatmap cells are added, put them on the most important number column only and use one gradient per shared measure. [C3] Why: emphasis everywhere is emphasis nowhere; mixed scales mislead.
RC10. Don't compare sparklines across rows unless they share a y-axis. [C3] Why: each sparkline defaults to its own scale.
RC11. Phone: keep few columns, prefer more rows than columns, hide non-essential columns below the phone breakpoint, and keep the table shorter than a screen or paginate. [C3][C2] Why: wide tables overflow on 360px screens; vertical scanning is easier than horizontal.
RC12. On small screens shrink the table type or use a condensed face, but not both, and never below the 12px floor (RC30). [C2][C8] Why: both together make digits illegible.
RC13. Mark up tables as real `<table>` with `<th scope>` headers. [C8] Why: Chartability's critical "No table" heuristic expects a human-readable table that assistive tech can navigate.

#### Color

RC14. Keep categorical colors to 5 or fewer per chart; past that, merge into "Other", use small multiples, or label directly. [C8][C16] Why: Chartability's "Information complexity" heuristic caps categories at 5; Muth lists merging, small multiples and direct labels as the ways to cut colors.
RC15. Highlight one or two series in the accent and grey out the rest; never give de-emphasized data a separate hue. [C15][C16][C14] Why: "Gray is a storytelling tool" (C15); a new hue reads as a new category.
RC16. Never use grey for a category that is as important as the colored ones; grey means context, missing or "Other". [C15][C13] Why: readers skip grey.
RC17. Categorical colors must differ in lightness, not just hue: convert the chart to greyscale and confirm each series is still distinguishable. [C13][C14][C12] Why: "Get it right in black & white" (C14); lightness survives color-vision deficiency and printing.
RC18. No red and green at similar lightness; for good/bad or plus/minus use blue vs red or blue vs orange. [C12][C13][C14] Why: about 8% of men and 0.5% of women have a color-vision deficiency (C12, C13), and red-green is the most common confusion.
RC19. Run every palette through a CVD simulator (deuteranopia, protanopia, tritanopia); fail on any pair that merges. [C8][C13] Why: Chartability's "Not CVD-friendly" heuristic requires no major warnings in a palette checker.
RC20. Sequential data gets a single-hue (or perceptually uniform) ramp from light to dark with a wide lightness range; diverging only when the midpoint means something (zero, mean, median). [C18][C12][C13] Why: rainbow/jet maps distort data by "more than seven percent of the displayed data variation" (C12); Datawrapper's default ramps span about 69 lightness points (C13).
RC21. No rainbow or jet color maps, ever. [C12] Why: uneven brightness invents boundaries the data doesn't have.
RC22. Thin lines and small dots need bigger color differences than bars or large areas; if two series are thin lines or small points, check them at their rendered size, and don't trust a palette tested on map-sized patches. [C19][C13] Why: perceived color difference shrinks as marks shrink; elongated marks (bars, lines) separate better than dots of the same width; ColorBrewer was designed for map-sized areas (C19). Use more saturated colors for small marks, less for large areas (C13).
RC23. Never rely on color alone: every color-coded series also gets a direct label, shape, dash pattern or position difference. [C5][C8][C16] Why: WCAG 1.4.1; a 3:1 lightness difference between colors counts as a second cue only if readers don't have to name the specific color.
RC24. Prefer direct labels on lines and bars over a color legend. [C16][C25] Why: labels let series share or drop colors, and a legend forces eye travel; when data are labelled, legends can go (C25).

#### Accessibility and alt text

RC25. Each data mark needed to read the chart (line, bar, dot, slice edge) has at least 3:1 contrast against its adjacent color; compute it, don't round (2.999:1 fails). [C4][C8] Why: WCAG 1.4.11. Lines that rarely overlap don't need contrast with each other, only with the background.
RC26. Gridlines needed to read values also meet 3:1; decorative gridlines may be fainter only if values are labelled directly. [C4] Why: 1.4.11 counts reading gridlines as graphical objects.
RC27. Greyed-out context series: if the reader must read them, they need 3:1 against black; if they are purely background texture and the highlighted series plus labels carry the message, they may be fainter, and the alt text or table must carry their values. [C4][C15] Why: 1.4.11 exempts graphics whose information is available another way.
RC28. Chart text (titles, labels, annotations, tick labels) meets 4.5:1; text at 24px+ (or 18.5px+ bold) meets 3:1. [C6][C8] Why: text inside an SVG is still text under 1.4.3.
RC29. Pie or stacked-area slices need 3:1 edges between neighbors unless visible labels with values carry the same information. [C4] Why: W3C's pie-chart examples; add a darker outline (or a black keyline on this site) where two fills are close.
RC30. No chart text below 12px (9pt) as rendered, axis ticks included; check the phone layout at real CSS pixels. [C8] Why: Chartability's critical "Small text size" heuristic.
RC31. Any tappable chart element (toggle, point with a tooltip, legend filter) is at least 24x24 CSS px, or spaced so a 24px circle around it touches no other target. [C7][C8] Why: WCAG 2.5.8 and Chartability's target-size heuristic.
RC32. Every chart has a title or caption that states the takeaway, plus an explanation of how to read anything unusual. [C8] Why: Chartability critical heuristics "No title, summary, or caption" and "No explanation for purpose or for how to read".
RC33. Every chart offers the underlying data as a human-readable table (visible, or one tap away), unless the title, summary and annotations already convey every value that matters. [C8][C4] Why: Chartability's critical "No table"; a table also exempts marks from 1.4.11.
RC34. Alt text follows Cesal's formula: "[chart type] of [type of data] where [reason for including it]", kept short; the data-source link goes in surrounding text, not the alt text. [C11] Why: screen readers read alt text linearly with no going back; the reason is what the reader came for.
RC35. Alt text or a long description covers more than encoding: include at least one statistical fact (Level 2: extremes, comparisons) and the overall trend (Level 3), not just "line chart of X by Y" (Level 1). [C10] Why: blind readers ranked Levels 2 and 3 most useful; about 40% said the best descriptions combine levels.
RC36. Keep the author's interpretation and causes (Level 4) in the body text or caption, not in the alt text. [C10] Why: 63% of blind readers said descriptions should not include subjective interpretation (see Disagreements vs C11).
RC37. Write chart text and alt text at grade 9 reading level or lower. [C8] Why: Chartability critical "Reading level inappropriate", which applies to alternative text too.
RC38. Motion inside a chart: object-constancy transitions between 250ms and 2s; anything longer than 2s or looping must be pausable; no red flashes. [C8] Why: Chartability "Changes are not easy to follow", "Long animations cannot be controlled", "Visual presents seizure risk" (critical).
RC39. Respect user text zoom and reflow: chart text must not be baked into a raster, and the chart must survive 200% text zoom without clipping. [C8] Why: Chartability "Zoom and reflow are not supported" (cites WCAG 1.4.4, 1.4.10, 1.4.12).
RC40. Don't hide anything the reader needs behind hover or a tooltip; assume no one will open it. [C24][C16] Why: Tse: "If you make a tooltip or rollover, assume no one will ever see it." Phones have no hover at all.

#### Phones and small screens

RC41. The phone layout is a redesign, not a scaled-down desktop SVG: check it at 360px wide (and 320px) for overlapping labels, clipped text and marks thinner than about 1.5px. [C21][C22][C23] Why: designers keep separate artboards because simple scaling fails (C21); text and line width should not scale linearly with chart width (C23).
RC42. Scale text and stroke widths on their own curve, clamped, not with the chart's viewBox. [C23] Why: Bremer's example scales type 10px to 20px as width goes 320px to 800px; scaled-down SVG text falls below the 12px floor (RC30).
RC43. When cutting for phone, cut in this order: decorative elements and secondary annotations, then tick labels and gridlines, then background data; never cut the marks or labels the headline claim rests on. [C21][C22][C25] Why: removal was the most common phone adaptation (87 of 231, 37.7%, portrait) (C21), but removals cause "message loss" (C22); write down the chart's one takeaway and confirm the phone version still shows it.
RC44. Phone axes: fewer ticks, compact formats (1.3m, '24), and no rotated x-axis labels; transpose to horizontal bars or swap axes if category labels don't fit. [C25][C22] Why: rotated labels hurt legibility (C25); axis transposing and serializing are common, deliberate responsive strategies (C22).
RC45. Long labels, legends and annotations move outside or below the plot on phone rather than shrinking; shorten text ("SF" for "San Francisco"). [C23][C25][C22] Why: externalizing labels reduces density without losing them.
RC46. A wide landscape time series on phone: check which option was taken (fewer records, narrower width, or split into panels) and that the chosen one keeps the comparison the text makes. [C22] Why: each option trades a different kind of message loss.
RC47. Phones get the same takeaway as desktop: if the phone version drops series or rows, the caption and table must still give them. [C22][C8] Why: phone readers are 30-50% or more of readers of interactive articles (C21, citing Conlen et al.), and they shouldn't get a weaker claim.
RC48. Interaction is opt-in garnish: the static phone view must make the point with zero taps; if the reader must tap, something "spectacular" has to happen. [C24][C21] Why: Tse's rule 1; most news charts drop interactivity on phones rather than redesign it (C21).
RC49. Annotations that don't fit on phone become small numbered badges or a list under the chart, not tooltips that only open on hover. [C23][C25] Why: keeps the annotation readable without hover.

#### Dark backgrounds (this site: black page, hot-pink accent)

RC50. Build a dark-mode palette on purpose, don't invert a light one: bright, saturated colors (yellows, greens, oranges, pinks) for data on dark; avoid dark saturated blues, purples and reds, which sink. [C13] Why: automatic conversion desaturates a "vibrant dark blue" and turns bright yellow brown; greens and pinks hold up in both modes.
RC51. On black, lightness drives emphasis the other way round: the brightest, most saturated mark wins, so the accent pink should be the brightest data color and context greys clearly darker. [C15][C13] Why: C15 says darker and more saturated wins on bright backgrounds; on dark the contrast with the background is what pulls attention (C13). Inference from both, not stated directly for dark mode.
RC52. Context grey on black: pick a grey that passes 3:1 if the series must be read (#5a5a5a is about 3:1 on #000; #767676 is about 4.6:1), and one clearly darker than every highlighted color in lightness. [C4][C15] Why: RC25 and RC27; a grey near the accent's lightness competes with it.
RC53. Check the accent pink as data color and as text separately: as a mark it needs 3:1 on black; as small text it needs 4.5:1. [C4][C6] Why: thin pink text can pass as a line and fail as text.
RC54. Pink accent next to red or orange series: confirm they separate under CVD simulation and in greyscale. [C12][C14] Why: pinks and reds merge for protan/deutan readers when lightness is similar.
RC55. Gridlines and axes on black: lighter than the background but darker than tick labels, and titles brightest. [C13] Why: Muth's grey hierarchy ("gridlines lighter than axis labels, titles darkest" on light backgrounds) flips on dark.
RC56. If both light and dark versions exist, check each palette in its own mode against RC25-RC28. [C25][C13] Why: colors are recoloured per mode to keep contrast (C25).

### Disagreements

1. **Zebra stripes.** Rutter (C2) says avoid stripes, tints and fills, and if you must, keep them subtle and in the reading direction only. Muth (C3) recommends light-grey stripes for long tables with many columns and none for short ones. RC7 follows Muth's condition with Rutter's subtlety.
2. **How strict 3:1 is for data marks.** WCAG (C4) and Chartability (C8) require 3:1 for marks needed to understand the chart. Muth (C13) notes many real charts, including Datawrapper's own, don't meet it and that WCAG "was not designed with data visualization in mind." C4 itself softens it: lines need not contrast with each other, and a data table or labelled values exempts the marks. The reviewer should fail essential marks under 3:1 and accept faint context only when RC27's conditions hold.
3. **How many colors.** Chartability (C8) caps categories at 5. Muth gives no hard cap (C16, C13: style guides range from 2 hues to 36 colors) but caps extra indicators like shapes and dashes at "three or four" (C16). ColorBrewer (C18) gives no general number. RC14 uses 5 because it's the only checkable number and comes from an accessibility audit tool.
4. **Legends vs direct labels on phones.** Datawrapper's 2016 mobile-first release (C26) switched line charts from direct labels to a legend on mobile. Muth (C16) prefers direct labels, and the EU guide (C25) says legends can go entirely when data are labelled. RC24 prefers direct labels; a legend on phone is acceptable when labels would collide, but then RC23 (a second cue besides color) matters more.
5. **What alt text should say.** Cesal (C11) wants alt text to give the reason for the chart, which is interpretive. Lundgard and Satyanarayan (C10) found 63% of blind readers don't want the author's subjective interpretation (Level 4), while sighted readers valued it. The two agree on including what the chart shows (Levels 2-3). RC34-36 keep Cesal's "reason" as a factual takeaway and push causes and opinion to the caption.
6. **Cut content on phones, or keep it.** Hoffswell et al. (C21) found removal is the most common adaptation and journalists cut by an information hierarchy. Kim et al. (C22) show removal often causes "message loss". RC43 allows cuts but tests the takeaway.
7. **Desktop first or phone first.** The journalists in C21 finish desktop and then cut down ("the mobile version comes after"). Datawrapper (C26) went mobile-first because phone readers outnumber desktop. The reviewer doesn't need to enforce an order, only that both layouts pass.
8. **Pure black backgrounds.** Muth (C17) calls pure #000000 a beginner's choice and recommends a dark grey that "still looks black"; C14 suggests backgrounds below 20% saturation and 10-25% lightness. This site uses black by design, so treat this as a known house choice, not a finding; the practical consequence is that very bright colors on pure black can vibrate, so check thin pink lines for halation on a phone.
9. **Tooltips.** Tse (C24) says assume nobody sees them. Bremer (C23) uses tap-to-reveal badges for annotations on phones. Both agree that the essential content can't live only in a hover; they differ on whether tap-reveal is acceptable for secondary detail. RC49 allows tap-reveal for secondary notes only.
10. **ColorBrewer for charts.** ColorBrewer (C18) is the default reference, but Szafir (C19) notes its schemes were designed for map-sized areas and need larger steps for small dots and thin lines. RC22 follows Szafir.

### Not used

- Stephen Few, _Show Me the Numbers_ (table chapter): never opened (only copyright-questionable copies came up), so no rule rests on it.
- Gramazio et al. Colorgorical (C20): record only; no rule cites it alone.
- Schwabish (C1): only the abstract was readable; RC2 rests on Rutter (C2).

## Part D: Motion, deception, causation and uncertainty

Researcher notes for the data-visualization reviewer agent. Every source below was opened on 2026-12-03. "read" = full text read (PDF text extracted and searched section by section); "excerpt" = abstract, landing page or a section only; "record" = existence and citation confirmed, contents not read (never the sole basis for a rule).

Quotes in "double quotes" are copied from the source text. Everything else is paraphrase.

### Sources

**D1. Animated Transitions in Statistical Data Graphics** - Jeffrey Heer, George G. Robertson (IEEE InfoVis 2007; IEEE TVCG 13(6)). https://homes.cs.washington.edu/~jheer/files/2007-AnimatedTrans-InfoVis.pdf
The foundational controlled study of animated transitions between chart states; Heer (UW IDL) and Robertson (Microsoft Research). _Verified: read._
Key content: design principles under Tversky's Congruence and Apprehension principles: maintain valid data graphics during transitions; consistent semantic-syntactic mappings; respect semantic correspondence (a mark must not be reused for a different data point); avoid ambiguity; group similar transitions (common fate); minimize occlusion; maximize predictability (slow-in slow-out); use simple transitions (translation and expand/contract beat rotation); use staging for complex transitions ("separating axis rescaling from value changes may help"); "Make transitions as long as needed, but no longer", citing Robertson et al.'s recommendation of "transition times around 1 second". Experiments used 1.25 s (Exp. 1) and 2 s (Exp. 2) transitions. Animation beat static transitions for object tracking and change estimation across conditions; staged animation was "significantly preferred" to unstaged (p < 0.003) and generally more accurate, except staging did not help a timestep scatter plot. In the donut chart, plain animation beat staged.

**D2. Effectiveness of Animation in Trend Visualization** - George Robertson, Roland Fernandez, Danyel Fisher, Bongshin Lee, John Stasko (IEEE InfoVis 2008; TVCG). https://faculty.cc.gatech.edu/~stasko/papers/infovis08-anim.pdf
Controlled study of Gapminder-style animation vs traces vs small multiples; InfoVis 10-year Test of Time award. _Verified: read (abstract, hypotheses, accuracy results)._
Key content: "Animation is the least effective form for analysis; both static depictions of trends are significantly faster than animation, and the small multiples display is more accurate." Small multiples beat animation on accuracy (p < .001). Animation was fastest in the presentation condition and rated "enjoyable and exciting", but "does lead to many participant errors". Overall accuracy averaged 65%.

**D3. Animation: can it facilitate?** - Barbara Tversky, Julie Bauer Morrison, Mireille Bétrancourt (International Journal of Human-Computer Studies 57, 2002, pp. 247-262). https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
Widely cited review in cognitive psychology; source of the Congruence and Apprehension principles. _Verified: read (abstract, sections 3-4)._
Key content: where animation seemed to beat static graphics, the animated version carried more information or added interactivity ("The apparent successes turned out not to be successes"). "Animations are often too complex or too fast to be accurately perceived." Many continuous events are understood as discrete steps, so portraying them as steps can work better. Interactivity (control over pace) may offset both problems.

**D4. Object Constancy** - Mike Bostock (bost.ocks.org, 2012). https://bost.ocks.org/mike/constancy/
Author of D3.js and former NYT graphics editor. _Verified: read._
Key content: "animation should only be used when it enhances understanding." Key each mark to its datum so it stays identifiable through filters, sorts and dimension changes; a transition between unrelated data or dimensions should cross-fade or cut rather than move marks; enter/exit by fading; axes rescale with the marks. No durations given.

**D5. Why We Are Doing Fewer Interactives** - Archie Tse, Deputy Graphics Director, The New York Times (Malofiej 24 talk slides, 2016). https://github.com/archietse/malofiej-2016 (slides PDF: https://raw.githubusercontent.com/archietse/malofiej-2016/master/tse-malofiej-2016-slides.pdf)
Primary source: the speaker's own slides, from the NYT graphics desk. _Verified: read (slide text extracted)._
Key content: "Readers just want to scroll." Rules: "If you make the reader click or do anything other than scroll, something spectacular has to happen." "If you make a tooltip or rollover, assume no one will ever see it. If content is important for readers to see, don't hide it." "Most visuals are static." "If animation or motion is needed, try to trigger it when user scrolls."

**D6. In Defense of Interactive Graphics** - Gregor Aisch (vis4.net, 31 March 2017). http://www.vis4.net/blog/in-defense-of-interactive-graphics/
Aisch was a NYT graphics editor and produced the click data behind the often-quoted "85% ignore interactives" figure. _Verified: read._
Key content: the 85% figure measured clicks on one prominent button in a couple of 2015 NYT graphics, not readers ignoring graphics. Advice: don't hide important content behind interactions, since "not everything is crucial and 15% of readers aren't nobody."

**D7. Truncating the Y-Axis: Threat or Menace?** - Michael Correll, Enrico Bertini, Steven Franconeri (ACM CHI 2020; DOI 10.1145/3313831.3376222). https://arxiv.org/abs/1907.02035
Peer-reviewed crowdsourced experiments by three established vis researchers. _Verified: read (abstract, Exp. 2, discussion, conclusion)._
Key content: truncation "has a consistent and significant impact on the perceived importance of effect sizes" in both line and bar charts, and also in bar charts with explicit broken-axis or gradient-continuation cues. "we cannot rely on visual indicators of broken or truncated axes to counteract the exaggeration". Accurate reading of the numbers did not cancel the visual magnification. But the authors "resist" the reading that all charts must include 0: "there is no obvious way for designers to relinquish the responsibility of considering effect size in their charts." Exp. 2: 32 participants; only 31% mentioned truncation in free text.

**D8. How Deceptive are Deceptive Visualizations? An Empirical Analysis of Common Distortion Techniques** - Anshul Vikram Pandey, Katharina Rall, Margaret L. Satterthwaite, Oded Nov, Enrico Bertini (ACM CHI 2015, pp. 1469-1478; DOI 10.1145/2702123.2702608). Crossref record: https://api.crossref.org/works/10.1145/2702123.2702608
Peer-reviewed CHI paper, NYU engineering and law. _Verified: record (citation confirmed via Crossref; ACM page returned 403 and no open PDF was found; techniques tested - truncated axis, area as quantity, aspect ratio, inverted axis - known only from search summaries)._ Not used as the sole basis for any rule.

**D9. Various Misleading Visual Features in Misleading Graphs: Do they truly deceive us?** - Jihyun Rho, Martina A. Rau, Shubham Kumar Bharti, Rosanne Luu, Jeremy McMahan, Andrew Wang, Xiaojin Zhu (Proceedings of the 46th Annual Conference of the Cognitive Science Society, 2024). https://escholarship.org/content/qt0kk6b4cn/qt0kk6b4cn_noSplash_989ca89348d6fab80850a2e58b6e3fd7.pdf
Peer-reviewed (CogSci), UW-Madison; compares 14 misleading graph types head to head. _Verified: read (abstract, design, results)._
Key content (odds ratios of an inaccurate answer vs the non-misleading version): large effects for line graphs with a manipulated x-axis (time intervals) (OR ~15.4) and inverted y-axis (OR ~7.1); medium for dual axes (OR ~6.3), 3D pie (OR ~4.2), scatter with flipped x-axis (OR ~4.1), 3D pop-out pie (OR ~4.0); small for log-scale scatter y-axis (OR ~2.9) and 3D bars (OR ~1.8); negligible for truncated y-axis line (OR ~1.5) and bar (OR ~1.4) and inverted map color scale (OR ~1.1); no significant effect for compressed y-axis and pictorial bars. Note this measures reading accuracy, not perceived effect size (contrast D7).

**D10. Illusion of Causality in Visualized Data** - Cindy Xiong, Joel Shapiro, Jessica Hullman, Steven Franconeri (arXiv 1908.00215, 2019; published at IEEE VIS 2019 per the authors' later citations, venue not shown on the arXiv page). https://arxiv.org/abs/1908.00215
Three crowdsourced experiments by Northwestern vis/psych researchers. _Verified: read (abstract, contributions, third-variable results)._
Key content: viewers correctly rated relations as correlated but also strongly endorsed causal readings. "causality ratings were highest for text descriptions and bar graphs, but weaker for scatter plots." "High levels of data aggregation by graphs tend to be associated with higher perceived causality." Contributions section: "Less aggregation (binning data into more groups) and dot encoding marks (instead of rectangular bars and lines) reduced the strength of perceived causal links." (The abstract's sentence on encodings reads differently: "Participants perceived line and dot visual encodings as more causal than bar encodings." Treat the encoding result as unsettled; the aggregation result is consistent.) About 31% of scatter and text trials mentioned a third variable, with no difference by chart design (chi-squared = 2.03, p = 0.57).

**D11. Frames and Slants in Titles of Visualizations on Controversial Topics** - Ha-Kyung Kong, Zhicheng Liu, Karrie Karahalios (ACM CHI 2018; DOI 10.1145/3173574.3174012). https://mail.zcliu.cs.umd.edu/vistitles/CHI18-VisTitles.pdf
Peer-reviewed CHI paper, UIUC and Adobe Research. _Verified: read (abstract, findings, design implications section)._
Key content: "the slant of the title influenced the perceived main message of a visualization, with viewers deriving opposing messages from the same visualization." Most viewers had "an unwarranted strong trust in data, believing that the information presented in data visualizations was always neutral." Warns about "the danger of subtle statistics frames": a title naming one of two variables steers viewers to the part of the chart that supports one side.

**D12. Hypothetical Outcome Plots Outperform Error Bars and Violin Plots for Inferences about Reliability of Variable Ordering** - Jessica Hullman, Paul Resnick, Eytan Adar (PLOS ONE 10(11): e0142444, 2015). https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0142444
Peer-reviewed, open access; 288 MTurk participants. _Verified: read (first 100k characters of 106k: methods, results, discussion)._
Key content: for "how often is B > A" questions, HOPs gave far lower error than error bars or violins (all p_adj < 0.001); with static plots "On no task was the mean absolute error less than 36 percentage points". Over half of 96 viewers shown error bars underestimated Pr(B > A) by about 0.5. Design used 400 ms per frame, fixed axes across frames, randomized frame order, pause/step controls; ~25 frames gives roughly ±19 points of precision, ~100 frames roughly ±9.

**D13. Uncertainty Visualization** - Lace Padilla, Matthew Kay, Jessica Hullman (chapter in Handbook of Computational Statistics and Data Science, Wiley; preprint circulated for personal use). https://moodle2.units.it/pluginfile.php/466375/mod_resource/content/0/Uncertainty_Visualization_Padilla_Kay_Hullman_2020.pdf
Review chapter by three leading uncertainty-vis researchers. _Verified: read (sections on intervals, frequency framing, deterministic construal, HOPs, boundaries)._ The hosted copy is a course upload; cite the published chapter.
Key content: interval displays (error bars, box plots) are hard for experts and novices and push viewers to treat continuous data as categorical; errors persist with instructions. Deterministic construal error: viewers read 95% CI bars on temperature forecasts as high and low temperatures, even with a key explaining them. Frequency framing (icon arrays, quantile dotplots) helps, especially low-numeracy readers. Hard boundaries create categories: "within-the-bar bias" (Newman and Scholl) makes points inside a bar seem to belong to it; viewers assume a plotted boundary's value is meaningful.

**D14. Why Authors Don't Visualize Uncertainty** - Jessica Hullman (IEEE InfoVis 2019; TVCG 26(1), 2020). https://arxiv.org/abs/1908.01697
Survey of 90 practitioners plus 13 interviews with prominent designers. _Verified: excerpt (arXiv abstract plus results section via ar5iv)._
Key content: "Clear presentation of uncertainty is an exception rather than rule". Of 85 who had tried and dropped uncertainty, 62% feared confusing or overwhelming viewers, 47% lacked the uncertainty data, 26% didn't know how to calculate it, 17% didn't want the data to look questionable. Recommends authors depict the uncertainty of their own inference process.

**D15. What Makes a Visualization Memorable?** - Michelle A. Borkin, Azalea A. Vo, Zoya Bylinskii, Phillip Isola, Shashank Sunkavalli, Aude Oliva, Hanspeter Pfister (IEEE InfoVis 2013; TVCG 19(12)). https://vcg.seas.harvard.edu/publications/20130101-what-makes-a-visualization-memorable
Large-scale Harvard/MIT study, 2,070 visualizations. _Verified: read (paper PDF via the page's /paper link: abstract, intro, attributes section)._
Key content: color and human-recognizable objects raise memorability; unique chart types beat common ones. Pictograms: mean memorability 1.93 vs 1.14 (t(297) = 13.67, p < 0.001); "not all chart junk is created equal". The authors' caveat: "a more memorable visualization is not necessarily a more comprehensible one." They measured memorability of the image, not of the data.

**D16. Beyond Memorability: Visualization Recognition and Recall** - Michelle A. Borkin, Zoya Bylinskii, Nam Wook Kim, Constance May Bainbridge, Chelsea S. Yeh, Daniel Borkin, Hanspeter Pfister, Aude Oliva (IEEE InfoVis 2015; TVCG 22(1), 2016). https://vcg.seas.harvard.edu/publications/20150101-beyond-memorability-visualization-recognition-and-recall
Eye-tracking (33 participants, 393 visualizations) plus recall descriptions. _Verified: excerpt (publication page abstract and summary; the camera-ready PDF link returned 404)._
Key content: "titles and supporting text should convey the message of a visualization"; redundant encoding helps the message land; pictograms used appropriately do not hurt understanding and can help recognition.

**D17. Useful Junk? The Effects of Visual Embellishment on Comprehension and Memorability of Charts** - Scott Bateman, Regan L. Mandryk, Carl Gutwin, Aaron Genest, David McDine, Christopher Brooks (ACM CHI 2010). https://vis.csail.mit.edu/classes/6.859/readings/pdfs/Bateman-UsefulJunk.pdf
Peer-reviewed CHI paper, University of Saskatchewan; widely debated (critiques by Stephen Few and others). _Verified: read (abstract, findings summary, discussion)._
Key content: no difference in interpretation accuracy between plain and Nigel Holmes-style charts, nor in recall after five minutes; after a 2-3 week gap, recall of topic and details was significantly better for embellished charts. Participants also saw a "value message" (an editorial judgment) significantly more often in the embellished charts, because the imagery (a monster) carried it. Small sample: 10 participants per recall condition. Authors: "we are cautious about recommending that all charts be produced in this style".

**D18. Sketchy Rendering for Information Visualization** - Jo Wood, Petra Isenberg, Tobias Isenberg, Jason Dykes, Nadia Boukhelifa, Aidan Slingsby (IEEE InfoVis 2012; TVCG 18(12), pp. 2749-2758). https://tobias.isenberg.cc/personal/papers/Wood_2012_SRI.pdf
Peer-reviewed; giCentre (City, University of London) and Inria. _Verified: read (abstract, low-level evaluation results, discussion)._ (The City repository copy at openaccess.city.ac.uk is behind a bot wall.)
Key content: "Results suggest relative area judgment is compromised by sketchy rendering and that its influence is dependent on the shape being rendered." Error rose for circles as roughness increased; rectangles held up ("performance is maintained in the case of rectangles"); "sketchy outlines with solid fill" suggested for rectangles. Sketchiness is perceived only on an ordinal scale and inconsistently between people (RMS error ~30% in ratio judgments). Earlier work found people do not intuitively read line sketchiness as measurement accuracy. Where a visualization is clearly sketchy, engagement and willingness to critique may rise.

Not used: Hullman et al. 2018 "In Pursuit of Error" (read; it is a survey of how to evaluate uncertainty vis, with no designer-facing chart rules). Chevalier et al. on staging and Wattenberger/Pudding scrollytelling were not opened.

### Rules

#### Motion and animated transitions

RD1. Every animation must show a change in the data (a filter, sort, rescale or time step); cut or cross-fade anything else. Why: animation helps only when it carries meaning, and between unrelated views moving marks imply a link that isn't there [D4][D1][D3].
RD2. Each mark that persists across a transition must stand for the same datum before and after (keyed join); never morph a mark into a different film, genre or director. Why: reusing a mark for a different data point breaks object constancy and invites wrong readings [D1][D4].
RD3. Every intermediate frame should still be a valid chart: axes move with the marks, and a value is never shown against the wrong scale mid-transition. Why: viewers read meaning into in-between states [D1].
RD4. Split complex transitions into stages, axis rescale first, then values (or position first, then shape). Check: no stage changes more than one property family. Why: staged transitions were significantly preferred and usually more accurate [D1].
RD5. Use translation or grow/shrink, not rotation or spirals; ease in and out. Why: simple, predictable paths lower cognitive load; translation and expand/contract are easier to follow than rotation [D1].
RD6. Keep each transition stage near 1 s (D1 tested 1.25-2 s; Robertson's recommendation is ~1 s); short moves can be faster, but flag any data transition under ~0.5 s or over ~2 s for a reason. Why: too fast loses tracking, too slow costs time and engagement [D1][D3].
RD7. Never use animation as the only way to compare values or trends over time; the final state (or a small-multiples or traces view) must allow the comparison statically. Why: small multiples were more accurate and static views faster for analysis; animation produced many errors even in presentation [D2][D3].
RD8. Moving marks must not overlap or hide each other during a transition. Why: occlusion makes targets hard to track [D1].
RD9. A process shown in steps (a pipeline, a method) can be a sequence of discrete frames rather than continuous motion. Why: people conceive many continuous events as discrete steps; continuous animation is often too fast to apprehend [D3].
RD10. Trigger chart motion by scroll position or a clear play control, not on a timer the reader can't control, and give HOP-style animations pause and step. Why: readers scroll; control over pace offsets animation's apprehension problem [D5][D3][D12].
RD11. Anything the reader needs (a key number, the method, a caveat, a label) must be visible without hover, tap or click. Why: "If you make a tooltip or rollover, assume no one will ever see it" [D5]; extra detail behind an interaction is fine, since some readers do click [D6].

#### Deception and axes

RD12. For every quantitative axis, state in the review whether it starts at zero and whether the visible range matches the effect the text claims; if the axis is narrowed, the text must give the absolute difference (for example, "6.2 vs 6.6 on IMDb's 10-point scale"). Why: truncation inflates perceived effect size in bars and lines alike, and readers who read the numbers correctly still feel the exaggeration [D7].
RD13. A bar chart (length encoding) starts at zero. A line or dot chart may start elsewhere only when the chosen range is defensible for the effect size claimed. Why: bar length encodes magnitude; but no chart type is exempt from the perceived-size effect, so the range is the designer's responsibility either way [D7].
RD14. Don't treat a broken-axis glyph or fade as a fix for a misleading range. Why: explicit truncation cues did not reduce the exaggeration [D7].
RD15. Never invert an axis, unequal-space time or ordinal intervals, use dual y-axes, or flip a scatter x-axis without a loud label; reject 3D charts. Why: these produced the largest drops in reading accuracy (manipulated x-axis OR ~15, inverted y OR ~7, dual axes OR ~6, 3D pie OR ~4) [D9].
RD16. A log scale must say "log scale" on the axis. Why: log-scale scatters measurably reduced reading accuracy (OR ~2.9) [D9].
RD17. Bins on an x-axis must be equal width, or their unequal widths must be visible and labeled. Why: manipulated interval spacing was the single most misleading feature tested [D9].

#### Causation and framing

RD18. For an observational correlation, the title, subtitle and caption must not use causal verbs ("causes", "drives", "leads to", "makes", "hurts") unless the method supports causation; flag them. Why: viewers already over-read causation from correlational charts, and titles shift the perceived message [D10][D11].
RD19. When a chart aggregates (bins, medians, group bars), check whether the claim also holds for the raw points, and show the raw points (or their spread) behind the aggregate. Why: more aggregation raised perceived causality; scatter plots and finer bins lowered it [D10].
RD20. Prefer a scatter or dot chart over two or three aggregated bars for a relation between two variables. Why: bar graphs and text produced the highest causal ratings; scatter plots the lowest [D10].
RD21. Name the plausible third variables (budget, era, genre, dialogue-heavy formats) in the text near the chart. Why: only about a third of viewers think of third variables unprompted, and chart design didn't change that [D10].
RD22. The title must state what the chart shows in neutral terms, or the claim the data fully supports; flag a title that names only the variable supporting one side, or a trend the data doesn't show across groups. Why: slanted titles made viewers take opposite messages from the same chart, and viewers assume charts are neutral [D11][D16].
RD23. Every claim of the form "in every genre/group" must be checked against the chart's own data; one exception group voids it. Why: a statistics frame that over-generalizes is a subtle slant readers don't detect [D11].

#### Uncertainty and sample size

RD24. Every summary marker (median, mean, bin value) must show its spread or interval, and every bin or group must show its n (on the chart or in a table). Why: summary-only displays let readers ignore uncertainty, and authors commonly leave it out even when they value it [D13][D14].
RD25. If error bars or intervals are shown, the caption must say what they are (95% CI, IQR, range). Why: viewers misread interval bars as data ranges (deterministic construal), even with a key [D13].
RD26. When the point is "how often is A higher than B", consider a frequency display (quantile dotplot, icon array) or a hypothetical outcome plot instead of error bars. Why: HOPs cut error far below error bars and violins, where mean error never fell below 36 points [D12][D13].
RD27. HOP animations: about 400 ms per frame, fixed axes across frames, random frame order, a pause/step control, and enough frames to be meaningful (25 frames is about ±19 points of precision; 100 is about ±9). Why: those were the tested settings [D12].
RD28. Bin boundaries and threshold lines must have a stated reason; flag a cut point whose value the text never justifies. Why: hard boundaries make viewers think categorically and assume the boundary's value matters [D13].
RD29. Small groups (a director with a handful of films, a sparse genre) must be marked as small or excluded with a stated minimum n. Why: unmarked small-n groups look as certain as large ones; summary encodings hide this [D13][D14].
RD30. Don't omit uncertainty because it might confuse readers; show it at the simplest level that is honest. Why: fear of overwhelming viewers was the top reason (62%) authors drop it, and the paper argues uncertainty constrains what conclusions viewers can draw [D14].

#### Embellishment and hand-drawn style

RD31. Imagery and pictograms are allowed when they reinforce the topic, but flag any illustration, color or metaphor that carries an editorial judgment the data doesn't support. Why: embellished charts were remembered better after weeks but readers took a "value message" from the imagery [D17][D15].
RD32. Never trade comprehension for memorability: check the chart still answers its question in a plain read. Why: "a more memorable visualization is not necessarily a more comprehensible one" [D15].
RD33. The chart's title and caption must state its message in words, with redundant encoding where cheap (label plus color). Why: viewers fixate on and remember titles; redundancy helps the message stick [D16].
RD34. Sketchy (hand-drawn) rendering is fine for rectangles and lines; avoid it on marks whose area encodes data, especially circles, and keep jitter small. Why: sketchiness raised area-judgment error, more for circles as roughness rose; rectangles held up [D18].
RD35. Hand-drawn wobble must never move a point's encoded position by more than its rendering size, and a scatter's dots must sit at their data coordinates; check the generator's jitter against the axis scale. Why: sketchiness is judged only ordinally and inconsistently, so it can't be trusted to read as precision; any offset is error a reader can't detect [D18].
RD36. Don't rely on sketchiness to signal uncertainty; show uncertainty explicitly. Why: people don't intuitively read sketchy lines as measurement inaccuracy, and judge degree of sketchiness inconsistently [D18].
RD37. Keep the hand-drawn look as an engagement asset, not a license for looseness: axes, ticks and labels stay legible and precise. Why: clearly sketchy charts may raise engagement and willingness to critique, which also means readers will critique [D18].

### Disagreements

- **Zero baselines.** The conventional rule (bars from zero; lines exempt) is challenged by Correll et al.: truncation inflates perceived effect size in lines too, and cues don't help, yet they reject "all charts must include 0" and put the burden on the designer to choose the range for the effect size they mean [D7]. Rho et al. found truncation barely hurt reading accuracy (OR ~1.4-1.5) [D9]. Reconciliation: truncation misleads feelings of magnitude more than reading of values, so the rule is "justify the range and state the absolute difference", not "always zero" (except bars).
- **Animation.** Heer and Robertson find well-designed transitions improve tracking and are preferred [D1]; Robertson et al. and Tversky et al. find animation worse for analysis and often too fast to apprehend [D2][D3]. Reconciliation: animate transitions between states and narrative presentation; give the reader a static view to compare.
- **Staging.** Staging was preferred and usually better, but not for a timestep scatter plot or a donut chart [D1]. Don't stage every transition by default.
- **Chart junk vs memorability.** Bateman et al. and Borkin et al. find embellishment and pictograms help recall without hurting comprehension [D17][D15][D16]; Bateman's own result shows imagery adds editorial slant, its sample was small (10 per condition), and Borkin warns memorable is not comprehensible. Tufte/Few minimalism is the opposing position (cited in D15 and D17; not read directly here).
- **Which encoding implies causation.** Xiong et al.'s abstract says line and dot encodings looked more causal than bars; the same paper's contributions section says dot marks reduced perceived causality versus bars and lines [D10]. Aggregation raising causal readings is consistent in both places; treat the encoding result as unsettled.
- **Interactivity.** Tse says assume no one sees tooltips and make most visuals static [D5]; Aisch, who produced the click data, says 15% of readers do interact and interactives are still worth making for non-essential depth [D6]. Both agree: never hide what matters.
- **Sketchy rendering.** It harms area judgment [D18] but may raise engagement [D18]; no study here measured position accuracy in sketchy scatter plots, so RD34-35 extrapolate from the area results.
