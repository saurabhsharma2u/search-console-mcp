---
title: "Authentication"
description: "Connect Google Search Console, Bing Webmaster Tools, Google Analytics 4, Google AdSense, and PageSpeed Insights. Covers OAuth, service accounts, API keys, optional write scopes, and headless servers."
---

Search Console MCP supports one credential type per platform: **OAuth 2.0** for Google Search Console and AdSense, a **service account** for Google Analytics 4, an **API key** for Bing Webmaster Tools, and an optional API key for PageSpeed Insights. Google Search Console also supports service accounts for server environments.

Before you start, choose the platform you want to connect and run its setup flow:

```bash
npx search-console-mcp setup --engine=google    # Google Search Console
npx search-console-mcp setup --engine=bing      # Bing Webmaster Tools
npx search-console-mcp setup --engine=ga4       # Google Analytics 4
npx search-console-mcp setup --engine=adsense   # Google AdSense
npx search-console-mcp setup --engine=pagespeed # PageSpeed Insights API key
```

Running `npx search-console-mcp setup` with no flag opens an interactive menu for all five integrations. You can run setup repeatedly to add more accounts.

## Credential storage

Regardless of platform, credentials are stored locally and are never sent to a developer-operated server:

- **OAuth tokens** are kept in your OS keychain when available (macOS Keychain, Windows Credential Manager, Linux Secret Service).
- **Account configuration** is saved to `~/.search-console-mcp-config.enc` with `0600` permissions, encrypted using AES-256-GCM. The encryption key is derived with `scrypt` from your machine ID and user identifier, so the file cannot be decrypted on a different machine.
- **Legacy credentials** from older versions are detected and migrated automatically: `~/.search-console-mcp-tokens.enc`, `~/.search-console-mcp-tokens.json`, `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_CLIENT_EMAIL` + `GOOGLE_PRIVATE_KEY`, and `BING_API_KEY`.

## Google Search Console

### Option A: OAuth 2.0 desktop flow (recommended)

```bash
npx search-console-mcp setup --engine=google
```

1. A local callback server starts and your browser opens the Google consent screen. On a headless machine with no browser, the CLI prints the authorization URL and SSH port-forward instructions instead.
2. Approve the scopes. The default grant is **read-only**:
   - `https://www.googleapis.com/auth/webmasters.readonly` — search analytics, URL inspection, sitemap listing, site listing.
   - `https://www.googleapis.com/auth/userinfo.email` — identifies the Google account email.
3. The CLI fetches your verified Search Console properties and lets you select which sites this account may access. Leave the selection empty to authorize **all sites**.
4. Enter an alias (defaults to your email). The account is saved and tokens are stored in your OS keychain.

### Write capabilities

Write access is opt-in and granular. During OAuth setup, the wizard asks which write capabilities you want. Select none to stay read-only.

| Capability | Google scope | Grants |
| --- | --- | --- |
| Sitemap & site management | `https://www.googleapis.com/auth/webmasters` | `sitemaps_submit`, `sitemaps_delete`, and `sites_manage` add/delete |
| URL indexing | `https://www.googleapis.com/auth/indexing` | `indexing_submit` and `indexing_status` with `type: "status"` through the Google Indexing API |

`accounts_manage` only edits the local account allowlist and does not use a Google scope. The two write capabilities are independent; selecting one does not grant the other. If a write tool is called without the required scope, the server returns a structured `MissingScopeError` with the missing capability and scope. When you run the tool through the CLI, the CLI offers an inline re-authorization flow and retries once after consent.

<Warning>
  Google's Indexing API is officially supported for pages with **JobPosting** or **BroadcastEvent** structured data. Submissions for other content types may be ignored by Google. For ordinary pages, prefer sitemaps and internal linking.
</Warning>

### Option B: Service account (advanced / headless)

Use a service account for unattended servers or CI where interactive browser consent is not possible.

