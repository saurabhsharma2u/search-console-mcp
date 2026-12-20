---
title: "Built-in MCP Prompts"
description: "Reference for the 14 workflow prompts exposed by the server, their arguments and defaults, and how to map legacy tool names in prompt text to the current v2.1.5 schema."
---

MCP prompts are server-provided workflow templates. An MCP client can list them with `prompts/list` and render one with `prompts/get`; the server returns a user-role message containing instructions. The server does **not** execute the tools in that message — the connected agent reads the workflow and calls tools itself.

The 14 prompts below are registered in `src/prompts/index.ts`. Their generated text adapts to the platforms enabled in the current configuration: Google Search Console, Bing Webmaster Tools, GA4, and AdSense. All prompt arguments are strings; optional arguments fall back to the defaults shown.

## Prompt inventory

| Prompt | Arguments | Defaults | Workflow coverage |
| --- | --- | --- | --- |
| `investigate_traffic_drop` | `site_url?`, `period?` | `period: "last 28 days"` | Anomaly confirmation, trend, drop attribution, affected pages, indexing checks, Bing/GA4 variants |
| `find_quick_wins` | `site_url?`, `min_impressions?`, `date_range?` | `min_impressions: "1000"`, `date_range: "last 90 days"` | Striking-distance and low-hanging-fruit candidates, PageSpeed checks, Bing/GA4 variants |
| `full_site_audit` | `site_url?`, `brand_terms?`, `date_range?` | `date_range: "last 90 days"` | Brand split, cannibalization, lost queries, low CTR, sitemaps, Bing/GA4 variants |
| `analyze_page` | `page_url` (required), `date_range?` | `date_range: "last 28 days"` | Indexing, page-level queries, trend, PageSpeed, structured data, Bing/GA4 variants |
| `platform_comparison` | `site_url?`, `date_range?` | `date_range: "last 28 days"` | Google vs Bing query comparison; requires both engines |
| `content_opportunity_report` | `site_url?`, `date_range?` | `date_range: "last 90 days"` | Low CTR, cannibalization, lost queries, Bing low CTR, GA4 content variant |
| `executive_summary` | `site_url?`, `brand_terms?`, `date_range?`, `compare_to?` | `date_range: "last 28 days"`, `compare_to: "previous period"` | Period comparison, brand split, anomalies, Bing/GA4 variants |
| `ga4_traffic_audit` | `property_id` (required), `date_range?` | `date_range: "last 28 days"` | GA4 acquisition, landing pages, funnel, user behavior |
| `adsense_earnings_review` | `date_range?` | `date_range: "last 28 days"` | Daily earnings, domain breakdown, payments and alerts |
| `adsense_monetization_audit` | `date_range?` | `date_range: "last 30 days"` | Ad unit, platform, and country RPM analysis; policy alerts |
| `seo_traffic_detective` | `siteUrl?`, `days?` | `siteUrl: "the active site"`, `days: "30"` | Health check, daily performance, update correlation, affected pages and queries |
| `seo_striking_distance` | `siteUrl?`, `minImpressions?` | `siteUrl: "the active site"`, `minImpressions: "500"` | Striking-distance queries and title/content recommendations |
| `seo_cannibalization_audit` | `siteUrl?` | `siteUrl: "the active site"` | Competing URLs and consolidation recommendations |
| `seo_compare_google_bing` | `siteUrl?`, `days?` | `siteUrl: "the active site"`, `days: "30"` | Google vs Bing totals and queries that overperform on Bing |

## Before using prompt text

<Warning>
  Several built-in templates still emit v1 tool names or pre-v2 parameter wording. Some names resolve through the legacy fallback router; others are no longer registered at all and will fail with a tool-not-found error if the agent calls them literally. Map the prompt text to the registered v2.1.5 schema before execution.
</Warning>

The most common substitutions:

