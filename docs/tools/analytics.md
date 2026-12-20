---
title: "Analytics Tools"
description: "Query Google Search Console and Bing search performance, compare periods, detect anomalies, analyze GA4 metrics, and measure generative AI search visibility."
---

The analytics tool family covers search performance from **Google Search Console** and **Bing Webmaster Tools**, period comparisons, statistical anomalies, **Google Analytics 4 (GA4)** reports, and generative AI visibility. All tools return structured JSON inside the standard MCP text response.

| Tool | Purpose | Engines |
| --- | --- | --- |
| `analytics_query` | Raw search performance by query, page, country, device, date, or search appearance | Google and Bing |
| `analytics_compare` | Period-over-period comparisons and query trends | Google and Bing |
| `analytics_anomalies` | Statistical detection of daily traffic drops and spikes | Google and Bing |
| `analytics_advanced` | GA4 ecommerce, realtime, behavior, audiences, funnels, and AI-assistant referrals | GA4 |
| `genai_query_insights` | Official Google generative-AI stats plus heuristic conversational query detection | Google and Bing |

<Tip>
  For canned multi-step investigations, use the [Built-in Prompts](/prompts/built-in) such as `investigate_traffic_drop`, `executive_summary`, or `ga4_traffic_audit`. For ready-to-paste chat prompts, see [Magic Prompts](/prompts/magic-prompts).
</Tip>

## `analytics_query`

Returns search performance rows aggregated by the dimensions you request. Google Search Console supports full dimension, filter, search type, and scope control. Bing returns query performance stats from Bing Webmaster Tools.

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `siteUrl` | string | Required | Exact property URL, for example `https://example.com/`, `https://example.com/blog/`, or `sc-domain:example.com` |
| `engine` | `"google" \| "bing" \| "all"` | `"all"` | `"all"` calls both engines in parallel and isolates errors per engine |
| `startDate` | `YYYY-MM-DD` | `endDate − 28 days` | Google query window |
| `endDate` | `YYYY-MM-DD` | Today − 3 days | Accounts for the normal Search Console data delay |
| `dimensions` | string array | `["query"]` | Google dimensions include `query`, `page`, `country`, `device`, `searchAppearance`, and `date` |
| `filters` | array of filter objects | None | Each filter `{ dimension, operator, expression }` is sent as a separate `AND` filter group |
| `rowLimit` | number | `1000` | Google rows; clamped to a maximum of `25,000` |
| `type` | string | `"web"` | `web`, `webMultimodal`, `image`, `video`, `news`, `discover`, or `googleNews` |
| `scope` | `"overall" \| "generativeAi"` | `"overall"` | `generativeAi` targets Google's AI Overviews, AI Mode, and Discover AI data |

<Warning>
  `scope: "generativeAi"` is Google-only. The handler skips Bing whenever this scope is set. Google's `generativeAi` scope does not support the `query` dimension or position, so request dimensions such as `[]` or `["page"]` instead. With that scope, supported search types are `web`, `webMultimodal`, and `discover`.
</Warning>

<Note>
  The Bing branch of `analytics_query` returns the site's query-level performance stats from Bing Webmaster Tools. It does not apply Google-style `dimensions`, `filters`, `rowLimit`, `type`, or date arguments. Use [compare_engines](/tools/compare-engines) for normalized side-by-side comparisons and [Bing Webmaster Tools](/tools/bing) for Bing-specific behavior.
</Note>

### Examples

```json
{
  "siteUrl": "https://example.com/",
  "engine": "google",
  "dimensions": ["query", "page"],
  "startDate": "2026-11-01",
  "endDate": "2026-11-28",
  "rowLimit": 500,
  "filters": [
    { "dimension": "country", "operator": "equals", "expression": "usa" }
  ]
}
```

```json
{
  "siteUrl": "sc-domain:example.com",
  "engine": "google",
  "scope": "generativeAi",
  "type": "web",
  "dimensions": [],
  "startDate": "2026-11-01",
  "endDate": "2026-11-28"
}
```

The result is keyed by engine (`google`, `bing`). Google rows contain `keys`, `clicks`, `impressions`, `ctr`, and `position`. If one engine fails, its key contains an `error` string while the other engine's rows are still returned.

