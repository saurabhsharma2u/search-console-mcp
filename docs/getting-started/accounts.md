---
title: "Managing Accounts"
description: "List, restrict, and remove Search Console, Bing, GA4, and AdSense accounts with the accounts CLI, setup flags, and the accounts_manage MCP tool."
---

Search Console MCP stores each credential as an account with an **ID**, an **alias**, an **engine**, and an optional list of allowed **websites**. You can manage accounts from the CLI, from the setup wizard, or through the `accounts_manage` MCP tool.

## View your accounts

```bash
npx search-console-mcp accounts list
```

The `account` command is an alias for `accounts`, and `sites` lists the same data. `accounts list` returns JSON rows with `site`, `account` (alias), `engine`, and `id`. If an account has no site allowlist, it shows `[All Sites Authorized]`.

Machine-readable integration status is available from:

```bash
npx search-console-mcp setup --status
```

This prints JSON with platform booleans (`google`, `bing`, `ga4`, `adsense`, `pagespeed`) and an `accounts` array containing `id`, `alias`, `engine`, `websites`, `ga4PropertyId`, `adsenseAccountId`, `serviceAccountPath`, and `keyFileMissing`.

You can also retrieve accounts over MCP:

```json
{ "action": "list" }
```

Call `accounts_manage` with `action: "list"`. It returns `id`, `alias`, `engine`, and `websites` for each configured account.

## Restrict an account to specific sites

By default, a connected account can access **all sites** returned by its credential. To limit it, select sites during setup or add a boundary later:

```bash
npx search-console-mcp accounts add-site \
  --account=marketing@company.com \
  --site=https://example.com/
```

- `--account` accepts an account ID or a case-insensitive alias.
- `--site` adds the value to that account's `websites` allowlist.
- Site boundaries are stored locally; they do not change permissions on the platform side.
- Nothing is sent to Google or Bing when you add a boundary.

The equivalent MCP call is:

```json
{
  "action": "add_site",
  "accountId": "google_1712345678901",
  "siteUrl": "https://example.com/"
}
```

Both `accountId` and `siteUrl` are required. Prefer the CLI when you need the account ID or alias resolved for you.

To remove a boundary, pass the exact stored site string:

```bash
npx search-console-mcp accounts remove --site=https://example.com/
```

The CLI searches accounts for that site value and removes it from the first account that contains it.

## Remove an account

Remove an entire credential by alias or ID:

```bash
npx search-console-mcp accounts remove --account=marketing@company.com
```

The CLI first purges stored OAuth tokens for the account and then deletes the config entry, so no credentials are left orphaned in the keychain or encrypted file. To revoke the grant on Google's side as well, remove access from your [Google Account permissions page](https://myaccount.google.com/permissions).

Over MCP, call `accounts_manage` with `action: "remove"` and `accountId`. This removes the account from local configuration; for a full credential cleanup prefer the CLI command above.

## Add another account

Run setup again for the platform you want to extend:

```bash
npx search-console-mcp setup --engine=google
npx search-console-mcp setup --engine=bing
npx search-console-mcp setup --engine=ga4
npx search-console-mcp setup --engine=adsense
```

Reconfiguring an existing credential updates that account rather than creating a duplicate:

- Google OAuth accounts match by alias.
- Bing accounts match by API key.
- GA4 accounts match by property ID.
- AdSense accounts match by publisher ID.

## Setup wizard passthrough

`setup --accounts` forwards the remaining arguments to the accounts CLI. For example:

```bash
npx search-console-mcp setup --accounts list
npx search-console-mcp setup --accounts remove --account=old@example.com
```

## Related pages

- [Authentication](/getting-started/authentication) — credential types, scopes, and environment variables.
- [Multi-Account Support](/getting-started/multi-account) — how requests pick the right account automatically.
- [Troubleshooting](/getting-started/troubleshooting) — resolve missing credentials or unexpected site access.