| Text emitted by a prompt | Current v2.1.5 call |
| --- | --- |
| `seo_striking_distance` | `seo_audit` with `type: "striking_distance"` |
| `seo_cannibalization` | `seo_audit` with `type: "cannibalization"` |
| `seo_low_hanging_fruit` | `seo_audit` with `type: "low_hanging_fruit"` |
| `seo_brand_vs_nonbrand` | `seo_audit` with `type: "brand_vs_nonbrand"` and `brandKeywords` |
| `seo_lost_queries` | `seo_audit` with `type: "lost_queries"` |
| `seo_low_ctr_opportunities` | `seo_audit` with `type: "low_ctr"` |
| `bing_striking_distance` | `seo_audit` with `type: "striking_distance"` and `engine: "bing"` |
| `bing_opportunity_finder` | `seo_audit` with `type: "low_hanging_fruit"` and `engine: "bing"` |
| `bing_low_ctr_opportunities` | `seo_audit` with `type: "low_ctr"` and `engine: "bing"` |
| `bing_seo_recommendations` | `seo_audit` with `type: "recommendations"` and `engine: "bing"` |
| `bing_seo_cannibalization` | `seo_audit` with `type: "cannibalization"` and `engine: "bing"` |
| `bing_brand_analysis` | `seo_audit` with `type: "brand_vs_nonbrand"` and `engine: "bing"` |
| `bing_analytics_detect_anomalies` | `analytics_anomalies` with `engine: "bing"` |
| `bing_analytics_drop_attribution` | `analytics_compare` with `mode: "drop_attribution"` and `engine: "bing"` |
| `bing_analytics_compare_periods` | `analytics_compare` with `mode: "period_over_period"` and `engine: "bing"` |
| `bing_analytics_page_query` | `analytics_query` with `engine: "bing"` (returns query-level rows; dimensions are ignored) |
| `analytics_time_series` | `analytics_query` with `dimensions: ["date"]` |
| `analytics_compare_periods` | `analytics_compare` with `mode: "period_over_period"` |
| `analytics_trends` | `analytics_compare` with `mode: "trends"` |
| `analytics_drop_attribution` | `analytics_compare` with `mode: "drop_attribution"`; results are trend-only |
| `analytics_realtime` | `analytics_advanced` with `metricType: "realtime"` (dates ignored) |
| `analytics_user_behavior` | `analytics_advanced` with `metricType: "user_behavior"` and explicit `startDate`/`endDate` |
| `analytics_conversion_funnel` | `analytics_advanced` with `metricType: "conversion_funnel"` and explicit `startDate`/`endDate` |
| `brand_analysis` | `seo_audit` with `type: "brand_vs_nonbrand"` plus `compare_engines` |
| `opportunity_matrix` | `compare_engines` and `analytics_advanced` |
| `traffic_health_check` | `analytics_query`, `analytics_advanced`, or `site_health_check` |

`action=` in the prompt text is not a valid `seo_audit` parameter. Use `type=`. `seo_audit` accepts `minImpressions`, but current handlers only forward it for `low_hanging_fruit`, `low_ctr`, and Bing's `quick_wins` mapping.

Names such as `analytics_traffic_sources`, `analytics_organic_landing_pages`, `analytics_content_performance`, `analytics_page_performance`, `page_analysis`, `analytics_pagespeed_correlation`, `brand_analysis`, `opportunity_matrix`, and `traffic_health_check` are **not registered v2 tools and are not in the fallback router**. They require the mappings above. See [Backward Compatibility](/concepts/backward-compatibility) for the full alias table.

## Prompt details

### `investigate_traffic_drop`

- **Arguments:** `site_url?` (optional property URL; prompt falls back to "the active site"), `period?` (default `"last 28 days"`).
- **Google steps:** `analytics_anomalies`; `analytics_time_series`; `analytics_drop_attribution`; a two-period comparison via `analytics_compare_periods` that the prompt uses to fetch the top affected pages; `inspection_inspect` for the top three pages.
- **Current mapping:** `analytics_time_series` → `analytics_query` with `dimensions: ["date"]`. `analytics_compare_periods` → `analytics_compare` with `mode: "period_over_period"`; that call returns period totals, not page rows, so use `analytics_query` with a page dimension or filter to identify affected pages. `analytics_drop_attribution` → `analytics_compare` with `mode: "drop_attribution"`, but that mode returns trend rows only; it does not compute a device or country breakdown. Segment with `analytics_query` dimensions such as `device` or `country` instead.
- **Bing steps:** `bing_analytics_detect_anomalies` and `bing_analytics_drop_attribution`, both fallback aliases for `analytics_anomalies` / `analytics_compare` with `engine: "bing"`.
- **GA4 steps:** `analytics_realtime` and `analytics_user_behavior` (map to `analytics_advanced` with `metricType: "realtime"` and `"user_behavior"`), then `traffic_health_check` when Google is also enabled. `traffic_health_check` is not a registered v2 tool; use `analytics_query` plus `analytics_advanced`, or `site_health_check` for a higher-level check.
- **Synthesis:** start date, affected pages and devices, likely cause, and three recommended actions.

