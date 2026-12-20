---
title: "SEO Intelligence Tools"
description: "Run deterministic SEO audits for quick wins, striking distance, cannibalization, low CTR, lost queries, and brand splits across Google and Bing."
---

The SEO intelligence tools turn raw search performance into prioritized findings. The server applies fixed thresholds and calculations before returning compact results, so the same inputs produce the same ranked output.

| Tool | Purpose |
| --- | --- |
| `seo_audit` | Run eight audit types across Google, Bing, or both |
| `seo_keywords_research` | Keyword performance, related keyword expansion, and traffic stats |
| `schema_validate` | Validate JSON-LD structured data on a live page |

## `seo_audit`

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `siteUrl` | string | Required | Exact property URL |
| `type` | enum | Required | Audit type listed below |
| `engine` | `"google" \| "bing" \| "all"` | `"all"` | Runs both engines in parallel |
| `brandKeywords` | string array | `"brand"` fallback | Joined with `\|` into a case-insensitive regex for `brand_vs_nonbrand` |
| `minImpressions` | number | Varies by audit and engine | Overrides the minimum impression threshold where supported |

<Note>
  The tool schema accepts `minImpressions` for every audit type, but current handlers only forward it to `low_hanging_fruit` (Google and Bing), `low_ctr` (Google and Bing), and Bing's `quick_wins` mapping. Google `quick_wins` uses its built-in default of 100 impressions.
</Note>

### Audit types and thresholds

| `type` | Google behavior | Bing behavior |
| --- | --- | --- |
| `recommendations` | Combines low-hanging fruit, cannibalization, and quick wins into prioritized `opportunity` and `warning` insights | Combines low-hanging fruit, low CTR, cannibalization, and striking distance into prioritized recommendations |
| `quick_wins` | Page + query pairs in positions 11–20, impressions ≥ 100, limit 20, sorted by estimated `potentialClicks` | Maps to `findLowHangingFruit`: positions 5–20, default minimum 10 impressions (or supplied `minImpressions`), limit 50 |
| `low_hanging_fruit` | Queries in positions 5–20, default impressions ≥ 100 (configurable), limit 50, sorted by `potentialClicks` | Queries in positions 5–20, default impressions ≥ 10 (configurable), limit 50, sorted by `potentialClicks` |
| `striking_distance` | Query + page rows in positions 8–15, limit 50, sorted by impressions | Queries in positions 8–15, limit 50, sorted by impressions |
| `cannibalization` | Queries with two or more pages at position ≤ 20, at least 50 impressions per row, and either `clickShareConflict > 0.1` or the second page has more than 20% of the top page's impressions; results limited to 30 | Queries with at least two query-page rows, each with impressions ≥ 50, same conflict rule; results limited to 30 |
| `lost_queries` | Query + page pairs where previous clicks ≥ 5 and current clicks are zero or below 20% of previous; limit 50 | Queries where previous clicks ≥ 5 and current clicks are zero or below 20% of previous; limit 50 |
| `low_ctr` | Position ≤ 10, impressions above the minimum (default 500, strict `>`), and CTR below 60% of the position benchmark; limit 50 | Position ≤ 10, impressions at or above the minimum (default 10, `>=`), and CTR below 60% of the benchmark; limit 50 |
| `brand_vs_nonbrand` | Splits query rows into `Brand` and `Non-Brand` aggregates using `brandKeywords` | Same split over Bing query stats |

### How potential clicks and conflict scores are calculated

For `quick_wins`, `low_hanging_fruit`, and Bing `recommendations`:

```text
potentialClicks = max(0, round(impressions × 0.15) − clicks)
```

The 15% rate is a conservative top-three ranking assumption used for prioritization, not a Google forecast.

For cannibalization, each page's click share is used to compute a Herfindahl–Hirschman-style score:

```text
share_i = clicks_i / totalClicks
clickShareConflict = 1 − Σ(share_i²)
```

Scores near 0 mean one page captures nearly all clicks; scores near 1 mean clicks are split. Results are sorted by `totalClicks × clickShareConflict`.

### CTR benchmarks

`low_ctr` compares actual CTR against these expected CTRs by rounded average position:

| Position | Benchmark CTR |
| --- | --- |
| 1 | 30% |
| 2 | 15% |
| 3 | 10% |
| 4 | 6% |
| 5 | 4% |
| 6 | 3% |
| 7 | 2% |
| 8 | 1.5% |
| 9–10 | 1% |

A row is flagged only when actual CTR is below **60% of the benchmark**. Position benchmarks are heuristic industry values, not platform-reported thresholds.

