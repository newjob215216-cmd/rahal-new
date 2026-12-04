# Pre-edit scalar caller and ownership map

Captured before changing the production helper. Exact AST call texts/lines and module SHA-256 are in `caller-audit-before.json`. There are ten direct call sites, five `verifyRuntime` delegates, and no other lexical references/aliases to either private helper.

## Common statement contract

For **every scalar invocation**, the helper owns only the statement returned by `db.prepare(statement)`. It borrows the caller's connection. Acquisition failure owns no statement. After acquisition it calls `s.get()` once and synchronously attempts `s.close()` once before returning the exact `get()` result.

Pre-edit error contract **F**: prepare failure propagates without statement close; get failure plus successful close propagates the same primary; close failure propagates; if get and close both fail, `finally` replaces the primary with the close failure. Connection/transaction/lease ownership is never transferred to scalar.

## Connection and outer-error contexts

| Code | Actual connection owner and profile | Explicit source transaction placement | Existing outer cleanup/error contract |
|---|---|---|---|
| R | `openSharedReader` owns the shared-lease connection, created with `noExtensions`. It is write-capable for the fixed WAL checkpoint, with state-based authorizer, not a generic SQL writer. | Setup and methods issue no explicit BEGIN. Read/checkpoint states are authorization/lifecycle states, not proof of a runtime SQLite transaction. | Setup exceptions after `constructing=true` do not close/release; uncertainty is process-isolated. `readVersion`/`checkpoint` exceptions set `closing`, blocking later close/retry/release. `proveWriteDenied` resets `idle` in finally even on failure. Explicit successful close calls db.close then lease.release; close failure does not retry or release. |
| P | `prepareFixture` owns the exclusive-lease initializer connection. | Runtime scalar precedes fixture PRAGMAs/DDL; no explicit BEGIN at the call. | Setup has no connection/lease finally. Only a successfully returned disposer closes db then releases lease. Setup failure must not be represented as a successful close/release. |
| M | `mutateCatalogFixture30` owns the exclusive-lease disposable adversary connection, with defensive mode disabled only for that fixture. | Runtime scalar precedes mutations; checkpoint/count scalar calls occur in selected adversary branches. No explicit BEGIN surrounds them. | Setup/mutation has no connection/lease finally. Returned disposer closes db then releases lease, only after successful construction/mutation. No generic ownership-release change is authorized. |
| C | `catalogChild` owns its Scratch connection with existing `v2ScratchConnectionOptions(policy)`. | Runtime scalar runs **before BEGIN**. Later smoke statement runs after BEGIN, but is not a scalar call. | Existing outer helper closes db after acquisition. Rollback is owned only after BEGIN successfully returns. A scalar failure must close db without rollback. Nested cleanup errors are already preserved by the outer helper. |
| I | `inspectV2OwnershipFixture` owns `stageDb` within the existing exclusive inspection lease and `withOwnedStaging` callback. Guardian URI/profile unchanged. | mmap/runtime/page scalars precede awaited backup; no explicit BEGIN at these sites. Implicit engine/backup snapshot state is not observed. | Existing finally executes stageDb.close then uncertain=false. A failed stageDb.close still replaces the in-flight error and leaves uncertainty true. Successful close permits later Scratch cleanup; outer release additionally requires its existing continuity/uncertainty/error guards. AggregateError refuses the release path. No async cleanup/release change is authorized here. |

All runtime SQLite transaction states remain **NOT OBSERVED**. Source placement is not a native observation.

## Every direct scalar call site

All rows have statement owner **scalar**, common pre-edit statement error contract **F**, and connection/outer cleanup from the named context above.

