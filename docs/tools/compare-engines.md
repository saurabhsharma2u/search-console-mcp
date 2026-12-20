---
title: "Compare Engines"
description: "Compare Google Search Console and Bing Webmaster Tools query or page performance side by side with normalized metrics and signals."
---

`compare_engines` fetches Google Search Console and Bing Webmaster Tools data in parallel, normalizes both into a shared row shape, and returns side-by-side metrics with computed deltas and signals.

<Note>
  `compare_engines` is the only cross-engine comparison tool registered in v2. There is no registered `opportunity_matrix` tool; see [Backward Compatibility](/concepts/backward-compatibility) for legacy name routing.
</Note>

## Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `siteUrl` | string | Required | Search Console and Bing property URL |
| `startDate` | `YYYY-MM-DD` | Today − 28 days | Comparison window start |
| `endDate` | `YYYY-MM-DD` | Today | Comparison window end |
| `dimension` | `"query" \| "page"` | `"query"` | Only `query` and `page` are supported |
| `limit` | number | `1000` per engine when omitted | Optional result row limit; Bing slices after aggregation |

The tool does not expose `minImpressions`, `minClicks`, `country`, or `device` parameters.

## Behavior

- Both engines are fetched in parallel.
- API errors for one engine can produce empty data for that engine instead of failing the whole call, but only when the error message matches the adapter's tolerated patterns: Google matches `403`, `forbidden`, or `permission`; Bing matches `403`, `forbidden`, `Authentication`, or `404`. Other errors, including credential or resolution failures raised outside those API calls, propagate to the caller.
- Google data comes from query analytics with `dimensions: [dimension]`; the optional `limit` becomes `rowLimit` (default `1000`, capped at `25000`).
- Bing query or page stats are filtered by the supplied dates, aggregated per key, given impression-weighted average position, and normalized to a CTR ratio (`clicks / impressions`). The aggregated Bing rows are sorted by clicks descending and paginated using `limit` (default page size `1000`). For `dimension: "page"`, Bing page stats use the URL returned in Bing's `Query` field.
- Keys present on only one engine are included with zero-valued stats for the missing engine.

## Response shape

```json
{
  "siteUrl": "https://example.com/",
  "dimension": "query",
  "startDate": "2026-11-22",
  "endDate": "2026-12-20",
  "summary": {
    "total_keys": 124,
    "google_total_clicks": 18420,
    "bing_total_clicks": 3120,
    "google_dependency_score": 0.86
  },
  "rows": [
    {
      "key": "technical seo audit",
      "google": { "clicks": 420, "impressions": 5200, "ctr": 0.0808, "position": 3.4 },
      "bing": { "clicks": 18, "impressions": 240, "ctr": 0.075, "position": 12.1 },
      "deltas": {
        "position_delta": -8.7,
        "ctr_delta": 0.0058,
        "click_share_google": 0.9589
      },
      "signals": [
        "bing_opportunity",
        "google_dependency_risk",
        "ranking_divergence"
      ]
    }
  ]
}
```

### Field definitions

| Field | Meaning |
| --- | --- |
| `summary.total_keys` | Number of distinct keys with data on at least one engine |
| `summary.google_total_clicks` / `bing_total_clicks` | Combined clicks from each engine across all rows |
| `summary.google_dependency_score` | Google's share of combined clicks, rounded to 2 decimals |
| `rows[].google` / `rows[].bing` | `clicks`, `impressions`, `ctr`, and `position` |
| `deltas.position_delta` | `google.position - bing.position` |
| `deltas.ctr_delta` | `google.ctr - bing.ctr` |
| `deltas.click_share_google` | Google's share of combined clicks for that row |
| `signals` | Triggered signal names for the row |

CTR values are fractions from `0` to `1`. For example, a `ctr_delta` of `0.05` means a 5 percentage-point difference.

## Signals and thresholds

| Signal | Trigger |
| --- | --- |
| `bing_opportunity` | Google position is 1–5, Google clicks are greater than 50, and Bing position is 10 or worse or `0`/unranked |
| `google_dependency_risk` | Row-level Google click share is at least `0.85` and combined clicks are greater than 100 |
| `ctr_mismatch` | `\|google.ctr - bing.ctr\| >= 0.05` and `\|position_delta\| <= 2` |
| `ranking_divergence` | `\|position_delta\| >= 7` |

Signals highlight patterns to investigate; they are not proof of cause. The summary `google_dependency_score` is an overall click-share metric, while `google_dependency_risk` is evaluated per row.

## Examples

```json
{
  "siteUrl": "https://example.com/",
  "startDate": "2026-11-22",
  "endDate": "2026-12-20",
  "dimension": "query",
  "limit": 500
}
```

```json
{
  "siteUrl": "https://example.com/",
  "dimension": "page",
  "limit": 200
}
```

Reading a row: compare `google` and `bing` metrics first, then use `deltas` to see position and CTR gaps. In the example above, Google ranks in the top five with meaningful clicks while Bing sits at position 12, triggering `bing_opportunity` and `ranking_divergence`; the row's Google click share also triggers `google_dependency_risk`.

## Practical notes

- Connect both Google Search Console and Bing Webmaster Tools accounts for useful comparison; otherwise one side of each row will contain zeros.
- Both engines support the `page` dimension. See [Bing Webmaster Tools](/tools/bing) for Bing-specific data and setup.
- Bing's available date coverage can differ from Google's. Compare windows with enough margin for each platform's normal data delay.
- For raw, single-engine queries use [Analytics Tools](/tools/analytics).

## Example prompts

> "Compare my top queries on Google vs. Bing for the last 28 days. Which keywords rank much better on Google?"

> "Find queries where I rank in the top five on Google but are unranked on Bing."

> "Show pages with ranking divergence between Google and Bing."

> "Am I too dependent on Google clicks across my top queries?"

## Related pages

- [Analytics Tools](/tools/analytics) — raw performance queries and period comparisons.
- [Bing Webmaster Tools](/tools/bing) — Bing account setup, IndexNow, and Bing-specific queries.
- [Site Health Check](/tools/site-health) — week-over-week diagnostics and crawl issues.
- [SEO Intelligence Tools](/tools/seo-intelligence) — opportunity audits and cannibalization checks.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy tool name routing.