1. In the [Google Cloud Console](https://console.cloud.google.com/), enable the **Google Search Console API** and create a service account.
2. Create a JSON key for the service account and keep it secure.
3. In [Google Search Console](https://search.google.com/search-console), open **Settings → Users and permissions → Add user**, enter the service account email, and choose **Full** (for write operations) or **Restricted** (read-only) access.
4. Configure credentials using either method:
   - **Saved locally:** run `npx search-console-mcp setup --engine=google`, choose the service account option, and enter the JSON key path.
   - **Environment variable:** set `GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json`, or set both `GOOGLE_CLIENT_EMAIL` and `GOOGLE_PRIVATE_KEY`.
5. Verify with `npx search-console-mcp setup --status` or `npx search-console-mcp diagnostics`.

Service account keys are referenced, not duplicated. If the JSON file is moved or deleted, setup status marks the account with `keyFileMissing: true` and the setup menu shows **key file missing**. Re-run `setup --engine=google` to provide the key again.

### Logging out

`logout` requires an account email, alias, or account ID. It deletes the stored OAuth tokens and removes the local account entry.

```bash
# Find the account ID or alias
npx search-console-mcp accounts list

# Log out a specific Google account by email, alias, or account ID
npx search-console-mcp logout user@example.com
```

To revoke the grant on Google's side as well, remove access at [myaccount.google.com/permissions](https://myaccount.google.com/permissions).

## Bing Webmaster Tools

Bing uses an API key rather than OAuth.

1. Open [Bing Webmaster Tools API settings](https://www.bing.com/webmasters/settings/api) and generate or copy your API key.
2. Run `npx search-console-mcp setup --engine=bing` and paste the key. The wizard verifies the key, fetches your Bing sites, and lets you restrict the account to selected sites (empty selection means all sites).
3. Alternatively, set the `BING_API_KEY` environment variable in your MCP client configuration. The server detects it as a legacy-style account automatically.

Bing accounts are used by `analytics_query`, `sitemaps_list`, `compare_engines`, `site_health_check`, `indexing_submit` (Bing URL submission and IndexNow), `indexing_status` (`type: "quota"`), and the Bing branch of `seo_audit` and `seo_keywords_research`.

## Google Analytics 4

GA4 integration uses a service account. The OAuth flow is disabled while the shared OAuth client is not verified for the `analytics.readonly` scope.

1. Run `npx search-console-mcp setup --engine=ga4`.
2. If a Search Console service account key is already configured, setup offers to reuse it; otherwise provide a service account JSON key.
3. Add the service account email to your GA4 property under **Admin → Property access management** with at least the **Viewer** role.
4. Select the property from the discovered list, or enter its numeric property ID manually. Setup validates access with a one-row query before saving.

The service account is granted `https://www.googleapis.com/auth/analytics.readonly`.

## Google AdSense

AdSense accepts **user-authorized OAuth 2.0 only**; service accounts are not supported by the AdSense Management API.

1. Run `npx search-console-mcp setup --engine=adsense`.
2. Approve the read-only scope `https://www.googleapis.com/auth/adsense.readonly` (plus `userinfo.email`).
3. If your Google account has multiple publisher accounts, choose one. Setup validates the selection with a one-row earnings query.
4. The alias defaults to `<email>-adsense`. The publisher account is stored as `accounts/pub-...`.

### Headless AdSense deployment

AdSense OAuth grants cannot simply be copied between machines because the config file is machine-encrypted. Transfer the refresh token explicitly:

```bash
# 1. On a machine with a browser (after setup --engine=adsense)
npx search-console-mcp adsense-export

# Optional: choose an account by ID or alias
npx search-console-mcp adsense-export --account=<id_or_alias>

# 2. On the headless server, run the printed command
npx search-console-mcp adsense-import \
  --token='<refresh_token>' \
  --publisher-id='accounts/pub-...'

# Optional alias for the imported account
npx search-console-mcp adsense-import --token='...' --publisher-id='...' --alias='prod-adsense'
```

`adsense-import` validates the token with Google, detects or verifies the publisher account, stores the token encrypted locally, and refreshes it automatically. Treat the refresh token like a password; it grants read-only AdSense access until revoked in your Google Account's third-party access settings.

## PageSpeed Insights

PageSpeed tools work without configuration on Google's free tier (roughly 100 queries per day). For higher volume, create an API key in the [Google Cloud Console credentials page](https://console.cloud.google.com/apis/credentials) and enable the **PageSpeed Insights API**.

| Setup | Approximate daily quota |
| --- | --- |
| No API key | ~100 queries/day |
| With `PAGESPEED_API_KEY` | 25,000 queries/day |

Configure the key with either method:

- Run `npx search-console-mcp setup --engine=pagespeed`. The wizard writes `PAGESPEED_API_KEY` to `.env` in the current working directory with `0600` permissions and sets it for the current process.
- Set `PAGESPEED_API_KEY` in the `env` block of your MCP client configuration. This is required when your client launches the server from a different working directory.

When the free tier is rate-limited, `pagespeed_analyze` returns an actionable error recommending `PAGESPEED_API_KEY`.

## Environment variables reference

| Variable | Platform | Purpose |
| --- | --- | --- |
| `GOOGLE_APPLICATION_CREDENTIALS` | GSC / GA4 | Path to a service account JSON key |
| `GOOGLE_CLIENT_EMAIL` + `GOOGLE_PRIVATE_KEY` | GSC | Service account credentials via JWT fields |
| `BING_API_KEY` | Bing | Bing Webmaster Tools API key |
| `PAGESPEED_API_KEY` | PageSpeed | Optional API key for the 25,000/day quota |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth | Optional override for the bundled OAuth client (must match on both machines when using `adsense-export`/`adsense-import`) |
| `MCP_HTTP_TOKEN` | SSE | Bearer token for deprecated SSE transport |
| `MCP_HTTP_HOST` | SSE | Bind host for SSE (default `127.0.0.1`) |
| `MCP_HTTP_ALLOWED_ORIGINS` | SSE | Comma-separated allowed origins |

## Next steps

- [Managing Accounts](/getting-started/accounts) — restrict, list, and remove accounts.
- [Multi-Account Support](/getting-started/multi-account) — let the server resolve the right account per property.
- [Troubleshooting](/getting-started/troubleshooting) — fix scope errors, missing key files, and empty results.
