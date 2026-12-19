---
title: "Indexing & URL Submission"
description: "Submit, remove, and check URL indexing notifications through the Google Indexing API, Bing URL Submission API, and IndexNow."
---

The indexing tools notify search engines about updated, newly published, or removed URLs. They cover three channels: the Google Indexing API, the Bing URL Submission API, and the IndexNow protocol.

| Tool | Purpose |
| --- | --- |
| `indexing_submit` | Submit URLs through the Google Indexing API, Bing URL submission, or IndexNow; remove URLs from Google |
| `indexing_status` | Check Google Indexing API notification status or remaining Bing submission quota |

## Write scopes and channel limits

- **Google Indexing API:** requires the opt-in `https://www.googleapis.com/auth/indexing` scope. This is separate from the `webmasters` write scope used by sitemaps and site management. Setup offers URL indexing as its own write capability.
- **Google supported content:** Google officially designates the Indexing API for **JobPosting** and **BroadcastEvent** structured-data pages. Notifications for other URL types may be ignored. For ordinary pages, use XML sitemaps and internal linking instead.
- **Bing URL submission:** uses the Bing Webmaster Tools API key and targets a verified property passed as `siteUrl`.
- **IndexNow:** posts directly to `https://api.indexnow.org/indexnow`. It does not require a Bing account or Bing API key; it requires a host and a valid IndexNow key.

<Warning>
  Google's Indexing API is not a general-purpose instant-indexing endpoint. Sending ordinary pages does not guarantee crawling or indexing. See [Authentication](/getting-started/authentication#write-capabilities) for enabling the indexing scope.
</Warning>

## `indexing_submit`

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `urls` | string array | Required | URLs to submit or remove |
| `siteUrl` | string | Required for `standard` and `remove` | Verified property URL; ignored by `index_now` |
| `method` | `"standard" \| "index_now" \| "remove"` | `"standard"` | Submission mode |
| `engine` | `"google" \| "bing" \| "all"` | `"google"` | Applies to `standard` only; ignored by `index_now` and `remove` |
| `host` | string | Derived from first URL for `index_now` | IndexNow host |
| `key` | string | `""` in handler | IndexNow key; supply a valid key for engines to accept the request |
| `keyLocation` | string | Optional | URL where the IndexNow key file is hosted |

<Note>
  `engine` defaults to `"google"`, not `"all"`. Pass `"bing"` or `"all"` explicitly to include Bing URL submission.
</Note>

### Method behavior

| `method` | Behavior |
| --- | --- |
| `standard` | Requires `siteUrl`. For Google, a single URL calls the Indexing API publish endpoint with `URL_UPDATED`; multiple URLs use the batch helper, which rejects more than 200 URLs and publishes each URL with per-URL results or errors. For Bing, a single URL uses Bing URL submission and multiple URLs use Bing batch submission. Selected engines run in parallel and results are keyed by engine with `{ error }` isolation. |
| `index_now` | Requires a non-empty host. If `host` is omitted, it derives the hostname from the first URL. Posts `{ host, key, keyLocation?, urlList }` to `https://api.indexnow.org/indexnow`. Returns the success message as plain text. `siteUrl` and `engine` are ignored. |
| `remove` | Requires `siteUrl`. Sequentially publishes a `URL_DELETED` notification to Google for each URL. Ignores `engine` and always uses the Google Indexing API. Returns an array of per-URL results. |

Output details:

- **Google single URL (standard):** `{ google: { url, type: "URL_UPDATED", notifyTime } }`.
- **Google multiple URLs (standard):** `{ google: [{ url, result? }, { url, error? }] }`; one failed URL does not prevent the other notifications from running.
- **Bing:** returns its success message string under the `bing` key (single or batch).
- **Remove:** returns an array of `{ url, type: "URL_DELETED", notifyTime }`.
- **IndexNow:** returns a plain text message such as `Successfully submitted 2 URLs to IndexNow for host example.com`.

<Warning>
  IndexNow requires a valid key. Although the handler defaults `key` to an empty string, search engines reject requests without a valid key. Host the key at `keyLocation` or at the location expected by the engines.
