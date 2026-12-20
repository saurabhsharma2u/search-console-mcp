---
title: "First Queries"
description: "Verify your Search Console MCP installation and try real prompts for site listing, performance queries, SEO audits, site health, GA4, AdSense, and indexing."
---

Once the server is installed and your account is connected, restart your MCP client and test the connection with a few outcome-oriented prompts. The examples below use the registered tool names in **v2.1.5**.

<Tip>
  If a workflow fails, ask your agent to call `diagnostics` first. It checks every configured account and reports connectivity status. You can also run `npx search-console-mcp diagnostics` in a terminal.
</Tip>

## Step 1: Verify the connection

Ask your agent:

> "List the sites I have access to in Google Search Console and Bing."

The agent calls `sites_list` (optionally with `engine: "google"` or `"bing"`) and returns the verified properties per engine. If you want the server to map out its own capabilities first, call `get_started`; it returns active platforms, intent groups, starting points, and workflow chains.

## Step 2: Run a search performance query

> "Show me clicks, impressions, CTR, and position for https://example.com for the last 28 days on Google and Bing."

The agent calls `analytics_query` with `dimensions: ["query"]`. Google returns metrics for the date window; Bing returns its query stats. To compare two equal periods, use:

> "Compare clicks and impressions for https://example.com for the last 28 days against the previous 28 days."

The agent calls `analytics_compare` with `mode: "period_over_period"`. With no dates supplied, the current period ends three days ago and compares with the immediately preceding 28 days.

## Step 3: Run an SEO audit

> "Find quick win opportunities for https://example.com."

The agent calls `seo_audit` with `type: "quick_wins"` or `type: "striking_distance"`. `seo_audit` checks Google and Bing by default (`engine: "all"`): Google `quick_wins` uses positions 11–20 with at least 100 impressions, while Bing maps `quick_wins` to low-hanging fruit (positions 5–20, default minimum 10 impressions). `striking_distance` uses positions 8–15 on both engines. For a broader list:

| Prompt | Tool call |
| --- | --- |
| "Find keywords ranking 5–20 with high impressions" | `seo_audit` with `type: "low_hanging_fruit"` |
| "Are any pages competing for the same query?" | `seo_audit` with `type: "cannibalization"` |
| "Which queries did I lose compared with the previous period?" | `seo_audit` with `type: "lost_queries"` |
| "Which pages rank on page 1 but get too few clicks?" | `seo_audit` with `type: "low_ctr"` |
| "Split brand vs non-brand performance" | `seo_audit` with `type: "brand_vs_nonbrand"` and `brandKeywords` |

## Step 4: Check site health

> "Run a health check on all my sites and tell me which ones need attention."

The agent calls `site_health_check` with no `siteUrl`. The server runs Google and Bing health checks across verified sites, returning week-over-week performance changes, sitemap status, anomalies from the last 14 days, issues, and an overall `healthy`, `warning`, or `critical` status.

For Bing crawl diagnostics on a specific site:

> "Show Bing crawl issues and recent crawl stats for https://example.com."

The agent calls `site_health_check` with `siteUrl` and `level: "crawl_issues"`.

## Step 5: Inspect and request indexing

> "Is https://example.com/blog/post inspected as indexed? Check both Google and Bing."

The agent calls `inspection_inspect` with the `siteUrl` and a `urls` array. Google returns URL inspection details; Bing returns URL info.

> "Submit https://example.com/blog/post to Google and Bing."

The agent calls `indexing_submit` with `siteUrl`, `urls: [...]`, and `engine: "all"` when both engines are wanted. `engine` defaults to `"google"`, and `method` defaults to `"standard"` (Google Indexing API and/or Bing URL Submission API, depending on `engine`). To use IndexNow instead, call `method: "index_now"` with a verified `host` and `key`; IndexNow ignores `engine` and `siteUrl`.

## Step 6: Correlate search and on-site behavior

If you connected GA4, ask:

> "Give me engagement by device and country, and show traffic coming from AI assistants like ChatGPT and Perplexity."

The agent calls `analytics_advanced` with `metricType: "user_behavior"` and `metricType: "ai_traffic"`.

## Step 7: Review AdSense revenue

If you connected AdSense:

> "Show my estimated earnings and page RPM for the last 30 days by country, sorted by earnings."

The agent calls `adsense_report` with `dateRange: "LAST_30_DAYS"`, `dimensions: ["COUNTRY_NAME"]`, and `orderBy: "-ESTIMATED_EARNINGS"`. It can check `adsense_payments_alerts` for payment records and account alerts such as policy issues or payment holds.

## Step 8: Compare Google and Bing

> "Compare Google vs Bing for my top queries — where is Bing underweight relative to Google?"

The agent calls `compare_engines` with `siteUrl` and `dimension: "query"`. Rows include per-engine clicks, impressions, CTR, and position, plus deltas and signals such as `bing_opportunity` and `google_dependency_risk`.

## Prompts to use

You do not have to craft prompts manually. The server exposes built-in MCP prompts such as `investigate_traffic_drop`, `find_quick_wins`, `full_site_audit`, and `executive_summary`. See [Built-in Prompts](/prompts/built-in) for all fourteen prompts and their arguments.

## Tips for reliable answers

- **Include the site URL** when you have access to multiple properties, especially when path-scoped properties exist (for example `https://example.com/en-gb/` vs `https://example.com/`).
- **State the platform and date range** when you need an exact window. Date strings use `YYYY-MM-DD`.
- **Ask for analysis, not just raw data** — "why did clicks drop" produces better use of `analytics_anomalies` and `analytics_compare` than "show clicks".
- **Use `run <tool> --help`** to see accepted arguments before scripting a tool from the CLI.

## Related pages

- [Troubleshooting](/getting-started/troubleshooting) — resolve zero-result queries and auth errors.
- [Tools](/tools/analytics) — full tool parameter reference.
- [Workflows](/workflows/investigate-traffic-drop) — end-to-end investigation guides.
- [Built-in Prompts](/prompts/built-in) — server-side prompt templates.
