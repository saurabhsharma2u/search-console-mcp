---
title: "Site Health Check"
description: "Run week-over-week health checks across Google Search Console and Bing Webmaster Tools, including sitemaps, crawl diagnostics, and anomalies."
---

`site_health_check` produces a structured health report for one site or for every verified property. It compares performance week over week, checks sitemaps, analyzes anomalies, and surfaces crawl diagnostics.

## Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `siteUrl` | string | Optional | Specific property to check; when omitted, checks all verified sites per selected engine |
| `level` | `"summary" \| "full" \| "crawl_issues"` | `"full"` | See level behavior below |
| `engine` | `"google" \| "bing" \| "all"` | `"all"` | Selected engines run in parallel |

### Level behavior

| `level` | Behavior |
| --- | --- |
| `summary` | Runs the same full site health handler as `full`; there is currently no distinct summary-only response |
| `full` | Runs the full site health report |
| `crawl_issues` | When `siteUrl` is provided, ignores `engine` and returns only `{ bingCrawlIssues, bingCrawlStats }` directly from the Bing crawl endpoints; if `siteUrl` is omitted, falls through to the normal full health check |

- For normal site reports with `siteUrl` (`full` or `summary`), each selected engine produces a single-entry report array in its engine key (`google`, `bing`). Errors are isolated per engine as `{ error }`.
- Without `siteUrl`, all verified sites are checked per selected engine with concurrency 5. Each engine returns an array of reports sorted **critical → warning → healthy**. An engine with no sites returns `[]`.

<Note>
  `site_health_check` does not call GA4. For normalized side-by-side Google vs. Bing query or page metrics, use [`compare_engines`](/tools/compare-engines).
</Note>

## Shared calculations

- **Week over week:** compares the current 7-day period with the previous 7-day period, using data ending 3 days ago for both Google and Bing.
- **Anomalies:** both engines check the last 14 days with threshold `2.5`. Google flags clicks beyond `2.5` standard deviations from the period mean; Bing flags consecutive-day click changes of at least `25%` (`threshold / 10`) when the prior day had more than 10 clicks.
- **Status:** `critical` if any issue starts with `Critical` or includes `No traffic data`; otherwise `warning` if there are any issues; otherwise `healthy`.

## Google report

```json
{
  "siteUrl": "https://example.com/",
  "status": "warning",
  "permissionLevel": "siteOwner",
  "performance": {
    "current": { "clicks": 820, "impressions": 18400, "ctr": 0.0446, "position": 8.2, "startDate": "2026-12-10", "endDate": "2026-12-16" },
    "previous": { "clicks": 910, "impressions": 19100, "ctr": 0.0476, "position": 7.9, "startDate": "2026-12-02", "endDate": "2026-12-08" },
    "changes": {
      "clicks": -90,
      "clicksPercent": -9.89,
      "impressions": -700,
      "impressionsPercent": -3.66,
      "ctr": -0.003,
      "ctrPercent": -6.3,
      "position": 0.3,
      "positionPercent": 3.8
    }
  },
  "sitemaps": {
    "total": 1,
    "withErrors": 0,
    "withWarnings": 1,
    "details": [
      {
        "path": "https://example.com/sitemap.xml",
        "type": "sitemap",
        "isPending": false,
        "hasErrors": false,
        "lastDownloaded": "2026-12-18T10:00:00.000Z"
      }
    ]
  },
  "anomalies": [],
  "issues": ["1 sitemap(s) have warnings"]
}
```

Google issue rules:

- Clicks change at or below `-30%`: critical traffic drop; at or below `-15%`: warning traffic decline.
- Impressions change at or below `-30%`: critical visibility drop; at or below `-15%`: warning visibility decline.
- Average position worsened by more than `3` positions.
- Current period has zero clicks and zero impressions: `No traffic data for the current period...` (critical).
- No sitemaps submitted; sitemaps with errors; sitemaps with warnings.
- Anomaly drops detected in the last 14 days.

## Bing report

```json
{
  "siteUrl": "https://example.com/",
  "status": "warning",
  "performance": {
    "current": { "clicks": 42, "impressions": 1200, "ctr": 0.035, "position": 7.4, "startDate": "2026-12-10", "endDate": "2026-12-16" },
    "previous": { "clicks": 50, "impressions": 1300, "ctr": 0.0385, "position": 7.1, "startDate": "2026-12-02", "endDate": "2026-12-08" },
    "changes": {
      "clicks": -8,
      "clicksPercent": -16,
      "impressions": -100,
      "impressionsPercent": -7.69,
      "ctr": -0.0035,
      "ctrPercent": -9.09,
      "position": 0.3,
      "positionPercent": 4.23
    }
  },
  "sitemaps": {
    "total": 1,
    "details": [
      {
        "path": "https://example.com/sitemap.xml",
        "status": "Success",
        "lastSubmitted": "2026-12-01T00:00:00.000Z"
      }
    ]
  },
  "crawl": {
    "issues": 0,
    "recentStats": []
  },
  "anomalies": [],
  "issues": ["Traffic declining: clicks down 16.0% week-over-week"]
}
```

Bing reports omit `permissionLevel`, and anomaly items use the Bing anomaly shape (`date`, `type`, `metric`, `value`, `previousValue`, `changePercent`) rather than Google's. `crawl.recentStats` contains up to 5 recent crawl stat rows with `Date` normalized to `YYYY-MM-DD`.

Bing issue rules:

- Clicks change at or below `-30%`: critical traffic drop; at or below `-15%`: warning traffic decline.
- No traffic data for the current period (critical).
- No sitemaps submitted to Bing.
- One or more crawl issues detected by Bing.
- The first crawl stat row (`crawlStats[0]`) reports `CrawlErrors > 0`.
- Any anomaly returned by Bing's 14-day anomaly detector. The detector can return drops or spikes; the issue message counts them as traffic anomaly drops.

## Examples

```json
{
  "siteUrl": "https://example.com/",
  "level": "full",
  "engine": "all"
}
```

```json
{
  "siteUrl": "https://example.com/",
  "level": "crawl_issues"
}
```

```json
{
  "engine": "google"
}
```

The last example checks every verified Google property and returns an array sorted critical, warning, then healthy.

<Warning>
  `level: "summary"` currently returns the full report. Do not rely on it to reduce payload size. `level: "crawl_issues"` only returns Bing crawl data when `siteUrl` is supplied; that branch ignores `engine` and does not isolate Bing crawl failures into an engine-level `{ error }` payload.
</Warning>

## Example prompts

> "Run a full site health check for https://example.com/ across Google and Bing."

> "Check all my verified properties and list the critical ones first."

> "Show Bing crawl issues and recent crawl stats for my site."

## Legacy names

Older health-check tool names may route through the compatibility fallback router when they are not registered current tools. See [Backward Compatibility](/concepts/backward-compatibility) for exact mappings.

## Related pages

- [Compare Engines](/tools/compare-engines) — normalized Google vs. Bing query and page comparison.
- [Inspection & Performance](/tools/inspection) — URL-level indexing and PageSpeed checks.
- [Sites & Sitemaps](/tools/sites-and-sitemaps) — manage properties and sitemap submissions.
- [Investigating a Traffic Drop](/workflows/investigate-traffic-drop) — follow-up workflow for critical drops.
- [Troubleshooting](/getting-started/troubleshooting) — missing data and permission errors.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy tool routing.
