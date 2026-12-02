# Verification evidence

Recorded local verification began on 30 November 2026 UTC (1 December in India). Machine logs are in [docs/evidence](docs/evidence); only trailing whitespace was normalized for Git. These files describe local execution. Independently, the implementation commit `593d5ff50852249036868eb7ef807e642b7af161` passed both [push CI](https://github.com/msrajput08/whatIfLab/actions/runs/46510484902) and [PR CI](https://github.com/msrajput08/whatIfLab/actions/runs/46510506954) on GitHub. Those original runs did not verify production. Later live observations are recorded below.

| Check                        | Result                                                                       | Evidence                                     |
| ---------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------- |
| Astro/TypeScript             | Zero errors, warnings or hints                                               | `typecheck.txt`                              |
| Unit tests                   | 191 passed in three files                                                      | `unit-tests.txt`, `tests/`                   |
| Production build             | 111 HTML pages generated                                                     | `build.txt`                                  |
| Static page audit            | 4,206 internal links/assets checked, 36 JSON-LD blocks, zero reported errors | `site-audit.txt`, `scripts/audit-site.mjs`   |
| Actual Worker/D1 integration | 65 checks passed                                                             | `integration.txt`, `scripts/integration.mjs` |
| npm dependency audit         | Zero reported known vulnerabilities at verification time                     | `dependency-audit.json`                      |

## Numerical coverage

Each of the 36 tools has a separately supplied reference example, a valid default result, missing-input rejection and non-finite-input rejection. Other cases cover zero-interest amortization, balance closure, interest sensitivity, percentage edge cases, valid calendar dates/leap-day age conventions, fuel units, grade weighting and cricket overs-as-balls parsing. Reference tests do not establish suitability for every personal financial or scientific decision; the page's stated assumptions remain essential.

## Worker integration

Miniflare runs the bundled Worker and a fresh D1 database. Tests apply migrations twice, authenticate a genuinely signed ephemeral JWT, reject unsigned/anonymous/invalid-origin requests, exercise category/article publication, verify concurrent write conflicts and audit counts, ingest deterministic provider fixtures, retract a story, refresh it without republishing, enforce the daily budget, store reviewed translations, block advertising activation, check datasets and simulate D1 news failure. Fixtures and ephemeral keys never enter deployed source data.

The script uses the conversion adapter required by the installed Miniflare API. Expected `request_failure Error` log lines come from intentional database-outage cases, not ignored test failures. Outbound integration fetches are intercepted; this does not certify live provider uptime.

## Browser observations

A Chromium local preview was exercised through the browser UI. Calculator zero-rate behavior, explicit scenario-share opt-in, independent Germany/Arabic/JPY preferences, RTL layout, Brazil/Canada comparison and ordinary navigation were observed. Four compositions (home, calculator, country comparison, news) were inspected in a QA harness at widths 320, 375, 390, 768, 1024, 1440 and 1920: 28 combinations, with no document-level horizontal overflow. Navigation intentionally supports its own horizontal scrolling.

An axe-core 4.14.1 audit on four desktop static compositions reported:

| Composition        | Violations | Passing rules | Incomplete/manual-review rules |
| ------------------ | ---------- | ------------- | ------------------------------ |
| Calculator         | 0          | 29            | 1                              |
| Home               | 0          | 27            | 2                              |
| Country comparison | 0          | 28            | 1                              |
| News               | 0          | 25            | 1                              |

The static news accessibility fixture did not include the injected live feed. These results are not WCAG certification. NVDA, VoiceOver, JAWS, Firefox, Safari, real iOS/Android devices, every locale and every public action have not been exhaustively tested. Pending manual accessibility checks include reading order, focus announcements after calculation, dynamic feed content and all admin interactions.

QA scripts write only to local `dist/client/__qa`. Run a clean `npm run build` before packaging/deployment to remove them. They are not production routes. No local browser screenshots containing private information are included.

## Performance measurements

The final recorded build produced a 328,709-byte Worker bundle. Recorded gzip sizes: shared CSS 4,463 bytes, main calculator module 15,420 bytes, shared site module 7,260 bytes, data-tool module 1,924 bytes, admin module 2,466 bytes; Worker-page public runtime 11,732 bytes. These are file-size measurements, not end-to-end network totals or latency. Client bundles can import other chunks. Build elapsed time was about 1.3 seconds in this environment, not a user-performance metric.

No production CPU distribution, cache ratio, load test, Lighthouse score, real-user Core Web Vitals, availability history or revenue data exists. Validate those on an approved staging deployment before commercial launch.

## Reproduce

Use the verification commands in README with Node 24. Rebuild after changing source before running integration or the static audit. Keep failures visible; do not update reference outputs merely to make a failing formula test pass. Broaden testing when a change introduces a new risk, not by treating a repeated identical run as independent evidence.

## Commercial checkpoint evidence

The `phase2-*` logs in docs/evidence supersede earlier count/size evidence. Tests additionally cover FTS publication/retraction, safe query syntax, category preservation, complete translation review/publish/source-invalidation, localized search and sitemaps, consent-only collection, event idempotency, invalid metrics, measurement/ad gates, homepage news pause and schema-aware readiness. All provider integration responses are fixtures in an ephemeral database; actual source snapshots are separate.

A local Chromium UI session observed mixed search results and the article-only filter, an original explainer with headings/sources, its embedded interest-rate comparison changing from a 119.42 difference to 0.00 when both rates were set to 5%, privacy opt-in and later withdrawal, hidden ad option without configuration, the six-article listing and geographic search returning Germany. Server consent/deduplication semantics are independently exercised in D1 integration tests. No live Google ad/CMP account was used.


## Production deployment patch — 1 December 2026

Commit `eb684f24f8378f900f7d79ab1d9406f2f69b8c8e` passed both [push CI](https://github.com/msrajput08/whatIfLab/actions/runs/46642156795) and [PR CI](https://github.com/msrajput08/whatIfLab/actions/runs/46642166214). This run includes 191 unit tests, nine additional Node deployment tests, 65 Worker/D1 checks, the build/static audit, dependency audit and a successful Wrangler deployment dry run.

Deployment tests check existing-database reuse, first-create idempotence, concurrent creation, authorization failures without accidental creation, pinned database/account mismatches, owner metadata, placeholder rejection and stale-release health rejection. These tests use injected database operations; they do not claim a real account was provisioned.

The Cloudflare build associated with this commit failed. The owner's supplied earlier log showed no package/dependency discovery and the default npx wrangler deploy command, which could not locate static assets. Build branch/root/commands must be corrected in Cloudflare; successful GitHub CI or a dry run is not a successful live release.


## Live service and security checkpoint — 2 December 2026

Commit `b07af0f614548701fd6c7494892a3337452fc448` passed [push CI](https://github.com/msrajput08/whatIfLab/actions/runs/46898842891) and [PR CI](https://github.com/msrajput08/whatIfLab/actions/runs/46898854529): 191 unit tests, nine deployment tests, 65 Worker/D1 checks, zero type errors/warnings, 111 HTML pages, 4,206 checked links/assets, Wrangler dry run and zero reported dependency vulnerabilities. A targeted override updates Miniflare's transitive `ws` from 8.21.0 to 8.23.0 for [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr); other lockfile package versions were unchanged. The production release script now runs the high-severity audit before any Cloudflare mutation.

The [public-route probe](https://github.com/msrajput08/whatIfLab/actions/runs/46898842875) passed all 11 checks: health, homepage, contact, robots, sitemap, search, news, status, denied anonymous admin page/API access and missing-page status. It records the release actually served and does not require the concurrently deploying triggering SHA. At this checkpoint the missing-page response had HTTP 404 but no body; the subsequent asset configuration and strengthened post-deployment smoke check address that observed gap.

Live browser observations confirmed the production interest-rate calculation changes from a 119.42 monthly difference to zero when both rates are 5%, mixed published search results, the owner's support mail link and public source status. All six enabled news adapters and ECB FX reported a successful 2 December 13:45:37 UTC refresh with zero consecutive failures. World Bank's lower-frequency successful refresh was dated 1 December. GDELT remains disabled. These are point-in-time observations, not an uptime guarantee.

Cloudflare's [production build c9521ce9](https://dash.cloudflare.com/a9dc3704dcdda05a508c3d5b1ef9acba/workers/services/view/whatiflab/production/builds/c9521ce9-07f2-45ed-99a2-250bc62b7dd5) subsequently reported success for b07af0f. A fresh public probe also returned that exact release SHA, ready D1 and all 11 passing routes. Earlier failed/preview build states must not be substituted for the current production result. Signed-in Cloudflare Access administration, real-device/screen-reader review, load and backup/restore exercises, publisher/CMP approval and native-reviewed language coverage are not established by these checks.
