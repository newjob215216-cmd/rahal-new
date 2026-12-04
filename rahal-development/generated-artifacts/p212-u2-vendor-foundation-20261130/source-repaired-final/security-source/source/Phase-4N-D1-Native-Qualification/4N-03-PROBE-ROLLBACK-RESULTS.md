NATIVE QUALIFICATION · NO ACTIVATION

# Probe and planned rollback results

## Actual control

Request:

```json
{"operationId":"n4n-control","entityId":"native-bike","entityType":"motorcycle",
 "operation":"update","clearEpoch":1,"data":{"nickname":"qualification"}}
```

The genuine sync mutate callback and unchanged wrapper executed:

```text
BEGIN / ReadyForQuery T
metadata SELECT (operation_hash absent)
I INSERT RETURNING: one DataRow / INSERT 0 1
actual planned-abort path
ROLLBACK / CommandComplete ROLLBACK / ReadyForQuery I
new BEGIN / ReadyForQuery T
O insert / FOR UPDATE / owner read
independent I INSERT RETURNING: one DataRow / INSERT 0 1
ordinary CLEAR_EPOCH_CONFLICT (request 1, actual owner state 0)
ROLLBACK / ReadyForQuery I
HTTP 409; pool total 1, idle 1, waiting 0
```

No probe O SQL, domain SQL, receipt-response UPDATE, Y or COMMIT occurred. No callback/wrapper monkey patch or savepoint was used. First probe's rollback is independently supported by real idle-ready acknowledgment and the second same-key INSERT returning a newly inserted row. Native statement log confirms matching control parameters on both claims.

Observer connection PID 5373 measured receipts 0/owner_states 0 before and after the two transactions, and PID 5390 idle, xact_start/backend_xid null afterward. It did **not** pause between these two transactions to inspect all application tables. Full whole-domain probe-state coverage is therefore BLOCKED, not inferred from a minimal schema.

## Planned rollback case statuses

| Required case | Result | Evidence/limit |
|---|---|---|
| PR-01 NEW→acknowledged rollback→final begins | PASS — actual sync mutate boundary only | ROLLBACK/I precedes new BEGIN/O/final independent INSERT |
| PR-02 rollback failure→no final | PASS — caller control only, explicit nonfatal transport-fault model | Original probe ROLLBACK request receives genuine 22012/E; no second BEGIN/O/I; HTTP 503. Shared-client safety FAIL, report 04 |
| PR-03 lost rollback acknowledgment→no final | BLOCKED | Not executed |
| PR-04 ambiguous transaction/connection→terminal UNKNOWN | BLOCKED | Not executed; do not relabel a known nonfatal rejection as ambiguity |
| PR-05 ordinary error is not planned abort | BLOCKED as full case | Ordinary final epoch error stopped with 409/no third transaction; ordinary probe-throw control not executed |
| PR-06 A's private identity not recognized by B | BLOCKED | No cross-invocation identity fault injection executed |
| PR-07 probe placeholder never commits | PASS — two tested sync mutate probes only | Both traces contain no COMMIT; retained receipt count 0; control independently reclaims key |

Neither PR-01 nor PR-07 is claimed for the other four callbacks. PR-02's caller PASS cannot imply K-POOL-01 PASS.

## Probe scope across five callbacks

| Callback | Probe insertion/cut/full rollback result | Full domain/O/Y state matrix |
|---|---|---|
| Sync mutate | PASS in acknowledged control; modeled failure caller stops, unsafe reuse FAIL | BLOCKED / incomplete beyond minimal native gate schema |
| Sync clear | BLOCKED | BLOCKED |
| Raw ride | BLOCKED | BLOCKED |
| Motorcycle create | BLOCKED | BLOCKED |
| Actual legacy ride create | BLOCKED | BLOCKED |

Motorcycle/session/initialService/createRideOnce/clear domain tables were not cloned or exercised. Their absence is not a zero-write proof for whole-application qualification.

## Failure and termination distinction

The fault replaces only one outgoing ROLLBACK wire query; the server executes failing SQL and returns native error/status. It establishes **failed wrapper rollback and inherited aborted transaction block**, not a clean full rollback ACK. Native PostgreSQL error abort cleanup did discard effects/release observed locks, but no ROLLBACK CommandComplete/ReadyForQuery I followed. `25P02` at the next borrower proves that zero retained receipts/locks was insufficient.

Original caller stopped once; no retry, second claim, savepoint, reset/recycle or subsequent final work was performed. Fixture teardown occurred only after all fault and observer evidence. No production correction.

**Probe/rollback campaign = BLOCKED / INCOMPLETE after K-POOL-01 FAIL.**
