# 04 — Legacy ride's separate checks and response/transaction boundaries

Legacy ride is the `rides` branch of the generic resource POST (`garage.ts:865`), not a stand-alone router in the rejected adapter.

1. **Global guard:** `middlewares/garageAccess.ts:11–41` matches the URL, obtains actual caller identity, starts its own transaction, locks the owner and resolves access. Locked access yields 423; storage failure yields 503. Missing bike is not a manufactured authorization success: the handler still checks it.
2. **Pre-preparation handler check:** `garage.ts:869` calls `ownedMotorcycle`, whose separate transaction (`:45–67`) locks the owner, reconciles classification, selects an owned nondeleted bike and checks accessibility. Not found returns 404 before ID/date normalization and ride validation. This transaction must remain separate.
3. **Create-transaction check:** `garage.ts:890–909` retains receipt/probe ordering, selects the current owned nondeleted bike and calls assertGarageBikeAccessible before createRideOnce. This rechecks state rather than reusing the earlier authorization result.

Both handler checks need the same genuine subject/account mapping and a currently owned, live, accessible bike, but they observe state at separate times. Successful precheck does not guarantee later access. Existing early receipt replay can terminate before the fresh-create check; do not change that ordering.

All five callbacks use the unchanged D1 transaction entry, including source-defined deliberate probe rollback/final transaction behavior where applicable. Calling that executor directly is not route authentication.

Responses remain unchanged:

| Callback | Source response boundary |
|---|---|
| Sync mutate | 200 entity/result projection; hash/validation/access/storage errors (`sync.ts:534–545`) |
| Sync clear | result JSON; hash mismatch 409 or storage 503 (`sync.ts:607–608`) |
| Raw ride | session/ride authority projection or source command error (`ride.ts:490–500`) |
| Motorcycle create | created 201, existing/replay 200, withConfigurationTruth (`garage.ts:435–437`) |
| Legacy ride | inserted 201, duplicate/replay 200, ride authority projection (`garage.ts:949–953`) |

For applicable wire cursor evidence, retain GET `/api/sync/pull` and its actual owner-lock transaction (`sync.ts:105–125`). A later harness must include this read route, not add cursor fields to mutation responses.

## Independently demonstrating both legacy handler checks

Proposed, not executed: isolate one fresh legacy-create request with a unique campaign operation/entity correlation and no matching historical receipt. Collect database-side statement/transaction evidence from the disposable cluster using a separately authorized observer facility. Distinguish (a) the global guard transaction, (b) the `ownedMotorcycle` transaction and its termination before preparation, (c) any provisional receipt transaction and full rollback, and (d) the final create transaction containing the second owned-bike selection, entitlement queries and ride insertion.

Require transaction/backend identity, statement ordering and commit/rollback evidence, not two application-supplied “access passed” labels. Pin source to distinguish the similar garage-classification query sequences. A read of final committed rows alone cannot prove the pre-preparation transaction happened. An activity snapshot can also miss short-lived transactions. The specific lossless, privacy-safe database tracing facility and its authorization remain unresolved; do not invent existing instrumentation or change production handlers to obtain it. Without adequate traces, retain this proof obligation as BLOCKED.

Add separately authorized negative cases for wrong owner, deleted bike and inaccessible entitlement, and a controlled inter-check state change only if a legitimate external schedule can establish it without replacing the checks. Do not claim such scheduling currently exists. Match denials and absence of row effects to the responsible transaction. Historical replay is a separate case because `garage.ts:895–902` may return before `:904–908`.
