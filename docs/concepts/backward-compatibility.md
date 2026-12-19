---
title: "Backward Compatibility"
description: "How Search Console MCP keeps legacy v1 tool names working through a fallback router, which names map to which v2 tools, and how registration precedence works."
---

Search Console MCP v2 replaced dozens of single-purpose v1 tools with a smaller set of fluent domain tools. To avoid breaking existing agents, scripts, and saved prompts, **legacy tool names are still accepted** and routed to v2 handlers by `src/legacy/fallback-router.ts`.

This page explains exactly when legacy routing applies and shows the mapping for the most commonly used aliases.

## How compatibility works

1. **Registered tools always win.** If a name is registered in v2 (for example `analytics_query`, `sites_list`, `inspection_inspect`, `pagespeed_analyze`, `sitemaps_list`, `sitemaps_submit`, `sitemaps_delete`, `indexing_status`, `analytics_anomalies`, `compare_engines`), MCP calls use the v2 schema and handler. The legacy shim for that name is not used.
2. **Legacy-only names are intercepted.** If an incoming `tools/call` name is not registered but appears in the fallback map, the compatibility router translates its arguments and invokes the corresponding fluent handler. The result is returned in the normal MCP content format.
3. **Unknown names fail normally.** A name that is neither registered nor in the fallback map returns a standard "tool not found" error.
4. **The CLI supports the same aliases.** `search-console-mcp run <legacy_name>` checks the registry first and then the fallback map.

The fallback router defines **75 legacy mappings**. Some share a name with a registered v2 tool and are never used because registration takes precedence; the rest are legacy-only names.

<Warning>
  Because registration takes precedence, a legacy call to a name that is now also a v2 tool must use the v2 argument shape. For example, the v1 `inspection_inspect` took a singular `url`, while the registered v2 tool takes a `urls` array. Calling `inspection_inspect` with `url` will target the v2 tool and fail schema validation. Use `urls: ["https://..."]` or the legacy alias `inspection_batch`/`bing_url_info` where applicable.
</Warning>

## Common mapping

The table below reflects the fallback router's behavior. Legacy Google-side analytics and SEO aliases force the Google engine, and most Bing-prefixed aliases force Bing. The exception is the legacy keyword aliases (noted below), which do not pass an engine argument.

### Sites, accounts, and sitemaps

| Legacy name | Routes to | Engine |
| --- | --- | --- |
| `sites_get` | `sites_list` | Google |
| `sites_add` | `sites_manage` (`action: "add"`) | Google |
| `sites_delete` | `sites_manage` (`action: "delete"`) | Google |
| `bing_sites_list` | `sites_list` | Bing |
| `bing_sites_add` / `bing_sites_delete` | `sites_manage` | Bing |
| `accounts_list` | `accounts_manage` (`action: "list"`) | Local config |
| `accounts_add_site` | `accounts_manage` (`action: "add_site"`) | Local config |
| `accounts_remove` | `accounts_manage` (`action: "remove"`) | Local config |
| `sitemaps_get` | `sitemaps_list` | Google |
| `bing_sitemaps_list` / `bing_sitemaps_submit` / `bing_sitemaps_delete` | `sitemaps_*` | Bing |

### Indexing and inspection

| Legacy name | Routes to | Notes |
| --- | --- | --- |
| `indexing_submit_url` | `indexing_submit` | Single URL, Google, `method: "standard"` |
| `indexing_batch_submit` | `indexing_submit` | URL list, Google |
| `indexing_remove_url` | `indexing_submit` | Google, `method: "remove"` |
| `bing_url_submit` / `bing_url_submit_batch` | `indexing_submit` | Bing URL submission API |
| `bing_index_now` | `indexing_submit` | `method: "index_now"` with `host`, `key`, `keyLocation` |
| `bing_url_submission_quota` | `indexing_status` | `type: "quota"` (Bing) |
| `inspection_batch` | `inspection_inspect` | Google batch |
| `bing_url_info` | `inspection_inspect` | Bing single URL |
| `pagespeed_core_web_vitals` | `pagespeed_analyze` | `cwvOnly: true` |

### Analytics, comparisons, and SEO

