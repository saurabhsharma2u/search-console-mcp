---
title: "Bing Webmaster Tools"
description: "Connect Bing Webmaster Tools to analyze Bing search performance, crawl issues, sitemaps, URL inspection, URL submission, IndexNow, and keyword research."
---

Bing Webmaster Tools is a first-class engine in Search Console MCP. Instead of a separate namespace of Bing-only tools, Bing is available through the unified fluent tools using `engine: "bing"` or `engine: "all"`.

## Authentication

Bing uses an API key rather than OAuth.

1. Open [Bing Webmaster Tools API settings](https://www.bing.com/webmasters/settings/api) and copy your API key.
2. Run:

```bash
npx search-console-mcp setup --engine=bing
```

The wizard validates the key, fetches your verified sites, and lets you restrict the account to selected properties. You can also provide `BING_API_KEY` through your MCP client's environment block. See [Authentication](/getting-started/authentication#bing-webmaster-tools).

## Bing feature map

| Capability | Tool and arguments |
| --- | --- |
| List verified sites | `sites_list` with `engine: "bing"` |
| Add or remove a site | `sites_manage` with `action: "add" \| "delete"`, `siteUrl`, `engine: "bing"` |
| List or manage sitemaps | `sitemaps_list`, `sitemaps_submit`, `sitemaps_delete` with `engine: "bing"` |
| Query performance | `analytics_query` with `engine: "bing"` |
| Period comparison | `analytics_compare` with `engine: "bing"` |
| Anomaly detection | `analytics_anomalies` with `engine: "bing"` |
| SEO audits | `seo_audit` with `engine: "bing"` |
| Keyword research | `seo_keywords_research` with `engine: "bing"` |
| URL inspection | `inspection_inspect` with `engine: "bing"` |
| Submit URLs | `indexing_submit` with `engine: "bing"` or `method: "index_now"` |
| Check URL submission quota | `indexing_status` with `type: "quota"` |
| Crawl issues and crawl stats | `site_health_check` with `siteUrl` and `level: "crawl_issues"` |
| Site health report | `site_health_check` with `engine: "bing"` |
| Google vs. Bing matrix | `compare_engines` |
| Generative AI insights (heuristic) | `genai_query_insights` with `engine: "bing"` |

## Bing search analytics

`analytics_query` on Bing returns the site's query-level performance stats from `GetQueryStats`. Unlike the Google branch, the current Bing branch does not accept Google-style dimensions, filters, search types, or date ranges through this tool call.

For time-bounded comparisons, use `analytics_compare` with `mode: "period_over_period"` and explicit dates. Bing's implementation aggregates daily rank-and-traffic statistics for the requested windows. For normalized query or page comparisons between Google and Bing, use [`compare_engines`](/tools/compare-engines).

Bing anomaly detection (`analytics_anomalies`) compares consecutive days in the recent window. With the default threshold, moves of roughly 15% or more are flagged when the prior day had more than 10 clicks.

## URL inspection

`inspection_inspect` with `engine: "bing"` calls Bing's `GetUrlInfo` for each URL. A single URL returns a single object; multiple URLs return an array. Bing requests run sequentially; if Bing returns an error, the `bing` key contains the error and the Google result can still return.

## Sitemaps and crawl data

- `sitemaps_list` with `engine: "bing"` lists Bing feeds. The Google-specific `feedUrl` detail lookup is ignored on the Bing side.
- `sitemaps_submit` submits a sitemap URL to Bing.
- `sitemaps_delete` removes a sitemap from Bing.
- `site_health_check` with `siteUrl` and `level: "crawl_issues"` returns `bingCrawlIssues` and `bingCrawlStats` — this branch is Bing-only.

## URL submission and IndexNow

| Method | Requirements | Behavior |
| --- | --- | --- |
| `indexing_submit` with `method: "standard"`, `engine: "bing"` | `siteUrl` and `urls` | Uses Bing URL submission for one or many URLs on a verified site |
| `indexing_status` with `type: "quota"` | `siteUrl` | Returns Bing's remaining URL submission quota |
| `indexing_submit` with `method: "index_now"` | `urls`, `key`, optional `host` and `keyLocation` | Posts directly to `https://api.indexnow.org/indexnow`; not Bing-account-authenticated |

<Warning>
  IndexNow is a separate open protocol, not a Bing Webmaster Tools API call. Your `key` must be valid for the `host`, and your key file must be hosted at `keyLocation` (or the search engine's expected location). If `host` is omitted, the server derives it from the first submitted URL.
</Warning>

See [Indexing & URL Submission](/tools/indexing) for full method details and write-scope requirements.

## Keyword research

`seo_keywords_research` defaults to `engine: "google"`, so set `engine: "bing"` to use Bing keyword APIs.

| `type` | Bing API used | Notes |
| --- | --- | --- |
| `stats` | `GetKeywordStats` | Uses the first keyword in `keywords`; optional `country` and `language` |
| `related` | `GetRelatedKeywords` | Uses the first keyword in `keywords`; optional `country` and `language` |
| `traffic` | `GetRankAndTrafficStats` | Requires `siteUrl`; returns site rank and traffic stats |

## Crawl and site health

`site_health_check` without `siteUrl` runs a health report for every verified Bing site (and every Google site when `engine: "all"`). For each Bing site it:

- Compares the last 7-day window ending three days ago against the prior 7 days for clicks, impressions, CTR, and average position.
- Lists sitemaps submitted to Bing.
- Fetches Bing crawl issues and recent crawl stats.
- Detects daily traffic anomalies over the last 14 days.
- Returns `status` as `healthy`, `warning`, or `critical` along with an `issues` array.

The report includes `crawl: { issues, recentStats }` for Bing, while Google reports include sitemap error/warning counts. See [Site Health Check](/tools/site-health) for thresholds.

## Related pages

- [Sites & Sitemaps](/tools/sites-and-sitemaps) — unified site and sitemap management.
- [Indexing & URL Submission](/tools/indexing) — Bing URL submission, IndexNow, and quota checks.
- [Compare Engines](/tools/compare-engines) — normalized Google vs. Bing performance.
- [Troubleshooting](/getting-started/troubleshooting#bing-and-indexnow-problems) — quota, key, and verification errors.
