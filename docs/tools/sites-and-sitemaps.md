---
title: "Sites & Sitemaps"
description: "List and manage verified properties, manage local account allowlists, and inspect, submit, or delete XML sitemaps across Google and Bing."
---

These tools handle property and sitemap management across Google Search Console and Bing Webmaster Tools, plus local multi-account profile management.

| Tool | Purpose |
| --- | --- |
| `sites_list` | List verified properties from selected engines |
| `sites_manage` | Add or delete a property on selected engines |
| `accounts_manage` | List, edit, or remove local account profiles |
| `sitemaps_list` | List submitted sitemaps or fetch one Google sitemap's details |
| `sitemaps_submit` | Submit an XML sitemap to selected engines |
| `sitemaps_delete` | Delete an XML sitemap from selected engines |

## `sites_list`

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `engine` | `"google" \| "bing" \| "all"` | `"all"` | Selected engines run in parallel |

Returns an object keyed by active engine (`google`, `bing`). Google returns verified Search Console site entries; Bing returns Bing Webmaster Tools site entries (`Url`, `State`, `Role`). Each engine's failure is isolated as `{ error }` under its key.

```json
{ "engine": "all" }
```

## `sites_manage`

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `action` | `"add" \| "delete"` | Required | Operation to perform |
| `siteUrl` | string | Required | Property URL |
| `engine` | `"google" \| "bing" \| "all"` | `"all"` | Selected engines run in parallel |

- **Google:** Calls Search Console `sites.add` or `sites.delete`. Requires the opt-in full `webmasters` write scope rather than `webmasters.readonly`. A service account needs **Full** permission on the property in Search Console.
- **Bing:** Calls Bing's add-site or remove-site endpoint for the supplied URL using a Bing API key. The handler does not perform its own site-verification check.
- Results are keyed by engine with per-engine error isolation.

<Note>
  `sites_manage` changes the actual property list or access in Google Search Console or Bing Webmaster Tools. It is not the same as `accounts_manage`, which edits only local account allowlists.
</Note>

```json
{
  "action": "add",
  "siteUrl": "https://example.com/",
  "engine": "google"
}
```

## `accounts_manage`

| Parameter | Type | Notes |
| --- | --- | --- |
| `action` | `"list" \| "add_site" \| "remove"` | Required |
| `accountId` | string | Required for `add_site` and `remove` |
| `siteUrl` | string | Required for `add_site` |
| `email` | string | Accepted by the schema but unused by the handler |

Actions:

- **`list`** returns an array of local configured profiles with `id`, `alias`, `engine`, and `websites` (`websites` is omitted from serialized JSON when the profile has no stored value).
- **`add_site`** requires `accountId` and `siteUrl`. It looks up the local profile by ID, adds `siteUrl` to `websites` if not already present (duplicate-safe), and persists the config. If the profile does not exist, the tool returns an error result rather than throwing.
- **`remove`** requires `accountId` and removes the local profile from config. It does not purge OAuth tokens from the OS keychain. For complete cleanup, use the CLI command `search-console-mcp accounts remove --account=<alias_or_id>`.

<Warning>
  `accounts_manage` with `add_site` only updates the local allowlist for an account profile. Despite the registered tool description's Search Console wording, it does not grant or verify property permission in Google Search Console or Bing Webmaster Tools. Use `sites_manage` for engine-side property changes.
</Warning>

```json
{ "action": "list" }
```

```json
{
  "action": "add_site",
  "accountId": "google_1712345678901",
  "siteUrl": "https://example.com/"
}
```

```json
{
  "action": "remove",
  "accountId": "google_1712345678901"
}
```

## Sitemaps tools

All three sitemap tools accept `engine: "google" | "bing" | "all"` (default `"all"`), run selected engines in parallel, return results keyed by the active engine (`google` or `bing`), and isolate failures per engine as `{ error }`.

### `sitemaps_list`

| Parameter | Type | Notes |
| --- | --- | --- |
| `siteUrl` | string | Required |
| `feedUrl` | string | Optional |
| `engine` | enum | Default `"all"` |

- **Google:** If `feedUrl` is provided, calls Search Console's get-sitemap endpoint for that feed and returns its details. Otherwise lists all submitted sitemaps for the site.
- **Bing:** Always lists the site's submitted sitemaps through Bing's feed listing. `feedUrl` does not change the Bing call.

```json
{
  "siteUrl": "https://example.com/",
  "feedUrl": "https://example.com/sitemap.xml",
  "engine": "google"
}
```

### `sitemaps_submit`

| Parameter | Type | Notes |
| --- | --- | --- |
| `siteUrl` | string | Required |
| `feedUrl` | string | Required; XML sitemap URL |
| `engine` | enum | Default `"all"` |

Submits the feed to each selected engine. Google requires the opt-in `webmasters` write scope and appropriate property permission.

```json
{
  "siteUrl": "https://example.com/",
  "feedUrl": "https://example.com/sitemap.xml",
  "engine": "all"
}
```

### `sitemaps_delete`

| Parameter | Type | Notes |
| --- | --- | --- |
| `siteUrl` | string | Required |
| `feedUrl` | string | Required |
| `engine` | enum | Optional; default `"all"` |

Deletes the feed from selected engines. Google requires the opt-in `webmasters` write scope.

```json
{
  "siteUrl": "https://example.com/",
  "feedUrl": "https://example.com/old-sitemap.xml",
  "engine": "google"
}
```

## Write-scope requirements

Google write capabilities are opt-in and separate from the read-only scope. Missing write access returns a structured `MissingScopeError` with a `resolution` field. When a write tool is invoked through the CLI, the CLI offers inline re-authorization and retries once after consent.

<Note>
  See [Authentication](/getting-started/authentication) for write-capability setup and [Troubleshooting](/getting-started/troubleshooting) for insufficient-scope errors. For URL-level notifications, use [Indexing & URL Submission](/tools/indexing).
</Note>

## Example prompts

> "List all verified properties across Google and Bing."

> "Add https://example.com/ as a property in Search Console."

> "Show the sitemaps submitted for https://example.com/ and flag any with errors."

> "Submit https://example.com/sitemap.xml to both Google and Bing."

## Legacy names

Legacy site and sitemap names are handled by the compatibility fallback router when a name is not registered as a current tool. See [Backward Compatibility](/concepts/backward-compatibility) for the routing table.

## Related pages

- [Indexing & URL Submission](/tools/indexing) — Google Indexing API, Bing URL submission, and IndexNow.
- [Site Health Check](/tools/site-health) — sitemap and crawl health across verified properties.
- [Accounts](/getting-started/accounts) — account profiles and CLI management.
- [Authentication](/getting-started/authentication) — write scopes and engine credentials.
- [Troubleshooting](/getting-started/troubleshooting) — scope and property permission errors.
- [Backward Compatibility](/concepts/backward-compatibility) — legacy tool routing.
