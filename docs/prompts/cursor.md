---
title: "Cursor Prompts"
description: "Prompts that connect deterministic SEO data from the MCP server to the local codebase in Cursor."
---

Cursor can combine MCP results with repository context. The server supplies search performance, audits, and technical diagnostics; Cursor reads local routes, templates, components, and metadata. Keep that boundary explicit: the MCP server does not edit code, and Cursor should not invent SEO data.

<Note>
  `pagespeed_analyze` uses the PageSpeed Insights API. Without `PAGESPEED_API_KEY`, the free quota is roughly 100 queries per day and may return a rate-limit error. Set the key in the MCP server environment for a 25,000/day quota.
</Note>

## Performance prioritization

Use this to connect slow templates to the pages that already have search demand.

```markdown
Act as a web performance engineer. Prioritize performance work for https://example.com/ using SEO data plus the local codebase.

1. Call analytics_query with siteUrl "https://example.com/", engine "google", dimensions ["page"], explicit startDate and endDate for the last 28 complete days, and rowLimit 50. Rank pages by clicks, then impressions. Use engine "google" because the Bing branch of analytics_query does not apply Google-style dimensions.
2. Call pagespeed_analyze with strategy "mobile" for the top five page URLs. Report LCP, CLS, `firstInputDelay` (from Lighthouse's `max-potential-fid`), total blocking time, the Lighthouse scores, and available `loadingExperience` CrUX metrics. The tool does not return INP or an itemized diagnostics list.
3. Map each URL path to its local route, template, or component. Search the repository for the layout, hero component, image handling, font loading, and third-party scripts that render those paths.
4. Return a table of page, URL, Core Web Vitals, likely source files, and the specific change to evaluate. Rank by traffic exposure multiplied by the size of the performance gap.
5. Propose a patch plan and wait for my approval before editing files. Do not claim a file is responsible unless the code and the PageSpeed diagnostic both support it.
```

## Snippet and title optimization

Use this to turn low-CTR findings into concrete metadata changes in local templates.

```markdown
Act as an SEO content engineer. Improve titles and meta descriptions for https://example.com/ using search data and the local codebase.

1. Call seo_audit with siteUrl "https://example.com/", engine "all", type "low_ctr", and minImpressions 500. Take the top ten rows by impressions.
2. For each page, locate the local source that renders the title and meta description. Report the current values exactly as they appear in the repository.
3. Compare the current snippet with the query intent and the position benchmark. Explain why the snippet is likely underperforming; use the CTR and position data from seo_audit as evidence.
4. Draft a revised title of roughly 50–60 characters and a meta description of roughly 140–160 characters. Keep the primary query visible and avoid clickbait.
5. Return a table of URL, source file, current title, proposed title, current description, proposed description, and evidence. Do not edit files until I approve the table.

Use only seo_audit for performance data and local file reads for the codebase. Do not invent search volume or CTR values.
```

## Site health and recent code changes

Use this after a deploy or migration when indexing or sitemap behavior may have changed.

```markdown
Act as a technical SEO engineer. Review site health for https://example.com/ and correlate findings with recent local changes.

1. Call site_health_check with siteUrl "https://example.com/", engine "all", and level "full". Separate Google and Bing results and preserve any engine-specific error text.
2. Call sitemaps_list with siteUrl "https://example.com/" and engine "all". Flag sitemaps with errors or warnings when returned, or with no URLs in returned content counts.
3. Call inspection_inspect with siteUrl "https://example.com/", engine "all", and a sample of up to ten important URLs in urls. Report indexing state, canonical selection, and crawl blockers.
4. Inspect the local repository's recent commits, routing configuration, robots directives, canonical tags, and sitemap generation code. Identify changes that could plausibly explain a finding.
5. Return a table of issue, evidence, likely local cause, affected URLs, and verification step. Label deploy correlation as correlation, not proof of cause. Do not edit files or submit URLs without my approval.
```

## Bing opportunity implementation

Use this when `compare_engines` identifies queries that perform well on Google but poorly on Bing.

```markdown
Act as a technical SEO engineer. Turn Bing opportunities into standard technical SEO work for https://example.com/.

1. Call compare_engines with siteUrl "https://example.com/", dimension "query", explicit startDate and endDate, and limit 200. Do not pass minImpressions or minClicks; the registered schema does not support them.
2. Select the rows with the bing_opportunity signal. For each, report the query, Google position, Bing position, Google clicks, Bing clicks, and Google's click share (`deltas.click_share_google`).
3. Call inspection_inspect with siteUrl "https://example.com/", engine "bing", and the URLs behind the top five opportunities. Check indexing, canonical, and crawl status.
4. Call schema_validate for those URLs. Report whether relevant JSON-LD is present and valid.
5. Inspect the local templates for title, meta description, heading structure, internal links, canonical tags, robots directives, and structured data. Identify concrete gaps.
6. Recommend standard technical SEO changes: clearer titles and headings, stronger internal links, valid structured data, crawlable markup, and faster templates. Do not claim that a Bing-specific meta tag will improve rankings. Frame every recommendation as a general SEO or technical improvement that can be verified with the same tools after the change.

Do not edit files until I approve the plan. Use only the tools listed above for server data.
```

## Why these work

- **Deterministic data plus local context:** the server returns fixed audit output; Cursor adds the file and route context that explains why a page behaves that way.
- **URL-to-template mapping:** asking Cursor to locate the rendering source prevents generic advice that cannot be applied.
- **Explicit evidence:** each recommendation must cite a metric, diagnostic, or code location.
- **Safe edit boundary:** the prompts separate analysis from file changes and require approval before edits.

## Related pages

- [Inspection & Performance](/tools/inspection) — `pagespeed_analyze` and `inspection_inspect`.
- [SEO Intelligence Tools](/tools/seo-intelligence) — `seo_audit` low CTR and other audit types.
- [Compare Engines](/tools/compare-engines) — signals such as `bing_opportunity`.
- [Site Health Check](/tools/site-health) — health levels and engine comparison.
- [Getting Started: Troubleshooting](/getting-started/troubleshooting) — PageSpeed quota and scope errors.
