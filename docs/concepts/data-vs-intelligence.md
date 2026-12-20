---
title: "Data vs. Intelligence"
description: "Why Search Console MCP returns computed SEO findings rather than raw API tables, which deterministic formulas it uses, and where heuristic estimates end."
---

Most API integrations focus on **data delivery**: returning rows to the caller. Search Console MCP focuses on **intelligence delivery**: returning findings with the metrics that support them, while still exposing raw query access when you need it.

## The raw-data problem

Suppose you ask a model for "striking distance" keywords using raw Search Console data. The agent must fetch up to tens of thousands of rows, remember a definition of striking distance, filter by position and impressions, sort by potential clicks, and avoid arithmetic errors while doing it in natural language.

Raw-data workflows are slow, token-heavy, and non-reproducible: two runs with different prompt phrasing can produce different rankings.

## The intelligence approach

Search Console MCP computes the analysis in TypeScript before returning results. The model receives a compact list of candidates with proof fields such as impressions, clicks, position, and potential clicks. The same inputs always produce the same ordered output.

| | Raw API forwarding | Deterministic tool in this server |
| --- | --- | --- |
| Round trips | Model may paginate and re-filter | One tool call |
| Consistency | Prompt-dependent | Fixed thresholds in code |
| Token usage | Thousands of rows | Only flagged rows and summary fields |
| Error surface | Model can miscompute | Arithmetic verified by tests |

## Formulas and thresholds used by the server

These are the current implementation defaults (verified against the source in v2.1.5). Several are configurable through tool arguments.

### Potential clicks

For low-hanging fruit, striking distance, and quick-win estimates:

```text
potentialClicks = max(0, round(impressions × 0.15) - clicks)
```

The 15% rate is a conservative assumption for a top-three ranking, not a prediction from Google.

### Position windows

| Analysis | Google filter | Bing filter |
| --- | --- | --- |
| Low-hanging fruit | Position 5–20 | Position 5–20 |
| Striking distance | Position 8–15 | Position 8–15 |
| Quick wins | Position 11–20 | (Bing `quick_wins` maps to low-hanging fruit) |
| Low CTR | Position ≤ 10 | Position ≤ 10 |
| Cannibalization | Position ≤ 20, ≥ 2 pages, ≥ 50 impressions | ≥ 2 pages, ≥ 50 impressions |

### Average position weighting

When rows are aggregated by query, position is weighted by impressions:

```text
weightedPosition = Σ(position × impressions) / Σ(impressions)
```

This prevents low-volume queries from skewing the average.

### Cannibalization conflict score

For a query ranking on multiple pages, the server computes each page's click share and a conflict score:

```text
share_i = clicks_i / totalClicks
conflict = 1 - Σ share_i²
```

A score near 0 means one page dominates; a score near 1 means traffic is evenly split. Queries are reported when `conflict > 0.1` or the second page has more than 20% of the top page's impressions. Results sort by `totalClicks × conflict`.

### Low-CTR benchmarks

Expected CTR by rounded position:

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

A row is flagged when its actual CTR is below **60% of the benchmark**, subject to the minimum impressions threshold (default 500 on Google, where the check is strictly greater than the threshold; default 10 on Bing, where the check is greater than or equal to the threshold).

### Lost queries

The server compares two equal windows (default 28 days each, ending 3 days ago on Google and 2 days ago on Bing). A page/query pair is "lost" when previous clicks are at least 5 and current clicks are zero or below 20% of previous clicks. Results sort by `lostClicks`.

### Anomalies

- **Google:** queries daily clicks for the past 30 days (ending 3 days ago), computes the mean and standard deviation, and flags days whose Z-score exceeds the threshold (default **1.5**). Requires at least five days of data.
- **Bing:** examines consecutive days in the most recent 14 days and flags day-over-day drops or spikes of at least `threshold / 10` (default 15%), where the previous day had more than 10 clicks.

### Trends

The server splits the window into two equal halves (default 28 days total) and compares clicks per query. Items need at least 100 clicks in one half and an absolute change of at least 10%. Results sort by absolute click change and return up to 20.

### Week-over-week health changes

`site_health_check` compares the last 7 days ending 3 days ago with the prior 7 days (to account for Search Console data delay). Warning thresholds:

- **Google:** clicks or impressions down **15%** → warning; down **30%** → critical; average position worse by more than **3** positions → issue.
- **Bing:** clicks down **15%** → warning; down **30%** → critical. Impressions and average position are not checked for week-over-week issues.
- **Both engines:** no traffic in the current period → critical.

## Signals in cross-engine comparison

`compare_engines` emits row-level signals from normalized Google vs Bing metrics:

- **`bing_opportunity`** — Google position ≤ 5 with > 50 clicks, while Bing position is absent or ≥ 10.
- **`google_dependency_risk`** — Google supplies ≥ 85% of combined clicks when combined clicks exceed 100.
- **`ctr_mismatch`** — CTR difference ≥ 5 percentage points while position differs by ≤ 2.
- **`ranking_divergence`** — average positions differ by ≥ 7.

## Where heuristics end

Documentation on this site is explicit about estimates:

- **Potential clicks** are projections, not forecast traffic.
- **Generative-AI query detection** is heuristic. For Google, `genai_query_insights` separately fetches official `scope: "generativeAi"` totals and top pages, but Google's API omits query-level breakdown and position, so the query list is a heuristic over regular query data and is an undercount. Bing is heuristic-only because there is no public AI performance API.
- **GA4 AI traffic** identifies referrals from a fixed list of AI assistant domains; it measures post-click sessions, not AI answer impressions.
- **Anomalies and trends** are statistical flags based on the platform's daily aggregated data; they do not prove causation. Pair them with the [algorithm updates resource](/concepts/architecture#native-mcp-resources) and inspection checks.

## Choosing raw vs. analyzed tools

- Start with an analysis tool such as `seo_audit`, `analytics_compare`, `site_health_check`, or `compare_engines`.
- Use `analytics_query` when you need custom dimensions, filters, or date ranges beyond what a preset analysis provides.
- Use `inspection_inspect`, `pagespeed_analyze`, and `schema_validate` to verify technical causes after an analysis flags a page.

## Next steps

- [SEO Intelligence Tools](/tools/seo-intelligence) — parameters for every analysis type.
- [Analytics Tools](/tools/analytics) — raw queries, comparisons, anomalies, GA4, and generative AI.
- [MCP and SEO](/concepts/mcp-and-seo) — why MCP is a good fit for this workflow.
