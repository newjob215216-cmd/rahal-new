IMPLEMENTATION ONLY · SOURCE-LEVEL VALIDATION · NO NATIVE QUALIFICATION · NO ACTIVATION

# Executor lifecycle implementation

All line citations refer to `lib/db/src/transactionDisposition.ts`.

## Acquisition and setup

Factory `:43–49` receives pool/schema, returns generic `runD1Transaction`, and has no global lease registry or second pool. Per-invocation phase/outcome/disposition/callback-outcome are separate (`:50–58`).

Checkout is inside the lifecycle guard (`:93–98`). After acquisition, lease state becomes owned and the active error observer is attached before capability validation, adapter creation or BEGIN. Acquisition failure has NO_LEASE and no release. Setup/capability/BEGIN failure is caught while ownership is known and takes the destructive branch.

Public-status refinement (`:31–36`) checks the method at runtime, addressing the installed declaration gap without ambient/type package changes or private state. Missing capability fails closed.

## Client-bound adapter

Drizzle is built directly on the actual leased PoolClient (`:99–100`). Frozen facade `:102–108` exposes only bound select/insert/update/delete/execute. The raw DB/client, `$client`, transaction and rollback are not exposed. Its generic `Pick` type preserves method signatures.

Trusted callbacks must await queries and not retain builders or issue transaction-control SQL. The facade is not a malicious-code sandbox. These are the same frozen supported-callback constraints, not added domain validation.

## Transaction control

BEGIN is issued once and acknowledged before callback invocation (`:125–131`). A rejected callback is captured without changing its value (`:133–135`).

Provided no terminal active error was observed, a rejected callback triggers one full ROLLBACK (`:138–142`); successful callback triggers one COMMIT (`:143–147`). No savepoint substitute, retry or second attempt.

Unproven COMMIT remains COMMIT_UNKNOWN. Its failure does not trigger recovery rollback. Successful terminal proof changes the outcome to COMMIT_CONFIRMED or ROLLBACK_CONFIRMED.

## Completion

Only terminal proof establishes CLEAN_OWNED. Clean disposition occurs before settlement (`:149–153`). Exact callback-error identity is thrown **outside** the infrastructure catch (`:165–168`), so a clean private planned-abort Symbol can reach the unchanged route catch without being wrapped.

Any infrastructure failure before release takes one destructive attempt (`:154–162`). Any failure after a release attempt cannot release again. Infrastructure errors have fixed text and state metadata, not arbitrary callback/SQL/transport contents.

## Pending work and events

Active observer `:63` only latches fatal state; it never throws or issues SQL. `requireLive` guards lifecycle decisions. Queries and callback promises remain awaited; no Promise.race detaches a still-running callback while its client is handed off. A fatal driver failure is noticed after the awaited operation settles, then forbids subsequent terminal commands/continuation.

An indefinitely pending callback/query with no authoritative terminal settlement retains the lease. This prevents early reuse but does not prove bounded caller termination or availability. No timer was introduced.

The executor removes only its own error observer after the pool release call returns (`:84`). Pool listeners remain intact. If release throws, ownership is unconfirmed and this observer is retained; no listener teardown/recovery is invented to conceal that state.
