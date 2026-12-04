# 2. Source trace and generation mechanism

## Definition

`lib/db/src/schema/rahal.ts:274–283` declares cursor as `bigint`, application mode `number`, `generatedAlwaysAsIdentity()`, primary key.

`lib/db/migrations/0001_sync_foundation.sql:13–24` independently declares:

`"cursor" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`

Thus PostgreSQL, not a UUID helper or application counter, allocates the identity when an insert uses the column's generation mechanism. This is a source/schema conclusion, not an observation of a running database.

## Writes

| Callback | Publication source |
|---|---|
| Sync mutate | `routes/sync.ts:331–338, 519`; helper or direct insert, depending on branch |
| Sync clear | `routes/sync.ts:584–593`; motorcycle helper publications and other-entity delete publications |
| Raw ride | `routes/ride.ts:257, 321, 369`; branch-specific helper publications |
| Motorcycle create | `routes/garage.ts:422`; only when the parent was inserted |
| Legacy ride create | `routes/garage.ts:935–939`; nonduplicate ride and available motorcycle publications |

Paths above are under `artifacts/api-server/src/`.

The shared helper, `lib/syncPrimitives.ts:39–56`, updates Y and inserts a change row. These publication writes do not supply cursor or request its value with `RETURNING`. Query acknowledgement is not a cursor observation.

## Reads and wire

`routes/sync.ts:106–121` validates the supplied pull cursor, selects owner-scoped rows after it, orders by cursor, limits to 1000, and returns the last selected cursor or the supplied cursor for an empty result, plus clearEpoch and changes.

The five mutation responses do not expose a change cursor. A future wire check should distinguish their cursor absence from the real cursor exposed through sync pull. Do not add cursor to mutation responses.

The application number representation and a lossless database decimal-string representation must be checked independently. Do not round a database value merely to make equality pass. No global gaplessness, allocation-to-commit ordering, or rollback reclamation contract follows from this source.
