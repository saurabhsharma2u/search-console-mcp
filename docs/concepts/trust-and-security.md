---
title: "Trust and Security"
description: "Search Console MCP's security model: local-only execution, encrypted credential storage, read-only default scopes, optional write grants, transport hardening, outbound endpoints, and how to revoke access."
---

Search Console data reveals which keywords a business depends on, and AdSense data reveals revenue. Search Console MCP is designed to run **locally**, use **least-privilege scopes**, and avoid any project-operated backend that could see your data.

## Local-first architecture

- The server runs as a child process on your machine, launched by your MCP client.
- API calls go directly from your machine to Google and Microsoft endpoints using your credentials.
- There is no developer-operated proxy, telemetry service, or user-data database.
- Search data is held in memory for the current request (plus short-lived analytics caches) and is not uploaded anywhere by the server.

## Credential storage

| Data | Storage |
| --- | --- |
| OAuth token sets (refresh token, access token, expiry, granted scope string) | OS keychain when available (macOS Keychain, Windows Credential Manager, Linux Secret Service) |
| Account configuration and non-OAuth secrets (e.g., Bing API key, service account path, AdSense publisher ID) | `~/.search-console-mcp-config.enc`, encrypted with AES-256-GCM, file mode `0600` |
| Encryption key | Derived with `scrypt` from the machine ID and user environment; not stored alongside the config |
| PageSpeed API key | Written by `setup --engine=pagespeed` to `.env` in the current directory with mode `0600` |

Because the config encryption key is tied to the machine, the encrypted config file cannot be copied to another machine and decrypted. For AdSense on headless servers, use the explicit `adsense-export` / `adsense-import` flow instead of copying files.

The service account key files referenced by accounts remain on disk at the path you provided. The server only stores the path and checks that the file is readable, reporting `keyFileMissing` if it disappears.

## Least-privilege permissions

Search Console MCP defaults to **read-only** access:

| Scope / credential | When requested |
| --- | --- |
| `webmasters.readonly` | Always for Google Search Console |
| `userinfo.email` | Always for Google OAuth identity |
| `https://www.googleapis.com/auth/webmasters` | Only if you select **Sitemap & site management** during setup |
| `https://www.googleapis.com/auth/indexing` | Only if you select **URL indexing** during setup |
| `analytics.readonly` | GA4 service account (configured for reporting) |
| `adsense.readonly` | AdSense OAuth setup |
| Bing API key | Bing setup or `BING_API_KEY` |

The OAuth data grant is read-only by default. For Google OAuth accounts the server requests `webmasters.readonly` and `userinfo.email`; the two Google write capabilities are independent and only requested when selected. A missing scope surfaces as a structured error naming the capability and required scope, with a remediation path (inline CLI reauthorization or re-running setup). Google service accounts are treated as capable of all configured capabilities; their actual access is governed by the permission level granted to the service account email in Search Console (Restricted for read-only, Full for writes).

## Removing credentials

- **CLI account removal** purges stored OAuth tokens from the keychain/secure storage before deleting the account entry:
  ```bash
  npx search-console-mcp accounts remove --account=<alias_or_id>
  ```
- **`logout`** deletes stored OAuth tokens and removes a specific Google account from local configuration. An account email, alias, or ID is required:
  ```bash
  npx search-console-mcp logout user@example.com
  ```
- **Revoke on Google's side** at [myaccount.google.com/permissions](https://myaccount.google.com/permissions). Revocation invalidates stored refresh tokens immediately.
- **Remove a site boundary** without deleting the account:
  ```bash
  npx search-console-mcp accounts remove --site=https://example.com/
  ```

## Transport security

### stdio (recommended)

The default transport is standard input/output. Only the process your MCP client launches can communicate with it; no network port is opened.

### SSE (deprecated)

SSE mode (`--transport=sse` or the `serve` command) is **deprecated and scheduled for removal**. It includes:

- Default bind address `127.0.0.1` rather than all interfaces.
- Mandatory bearer token authentication. Provide `--token=` or `MCP_HTTP_TOKEN`; if neither is set, a random token is generated per process and printed to stderr.
- Host header validation to mitigate DNS rebinding when bound to loopback. No wildcard CORS; restrict browser origins with `MCP_HTTP_ALLOWED_ORIGINS` (comma-separated list) if needed.
- `--host=` and `--token=` reject empty values instead of silently accepting them.

Do not expose SSE publicly. Use stdio for all new integrations.

## Outbound requests the server can make

| Destination | When |
| --- | --- |
| `*.googleapis.com` | Google Search Console, Indexing API, PageSpeed Insights, GA4, AdSense, OAuth token endpoints |
| Bing Webmaster Tools API (`ssl.bing.com` / Microsoft endpoints) | Any Bing tool |
| `api.indexnow.org` | `indexing_submit` with `method: "index_now"` (posts host, key, key location, and URL list) |
| `registry.npmjs.org` | Version check for the update notice, at most once per 24 hours with a 1.5-second timeout; cached in `~/.search-console-mcp-update-cache.json` |
| The URL passed to `schema_validate` | Fetches the target webpage's HTML with the `Mozilla/5.0 (compatible; SearchConsoleMCP/2.0)` user agent to extract JSON-LD |
| The URL passed to `pagespeed_analyze` | Sent to Google PageSpeed Insights, which fetches the page |

No analytics or usage telemetry is sent anywhere.

## Data sent to third parties

The server only sends data necessary to fulfill a tool call. For example:

- Search Console analytics dimensions and filters are sent to Google to run the query.
- `indexing_submit` sends the URLs you specify to Google's Indexing API, Bing URL submission, or IndexNow.
- `seo_keywords_research` sends seed keywords to Bing when Bing keyword research is selected.
- `adsense-export` prints a refresh token to the console for transfer; treat that output like a password.

## Supply chain and update safety

- The server checks npm for a newer version, but updates run only when you approve an interactive prompt or execute `npx search-console-mcp update`. The update command uses your detected package manager (`npm`, `pnpm`, `bun`, or `yarn`) to install the latest published package globally.
- Because the package requests OAuth scopes at runtime, review the permissions in the consent screen before approving.

## Reporting a vulnerability

Please report security issues privately to [saurabhsharma2u@gmail.com](mailto:saurabhsharma2u@gmail.com) rather than opening a public issue. Include reproduction steps and affected versions.

## Related pages

- [Authentication](/getting-started/authentication) — scopes, OAuth, service accounts, and headless transfer.
- [Privacy Policy](/privacy-policy)
- [Terms of Service](/terms-of-service)
- [Security Overview](/security)
