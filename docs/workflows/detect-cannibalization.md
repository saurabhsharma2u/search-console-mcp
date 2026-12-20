---
title: "Detecting Cannibalization"
description: "Find queries where multiple pages compete, interpret the conflict score, and choose a resolution path with evidence."
---

Keyword cannibalization is when two or more pages on the same site rank for the same query and split or alternate the click. It is not automatically a problem: a category page and a blog post can both appear without harm. It becomes a problem when the overlap is material and neither page earns the clicks its position should produce.

## Questions this workflow answers

> "Are any of my pages competing with each other for the same terms?"

> "Why does this query keep switching between two URLs?"

> "Should I merge these posts, redirect one, or differentiate them?"

> "Is the conflict the same on Google and Bing?"

## Step 1: Run the cannibalization audit

```json
{
  "siteUrl": "https://example.com/",
  "type": "cannibalization",
  "engine": "all"
}
```

`seo_audit` runs Google and Bing in parallel and keys the result by engine. Each engine returns its flagged queries or an `error` object. Google's cannibalization audit uses 28 days ending three days ago. Bing's cannibalization audit calls Bing query-page stats without explicit date bounds, so the analyzed range is whatever Bing returns for that endpoint.

Run a single engine when you want to isolate one index:

```json
{
  "siteUrl": "https://example.com/",
  "type": "cannibalization",
  "engine": "google"
}
```

## Step 2: Understand what qualifies

The thresholds are strict, and they differ slightly by engine.

| Condition | Google | Bing |
| --- | --- | --- |
| Pages per query | At least 2 rows at position ≤ 20 | At least 2 query-page rows |
| Impressions per row | ≥ 50 | ≥ 50 |
| Conflict rule | `clickShareConflict > 0.1` **or** second page has more than 20% of the top page's impressions | Same rule |
| Result limit | 30 | 30 |

The conflict score measures how evenly clicks are distributed:

```text
share_i = clicks_i / totalClicks
clickShareConflict = 1 − Σ(share_i²)
```

- **Near 0** means one page captures nearly all the clicks. This is usually minor overlap or a clear primary page with a weaker secondary.
- **Higher values** mean clicks are split across pages. This is the pattern that most often signals a real problem.
- Results are sorted by `totalClicks × clickShareConflict`, so high-traffic, evenly split queries rise to the top.

<Note>
  A query can be flagged with a low conflict score because the second page holds more than 20% of the top page's impressions even when it earns few clicks. That is impression overlap, not necessarily click competition. Read the score and the row counts together before acting.
</Note>

## Step 3: Validate the flagged query

The audit tells you where overlap exists. It does not tell you which page should win.

1. **Inspect both URLs** for indexing, canonical, and crawl status:

   ```json
   {
     "siteUrl": "https://example.com/",
     "urls": [
       "https://example.com/blog/mcp-overview/",
       "https://example.com/docs/protocol-comparison/"
     ],
     "engine": "all"
   }
   ```

   `inspection_inspect` requires `siteUrl` and a `urls` array. If one URL is not indexed or canonicalizes elsewhere, fix that before considering a content merge.

2. **Pull query + page rows** to see the actual split:

   ```json
   {
     "siteUrl": "https://example.com/",
     "engine": "google",
     "dimensions": ["query", "page"],
     "startDate": "2026-11-20",
     "endDate": "2026-12-17",
     "filters": [
       { "dimension": "query", "operator": "equals", "expression": "mcp vs rest api" }
     ]
   }
   ```

   Compare clicks, impressions, CTR, and position for each URL. A page with many impressions and almost no clicks is either a poor snippet or the wrong intent for the query.

3. **Read both pages.** Check title, H1, opening section, and internal links. Ask which page a searcher would expect to land on, and whether the two pages answer different questions.

