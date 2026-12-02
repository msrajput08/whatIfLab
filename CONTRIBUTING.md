# Contributing

Use feature branches and reviewable commits. The owner's instruction requires explicit approval before directly writing or merging to main. Do not deploy production, enable paid services or publish advertising as an incidental development step.

Use Node 24, `npm ci` and the verification commands in README. Format TypeScript/Astro/CSS with the repository Prettier configuration. Keep dependencies pinned and assess updates separately. Do not commit generated `dist`, local D1 state, test artifacts, credentials or environment secrets.

For a tool, add a pure calculation with a clear input schema, meaningful constraints, units, precision policy, assumptions and a manually reasoned worked example. Use an independent expected result and relevant boundary cases. Test what the user needs to trust, not private implementation details. Never make up local tax rules, rates or source observations.

For a source, follow DATA_SOURCES.md. For editorial changes, maintain attribution, source/update dates and correction history. For translations, preserve mathematical meaning and complete native review before enabling indexed locale routes. Avoid public feature claims that exceed working code.

A PR should explain the problem and resulting behavior, architecture, affected areas, test evidence, data migration and config changes, residual limitations and rollback. Use the prepared description in `docs/PR_DESCRIPTION.md` as a starting point, updating status to match actual operations. Do not report an unpublished commit, failed test or nonexistent deployment as successful.
