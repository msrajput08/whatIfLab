# Production service acceptance

The requested deliverable is a live production service. This checklist records the current implementation and verification gaps; a successful build or repository push is not final acceptance. As of 2 December 2026, the public service, D1 readiness, a deployed calculator interaction, search and scheduled source refresh have been observed. Cloudflare's production build for b07af0f succeeded and live health returned the same release SHA. Full commercial acceptance is a broader requirement.

| Area | Implemented and checked | Still required for production acceptance |
| --- | --- | --- |
| Calculator service | 36 tools; independent numerical examples and validation; live interest-rate comparison checked | Remaining deployed interactions, real devices and browser matrix |
| Original content | Six sourced explainers with embedded calculations; revision-aware CMS | Owner/editor acceptance and ongoing publishing |
| Search | Published tools, articles, news and reviewed translations; FTS and safe literal input | Live data volumes and load evaluation |
| Data and geography | Dated World Bank/ECB data, all 249 ISO region entries and geographic point/table explorer | Additional local datasets and wider topic coverage |
| News | Six official adapters, bounded ingestion, attribution, deduplication, retries and retractions; all six refreshed successfully at 13:45 UTC on 2 December with zero consecutive failures | Sustained refresh history; broader multilingual local coverage and rights |
| Localization | Five partial interface previews and a full article review/publication pipeline | Full tool/UI translations and independent native review; no production translations seeded |
| Usage/performance | Opt-in events, aggregates, sessions, selected-country/language reports and Web Vitals means | Real field samples; p75 reporting is not implemented |
| Trends | Connected-source counts and consented calculation counts with explicit scope | Actual sustained traffic; not worldwide trend measurement |
| Advertising | Gated publisher/CMP/placement loader, ads.txt, withdrawal and kill switch | Real publisher approval, domain and CMP account validation; no revenue |
| Admin/security | Signed JWT validation, allowlist, revision guards, bounded inputs, API limits and audit trail | Actual Access/MFA/alternate-host verification and account policies |
| Operations | Live D1 readiness and source status; failure/budget alerts and scheduled retention implemented | Account alerts/recipients, backup/restore and incident exercise |
| Quality evidence | 191 unit tests, nine deployment tests, 65 Worker/D1 checks, 111 static pages, 4,206 local links/assets; 11 public/access HTTP checks | Load tests and manual accessibility review |
| Repository | Feature branch and PR #1; source-level CI | Explicit main merge scope and verified release configuration |

## Information needed for the live setup

The owner supplied https://whatiflab.msrdp08.workers.dev, support minty.12.shar@gmail.com and admin msrdp08@gmail.com, and connected GitHub to Cloudflare. These public values are now configured. The latest production build for b07af0f succeeded after earlier failures; live health confirms that deployed revision. The release script resolves the actual D1 ID, applies pending migrations before deployment and verifies live routes afterward; the base zero ID is a local placeholder and is not passed to deployment. See DEPLOYMENT.md for the required npm run deploy command and D1 permission. Cloudflare Access configuration and successful signed-in administration still need verification. Do not post credentials in repository files or ordinary chat.

## Acceptance order

Provision the intended database and Access application; set matching build/runtime origin and environment; apply all migrations; deploy the tested revision; verify live public and admin routes, source refresh, consent, retraction and restoration; then complete the remaining language/content/advertising criteria for the master brief. Approval of a production objective does not provide missing account credentials or confer publisher rights.
