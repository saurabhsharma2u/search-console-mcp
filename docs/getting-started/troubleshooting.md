---
title: "Troubleshooting"
description: "Fix common Search Console MCP problems: missing accounts, empty query results, insufficient scope errors, missing service account key files, rate limits, GA4 warnings, AdSense setup, and Bing quota issues."
---

Most setup and query problems fall into one of five categories: missing or stale credentials, an allowlist or property mismatch, a missing optional write scope, platform rate limits, or a tool returning an empty result set because of its thresholds. Start with diagnostics, then use the sections below.

## First step: run diagnostics

In your agent, call the `diagnostics` tool. In a terminal, run:

```bash
npx search-console-mcp diagnostics
```

Diagnostics checks every configured account with the lightest read call available and reports `status: "ok"` or `"error"` per account:

| Engine | Check performed |
| --- | --- |
| `google` | Lists Search Console sites and counts accessible sites |
| `bing` | Lists Bing sites |
| `ga4` | Runs a one-row active-users report for today |
| `adsense` | Runs a one-row earnings report for the last 7 days |
| `pagespeed` | Confirms `PAGESPEED_API_KEY` is set (environment only) |

Also inspect machine-readable config status:

```bash
npx search-console-mcp setup --status
```

If `accounts` is empty, no credentials are loaded. See [Authentication](/getting-started/authentication) and [Managing Accounts](/getting-started/accounts).

## The agent reports no tools or cannot find `search-console-mcp`

- Confirm your client starts the server with `npx -y search-console-mcp` (or the global binary `search-console-mcp`).
- Check that Node.js 20.18.1 or newer is installed and on the same `PATH` the client uses.
- Restart the client after editing its MCP configuration.
- Test the server manually with `npx search-console-mcp run --help`.

## Queries return empty results or zero rows

### Wrong property or ambiguous `siteUrl`

Search Console properties are exact strings. `https://example.com/` (URL-prefix property, note the trailing slash), `https://example.com/blog/`, and `sc-domain:example.com` (domain property) are different properties. Use `sites_list` to see the exact property URLs your accounts can access.

If multiple properties on the same host are equally valid and resolution is ambiguous, the server returns an error listing the matching properties instead of guessing. Pass the exact property string.

### Bing data is not in the response

- Check whether the tool call set `engine: "google"`. Several tools default to `engine: "google"` or `"all"` differently:
  - `indexing_submit` defaults to `engine: "google"`.
  - `seo_keywords_research` defaults to `engine: "google"`.
  - `genai_query_insights` and most analytics tools default to `"all"`.
- `analytics_query` with `scope: "generativeAi"` always skips Bing because Bing has no equivalent API.
- `site_health_check` with `level: "crawl_issues"` returns Bing crawl data only when `siteUrl` is provided.

### Thresholds filtered everything out

Intelligence tools apply explicit defaults. If results are empty, relax the threshold or widen the date range:

| Tool | Default filter that can hide results |
| --- | --- |
| `seo_audit` `striking_distance` | Position 8–15 |
| `seo_audit` `quick_wins` | Google: position 11–20 with at least 100 impressions; Bing: low-hanging fruit (position 5–20, default minimum 10 impressions) |
| `seo_audit` `low_hanging_fruit` | Position 5–20, default minimum 100 impressions on Google / 10 on Bing |
| `seo_audit` `low_ctr` | Position ≤ 10, minimum impressions threshold (Google: strictly more than 500; Bing: at least 10), CTR below 60% of the position benchmark |
| `seo_audit` `lost_queries` | Previous clicks at least 5 and current clicks below 20% of previous |
| `seo_audit` `cannibalization` | At least 50 impressions per page-query row and two or more pages |
| `analytics_compare` `trends` / `drop_attribution` | At least 100 clicks in one period and ≥ 10% change |
| `analytics_query` | Default dimensions `["query"]`; default row limit 1,000 (max 25,000) |
| `compare_engines` | Default 28-day window ending today applies to both engines; widen `startDate`/`endDate` if either engine has no rows |

Also check the date range. Google Search Console data is delayed by roughly 3 days. Default Google analytics windows end three days ago; if you ask for `endDate` of today, the most recent days may be missing. GA4 and AdSense data can lag by a day or more as well.

### Account allowlist excludes the site

If an account has a `websites` allowlist, it only resolves sites in that list. Check with `npx search-console-mcp accounts list` and either pick the right account or widen the boundaries:

```bash
npx search-console-mcp accounts add-site --account=<alias_or_id> --site=https://example.com/
```

## Insufficient scope / missing write permission

Symptoms: `sitemaps_submit`, `sitemaps_delete`, `sites_manage`, or `indexing_submit` fails with a message about insufficient authentication scopes or permission.

The server requests read-only scopes by default. Write grants are separate:

- **Sitemap and site management** requires the `webmasters` scope.
- **URL indexing** requires the `indexing` scope.

To fix:

1. Re-run `npx search-console-mcp setup --engine=google` and select the write capability during the account setup flow.
2. Or, when using the CLI, run the failing tool again with `search-console-mcp run <tool> ...`; when the CLI receives the missing-scope error, it offers an inline re-authorization flow and retries once after consent.
3. For MCP clients, the tool error includes a `resolution` field explaining which capability and scope are missing. Complete the Google OAuth flow again with that scope selected.

