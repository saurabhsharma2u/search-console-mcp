---
title: "Google Analytics 4 (GA4)"
description: "Analyze GA4 ecommerce, realtime, user behavior, audience segments, conversion funnels, and post-click AI-assistant referral traffic with analytics_advanced."
---

GA4 data is exposed through the `analytics_advanced` MCP tool. It connects through a Google Analytics 4 service account and returns on-site behavior that complements Search Console impressions and clicks.

| Tool | Report types |
| --- | --- |
| `analytics_advanced` | `ecommerce`, `realtime`, `user_behavior`, `audience_segments`, `conversion_funnel`, `ai_traffic` |

## Setup

1. In Google Cloud, enable the **Google Analytics Data API** and create (or reuse) a service account with a JSON key.
2. In GA4, open **Admin → Property access management** and add the service account email as a user with at least **Viewer** access.
3. Run:

```bash
npx search-console-mcp setup --engine=ga4
```

The wizard discovers accessible properties, validates the chosen property with a one-row query, and saves the configuration. If discovery fails, you can enter the numeric property ID manually. See [Authentication](/getting-started/authentication#google-analytics-4) for credential details.

<Tip>
  Tool calls are cached in memory for 60 seconds per unique GA4 request. Re-running the same report within a minute does not consume another API call.
</Tip>

## Parameters

| Parameter | Type | Notes |
| --- | --- | --- |
| `propertyId` | string | Required numeric GA4 property ID, for example `123456789` |
| `metricType` | enum | Required: `ecommerce`, `realtime`, `user_behavior`, `audience_segments`, `conversion_funnel`, or `ai_traffic` |
| `startDate` | `YYYY-MM-DD` | Pass both dates for `ecommerce`, `user_behavior`, `audience_segments`, and `conversion_funnel` |
| `endDate` | `YYYY-MM-DD` | Ignored by `realtime`; `ai_traffic` defaults to the last 28 days when omitted |

## Report reference

### `ecommerce`

Queries items by `itemName` with `itemRevenue`, `itemsPurchased`, and `ecommercePurchases`, sorted by item revenue descending (limit 50).

```json
{
  "propertyId": "123456789",
  "metricType": "ecommerce",
  "startDate": "2026-11-01",
  "endDate": "2026-11-28"
}
```

If the property has no ecommerce rows, or every row has zero revenue and zero items purchased, the tool returns a helpful warning:

```json
{
  "warning": "No ecommerce data found for this property.",
  "rows": []
}
```

Check that GA4 ecommerce events are implemented and that the date range includes transactions.

### `realtime`

Returns active users over the last 30 minutes grouped by page/screen name (`unifiedScreenName`), `country`, and `deviceCategory`, with up to 50 rows. Date parameters are ignored because this uses GA4's realtime report.

```json
{
  "propertyId": "123456789",
  "metricType": "realtime"
}
```

### `user_behavior`

Runs three reports in a single batch:

| Field | Dimensions | Metrics | Ordering |
| --- | --- | --- | --- |
| `devices` | `deviceCategory` | `activeUsers`, `sessions`, `engagementRate` | Active users descending |
| `countries` | `country` | `activeUsers`, `sessions` | Top 10 by active users |
| `engagement` | None | `averageSessionDuration`, `engagementRate` | Overall average |

```json
{
  "propertyId": "123456789",
  "metricType": "user_behavior",
  "startDate": "2026-11-01",
  "endDate": "2026-11-28"
}
```

### `audience_segments`

Returns three audience breakdowns:

- `newVsReturning` — active users and sessions by `newVsReturning`.
- `ageBrackets` — active users by `userAgeBracket`.
- `operatingSystems` — top 10 operating systems by active users.

Demographic dimensions such as age can be empty when Google Signals or demographic reporting is not enabled.

### `conversion_funnel`

Runs two queries sorted by conversions descending:

- `topConvertingPages` — top 20 `pagePath` rows with conversions and event count.
- `topEvents` — top 20 `eventName` rows with event count, conversions, and total revenue.

This is a conversion summary by page and event, not a step-by-step funnel builder. Use the output to spot pages that receive events but do not convert, then validate event definitions in GA4.

### `ai_traffic`

Measures **post-click referral sessions from AI assistants** and how those visitors engage. It defaults to `28daysAgo` through `today` when dates are omitted and returns:

- `startDate` and `endDate`
- `sources` — grouped by `sessionSource` and `sessionMedium` with sessions, active users, engagement rate, average session duration, and conversions, ordered by sessions
- `landingPages` — grouped by landing page and source with the same engagement metrics, ordered by sessions
- `note` — reminder that this is referral traffic, not Google Search Console's generative-AI performance report

Included source patterns: `chatgpt.com`, `chat.openai.com`, `perplexity.ai`, `claude.ai`, `gemini.google.com`, `copilot.microsoft.com`, `meta.ai`, `you.com`, `phind.com`, `deepseek.com`, `grok.com`, and `poe.com`.

```json
{
  "propertyId": "123456789",
  "metricType": "ai_traffic",
  "startDate": "2026-11-01",
  "endDate": "2026-11-28"
}
```

<Note>
  `ai_traffic` measures sessions after a user clicks a referral link from an AI assistant. It cannot see AI answer impressions or citations. For Google's official Search Console generative-AI metrics, use [`genai_query_insights`](/tools/analytics#genai_query_insights) or `analytics_query` with `scope: "generativeAi"`.
</Note>

## Common questions

### Why are rows empty for `user_behavior` or `audience_segments`?

Pass both `startDate` and `endDate`. Very recent dates may not be complete, and demographic dimensions require Google Signals or equivalent availability. Also verify the service account has Viewer access to the exact GA4 property ID you passed.

### Can `analytics_advanced` join GSC and GA4 data automatically?

No. This tool returns GA4 reports only. An agent can combine these results with output from `analytics_query` or `seo_audit` in its analysis, but the server does not send GA4 data anywhere else or perform joins in `analytics_advanced`.

### Which GA4 authentication methods work?

GA4 uses a service account. OAuth login for GA4 is not enabled in setup. Reuse an existing Search Console service-account key by granting that service-account email Viewer access in GA4 and selecting it during `setup --engine=ga4`. See [Authentication](/getting-started/authentication#google-analytics-4).

## Related pages

- [Analytics Tools](/tools/analytics) — `analytics_query`, comparisons, anomalies, and GenAI insights.
- [Authentication](/getting-started/authentication#google-analytics-4) — service-account setup.
- [Troubleshooting](/getting-started/troubleshooting#ga4-problems) — common GA4 warnings and empty reports.
- [Executive Summary prompt](/prompts/built-in#executive_summary) — combines GA4 behavior with search performance.
