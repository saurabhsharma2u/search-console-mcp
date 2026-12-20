---
title: "Project Philosophy"
description: "The principles behind search-console-mcp: deterministic calculations, transparent evidence, local-first security, and agent-first cross-engine design."
---

Search Console MCP is a local server and CLI for search intelligence. These principles guide what the project builds, what it intentionally leaves out, and how contributions are reviewed.

## Deterministic calculations over model guesswork

Tools compute rankings, CTR benchmarks, position bands, conflict scores, anomaly scores, and opportunity estimates with fixed formulas and thresholds in code. The agent interprets those results and decides what to do next; it should not have to guess at arithmetic.

Thresholds such as CTR benchmarks, `potentialClicks`, and anomaly Z-scores are **heuristics**, not platform guarantees. Tools expose thresholds as parameters where practical, return the raw inputs alongside derived values, and document defaults so results are predictable and reviewable.

## Transparent, structured evidence

Every tool returns structured JSON inside the standard MCP text response, including the metrics behind a conclusion. Findings can be traced back to queries, pages, clicks, impressions, position, and the applied rule.

Errors are structured too. Multi-engine tools isolate failures per engine using `executeParallel`, so a Google failure does not discard Bing results. Google write calls that lack authorization raise a typed `MissingScopeError` naming the missing capability, required scope, and resolution path rather than a generic permission failure.

## Local-first and least privilege

- The server runs as a local `stdio` child process started by your MCP client. There is no developer-operated backend, proxy, or telemetry service.
- Google Search Console is read-only by default (`webmasters.readonly` plus `userinfo.email`). Write capabilities — Search Console site and sitemap management, and the Google Indexing API — are independent, explicit opt-ins.
- Credentials are stored in an encrypted, machine-bound config file with restricted permissions, and OAuth tokens are also synced to the operating system keychain when available.
- Outbound requests go directly to the platform APIs needed for the requested tool call.

## Cross-engine and agent-first

Tools span Google Search Console, Bing Webmaster Tools, Google Analytics 4, and Google AdSense, plus IndexNow submission and shared deterministic SEO logic. Where a capability exists on multiple engines, schemas, result shapes, and engine keying are kept consistent so agents can compare and compose results programmatically instead of scraping prose or HTML.

## Analysis, not "AI slop"

The project is built for **analysis and intelligence**: finding where to focus, explaining what changed, and surfacing technical or content issues with evidence. It intentionally does not include tools for bulk automated content generation or mass "AI optimization." Agents should spend their effort acting on reliable signals, not producing low-quality pages at scale.

## Proposing changes

- Open an issue or pull request in the [repository](https://github.com/saurabhsharma2u/search-console-mcp) with the problem, expected behavior, and any threshold or schema implications.
- Follow [Adding New Tools](/contributing/adding-tools) for registration, architecture, documentation, and compatibility requirements.
- Include deterministic tests for formulas, boundaries, and failure isolation as described in [Testing](/contributing/testing).
- Keep changes consistent with the scope, security, and output contracts documented in the existing docs.

## Related pages

- [Adding New Tools](/contributing/adding-tools) — tool registration, architecture, and documentation checklist.
- [Testing](/contributing/testing) — Vitest suites, mocking, E2E tests, and CI.
- [Architecture](/concepts/architecture) — how transports, handlers, and platform clients fit together.
- [Trust and Security](/concepts/trust-and-security) — credential storage, scopes, and outbound endpoints.
