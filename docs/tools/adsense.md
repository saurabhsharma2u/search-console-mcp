---
title: "Google AdSense"
description: "Connect Google AdSense to query earnings, ad performance, payments, and policy alerts alongside your search data."
---

The Google AdSense integration gives your agent read-only access to earnings, dimensions, payments, and account alerts so it can correlate monetization with search performance.

| Tool | Purpose |
| --- | --- |
| `adsense_accounts` | List configured AdSense profiles or discover publisher accounts accessible to the authorized Google user |
| `adsense_report` | Earnings and performance report with dimensions, metrics, sorting, and row limits |
| `adsense_payments_alerts` | Outstanding payments and active account alerts |

## Setup and authentication

AdSense uses **user-authorized OAuth 2.0 only**. The AdSense Management API does not support service accounts. Setup requests the read-only scope `https://www.googleapis.com/auth/adsense.readonly` plus `userinfo.email`.

```bash
npx search-console-mcp setup --engine=adsense
```

Setup lists the publisher accounts available to the Google user, lets you select one, and validates access with a one-row `ESTIMATED_EARNINGS` report query before saving. The default account alias is `<email>-adsense`. The selected publisher ID is stored in the local profile as `accounts/pub-...`.

<Note>
  `accountId` in these tools is the local profile ID (for example `adsense_1712345678901`), not the publisher resource name `accounts/pub-...`. When more than one AdSense profile is configured, pass `accountId` to reports and payments/alerts calls.
</Note>

### Headless deployment

The local config file is encrypted per machine, so credentials cannot simply be copied to a server. Move the OAuth grant with the export/import pair:

```bash
# On a machine with a browser (after setup)
npx search-console-mcp adsense-export
# Optional: choose a specific profile
npx search-console-mcp adsense-export --account=<id_or_alias>

# On the server
npx search-console-mcp adsense-import \
  --token='...' \
  --publisher-id='accounts/pub-...' \
  --alias='optional-alias'
```

`adsense-export` prints the refresh token, publisher ID, and a ready-to-run import command. `adsense-import` validates the token live, auto-detects the publisher ID when omitted (in non-interactive shells it errors if multiple publishers are found), verifies report access with a one-row query, and stores the token encrypted.

<Warning>
  Treat the AdSense refresh token like a password: it grants read-only AdSense access until revoked in your Google Account. If you override `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET`, set the same values on both machines.
</Warning>

## `adsense_accounts`

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `accountId` | string | Optional | Local configured profile ID to filter or resolve against |
| `mode` | `"configured" \| "discover"` | `"configured"` | `discover` lists every publisher account the authorized user can access |

- **`configured`** returns an array of configured AdSense profiles with `id`, `alias`, `publisherId`, and `siteUrl` (same value as `publisherId`).
- **`discover`** calls the AdSense `accounts.list` API through the configured OAuth client and returns an array with `name` (for example `accounts/pub-...`), `publisherId`, `displayName`, `state`, `timeZone`, and `premium`.

<Note>
  Discovery still requires a configured AdSense profile (or an `accountId` that resolves to one) to supply the OAuth client. It is not usable with no AdSense profile configured. If multiple profiles are configured, pass `accountId` here as well.
</Note>

```json
{ "mode": "configured" }
```

## `adsense_report`

### Parameters

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `accountId` | string | Optional | Local profile ID; required when multiple AdSense profiles are configured |
| `dateRange` | enum | `"LAST_7_DAYS"` | `TODAY`, `YESTERDAY`, `THIS_WEEK`, `LAST_WEEK`, `THIS_MONTH`, `LAST_MONTH`, `LAST_7_DAYS`, or `LAST_30_DAYS` |
| `startDate` / `endDate` | `YYYY-MM-DD` | None | Custom dates; both are required when either is supplied, and they override `dateRange` |
| `dimensions` | string array | None | See dimension values below |
| `metrics` | string array | `ESTIMATED_EARNINGS`, `PAGE_VIEWS`, `IMPRESSIONS`, `CLICKS`, `PAGE_VIEWS_RPM` | See metric values below |
| `rowLimit` | number | `100` | Clamped to a maximum of `200` |
| `orderBy` | string | None | `+METRIC` ascending or `-METRIC` descending, for example `-ESTIMATED_EARNINGS`; use a metric included in the report |

