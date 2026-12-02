# WhatIf Lab

An editorial-style collection of 36 interactive calculators, dated country and currency comparisons, and attributed official-source news discovery. Built with Astro, TypeScript, a Cloudflare Worker and D1. Calculations run in the browser; no AI or paid data API is required for the implemented tools.

**Status: commercial implementation in progress on [PR #1](https://github.com/msrajput08/whatIfLab/pull/1); the public service and production deployment are verified; full commercial acceptance remains in progress.** The service now includes full-text published-content search, six original interactive explainers, consented usage/performance analytics, an article translation review/publishing workflow, six official news adapters, geography exploration, operational alerts and gated AdSense/CMP integration. Full native-reviewed tool translations, comprehensive global reporting and live account configuration remain outstanding. See [DELIVERY_REPORT.md](DELIVERY_REPORT.md) and [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md).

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

Recorded results: 191 unit tests, nine deployment safety tests, 65 Worker/D1 integration checks, 111 generated HTML pages and 4,206 checked internal links/assets. Evidence and the limits of browser/accessibility testing are in [TESTING.md](TESTING.md). These counts describe the recorded run, not a promise about future dependency versions.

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

The owner-selected production origin, support email and admin allowlist are configured. Cloudflare Builds must use branch `feat/global-platform`, the repository root, build command `npm ci && npm run build`, and deploy command `npm run deploy`. The release script resolves D1, applies migrations before upload and then checks live routes; see DEPLOYMENT.md. The public service, D1 readiness, live source refresh and 11 public/access HTTP checks were observed on 2 December 2026. GitHub verification passed after the ws security patch. Cloudflare's production build for b07af0f succeeded and live health returned that exact release SHA. Signed-in admin access remains unverified. No advertisement account or revenue is included. Original source material retains its provider's terms; this repository does not grant additional rights to that material.
