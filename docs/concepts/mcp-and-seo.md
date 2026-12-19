---
title: "MCP and SEO"
description: "How the Model Context Protocol lets AI agents analyze SEO data deterministically, and why Search Console MCP focuses on tools instead of raw API access."
---

Traditional SEO platforms are built for humans: dashboards, charts, and spreadsheets. The **Model Context Protocol (MCP)** lets an AI agent call well-defined tools with typed inputs and structured outputs, so it can ask for a specific analysis instead of scraping a user interface or writing ad hoc API code.

Search Console MCP is an **MCP server for SEO and site analytics**. It connects agents such as Claude Desktop, Cursor, and custom MCP clients to Google Search Console, Bing Webmaster Tools, Google Analytics 4, and Google AdSense.

## The semantic gap in SEO data

Search engines expose raw performance APIs. Google Search Analytics returns rows keyed by dimensions such as `query`, `page`, and `date` with clicks, impressions, CTR, and position. Bing returns query and page stats. Answering a real question — *which pages are close to page 1, or did traffic drop after an update?* — usually means:

1. Exporting thousands of rows from several platforms.
2. Joining them by query or page.
3. Applying the same thresholds and benchmarks manually each time.
4. Letting a language model do arithmetic over large tables, where it can miscompute averages or invent trends.

MCP gives the model a better interface: callable tools with explicit semantics. Search Console MCP moves the arithmetic and filtering into the server so the agent receives curated findings and proof alongside them.

## Why deterministic tools matter

A **deterministic tool** produces the same output for the same inputs and API data. Search Console MCP implements standard SEO calculations server-side:

- **Weighted average position** across rows, weighted by impressions.
- **Click-share conflict scores** for cannibalization using a Herfindahl–Hirschman style calculation (`1 - Σ share²`).
- **Position-based CTR benchmarks** for low-CTR detection (for example 30% at position 1 down to 1% at positions 9–10).
- **Statistical anomaly detection** using per-day clicks against the mean and standard deviation of the lookback window (Z-score threshold).
- **Period-over-period comparisons** of clicks, impressions, CTR, and position with absolute and percentage changes.
- **Cross-engine comparison** normalizing Google and Bing rows into a common schema with deltas and signals.

The model interprets the results, explains causes, and recommends actions. It does not have to guess what "striking distance" means in this codebase: the thresholds are fixed and documented in [SEO Intelligence Tools](/tools/seo-intelligence).

## What MCP adds beyond a REST API

| Raw API access | MCP server with domain tools |
| --- | --- |
| Each client reimplements auth, retries, and multi-account routing | One local server handles credential storage and account resolution |
| Model chooses API endpoints and parameters ad hoc | Typed tools with Zod schemas and clear defaults |
| Output is provider-specific JSON | Normalized rows, computed insights, and consistent error messages |
| Multi-engine analysis requires custom glue | Google and Bing run in parallel with per-engine error isolation |

## A typical MCP session

1. The user asks a question in natural language, such as *"Why did clicks drop last week?"*
2. The MCP client lists available tools, prompts, and resources from the server.
3. The model chooses tools — for example `analytics_anomalies`, `analytics_compare`, and `inspection_inspect`.
4. The server resolves the right account for the property, calls Google and/or Bing directly, computes results, and returns JSON.
5. The model synthesizes an explanation and next steps.

The server also exposes MCP **prompts** for common workflows (see [Built-in Prompts](/prompts/built-in)) and MCP **resources** such as the algorithm-update timeline and connected-site list (see [Architecture](/concepts/architecture#native-mcp-resources)).

## Multi-engine by design

SEO data is fragmented across platforms. Search Console MCP exposes one tool surface over four data domains:

- **Google Search Console** — search performance, URL inspection, sitemaps, site management, Indexing API.
- **Bing Webmaster Tools** — search performance, URL info, sitemaps, crawl stats and issues, URL submission, IndexNow, keyword research.
- **Google Analytics 4** — behavior, audience, conversion funnel, ecommerce, realtime, AI-assistant referrals.
- **Google AdSense** — earnings, impressions, clicks, RPM, dimension breakdowns, payments, alerts.

Some tools run across engines in parallel — for example `analytics_query`, `seo_audit`, `site_health_check`, and `compare_engines`. Others are platform-specific because the underlying capability exists on one platform only.

## Who benefits

- **Site owners** asking high-level questions without learning each platform's reporting UI.
- **SEO teams** that want repeatable thresholds across properties and clients.
- **Developers** building agents that need stable tool contracts over volatile upstream APIs.

## Limitations to keep in mind

- **Heuristics are estimates.** Potential-click figures use a conservative 15% top-three CTR assumption. Generative-AI query lists use conversational-phrasing heuristics. Treat them as prioritization signals, not Google-reported facts.
- **No live rank tracking.** Data comes from the platforms' own APIs with their normal reporting delay (Google Search Console often 2–3 days).
- **Google and Bing APIs differ.** Some parameters (filters, dimensions, date windows) are fully applied on Google but not on Bing; each tool page states the current behavior.

## Next steps

- [Architecture](/concepts/architecture) — how the server is structured and which transports it supports.
- [Data vs. Intelligence](/concepts/data-vs-intelligence) — the calculation philosophy behind the tools.
- [Tools](/tools/analytics) — the complete tool reference.
- [Why MCP?](https://modelcontextprotocol.io/) — the Model Context Protocol specification.