### `find_quick_wins`

- **Arguments:** `site_url?`, `min_impressions?` (default `"1000"`), `date_range?` (default `"last 90 days"`).
- **Numeric handling:** `min_impressions` arrives as a string. Numeric strings are coerced with `parseInt`; anything non-numeric falls back to `1000`.
- **Google steps:** `seo_striking_distance` with the threshold, `seo_low_hanging_fruit`, then `pagespeed_analyze` for the top five candidates.
- **Current mapping:** `seo_striking_distance` → `seo_audit` with `type: "striking_distance"`; `seo_low_hanging_fruit` → `type: "low_hanging_fruit"`. Both are fallback aliases. Striking distance uses positions 8–15, limit 50. The `minImpressions` argument is accepted by the schema but not forwarded for `striking_distance`; use it with `low_hanging_fruit` or `low_ctr` when you need threshold filtering.
- **Bing steps:** `bing_striking_distance` and `bing_opportunity_finder` map to `seo_audit` with `type: "striking_distance"` and `type: "low_hanging_fruit"`, respectively, both with `engine: "bing"`. Both are fallback aliases.
- **GA4 steps:** `page_analysis` and `analytics_pagespeed_correlation` are not registered v2 tools. Use `analytics_advanced` reports such as `user_behavior` or `ai_traffic`, and correlate PageSpeed results in the agent's analysis.
- **Synthesis:** ranked list with page URL, current position, impressions, what to fix, and expected impact.

### `full_site_audit`

- **Arguments:** `site_url?`, `brand_terms?` (comma-separated), `date_range?` (default `"last 90 days"`).
- **Brand sanitization:** each term is trimmed and stripped to letters, digits, spaces, and hyphens, then joined with `|`. For example, `"Acme, Acme Pro!"` becomes the regex `(Acme|Acme Pro)`.
- **Google steps:** `sites_list`; optional `seo_brand_vs_nonbrand`; `seo_cannibalization`; `seo_lost_queries`; `seo_low_ctr_opportunities`; `sitemaps_list`.
- **Current mapping:** `seo_brand_vs_nonbrand` → `seo_audit` with `type: "brand_vs_nonbrand"` and `brandKeywords`; `seo_cannibalization` → `type: "cannibalization"`; `seo_lost_queries` → `type: "lost_queries"`; `seo_low_ctr_opportunities` → `type: "low_ctr"`. All are fallback aliases. The emitted `regex '(...)'` is prompt text; the registered `seo_audit` schema has no `regex` parameter, so pass the terms as `brandKeywords` and let the handler build the case-insensitive regex.
- **Bing steps:** `bing_sites_health`, `bing_crawl_issues`, and `bing_seo_recommendations`. These map to `site_health_check` with `engine: "bing"`, `site_health_check` with `level: "crawl_issues"` and `engine: "bing"` (the crawl branch ignores `engine` and returns only the top-level `bingCrawlIssues` and `bingCrawlStats` keys), and `seo_audit` with `type: "recommendations"` and `engine: "bing"`.
- **GA4 steps:** `analytics_user_behavior` and `analytics_conversion_funnel` map to `analytics_advanced` with `metricType: "user_behavior"` and `"conversion_funnel"`. `analytics_traffic_sources` is not an available GA4 report type. `opportunity_matrix` is not registered; use `compare_engines` and `analytics_advanced` for a prioritized cross-platform view.
- **Synthesis:** overall health score, top three wins, top three risks, and recommended priority order.

### `analyze_page`