If you use a service account, verify the service account was added as a Search Console user with **Full** permission for write operations.

## Service account key file is missing

`setup --status` shows `"keyFileMissing": true`, or the setup menu displays **⚠ &lt;integration&gt; · key file missing** (for example, **⚠ Google Search Console · key file missing**). The account's `serviceAccountPath` points to a file that was moved or deleted.

- Restore the JSON key at the expected path, or
- Re-run `npx search-console-mcp setup --engine=google` (or `--engine=ga4`) and provide the new key path.

The server reports an actionable `KEY_FILE_MISSING` error with a resolution command instead of a raw `ENOENT`.

## GA4 problems

### No GA4 properties found during setup

- Add the service account email as a user on the GA4 property: **Admin → Property access management → Add users**, role **Viewer** or higher.
- Confirm the service account has the `analytics.readonly` scope (setup configures this automatically).
- If property discovery fails, enter the numeric GA4 property ID manually when prompted.

### `analytics_advanced` returns warnings

- **`(not set)` warning:** the property has no Content Groups configured; content-performance rows all show `(not set)`.
- **"No ecommerce data found for this property":** `metricType: "ecommerce"` found zero revenue and zero items purchased for the period. Check GA4 ecommerce tracking or choose another date range.

### `ai_traffic` is empty

`metricType: "ai_traffic"` matches session sources against a fixed regex of AI assistant domains, including `chatgpt.com`, `chat.openai.com`, `perplexity.ai`, `claude.ai`, `gemini.google.com`, `copilot.microsoft.com`, `meta.ai`, `you.com`, `phind.com`, `deepseek.com`, `grok.com`, and `poe.com`. No rows means no sessions from those referrers in the selected period. This report measures **post-click referrals**, not impressions in AI Overviews. For Google's official AI visibility stats use `genai_query_insights` or `analytics_query` with `scope: "generativeAi"`.

## AdSense problems

- **Service account rejected:** AdSense tooling supports OAuth only. Run `setup --engine=adsense`.
- **No publisher accounts found:** ensure the Google account has an approved AdSense publisher account.
- **Headless server:** do not copy the encrypted config file between machines. Use `adsense-export` on a machine with a browser and `adsense-import --token=... --publisher-id=...` on the server. See [Authentication](/getting-started/authentication#google-adsense).
- **Custom report errors:** `startDate` and `endDate` must both be supplied as `YYYY-MM-DD` and override `dateRange`. `orderBy` must use `+METRIC` or `-METRIC` with a metric you requested. `rowLimit` is clamped to at most 200.
- **Account IDs:** `accountId` refers to the configured profile ID such as `adsense_1712345678901`, not a publisher resource name like `accounts/pub-...`.

## Bing and IndexNow problems

- **IndexNow returns 4xx:** verify `host` matches the URL hostname, `key` is the IndexNow key, and the key file is reachable at `keyLocation` (or the search engine's expected location). `indexing_submit` with `method: "index_now"` posts to `https://api.indexnow.org/indexnow`.
- **Bing URL submission quota:** `indexing_status` with `type: "quota"` returns the remaining daily Bing URL submission quota for a site.
- **Bing URL submission requires site verification:** `siteUrl` must be a verified site in the Bing account. Use `sites_list` with `engine: "bing"` to confirm the exact URL.

## PageSpeed rate limits

Without `PAGESPEED_API_KEY`, the free PageSpeed quota is roughly 100 queries per day. When Google returns 429 or 500 without a key, the tool returns a message explaining the limit and how to set `PAGESPEED_API_KEY` (25,000 queries/day). See [Authentication](/getting-started/authentication#pagespeed-insights).

## Tool schema or argument errors

- Validate the tool name with `npx search-console-mcp run --help` and inspect its fields with `npx search-console-mcp run <tool> --help`.
- Arrays in CLI `run` can be comma-separated (`--urls=https://a.com,https://b.com`) or JSON (`--urls='["https://a.com","https://b.com"]'`).
- Booleans accept `--flag=true` or `--no-flag`. Numbers are coerced from strings.
- Over MCP, check the parameter names in the tool reference. For example `sites_manage` requires `action` and `siteUrl`; `indexing_status` with `type: "status"` requires `url`.

## Version notices and updates

The server checks npm for a newer version once every 24 hours (cached in `~/.search-console-mcp-update-cache.json`) and appends a short system notice to MCP tool responses when an update is available. In interactive TTY sessions it prompts to update on startup. To update explicitly:

```bash
npx search-console-mcp update
```

The update command chooses the global install command matching how the package was launched (`npm`, `pnpm`, `bun`, or `yarn`). See [Updating](/cli/update).

## Legacy tool names

Older tool names such as `seo_quick_wins`, `bing_sites_health`, or `analytics_time_series` are routed through a compatibility layer when they are not registered under the current schema. See [Backward Compatibility](/concepts/backward-compatibility) for the mapping and limitations.

## Still stuck?

Open an issue at [github.com/saurabhsharma2u/search-console-mcp/issues](https://github.com/saurabhsharma2u/search-console-mcp/issues) with the output of `diagnostics` (redact credentials and account aliases if needed), your client name, and the tool call that failed.
