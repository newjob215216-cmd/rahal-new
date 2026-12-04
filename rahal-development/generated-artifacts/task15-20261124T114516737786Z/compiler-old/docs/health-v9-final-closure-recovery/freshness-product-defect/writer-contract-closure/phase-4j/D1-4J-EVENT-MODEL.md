READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Event model

E0 auth/request; E1 original pre-receipt checks; E2 initial arbitration/observation; E3 O; E4 final arbitration; E5 domain; E6 response persistence; E7 commit; E8 delivery.

**Current source has no separate E4:** E2's fresh reservation remains through E3–E7. Raw ride has no current E3 O; its analogous conflict is I→P. Introducing E3 there is a change, not reconstruction.

| Callback | Exact current event order |
|---|---|
| Sync mutate | E0 identity/envelope exceptions → BEGIN → E1 immutable/evidence/authority checks → E2 claim/read → matched replay-only evidence checks and E7/E8, or E3 O/clearEpoch → E5 live entity checks/domain/Y → E6 → E7 → transformed E8 |
| Sync clear | E0 identity/op → BEGIN → E2 → replay E7/E8, or E3 → E5 original selection/clear/privacy/Y → E6 plus epoch update → E7/E8 |
| Raw ride | E0 identity/authority/envelope → E1 recordedAt validation → BEGIN → E2 → replay E7/E8, or E5 discovery/P/existing-S/command checks/state/mileage → E6 → E7/annotated E8 |
| Motorcycle create | E0 identity → E1 initialService evidence, odometer, identity/mileage/image and ID validation → BEGIN → optional E2 → replay E7/E8, or E3 → E5 capacity/config/identity/create/initial service → optional E6 → E7/E8 |
| Legacy ride | E0 identity/resource → separate owned/access transaction commits → E1 normalized payload/authority/start/clientRequestId/size/op validation → actual BEGIN → optional E2 → replay E7/E8, or E3 target/access → E5 tombstone/createRideOnce/mileage/Y → optional E6 → E7/E8 |

## Lifetime/type

* E0 and request-only E1: application-local, not rolled back; rejected request ends without receipt. Legacy preflight can commit reconciliation separately.
* Database E1 reads: statement-local observations. Re-running them later may change denial precedence; not silently interchangeable.
* E2/E4 INSERT: transaction-local uniqueness arbitration and potential U FK effects. Successful insertion is rollback-sensitive, not durable success.
* E2/E4 conflict response SELECT: statement-local observation of committed data, not future authorization. At READ COMMITTED each statement may see a later commit; this is an explicit design assumption, not deployed evidence.
* E3: O initializer/lock transaction-local. Commit/release in a separate transaction cannot protect later I/domain work.
* E5/E6: rollback-sensitive writes, must remain in one authoritative transaction.
* E7: makes new receipt/domain durable together; observed successful commit differs from ambiguous transport loss.
* E8: observation/delivery only, never extends locks or authority.

## Candidate B precise transaction boundary

Probe transaction contains original E1 as applicable and old E2, **no E3/E5**. Existing replay/mismatch follows original checks and terminal handling. If newly inserted, explicitly roll back completely and confirm termination.

Only after confirmed probe rollback: **BEGIN final transaction, acquire E3 inside that transaction, perform E4, then E5/E6/E7**. The brief's “acquire O/start final transaction” cannot literally mean acquire and release a transactional O lock before beginning final work. O and final I/domain must share the same transaction.

E4 existing result returns that route's historical replay or mismatch without fresh domain execution. E4 new result permits original domain suffix. No raw-route current ownership gate is added to E4 replay. Unknown probe termination prevents this transition.

The sequence is precise enough to expose its semantic delta, but is not selected or accepted.

For the installed full-transaction wrapper, a newly claimed probe cannot simply return “fresh,” because normal callback return commits. A proposed implementation would need a private planned-abort outcome generated only after a confirmed new claim with no domain effect, thrown through the wrapper's awaited ROLLBACK. Only that distinguished outcome returned after successful transaction termination may enter the final phase. Rollback failure replaces the expected outcome with failure; arbitrary exceptions and commit errors must never be caught as permission to continue. No code or new helper is implemented here.

Freeze original request-derived IDs, body/hash inputs and already evaluated request-time validation once. Do not regenerate a legacy ride ID, rehash normalized values, resample recordedAt validation or replay the committed legacy preflight as an automatic retry. Fresh domain-time and state checks remain in their original suffix positions.
