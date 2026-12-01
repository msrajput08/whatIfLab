# Security implementation and review

## Threat boundaries

Public calculator inputs, share fragments, query parameters, upstream feeds and editorial content are untrusted. Authentication headers are not trusted simply because they exist. The Worker validates an RS256 Cloudflare Access JWT against the configured team JWKS, issuer, audience, expiry and required claims, then checks a separate email allowlist. Missing configuration, anonymous requests and forged tokens fail closed. Test key injection exists only as a function argument used by tests, not an HTTP feature.

Admin mutations require same-origin JSON, a 32 KiB streamed-body limit and a per-editor minute limit. D1 statements bind values. Editable stories/articles use expected revisions and atomic conditional audit entries, returning 409 for a losing concurrent update. Source refresh cannot silently overwrite a correction or republish a retraction. D1 news failures return 503 rather than using a stale bundled record.

Provider fetches require approved HTTPS hosts, no embedded credentials or custom ports, a 10-second deadline, at most 2 MB and manual redirect rejection. XML DTD/entity input is rejected. Rendered text is escaped; editorial bodies are plain text. Public pages use CSP, nosniff, a restricted referrer policy and disabled camera/microphone/geolocation permissions. Only embed routes permit external framing. Production adds HSTS. Admin responses are no-store/noindex.

## Findings fixed during review

| Finding                                                                              | Resolution and evidence                                                                                                          |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Concurrent edits could overwrite each other or leave misleading audit rows           | SQL revision compare-and-update plus conditional audit insert; Worker integration verifies one 200, one 409 and one audit record |
| News fallback could republish a previously retracted record during a database outage | News fails closed with configured D1; explicit outage integration checks                                                         |
| `redirect: error` unsupported in the actual Worker fetch runtime                     | Manual redirect handling; exercised through workerd integration                                                                  |
| Per-run quota plus stored validators could skip unprocessed stories                  | Changed-record filtering and clearing validators for incomplete batches                                                          |
| Mixed country snapshots could display the newest fetch as if all data were fresh     | Preserve per-indicator provenance and report oldest fetch/mixed mode                                                             |

Review included a bounded independent agent inspection of sources and selected editorial/data paths, followed by implementation and regression checks. It was not an external penetration test, comprehensive independent certification or a production infrastructure audit.

## Residual risks and owner tasks

The actual Cloudflare Access application, session policy, MFA, account permissions, WAF/rate controls, secret management and deployment environment are not configured or verified. No public production endpoint exists. Application search and analytics have expiring per-network minute quotas; account-wide WAF/abuse policy and load testing remain operational work. A 50 ms CPU limit and ingestion quotas are not a complete account spending cap. Monitor upstream rights/accuracy and review dependencies; an audit reporting zero known vulnerabilities does not prove absence of defects.

Do not commit `.env`, `.dev.vars`, tokens, Access JWTs or personal exports. Configure a private vulnerability-reporting channel before launch; do not place credentials or exploit details in public issues. Rotate a compromised secret at its issuer, revoke affected access, pause the site if needed, preserve relevant audit records and redeploy a reviewed version. Back up D1 before schema changes; refer to [DEPLOYMENT.md](DEPLOYMENT.md) for rollback.

## Commercial paths

Analytics requires same-origin JSON, explicit consent, a 2 KiB body bound, registered event types, constrained route paths and finite metric values. Search is capped and literal token quoting prevents user FTS operators. Query strings and calculator values are never stored by the collector. Minute limits store short-lived hashed network identifiers, not raw IPs; hashing is not a guarantee of irreversible anonymity. Scheduled cleanup removes expired rate records, dedupe IDs after seven days, session hashes after 30 days and aggregates after 90 days.

Translation publication uses expected revisions, a reviewer confirmation, unchanged reviewed text and an atomic source-revision guard. Source mutation triggers withdraw stale translations from the full-text index. Real account identity and independent editorial/native-language judgment remain necessary.
