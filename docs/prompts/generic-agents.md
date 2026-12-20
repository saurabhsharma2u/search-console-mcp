---
title: "Generic Agent Prompts"
description: "Portable prompts for any MCP client, using registered v2.1.5 tools and explicit engine, date, and scope parameters."
---

These prompts work in any MCP-compatible client. They use a tool-first structure, name the registered tools explicitly, and ask the agent to separate evidence from inference.

## Discoverability and sitemap audit

Use this to confirm that a property is accessible and that its sitemaps and key URLs are discoverable.

```markdown
Audit search discoverability for https://example.com/.

1. Call sites_list with engine "all" and confirm that "https://example.com/" is present for Google and Bing. Report any engine-specific error separately.
2. Call sitemaps_list with siteUrl "https://example.com/" and engine "all". List each sitemap, its status, and any errors or warnings returned.
3. From the sitemap URLs, choose five representative pages and call inspection_inspect with siteUrl "https://example.com/", urls [...], and engine "all". Report indexing state, canonical selection, and crawl blockers.
4. Return a table of sitemap or URL, engine, status, evidence, and next step. Distinguish a sitemap problem from an indexing problem.

Use only the tools above. Do not assume a URL is indexed because it appears in a sitemap.
```

## Portfolio overview

Use this when you manage several properties and need a short prioritized list.

```markdown
Build a portfolio overview for all properties available to this account.

1. Call sites_list with engine "all". Group properties by engine and remove duplicates.
2. For each property, call analytics_query with engine "google", dimensions [], explicit startDate and endDate for the last seven complete days, and rowLimit 1. Report total clicks and impressions. Do not use engine "all" for a like-for-like Bing total: the Bing branch ignores these dates, dimensions, filters, and rowLimit and returns its own query-level rows.
3. For each property, call analytics_compare with mode "period_over_period" and explicit dates for the last seven days versus the preceding seven days. Report click and impression change.
4. Optionally call site_health_check with engine "all" and level "summary" to check all verified properties, or pass siteUrl for a single property. The "summary" and "full" levels return the same full report. If GA4 is connected, you may add analytics_advanced with the propertyId I provide, metricType "user_behavior", and explicit startDate and endDate for the same window, but keep GA4 findings separate from search data.
5. Rank properties by absolute click loss and by percentage decline. Return the three properties that need attention first, with the evidence for each.

Do not merge Google, Bing, and GA4 metrics into a single score. State which engine or platform each number comes from.
```

## Health check and failure diagnosis

Use this for a routine health sweep or when a tool returns zero results or an authentication error.

```markdown
Run a health check for https://example.com/ and diagnose any failures.

1. Call site_health_check with siteUrl "https://example.com/", engine "all", and level "full". Report Google and Bing status separately. The levels "summary" and "full" currently run the same full check.
2. If the issue appears to be crawl-related and Bing is connected, call site_health_check with siteUrl "https://example.com/" and level "crawl_issues"; this branch ignores engine and returns only the top-level `bingCrawlIssues` and `bingCrawlStats` keys.
3. If any tool returns an authentication, permission, or zero-result error, call diagnostics with no arguments. Report which accounts are connected, which platform failed, and the error message returned.
4. For the affected site, call inspection_inspect with engine "all" for up to five important URLs to check indexing and canonical status.
5. Return a ranked list of sites or issues, the evidence, the likely cause, and the next diagnostic step. Do not claim a cause that the diagnostics or health output does not support.
```

## Cross-engine comparison

Use this to compare Google and Bing on the same queries and identify one-engine gaps.

```markdown
Compare Google and Bing performance for https://example.com/.

1. Call compare_engines with siteUrl "https://example.com/", dimension "query", explicit startDate and endDate, and limit 200. Do not pass minImpressions or minClicks; the current schema does not support them.
2. Report `summary.google_total_clicks`, `summary.bing_total_clicks`, and `summary.google_dependency_score`. Per-row impressions, CTR, and average position are returned under `rows[].google` and `rows[].bing`; if you need aggregate totals for those metrics, derive them from the rows and state that they are row-derived.
3. Group rows by the signal names in `rows[].signals`: bing_opportunity, google_dependency_risk, ctr_mismatch, and ranking_divergence. For each group, cite the query, both positions, and Google's click share (`deltas.click_share_google`).
4. Identify the five largest gaps in each direction: Google stronger and Bing stronger.
5. Recommend three actions per engine. State the evidence, the metric that should move, and how to verify the change with compare_engines later.

Use only compare_engines for the comparison. Do not describe a signal as proof of intent, penalty, or causality.
```

