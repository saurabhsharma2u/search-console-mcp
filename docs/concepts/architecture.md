---
title: "Architecture"
description: "How Search Console MCP v2.1.5 is structured: MCP server registry, fluent domain tools, platform adapters, authentication and multi-account resolution, caching, transports, prompts, and resources."
---

Search Console MCP is a local Node.js (TypeScript, ESM) server that sits between an MCP client and the search, analytics, and monetization APIs of Google and Microsoft. It exposes **25 registered MCP tools**, **14 MCP prompts**, and **5 MCP resources** over a standard `stdio` transport (with a deprecated SSE mode).

## High-level architecture

```text
┌──────────────────────────────┐
│  MCP client (Claude, Cursor, │
│  VS Code, custom agent)      │
└──────────────┬───────────────┘
               │ JSON-RPC over stdio (or deprecated SSE)
┌──────────────▼───────────────┐
│  MCP server (src/index.ts)   │
│  • Tool registry (25 tools)  │
│  • Prompts (14) + Resources  │
│  • Legacy fallback router    │
└──────────────┬───────────────┘
               │ fluent domain handlers
┌──────────────▼───────────────┐
│  Domain layer (src/tools,    │
│  src/tools/fluent)           │
│  parallel fan-out, merge,    │
│  deterministic SEO logic     │
└───┬─────────┬─────────┬──────┘
    │         │         │
┌───▼───┐ ┌───▼───┐ ┌───▼─────┐  ┌─────────┐
│ Google│ │ Bing  │ │ GA4     │  │ AdSense │
│ GSC   │ │ Web-  │ │ Data    │  │ Mgmt    │
│ APIs  │ │ master│ │ API     │  │ API     │
└───┬───┘ └───┬───┘ └───┬─────┘  └────┬────┘
    └─────────┴─────────┴─────────────┘
        direct API calls from local machine
```

There is no project-operated backend. The server process talks directly to Google and Microsoft endpoints using credentials stored locally.

## Layers

### 1. Transport and MCP registration

- **`stdio` (default):** the client spawns the process and exchanges JSON-RPC over standard input/output. Server logs go to stderr so stdout stays protocol-clean.
- **SSE (`--transport=sse` or `serve`):** deprecated HTTP transport scheduled for removal. When enabled it binds to `127.0.0.1` by default, requires a bearer token (`--token=` or `MCP_HTTP_TOKEN`, auto-generated per process if unset), validates the `Host` header against DNS rebinding when bound to loopback, and never sends wildcard CORS.

`src/index.ts` registers tools through a helper in `src/utils/cli.ts` that records each tool in a registry for the CLI's `run` command. A custom `CallToolRequestSchema` handler routes unregistered legacy names through `src/legacy/fallback-router.ts` before handing registered calls to the SDK dispatcher.

### 2. Fluent domain tools

The v2 tool surface groups operations by domain:

| Domain module | Registered tools |
| --- | --- |
| Onboarding | `get_started`, `diagnostics` |
| Sites and accounts | `sites_list`, `sites_manage`, `accounts_manage` |
| Sitemaps | `sitemaps_list`, `sitemaps_submit`, `sitemaps_delete` |
| Search analytics | `analytics_query`, `analytics_compare`, `analytics_anomalies`, `analytics_advanced`, `genai_query_insights` |
| AdSense | `adsense_accounts`, `adsense_report`, `adsense_payments_alerts` |
| Inspection and speed | `inspection_inspect`, `pagespeed_analyze` |
| Indexing | `indexing_submit`, `indexing_status` |
| SEO intelligence | `seo_audit`, `seo_keywords_research`, `schema_validate` |
| Health and comparison | `site_health_check`, `compare_engines` |

Fluent handlers fan out across platforms with `executeParallel()` (`Promise.allSettled` keyed by engine). Results are returned as an object keyed by engine (`google`, `bing`) and an error from one engine is isolated as `{ "error": "..." }` rather than failing the other.

### 3. Platform adapters and shared engines