| Line / actual caller | Exact SQL or retained source expression | Context | Expected return/use | Caller-specific error behavior |
|---|---|---|---|---|
| 65 `verifyRuntime` | `SELECT sqlite_version() AS version, sqlite_source_id() AS sourceId` | R, P, M, C or I, as enumerated below | Row is checked for existing process version, SQLite version and Source ID; successful verifyRuntime returns undefined. | Scalar errors propagate. A returned row/absence that fails identity validation throws `V2_OWNERSHIP_RUNTIME_MISMATCH`; no pins or acceptance predicates change. |
| 105 `openSharedReader` setup | `PRAGMA trusted_schema` | R | Require row.trusted_schema === 0. | F, then setup uncertainty contract; failed assertion is `V2_OWNERSHIP_TRUSTED_SCHEMA`. |
| 126 `openSharedReader.readVersion` | `SELECT version FROM main.meta` | R | Return optional row.version exactly. | F propagates through catch that sets closing; finally does not restore idle once closing. |
| 133 `openSharedReader.proveWriteDenied` | `INSERT INTO meta(version) VALUES(2)` | R | Expected authorizer denial throws; method discards any scalar result. | Finally restores idle. `runWorker` independently demands a not-authorized error; a cleanup AggregateError is not accepted as proof of expected denial. |
| 139 `openSharedReader.checkpoint` | `PRAGMA main.wal_checkpoint(PASSIVE)` | R | Return the exact scalar row. | F propagates through catch that sets closing; no automatic db close/release or retry. |
| 201 `mutateCatalogFixture30`, no-sidecars branch | `PRAGMA wal_checkpoint(TRUNCATE)` | M | Convert optional busy to Number and require zero. | F or `A30_MISSING_SIDECARS_CHECKPOINT_BUSY`; no automatic disposer on setup failure. |
| 212 `mutateCatalogFixture30`, duplicate-object branch | `` SELECT count(*) AS n FROM sqlite_schema WHERE name='${V2_INDEXES[0].name}' `` | M | Retained template expression, not evaluated here; convert optional n and require 2. | F or `A30_DUPLICATE_FIXTURE_NOT_INSTALLED`; existing returned-disposer semantics unchanged. |
| 508 `inspectV2OwnershipFixture` staging callback | `PRAGMA mmap_size` | I | Convert optional mmap_size and require zero. | F or `A413_BACKUP_SOURCE_MMAP`, followed by existing stageDb finally and Scratch/lease guards. |
| 510 same staging callback | `PRAGMA page_size` | I | Number(optional page_size) stored for budget/envelope checks. | F enters existing stageDb finally. |
| 511 same staging callback | `PRAGMA page_count` | I | Number(optional page_count) contributes to predicted byte budget and backup count check. | F enters existing stageDb finally. |

## Every verifyRuntime delegate

These all use the exact runtime SQL in the first direct row; statement owner remains scalar.

| Line / actual delegate | Connection owner | Transaction placement | Outer cleanup |
|---|---|---|---|
| 103 `openSharedReader` | R | Before authorizer installation; no explicit BEGIN | R setup quarantine, not unconditional close/release |
| 161 `prepareFixture` | P | Before schema initialization; no explicit BEGIN | Only later returned disposer on success |
| 184 `mutateCatalogFixture30` | M | Before mutations; no explicit BEGIN | Only later returned disposer on success |
| 361 `catalogChild` | C | Before BEGIN | Connection close; **no rollback** for this failure point |
| 509 `inspectV2OwnershipFixture` | I | Before backup; no explicit BEGIN | Existing stageDb finally, then conditional Scratch/lease handling |

## Bounded implementation and validation consequence

Only replace the scalar statement finally with the existing synchronous helper. The new dual-error AggregateError must preserve primary and close identities; unchanged caller guards continue to act on the outward error. In particular the Inspector's existing AggregateError refusal must not be bypassed.

Test the actual maintained scalar arrow, real verifyRuntime/catalogChild chain and real shared-reader methods via deterministic mocks. Do not synthesize a scalar invocation inside an owned rollback scope: no such production call site exists. Instead prove that scalar failure before BEGIN does not roll back, and that a later actual catalog failure after successful scalar setup still performs rollback/connection cleanup.

The Inspector's old asynchronous stageDb finally can still mask earlier errors if connection close also fails. That is a documented separate boundary, not permission to widen this patch.
