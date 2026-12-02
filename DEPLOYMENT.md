# Deployment and rollback

The owner selected https://whatiflab.msrdp08.workers.dev and connected GitHub to the Cloudflare Worker named `whatiflab`. The feature branch is `feat/global-platform`; main is not merged. The public site, D1 readiness and scheduled source refresh have been observed live. GitHub verification and Cloudflare's production build for b07af0f passed, and live health returned that exact release SHA. Require those checks again for each release.

## Cloudflare Workers Builds

In **Workers & Pages → whatiflab → Settings → Build**, use:

| Field | Value |
| --- | --- |
| Repository | msrajput08/whatIfLab |
| Production branch | feat/global-platform |
| Root directory | repository root |
| Build command | npm ci && npm run build |
| Deploy command | npm run deploy |
| Node version | 24 |

The deploy command is required. The default `npx wrangler deploy` does not run the application's database resolution, migrations or release checks. Cloudflare normally installs detected dependencies automatically; the explicit npm ci also guarantees the committed lockfile is used. The separate build command is optional because `npm run deploy` rebuilds after verification; setting it as above also works.

The deployment identity must have Workers Scripts Edit and D1 Edit permission on the configured account. Cloudflare's default generated build token may not include D1 permission. If the log says D1 access is forbidden, update the **Build API token** to a token scoped to this account with D1 Edit plus the Workers deployment permissions. Keep credentials in Cloudflare's protected build settings; never paste a token in chat or commit it. The release uses Wrangler's existing authentication; no separate API client or secret copied into source is needed.

Source configuration already contains these non-secret owner values:

| Value | Configuration |
| --- | --- |
| Worker | whatiflab |
| Public origin | https://whatiflab.msrdp08.workers.dev |
| Support | minty.12.shar@gmail.com |
| Admin allowlist | msrdp08@gmail.com |
| D1 database name | whatif-lab |
| Scheduled refresh | every 15 minutes, bounded by per-run/day limits |

The zero database ID in the checked-in base config is never used for release. The deploy script resolves the named database in the configured account, creates it only when absent, and writes the real ID to an ignored temporary config. It does not reset/delete databases or import fixture news. An optional build variable `WHATIFLAB_D1_DATABASE_ID` pins an existing database; a mismatched name/account/ID stops the release.

## Release sequence

1. Validate account, build origin and support address against the committed configuration.
2. Run type checks, unit/deployment tests, a fresh production build, the static site audit, Worker/D1 integration checks and the high-severity dependency audit. All run before any database or Worker mutation.
3. Resolve or create the single named D1 database.
4. Check compiled canonical and crawler metadata against the deployment config.
5. Apply pending D1 migrations before uploading the Worker. A migration failure stops the upload.
6. Deploy the Worker and assets with the resolved D1 binding. Existing dashboard variables/secrets are preserved with `keep_vars`; explicitly configured values take precedence.
7. Check the live release SHA, database readiness, ingestion setting, public/contact/search/sitemap routes, a populated 404 recovery page and anonymous admin denial. A failed smoke check marks the release failed even if upload succeeded; investigate before treating it as a successful release.

Static assets use `not_found_handling: "404-page"` so unknown URLs serve Astro's generated `404.html` with HTTP 404 instead of an empty response. `run_worker_first: true` remains enabled so Worker routing and admin authorization run before asset fallback.

GitHub Actions also performs a Wrangler dry run. The separate **Check live public service** workflow is a read-only check of the currently served release, not a guarantee that the triggering commit has finished deploying; its JSON artifact records the actual served SHA. These checks do not establish native translation quality, screen-reader usability, licensed global news coverage or advertising approval.

## Admin access

The allowlisted email alone does not enable login. Set up Cloudflare Access self-hosted protection for **both /admin* and /api/admin*** on the actual workers.dev hostname. Require the authorized identity and MFA. Configure Worker secrets:

- `ACCESS_TEAM_DOMAIN`: the exact HTTPS team origin ending in .cloudflareaccess.com, without a trailing slash.
- `ACCESS_AUD`: the Access application audience.
- `ADMIN_EMAILS` is already set to the owner email in the config. If choosing to manage it as a Worker secret, remove the same-name plain variable from source first.

Verify an actual sign-in as msrdp08@gmail.com and rejection of another identity. Until Access is configured, the application deliberately denies admin requests. Do not replace this with a public bypass or client-side password.

## Refresh and public acceptance

Ingestion is enabled for this owner-approved production target. On 2 December 2026, all six enabled news adapters and ECB FX showed a successful 13:45 UTC refresh with zero consecutive failures. World Bank's lower-frequency refresh was dated 1 December. Continue checking source status and job history; a ready database or enabled setting alone does not prove that later cron runs succeeded. Do not seed old bundled news as current reporting.

Verify consent opt-in and withdrawal, real data dates, retractions, canonical/sitemap values, deployed calculator interactions and representative mobile/screen-reader flows. Complete an actual backup/restore drill and account alert setup. Advertising remains disabled without approved publisher/CMP configuration and valid consent; see MONETIZATION.md and PRODUCTION_READINESS.md.

## GitHub Actions and local releases

CI verifies feature pushes and PRs. The optional manual deploy workflow calls the same release script and uses the GitHub production environment's Cloudflare secrets. Configure its required reviewers/allowed branches if using that route; a workflow environment label alone does not enforce those settings. The owner is currently using Cloudflare's Git integration.

For an authenticated local release, use Node 24, `npm ci`, and `npm run deploy`. Wrangler must be authenticated to the configured account with D1 write access. Do not change the account or origin through an environment variable alone: mismatches are intentionally rejected. The build derives public metadata from Wrangler values unless explicitly overridden for a non-release build.

## Rollback

Record the previous Worker version, commit and D1 recovery point before promotion. Pause ingestion if its output is suspect. Roll back the Worker through Cloudflare or redeploy the known-good commit and matching configuration. A Worker rollback does not undo database changes. Existing migrations are additive/idempotent; future incompatible migrations require a separate compatibility/rollback plan. Restore a database only after reviewing data loss, retraction state and audit history. Recheck public routes, identity enforcement and scheduled jobs.

References: [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [D1 commands](https://developers.cloudflare.com/d1/wrangler-commands/), [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/).