- **Google adapters (`src/google/`)** authenticate via OAuth or service account and wrap Search Console APIs (search analytics, URL inspection, sitemaps, sites), the Indexing API, and the PageSpeed Insights API.
- **Bing adapters (`src/bing/`)** use the Webmaster Tools API key for query/page stats, URL info, feeds, crawl issues/stats, URL submission, IndexNow, and keyword research.
- **GA4 adapter (`src/ga4/`)** uses `@google-analytics/data` with a service account and caches reports in memory for 60 seconds.
- **AdSense adapter (`src/adsense/`)** uses OAuth with the read-only AdSense scope and the Management API v2.
- **Shared utilities (`src/common/`)** provide account resolution, scoped-error translation, schema validation, regex safety checks, parallel execution, date parsing, and the comparator/signal engine for Google vs Bing.

### 4. Authentication, configuration, and resolution

Credentials and account metadata live in `~/.search-console-mcp-config.enc` (AES-256-GCM, machine-derived key, mode `0600`). OAuth refresh tokens use the OS keychain when available. The resolver maps a requested `siteUrl` to the account that owns that exact property, honoring account `websites` allowlists and distinguishing URL-prefix, path-scoped, and `sc-domain:` properties.

Google write scopes are tracked per account: read-only `webmasters.readonly` is the default, while `webmasters` (sitemap/site management) and `indexing` (Indexing API) are separate opt-in grants. Missing scopes are translated into structured `MissingScopeError` responses with remediation details; the CLI can offer inline reauthorization and retry once.

See [Authentication](/getting-started/authentication), [Multi-Account Support](/getting-started/multi-account), and [Trust and Security](/concepts/trust-and-security).

### 5. Caching and concurrency

- Search Console analytics queries are cached in memory for **60 seconds** using a stable cache key (filters are sorted and JSON stringified).
- GA4 reports are cached with a 60-second TTL using recursive stable JSON key ordering.
- Batch operations use bounded concurrency (5 concurrent requests) for Google inspections, Indexing API notification batches, Bing inspection loops, all-site health checks, and Bing page aggregation.

### 6. Native MCP resources

Five resources are registered in `src/resources/index.ts`:

| Name | URI | MIME type | Contents |
| --- | --- | --- | --- |
| `google-algorithm-updates` | `seo://algorithm-updates` | `application/json` | Timeline of Google core, spam, reviews, and policy updates from 2022 through December 2026 |
| `connected-sites` | `seo://connected-sites` | `application/json` | Configured accounts with `id`, `alias`, `engine`, `websites`, `ga4PropertyId`, and `adsenseAccountId` (no secrets) |
| `adsense-accounts` | `seo://adsense/accounts` | `application/json` | Configured AdSense accounts with `id`, `alias`, and `publisherId` |
| `adsense-payments` | `seo://adsense/payments` | `application/json` | Live payments and alerts per configured AdSense account |
| `backward-compatibility-map` | `seo://backward-compatibility` | `text/markdown` | Legacy-to-v2 tool migration table |

### 7. Prompts

Fourteen prompts (`src/prompts/index.ts`) return structured workflow instructions as user messages. Several still reference legacy v1 tool names; some resolve through the fallback router, while others are no longer registered and must be mapped to current tools. See [Built-in Prompts](/prompts/built-in).

### 8. CLI, diagnostics, and update checks

`src/utils/cli.ts` lets you invoke registered or legacy tools from the terminal with `search-console-mcp run <tool>`. `src/common/diagnostics.ts` performs lightweight connectivity checks for configured accounts. On startup in a TTY, the server checks npm for a newer release at most once per 24 hours (1.5-second timeout) and can prompt to update; MCP responses may include an update notice for agents. See [CLI Overview](/cli/overview) and [Updating](/cli/update).

## Request lifecycle example

A call to `analytics_query({ siteUrl, dimensions: ["query"], engine: "all" })`:

1. The MCP client sends `tools/call`.
2. The handler runs Google and Bing in parallel:
   - Google: resolve exact property, apply defaults (last 28 days ending 3 days ago, web search, overall scope), call Search Analytics, cache 60 seconds.
   - Bing: resolve site, fetch query performance stats.
3. Each engine's result (or error) is returned under its own key.

A call to `seo_audit({ type: "cannibalization", engine: "google" })` fetches Google rows with dimensions `["query", "page"]`, groups by query, computes conflict scores, sorts by impact, and returns only flagged queries — no raw 10,000-row dataset reaches the model. Without `engine`, `seo_audit` defaults to `"all"` and runs the Google and Bing analyses in parallel.

## Extending the server

Start with [Project Philosophy](/contributing/philosophy), then follow [Adding New Tools](/contributing/adding-tools) and [Testing](/contributing/testing).