- **Arguments:** `page_url` (required), `date_range?` (default `"last 28 days"`).
- **Google steps:** `inspection_inspect`; `analytics_query` filtered to the page with query-level rows; `analytics_trends`; `pagespeed_analyze`; `schema_validate`.
- **Current mapping:** `analytics_trends` → `analytics_compare` with `mode: "trends"`. A page-filtered `analytics_query` uses a `page` filter, for example `{ "dimension": "page", "operator": "equals", "expression": "https://example.com/page/" }`, with dimensions `["query"]` or `["page", "query"]`. `analytics_compare` has no page parameter, so `mode: "trends"` returns site-wide query-level trends only; for a page-scoped trend, compare page-dimension rows from `analytics_query` across two windows.
- **Bing steps:** `bing_url_info` and `bing_analytics_page_query`. Map these to `inspection_inspect` with `engine: "bing"` and `analytics_query` with `engine: "bing"`. The Bing branch of `analytics_query` ignores page/query dimensions and returns the site's query-level rows, so use `compare_engines` with `dimension: "page"` when you need normalized page-level metrics.
- **GA4 steps:** `analytics_page_performance` is not registered, and there is no generic page-performance `metricType`. Use a page-focused `analytics_query` for GSC search performance on this page, or `analytics_advanced` with `metricType: "ai_traffic"` for AI-assistant referral landing-page engagement only.
- **Synthesis:** whether the page is healthy and its biggest limiting factor among rankings, CTR, speed, and indexing.

### `platform_comparison`

- **Arguments:** `site_url?`, `date_range?` (default `"last 28 days"`).
- **Requirement:** both Google and Bing must be enabled. When either is missing, the prompt text only states that the workflow requires both platforms.
- **Steps:** `compare_engines` with `dimension: "query"`; identify queries where Bing or Google ranks materially better; run brand analysis.
- **Current mapping:** `brand_analysis` is not registered. Use `seo_audit` with `type: "brand_vs_nonbrand"` and `compare_engines`; `seo_brand_vs_nonbrand` is a fallback alias for the former.
- **Synthesis:** which platform needs attention, the cross-platform opportunity, and three specific actions.

### `content_opportunity_report`

- **Arguments:** `site_url?`, `date_range?` (default `"last 90 days"`).
- **Google steps:** `seo_low_ctr_opportunities` → `seo_audit` with `type: "low_ctr"`; `seo_cannibalization` → `type: "cannibalization"`; `seo_lost_queries` → `type: "lost_queries"`.
- **Bing steps:** `bing_low_ctr_opportunities`, a fallback alias for `seo_audit` with `type: "low_ctr"` and `engine: "bing"`.
- **GA4 steps:** `analytics_content_performance` is not registered. Use `analytics_advanced` reports such as `ai_traffic`, `conversion_funnel`, or `user_behavior` where they answer the content question.
- **Synthesis:** three buckets — optimize existing content, consolidate competing pages, and revive or create content for lost queries and gaps.

### `executive_summary`

- **Arguments:** `site_url?`, `brand_terms?`, `date_range?` (default `"last 28 days"`), `compare_to?` (default `"previous period"`).
- **Google steps:** `analytics_compare_periods` → `analytics_compare` with `mode: "period_over_period"`; optional `seo_brand_vs_nonbrand` → `seo_audit` with `type: "brand_vs_nonbrand"` and `brandKeywords`; `analytics_anomalies`.
- **Bing steps:** `bing_analytics_compare_periods` and `bing_analytics_detect_anomalies`, mapping to `analytics_compare` and `analytics_anomalies` with `engine: "bing"`.
- **GA4 steps:** `analytics_user_behavior` maps to `analytics_advanced` with `metricType: "user_behavior"`. `analytics_traffic_sources` is not a registered report type.
- **Synthesis:** one-paragraph narrative, three wins, three risks, five ranked actions, and one metric to watch.

### `ga4_traffic_audit`

- **Arguments:** `property_id` (required), `date_range?` (default `"last 28 days"`).
- **Emitted steps:** `analytics_traffic_sources`, `analytics_organic_landing_pages`, `analytics_conversion_funnel`, and `analytics_user_behavior`.
- **Current mapping:** the available GA4 capability is `analytics_advanced`. Use `metricType: "conversion_funnel"` for funnels and `"user_behavior"` for device, country, and engagement summaries. `traffic_sources` and organic landing pages are not separate registered GA4 report types; `metricType: "ai_traffic"` does include `sources` and `landingPages`, but only for AI-assistant referrals.
- **Synthesis:** the most valuable channel, the largest funnel drop-off, and three ROI recommendations.

### `adsense_earnings_review`

