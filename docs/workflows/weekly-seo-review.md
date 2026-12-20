---
title: "Weekly SEO Review"
description: "A repeatable weekly cadence that turns health checks, audits, and trend data into a one-page brief with three owned priorities."
---

A weekly review is a cadence, not a report generator. The goal is to catch regressions early, keep one prioritized list of work, and compare this week with last week using the same inputs. Run it on the same day each week so the windows line up.

## Questions this workflow answers

> "What's the high-level health of my sites this week?"

> "What are my top three SEO priorities right now?"

> "Did last week's fixes move anything?"

> "Are we overly dependent on Google, and where is Bing underweight?"

<Tip>
  The built-in `executive_summary` and `full_site_audit` prompts bundle much of this cadence. See [Built-in Prompts](/prompts/built-in) for arguments. Use the steps below when you need to control scope or explain the output.
</Tip>

## Step 1: Check health across every property

```json
{
  "engine": "all",
  "level": "full"
}
```

With no `siteUrl`, `site_health_check` checks every verified site on Google and Bing, runs up to five checks concurrently, and sorts the results critical → warning → healthy. `level` defaults to `full`; `summary` and `full` execute the same full health handler, so there is no cheaper mode today.

Each report compares the last 7 days ending three days ago with the previous 7 days. Both engines raise issues when clicks fall 30% or more (critical) or 15% or more (warning), when a site has no current clicks and impressions (critical), and when sitemaps are missing. Google also flags impression declines at the same thresholds, a position worsening of more than 3, sitemap errors or warnings, and drop anomalies in the last 14 days at a threshold of 2.5; Bing also flags crawl issues, recent crawl errors, and any anomalies in the last 14 days at the same threshold.

If you manage many properties, confirm the list first with `sites_list`, then run the health check. For a single site, pass `siteUrl`; for Bing crawl diagnostics, pass `siteUrl` with `level: "crawl_issues"`.

## Step 2: Run the bundled audit per site

For each site that is not healthy, or each site you own this week, run the recommendation bundle:

```json
{
  "siteUrl": "https://example.com/",
  "type": "recommendations",
  "engine": "all"
}
```

- **Google** combines low-hanging fruit, cannibalization, and quick wins into prioritized opportunities and warnings.
- **Bing** combines low-hanging fruit, low CTR, cannibalization, and striking distance into prioritized recommendations.

The bundle is a starting point, not a complete review. Pull a specific audit when you need the underlying rows or a different threshold:

| Need | Audit type |
| --- | --- |
| Page-two opportunities | `quick_wins` or `striking_distance` |
| Positions 5–20 with volume | `low_hanging_fruit` with `minImpressions` |
| Titles that underperform their position | `low_ctr` |
| Queries that disappeared | `lost_queries` |
| Pages competing for one query | `cannibalization` |
| Brand versus non-brand mix | `brand_vs_nonbrand` with `brandKeywords` |

```json
{
  "siteUrl": "https://example.com/",
  "type": "brand_vs_nonbrand",
  "brandKeywords": ["example", "example app"],
  "engine": "all"
}
```

`brandKeywords` is joined with `|` into a case-insensitive regex; if omitted, it falls back to `"brand"`. Brand declines usually point to reputation, demand, or navigational SERP changes; non-brand declines point to ranking, content, or algorithm issues.

## Step 3: Read the performance trend

```json
{
  "siteUrl": "https://example.com/",
  "mode": "period_over_period",
  "engine": "all"
}
```

With no dates, `analytics_compare` uses the last 28 days ending three days ago against the preceding 28 days, returning clicks, impressions, CTR, and position plus absolute and percentage changes. A four-week window smooths weekly noise better than a seven-day comparison.

```json
{
  "siteUrl": "https://example.com/",
  "engine": "all",
  "threshold": 1.5
}
```

`analytics_anomalies` adds day-level context: Google flags days in the last 30 ending three days ago whose clicks Z-score exceeds `threshold`; Bing flags day-over-day moves above `threshold / 10` in the last 14 days when the prior day had more than 10 clicks. Anomalies are signals, not causes, and the date arguments are not forwarded by the handler.

## Step 4: Compare engines

```json
{
  "siteUrl": "https://example.com/",
  "dimension": "query",
  "startDate": "2026-11-20",
  "endDate": "2026-12-17"
}
```

`compare_engines` requires `siteUrl`, defaults to `dimension: "query"`, and returns per-engine clicks, impressions, CTR, and position with deltas and signals. Review the summary fields `total_keys`, `google_total_clicks`, `bing_total_clicks`, and `google_dependency_score`, then scan for:

- `bing_opportunity` — strong Google position (1–5) with more than 50 Google clicks but Bing at position 10 or unranked.
- `google_dependency_risk` — Google holds at least 85% of clicks on a row with more than 100 total clicks.
- `ctr_mismatch` — CTR differs by at least 0.05 while positions are within 2.
- `ranking_divergence` — positions differ by 7 or more.

CTRs are fractions from 0 to 1. A row with `ctr_delta` of 0.04 is a four-point gap, not 4%.

## Step 5: Review content and AI visibility

Use the content audits to catch decay and snippet problems:

```json
{
  "siteUrl": "https://example.com/",
  "type": "low_ctr",
  "engine": "google"
}
```

`low_ctr` flags position ≤ 10 rows with impressions above the strict minimum on Google (default 500) or at or above the minimum on Bing (default 10), configurable with `minImpressions`, whose CTR is below 60% of the position benchmark. The benchmarks are heuristic industry values, not platform thresholds.

