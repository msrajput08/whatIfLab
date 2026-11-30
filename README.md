# WhatIf Lab

An editorial-style collection of 36 interactive calculators, dated country and currency comparisons, and attributed official-source news discovery. Built with Astro, TypeScript, a Cloudflare Worker and D1. Calculations run in the browser; no AI or paid data API is required for the implemented tools.

**Status: development source published in [PR #1](https://github.com/msrajput08/whatIfLab/pull/1); not deployed or commercially ready.** English tool content is complete. Five other languages have partial interface translations. Source coverage is NASA/USGS, not a comprehensive world newsroom. Advertising and third-party analytics are disabled. Read [DELIVERY_REPORT.md](DELIVERY_REPORT.md) for the full status and [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md) for blockers.

## Run locally

Use Node 24 and npm. The lockfile pins dependencies.

```sh
npm ci
npm run db:migrate:local
node scripts/seed-snapshots.mjs
npm run dev
```

Open the URL printed by Wrangler. Seeding imports the dated source snapshots into the local database only. It does not overwrite editorial changes. Without a configured Access identity, `/admin/` intentionally returns 403. Integration tests exercise successful authentication with ephemeral signed test keys; there is no development authentication bypass.

## Verify

```sh
npm run check
npm test
npm run build
npm run audit:site
npm run test:integration
npm audit --audit-level=high
```

Recorded results: 183 unit tests, 32 Worker/D1 integration checks, 106 generated HTML pages and 3,159 checked internal links/assets. Evidence and the limits of browser/accessibility testing are in [TESTING.md](TESTING.md). These counts describe the recorded run, not a promise about future dependency versions.

## Project map

| Area                                                 | Location                                        |
| ---------------------------------------------------- | ----------------------------------------------- |
| Calculator definitions, assumptions, references      | `src/lib/tools.ts`                              |
| Numeric and calendar helpers                         | `src/lib/math.ts`                               |
| Astro pages and shared layout                        | `src/pages/`, `src/layouts/`, `src/components/` |
| Browser behavior and result exports                  | `src/client/`                                   |
| Worker routes, HTML injection, APIs                  | `src/worker.ts`                                 |
| Source adapters, ingestion, admin and authentication | `src/server/`                                   |
| Actual dated provider snapshots                      | `src/data/`                                     |
| Database schema and initial source registry          | `migrations/`                                   |
| Verification and build tooling                       | `scripts/`, `tests/`                            |

## Documentation

[Architecture](ARCHITECTURE.md) · [Product scope](PRODUCT_SPECIFICATION.md) · [Data and licensing](DATA_SOURCES.md) · [Localization](LOCALIZATION.md) · [SEO](SEO_STRATEGY.md) · [Monetization](MONETIZATION.md) · [Security](SECURITY.md) · [Testing](TESTING.md) · [Deployment and rollback](DEPLOYMENT.md) · [Costs](COST_MODEL.md) · [Contributing](CONTRIBUTING.md)

The placeholder `.invalid` origin is intentional: deployment preflight rejects it, and staging pages stay out of search. No production database, credentials, domain, advertisement account or revenue is included. Original source material retains its provider's terms; this repository does not grant additional rights to that material.
