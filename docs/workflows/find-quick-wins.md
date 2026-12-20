---
title: "Finding Quick Wins"
description: "Turn striking-distance and page-two rankings into a prioritized, validated action list using seo_audit and supporting checks."
---

Quick wins are queries where a page already earns impressions but ranks just below the positions that capture most clicks. The work is to find them, validate that the page deserves the click, and prioritize by realistic upside rather than raw position alone.

## Questions this workflow answers

> "I need easy SEO wins for this project. What should I focus on first?"

> "Which pages rank on page two with real impression volume?"

> "Where can a title, intro, or internal link move a page onto page one?"

> "Which opportunities are worth the effort this month?"

<Tip>
  The built-in `find_quick_wins` prompt runs the core sequence. See [Built-in Prompts](/prompts/built-in). Use the steps below to validate and prioritize what it returns.
</Tip>

## Step 1: Pick the right audit type

Three `seo_audit` types cover overlapping bands. They are not interchangeable.

| Type | Positions | Threshold and limit | Sorted by |
| --- | --- | --- | --- |
| `striking_distance` | 8–15 | Limit 50; no impression minimum of its own | Impressions |
| `low_hanging_fruit` | 5–20 | Google default 100 impressions (configurable), Bing default 10 (configurable), limit 50 | `potentialClicks` |
| `quick_wins` | Google 11–20 page + query; Bing 5–20 query | Google impressions ≥ 100, limit 20; Bing limit 50 | `potentialClicks` |

`striking_distance` is the broadest net and uses positions 8–15, not 11–20. `quick_wins` on Google is the tightest list: page + query pairs in positions 11–20 with at least 100 impressions, capped at 20 rows. On Bing, `quick_wins` maps to Bing's low-hanging-fruit routine, so the position band widens to 5–20 and `minImpressions` is forwarded.

<Note>
  `minImpressions` exists in the schema for every audit type, but the handler forwards it only to `low_hanging_fruit` (Google and Bing), `low_ctr` (Google and Bing), and Bing's `quick_wins` mapping. Google `quick_wins` always uses its built-in 100-impression floor, and `striking_distance` uses its own thresholds.
</Note>

## Step 2: Run the audits

Start with the tight Google list and the broad cross-engine list:

```json
{
  "siteUrl": "https://example.com/",
  "type": "quick_wins",
  "engine": "google"
}
```

```json
{
  "siteUrl": "https://example.com/",
  "type": "striking_distance",
  "engine": "all"
}
```

To raise the bar on volume for a large site, use `low_hanging_fruit` with an explicit floor:

```json
{
  "siteUrl": "https://example.com/",
  "type": "low_hanging_fruit",
  "minImpressions": 500,
  "engine": "google"
}
```

Results are keyed by `google` and `bing`. Each engine returns an array, an empty array when nothing clears the thresholds, or an `error` object if that engine fails. Google audits use 28 days ending three days ago. Bing's `quick_wins` and `low_hanging_fruit` call Bing query stats without explicit date bounds, so the analyzed range is whatever Bing returns for those endpoints.

## Step 3: Read `potentialClicks` correctly

For `quick_wins`, `low_hanging_fruit`, and Bing recommendations, the server ranks rows with:

```text
potentialClicks = max(0, round(impressions × 0.15) − clicks)
```

The 15% rate is a conservative top-three ranking assumption. It is a prioritization heuristic, not a forecast, and it says nothing about whether a page can actually reach the top three. A row with 2,000 impressions and 20 clicks scores higher than a row with 300 impressions and zero clicks even if the smaller query is easier to win.

Also remember what Search Console impressions are: observed appearances in the reporting window, not monthly search volume. Do not convert them into keyword volume or present them as demand estimates.

## Step 4: Validate each candidate

An audit row is a lead, not a decision. Check four things before assigning work.

1. **Intent and snippet fit.** Open the ranking URL. Does the title, H1, and opening paragraph match the query's intent? A page ranking 12th for a comparison query because it is a product page is not a quick win; it is an intent mismatch.
2. **Indexing and canonical health.** Confirm the URL is indexed and self-canonical.

   ```json
   {
     "siteUrl": "https://example.com/",
     "urls": ["https://example.com/features/ai-search/"],
     "engine": "all"
   }
   ```

   `inspection_inspect` requires `siteUrl` and a `urls` array. Google supports single or batch inspection; Bing inspects sequentially. Results are keyed by engine with errors isolated per engine.

