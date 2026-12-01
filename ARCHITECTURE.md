# Architecture

## Decisions

Astro generates crawlable HTML for the stable tool catalogue and editorial pages. Small TypeScript modules calculate and format results in the browser. A separately bundled Cloudflare Worker handles live APIs, D1-backed editorial content and source ingestion, then delegates static files to the asset binding. Astro is not used in server rendering mode, so this design does not need an Astro server adapter.

This separates inexpensive, repeatable mathematics from network-dependent data. A calculator still works when a data provider is down. Public inputs are not sent to an AI service or stored in D1. The implementation uses no React runtime, vector database, paid search provider, R2 bucket, queue, image proxy or subscription billing service.

```mermaid
flowchart TD
  B[Browser] --> W[Cloudflare Worker]
  W --> A[Static Astro assets]
  W --> D[D1 content and datasets]
  B --> C[Local calculations]
  T[Scheduled trigger] --> I[Bounded ingestion]
  I --> P[Approved providers]
  I --> D
  E[Authorized editor] --> J[Access JWT validation]
  J --> D
```

## Routes and data ownership

| Route                                     | Responsibility                                                     |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `/`                                       | HTTP redirect to `/en/`                                            |
| `/en/tools/{slug}/`                       | Static tool description, worked example and interactive calculator |
| `/en/embed/{slug}/`                       | Frameable calculator with attribution                              |
| `/en/compare/countries/`, `/en/currency/` | Static default comparison; browser API refresh                     |
| `/en/news/`, home news panel              | Worker injects current published source metadata                   |
| `/en/news/story/{id}/`                    | Attributed discovery context; noindex; retractions return 410      |
| `/en/articles/{slug}/`                    | Original editorial article managed in D1                           |
| `/api/countries`, `/api/fx`               | Bounded public data responses                                      |
| `/api/preferences`                        | Approximate edge country suggestion; no forced redirect            |
| `/feed.xml`, sitemaps, robots             | Discovery, publication and crawler controls                        |
| `/admin/`, `/api/admin`                   | Verified Access identity, explicit editor allowlist                |

Sources, stories, datasets, categories, articles, translations, settings, jobs, audit records, usage counters and ingestion locks live in D1. Canonical source URLs produce stable story hashes. Exact normalized title clusters reduce duplicates; this is not semantic or cross-language clustering.

## Freshness and failure behavior

Cron requests refresh eligible providers every 15 minutes. Provider-specific intervals, retry backoff, validators, a lock, a daily run budget and a per-run changed-story cap bound work. Refreshing a page reads cached data; it does not trigger upstream requests. Missing data stays missing.

With D1 configured, news errors fail with 503 instead of resurrecting an old bundled story. Corrections/retractions survive subsequent ingestion. Non-news datasets can fall back to explicitly dated bundled observations; mixed country datasets report the oldest fetch and their mixed provenance. Source observation dates and fetch dates are separate.

Browser cache directives exist, but there is no claim of a deployed CDN cache-hit ratio. `run_worker_first: true` routes asset requests through the Worker, so the cost model counts those invocations. Selective routing/caching should be benchmarked before a large launch.

## Operational boundaries

Public search combines the tool catalogue with a D1 FTS5 index of published articles, news metadata and reviewed article translations. SQL triggers remove drafts and retractions from the index. Literal CJK/Thai searches use bounded substring matching. Editorial text supports escaped paragraphs and level-two headings. Article translation publication checks reviewer state and source revision; source changes automatically withdraw affected translations. Tool translations remain separate unfinished work. Advertising requires deployment approval flags, an exact publisher ID, enabled placements and successful Google CMP consent signals. Account-level cost alerts, Access policy, backups, deployment permissions and monitoring recipients require owner configuration.

## Commercial endpoints and storage

`/en/search/` server-renders results; `/api/search` returns the same bounded search. `/api/events` accepts same-origin consented observations; `/api/config` exposes only public feature settings. `/en/explainers/` lists published originals, `/en/compare/world/` presents geographic points and a searchable table, `/en/trending/` reports source counts and consented tool completions, and `/en/status/` reports recorded provider health. `/api/health` probes the required D1 schema and returns 503 when unavailable.

Migrations 0002–0005 add opt-in aggregates/deduplication/session records, expiring public rate counters, operational alerts, placement records, translation publication, FTS triggers, four additional official sources and six original educational articles. Editorial seeding uses INSERT OR IGNORE to preserve existing edits. No translated test fixture or administrator test identity is seeded.
