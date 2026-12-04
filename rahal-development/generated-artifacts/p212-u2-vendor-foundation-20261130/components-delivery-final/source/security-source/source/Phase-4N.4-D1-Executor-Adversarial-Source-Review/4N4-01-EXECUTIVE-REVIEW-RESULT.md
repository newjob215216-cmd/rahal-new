READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Executive review result

**Source review = FAIL. Stop before qualification.**

Review authority: `attached_assets/Pasted-MODE-REVIEW-ADVERSARIAL-SOURCE-REVIEW-THINKING-MAX-PHAS_1791373002563.txt`. The implementation was inspected directly, against the frozen IC-01–IC-09 contract and its state-machine requirements. The prior implementation report was not treated as proof.

## Findings

### F1 — MEDIUM: required terminal-failure notification is absent

`lib/db/src/transactionDisposition.ts:63` only assigns `fatalObserved = true`. There is no terminal-failure promise/signal resolution or equivalent notification path. The executor can notice that flag only after its current awaited operation settles (`:116–117`, `:131–137`).

The frozen `4N2-05-CLIENT-DISPOSITION-STATE-MACHINE.md:51` explicitly requires the active handler to latch failure **and resolve a terminal failure signal**, with pending operation settlement still observed. IC-06 supplies the event/pending-work ownership requirement. The implemented latch-only strategy omits the notification half.

Source counterexample: while a callback awaits a still-unsettled asynchronous dependency, a fatal client event sets the flag. Neither the callback await nor the executor promise is signalled by this handler. If that dependency remains pending, the executor remains pending despite a known fatal event. It correctly retains the lease and cannot return success, but this is not the specified event-notification design. A timer or premature release would not be an acceptable correction.

**Limit:** pg normally rejects its pending queries on fatal error, which will wake the ordinary DB-await path. This finding does not assert that every native socket error hangs, that any existing route has demonstrated this hang, or that the client is returned unsafely. It is a concrete frozen source-contract omission.

### F2 — MEDIUM: missing fatal-latch recheck at callback admission

After `await acknowledge("BEGIN", "T")` (`:126`), execution sets ACTIVE state and invokes `work(queries)` (`:127–131`) without rechecking the fatal latch. The last check is inside the separately awaited acknowledgement function (`:122`).

The frozen state machine requires a latch recheck before each transition (`4N2-05:51`), and prohibits callback admission after an active fatal event (`4N2-05:15`). A notification between the two asynchronous continuations is therefore not guarded at the actual callback-admission boundary.

**Limit:** this is a missing source guard, not a reproduced native scheduling race. Normal socket I/O does not arbitrarily interrupt synchronous JavaScript; a native schedule reaching this interval has not been established. Do not label it a demonstrated domain write or unsafe reuse.

Smallest correction boundary for F1/F2: **`lib/db/src/transactionDisposition.ts` only**, separately authorized. Preserve all route bodies and public release/acknowledgement semantics. No patch was made.

## Important non-findings and limitations

* Exactly five route substitutions and two bootstrap insertions were independently verified.
* Expected BEGIN/COMMIT/ROLLBACK tags and fresh public status are checked after query completion.
* Rollback failure cannot produce the private Symbol or normal release.
* Both public release paths are guarded before invocation; release exceptions cannot trigger a second release.
* The facade exposes five methods at its top level, but is **not a revocable capability boundary**. Retained builders can execute later; this violates the absolute no-escape claim, while falling outside the frozen trusted-callback precondition. Report 07 separates these judgments.
* No unsafe next borrower was observed in this review. Native non-reuse/accounting remains unqualified.

The source defects are sufficient to withhold a conformance PASS. They do not reopen D1 business semantics or authorize lower-layer changes.

## Status

D1 implementation = COMPLETE  
Phase 4N.3 implementation = COMPLETE  
Phase 4N.3 source implementation = REVIEWED, defects found  
Source review = FAIL  
K-POOL-01 = FAIL until native requalification  
PI-01–PI-10 = BLOCKED  
D1 qualification = INCOMPLETE  
Activation = NOT AUTHORIZED  
Health = OPEN  
H5 = NOT AUTHORIZED
