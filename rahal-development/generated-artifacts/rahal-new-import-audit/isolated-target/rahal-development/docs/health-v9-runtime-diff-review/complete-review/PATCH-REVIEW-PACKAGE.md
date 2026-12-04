# Health V9 — implementation candidate review

**NOT READY FOR IMPLEMENTATION AUTHORIZATION**

Unapplied, unexecuted candidate. No compiler, test, migration, SQL, qualification runner, deployment or Main operation was run. Only source inspection, document assembly and filesystem hashing were performed. Health and the task remain incomplete.

## 1. Literal unified diff

docs/health-v9-runtime-diff-review/complete-review/complete-implementation.patch

Separate Health history handler sub-diff: docs/health-v9-runtime-diff-review/complete-review/health-history-subdiff.patch

The history sub-diff is an excerpt against the pre-history candidate, not a standalone patch against current source. Its owned history implementation and dependencies are in healthRuntime.ts and the full diff. It is already included in the full patch; do not apply it twice. Apply neither artifact.

The candidate supplies actual phase execution, live source admission, Y0 capture, unchanged pure Health calculation outside Y0, fresh protected Y*, full canonical byte comparison before lookup, canonical namespace persistence and complete-category checks. It supplies Health-only ingress coordination and a protected Health history read. Raw query, PostgreSQL JSON numeric/legacy branch, synthetic no-anchor and fixture Date origins remain distinct. Canonical wrappers never reach the numerical calculator. Captures use private copies and registered source frames; receipts inspect actual returned field descriptors and active phase identity. Capture declares numerical-input-detached, not completed Health execution.

There is no automatic retry, stale fallback, generic revision identity or legacy current-snapshot bridge. The unchanged calculator remains 9.0.0. No AsyncLocalStorage, global PostgreSQL setting or invented maintenance gateway is introduced.

## 2. Exact changed-file list

- artifacts/api-server/src/app.ts
- artifacts/api-server/src/lib/canonicalHealthIdentity.ts
- artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts
- artifacts/api-server/src/lib/healthLiveAdmission.ts
- artifacts/api-server/src/lib/healthPhaseExecutor.test.ts
- artifacts/api-server/src/lib/healthPhaseExecutor.ts
- artifacts/api-server/src/lib/healthProtection.ts
- artifacts/api-server/src/lib/healthRuntime.integration.test.ts
- artifacts/api-server/src/lib/healthRuntime.ts
- artifacts/api-server/src/lib/healthTimestampCell.test.ts
- artifacts/api-server/src/lib/healthTimestampCell.ts
- artifacts/api-server/src/middlewares/garageAccess.ts
- artifacts/api-server/src/middlewares/healthIngress.ts
- artifacts/api-server/src/routes/healthIntelligence.ts
- artifacts/api-server/src/routes/maintenance.ts
- lib/db/migrations/0064_health_identity_format_additive.sql
- lib/db/migrations/0065_health_identity_format_cutover.sql
- lib/db/src/schema/rahal.ts

These are proposed target paths, not changed live files. Candidate copies are under complete-candidate and complete-review/b.

## 3. Exact test-file list

- artifacts/api-server/src/lib/healthPhaseExecutor.test.ts
- artifacts/api-server/src/lib/healthRuntime.integration.test.ts
- artifacts/api-server/src/lib/healthTimestampCell.test.ts

The timestamp fixture tests specify literals independently and include a genuine detached Date, never a string relabeled as a decoded Date. Driver protocol fixtures cover SQLSTATE retention, acknowledged rollback, unknown BEGIN/COMMIT/ROLLBACK, control/pool-capability escapes and unawaited work; they are not native server evidence. Native integration bodies use the existing disposable PostgreSQL harness, actual loaders/field descriptors, HTTP middleware, real source mutations and acknowledged-commit barriers. They cover raw/JSON/synthetic/mixed sources, detached C0 and changed C*, mileage, maintenance, verification, history/tombstones, A→B and A→B→A, entitlement downgrade, reconciliation rollback, same connection, shared-pool negative instrumentation, incomplete categories, history protection and successful control. Conflict bodies cover ordinary writers, REINDEX, transactional index rename with an independently checked actual access-exclusive index lock, quota uniqueness and a protected FK parent; the actor must remain usable.

No test was run. Test budgets are explicitly mechanism-only, not production values or qualification receipts. The FK-parent/quota fixtures alone do not qualify every implicit output/reconciliation FK or uniqueness edge. Fixture APIs, SQL, signatures and assertions have not been compiled or verified.

## 4. Exact proposed migrations

- lib/db/migrations/0064_health_identity_format_additive.sql
- lib/db/migrations/0065_health_identity_format_cutover.sql

Exact SQL is in the full diff and candidate files. Neither migration is installed or registered in the live journal.

**0064 additive:** Preconditions are the existing epoch-bound immutable snapshot schema and an operator-provided bounded transactional launcher. Adds nonnull identity_format with LEGACY default and namespace/canonical-version/digest checks. Existing scores, fingerprints, dates, categories and historical context are not updated. Old full identity uniqueness remains; old omitted-format writers remain LEGACY-compatible. ALTER TABLE takes AccessExclusive protection and validated checks may scan rows. Operator lock/statement budgets are not invented here. Rollback is only compatible before canonical activation; dropping metadata does not establish legacy/canonical equivalence.

