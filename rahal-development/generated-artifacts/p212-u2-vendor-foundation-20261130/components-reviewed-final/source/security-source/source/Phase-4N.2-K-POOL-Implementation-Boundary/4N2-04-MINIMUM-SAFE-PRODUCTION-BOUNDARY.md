PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Minimum safe production boundary

## Exact prospective modification envelope

| File | Permitted future responsibility | Explicit exclusions |
|---|---|---|
| `lib/db/src/transactionDisposition.ts` (new) | Executor factory, local per-lease state, bound query facade, BEGIN/COMMIT/ROLLBACK acknowledgement, active-client error ownership, exactly-once disposition, terminal infrastructure error | No new pool, config, retry/reset, domain SQL, registry, global scheduler, schema or Health dependency |
| `lib/db/src/index.ts` | Import factory; bind existing pool/schema; export `runD1Transaction` | Preserve existing pool construction, idle-error handler, diagnostics, global `db` and schema exports; no circular import from executor back into index |
| `artifacts/api-server/src/routes/sync.ts` | Replace transaction callee at two D1 local closures with exported executor | No callback-body/fresh suffix/hash/error-mapping changes |
| `artifacts/api-server/src/routes/ride.ts` | Replace callee at one D1 local closure | No ride/session/odometer/history changes |
| `artifacts/api-server/src/routes/garage.ts` | Replace callee at motorcycle-create and actual legacy-ride closures | No earlier legacy preflight or unrelated resource transactions |

No package/lockfile, dependency, tsconfig, DB/pool configuration, driver, ORM, migration, API schema, helper, Health, D4/H5 or existing test modification belongs to this envelope. Future tests require a separately explicit test-file authorization; this phase writes none.

## Frozen interface and adapter choice

Contract name: `runD1Transaction<T>(work: (tx: D1TransactionQueries) => Promise<T>): Promise<T>`.

Construct this bound function once from the existing pool and schema through a factory in the new module. Do not pass the route's private abort Symbol to it: a clean callback rejection is propagated by identity, while infrastructure failure is a distinct Error.

`D1TransactionQueries` exposes only bound `select`, `insert`, `update`, `delete`, and `execute` from a client-bound `NodePgDatabase` created with the existing schema. Preserve method overloads/generics and builder decoding; do not hand-roll query serialization. An API-source search found these transaction DB operations; the `addIssue` occurrence belongs to validation, not a DB method.

Use a separate facade of bound methods, not the raw Drizzle object. DD attaches `$client`; exposing the whole object would leak client access. Do not expose `$client`, session internals, `transaction`, `rollback`, checkout, release or end. The facade is a correctness boundary for trusted existing callbacks, not a sandbox against malicious code using `execute`.

The executor issues native transaction-control SQL on its owned PoolClient, not via Pool-backed `db.transaction` and not by nesting that wrapper. All callback builders use that same client. Preserve existing default transaction isolation/configuration; no options or configuration surface is added.

## Installed API/type boundary

Installed pg 8.22.0 has public `getTransactionStatus()` (G:730–732), while installed `@types/pg` 8.20.0 lacks its declaration. Its `PoolClient.release(err?: Error | boolean): void` is declared at line 312.

The new module may define a **local structural refinement with runtime function check** for this actual public method. Bind/call it on the client. Do not edit ambient declarations, cast through `any`, read `_txStatus`, or substitute a guessed status when absent. Missing capability is terminal incompatibility: no callback/BEGIN; destructive disposition of an acquired lease; fail closed.

This closes the adapter choice left open in 4N.1 without upgrading dependencies or altering D1 semantics. If preserving the existing helper/builder typing cannot be achieved in the envelope, stop for a scoped type/adapter decision rather than widening APIs silently.

## Trust and reach

Required supported integration: sole client owner, fully awaited callback queries, no escaped builders used after callback settlement, no transaction-control SQL issued by callbacks, no unowned/throwing pool lifecycle hooks. Current bootstrap attaches its idle-error notification only. No production hooks are added to infer another borrower's state.

The executor has no authority to reset or close a client after successful normal release. It cannot certify arbitrary other producers sharing the pool. Exact deployment drain remains necessary; an old D1 callback can still use the old wrapper until authoritatively drained.
