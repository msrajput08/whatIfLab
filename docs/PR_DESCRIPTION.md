# PR: Build WhatIf Lab calculator and source-discovery foundation

The empty repository has no usable application. This change adds 36 validated browser calculators, dated country/FX comparisons and an attributed official-source feed in a responsive Astro interface, with a Cloudflare Worker/D1 backend and authenticated editorial administration.

## Architecture and affected areas

- Static pages and small client modules keep calculations local and crawlable.
- Worker source ingestion, datasets, editorial routes and D1 migration preserve provenance and corrections/retractions.
- Access JWT verification, same-origin writes, revision conflicts and audit records protect administration.
- Six interface shells are available; only English content is complete. Partial locales and source-discovery pages remain noindex.
- Build/CI/deployment scripts, all requested repository documents and local verification evidence are included.

## Validation

183 unit tests, 32 actual Worker/D1 integration checks, typecheck, build, dependency audit and static audit passed locally. Build produced 106 HTML pages with 3,159 checked local links/assets and 36 valid JSON-LD blocks. Browser observations covered four page compositions at seven widths and four static axe audits. See TESTING.md for precise limits; this is not a claim of complete accessibility/security certification or a GitHub Actions result.

## Configuration and migration

Use Node 24 and `npm ci`. Set the actual D1 ID and matching build/runtime PUBLIC_SITE_URL; provide PUBLIC_CONTACT_EMAIL for production. Admin requires ACCESS_TEAM_DOMAIN, ACCESS_AUD and ADMIN_EMAILS as runtime secrets. Apply `migrations/0001_initial.sql` to an authorized database. Keep ingestion disabled until sources and deployment are reviewed. No secrets or test fixtures are production data.

## Known limits and release

No live deployment, general world newsroom, full translated catalogue, active analytics, CMP or advertising integration. GDELT is disabled; NASA/USGS coverage is narrow. Local browser/performance tests do not replace deployed smoke, load, screen-reader or operational testing. See PRODUCTION_READINESS.md. Owner approval is required for merging/main changes and production release. Roll back the Worker separately from D1, preserving a database backup and correction/audit state; detailed steps are in DEPLOYMENT.md.

Published as [draft PR #1](https://github.com/msrajput08/whatIfLab/pull/1). Deployment and commercial launch remain pending.