**0065 cutover:** Requires real old-binary/in-flight writer drain or exclusion, a compatible rollback binary, qualified provider/budgets and one transaction. Builds separate LEGACY and canonical partial unique indexes, removes old full uniqueness and removes the format default. Canonical key includes motorcycle, epoch, calculation version, format and digest. Ordinary nonconcurrent index builds scan/index data and lock relations. Old readers may ignore the column; old writers fail closed after default/index removal. Restoring a default does not repair their old ON CONFLICT inference. An old full unique index cannot safely represent multiple namespaces/epochs; canonical rows cannot be relabeled, deleted or rewritten to manufacture rollback compatibility. A format-aware rollback binary is required. A flag/shared credential is not exclusion proof.

## 5. Protected-file hash comparison

manifest.json contains separate before/after SHA-256 maps for 1775 tracked files outside documents/assets/memory. Changed protected files: 0. This proves filesystem preservation only, not runtime correctness or a combined qualification population. Active calculator, schema, migrations, existing tests and journal are unchanged. No branch checkout, commit or merge was performed.

## 6. Explanation of every proposed protected-file modification

- app.ts: Health-only ingress replaces unowned mock provisioning/limiter work; non-Health paths retain original middleware calls.
- middlewares/garageAccess.ts: Health access/reconciliation belongs to the owning phase, not a separate preliminary transaction; non-Health behavior is retained.
- routes/maintenance.ts: Stamp actual aggregate/no-anchor branch origins without changing numerical mappings.
- routes/healthIntelligence.ts: Owned source capture/current persistence, unchanged exported DTO helpers and the Health history handler repair. Passport/unrelated history resource behavior is not redesigned.
- lib/canonicalHealthIdentitySchema.ts: Represent actual source kinds/branches and separate detached input from completed execution, preserving fixture compatibility.
- lib/canonicalHealthIdentity.ts: Validate source-cell origin/path and complete source proof instead of mislabeling JSON as raw SQL.
- lib/db/src/schema/rahal.ts: Declare explicit format and namespace-specific indexes/checks for the proposed post-cutover writer; does not activate them.

Other listed production/test/SQL files are additions. No protected file was actually modified. DTOs still omit snapshot IDs, fingerprints, source locators and origin ledgers; old history gets no invented configuration context.

## 7. Unresolved assumptions

1. Candidate code, native SQL/catalog rendering, fixture behavior and compiler/API compatibility are unverified. No PASS or completed runtime repair is claimed.
2. A concrete trusted qualification verifier and its server-bootstrap installation are not supplied. installQualifiedHealthPolicy is a dependency injection hook, not proof from a qualificationId string or TypeScript type. No policy or production budget is installed by default: Health fails closed.
3. Native writer-victim safety is unqualified. Explicit NOWAIT, scoped lock/statement/idle settings and client deadlines are mechanisms, not proof that Health cannot cause another writer to lose a deadlock.
4. Receipt/OID checks depend on the actual pinned Drizzle/pg decoder and ISO DateStyle; literal decoder labels alone cannot prove installed configuration. Unknown descriptors/live Date decoding deny admission.
5. Dependency-local metadata/lineage projection and every opaque/legacy counterexample need independent policy review. Original roots remain unchanged. A retained locator is not a manufacturer/workshop verification claim.
6. Structural readiness checks are not a full attestation of every immutable function, exact predicate, FK trigger or external writer. Verify exact deployed definitions and the qualified writer set before activation.
7. The facade guards its API and source receipts detect missing owned producers. Arbitrary privileged server code can still import global resources; negative instrumentation/import discipline and the exact production call graph remain required. Branding is not a security boundary.
8. Provider transport, late checkout disposal, cancellation, local idle termination, aborted transaction observation and unknown acknowledgements require real qualification.
9. Old-reader/writer exclusion and format-aware rollback are deployment dependencies, not installed infrastructure. Advisory identity arbitration does not fence all old or uncontrolled native writers.

## 8. Deployment/provider dependencies

- Separately approved positive lock, statement, acquisition, delivery and phase budgets; native local idle-transaction support.
- Real trusted qualification verification/installation; no client/config flag as proof.
- Actual checked-out pg client, safe disposal/cancellation and BEGIN/COMMIT/ROLLBACK acknowledgement through deployed transport.
- Verified raw timestamp decoder, returned field metadata and supported timestamp/DateStyle domain.
- Enabled/validated/nondeferrable actual FKs, including correction-same-motorcycle and entitlement-parent relationships.
- Exact immutable snapshot/category definitions, format checks and partial unique predicates.
- Compatible writer set and real old-binary drain/fence before cutover.
- Qualified transactional migration launcher and compatible rollback binary.
- Disposable test database creation/drop privileges and existing signed test-auth harness.

None is asserted provisioned or qualified here.

## 9. Exact commands that WOULD run tests — NOT RUN

Only after separate authorization and candidate application in an isolated review branch with safe disposable database setup:

    NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthPhaseExecutor.test.ts src/lib/healthTimestampCell.test.ts src/lib/healthRuntime.integration.test.ts

The native test explicitly applies the two proposed SQL files only to the harness-created disposable database. It does not register them in the live journal. Existing regression command, also NOT RUN:

    NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthEngine.test.ts src/test/phase9.integration.test.ts

Neither command authorizes/resumes the qualification campaign or constitutes execution evidence.

## 10. Classification

**NOT READY FOR IMPLEMENTATION AUTHORIZATION**

Actual candidate code, SQL and focused test bodies are now reviewable. This does not establish complete/safe runtime closure. Qualified policy installation, native guarantees and unexecuted code/tests remain unresolved. Do not apply, execute, activate migrations, change Main, resume qualification or mark Health/the task complete.
