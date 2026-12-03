# Phase 1 synchronization architecture

Authenticated PostgreSQL data is authoritative. Local state is a cache and
durable outbox; clients replay stable `operationId` values through
`POST /api/sync/mutate` and advance a server cursor with `GET /api/sync/pull`.

Each operation is scoped by the Clerk session user and stores a SHA-256 request
hash. Replaying the same operation returns the recorded response; reusing its
ID with different input is a deterministic `409 IDEMPOTENCY_HASH_MISMATCH`.
Mutations run in one transaction with their receipt and change-log event.

Motorcycles carry a monotonic server `revision` and `updatedAt`. Mutations may
provide `expectedRevision`; stale values receive `409 REVISION_CONFLICT` rather
than overwriting newer data. Deletes set `deletedAt` and emit a delete change
instead of removing the row. `POST /api/sync/clear` applies this tombstone
operation to every active motorcycle for the authenticated account, preserving
recovery and preventing stale resurrection.

`sync_changes.cursor` is an identity sequence and is returned in ascending
order. Pull filters by authenticated owner and returns the owner's clear epoch,
so cursors and payloads cannot cross account boundaries. Mutations lock the
owner state row; clear and mutate therefore serialize and stale pre-clear
operations are rejected. Every sync update/delete uses a compare-and-swap
revision check. The additive migration creates only synchronization
tables/columns and does not delete or rewrite existing data.

The generic endpoint currently covers motorcycles, rides, maintenance
schedules/records, fuel logs, expenses, parts, and documents. Child mappings
use explicit field whitelists, owner-scoped motorcycle checks, date
normalization, existing attachment claims, and durable entity tombstones.
Ride creation increments mileage only on the first insert and emits ride and
motorcycle changes in the same transaction. Stable receipt operation IDs
make retries replay the original response. Existing mobile CRUD endpoints
remain for compatibility and now emit revisions/change events; their legacy
PATCH semantics remain last-write-wins where no expected revision is supplied.
Legacy migration establishes baseline sync rows without replacing an existing
newer sync revision.

Migration validation was first performed against the development database in a
transaction wrapped by BEGIN/ROLLBACK. After that safe dry run, the additive
migration was applied to development: the existing counts remained 1 user and
1 motorcycle, and all four sync tables were verified present. No production
migration was applied.
Route-level and PostgreSQL concurrency/multi-device integration evidence
remains a release limitation.

## Mobile client behavior

`artifacts/rahal/lib/historySync.ts` replays motorcycle writes through the
generic mutation endpoint, carrying the stable operation identity and the
server revision observed by the client. Ride and maintenance operations retain
their existing stable IDs and staged attachment flow. The shared outbox is
ordered by entity dependency, serialized per account, survives reload, and
retains blocked (4xx) operations for the existing recovery/error surface.

After replay, `GarageContext` pulls the owner-scoped change feed and persists
the cursor only after the cache snapshot is reconciled. Delete changes are
tombstones and are never replaced by a cache-only record; non-pending cache
records absent from the authoritative response are also discarded. Cache and
outbox keys are account-scoped, and replay stops when the Clerk identity
changes. `clearGarage` first submits the durable, idempotent server clear
operation; local cache removal occurs only after that request succeeds. A
clear operation ID is persisted during the request so a crash or timeout can
retry the same operation safely.

Maintenance reload follows the same authoritative rule: remote schedules and
records replace cached copies, while only explicitly pending outbox entries
remain visible offline. Local-to-cloud migration remains explicit and staged;
attachment paths are persisted independently until upload and cloud
confirmation complete.