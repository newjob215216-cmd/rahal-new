# Five-callback matrix feasibility

**Classification: FEASIBLE WITH FIXTURE-ONLY EXTENSION**, subject to executor and environment prerequisites. Approved callbacks only:

| Callback | Fresh success / domain effects | Failure and rollback | Ownership interaction | Existing / missing coverage |
|---|---|---|---|---|
| 1. Sync mutate | Atomic receipt and original operation/state effects | Original validation/authority errors; NEW probe full rollback | Final O-before-I; epoch/lifecycle and original P/S order | Phase 7 actual probe→rollback→final epoch-conflict plus exact rollback fault; successful suffix/replay/PI/lifecycle cells missing |
| 2. Sync clear | One fresh clearEpoch change and atomic receipt | Original failures, probe rollback; no replay increment | Owner lock and clear/replay precedence, no new epoch gate | Full actual route matrix missing |
| 3. Raw ride state | Original state/time/immutable/mileage effects and receipt | Original errors, raw 400 mapping; probe rollback | Final O, retained P-before-existing-S and live ownership | Actual route native cells missing |
| 4. Motorcycle create | One motorcycle, initial service/Y, atomic response | Capacity/configuration/identity errors; probe rollback | Original access/owner state; 201 creation/200 replay | Actual opId/no-opId route cells missing |
| 5. Actual legacy ride create | Single successful-insert mileage effect; stable generated ID/time | Original preflight/clientRequestId/error paths; probe rollback | Earlier owned/access preflight preserved, actual final owner ordering | Actual callback cells missing; preflight alone is insufficient |

For **each** callback the remaining common columns are:

* **COMMIT ambiguity where applicable:** actual final domain/receipt truth separately from caller knowledge; no duplicate suffix or transaction restart.
* **Release/disposition:** same real lease correlated with command proof, release/removal and native backend; infrastructure fault must not leak planned-abort identity or start a final.
* **Pool/client lifecycle:** original and next lease identities, pool counts, terminal commands/status, safe reuse/removal or explicit stop.
* **Accounting:** INSERT RETURNING versus R, literal original key/hash, native locks/transaction outcome, domain diffs, original response/error mapping, completed runner and pre-teardown observation.

All cells preserve DG §5, K1-03 and Phase 4N.8 report 06: historical replay, malformed/null receipts, mismatch/error precedence, interval peer wins, clean recreation/deletion/transfer/redaction, applicable PI and existing no-operation-ID branches. Both sync compatibility configurations and raw/prefixed aliases require their applicable evidence.

The current prepared binding exposes pool/sql/run, not these complete routes or domain seeds. A separately approved full private fixture must use unchanged real routes/schema/migrations and synthetic dependent data. No production hook is presumed.

## Legitimate shared witnesses

A real fresh probe/final trace may jointly prove INSERT evidence, rollback ordering, owner acquisition, atomic commit and lease accounting. A real final PI wait may cover both a PI outcome and that callback's concurrency cell. Shared traces count only actually observed properties.

One callback cannot stand in for another's hash, wrapper or side effects. An executor SELECT/marker case does not certify domain outcomes. Uncontended INSERT does not qualify pending arbitration. Generic executor fault evidence is reusable for its narrow primitive, not automatically every route catch/continuation mapping.

The full cross-product of every imaginable failure with every route is not newly required. Required cells are those applicable under the frozen matrix; reuse removes redundant execution only when equivalence and actual evidence scope are explicit.
