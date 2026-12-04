READ-ONLY SOURCE RE-REVIEW · NO NATIVE QUALIFICATION · NO ACTIVATION

# Pending-operation and disposition audit

`E` denotes `lib/db/src/transactionDisposition.ts`.

## Complete observable state machine

| Stage/event | Transaction knowledge | Disposition and continuation |
|---|---|---|
| Acquisition rejected | TERMINATION_UNPROVEN | NO_LEASE; terminal Error, no release |
| Acquired before setup | TERMINATION_UNPROVEN | OWNED_UNPROVEN; observer before adapter/BEGIN |
| BEGIN pending | TERMINATION_UNPROVEN | OWNED_PENDING; no callback |
| BEGIN/T plus admission recheck | ACTIVE | OWNED_ACTIVE; one callback |
| Callback settles | RETURNED or REJECTED stored separately | Fatal check before any terminal command |
| COMMIT pending | COMMIT_UNKNOWN | OWNED_PENDING |
| ROLLBACK pending | TERMINATION_UNPROVEN | OWNED_PENDING |
| Fatal notification during work | No new transaction proof | UNSAFE_OWNED; retain and observe work |
| Expected COMMIT/I accepted | COMMIT_CONFIRMED | Eligible for CLEAN_OWNED, subject to live check |
| Expected ROLLBACK/I accepted | ROLLBACK_CONFIRMED | Eligible for CLEAN_OWNED, subject to live check |
| Normal release returns | Confirmed outcome retained | RELEASED_CLEAN; live check before return/error identity |
| Unproven settled path | Prior knowledge retained | UNSAFE_OWNED → one destructive release |
| Destructive release returns | Prior knowledge retained | REMOVAL_REQUESTED; terminal infrastructure Error |
| Release/finalization throws | Prior knowledge retained | DISPOSITION_UNCONFIRMED; terminal Error |
| Awaited work never settles | No fabricated outcome | Owned pending/unsafe; no release |

Sources: `E:4–11,50–58,72–117,119–195`.

Callback result/error is distinct from commit outcome and disposition. Notification changes unsafe-lease knowledge, not business outcome. An ACTIVE label after fatal callback failure represents the last admitted transaction state, not fresh backend liveness.

## No early release

Every observed pending command/callback must exit `observePending` before the enclosing try/catch can reach release. Fatal notification cannot bypass the second await (`E:89`). If it never settles, neither clean nor destructive release is invoked.

The classified promise remains referenced and its rejection handler attached. The implementation does not rely on a claim that pg always settles arbitrary callback promises.

## Installed pg source support and limits

pg 8.22.0 `lib/client.js:383–390` updates ReadyForQuery status before successful active-query completion. Its fatal handler `:411–417` marks the client unusable, errors queries and emits the client error. Backend query errors `:421–433` may reject before later ReadyForQuery.

The executor uses public `getTransactionStatus`, not those private fields. Inspection of vendor internals establishes behavior; application access to them remains absent.

When pg rejects an outstanding query, the installed observation catches it. When a callback is waiting on another dependency that never settles, notification alone does not establish safe disposition. Bounded availability is not promised.