3. **Speed, when engagement is the blocker.** If the page loads slowly on mobile, a ranking gain may not convert into clicks or engagement.

   ```json
   {
     "url": "https://example.com/features/ai-search/",
     "strategy": "mobile"
   }
   ```

   `pagespeed_analyze` defaults to mobile and returns Lighthouse scores plus Core Web Vitals and CrUX data. `cwvOnly: true` returns the full analysis for both mobile and desktop. The free API allows roughly 100 requests per day; set `PAGESPEED_API_KEY` for 25,000.

4. **CTR versus position.** Pull the page + query row to see whether the click-through rate is already weak for its position:

   ```json
   {
     "siteUrl": "https://example.com/",
     "engine": "google",
     "dimensions": ["query", "page"],
     "startDate": "2026-11-20",
     "endDate": "2026-12-17",
     "filters": [
       { "dimension": "page", "operator": "contains", "expression": "/features/ai-search/" }
     ]
   }
   ```

   A page at position 9 with a 0.4% CTR has a snippet problem as much as a ranking problem. Fix the title and description before chasing links.

## Step 5: Prioritize by realistic upside and effort

Rank candidates with a simple score rather than raw impressions:

```text
priority ≈ (impressions × realistic CTR gain) / effort
```

Use a realistic CTR gain, not the 15% heuristic. Moving from position 14 to position 8 typically earns a fraction of top-three CTR, and a commercial query with strong competition may not move at all.

| Effort | Typical work |
| --- | --- |
| Low | Rewrite title and meta description; add two internal links from relevant pages; tighten the intro |
| Medium | Add a missing section or comparison table; consolidate near-duplicate content; improve mobile layout |
| High | New page, major rewrite, or a link campaign |

Prefer a short list of validated, low-effort edits over a long list of theoretical wins. Ten title rewrites that ship beat fifty opportunities that stall.

## Step 6: Measure after 14–28 days

Record the baseline window and the ship date. After 14–28 days, re-run the same audit and compare periods:

```json
{
  "siteUrl": "https://example.com/",
  "mode": "period_over_period",
  "startDate": "2026-12-01",
  "endDate": "2026-12-28",
  "compareStartDate": "2026-11-03",
  "compareEndDate": "2026-11-30"
}
```

`analytics_compare` returns clicks, impressions, CTR, and position for both windows plus absolute and percentage changes. Then re-run `seo_audit` with the same type to see whether the rows moved out of the band. Expect noise: a single query can move for reasons unrelated to your edit, so judge the cohort, not one row.

## Illustrative output

The table below is **illustrative only**; the numbers are invented.

| Query | Page | Position | Impressions | Clicks | CTR | `potentialClicks` | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| best ai search tools | `/features/ai-search/` | 12 | 2,400 | 48 | 2.0% | 312 | Rewrite title, add comparison table, 3 internal links |
| mcp vs rest api | `/blog/mcp-overview/` | 9 | 1,100 | 22 | 2.0% | 143 | Tighten intro, add code sample |
| search console api limits | `/docs/api/limits/` | 14 | 700 | 7 | 1.0% | 98 | Merge with the quota FAQ, redirect the duplicate |

A reasonable summary to the user: "Three validated opportunities, all low effort. The first is the strongest by impressions; the second has the best intent fit; the third needs consolidation before promotion."

## Pitfalls

- **Treating `potentialClicks` as a forecast.** It is `impressions × 15%` minus current clicks.
- **Assuming `minImpressions` applies everywhere.** It does not affect Google `quick_wins` or `striking_distance`.
- **Calling Search Console impressions "search volume".** They are observed impressions in the window.
- **Skipping validation.** A high-impression row can be an intent mismatch, a duplicate, or a noindexed URL.
- **Optimizing position while ignoring CTR.** A page that moves from 12 to 8 but keeps a 1% CTR has gained little.
- **Judging after a week.** Ranking and CTR changes need 14–28 days to stabilize.

## Related pages

- [SEO Intelligence Tools](/tools/seo-intelligence) — full `seo_audit` threshold reference.
- [Analytics Tools](/tools/analytics) — query and comparison parameters.
- [Inspection & Performance](/tools/inspection) — indexing and PageSpeed checks.
- [Detecting Cannibalization](/workflows/detect-cannibalization) — when the "quick win" is really two pages competing.
- [Data vs. Intelligence](/concepts/data-vs-intelligence) — how `potentialClicks` and CTR benchmarks are derived.
