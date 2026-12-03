READ-ONLY CONTINUATION PLAN · NO EXECUTION · NO ACTIVATION

# F1: externally observable safety, not internal Promise inspection

## Necessary invariant and existing limit

The operation observed by `observePending(work(queries))` is the entire callback promise, not necessarily one SQL promise (`transactionDisposition.ts:72–95,157–164`). Both fulfillment and rejection remain observed after native fatality; no lease may be released while that operation remains pending.

The previous run recorded callback-query settlement at 5179998932, errorMonitor at 5179999719 and destructive release at 5179999821. That is native fatality/removal evidence, but not proof that the callback promise was pending at the error. Do not rewrite it as such.

Literal notification resolver invocation: **NOT DIRECTLY OBSERVABLE** with retained public observations. Its implementation remains source-proven; it need not be exposed. The external safety contract below is classification B, not internal-event PASS.

## Proposed qualification-only sequence

1. Use the actual executor and Pool with the unchanged native stack. Assign lease/client identity, backend PID and invocation ID before work.
2. Supply a qualification-only callback that awaits its actual native query and, in a finally block, awaits a harness-controlled promise before its own settlement. This does not patch a production callback or executor. Distinguish callback promise pending from SQL promise pending in every record.
3. Establish native query entry by the genuine server NOTICE barrier retained from 4N.7. Terminate that exact backend using the independent native observer. The gate holds callback settlement regardless of whether the query rejects before or after the client error.
4. Observe native error with passive errorMonitor, not an ordinary swallowing handler. At the event and the subsequent controller barrier, record callback still gated, lease not released/removed, pool occupancy and outstanding invocation. No timer/sleep determines event ordering.
5. Allow the callback to settle exactly once by resolving the harness gate. Preserve its query rejection. Record terminal infrastructure failure, one destructive release attempt, actual pool removal and independent backend disappearance.
6. Check a next borrower, old-client nonmembership/accounting, no replay/retry and completed runner/teardown. Retain ordinary controls from the authorized campaign; do not automatically rerun completed gates.

This deliberately holds a **test callback** pending; it does not claim an untouched real route's SQL remained pending until the fatal event. If the required contract specifically demands SQL-promise pending rather than executor-operation pending, that narrower schedule stays BLOCKED until genuinely observed. Public barrier bookkeeping must be separate from captured evidence; do not alter results to create ordering.

## Sufficient external PASS criteria

Native fatality occurs with the executor's callback promise demonstrably unresolved. No release occurs through the controlled pending interval. Callback settlement is observed before release. Terminal infrastructure failure propagates; no private planned-abort identity or final transaction appears. One destructive disposition, no unsafe old client borrowable, healthy next borrower, old backend absent and completed runner are jointly required.

No pending callback completion, inability to associate PID/client/lease, unhandled process failure or unresolved disposition means BLOCKED/FAIL as appropriate—not cleanup PASS. A safety violation is FAIL; inability to create or observe the schedule is BLOCKED.

## Adversarial exclusions

A healthy different borrower alone can hide the old client: require pool counts, identity lifecycle and independent old-backend/session observation. Query rejection alone is not fatal-client evidence. An error listener must not mask a missing production handler. The test gate proves only the declared callback interval; no hidden notifier signal is claimed. Later cleanup cannot retroactively validate an earlier release. No retry may erase a failed first attempt. HTTP status is irrelevant to settlement proof.

No arbitrary delay, new timeout, production signal, private-driver hook or package change is needed for this proposed external equivalence. Fixture implementation and execution still require separate authorization.
