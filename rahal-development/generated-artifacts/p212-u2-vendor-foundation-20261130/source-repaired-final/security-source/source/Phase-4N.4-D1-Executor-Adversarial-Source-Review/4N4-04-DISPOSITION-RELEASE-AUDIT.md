READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Disposition and release audit

## Exactly-once proof

`transactionDisposition.ts:70–91` checks `releaseAttempted`, then sets it before invoking either public release method. Clean helper argument true invokes **`client.release()`**; unsafe helper argument false invokes **`client.release(true)`**. These boolean meanings must not be confused.

Only `:151` selects clean release, after terminal acknowledgement. Only `:158` selects destructive release, inside a catch guarded by `client && !releaseAttempted`. There is no finally. A failure from either release attempt cannot enter a second public release call, and destructive release cannot fall through to ordinary release.

No close/reset/end is attempted after a possibly completed handoff. If finalization throws, `:88` records DISPOSITION_UNCONFIRMED. Known commit/rollback outcome is not overwritten by that disposition.

## Exact failed-rollback counterexample

Source trace for **ROLLBACK_FAILURE_QUERYABLE_ABORTED_CLIENT**:

1. The route successfully inserts a provisional receipt and throws its private Symbol.
2. Executor stores that exact rejection, enters ROLLBACK_PENDING and issues full ROLLBACK.
3. In the retained fault model, the outgoing rollback is replaced with failing SQL; native PostgreSQL supplies 22012/E. This was an injected transport cause with a native outcome, not evidence of naturally failing ordinary rollback.
4. The awaited query rejects. Expected ROLLBACK/I proof is absent.
5. The outer executor catch marks UNSAFE_OWNED and calls public `client.release(true)` once.
6. Original Symbol is not rethrown; the route cannot invoke final.

## Beyond “release(true) exists”

Inspected installed pg-pool 3.14.0 `index.js:369–378`: its once-only guard is set before `_release`. `:385` attaches the pool error listener, `:389` emits release, `:392–397` selects `_remove` for a truthy argument. `_remove` (`:172–187`) removes the client from accounting and ends it, with queue progression in the completion callback. It does not reach idle enqueue (`:427–428`) on that successful branch.

Thus the selected **source branch** excludes ordinary idle re-enqueue even for a queryable-but-aborted client. Native non-reuse, backend shutdown, lock release, waiter progress and accounting are still **BLOCKED pending qualification**, not PASS. Throwing lifecycle hooks/finalization can interrupt that branch; their uncertainty is not hidden.

## Observer transfer

The executor attaches its observer at `:97`, before work. On successful release return it removes only its own function (`:84`); existing pool listeners are untouched. On a release exception it retains safe observation rather than guessing whether the client is still owned.

Its handler is an assignment-only function, not a process-crashing throw or recovery mechanism. This does not guarantee that an unrelated third-party EventEmitter listener cannot throw; the frozen integration excludes unowned/throwing pool lifecycle hooks.

F1 remains: the handler does not resolve the mandated terminal signal. F2 remains at callback admission. Neither justifies weakening disposition semantics.

## Limits

REMOVAL_REQUESTED is not shutdown-confirmed. DISPOSITION_UNCONFIRMED is not cleanup success. A pending operation is still held, not idle. Required native cases with unproved accounting must stop the gate and request exact scope; no sixth-file remedy is authorized here.
