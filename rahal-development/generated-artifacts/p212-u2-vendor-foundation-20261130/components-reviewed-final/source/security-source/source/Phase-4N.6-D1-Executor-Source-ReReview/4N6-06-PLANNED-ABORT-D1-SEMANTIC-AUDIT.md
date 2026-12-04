READ-ONLY SOURCE RE-REVIEW · NO NATIVE QUALIFICATION · NO ACTIVATION

# Planned-abort and D1 semantic audit

Route paths below are under `artifacts/api-server/src/routes/`.

## Exact bindings and identity

| Route | Executor site | Probe Symbol cut | Exact identity guard |
|---|---:|---:|---:|
| sync mutate | sync.ts:153 | 200 | 531 |
| sync clear | sync.ts:558 | 567 | 604 |
| raw ride | ride.ts:143 | 154 | 487 |
| motorcycle create | garage.ts:302 | 314 | 432 |
| actual legacy ride create | garage.ts:890 | 902 | 946 |

Independently comparing full files with the pre-implementation HEAD plus only the authorized callee transformation confirmed exactly 2/1/2 replacements. Direct hashes also match Phase 4N.5 correction entry. No callback, prepared value, hash, operation ID, catch or final invocation changed.

## Insertion proof, not response shape

Sync's helper (`sync.ts:69–101`) returns NEW_INSERT_CONFIRMED only from INSERT RETURNING rows; otherwise it returns EXISTING_MATCH after hash verification. Existing response returns before the probe cut (`:190–200,:565–567`).

Raw ride (`ride.ts:145–154`) and garage (`garage.ts:305–314,:893–902`) similarly branch on insertion evidence, not receipt response contents. Malformed/null/legacy JSON cannot create the lexical request-local Symbol. Another Symbol with the same description is not identical.

Receipt-bearing probes stop before the domain suffix. The executor stores the callback rejection, proves full rollback/I, completes clean release, then returns that exact identity (`transactionDisposition.ts:160–194`). A fatal notification never generates it and a latched fatality suppresses it even if rollback later completes.

Garage's optional no-receipt path remains a separate single execution, not an insertion-backed planned abort.

## Frozen semantics remain unchanged

A1 matching committed historical replay stays terminal without adding current-ownership authorization. B1 uniqueness remains the existing database claim mechanism. C2/C3 insertion-defined clean recreation remains unchanged.

Provisional receipt rollback ends priority; a peer may win before final. Final owner acquisition may fail before late replay/mismatch. Late receipt observation remains statement-time. UNKNOWN never grants a retry or fresh domain attempt within the reviewed routes.

The existing exact activation drain requirement remains mandatory: affected old callbacks/requests/transactions must be fenced and authoritatively drained before the new order becomes authoritative. This review performs no drain or activation.

## Scope and trust

The shared bootstrap still constructs the same pool (`lib/db/src/index.ts:15`), owns idle errors (`:50`) and binds the executor (`:59`). No unrelated producer changed.

The facade exposes only the five top-level bound methods. It is not a malicious-code sandbox or revocable builder boundary: sole ownership, awaited queries, no escaped builders, no callback transaction-control SQL and no throwing/unowned pool hooks remain frozen assumptions. F1/F2 did not broaden these promises.

No Health, U/I coordination, delivery authorization or ownership policy was added or reinterpreted.
