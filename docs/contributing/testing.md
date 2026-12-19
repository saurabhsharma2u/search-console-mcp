---
title: "Testing"
description: "How to run, write, and lint tests for search-console-mcp with Vitest, E2E suites, live scripts, and CI."
---

Reliability depends on deterministic, repeatable tests. Any new tool, formula, or transport change should include tests that cover its behavior, boundaries, and failure modes.

## Test commands

The project uses **Vitest**. Use `pnpm` to match the committed lockfile and CI.

| Command | What it does |
| --- | --- |
| `pnpm test` | Unit and integration tests: `vitest run --exclude 'tests/e2e/**'` |
| `pnpm build` | TypeScript build (`tsc`) |
| `pnpm test:e2e` | Builds, then runs `vitest run tests/e2e` |
| `pnpm test:all` | Runs `pnpm test` followed by `pnpm test:e2e` |
| `pnpm exec vitest run --coverage --exclude 'tests/e2e/**'` | Unit/integration tests with coverage (the command used in CI) |
| `pnpm docs` | Generates TypeDoc API docs; not a test command |

Live integration scripts hit real provider APIs against configured accounts:

- `pnpm test:live:google`, `test:live:bing`, `test:live:ga4`, `test:live:common`, `test:live:adsense`
- `pnpm test:live` runs all of them in sequence

These scripts require configured credentials, are not part of CI, and should be used carefully, preferably with read-only operations.

## End-to-end tests

`tests/e2e/` exercises the built server (`dist/index.js`) over real transports:

- `stdio.e2e.test.ts` spawns the server as a child process and speaks MCP over stdio: initialize handshake, `tools/list`, prompts and resources listing, tool calls such as `get_started` and unconfigured error paths, schema-validation errors, and unknown tools.
- `sse.e2e.test.ts` boots the server in HTTP/SSE mode and checks `/health` plus session rejection.

Spawned servers use an isolated throwaway `HOME` and no `.env` or real credentials, so runs are deterministic and never touch real accounts. `pnpm test:e2e` builds first. If you run tests in an environment where your real home directory has configured accounts or credentials, use an isolated `HOME` so local configuration cannot bleed into test runs.

## Writing tests

Prefer focused unit and integration tests and mock all network boundaries.

- **Mock clients and `fetch`:** use `vi.mock` or injectable mocks as existing tests do for Google APIs, Bing, AdSense, Indexing, and PageSpeed so tests never depend on live network access or quota.
- **Call handlers with explicit arguments:** pass site URLs, dates, engines, and thresholds directly instead of relying on environment variables or persisted accounts.
- **Test deterministic boundaries:** assert exact threshold edges — inclusive versus strict comparisons such as `impressions > min`, position bands like 8–15, CTR benchmark cutoffs, conflict-score formulas, and default limits.
- **Test failure isolation:** verify that a failing engine in `executeParallel` yields `{ error: ... }` under its key while the other engine still returns data.
- **Test error translation:** verify insufficient-scope responses become structured errors with the expected capability and scope.
- **Test schema validation:** check rejected invalid inputs and accepted defaults, including CLI argument parsing patterns used in `tests/cli.test.ts` and `runCli` tests.
- **Test auth and storage logic** with temporary directories and mocks around keychain/config access; never write tests that assume the developer's real `~/.search-console-mcp-config.enc`.

Keep tests deterministic and independent of execution order. Tests must never print, commit, or rely on real secrets; CI requires no provider credentials for `pnpm test` or `pnpm test:e2e`.

To inspect real provider responses during development, use a mocked fixture captured separately rather than adding network calls to the standard suite.

## CI workflow

`.github/workflows/ci.yml` runs on pushes and pull requests targeting `main` and `master`:

- **Test matrix** on Node `22.x` and `24.x` with pnpm 11: `pnpm install --frozen-lockfile`, `pnpm run build`, `pnpm test`, and `pnpm test:e2e`. On Node `24.x` it also runs `pnpm exec vitest run --coverage --exclude 'tests/e2e/**'`.
- **Lint/type check** on Node `24.x`: `pnpm exec tsc --noEmit` (there is no separate `pnpm lint` script).

Coverage is generated on Node 24, but there is no enforced percentage threshold gate. Tests must pass on both Node versions.

## Related pages

- [Adding New Tools](/contributing/adding-tools) — registration, schemas, and test expectations for new tools.
- [Project Philosophy](/contributing/philosophy) — deterministic design principles.
- [Troubleshooting](/getting-started/troubleshooting) — diagnosing setup and runtime issues.
- [Architecture](/concepts/architecture) — how the pieces under test fit together.