## Indexing request workflow

Use this only after inspection shows that a URL is eligible and the site owner has approved a submission.

```markdown
Prepare an indexing request for https://example.com/new-page/.

1. Call inspection_inspect with siteUrl "https://example.com/", urls ["https://example.com/new-page/"], and engine "all". Report indexing state, canonical selection, and any crawl blocker. If the page is already indexed and canonical, stop and say no submission is needed.
2. Ask me to confirm the target engine and method before submitting. Do not submit on your own.
3. If I approve a standard submission, call indexing_submit with siteUrl "https://example.com/", urls ["https://example.com/new-page/"], and method "standard". Use engine "all" only when the page qualifies for Google's supported content types; otherwise use engine "bing" for Bing-only submission. Set engine explicitly: indexing_submit defaults to "google" when engine is omitted.
4. If I approve IndexNow instead, call indexing_submit with method "index_now", urls [...], key "...", and host "example.com". IndexNow is a separate protocol; engine and siteUrl are not used for that method.
5. If the call fails with a missing-scope error, report the missing capability and scope. Do not retry with broader credentials. Explain that Google Indexing API access is a separate opt-in scope from Search Console read access.
6. Call indexing_status with siteUrl "https://example.com/", type "status", and url "https://example.com/new-page/" to check the Google notification status. For Bing quota, call indexing_status with siteUrl "https://example.com/", type "quota", and engine "bing"; the quota branch always queries Bing and ignores engine.

Remember that Google's Indexing API is officially supported for pages with JobPosting or BroadcastEvent structured data. For ordinary pages, prefer sitemaps, internal links, and normal crawling. Do not promise that a submission will cause indexing.
```

## Common tips

### Engine defaults differ

| Tool | Default `engine` |
| --- | --- |
| `analytics_query` | `"all"` |
| `analytics_compare` | `"all"` |
| `analytics_anomalies` | `"all"` |
| `site_health_check` | `"all"` |
| `seo_audit` | `"all"` |
| `sites_list` | `"all"` |
| `sitemaps_list` / `sitemaps_submit` / `sitemaps_delete` | `"all"` |
| `genai_query_insights` | `"all"` |
| `indexing_submit` | `"google"` |
| `seo_keywords_research` | `"google"` |
| `compare_engines` | No `engine` parameter; always compares Google and Bing |

Pass `engine` explicitly when the answer depends on one platform. A default of `"all"` can hide which engine produced a row.

### Dates and data delay

- Search Console tools default to a window ending about three days ago. Use explicit `startDate` and `endDate` when comparing periods.
- `compare_engines` defaults to the current date as the end date and 28 days ago as the start date. Pass explicit dates for a like-for-like comparison with Search Console tools.
- `analytics_compare` with `mode: "trends"` or `"drop_attribution"` uses each engine's fixed comparison window; explicit date arguments apply to `period_over_period`.
- `analytics_anomalies` accepts date arguments but the current handler does not forward them; tune sensitivity with `threshold` instead.

### Scope results

- Use `dimensions` to avoid pulling more rows than needed.
- Use `rowLimit` for `analytics_query` and `limit` for `compare_engines`. AdSense `rowLimit` is capped at 200.
- For large sites, ask for a specific page, query, or date slice rather than "everything."

### Ask for evidence

End every prompt with a request for the metric, date, URL, or signal behind each conclusion, and ask the agent to label correlation separately from causation.

## Related pages

- [First Queries](/getting-started/first-queries) — a guided introduction to the core tools.
- [Analytics Tools](/tools/analytics) — parameters, defaults, and response shapes.
- [SEO Intelligence Tools](/tools/seo-intelligence) — audit types and thresholds.
- [Compare Engines](/tools/compare-engines) — signals and supported parameters.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy aliases if a client sends older names.
