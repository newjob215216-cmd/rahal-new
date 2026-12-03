# RAHAL Phase 8 implementation report

## 1. Objective

Implemented the authenticated, motorcycle-centric complete-history foundation,
including the server, PostgreSQL integration, generated clients, and localized
Expo experience, without replacing Phase 0–7 source records or starting Phase 9.

## 2. Architecture

The timeline is a deterministic SQL `UNION` read over authoritative
maintenance, ride, fuel, expense, part, document, and ownership tables.
`motorcycle_history_events` is additive and authoritative only for owner-created
DAMAGE, INCIDENT, and NOTE records. No duplicate source payload projection was
introduced.

## 3. Database changes

Added `motorcycle_history_events` with permanent motorcycle relation, nullable
event time/mileage, owner provenance, operation hash/idempotency, revision,
tombstone, correction chain, visibility, and audit fields. Added timeline and
correction indexes. Generated additive migration
`lib/db/migrations/0010_shiny_naoko.sql` and matching Drizzle metadata.

## 4. API changes

Added authenticated endpoints:

* `GET /motorcycles/{motorcycleId}/history`
* `GET /motorcycles/{motorcycleId}/history/summary`
* `GET /motorcycles/{motorcycleId}/history/events/{eventId}`
* `POST /motorcycles/{motorcycleId}/history/events`
* `POST /motorcycles/{motorcycleId}/history/events/{eventId}/correction`

OpenAPI was updated first and generated Zod/client outputs were regenerated.
History pages are bounded to 100 and support deterministic cursors and filters.
The public event DTO contains no source record IDs, object paths, receipt/photo
URLs, storage keys, or ride locations; it exposes only attachment counts.

## 5. UI changes

Added Expo routes for the motorcycle history overview/timeline, complete
server-side filters, paginated loading, safe event detail, and creation or
append-only correction of manual DAMAGE, INCIDENT, and NOTE records. The
motorcycle profile links to the unified history. English, Arabic RTL, and
Turkish strings, localized dates/numbers/units, account-scoped bounded cache,
and durable idempotent offline outbox behavior are included.

## 6. Provenance model

Existing maintenance verification is mapped without upgrading evidence:
verified workshop records are `WORKSHOP_VERIFIED`, document verification is
`DOCUMENT_VERIFIED`, owner records are `OWNER_REPORTED`, and unsupported values
are `UNKNOWN`. Source integrations preserve system-generated ownership/ride
facts. Manual entries are always `OWNER_REPORTED`.

## 7. Privacy model

History is authenticated and current-owner scoped. Opaque event IDs are not
authorization credentials. Ownership events contain only redacted lifecycle
facts. Attachments are references to existing authorized objects; binary data
is not copied.

## 8. Ownership behavior

The permanent motorcycle relationship and identity remain unchanged through
transfer. The new current owner sees the motorcycle history under existing
authorization; the prior owner no longer passes the current-owner check.

## 9. Synchronization behavior

Manual writes use existing operation receipts, audit logging, and sync-change
recording. Correction records are append-only and retain the evidence chain.
Corrections require an expected revision and reason, use a same-motorcycle
composite self-FK, and serialize sibling corrections under a row lock. Generic
sync mutation of history events is rejected; transfer emits sanitized manual
history tombstones and baselines. No independent sync engine was added.

## 10. Performance considerations

Timeline reads are bounded, use source motorcycle indexes and a dedicated
manual timeline index, avoid N+1 lookups, and fetch only `pageSize + 1` rows.
Summary is one bounded composed aggregate query.

## 11. Security review

All routes require authentication and current ownership. Filters and cursors
are validated, page size is capped, manual event types are allowlisted, and
attachment paths must match an existing document or live upload claim.

## 12. Migration details

Migrations 0010 and 0011 are additive after 0009. They were generated with
Drizzle and journal/snapshot metadata was updated. Both were applied
successfully to the development database under the PostgreSQL advisory lock.
The resulting table and same-motorcycle correction constraints were verified
in the development catalog. Production was not accessed.

## 13. Tests and verification run

Exact commands run:

* `pnpm --filter @workspace/db run db:generate` — passed; generated additive
  migrations 0010/0011.
* `pnpm --filter @workspace/api-spec run codegen` — passed; regenerated API
  clients/Zod and library typecheck.
* `pnpm --filter @workspace/api-server run typecheck` — passed.
* `pnpm --filter @workspace/db run phase2:validate` — passed; 12 metadata
  entries.
* `pnpm --filter @workspace/api-server run test:integration` — passed; 49/49
  real-PostgreSQL Phase 1–8 tests, including 8 Phase 8 A–AJ groups.
* `pnpm --filter @workspace/api-server run test` — passed; 39/39 fast API and
  client-history sync tests.
* `pnpm --filter @workspace/rahal run test` — passed; 22/22 GPS, maintenance,
  and Phase 8 history helper tests.
* `pnpm run typecheck` — passed for libraries, API server, Expo,
  mockup sandbox, and scripts.
* Managed API workflow restart/build — passed; server listening cleanly.
* Managed Expo workflow restart/bundle — passed; Metro served the web bundle.
* 402×874 Expo preview capture — passed after Metro completed bundling; the
  app rendered with no browser runtime errors.
* `git diff --check` — passed.

## 14. Exact test counts

Eight Phase 8 PostgreSQL integration tests pass in
`src/test/phase8.integration.test.ts`, grouped across A–AJ boundaries.
The complete Phase 1–8 PostgreSQL command passes 49/49 and uses bounded
120-second test and hook timeouts. The canonical Expo command passes 22/22.
Existing Phase 1–7 assertions were not weakened.

## 15. Regression results

Library and workspace typechecks passed. Full PostgreSQL integration,
development migration application, API build/restart, Expo tests/restart, and
mobile preview verification passed.

## 16. Known limitations

Attachments are intentionally represented only by safe presence/count metadata
in history responses; raw object paths and source URLs remain excluded. History
is private to the current owner and has no public endpoint. Production schema
application remains intentionally deferred to Replit's publish flow.

## 17. Production prerequisites

Review the additive development schema diff in the publish flow, confirm any
rename prompts are not accepted as destructive renames, verify production
backup policy and storage authorization, then publish the regenerated API and
Expo artifacts. No production operation was performed here.

## 18. Phase boundary

Phase 9 was **not** started. No Health Score, Motorcycle Passport, public
sharing, marketplace, community, payment, or background GPS feature was
implemented.

**Status: PASS for Phase 8 development and test scope.**