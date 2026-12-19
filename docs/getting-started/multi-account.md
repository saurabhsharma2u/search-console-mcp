---
title: "Multi-Account Support"
description: "Connect multiple Google Search Console, Bing, GA4, and AdSense accounts and let Search Console MCP resolve the right account for each property automatically."
---

Search Console MCP supports as many Google, Bing, GA4, and AdSense accounts as you need. When a tool receives a `siteUrl`, the server matches it to a configured account and uses that account's credential — you do not need to pass an account ID for most tools.

## Common multi-account setups

- A personal Google account for a blog and a work Google account for company properties.
- Separate GA4 service accounts per client or property.
- Multiple Bing API keys for different organizations.
- Several AdSense publisher accounts under one or more Google logins.
- A Search Console service account for automation alongside a personal OAuth login for interactive work.

## Connecting accounts

Run setup once per account:

```bash
npx search-console-mcp setup
```

Choose the platform, complete authorization, and give the account a clear alias. Run setup again for each additional account. Existing credentials are updated in place when they match:

- Google OAuth accounts match by alias.
- Bing accounts match by API key.
- GA4 accounts match by property ID.
- AdSense accounts match by publisher ID.

## How account resolution works

When a tool is called with a `siteUrl`, the server:

1. **Normalizes the property** — handles URL-prefix properties (`https://example.com/`), domain properties (`sc-domain:example.com`), and path-scoped properties without guessing silently.
2. **Matches the account** whose verified properties or `websites` allowlist include the target, preferring an exact property match.
3. **Uses the account's credential** for the API call.

Accounts with an empty `websites` list are unrestricted and can act as a catch-all for properties their credential can access.

<Note>
  Resolution is path-aware. Accounts that contain locale subfolders, the root property, and a `sc-domain:` property for the same hostname are distinguished by property type and path. Bare-domain requests resolve deterministically, preferring the domain property then the root URL-prefix property. If a request matches multiple equally valid properties and cannot be resolved safely, the server returns an error listing the matching properties instead of guessing.
</Note>

## Restricting which properties an account serves

During setup you can pick a subset of discovered sites. You can also add or remove boundaries later:

```bash
# Restrict an account
npx search-console-mcp accounts add-site --account=client-a@agency.com --site=https://client-a.com/

# Remove one boundary from whichever account contains it
npx search-console-mcp accounts remove --site=https://client-a.com/
```

`websites` is a local allowlist; it does not change permissions in Search Console or Bing Webmaster Tools. See [Managing Accounts](/getting-started/accounts).

## Explicit account selection

Most tools choose the account automatically. Tools that accept an explicit `accountId` are useful when you want to target a configuration directly:

- `adsense_accounts`, `adsense_report`, and `adsense_payments_alerts` accept `accountId` (the configured profile ID such as `adsense_...`, not a publisher resource name).
- `accounts_manage` accepts `accountId` for `add_site` and `remove`.

In CLI commands that support an explicit account, you can pass either the ID or a case-insensitive alias. For example, `accounts add-site --account=client-a@agency.com` resolves the alias.

## Legacy credentials and migration

If you previously stored credentials in older files or environment variables, the server detects and migrates them into the unified config at load time:

- `~/.search-console-mcp-tokens.enc`
- `~/.search-console-mcp-tokens.json`
- `GOOGLE_APPLICATION_CREDENTIALS` or `GOOGLE_CLIENT_EMAIL` + `GOOGLE_PRIVATE_KEY`
- `BING_API_KEY`

Migrated entries may have generic aliases such as `OAuth Account (tokens.json)`. You can rename them and add site boundaries by re-running setup for the relevant platform. Many legacy tool names are also still routed through the compatibility layer; see [Backward Compatibility](/concepts/backward-compatibility) for which ones.

## Related pages

- [Authentication](/getting-started/authentication) — platform-specific credential setup.
- [Managing Accounts](/getting-started/accounts) — CLI and MCP account operations.
- [Troubleshooting](/getting-started/troubleshooting) — resolve ambiguous properties or zero-result queries.