4. **Check the other engine** when the conflict looks engine-specific:

   ```json
   {
     "siteUrl": "https://example.com/",
     "dimension": "query",
     "startDate": "2026-11-20",
     "endDate": "2026-12-17"
   }
   ```

   `compare_engines` returns per-engine position and CTR plus signals such as `ranking_divergence` and `ctr_mismatch`. If Bing consistently prefers one URL while Google alternates, the fix may be a canonical or intent clarification rather than a merge.

5. **Use PageSpeed only if technical issues are plausible.** Slow mobile pages can suppress engagement, but speed is rarely the cause of cannibalization. Run `pagespeed_analyze` with `strategy: "mobile"` when the validation points there, not by default.

## Step 4: Choose a resolution path

Pick the path that matches the evidence. There is no automatic fix, and the tools do not apply changes.

| Situation | Resolution |
| --- | --- |
| Two pages target the same intent; one is clearly stronger | Consolidate the weaker content into the stronger page, then 301-redirect the weaker URL |
| Same topic, different depth or format | Differentiate intent: make one the overview and the other the deep reference, and cross-link with distinct anchors |
| One page is the intended authority, the other drifts in | Link the weaker page to the primary with a clear anchor, and adjust the weaker page's title to stop targeting the query |
| Both pages earn clicks for different sub-intents | Keep both, sharpen titles and H1s, and add internal links that clarify which page serves which question |
| The overlap is only impression-level with low conflict | Monitor; no change may be the right call |

For a consolidation, move unique sections and examples first, then redirect. For differentiation, rewrite titles and intros so the pages no longer promise the same answer. Avoid redirecting a page that still earns clicks for other queries without checking its full query set.

## Step 5: Verify after re-crawl

After the change ships and the pages are re-crawled:

- Re-run `seo_audit` with `type: "cannibalization"` and confirm the query no longer appears, or appears with a much lower score.
- Run `inspection_inspect` on the redirect target and the redirected URL to confirm the canonical signal.
- Use `analytics_query` with `dimensions: ["query", "page"]` to confirm clicks consolidated onto the intended URL.
- Use `analytics_compare` after 14–28 days to check that total clicks for the query did not fall.

Give the change at least one full crawl cycle. A redirect can take days to be reflected, and Search Console reporting adds a three-day delay.

## Illustrative example

The figures below are **illustrative only**; they are invented.

```text
Query: "mcp vs rest api"
Pages: /blog/mcp-overview/  and  /docs/protocol-comparison/
Impressions: 1,800 and 900
Clicks: 54 and 18
Positions: 4 and 5
clickShareConflict: 0.375
totalClicks × conflict: 27.0
```

Both pages clear the 50-impression floor and the second page holds 50% of the top page's impressions, so the query is flagged. The conflict score of 0.375 reflects a 75/25 click split, not a 50/50 swap. Validation shows the docs page is indexed, self-canonical, and has the stronger technical depth, while the blog post duplicates the comparison and links nowhere.

A reasonable recommendation: move the blog post's unique examples into the docs page, redirect the blog post to the docs page, and update internal links. Then verify after re-crawl. That is a judgment call from the evidence, not an action the tool performs.

## Pitfalls

- **Treating every flag as a problem.** Low conflict or impression-only overlap is often harmless.
- **Reading the score backwards.** Near 0 means one page dominates clicks; higher means clicks are split.
- **Ignoring the row minimums.** Both rows need at least 50 impressions, so small queries never appear.
- **Merging before inspecting.** A noindexed or mis-canonicalized page can look like cannibalization when it is an indexing bug.
- **Redirecting a multi-query page.** Check the weaker page's full query set before removing it.
- **Expecting instant confirmation.** Re-crawl and the three-day reporting delay both apply.

## Related pages

- [SEO Intelligence Tools](/tools/seo-intelligence) — cannibalization thresholds and conflict formula.
- [Finding Quick Wins](/workflows/find-quick-wins) — when overlap is better handled as a page-two opportunity.
- [Inspection & Performance](/tools/inspection) — indexing and PageSpeed validation.
- [Compare Engines](/tools/compare-engines) — engine-specific ranking differences.
- [Analytics Tools](/tools/analytics) — query and page reporting.
