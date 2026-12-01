# Production service acceptance

The requested deliverable is a live production service. This checklist records the current implementation and verification gaps; a successful build or repository push is not final acceptance. No live deployment is verified yet.

| Area | Implemented and checked | Still required for production acceptance |
| --- | --- | --- |
| Calculator service | 36 tools; independent numerical examples and validation | Deployed interactions, real devices and browser matrix |
| Original content | Six sourced explainers with embedded calculations; revision-aware CMS | Owner/editor acceptance and ongoing publishing |
| Search | Published tools, articles, news and reviewed translations; FTS and safe literal input | Live data volumes and load evaluation |
| Data and geography | Dated World Bank/ECB data, all 249 ISO region entries and geographic point/table explorer | Additional local datasets and wider topic coverage |
| News | Six official adapters, bounded ingestion, attribution, deduplication, retries and retractions | Live cron; broader multilingual local coverage and rights |
| Localization | Five partial interface previews and a full article review/publication pipeline | Full tool/UI translations and independent native review; no production translations seeded |
| Usage/performance | Opt-in events, aggregates, sessions, selected-country/language reports and Web Vitals means | Real field samples; p75 reporting is not implemented |
| Trends | Connected-source counts and consented calculation counts with explicit scope | Actual sustained traffic; not worldwide trend measurement |
| Advertising | Gated publisher/CMP/placement loader, ads.txt, withdrawal and kill switch | Real publisher approval, domain and CMP account validation; no revenue |
| Admin/security | Signed JWT validation, allowlist, revision guards, bounded inputs, API limits and audit trail | Actual Access/MFA/alternate-host verification and account policies |
| Operations | D1 readiness probe, source status, failure/budget alerts and scheduled retention | Deployment, account alerts/recipients, backup/restore and incident exercise |
| Quality evidence | 191 unit tests, 65 Worker/D1 checks, 111 static pages, 4,206 local links/assets | Deployed smoke/load tests and manual accessibility review |
| Repository | Feature branch and PR #1; source-level CI | Explicit main merge scope and verified release configuration |

## Information needed for the live setup

Owner domain choice (a Cloudflare workers.dev URL can be used initially), monitored public support email, authorized admin email, and access to the intended Cloudflare account. No credentials should be posted in repository files or ordinary chat. The current `.invalid` origin and zero D1 ID are deliberate preflight blockers, not a usable production configuration.

## Acceptance order

Provision the intended database and Access application; set matching build/runtime origin and environment; apply all migrations; deploy the tested revision; verify live public and admin routes, source refresh, consent, retraction and restoration; then complete the remaining language/content/advertising criteria for the master brief. Approval of a production objective does not provide missing account credentials or confer publisher rights.
