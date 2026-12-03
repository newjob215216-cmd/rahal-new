# RAHAL Phase 1 Correction Report

## A. Corrections Implemented

- Added revision/CAS enforcement to synchronized legacy updates and deletes.
- Serialized garage, sync, clear, and migration writes through `sync_owner_state`.
- Made cross-owner child-ID collisions deterministic and non-mutating.
- Synchronized ride mileage into motorcycle domain and sync state.
- Tombstoned child sync entities during motorcycle deletion.
- Propagated child revisions to the maintenance client.
- Replaced the live image PATCH continuation with a receipt-backed, claim-validating `/api/sync/mutate` continuation.
- Prevented migration retries from overwriting newer cloud values or restoring data after clear.
- Added test-only HMAC identity injection without changing production Clerk authentication.

## B. Legacy Mutation Routes Reviewed

Reviewed `artifacts/api-server/src/routes/garage.ts`:

- `POST /api/motorcycles`: retained; owner-locked and emits a sync baseline.
- Motorcycle `PATCH`/`DELETE`: retained; require `expectedRevision`, reject stale writes, and emit changes/tombstones.
- Ride `POST`: retained; `clientRequestId` makes creation idempotent, mileage changes once, and both ride and motorcycle changes are emitted.
- Maintenance, fuel, expense, part, and document `POST`: retained; owner-locked, duplicate-safe, and change-emitting.
- Child `PATCH`/`DELETE`: retained; require `expectedRevision` and validate `sync_entities`.
- `artifacts/rahal/lib/historySync.ts` no longer uses legacy PATCH for live image continuation.

## C. Legacy Last-Write-Wins Status

No reviewed synchronized mutation route has a known silent last-write-wins path. Motorcycle writes use domain-row CAS. Child direct and sync writes use the same owner lock and `sync_entities.revision`. Concurrent cross-owner child-ID collisions return `409 ENTITY_ID_CONFLICT` without modifying the winner.

## D. PostgreSQL Concurrency Tests

`artifacts/api-server/src/test/phase1.integration.test.ts` runs against a real disposable PostgreSQL database.

- `serializes concurrent updates and delete/update with consistent final state`: exactly one revision-N request succeeds; the loser receives `409 REVISION_CONFLICT`; the winner’s data and sync state remain.
- `does not let concurrent owners overwrite a colliding child ID`: one owner succeeds, one receives 409, and the loser has no receipt or sync entity.

`artifacts/api-server/src/test/phase1Harness.ts` accepts only `phase1_test_*` databases, rejects normal/development/production-looking URLs, applies the real Drizzle schema, and closes the pool. The command wrapper creates and force-drops only that disposable database.

## E. Route Integration Tests

The tests exercise the real Express app, Drizzle client, PostgreSQL transactions, and routes:

- `POST /api/motorcycles`
- `GET /api/sync/pull`
- `POST /api/sync/mutate`
- motorcycle and child `PATCH`/`DELETE`
- `POST /api/sync/clear`
- `POST /api/account/migrate`

They assert HTTP and database state for create, pull, update, duplicate request, delete, pull after delete, unauthenticated access, stale update, and stale delete.

## F. Multi-Device Tests

`synchronizes two independent device states and rejects a stale device` uses isolated client A/B state objects. B sees A’s create, A sees B’s mileage update, A’s stale update is rejected, B’s newer data remains, and A receives B’s deletion tombstone. This is simulated multi-device evidence, not physical phone testing.

## G. Offline Reload Tests

- `replays a reloaded offline outbox against the real API without duplicates, including delete` reconstructs client storage, replays to PostgreSQL, retries a lost acknowledgement without duplication, and replays an offline delete.
- `retries an image continuation after committed-response loss without blocking or duplication` simulates interruption before continuation and response loss after commit, reloads twice, reuses the receipt, consumes one claim, and empties the outbox.
- `artifacts/api-server/src/lib/clientHistorySync.integration.test.ts` adds independent client-store lifecycle coverage.

## H. Migration Retry Tests

`retries interrupted local-to-cloud migration without duplicates or cloud overwrite` calls `/api/account/migrate` with partial data, performs a newer cloud update, retries the full motorcycles/rides/schedules/records payload twice, and verifies one row per item plus preservation of the newer cloud value.

`does not allow stale migration data to reappear after clear` verifies post-clear migration returns 409 and inserts nothing.

## I. Account Isolation Tests

`requires auth and isolates two owners across normal and sync routes` verifies cross-owner read/update/delete denial. The concurrent child collision test proves ownership under race conditions and verifies no loser `sync_operations` or `sync_entities` row.

## J. Ride Exactly-Once Tests

`is idempotent for duplicate mutation, rides, maintenance, and receipts` submits each direct/sync ride twice. PostgreSQL contains one row per logical ride; mileage advances exactly once; motorcycle domain revision, sync entity payload, and changes agree.

## K. Maintenance Exactly-Once Tests

The same maintenance record mutation is sent twice. PostgreSQL contains one record and one revision-1 record sync entity. A schedule completion update then advances revision 1 to 2, and the nested read returns the consistent completion/next-maintenance fields with revision 2. The client helper test verifies the prior revision is carried as `expectedRevision`.

