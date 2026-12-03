# RAHAL Phase 5 — Verified Manufacturer Knowledge Foundation

## A. Implementation Summary

**PASS.** Phase 5 adds additive PostgreSQL/Drizzle storage plus a private authenticated API for manufacturer sources, immutable source versions, extracted chunks, structured facts, lifecycle transitions, and explicit source conflicts. Existing `motorcycle_sources.id` values and `maintenance_schedules.source_id` foreign keys are retained; catalog sources may have a nullable `motorcycle_id`. Full AI/RAG, embeddings, maintenance intelligence, Passport, marketplace, payments, communities, and later phases remain intentionally excluded.

## B. Knowledge Architecture

The chain is `motorcycle_sources -> manufacturer_source_versions -> manufacturer_extracted_chunks` and `motorcycle_sources -> manufacturer_facts`. Facts may cite an extracted chunk, and `manufacturer_fact_conflicts` records disagreements without selecting a winner.

## C. Source Model

`motorcycle_sources` remains the compatibility root and now stores manufacturer, model, optional model year, engine/variant/market/language applicability, document identity, URL, retrieval/publication metadata, provenance type, checksum, lifecycle status, and verification state. A source may be a catalog source with no user motorcycle link.

## D. Source Versioning

`manufacturer_source_versions` gives every retrieved/uploaded content version its own ID, version number, SHA-256 checksum, retrieval/effective/superseded dates, storage metadata, lifecycle status, and verification state. Historical rows are retained; `(source_id, content_checksum)` and `(source_id, version_number)` are unique. Catalog source duplicate content is guarded by the `(manufacturer, content_checksum)` unique index on `motorcycle_sources` (NULL checksums remain allowed).

## E. Provenance

URL/manual/portal/legacy/unknown provenance is controlled by a database check. Legacy rows are explicitly backfilled as `LEGACY_IMPORT` and `UNVERIFIED`; no legacy row is upgraded to verified.

## F. Applicability

Sources carry exact manufacturer/model/model-year applicability when known and may be catalog records without a motorcycle link. When `motorcycle_id` is present, a PostgreSQL trigger rejects a source whose denormalized applicability does not exactly match that motorcycle.

## G. Market/Region

`market` is explicit and defaults to `UNKNOWN`; it is included in the applicability index.

## H. Language

`language` is persisted and defaults to `UNKNOWN`. Translation workflows are intentionally not implemented.

## I. Verification States

Controlled states are `UNVERIFIED`, `VERIFIED`, `OFFICIAL_SOURCE`, `MANUALLY_VERIFIED`, and `SYSTEM_EXTRACTED`. The legacy compatibility boolean remains, with a consistency check preventing `is_verified=true` on an unverified state.

## J. Structured Facts

`manufacturer_facts` stores fact type, JSON applicability snapshot, text/numeric/JSON value forms, unit, source excerpt, confidence, verification state, and source/source-version/chunk provenance. A check requires at least one structured value.

## K. Units

`unit` is retained separately from fact values. No conversion or source-unit loss is performed.

## L. Extracted Content

`manufacturer_extracted_chunks` stores deterministic chunk order, text, heading, page number, offsets, extraction verification state, and an exact source-version foreign key. Embeddings and vector search are not implemented.

## M. Citation Provenance

Chunks and facts retain source and source-version IDs, page/heading/offset metadata, and source excerpts. URL and applicability are available through the source foreign key.

## N. Source Lifecycle

Sources and versions support `ACTIVE`, `SUPERSEDED`, and `RETIRED`. No delete or overwrite migration is introduced.

## O. Conflict Handling

`manufacturer_fact_conflicts` records value, applicability, or version disagreements with `OPEN`, `ACKNOWLEDGED`, and `RESOLVED` states and optional rationale/resolution fact. No automatic precedence or silent selection is implemented.

## P. API Changes

Authenticated private routes are defined in `artifacts/api-server/src/routes/manufacturerKnowledge.ts` and mounted by `artifacts/api-server/src/routes/index.ts`. Reads include `GET /knowledge/sources/:sourceId`, provenance, version history, exact-version chunks/facts, conflicts, and `GET /motorcycles/:motorcycleId/manufacturer-sources`. Operator-only writes include source/version/chunk/fact/conflict creation and lifecycle transitions. No public knowledge route is exposed.

Applicability listing uses an all-or-nothing market/language/variant context:
omitted context matches only `UNKNOWN`, while an explicit three-part context
matches those three values exactly. Partial context is rejected with
`INVALID_APPLICABILITY_CONTEXT`. Version responses omit the internal
`storageKey`.

## Q. Authorization

All knowledge writes require an authenticated subject in the comma-separated `RAHAL_KNOWLEDGE_OPERATOR_IDS` allowlist; an empty or absent allowlist denies every mutation. Ordinary users can only perform authenticated owner-scoped reads. Idempotent writes use the existing `sync_operations` receipt pattern and operator actions use the existing audit table when the subject has an account row.

## R. Database Constraints