## `analytics_compare`

Compares search performance over two equal periods or detects significant query-level trends.

### Modes and behavior

| `mode` | Implementation | What you receive |
| --- | --- | --- |
| `period_over_period` (default) | Calls each engine's period comparison | `period1`, `period2`, and absolute plus percentage `changes` for clicks, impressions, CTR, and position |
| `trends` | Calls each engine's trend detector over two 14-day halves | Rising and declining queries sorted by absolute click change |
| `drop_attribution` | Calls the same trend detector as `trends` | Trend rows; it does not compute a separate device or country attribution breakdown |

### Parameters and defaults

| Parameter | Default | Notes |
| --- | --- | --- |
| `engine` | `"all"` | Google and Bing run in parallel |
| `startDate` / `endDate` | End = today − 3 days; start = end − 28 days | Applied to `period_over_period` |
| `compareStartDate` / `compareEndDate` | Compare end = start − 1 day; compare start = compare end − 28 days | Applied to `period_over_period` |

<Note>
  The `startDate`, `endDate`, `compareStartDate`, and `compareEndDate` parameters are only used by `period_over_period`. `trends` and `drop_attribution` run with each engine's fixed default comparison window: 28 days split into two 14-day halves, ending three days ago on Google and two days ago on Bing. Items require at least 100 clicks in one half and a change of at least 10%; up to 20 trends are returned.
</Note>

```json
{
  "siteUrl": "https://example.com/",
  "mode": "period_over_period",
  "startDate": "2026-11-01",
  "endDate": "2026-11-28",
  "compareStartDate": "2026-10-04",
  "compareEndDate": "2026-10-31"
}
```

## `analytics_anomalies`

Flags days whose clicks deviate sharply from the expected pattern. It is a statistical signal for investigation, not proof of a cause.

| Parameter | Default | Notes |
| --- | --- | --- |
| `engine` | `"all"` | Calls both engines in parallel |
| `threshold` | `1.5` | Google Z-score threshold; on Bing the day-over-day move threshold is `threshold / 10` (15% by default) |

<Warning>
  The `startDate` and `endDate` arguments are accepted by the tool schema but are not forwarded by the current handler. Both engines use their built-in lookback windows: Google evaluates the last 30 days ending three days ago; Bing evaluates the most recent 14 days. Pass `threshold` to tune sensitivity.
</Warning>

- **Google** computes the mean and standard deviation of daily clicks (minimum five days of data) and flags days whose Z-score exceeds `threshold` in either direction. Each item includes `date`, `metric`, `value`, `expectedValue`, `deviation`, and `type` (`spike` or `drop`).
- **Bing** compares consecutive days in the recent window when the prior day had more than 10 clicks. It returns `date`, `type`, `metric`, `value`, `previousValue`, and `changePercent`.

```json
{
  "siteUrl": "https://example.com/",
  "engine": "google",
  "threshold": 2
}
```

## `analytics_advanced`

Runs GA4 reports through a configured GA4 service-account property. Results are cached in memory for 60 seconds per unique query.

| Parameter | Type | Notes |
| --- | --- | --- |
| `propertyId` | string | Numeric GA4 property ID |
| `metricType` | enum | Required: `ecommerce`, `realtime`, `user_behavior`, `audience_segments`, `conversion_funnel`, or `ai_traffic` |
| `startDate` | `YYYY-MM-DD` | Pass both dates for `ecommerce`, `user_behavior`, `audience_segments`, and `conversion_funnel` |
| `endDate` | `YYYY-MM-DD` | Ignored by `realtime`; `ai_traffic` defaults to the last 28 days when omitted |

### Report types

