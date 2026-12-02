# WhatIf Lab — commercial implementation checkpoint

Updated 2 December 2026, India time. The public service is live. This report describes an engineering checkpoint; the master brief and complete commercial acceptance remain unfinished.

## Implementation

- 36 validated browser calculators with sharing, CSV/image/print actions, methodology and embeds. Dated World Bank country comparisons and ECB currency references.
- Six original sourced educational explainers with working embedded calculators, protected editorial CMS, category pages and full-text published-content search.
- NASA, USGS, ECB press, Federal Reserve monetary, GOV.UK and New Zealand government discovery adapters; 84 actual selected source records in the dated snapshot. Broader world news is not implied.
- 249-country/territory geographic point explorer, searchable accessible table, full region mapping, ODbL attribution and downloadable separate derived database. Unknown source area remains unavailable.
- Opt-in first-party usage and performance observation, session/return events, country/language dimensions, admin aggregates, source coverage trends and measured popular-tool counts. No invented audience or revenue.
- Complete article translation draft/review/publication workflow, source revision guards, localized article URLs, search, hreflang and sitemaps. A source change withdraws stale translations for review. Full tool/UI translations and native review remain unfinished.
- Publisher/CMP/placement integration, consent handling, reserved lazy-loaded ad slots, ads.txt and admin activation gates. No live publisher configuration, ad delivery or earnings are claimed.
- D1 readiness, provider status, source-failure/daily-budget alerts, retention cleanup and public event/search rate limits.

## Verification

191 unit tests and 65 actual workerd/D1 integration checks passed, including all migrations twice, authenticated editorial flows, concurrent edits, FTS publication/retraction, translation withdrawal, consent/deduplication, ad gates and database failure. Type checking, production build and a static audit passed: 111 HTML pages, 4,206 internal links/assets, 36 JSON-LD blocks, no reported audit errors. npm reported zero known vulnerabilities at the recorded check. See docs/evidence and TESTING.md.

Browser observation verified search across tools/articles/news, the article filter, original explainer rendering, a working embedded calculation, privacy opt-in and withdrawal, hidden advertising controls without a configured publisher, and country search. Earlier responsive and axe observations are documented separately and are not claimed as a complete audit of the new release.

Worker bundle: 328,709 bytes. Shared CSS: 4,463 bytes gzip; calculator module: 15,420 bytes gzip; public runtime for Worker-rendered pages: 11,732 bytes gzip. These are asset measurements, not field performance. No production latency, availability, traffic, revenue or p75 result is claimed.

## Repository and live release

Implementation is maintained on [feat/global-platform](https://github.com/msrajput08/whatIfLab/tree/feat/global-platform) through [PR #1](https://github.com/msrajput08/whatIfLab/pull/1). Main is not the deployment artifact. CI status must be read for the current commit, not inferred from the earlier successful milestone.

The public service at https://whatiflab.msrdp08.workers.dev/en/ has been observed with reachable production D1, the configured support mailbox, working search and a calculator interaction. Eleven public/access HTTP checks passed. The owner admin allowlist is configured, but signed-in Cloudflare Access administration remains unverified. Cloudflare's production build for b07af0f succeeded; a fresh live health check returned that exact release SHA. DEPLOYMENT.md gives migration, release verification and rollback steps; PRODUCTION_READINESS.md states remaining acceptance work.

Bundled snapshots were fetched 30 November 2026 at 21:24:01 UTC. Live source status subsequently showed successful scheduled refreshes for all six news adapters and ECB FX at 13:45:37 UTC on 2 December, with zero consecutive failures. World Bank's lower-frequency refresh was dated 1 December. This verifies observed refresh activity, not sustained uptime. The six official feeds do not satisfy comprehensive multilingual news. Search Console/billing integration, full tool translations, native review, advanced proposed datasets/simulations, real advertising approval, load testing, screen readers, real devices and live recovery remain outstanding.

The 2 December dependency patch pins transitive ws 8.23.0; both GitHub verification jobs passed with zero reported vulnerabilities. Detailed run links and the limits of public-route checks are in TESTING.md.

The cost scenario in COST_MODEL.md is explicitly a v0.1 model; the added consented event and search traffic must be measured before making a v0.2 budget claim.
