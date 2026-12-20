---
title: "Claude Desktop Prompts"
description: "Strategic prompts for Claude Desktop that chain the registered Search Console MCP tools and synthesize deterministic results."
---

Claude Desktop works well for SEO analysis when the prompt forces a sequence of tool calls and a structured answer. These prompts use the registered v2.1.5 tools and current parameter names.

<Note>
  When more than one property is configured, include the exact `siteUrl` in every prompt. Do not rely on an "active site" fallback. Search Console data typically lags about three days, so pass explicit dates for period comparisons instead of assuming the current day is complete.
</Note>

## Full SEO health audit

Use this for a broad review that ends in a short, prioritized action list.

```markdown
Act as a senior SEO consultant. Run a full health audit for https://example.com/ using the Search Console MCP tools.

1. Call site_health_check with siteUrl "https://example.com/", engine "all", and level "full". Separate Google findings from Bing findings and call out any engine-specific error.
2. Call seo_audit for the same site and engine "all" with each of these types, one call per type:
   - type "recommendations"
   - type "striking_distance"
   - type "cannibalization"
   - type "low_ctr" with minImpressions 500
3. Call analytics_compare with mode "period_over_period", engine "all", and explicit startDate, endDate, compareStartDate, and compareEndDate covering the last 28 complete days versus the preceding 28 days.
4. Call compare_engines with dimension "query", the same startDate and endDate, and limit 100 to cross-check Google vs Bing disagreements.
5. Synthesize only from the returned data. Report the three highest-impact actions, the evidence for each, the expected metric to move, and the first verification step. If a finding is only a correlation, say so.
```

## Traffic drop detective

Use this when traffic has fallen and you need to isolate the start date, the affected segment, and the most likely cause.

```markdown
Act as an SEO incident analyst. Investigate the traffic drop for https://example.com/ using the Search Console MCP tools.

1. Call analytics_anomalies with siteUrl "https://example.com/", engine "all", and threshold 1.5. Report the flagged dates and whether each is a drop or a spike.
2. Call analytics_compare with mode "period_over_period", engine "all", and explicit dates for the suspected drop window and the preceding equal window.
3. Segment the Google data with analytics_query using engine "google" and, in separate calls, dimensions ["date"], ["page"], ["device"], and ["country"]. For Bing, call analytics_query with engine "bing" to retrieve query-level rows; do not assume Google-style dimensions apply on Bing.
4. Call inspection_inspect with siteUrl "https://example.com/", engine "all", and the three URLs with the largest click loss in urls.
5. If GA4 is connected, call analytics_advanced with the propertyId I provide, metricType "user_behavior", and explicit startDate and endDate covering the suspect window, to check whether engagement changed at the same time. If AI search is a suspected factor, call genai_query_insights with engine "all" and includePages true.

Return a timeline, the affected pages and segments, and three ranked hypotheses. Label each as correlation or causation. Do not claim a named algorithm update caused the drop unless the data directly supports it. If you use analytics_compare with mode "drop_attribution", note that it returns trend rows only and does not attribute the drop to a device or country.
```

## Indexing and technical review

Use this before a content push or after a deploy that may have changed crawlability.

```markdown
Act as a technical SEO reviewer. Review indexing and technical health for https://example.com/.

1. Call site_health_check with siteUrl "https://example.com/", engine "all", and level "full". The current handler returns the same full report for level "summary", so do not call it twice.
2. Call sitemaps_list with siteUrl "https://example.com/" and engine "all". Flag sitemaps with errors or warnings when returned, or with no URLs in returned content counts.
3. Choose up to ten representative URLs and call inspection_inspect with siteUrl "https://example.com/", urls [...], and engine "all". Report indexing state, canonical selection, and crawl blockers for each URL.
4. Call pagespeed_analyze with strategy "mobile" for the three most important templates or landing pages. Report LCP, CLS, `firstInputDelay` (from Lighthouse's `max-potential-fid`), total blocking time, the Lighthouse scores, and available `loadingExperience` CrUX metrics. The tool does not return INP or an itemized diagnostics list.
5. Call schema_validate for one URL per template that should carry structured data. Report whether JSON-LD was found and whether validation returned errors.

Return a table of issue, severity, affected URL, evidence, fix, and verification step. Rank by risk to indexing or revenue. Do not submit or delete anything; this is a read-only review.
```

## Google vs Bing comparison

Use this to find where the two engines disagree and which gaps are worth acting on.

```markdown
Act as a cross-engine search strategist. Compare Google and Bing for https://example.com/.

1. Call compare_engines with siteUrl "https://example.com/", dimension "query", explicit startDate and endDate, and limit 200. Do not pass minImpressions or minClicks; the current schema does not support them.
2. Group results by signal: bing_opportunity, google_dependency_risk, ctr_mismatch, and ranking_divergence. For each group, cite the query, Google position, Bing position, click share, and the data behind the signal.
3. If GA4 is connected, call analytics_advanced with the propertyId I provide, metricType "user_behavior", and explicit startDate and endDate to compare on-site engagement by device and country. Use it only as supporting context, not as ranking evidence.
4. Recommend three Bing-side actions and three Google-side actions. For each, state the evidence, the metric that should move, and how to verify the result after the change.

Use only the tools above. Do not treat a signal as proof of intent or causality.
```

## AdSense monetization review

Use this when the goal is revenue rather than rankings alone.

```markdown
Act as a monetization analyst. Review AdSense performance and account health.

1. Call adsense_report with explicit startDate and endDate for the last 28 complete days, dimensions ["DATE"], and orderBy "-ESTIMATED_EARNINGS". Report total earnings, the daily trend, and the best and worst days.
2. Call adsense_report for the same dates with dimensions ["AD_UNIT_NAME"], orderBy "-ESTIMATED_EARNINGS", and rowLimit 100. Identify high-earning units and units with high impressions but low CTR or low PAGE_VIEWS_RPM.
3. Call adsense_report for the same dates with dimensions ["COUNTRY_NAME"] and, separately, ["PLATFORM_TYPE_NAME"]. Report geography and platform RPM differences.
4. Call adsense_payments_alerts to report recorded payments and any payment holds or policy alerts. It returns payment records and alerts, not a computed account balance.

Return an action list ranked by revenue impact. Separate confirmed data from hypotheses, and do not recommend a layout or policy change that conflicts with an active alert.
```

## Why these work

- **Chained tool calls:** each prompt requires data collection before synthesis, which reduces unsupported conclusions.
- **Role prompting:** a named role such as incident analyst or technical reviewer focuses Claude's qualitative reasoning on the right evidence.
- **Structured output:** requesting a table, ranked actions, and verification steps forces Claude to weigh findings instead of listing everything.
- **Evidence requirements:** asking for the specific metric, date, URL, or signal behind each claim makes the answer auditable.

## Related pages

- [Built-in MCP Prompts](/prompts/built-in) — server-provided workflows and legacy-name mappings.
- [Analytics Tools](/tools/analytics) — parameter reference for the analytics calls used above.
- [SEO Intelligence Tools](/tools/seo-intelligence) — `seo_audit` types and thresholds.
- [Site Health Check](/tools/site-health) — health levels and engine comparison.
- [Troubleshooting](/getting-started/troubleshooting) — authentication, scope, and data-delay issues.
