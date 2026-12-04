# RAHAL Task 15 — Shared application foundations

## Scope and identity

Implemented in the current Main Version workspace on Git branch
`chore/dev-workspace-auth-hardening`. The incoming HEAD was
`f63bee49c7487226787a3290345f5594eb9b23d4`, tree
`391da8e188d265e76601b3951aa8824832066dec`; the 4,675 source entries matched
the reconciled Task 14 candidate byte for byte and by mode. The finished
candidate has 4,699 source entries, with 8 modifications and 24 additions.
The two manifest volumes verify independently; their union differs from the
incoming manifest in exactly the 32 files listed in `changed-files.tsv`.
The same hashes bind the tested candidate to the delivered source.

## Production changes and focused verification

| Area | Change | Evidence |
|---|---|---|
| Map | Public search and all authenticated external provider paths resolve through one test-injectable provider factory. Public resolution passes no actor; authenticated resolution passes the requesting actor. Real authenticated transport still goes through `accountFetch` and the deletion-state check. Fixture installation is rejected outside test or in deployment. | Phase 13: 9/9, including all six originally failed scenarios. Tests assert anonymous/owner identity and no provider invocation after a foreign motorcycle is denied. |
| Maintenance | The HTTP read model combines the owner-scoped motorcycle lookup and its saved configuration with a left lateral join. The owner/deleted filters, 404/409 distinctions, selection limits, calculations and separate Health/transactional path are preserved. | Phase 7: 12/12. A read-only SQL trace on the disposable incoming source reproduced the original seven-query result and failure. The corrected regression records six queries at 3 and 204 facts and on repeat, with two for the foreign-owner 404. It checks that the guard remains and the separate configuration query is gone. |
| External egress | The fixture's fetch guard allows only the registered loopback origin, rejects external or differently scoped URLs, and disables redirect following. The test process and its disposable PostgreSQL run in a separate kernel network namespace. | Guard: 2/2; initial receipt confirms only `lo` active, IPv4 `ENETUNREACH`, IPv6 `EAFNOSUPPORT`, PostgreSQL stopped after the run. No provider transport, live database or R2 access. |
| Generated API | 22 new generated Zod types and four modified generated client/validator/index files. Reviewed scanner consent, upload ticket and binary upload; existing deletion request/status and disabled legacy operation; restore flag and scanner analysis contract. No edits to OpenAPI or manual client transport. | Candidate mapping and full diff; 3/3 contract probes before publishing; exact isolated regeneration afterward. No account-deletion lifecycle implementation. |

The seven traced maintenance statements were the deletion guard, motorcycle,
saved configuration, facts, conflicts, display history and grouped occurrence
summary. The original unattended run recorded only the count. This package's
full seven-statement trace is from an instrumented copy of the exact incoming
source, with only the test trace statement added. The final affected suite
ran once against the actual changed source: 3 files, 23 tests, exit 0.

## Compiler, dependencies and lint

- Compared the initial failing commit `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4`,
  incoming `f63bee49`, and candidate in disposable source copies with the same
  Node 22.23.5 and TypeScript 5.9.3 toolchain and remapped workspace links. The
  **same 846 diagnostic records** exist in all three after replacing only
  the absolute scratch roots. Exact location, code and message are in
  `compiler-comparison.json`; no TypeScript exclusions or settings changed.
  TS7006 (501), TS2307 (223) and TS6059 (83) dominate; the remaining codes
  account for 39 records. The archived Health imports and their consequences
  were not changed. The full API check remains nonzero; library references,
  Expo Location build and mobile typecheck passed.
- The incoming dependency change is not 91 package upgrades. Relative to
  the historical branch tip, the semantic review records 50 added package
  records, no changed or removed package records, and 91 added, 53 removed,
  one modified peer snapshots. The two relevant importers are Orval
  (`lib/api-spec`) and Expo Location (`lib/expo-location`), where pnpm's shared
  peer resolution selected TypeScript 6.0.3 rather than 5.9.3 in some contexts.
  The API/root compiler is still 5.9.3. The already-committed Expo lint fix
  supplies ESLint 8.57.1 and the scoped `zod-validation-error` 4.0.2 pin for
  React Hooks 7.1.1: that plugin imports `/v4`, which the previously resolved
  3.x package does not export. Application Zod remains 3.25.76.
- The peer-preserving lockfile candidate was evaluated in an isolated
  installation and rejected: it drops needed snapshots, including the
  `@replit/connectors-sdk@0.4.1` root dependency. The current lockfile initially
  failed strictly offline because its required package tarball was missing
  from the store. A clean isolated frozen install using the configured
  registry succeeded with scripts disabled. Existing peer contexts were
  retained; no lockfile, manifest, override, or local dependency install was
  changed in the source workspace by Task 15.
- Expo Location lint exited 0 against both source states using the same
  frozen dependency context: exactly 133 matching `prettier/prettier`
  warnings, zero errors, no severity changes. The historical first lint run
  lacked ESLint and is not treated as a passing or comparable warning
  inventory. Raw intermediate and final receipts are included.

## Protected Health and qualification

The historical Phase 9 output records two failures with actual 503 and
expected 200 (concurrent recalculation and request-view-context scenarios).
PostgreSQL records eight `sync_owner_state` row conflicts at the matching
interval, with the failing `FOR UPDATE NOWAIT` statement. The protected
`healthPublicationOwner.ts` lock is non-waiting by contract. In
`healthIntelligence.ts`, producer-side publication acquires the lock and each
coalesced caller does a fresh authorization transaction and independently
acquires it; the handler maps a failed attempt to `HEALTH_UNAVAILABLE` 503.
This proves real lock conflicts and explains a source path to the observed
status. The logs do not prove the identity or ordering of every conflicting
lock holder. No Health assertion, locking behavior, or deployment configuration
was changed, and the Health suite was not rerun. Resolution requires a
separately authorized Health decision.

U1 remains CLOSED, U2 OPEN, and U3/U4 inactive. Native qualification was not
run. Application admission remains CLOSED, native materialization REFUSED,
capacity NOT_RESERVED, and accounting incomplete. No protected Health,
schema/migrations, account-deletion implementation, task, legal, or CI
workflow source changed.

## Tooling and publication boundary

Tooling checks passed: 48 CI tooling tests, 16 source-manifest tests and
4 generated verifier tests; canonical mirrors, CI command validation,
manifest create/verify, exact generated freshness and complete diff
whitespace checks. The source package has all changed files, all 8
before-images, the complete unified diff, manifest hashes, raw receipts and
the read-only preservation receipts.

Pre-delivery branch, HEAD/tree, staged entries and binary index SHA matched
the sealed baseline; six historical inputs also kept their exact hashes.
GitHub readback confirmed development
`9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4` and Main
`f53eabb3c6a552b603d9d169a146281a765d2f86`, both unchanged. Local HEAD was
two commits ahead before the Task 15 platform checkpoint. No push was
performed. Task 14 already established that the workspace write guard
rejects staging before it opens `index.lock`; this task did not bypass or
replay that unchanged restriction. Therefore there is no same-commit GitHub
Actions result, no unified Post-Push Review and no automatic repair cycle.
Library and affected integration passes do not constitute a full CI PASS.