## L. Clear Garage Tests

`clears multiple entities, repeats safely, and supports post-clear create` verifies multiple motorcycles and child history are tombstoned, stale state cannot resurrect them, repeated clear is safe, post-clear epoch data can be created, and another account remains untouched.

## M. Cursor Tests

`returns only changes after a cursor and rejects invalid cursors` verifies C1 acquisition, later-only changes, deterministic advancement, repeated pull safety, multiple sequential changes, and deterministic rejection of invalid cursors. Deletion changes are verified in the CRUD and multi-device tests.

## N. Receipt Tests

The real database tests prove:

- same operation ID plus same canonical request returns the original result;
- no duplicate domain mutation/change occurs;
- same ID plus different request returns `409 IDEMPOTENCY_HASH_MISMATCH`;
- the original `sync_operations` row remains;
- a committed image continuation can lose its response and replay exactly once.

## O. Files Changed

Primary correction files:

- `artifacts/api-server/src/lib/authenticatedUser.ts`
- `artifacts/api-server/src/lib/syncPrimitives.ts`
- `artifacts/api-server/src/routes/account.ts`
- `artifacts/api-server/src/routes/garage.ts`
- `artifacts/api-server/src/routes/sync.ts`
- `artifacts/api-server/src/test/phase1Harness.ts`
- `artifacts/api-server/src/test/phase1.integration.test.ts`
- `artifacts/api-server/src/test/README.md`
- `artifacts/api-server/src/lib/clientHistorySync.integration.test.ts`
- `artifacts/rahal/context/MaintenanceContext.tsx`
- `artifacts/rahal/lib/historySync.ts`
- `artifacts/rahal/utils/maintenance.ts`
- `lib/history-sync/src/index.ts`
- `lib/api-spec/openapi.yaml`
- generated API/Zod files
- `artifacts/api-server/package.json`
- this report

`RAHAL_PHASE_0_TECHNICAL_AUDIT.md` was preserved.

## P. Database Changes

No new production migration was added in this correction pass. The existing additive Phase 1 schema remains authoritative: `sync_operations`, `sync_changes`, `sync_entities`, `sync_owner_state`, and motorcycle revision/tombstone columns. Tests used only disposable `phase1_test_*` databases; development and production rows were not reset or used.

## Q. Tests Executed

- API helper/client tests.
- Real PostgreSQL route/concurrency suite.
- Multi-device, offline reload, migration retry, isolation, exactly-once, clear, cursor, receipt, and image-continuation scenarios.
- GPS regressions.
- Workspace typechecks.
- API build.
- Root/Expo build attempts.
- `git diff --check`.
- Independent architecture review and follow-up reviews.

## R. Exact Test Results

- API helper/client: **39 passed, 0 failed** (`privateHistory.test.ts` 34; `clientHistorySync.integration.test.ts` 5).
- PostgreSQL API integration: **12 passed, 0 failed**.
- GPS: **5 passed, 0 failed**.
- `pnpm run typecheck`: passed for libraries, API, Expo, mockup, and scripts.
- `git diff --check`: passed.
- API build: passed.
- Root build: typechecks passed, then failed only because unrelated `artifacts/mockup-sandbox` requires `PORT`.
- Standalone Expo build: failed because the running mockup workflow occupied port 8081 and non-interactive Expo could not select 8082. The configured Expo workflow runs on its assigned port.

## S. Existing Tests Before vs After

Before correction: 34 targeted API helper tests and no executable PostgreSQL route/concurrency suite. After correction: 39 helper/client tests, 12 real PostgreSQL tests, and the unchanged 5 GPS tests.

## T. Known Limitations

- Multi-device testing uses isolated simulated clients, not physical phones.
- Root build remains blocked by the unrelated mockup `PORT` requirement.
- Standalone Expo export conflicts with the running mockup server’s port in non-interactive mode; the configured Expo workflow is the supported preview path.
- Production migration/deployment was not performed.

## U. Anything Not Implemented

Phase 2 was not started. Motorcycle Identity, Ownership Transfer, Passport, RAG, background GPS, maps, payments, communities, admin roles, and storage abstraction were not implemented.

## V. Exact Commands Run

```sh
pnpm --filter @workspace/api-server run test
pnpm --filter @workspace/rahal run test:gps
pnpm run typecheck
git diff --check
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/rahal run build
pnpm run build
```

Each PostgreSQL run used:

```sh
TEST_DB="phase1_test_<unique>"
psql "$DATABASE_URL" -c "CREATE DATABASE \"$TEST_DB\""
PHASE1_TEST_DATABASE_URL="<same server>/<TEST_DB>" \
  pnpm --filter @workspace/api-server run test:integration
psql "$DATABASE_URL" -c "DROP DATABASE IF EXISTS \"$TEST_DB\" WITH (FORCE)"
```

No secret or connection string was printed or stored.

## W. Phase 1 Final Recommendation

**PASS.**

Every correction requirement has executed evidence or a concrete route/database review. The final independent review found no remaining blocking or high-risk cloud synchronization integrity flaw in the reviewed Phase 1 paths. Stop here; Phase 2 remains excluded.