</Warning>

### Examples

Single URL through Google (default engine):

```json
{
  "siteUrl": "https://example.com/",
  "urls": ["https://example.com/jobs/123"],
  "method": "standard"
}
```

Batch submission to both engines:

```json
{
  "siteUrl": "https://example.com/",
  "urls": [
    "https://example.com/jobs/123",
    "https://example.com/events/456"
  ],
  "method": "standard",
  "engine": "all"
}
```

IndexNow submission:

```json
{
  "method": "index_now",
  "urls": [
    "https://example.com/jobs/123",
    "https://example.com/events/456"
  ],
  "host": "example.com",
  "key": "your-indexnow-key",
  "keyLocation": "https://example.com/your-indexnow-key.txt"
}
```

Remove URLs from Google:

```json
{
  "siteUrl": "https://example.com/",
  "urls": ["https://example.com/jobs/expired"],
  "method": "remove"
}
```

## `indexing_status`

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `siteUrl` | string | Required | Property URL used to resolve the account |
| `url` | string | Required for `type: "status"` | URL whose notification status is checked |
| `type` | `"status" \| "quota"` | `"status"` | Operation to run |
| `engine` | enum | Optional | Accepted by the schema but not used by the handler |

### Types

- **`type: "status"`** requires `url` and calls the Google Indexing API URL notification metadata endpoint. Returns `{ url, latestUpdate?, latestRemove? }`, where each entry includes the notification metadata returned by Google (URL, notification type, and notify time). This uses the Google indexing scope.
- **`type: "quota"`** ignores `engine` and always calls Bing's URL submission quota endpoint for the resolved `siteUrl`. Returns `{ DailyQuota, MonthlyQuota }`. This uses the Bing API key and does not require the Google indexing scope.

```json
{
  "siteUrl": "https://example.com/",
  "url": "https://example.com/jobs/123",
  "type": "status"
}
```

```json
{
  "siteUrl": "https://example.com/",
  "type": "quota"
}
```

Example status response:

```json
{
  "url": "https://example.com/jobs/123",
  "latestUpdate": {
    "url": "https://example.com/jobs/123",
    "type": "URL_UPDATED",
    "notifyTime": "2026-12-18T10:00:00Z"
  }
}
```

Example quota response:

```json
{
  "DailyQuota": 100,
  "MonthlyQuota": 2500
}
```

## Scope errors and re-authorization

When a Google indexing call fails because the grant lacks the required scope, the server returns a structured error identifying the missing capability and scope with a `resolution` field. When invoked through the CLI, it offers inline re-authorization and retries the call once after consent.

<Note>
  See [Troubleshooting](/getting-started/troubleshooting) for insufficient-scope symptoms and [Authentication](/getting-started/authentication#write-capabilities) for how optional write capabilities are granted.
</Note>

## Example prompts

> "Submit my new job posting URL to Google's Indexing API and to Bing."

> "Use IndexNow to notify search engines about these three updated event pages."

> "Check whether my URL notification was received by Google."

> "How many Bing URL submissions remain today?"

## Legacy names

Legacy indexing names such as `indexing_submit_url`, `indexing_batch_submit`, `indexing_remove_url`, `bing_url_submit`, `bing_url_submit_batch`, `bing_index_now`, and `bing_url_submission_quota` route through the compatibility fallback router for unregistered names. `indexing_status` is a registered current tool. See [Backward Compatibility](/concepts/backward-compatibility) for the full mapping.

## Related pages

- [Sites & Sitemaps](/tools/sites-and-sitemaps) — submit XML sitemaps and manage properties.
- [Inspection & Performance](/tools/inspection) — verify whether URLs are indexed and measure page speed.
- [Bing Webmaster Tools](/tools/bing) — Bing URL submission and API key setup.
- [Authentication](/getting-started/authentication) — Google write scopes and Bing credentials.
- [Troubleshooting](/getting-started/troubleshooting) — insufficient-scope and IndexNow errors.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy tool routing.
