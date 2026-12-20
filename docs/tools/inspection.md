---
title: "Inspection & Performance"
description: "Inspect URL indexing status across Google and Bing and run PageSpeed Insights analyses with Core Web Vitals data."
---

These tools cover two technical SEO tasks: checking whether specific URLs are indexed and crawled, and measuring page performance and Core Web Vitals.

| Tool | Purpose | Engines |
| --- | --- | --- |
| `inspection_inspect` | URL indexing and crawl inspection for single or multiple URLs | Google Search Console, Bing Webmaster Tools |
| `pagespeed_analyze` | PageSpeed Insights lab scores and CrUX field data | Google PageSpeed Insights |

## `inspection_inspect`

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `siteUrl` | string | Required | Verified property URL for the selected engine |
| `urls` | string array | Required | One or more URLs to inspect |
| `engine` | `"google" \| "bing" \| "all"` | `"all"` | Selected engines run in parallel with per-engine error isolation |

### Behavior

- **Google:** Uses the single URL inspection call for one URL and runs batch-style concurrent inspections (concurrency 5) for multiple URLs. For batches, each item is `{ url, result? }` or `{ url, error }`, so one failed URL does not discard the others.
- **Bing:** Loops through the URLs sequentially and calls Bing's URL info endpoint for each. A single URL returns one Bing URL info object; multiple URLs return an array. Because the loop is not individually wrapped, a Bing failure is isolated at the engine level as `{ error }` under `bing`.
- The response object is keyed by active engine (`google`, `bing`). For example, with multiple URLs the Google key contains an array of per-URL results, while Bing contains an array of URL info objects.

<Note>
  The tool schema and current handler do not impose a fixed ten-URL limit. Platform quotas still apply to the underlying Google URL Inspection and Bing APIs, so large batches may hit per-property or per-day limits.
</Note>

```json
{
  "siteUrl": "https://example.com/",
  "urls": [
    "https://example.com/",
    "https://example.com/blog/post/"
  ],
  "engine": "all"
}
```

<Warning>
  `siteUrl` must be verified for the engine being queried. If one engine fails or is inaccessible, its key contains an `error` while the other engine's results are still returned.
</Warning>

## `pagespeed_analyze`

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `url` | string | Required | Page URL to analyze |
| `strategy` | `"mobile" \| "desktop"` | `"mobile"` | Device strategy for a normal analysis |
| `category` | string array | None | Accepted by the schema but not forwarded by the current handler |
| `cwvOnly` | boolean | `false` | When `true`, runs both mobile and desktop and returns both full results |

A normal call requests the Lighthouse categories `performance`, `accessibility`, `best-practices`, and `seo` regardless of the `category` argument.

### Result fields

| Field | Description |
| --- | --- |
| `url` | Analyzed URL |
| `strategy` | `mobile` or `desktop` |
| `performanceScore` | Lighthouse Performance score, 0–100 |
| `accessibilityScore` | Lighthouse Accessibility score, 0–100 |
| `bestPracticesScore` | Lighthouse Best Practices score, 0–100 |
| `seoScore` | Lighthouse SEO score, 0–100 |
| `coreWebVitals` | Lab metrics: `largestContentfulPaint`, `firstInputDelay`, `cumulativeLayoutShift`, `firstContentfulPaint`, `timeToInteractive`, `totalBlockingTime` |
| `loadingExperience` | CrUX real-user data: `overallCategory` and a `metrics` record whose entries have `percentile` and `category`; `null` when unavailable |

<Note>
  `firstInputDelay` is populated from Lighthouse's `max-potential-fid` audit. The result does not return INP as a separate field, and passing `category` has no effect in the current handler.
</Note>

```json
{
  "url": "https://example.com/",
  "strategy": "mobile"
}
```

```json
{
  "url": "https://example.com/",
  "cwvOnly": true
}
```

With `cwvOnly: true`, `strategy` and `category` are ignored and both strategies run. The response is `{ "mobile": PageSpeedResult, "desktop": PageSpeedResult }`, where each value includes the full score fields, `coreWebVitals`, and `loadingExperience` — not only the Core Web Vitals numbers.

## Quotas and API key

`pagespeed_analyze` works without an API key on the free tier (roughly 100 queries per day). Setting the `PAGESPEED_API_KEY` environment variable raises the quota to 25,000 queries per day.

<Warning>
  On a 429 or 500 response without a key, the handler returns an actionable rate-limit error advising you to set `PAGESPEED_API_KEY`. Create a key in Google Cloud Console and configure it as described in [Authentication](/getting-started/authentication).
</Warning>

## Examples and tips

<Tip>
  `coreWebVitals` comes from Lighthouse lab testing on a simulated device, while `loadingExperience` comes from real-user Chrome UX Report data when available. Compare both before prioritizing performance work.
</Tip>

> "Inspect whether these three landing pages are indexed on Google and Bing."

> "Run PageSpeed Insights on my homepage for mobile and desktop."

> "Show the CrUX field data and Lighthouse scores for my pricing page."

## Legacy names

Legacy inspection names such as `inspection_batch` or `bing_url_info` may be handled through the compatibility fallback router when not registered as current tools. See [Backward Compatibility](/concepts/backward-compatibility) for the routing rules and current tool mappings.

## Related pages

- [Indexing & URL Submission](/tools/indexing) — notify Google and Bing about updated or removed URLs.
- [Site Health Check](/tools/site-health) — site-wide performance, sitemap, and crawl diagnostics.
- [Bing Webmaster Tools](/tools/bing) — Bing URL inspection and crawl data.
- [Authentication](/getting-started/authentication) — PageSpeed API key and scope setup.
- [Troubleshooting](/getting-started/troubleshooting) — page speed rate limits and inspection errors.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy tool routing.
