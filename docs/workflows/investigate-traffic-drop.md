---
title: "Investigating a Traffic Drop"
description: "Root-cause a decline in organic search performance with a repeatable, evidence-first workflow across Google and Bing."
---

A traffic-drop investigation moves from confirming the decline, to segmenting it, to attributing it to pages or queries, and finally to ruling out technical causes. The tools return deterministic data; the interpretation is yours. Treat each finding as a hypothesis until a second signal supports it.

## Questions this workflow answers

> "My clicks dropped 20% this week. What happened?"

> "Did we lose rankings on mobile, in one country, or across the whole site?"

> "Which pages and queries lost the most clicks versus the previous month?"

> "Is this an algorithm update, an indexing problem, or a tracking issue?"

<Tip>
  If your MCP client exposes prompts, `investigate_traffic_drop` runs this sequence for you. See [Built-in Prompts](/prompts/built-in) for its arguments. The steps below explain how to interpret and verify the output.
</Tip>

## Before you start

- **Respect the data delay.** Google Search Console data lands roughly three days late. Default Google windows end three days ago, so comparing against "yesterday" manufactures a drop that does not exist.
- **Confirm the property.** A path-scoped property such as `https://example.com/blog/` can fall while the domain property `sc-domain:example.com` is flat.
- **Check for non-SEO events first.** Seasonality, a consent or analytics change, a migration, a paused paid campaign, or a holiday can explain the shape of the curve before any SEO work begins.
- **Note the shape.** An abrupt one-day drop points toward technical or algorithmic causes; a gradual slide points toward competition, content decay, or demand.

## Step 1: Confirm magnitude and timing

Three tools answer different questions.

| Question | Tool call |
| --- | --- |
| Which days are statistically unusual? | `analytics_anomalies` |
| How does the last 28 days compare with the previous 28? | `analytics_compare` with `mode: "period_over_period"` |
| What does the daily series look like? | `analytics_query` with `dimensions: ["date"]` |

```json
{
  "siteUrl": "https://example.com/",
  "engine": "all",
  "threshold": 1.5
}
```

`analytics_anomalies` flags days that deviate sharply from the expected pattern. Google computes the mean and standard deviation of daily clicks over the last 30 days ending three days ago (minimum five days of data) and flags days whose Z-score exceeds `threshold` in either direction. Bing compares consecutive days over the most recent 14 days when the prior day had more than 10 clicks, using `threshold / 10` as the percentage move (15% by default).

<Warning>
  The tool schema accepts `startDate` and `endDate`, but the handler does not forward them. Both engines always use their built-in lookback windows. Tune sensitivity with `threshold` instead.
</Warning>

```json
{
  "siteUrl": "https://example.com/",
  "mode": "period_over_period",
  "engine": "all"
}
```

With no dates, `analytics_compare` uses the last 28 days ending three days ago against the immediately preceding 28 days. It returns clicks, impressions, CTR, and position for both windows plus absolute and percentage changes.

<Note>
  A gradual decline may never trip the anomaly Z-score, because each day is only slightly below the rolling mean. If `analytics_anomalies` is quiet but the business says traffic is down, compare periods and pull a daily series before concluding there is no drop.
</Note>

For the daily series, call `analytics_query` with `dimensions: ["date"]`. This is a Google capability; the Bing branch of `analytics_query` returns query-level stats and does not apply Google-style dimensions or date arguments.

```json
{
  "siteUrl": "https://example.com/",
  "engine": "google",
  "dimensions": ["date"],
  "startDate": "2026-11-01",
  "endDate": "2026-12-17",
  "rowLimit": 100
}
```

Read the series for the inflection date, then align it with deploys, redirects, robots or canonical edits, content changes, and known algorithm updates. When your client allows MCP resources, `seo://algorithm-updates` carries the update timeline through December 2026. A date match with an update is suggestive, not proof.

## Step 2: Segment the drop

Do not assume the drop is uniform. Run a separate `analytics_query` call per segment, because one query cannot tell you which segment moved. `analytics_compare` reports site-level totals and does not accept a segment dimension; to compare a segment across two windows, call `analytics_query` twice with the same dimension and different dates.

```json
{
  "siteUrl": "https://example.com/",
  "engine": "google",
  "dimensions": ["device"],
  "startDate": "2026-11-20",
  "endDate": "2026-12-17"
}
```