Migration `lib/db/migrations/0005_cuddly_boom_boom.sql` adds foreign keys, checks for applicability/year/URLs/checksums/statuses/verification/value/confidence/offsets, duplicate checksum prevention, and provenance consistency triggers. Manufacturer child records cannot be orphaned.

Verification provenance is enforced across the source/version/chunk/fact graph,
including both source and source-version parents:
official or verified states require URL retrieval/manufacturer-portal provenance
and a locator; manual verification requires manual upload; child trust cannot
exceed its parent. `SYSTEM_EXTRACTED` is extraction state only. Fact
applicability compares nullable source years using `UNKNOWN`, so a NULL source
year accepts only the literal `UNKNOWN`.

Manufacturer source identity, applicability, document evidence, provenance,
checksums, verification, and creation metadata are append-only at PostgreSQL
level. Direct updates may change only lifecycle status and `updated_at`;
deletion is rejected. Source versions and facts have equivalent evidence
immutability protections.

## S. Migration

Migration `0005_cuddly_boom_boom` and snapshot `lib/db/migrations/meta/0005_snapshot.json` are additive. `lib/db/migrations/0000-0004` were not modified. The journal now contains six contiguous entries. Existing linked source rows are backfilled from their motorcycle as `UNVERIFIED`/`LEGACY_IMPORT`; existing catalog rows without a motorcycle link receive deterministic `UNKNOWN` applicability where unavailable. Retrieval timestamps use the existing source creation timestamp.

## T. Test Coverage

`lib/db/src/phase2.ts` validates six migrations, the Phase 5 catalog, manufacturer-table integrity, checksum/provenance/orphan conditions, required indexes, existing source backfill, source relationship preservation, backup/restore, repeat-safe migration history, and concurrent migration serialization. The real PostgreSQL API suite contains 23 tests: 19 retained Phase 1–4 tests plus 4 grouped Phase 5 tests covering operator authorization, authenticated private reads, exact and owner-scoped applicability, complete/partial applicability contexts, source versions, concurrency, chunks, facts, conflicts, idempotency isolation, response redaction, provenance trust lineage, legacy compatibility, immutability, and direct database constraint rejection.

## U. Exact Test Results

- `pnpm run typecheck`: **PASS** across libraries, API server, Expo app, mockup sandbox, and scripts.
- `pnpm --filter @workspace/api-server run test:integration`: **PASS**, 23/23 real PostgreSQL tests.
- `NODE_ENV=test PHASE2_TEST_ADMIN_DATABASE_URL="$DATABASE_URL" PHASE2_TEST_ADMIN_ACK=CREATE_DROP_PHASE2_TEST_DATABASES pnpm --filter @workspace/db run phase2:test`: **PASS**, all six-migration clean rebuild, compatibility, backfill, integrity, drift, backup/restore, repeat-application, and concurrency assertions.
- `pnpm --filter @workspace/api-server run test`: **PASS**, 39/39 fast private-history and client-sync tests.
- `pnpm --filter @workspace/rahal run test:gps`: **PASS**, 5/5 GPS tests.
- `pnpm --filter @workspace/db run db:generate`: **PASS**, “No schema changes, nothing to migrate”; migration/snapshot file-state checksum unchanged.
- `git diff --check`: **PASS**.
- Independent architecture review after hardening: **PASS**, no remaining Phase 5 implementation, integrity, authorization, or security blocker.

## V. Regression Results

Phase 1–4 migrations remain byte-for-byte untouched. All 19 pre-existing real PostgreSQL API tests still pass inside the 23-test suite, all 39 fast API/history tests pass, all 5 Expo GPS tests pass, workspace typechecking passes, and the complete six-migration recovery suite passes. Phase 5 requires no new mobile UI; the existing Expo artifact remains unchanged.

## W. Security Review

The migration does not access production, execute uploaded documents, or add filesystem paths. URL and checksum formats are checked, content checksums are persisted, internal storage keys are redacted, writes are deny-by-default operator-only, reads remain authenticated and owner-scoped where linked to a motorcycle, idempotency is bound to method/route/resource/body, and PostgreSQL prevents unsupported verification claims or evidence mutation.

## X. Known Limitations

No authorization role system, extraction worker, embedding, vector search, or conflict-resolution engine is included. API ingestion accepts bounded text/checksum metadata but does not download or execute uploaded files; storage-provider integration remains future work.

## Y. Anything NOT Implemented

All future RAG, AI citations UI, maintenance intelligence, public knowledge API, Passport, marketplace, sharing, and translation features are intentionally out of scope.

## Z. Production Impact and Final PASS/FAIL Recommendation

**PASS for RAHAL Phase 5 — Verified Manufacturer Knowledge Foundation.** Migration `0005_cuddly_boom_boom.sql` was applied transactionally to the development database only and verified for all four Phase 5 tables, extended source columns, integrity triggers, and zero orphaned maintenance-source relationships. Production was not accessed or modified. The completed disposable PostgreSQL and regression results above support proceeding with Phase 5 as implemented; all Phase 6 and later functionality remains out of scope.