### Lookback windows

- Google audits default to 28 days ending three days ago. This applies to every Google audit type, including `recommendations`, `lost_queries` (two equal periods), and `brand_vs_nonbrand`.
- Bing `recommendations` fetches 28 days ending two days ago; `lost_queries` compares two 28-day periods ending two days ago; `brand_vs_nonbrand` uses 28 days ending two days ago.
- Other Bing audit types (`quick_wins`, `low_hanging_fruit`, `striking_distance`, `low_ctr`, and `cannibalization`) call Bing's query or query-page stats without explicit date bounds, so the rows analyzed are whatever range Bing returns for those endpoints.
- Brand analysis uses query-level data; if no `brandKeywords` are supplied, the regex defaults to `brand`.

### Examples

```json
{
  "siteUrl": "https://example.com/",
  "type": "striking_distance",
  "engine": "all"
}
```

```json
{
  "siteUrl": "https://example.com/",
  "type": "low_hanging_fruit",
  "minImpressions": 500,
  "engine": "google"
}
```

```json
{
  "siteUrl": "https://example.com/",
  "type": "brand_vs_nonbrand",
  "brandKeywords": ["example", "example app"],
  "engine": "all"
}
```

Results are returned under the `google` and `bing` keys. Each engine returns an array (empty when no rows meet the thresholds) or an `error` object if that engine fails.

<Warning>
  `seo_audit` for `striking_distance` uses positions 8–15. Some MCP prompt text describes striking distance as positions 11–20 or uses a legacy `action` argument. Follow this page and the registered schema: use `type: "striking_distance"` for positions 8–15 and `type: "quick_wins"` for Google's positions 11–20 page-level opportunity.
</Warning>

## `seo_keywords_research`

Runs keyword-oriented queries across Google Search Console data and Bing keyword research APIs.

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `keywords` | string array | Required | The first keyword is used as the seed for provider calls |
| `siteUrl` | string | Optional (required for `type: "traffic"`) | Search Console property URL |
| `type` | `"stats" \| "related" \| "traffic"` | `"stats"` | Analysis mode |
| `engine` | `"google" \| "bing" \| "all"` | `"google"` | Defaults to Google only |
| `country` | string | Provider default | Country code passed to Bing keyword APIs |
| `language` | string | Provider default | Language code passed to Bing keyword APIs |

### Behavior by engine

- **Google:** Returns `{ notice }` if `siteUrl` is omitted. When keywords are present, it queries Search Console for the last 28 days ending three days ago using the first keyword as a `contains` filter on `query` (limit 50) and returns normalized `{ query, clicks, impressions, ctr, position }` rows. If `keywords` is empty, it falls back to 20 low-hanging-fruit rows.
- **Bing:** For `stats`, calls Bing's keyword stats API with the first keyword. For `related`, calls the related-keywords API. For `traffic`, requires `siteUrl` and returns Bing rank-and-traffic statistics for the site.
- **`type: "traffic"`** requires `siteUrl` before either engine runs, even if Google is selected.

```json
{
  "keywords": ["technical seo"],
  "type": "related",
  "country": "us",
  "language": "en",
  "engine": "bing"
}
```

## `schema_validate`

Fetches a webpage, extracts JSON-LD blocks from `<script type="application/ld+json">` tags, and runs each schema through Adobe's structured-data validator.

| Parameter | Type | Notes |
| --- | --- | --- |
| `url` | string | Webpage URL to fetch and validate |

The result contains:

- `valid` — `true` when at least one JSON-LD schema was found and the validator returned no errors.
- `errors` — validation messages and schema types, or a fetch/parse error.
- `schemas` — extracted JSON-LD objects.

```json
{ "url": "https://example.com/blog/post/" }
```

<Note>
  The registered tool description mentions JSON-LD, Microdata, and RDFa, but the current implementation inspects **JSON-LD only**. Pages with no JSON-LD return `valid: false` with `No structured data (JSON-LD) found`. To validate Microdata or RDFa, use Google's Rich Results Test in addition to this tool.
</Note>

## Related pages

- [Analytics Tools](/tools/analytics) — raw performance queries, comparisons, and anomalies.
- [Finding Quick Wins](/workflows/find-quick-wins) — how to turn audit output into an action list.
- [Detecting Cannibalization](/workflows/detect-cannibalization) — remediation guide for competing pages.
- [Data vs. Intelligence](/concepts/data-vs-intelligence) — calculation details and heuristic boundaries.
