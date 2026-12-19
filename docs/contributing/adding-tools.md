---
title: "Adding New Tools"
description: "How to register, implement, test, and document a new MCP tool in search-console-mcp."
---

New tools should add deterministic search intelligence or platform capability. This guide covers where code belongs, how tools are registered and exposed, and what to update before opening a pull request.

## Registration is the single entry point

Tools are registered in `src/index.ts` with `registerTool(name, description, schemaShape, handler)` from `src/utils/cli.ts`. At the time of writing there are 25 registered tools, including `get_started`.

`createToolRegistrar` registers each tool with the MCP server **and** stores it in `toolsRegistry`. That automatically makes every registered tool available to the CLI as `search-console-mcp run <tool>` with Zod-validated arguments. Do not add separate CLI registration, and do not add a legacy shim for a name that is already registered.

## Schema shape and defaults

Pass a plain object of Zod validators as `schemaShape` — not a `z.object(...)` wrapper. Field `.describe()` text is shown to MCP clients as part of the input schema.

```ts
import { z } from "zod";

const schemaShape = {
  siteUrl: z.string().describe("Exact property URL, e.g. https://example.com/"),
  engine: z.enum(["google", "bing", "all"]).optional().describe("Target search engine (default: all)"),
  minImpressions: z.number().int().min(0).optional().describe("Minimum impressions threshold"),
};
```

Defaults are usually applied inside the handler, so document the schema as optional and state the actual handler default in its `.describe()` and in the tool reference page:

```ts
const engine = args.engine ?? "all";
```

If a parameter is accepted in the schema but not forwarded by a handler, say so in the docs rather than implying it takes effect.

## Where implementation lives

- **Fluent domain handlers:** `src/tools/fluent/` contains cross-engine handlers such as `analytics.ts`, `sites.ts`, `sitemaps.ts`, `health.ts`, `inspection.ts`, `indexing.ts`, `seo.ts`, and `genai.ts`. They compose platform implementations and apply engine defaults and error isolation.
- **Platform implementations:** `src/google/tools/`, `src/bing/tools/`, `src/ga4/tools/`, and `src/adsense/tools/` contain the Google, Bing, GA4, and AdSense calls and platform-specific logic.
- **Shared deterministic logic:** `src/common/tools/` holds adapters and shared code such as `compare-engines/`, normalizers, comparators, signals, `seo-primitives.ts`, `schema-validator.ts`, and `get-started.ts`. `src/common/utils/` holds utilities such as `parallel.ts` (`executeParallel`), `dates.ts`, `cache-ttl.ts`, regex helpers, and CSV helpers.

Add new logic in the layer that owns it, and reuse shared primitives instead of duplicating thresholds or formulas per engine.

## Handler shape and errors

Handlers return an MCP text response whose body is pretty-printed JSON:

```ts
return {
  content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
};
```

The registrar wraps non-CLI runs to append the update notice, so handlers should not add it themselves.

For tools that can target multiple engines, use `executeParallel` from `src/common/utils/parallel.ts`. It runs engine calls with `Promise.allSettled`, keys results by engine, and turns a failed engine into `{ error: message }` while successful engines still return data:

```ts
import { executeParallel } from "../../common/utils/parallel.js";

export async function exampleHandler(args: { siteUrl: string; engine?: "google" | "bing" | "all" }) {
  const engine = args.engine ?? "all";
  const results = await executeParallel({
    google: engine === "google" || engine === "all" ? () => googleExample(args.siteUrl) : null,
    bing: engine === "bing" || engine === "all" ? () => bingExample(args.siteUrl) : null,
  });
  return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
}
```

## Write capabilities and scope errors

Google write operations require additional OAuth scopes beyond the read-only default:

- `gsc_write` — `https://www.googleapis.com/auth/webmasters` for sitemap submission/deletion and site add/delete.
- `indexing` — `https://www.googleapis.com/auth/indexing` for the Google Indexing API.

Use the helpers in `src/common/auth/scope-error.ts` (`translateScopeError`, and capability checks based on `getGrantedScopes` / account grants) so an insufficient-scope response becomes a structured `MissingScopeError` with `capability`, `accountId` where available, and a `resolution`. In CLI runs the translated error allows the CLI to offer inline reauthorization and retry once. Service accounts self-declare scopes per request, so all requested scopes are granted by construction.

## Legacy compatibility

Legacy tool names are routed by `src/legacy/fallback-router.ts`, which maps old names not registered under the current schema. Registered tool names take precedence (`shouldUseLegacyFallback`). Never add a legacy route that shadows a registered tool, and review [Backward Compatibility](/concepts/backward-compatibility) before renaming or removing any tool.

## Prompts, resources, and documentation

- **Prompts:** `src/prompts/index.ts`. If you add or change tool schemas that prompts reference, update those prompt instructions; note documented legacy caveats in [Built-in Prompts](/prompts/built-in).
- **Resources:** `src/resources/index.ts`.
- **Tool reference:** add or update a page under `docs/tools/` (or the matching docs directory) with frontmatter containing `title` and `description` and no body-level H1. Document parameters, defaults, thresholds, response shape, and limitations.
- **Navigation:** add the page to `docs/docs.json`.
- **Related links:** update related-links sections on neighboring pages.
- **Architecture:** update [Architecture](/concepts/architecture) and its diagrams if you add a new domain or data flow.

`pnpm docs` runs TypeDoc to generate API documentation; it does not build or deploy the Mintlify site.

## Tests and verification

Add focused Vitest tests under `tests/` (for example `tests/<feature>.test.ts`), mocking external clients or `fetch` as existing tests do. Cover deterministic boundary math, schema validation, error shaping, and per-engine isolation. See [Testing](/contributing/testing) for suite commands and CI expectations.

## Checklist

- [ ] Deterministic calculations with documented formulas and thresholds.
- [ ] Thresholds exposed as parameters where supported, and actually forwarded by the handler.
- [ ] Documented defaults match handler behavior.
- [ ] Multi-engine calls use `executeParallel` and isolate errors per engine.
- [ ] Google write calls translate insufficient-scope errors.
- [ ] Tests cover success, errors, and boundary values.
- [ ] Tool docs, `docs/docs.json`, and related links updated.
- [ ] No unbounded fan-out; respect platform limits and existing concurrency helpers.
- [ ] No bulk AI content-generation tools.

## Related pages

- [Project Philosophy](/contributing/philosophy) — principles behind deterministic, transparent tools.
- [Testing](/contributing/testing) — running and writing tests.
- [Architecture](/concepts/architecture) — transports, registries, and client layers.
- [Backward Compatibility](/concepts/backward-compatibility) — tool naming and legacy routing.
- [Authentication](/getting-started/authentication) — scopes and write capabilities.