| Legacy name | Routes to |
| --- | --- |
| `analytics_performance_summary` | `analytics_query` (Google) |
| `analytics_top_queries`, `analytics_top_pages` | `analytics_query` with query/page dimension |
| `analytics_by_country`, `analytics_search_appearance` | `analytics_query` with country/searchAppearance dimension |
| `analytics_time_series`, `bing_analytics_time_series` | `analytics_query` with `dimensions: ["date"]` |
| `bing_analytics_query`, `bing_get_top_queries`, `bing_get_top_pages`, `bing_analytics_page`, `bing_analytics_page_query`, `bing_analytics_query_page` | `analytics_query` (Bing) |
| `analytics_compare_periods`, `bing_analytics_compare_periods` | `analytics_compare` (`mode: "period_over_period"`) |
| `analytics_trends`, `bing_analytics_trends` | `analytics_compare` (`mode: "trends"`) |
| `analytics_drop_attribution`, `bing_analytics_drop_attribution` | `analytics_compare` (`mode: "drop_attribution"`) |
| `bing_analytics_detect_anomalies` | `analytics_anomalies` (Bing) |
| `seo_recommendations`, `bing_seo_recommendations` | `seo_audit` (`type: "recommendations"`) |
| `seo_quick_wins` | `seo_audit` (`type: "quick_wins"`, Google) |
| `seo_low_hanging_fruit`, `bing_opportunity_finder` | `seo_audit` (`type: "low_hanging_fruit"`) |
| `seo_cannibalization`, `bing_seo_cannibalization` | `seo_audit` (`type: "cannibalization"`) |
| `seo_striking_distance`, `bing_striking_distance` | `seo_audit` (`type: "striking_distance"`) |
| `seo_lost_queries`, `bing_seo_lost_queries` | `seo_audit` (`type: "lost_queries"`) |
| `seo_low_ctr_opportunities`, `bing_low_ctr_opportunities` | `seo_audit` (`type: "low_ctr"`) |
| `seo_brand_vs_nonbrand`, `bing_brand_analysis` | `seo_audit` (`type: "brand_vs_nonbrand"`) |
| `bing_keywords_stats`, `bing_related_keywords`, `bing_rank_traffic_stats` | `seo_keywords_research` (no engine passed; use `seo_keywords_research` with `engine: "bing"` — see note below) |
| `sites_health_check`, `bing_sites_health` | `site_health_check` |
| `bing_crawl_issues`, `bing_crawl_stats` | `site_health_check` (`level: "crawl_issues"`, Bing) |

<Note>
  The legacy aliases `bing_keywords_stats`, `bing_related_keywords`, and `bing_rank_traffic_stats` call `seo_keywords_research` without setting `engine`. Because that tool defaults to `engine: "google"`, call `seo_keywords_research` directly with `engine: "bing"` for Bing keyword data.
</Note>

## Prompt compatibility

Several built-in prompts still reference v1 tool names or pre-v2 parameter wording in their workflow text. Names present in the fallback router (for example `analytics_compare_periods` or `bing_crawl_issues`) route through the legacy shim. Other names emitted by prompts (for example `analytics_traffic_sources`, `brand_analysis`, `opportunity_matrix`, and `traffic_health_check`) are in neither the registry nor the fallback map and will fail unless the agent maps them to current tools. See [Built-in Prompts](/prompts/built-in) for the full list and common mappings. New agents should prefer the v2 names documented in the [Tools section](/tools/analytics).

## MCP resource

The server exposes a compatibility resource at **`seo://backward-compatibility`** (`text/markdown`) containing a migration table. It is a generated quick reference and may lag behind the router; this page and `src/legacy/fallback-router.ts` are authoritative.

## Migration tips

- **Update tool names over time.** Legacy aliases work, but v2 tools expose additional parameters such as `engine`, `scope`, `type`, and explicit date ranges.
- **Do not rely on v1 argument names for overlapping tools.** Registered v2 names use their current Zod schemas.
- **Use `engine` explicitly.** Legacy aliases hardcode Google or Bing; v2 tools often default to `all`.
- **Run `seo_audit` with the right `type`** instead of separate legacy SEO tools, and use `analytics_query` instead of dimension-specific wrappers.

## Related pages

- [CLI Commands](/cli/commands) — running current and legacy tool names from the terminal.
- [Troubleshooting](/getting-started/troubleshooting) — diagnosing schema and tool-not-found errors.
- [Architecture](/concepts/architecture) — where the fallback router sits in the request path.