| `metricType` | Report contents |
| --- | --- |
| `ecommerce` | Items by `itemName` with `itemRevenue`, `itemsPurchased`, and `ecommercePurchases`, ordered by revenue. Returns `{ warning, rows: [] }` if no ecommerce data or all values are zero. |
| `realtime` | Active users in the last 30 minutes grouped by `unifiedScreenName`, `country`, and `deviceCategory` (limit 50). Date arguments are not used. |
| `user_behavior` | Returns `devices` (active users, sessions, engagement rate by device), `countries` (top 10 by active users), and `engagement` (average session duration and engagement rate). |
| `audience_segments` | Returns `newVsReturning`, `ageBrackets`, and `operatingSystems` (top 10 by active users). Age and demographic rows may be empty when Google Signals is disabled. |
| `conversion_funnel` | Returns `topConvertingPages` (top 20 page paths by conversions) and `topEvents` (top 20 events by conversions, with event count, conversions, and total revenue). |
| `ai_traffic` | Post-click referrals from AI assistants. Defaults to `28daysAgo` through `today` when dates are omitted. Returns `startDate`, `endDate`, `sources`, `landingPages`, and an explanatory `note`. |

### AI-assistant referral tracking

`metricType: "ai_traffic"` filters GA4 `sessionSource` against a fixed regular expression covering `chatgpt.com`, `chat.openai.com`, `perplexity.ai`, `claude.ai`, `gemini.google.com`, `copilot.microsoft.com`, `meta.ai`, `you.com`, `phind.com`, `deepseek.com`, `grok.com`, and `poe.com`.

This report measures **sessions that clicked through from an AI assistant** and what those visitors did on your site. It does not measure impressions or citations inside AI answers. For Google's official AI search performance stats, use `analytics_query` with `scope: "generativeAi"` or [`genai_query_insights`](#genai_query_insights).

```json
{
  "propertyId": "123456789",
  "metricType": "ai_traffic",
  "startDate": "2026-11-01",
  "endDate": "2026-11-28"
}
```

## `genai_query_insights`

Combines official Google generative-AI performance stats with heuristic detection of conversational queries across Google and Bing.

| Parameter | Default | Notes |
| --- | --- | --- |
| `siteUrl` | Required | Search Console/Bing property URL |
| `engine` | `"all"` | Google and Bing run in parallel |
| `days` | `28` | Lookback window for Google (ending three days ago); Bing heuristic queries use Bing's query stats without date bounds |
| `minImpressions` | `1` | Drops queries with fewer impressions from heuristic results |
| `includePages` | `false` | Enriches matched queries with the pages they map to |
| `type` | `"web"` | Search type for Google official stats: `web`, `webMultimodal`, or `discover` |

### What each engine returns

- **Google:** Returns `officialStats` fetched with Google's official `scope: "generativeAi"` API — total clicks, impressions, CTR, top pages (up to 100), search type, and date range (data available from May 18, 2026). It also returns heuristic `queries` detected from regular query data. Because Google's `generativeAi` scope omits query-level breakdowns and position, query rows are an **estimate and an undercount**, never an official query report. The response includes a `caveat` explaining this. If the official stats call fails, `officialStats.error` contains the message while heuristic results still return.
- **Bing:** Bing does not expose a public AI Performance API, so results are **heuristic only**, matched over Bing query performance data. When `includePages` is true, matched queries are enriched with page mappings from query-page stats.

Heuristic matching classifies queries into buckets such as `prompt_verb`, `question`, `follow_up`, `acknowledgement`, and `full_conversation`, with token-based checks designed to avoid catastrophic regex backtracking. Each matched query includes `query`, `bucket`, `confidence`, `impressions`, `clicks`, `ctr`, optional `position`, and optional `pages`. Summary fields include `totalMatching`, `totalQueries`, `byBucket`, `matchRatio`, `impressions`, and `clicks`.

```json
{
  "siteUrl": "https://example.com/",
  "engine": "all",
  "days": 28,
  "includePages": true,
  "minImpressions": 10,
  "type": "web"
}
```

## Related pages

- [SEO Intelligence Tools](/tools/seo-intelligence) — audits, keyword research, and structured-data validation.
- [GA4 Setup](/tools/ga4) — metric-type reference and GA4 service-account setup.
- [Compare Engines](/tools/compare-engines) — normalized Google vs. Bing query and page comparison.
- [Investigating a Traffic Drop](/workflows/investigate-traffic-drop) — end-to-end workflow using these tools.
- [Data vs. Intelligence](/concepts/data-vs-intelligence) — formulas and thresholds used by analytics tools.
