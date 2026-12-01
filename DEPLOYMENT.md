# Deployment and rollback

**No public deployment has succeeded or been attempted with production credentials.** The tested preview was local. The zero D1 ID, `.invalid` origin and disabled ingestion are deliberate blockers. Creating or changing a paid account, DNS, live database or production release needs owner authorization.

## 1. Establish the review branch

Target repository: [msrajput08/whatIfLab](https://github.com/msrajput08/whatIfLab). The owner authorized repository publication. A README-only baseline is on `main`; all implementation is on [`feat/global-platform`](https://github.com/msrajput08/whatIfLab/tree/feat/global-platform), reviewed through [draft PR #1](https://github.com/msrajput08/whatIfLab/pull/1).

The remote implementation tree was verified against the tested local source. Review the PR and its CI checks before merging. No application deployment or production merge is implied by publishing source.

## 2. Create a separate staging deployment

1. Use a Cloudflare account authorized by the owner. Decide the plan/budget before provisioning; see [COST_MODEL.md](COST_MODEL.md).
2. In an authenticated checkout, create D1 with `npx wrangler d1 create whatif-lab` and place the returned ID in `wrangler.jsonc`. For distinct staging/production, use separate config files, Worker names and database IDs; this repository does not automatically provision multiple environments.
3. Set `PUBLIC_SITE_URL` in the build environment and Wrangler vars to the same real HTTPS staging origin. Set `ENVIRONMENT=staging` in both the build shell and Worker vars, and keep ingestion disabled initially. For local secrets use ignored `.dev.vars`; do not commit actual values.
4. Install and verify with README commands. Export `PUBLIC_CONTACT_EMAIL` to a monitored mailbox for the production build. Inspect the generated contact page.
5. Apply migration to the intended database: `npx wrangler d1 migrations apply whatif-lab --remote`. Confirm the account/database before running it. The migrations add schema, search/analytics/review triggers, official source configuration and six original educational articles. They do not import test fixtures or bundled news into production.
6. Create Cloudflare Access self-hosted applications protecting both `/admin*` and `/api/admin*`. Require the approved identity provider, explicit users and MFA. Add Worker secrets using `npx wrangler secret put ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ADMIN_EMAILS`. The team domain must be an HTTPS `*.cloudflareaccess.com` origin, with no trailing slash.
7. Run `node scripts/preflight.mjs`; it checks database ID, HTTPS build/runtime origin and built artifacts. It does not prove Access or DNS is correct. Run `npm run deploy` only with the approved credentials and release decision.
8. Check real URLs and Access behavior below. Then, after reviewing source terms, set `INGESTION_ENABLED=true` and deploy the approved config. The next scheduler invocation fetches current records. Inspect jobs/provider health; do not import old bundled news as if it were current.

## Environment reference

| Setting                                            | Where                  | Purpose                                                         |
| -------------------------------------------------- | ---------------------- | --------------------------------------------------------------- |
| `PUBLIC_SITE_URL`                                  | Build and Worker vars  | Exact HTTPS origin for canonical, sitemap and server links      |
| `PUBLIC_CONTACT_EMAIL`                             | Build                  | Monitored public support/corrections mailbox                    |
| `ENVIRONMENT`                                      | Build and Worker vars  | `staging` or owner-approved `production`; crawler/HSTS behavior |
| `INGESTION_ENABLED`                                | Worker vars            | Explicit scheduler activation                                   |
| `MAX_ITEMS_PER_RUN`                                | Worker vars            | Default 60 changed/new story writes; hard clamp 100             |
| `MAX_DAILY_INGESTIONS`                             | Worker vars            | Default 96 admitted runs per UTC day; hard clamp 200            |
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ADMIN_EMAILS` | Worker secrets         | Admin identity verification and allowlist                       |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`    | Deployment environment | Scoped deploy credentials, never browser code                   |
| D1 binding `DB`, asset binding `ASSETS`            | Wrangler config        | Database and compiled static files                              |

## Smoke tests and promotion

Verify `/` redirects, a calculator works with JavaScript, static defaults remain readable without it, invalid input is explained, share/export actions work, missing paths return 404, and embeds alone can be framed. Check country data years, FX source date, stale-source notices and an actual successful scheduled job. Confirm anonymous/forged admin access is denied and one allowed account can edit a draft. Verify a correction/retraction stays effective after refresh.

Inspect `/robots.txt`, `/sitemap-index.xml`, the English and article sitemaps, HTML canonicals and noindex behavior. Test denied Access at the direct Worker URL as well as the custom domain. Verify unauthorized APIs cannot be reached by alternate hostnames. Test keyboard/screen-reader flows and real mobile browsers. Configure provider-error, Worker-error and budget alerts with actual recipients. Perform an authorized load test and backup/restore drill.

For production, review `PRODUCTION_READINESS.md`, set a production database/origin and `ENVIRONMENT=production` in both build and runtime, rebuild, rerun checks, and obtain the owner's release approval. Domain routing and certificates must be validated. Advertising activation remains a separate account/CMP verification step; follow MONETIZATION.md.

## GitHub Actions

`ci.yml` verifies feature pushes and PRs. The first implementation push and PR checks both passed; inspect the PR for the current head result. `deploy.yml` is manual `workflow_dispatch`, not automatic main-branch deployment. Configure the GitHub `production` environment with a required reviewer, allowed branches and scoped Cloudflare secrets before enabling it. The environment label alone does not enforce approval. Manual workflows generally need to be present on the default branch before the GitHub UI exposes them.

## Rollback

Record the known-good Worker version, Git commit and database backup before release. Pause ingestion if its output is suspect. Roll back the Worker to the known-good version through Cloudflare's deployment interface, or redeploy the recorded commit with the matching config. Worker rollback does not undo database changes. This first migration is additive/idempotent; future incompatible schema changes require a backward-compatible migration plan. Restore D1 only from a validated backup/time-travel point after reviewing lost writes. Recheck retraction/audit state, identity enforcement, public routes and scheduler before reopening traffic.

## Additional release checks

Before public release, verify server-rendered `/en/search/` finds the seeded explainers and actual ingested stories, draft/retracted content is absent, and `/api/health` proves schema availability. Observe that no analytics event is sent before opt-in, that withdrawal stops subsequent events, and that events never include inputs/query text. A missing publisher configuration must return `ads:null` from `/api/config`.

Test an actual translated draft → review → publish → source edit cycle with the owner’s authorized editor. Verify route, search, hreflang and sitemap withdrawal after the source edit. Ingestion cron also runs retention cleanup when downloads are disabled; do not disable the scheduled trigger while analytics is active without providing another cleanup schedule. Run staged migration/restore tests with the actual account.