```json
{
  "siteUrl": "https://example.com/",
  "type": "lost_queries",
  "engine": "all"
}
```

`lost_queries` catches queries where previous clicks were at least 5 and current clicks are zero or below 20% of the prior value, returned as query + page pairs on Google and query-level rows on Bing.

For AI surfaces, run:

```json
{
  "siteUrl": "https://example.com/",
  "engine": "all",
  "days": 28,
  "includePages": true,
  "minImpressions": 10
}
```

`genai_query_insights` combines Google's official `generativeAi` stats with heuristic conversational-query detection on Google and Bing. The heuristic undercounts, and Google's scope lacks query-level breakdowns. For official Google numbers alone, use `analytics_query` with `scope: "generativeAi"` (Google-only, no `query` dimension or position, data from May 18, 2026).

## Step 6: Validate technical health

Check sitemaps first:

```json
{
  "siteUrl": "https://example.com/",
  "engine": "all"
}
```

`sitemaps_list` returns submitted sitemaps, crawl status, and error counts. Missing sitemaps and sitemap errors are already surfaced by `site_health_check`, but the list shows which feed is failing.

Then inspect pages that lost traffic or changed recently:

```json
{
  "siteUrl": "https://example.com/",
  "urls": [
    "https://example.com/features/ai-search/",
    "https://example.com/blog/mcp-overview/"
  ],
  "engine": "all"
}
```

`inspection_inspect` requires `siteUrl` and a `urls` array. Use it on the top affected URLs, not the whole site. For the top traffic pages, run `pagespeed_analyze` with `strategy: "mobile"` when speed is a plausible factor; it returns Lighthouse scores, Core Web Vitals, and CrUX data. The free PageSpeed quota is about 100 requests per day, so sample rather than sweep.

## Step 7: Add GA4 and AdSense context (optional)

If GA4 is configured, one or two reports are enough for a weekly review:

```json
{
  "propertyId": "123456789",
  "metricType": "user_behavior",
  "startDate": "2026-12-13",
  "endDate": "2026-12-19"
}
```

Use `metricType: "conversion_funnel"` to see whether search landing pages still convert, and `metricType: "ai_traffic"` to track post-click referrals from AI assistants. `ai_traffic` measures sessions that clicked through, not impressions or citations inside AI answers.

If AdSense is connected, `adsense_report` gives earnings by dimension for the period, and `adsense_payments_alerts` surfaces payments and account alerts (such as policy issues or payment holds). Skip both when AdSense is not configured; they are not part of the core SEO loop.

## Step 8: Write the one-page brief

Keep the output to one page: status, three priorities, an owner and due date for each, and the metric that will show whether the work landed. Next week, compare against this brief before adding new items.

| Section | Content |
| --- | --- |
| Status | Healthy, warning, or critical per site, with the one metric that changed most |
| Priorities | Three items maximum, each tied to a tool finding |
| Owner and due | A person and a date, not a team and a quarter |
| Metric to watch | The exact query, page, or site metric and the window |
| Carried over | Items from last week that slipped, and why |

### Illustrative brief

The figures below are **illustrative only**; they are invented.

```text
Weekly SEO Brief — week of 14 Dec 2026
Site: https://example.com/ — WARNING

Status: Clicks -6% WoW, impressions -9%. Health check flags a missing
sitemap and two anomaly days. Google share 91% (dependency risk).

Top 3 priorities
1. Restore the /guides/ sitemap — owner: Priya — due Wed
   Evidence: sitemaps_list error count, site_health_check warning
   Watch: indexed URLs under /guides/ next week
2. Fix low CTR on 4 position-3 pages — owner: Sam — due Fri
   Evidence: seo_audit low_ctr, benchmark 10% vs actual 2.1%
   Watch: CTR on those 4 pages over 28 days
3. Investigate 3 lost queries on /blog/ — owner: Ana — due next Tue
   Evidence: seo_audit lost_queries, inspection shows indexed
   Watch: clicks on the 3 query-page pairs

Carried over: internal-link pass on /features/ (slipped from last week)
```

Every number in that brief should be traceable to a tool call from this week's run.

## Pitfalls

- **Changing the day or window each week.** Comparisons drift and trends look real when they are not.
- **Reporting the bundle without checking rows.** `recommendations` is a summary; validate before assigning work.
- **Treating anomalies as causes.** They mark unusual days, not reasons.
- **Reviewing only Google.** Bing opportunity and dependency signals disappear from view.
- **Sweeping PageSpeed across the site.** Quota is limited; sample the pages that matter.
- **Letting the brief grow.** More than three priorities means none of them get done.
- **Forgetting the three-day delay.** This week's data is partial for the last three days.

## Related pages

- [Site Health Check](/tools/site-health) — health levels, crawl issues, and issue thresholds.
- [SEO Intelligence Tools](/tools/seo-intelligence) — every audit type and its thresholds.
- [Analytics Tools](/tools/analytics) — comparisons, anomalies, GA4, and generative AI visibility.
- [Compare Engines](/tools/compare-engines) — signals and summary fields.
- [Sites & Sitemaps](/tools/sites-and-sitemaps) — sitemap listing and submission.
- [Built-in Prompts](/prompts/built-in) — `executive_summary` and `full_site_audit`.
- [Data vs. Intelligence](/concepts/data-vs-intelligence) — formulas behind the scores.