**Dimensions:** `DATE`, `WEEK`, `MONTH`, `DOMAIN_NAME`, `COUNTRY_NAME`, `PLATFORM_TYPE_NAME`, `AD_UNIT_ID`, `AD_UNIT_NAME`, `CUSTOM_CHANNEL_ID`, `CUSTOM_CHANNEL_NAME`, `PRODUCT_NAME`, `PRODUCT_CODE`, `URL_CHANNEL_ID`.

**Metrics:** `ESTIMATED_EARNINGS`, `PAGE_VIEWS`, `IMPRESSIONS`, `CLICKS`, `PAGE_VIEWS_CTR`, `PAGE_VIEWS_RPM`, `IMPRESSIONS_CTR`, `IMPRESSIONS_RPM`.

Custom dates are parsed as `YYYY-MM-DD` components and checked for a year plus month `1–12` and day `1–31` (not full calendar validation). When custom dates are used, the request is sent as `dateRange: "CUSTOM"` and the returned `dateRange` is `"CUSTOM"` with normalized `startDate` and `endDate` included.

### Output

```json
{
  "publisherId": "accounts/pub-0000000000000000",
  "dateRange": "LAST_7_DAYS",
  "headers": ["DATE", "ESTIMATED_EARNINGS", "PAGE_VIEWS"],
  "rows": [
    ["2026-12-10", "12.34", "4200"],
    ["2026-12-11", "15.67", "5100"]
  ],
  "totals": ["27.01", "9300"],
  "averages": ["13.50", "4650"]
}
```

`rows` are arrays of cell values aligned to `headers`. `totals` and `averages` are included when Google returns them. `startDate` and `endDate` are present only for custom date ranges.

```json
{
  "accountId": "adsense_1712345678901",
  "dateRange": "LAST_30_DAYS",
  "dimensions": ["DATE"],
  "metrics": ["ESTIMATED_EARNINGS", "PAGE_VIEWS", "IMPRESSIONS", "CLICKS", "PAGE_VIEWS_RPM"],
  "orderBy": "-ESTIMATED_EARNINGS",
  "rowLimit": 30
}
```

```json
{
  "dateRange": "THIS_MONTH",
  "dimensions": ["COUNTRY_NAME"],
  "metrics": ["ESTIMATED_EARNINGS", "IMPRESSIONS", "PAGE_VIEWS_RPM"],
  "orderBy": "-ESTIMATED_EARNINGS",
  "rowLimit": 50
}
```

## `adsense_payments_alerts`

Takes an optional `accountId` and fetches payments and alerts in parallel for the resolved account.

```json
{
  "payments": [
    { "id": "accounts/pub-0000000000000000/payments/payment-1", "date": "2026-11-30", "amount": "123.45" }
  ],
  "alerts": [
    { "id": "accounts/pub-0000000000000000/alerts/alert-1", "type": "POLICY_VIOLATION", "severity": "WARNING", "message": "..." }
  ]
}
```

- `payments` items include `id`, optional `date`, and `amount`.
- `alerts` items include `id`, `type`, `severity`, and `message`.

```json
{}
```

Use this tool to check recorded payments and active policy or payment-hold alerts before investigating earnings changes.

## MCP resources

| Resource | Returns |
| --- | --- |
| `seo://adsense/accounts` | `{ count, accounts: [{ id, alias, publisherId }] }` for configured profiles |
| `seo://adsense/payments` | Live payments and alerts for every configured AdSense account, keyed by local account ID; per-account failures appear as `{ error }` under that key |

If no AdSense account is configured, the payments resource returns an error payload.

## Built-in prompts

| Prompt | Default `date_range` | Focus |
| --- | --- | --- |
| `adsense_earnings_review` | `"last 28 days"` | Daily earnings trend, top domains, payments, and alerts |
| `adsense_monetization_audit` | `"last 30 days"` | Ad unit, platform, and country monetization efficiency |

See [Built-in Prompts](/prompts/built-in) for the full prompt catalog.

## Example prompts

> "How much did I earn from AdSense in the last 30 days, and which day was best?"

> "Break down my AdSense earnings by country for this month. Where are my RPM gaps largest?"

> "List any active AdSense policy alerts or pending payments."

> "Which ad units have high impressions but low CTR or low page RPM?"

## Related pages

- [Analytics Tools](/tools/analytics) — combine AdSense revenue with search and GA4 data.
- [GA4 Setup](/tools/ga4) — connect on-site behavior and conversion data.
- [Authentication](/getting-started/authentication) — scope details and credential storage.
- [Accounts](/getting-started/accounts) — account profiles and CLI management.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy tool names and routing.
- [Troubleshooting](/getting-started/troubleshooting) — AdSense and authentication issues.