- **Arguments:** `date_range?` (default `"last 28 days"`).
- **Disabled state:** when AdSense is not enabled, the prompt text says to configure it with `search-console-mcp setup --engine=adsense`.
- **Steps:** `adsense_report` with `startDate` / `endDate` and `dimensions: ["DATE"]` for the daily trend; `adsense_report` with `dimensions: ["DOMAIN_NAME"]`; `adsense_payments_alerts`.
- **Synthesis:** total earnings, best and worst days, top revenue domain, payment records and alerts (the prompt text asks for an "unpaid balance"; `adsense_payments_alerts` returns recorded payments and alerts, not a computed balance).

### `adsense_monetization_audit`

- **Arguments:** `date_range?` (default `"last 30 days"`).
- **Steps:** map the default `last 30 days` to `dateRange: "LAST_30_DAYS"` (or custom start/end dates). Call `adsense_report` grouped by `AD_UNIT_NAME` with `orderBy: "-ESTIMATED_EARNINGS"` (the prompt says `ESTIMATED_EARNINGS` descending); then grouped by `PLATFORM_TYPE_NAME` and by `COUNTRY_NAME`; then `adsense_payments_alerts`.
- **Analysis focus:** ad units with high impressions but low CTR or low RPM are optimization candidates.
- **Synthesis:** action list ranked by revenue impact, under-monetized platforms or geographies, and compliance risks.

### `seo_traffic_detective`

- **Arguments:** `siteUrl?` (default `"the active site"`), `days?` (default `"30"`).
- **Prompt text:** call `site_health_check`, call `analytics_query` for daily time-series performance, check whether the drop correlates with known search algorithm updates, and identify the top affected landing pages and queries.
- **Resource:** the `seo://algorithm-updates` MCP resource may help if the client supports resources. Treat update timing as a correlation to verify, not proof of cause.

### `seo_striking_distance`

- **Arguments:** `siteUrl?` (default `"the active site"`), `minImpressions?` (default `"500"`).
- **Prompt text:** call `seo_audit` with `action='striking_distance'` and target queries in positions 8–15 with at least the stated impressions.
- **Schema correction:** use `seo_audit` with `type: "striking_distance"`. There is no `action` field, and `minImpressions` is not applied to `striking_distance`; the audit uses positions 8–15 with a limit of 50. The impression threshold in the prompt is advisory text, so filter the returned rows yourself if you need it.

### `seo_cannibalization_audit`

- **Arguments:** `siteUrl?` (default `"the active site"`).
- **Prompt text:** call `seo_audit` with `action='cannibalization'`, list queries where two or more URLs split impressions, and recommend canonicalization or consolidation.
- **Schema correction:** use `seo_audit` with `type: "cannibalization"`.

### `seo_compare_google_bing`

- **Arguments:** `siteUrl?` (default `"the active site"`), `days?` (default `"30"`).
- **Prompt text:** call `analytics_query` with `engine: "all"`, compare clicks, impressions, and average position for Google vs Bing, and highlight queries that perform significantly better on Bing.
- **Recommended call:** `compare_engines` with `dimension: "query"` provides a normalized side-by-side matrix with signals. `analytics_query` with `engine: "all"` also returns raw per-engine rows, but pass explicit `startDate` and `endDate` for Google; Bing ignores date arguments and returns its own query-level rows.

## Invocation

1. Open the client's prompt list or menu and select a prompt. Clients that expose prompts as slash commands may show them by name; the exact UI varies by client.
2. Supply arguments as strings. Omit optional arguments to use the defaults in the inventory table.
3. Review the generated workflow before allowing tool calls. If it names a legacy or unregistered tool, apply the mapping above.
4. Confirm that the required platforms are enabled. Prompt content is generated at request time, so disabled platforms remove their steps or produce a configuration note.

## Related pages

- [Magic Prompts](/prompts/magic-prompts) — copy-paste prompts written against the current schema.
- [Backward Compatibility](/concepts/backward-compatibility) — fallback router behavior and the full alias list.
- [Analytics Tools](/tools/analytics) — `analytics_query`, `analytics_compare`, and `analytics_anomalies` parameters.
- [SEO Intelligence Tools](/tools/seo-intelligence) — `seo_audit` types and thresholds.
- [Troubleshooting](/getting-started/troubleshooting) — tool-not-found and missing-scope errors.