```json
{
  "siteUrl": "https://example.com/",
  "engine": "google",
  "dimensions": ["country", "page"],
  "startDate": "2026-11-20",
  "endDate": "2026-12-17",
  "filters": [
    { "dimension": "device", "operator": "equals", "expression": "MOBILE" }
  ]
}
```

Each filter object is sent as a separate `AND` filter group. Google supports the dimensions `query`, `page`, `country`, `device`, `searchAppearance`, and `date`; `rowLimit` defaults to 1,000 and is capped at 25,000.

| Segment | What a concentrated drop suggests |
| --- | --- |
| `device` | Mobile-only losses often follow a mobile usability, layout, or speed regression |
| `country` | Geographic losses point to localization, currency, compliance, or regional demand |
| `page` | A section or template issue: navigation, internal links, canonical, or render |
| `searchAppearance` | Loss of rich results or a SERP feature, which usually hits CTR more than position |
| `engine` | Google-only versus both engines separates algorithm and technical hypotheses (Step 5) |

## Step 3: Attribute losses to pages and queries

`seo_audit` with `type: "lost_queries"` returns rows where previous clicks were at least 5 and current clicks are zero or below 20% of the previous value, limited to 50 rows. Google returns query + page pairs over 28 days ending three days ago; Bing returns query-level rows over 28 days ending two days ago.

```json
{
  "siteUrl": "https://example.com/",
  "type": "lost_queries",
  "engine": "all"
}
```

`analytics_compare` with `mode: "trends"` finds the largest movers. It runs on a fixed window — 28 days split into two 14-day halves, ending three days ago on Google and two days ago on Bing — and requires at least 100 clicks in one half plus a change of at least 10%. It returns up to 20 trends.

```json
{
  "siteUrl": "https://example.com/",
  "mode": "trends",
  "engine": "all"
}
```

<Warning>
  `mode: "drop_attribution"` calls the same trend detector as `mode: "trends"`. It does not produce a separate device, country, or page attribution breakdown. Use the segment queries in Step 2 for that.
</Warning>

Read the pattern rather than the individual rows:

- **Many lost queries on one template** → template-level technical or content change.
- **Positions stable but CTR collapsed** → title, snippet, or SERP feature change.
- **Impressions stable but positions fell** → ranking loss from competition or an update.
- **A few high-volume queries gone** → possible manual action, de-indexing, or intent shift.

## Step 4: Rule out indexing and technical causes

Inspect the most affected URLs before rewriting anything.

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

`inspection_inspect` requires `siteUrl` and a `urls` array. Google handles single or batch inspection; Bing inspects URLs sequentially. The response is keyed by engine and isolates errors, so one failure does not hide the other engine's result.

Then check site-wide context:

```json
{
  "siteUrl": "https://example.com/",
  "level": "full"
}
```

`site_health_check` compares the last 7 days ending three days ago with the previous 7 days and reports issues. Both engines flag a clicks decline of 30% or more as critical or 15% or more as a warning, a total loss of clicks and impressions as critical, and missing sitemaps. Google also flags impression declines at the same thresholds, a position worsening of more than 3, sitemap errors or warnings, and drop anomalies from the last 14 days (threshold 2.5). Bing also flags crawl issues, recent crawl errors, and any anomalies from the last 14 days at the same threshold. Omit `siteUrl` to check every verified property.

For Bing crawl diagnostics on a specific site, use `level: "crawl_issues"`. Without a `siteUrl`, that level falls through to the full check.

Where speed is a suspect — typically a mobile-only drop after a release — run:

```json
{
  "url": "https://example.com/features/ai-search/",
  "strategy": "mobile"
}
```

`pagespeed_analyze` defaults to mobile and returns performance, accessibility, best-practices, and SEO scores plus Core Web Vitals (LCP, CLS, FCP, TTI, TBT, and first input delay derived from max-potential-fid) and CrUX loading experience. `cwvOnly: true` ignores `strategy` and returns the full analysis for both mobile and desktop. The `category` argument is accepted but not forwarded. Without a `PAGESPEED_API_KEY`, the free API allows roughly 100 requests per day.

## Step 5: Check whether the drop is engine-specific

```json
{
  "siteUrl": "https://example.com/",
  "dimension": "query",
  "startDate": "2026-11-20",
  "endDate": "2026-12-17"
}
```

`compare_engines` requires `siteUrl`; `dimension` accepts `query` or `page` and defaults to `query`. It returns per-engine clicks, impressions, CTR, and position plus deltas and signals: `bing_opportunity`, `google_dependency_risk`, `ctr_mismatch`, and `ranking_divergence`. CTRs are fractions from 0 to 1, not percentages. The summary includes `total_keys`, per-engine total clicks, and `google_dependency_score`.

