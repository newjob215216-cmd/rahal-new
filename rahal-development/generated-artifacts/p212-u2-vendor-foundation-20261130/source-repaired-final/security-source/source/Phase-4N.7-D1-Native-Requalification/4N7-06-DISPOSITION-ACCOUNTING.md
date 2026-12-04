NATIVE QUALIFICATION ONLY · NO PRODUCTION CHANGES · NO ACTIVATION

# Client disposition and accounting evidence

## Observed native ledger

| Client identity / PID | Leases and use | Outcome |
|---|---|---|
| 1 / 2692 | 1 ordinary commit; 2 borrower; 3 callback failure; 4 borrower; 5 probe; 6 final epoch-conflict; 7 fatal case | Leases 1–6 normal release, 7 destructive release and removal |
| 2 / 2693 | 8 healthy replacement borrower; 9 critical faulty rollback | 8 normal release, 9 destructive release and removal |
| 3 / 2694 | 10 next borrower after critical removal | Native query healthy; retained checked out during independent observation, then teardown returns it |

No duplicate release was recorded for the observed leases. The last borrowed client is held intentionally while observer SQL runs, not an unexplained leak. Child shutdown and pool.end completed; native cluster shutdown is independently logged.

Public event instrumentation records each acquire and one release per lease without replacing methods. ErrorMonitor does not satisfy EventEmitter's requirement for an ordinary error handler, so it cannot mask absence of the production handler.

## G — delayed/lost acknowledgement: BLOCKED

The retained harness has the exact rollback-replacement mechanism and this campaign's native termination barrier; it does not implement an approved deterministic delayed/lost ACK protocol. Holding ACK indefinitely would require an observation/end strategy absent from the retained runner; inventing a timeout or treating generic termination as equivalent would weaken the requested evidence. Not run.

## H — COMMIT ambiguity: BLOCKED

No retained approved lost-COMMIT-ack mode exists in this runner. Ordinary commit A is not ambiguous-commit qualification, and the rollback-error fault is not substituted for it. Not run.

## I — release exceptions: BLOCKED

The installed public release API has no dedicated native fault-injection hook. Replacing release, injecting a throwing pool listener or modifying library methods would change the supported path and require a separately reviewed qualification design. No such fault was run. Arbitrary before/after-handoff exception accounting remains unqualified.

## Stop boundary

No observed unsafe client remained unaccounted for in D/F; no production change or weakening was required for those cases. Qualification does not progress to complete executor/five-callback certification while the remaining required cases lack evidence.

Do not call REMOVAL_REQUESTED alone cleanup proof. For D/F, independent removal/accounting observations supplement it; for unexecuted release-exception paths, no such proof exists.
