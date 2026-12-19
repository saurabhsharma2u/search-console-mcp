---
title: "Overview"
description: "What Search Console MCP does, which platforms it connects to, who it is for, and how its permissions and safety model work."
---

**Search Console MCP** is an open-source Model Context Protocol (MCP) server that connects AI agents to **Google Search Console**, **Bing Webmaster Tools**, **Google Analytics 4**, and **Google AdSense**. It runs locally on your machine and exposes search performance, indexing, site health, analytics, and revenue data as structured tools.

It is built and maintained by [Saurabh Sharma](https://github.com/saurabhsharma2u) for site owners, SEO professionals, and developers who want to ask questions about their properties instead of exporting spreadsheets.

## What it does

Connect your platform accounts once. Your agent can then:

- Query search performance across **Google and Bing** by query, page, country, device, date, or search appearance.
- Detect anomalies, compare periods, and analyze trends across engines.
- Run deterministic SEO audits: striking distance, quick wins, cannibalization, low CTR, lost queries, and brand vs. non-brand performance.
- Inspect URL indexing, submit URLs through Google's Indexing API, Bing URL submission, or IndexNow, and check quota or notification status.
- Pull **GA4** behavior, ecommerce, realtime, funnel, and AI-assistant referral traffic reports.
- Review **AdSense** earnings, dimension breakdowns, payments, and policy alerts.
- Check site health week over week and compare Google vs. Bing visibility for the same queries or pages.

## Platforms and authentication

| Platform | Credential type | Setup |
| --- | --- | --- |
| Google Search Console | OAuth 2.0 desktop flow (recommended) or service account | `search-console-mcp setup --engine=google` |
| Bing Webmaster Tools | API key | `search-console-mcp setup --engine=bing` |
| Google Analytics 4 | Service account | `search-console-mcp setup --engine=ga4` |
| Google AdSense | OAuth 2.0 read-only (service accounts are not supported) | `search-console-mcp setup --engine=adsense` |
| PageSpeed Insights | Optional API key | `search-console-mcp setup --engine=pagespeed` |

## Permissions we request

| Access | Scope or credential | Used for |
| --- | --- | --- |
| Google Search Console | `https://www.googleapis.com/auth/webmasters.readonly` | Search analytics, URL inspection, sitemaps list, site list |
| Google user identity | `https://www.googleapis.com/auth/userinfo.email` | Fetching the account email during OAuth setup |
| Search Console write *(optional)* | `https://www.googleapis.com/auth/webmasters` | Sitemap submit/delete and site add/remove — only if **Sitemap & site management** is selected at setup |
| Google Indexing API *(optional)* | `https://www.googleapis.com/auth/indexing` | URL notifications via `indexing_submit` — only if **URL indexing** is selected at setup |
| Google Analytics 4 | `https://www.googleapis.com/auth/analytics.readonly` | GA4 reporting through a service account added to the property |
| Google AdSense | `https://www.googleapis.com/auth/adsense.readonly` | AdSense earnings reports, payments, and alerts |
| Bing Webmaster Tools | API key | Bing search performance, sitemaps, crawl data, URL submission, keyword research |
| PageSpeed Insights | `PAGESPEED_API_KEY` *(optional)* | Raises PageSpeed quota from roughly 100 to 25,000 queries per day |

**Read-only by default.** Write scopes are never bundled into the default login. Sitemap/site management and URL indexing are independent grants, requested only when you opt in during `setup --engine=google` or authorize inline when a write tool reports a missing scope. See [Authentication](/getting-started/authentication#write-capabilities) for details.

## Who is this for

- **Indie hackers and founders** automating weekly SEO reviews and content prioritization.
- **SEO professionals** investigating traffic drops, ranking changes, and cannibalization across many properties and both search engines.
- **Developers and AI builders** integrating reliable, pre-computed SEO signals into agents through MCP.

## Privacy and data handling

- Credentials and account configuration are stored locally on your device; OAuth tokens use the OS keychain where available and account configuration is encrypted on disk with AES-256-GCM.
- The server does not operate a backend that sees your data; requests go directly from your machine to Google and Microsoft APIs.
- Revoke Google access at any time from your [Google Account permissions page](https://myaccount.google.com/permissions), then remove local credentials with `npx search-console-mcp accounts remove --account=<alias_or_id>` or `npx search-console-mcp logout <email_or_id>`.

Read the [Privacy Policy](/privacy-policy), [Security](/security), or browse the [source code](https://github.com/saurabhsharma2u/search-console-mcp).

## Questions or issues

Open an issue on [GitHub](https://github.com/saurabhsharma2u/search-console-mcp/issues) or email [saurabhsharma2u@gmail.com](mailto:saurabhsharma2u@gmail.com).

## Next steps

- [Installation](/getting-started/installation) — install and connect your first account.
- [Authentication](/getting-started/authentication) — understand OAuth, service accounts, API keys, and write scopes.
- [First Queries](/getting-started/first-queries) — test your agent with real prompts.
- [Troubleshooting](/getting-started/troubleshooting) — fix common setup and query problems.