You can also run `analytics_query` twice with `engine: "google"` and `engine: "bing"`.

| Pattern | More likely explanation |
| --- | --- |
| Google down, Bing flat | Google-specific algorithm update, Google-only technical issue, SERP feature change, or property/tracking problem |
| Both engines down | Site-wide technical, tracking or consent, seasonality, or a demand shift |
| Bing up while Google falls | Query mix, a Bing index refresh, or a Google-specific loss worth isolating |

## Step 6: Add on-site and AI context (optional)

If GA4 is configured, `analytics_advanced` shows whether the loss is visible on-site:

```json
{
  "propertyId": "123456789",
  "metricType": "user_behavior",
  "startDate": "2026-11-20",
  "endDate": "2026-12-17"
}
```

`user_behavior` returns device, country, and engagement summaries. If search clicks fell but engaged sessions held, the traffic mix may have shifted; if both fell, the demand loss is real. `metricType: "ai_traffic"` measures post-click referrals from AI assistants such as ChatGPT, Perplexity, and Claude. It does **not** measure impressions or citations inside AI answers.

If AI visibility is the suspect, run `genai_query_insights`:

```json
{
  "siteUrl": "https://example.com/",
  "engine": "all",
  "days": 28,
  "includePages": true,
  "minImpressions": 10
}
```

It combines Google's official `generativeAi` scope stats — clicks, impressions, CTR, top pages, and search type `web`, `webMultimodal`, or `discover`, with data from May 18, 2026 — with heuristic conversational-query detection on Google and Bing. The heuristic undercounts, and Google's scope has no query-level breakdown. For the official numbers alone, call `analytics_query` with `scope: "generativeAi"`, remembering it is Google-only, skips Bing, and does not support the `query` dimension or position.

## Step 7: Write the root-cause report and a verification plan

A useful report states what moved, the evidence, the confidence, and the next action. The table below is **illustrative only**; the numbers are invented.

| Finding | Evidence | Confidence | Next action |
| --- | --- | --- | --- |
| Mobile clicks fell 24% on `/features/*` pages | `analytics_query` device split, `pagespeed_analyze` mobile LCP 4.8s | Medium-high | Roll back the hero image change and re-test |
| 6 queries lost all clicks on one blog template | `seo_audit` `lost_queries` | Medium | `inspection_inspect` the six URLs; check canonical and render |
| Google down, Bing flat | `compare_engines` row deltas | Medium | Check `seo://algorithm-updates` and Google-only technical changes |
| Site-wide impressions down 18% | `site_health_check` warning, `analytics_compare` | High | Confirm seasonality before changing content |

Verification is part of the report. Record the fix date and re-run `analytics_compare` with `mode: "period_over_period"` after 14–28 days, using a window that starts after the fix. Re-run `seo_audit` with `type: "lost_queries"` to confirm the queries returned, and `inspection_inspect` to confirm indexing held.

## Pitfalls

- **Treating an anomaly as a cause.** `analytics_anomalies` is a statistical signal, not proof.
- **Using yesterday as the end date.** The three-day Google delay will always look like a drop.
- **Expecting `drop_attribution` to segment.** It runs the trend detector; segment with separate queries.
- **Assuming trends covers small sites.** It needs at least 100 clicks in one 14-day half.
- **Mixing property scopes.** Domain and path properties tell different stories.
- **Ignoring tracking changes.** A consent banner or tag change can halve recorded clicks with no ranking change.
- **Reacting to one Bing day.** Bing's detector is day-over-day and can fire on normal variance.

## Related pages

- [Analytics Tools](/tools/analytics) — parameters and defaults for `analytics_query`, `analytics_compare`, and `analytics_anomalies`.
- [SEO Intelligence Tools](/tools/seo-intelligence) — `seo_audit` thresholds, including `lost_queries`.
- [Inspection & Performance](/tools/inspection) — URL inspection and PageSpeed analysis.
- [Compare Engines](/tools/compare-engines) — normalized Google vs. Bing deltas and signals.
- [Site Health Check](/tools/site-health) — one-shot diagnostics and crawl issues.
- [Data vs. Intelligence](/concepts/data-vs-intelligence) — calculation details and heuristic limits.
- [Troubleshooting](/getting-started/troubleshooting) — zero-result and authentication failures.
