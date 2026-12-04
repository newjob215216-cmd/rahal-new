READ-ONLY CONTINUATION PLAN · NO EXECUTION · NO ACTIVATION

# F2 exact native callback-admission schedule

Exact requirement: executor has acknowledged BEGIN, then observes a fatal event, then reaches callback admission without running the callback.

`transactionDisposition.ts:135–153` awaits the real command, checks fatal latch and BEGIN/T status, returns from acknowledge, then checks the latch again. Lines 154–158 admit work synchronously after that guard.

## Retained-harness feasibility: E / BLOCKED

The relay sees server CommandComplete/ReadyForQuery, not completion of the JavaScript acknowledge continuation. A server ACK observed or forwarded is **not** an executor-acknowledged BEGIN. Holding the frame places a fault before acknowledgement; releasing it and cutting the socket gives a nondeterministic event-loop race. Neither establishes the exact middle interval.

Rejected mechanisms:

* Arbitrary sleeps/timeouts or production delays: unauthorized, no deterministic interval proof.
* Calling client.emit(error) from a hook: synthetic event ordering, not native reproduction.
* Patching getTransactionStatus, private driver internals, acknowledge or callback entry: changes the tested execution.
* Debugger pauses/instrumented production continuation: introduces observation-driven scheduling and is not unchanged native timing proof.

This is a limitation of the **retained supported harness**, not a universal assertion that no native schedule can exist.

## Strongest legitimate complementary evidence

Keep the existing source review PASS for the immediate latch check. A separately authorized native pre-ack fatality control can prove that callback/domain counters remain zero, no planned-abort identity escapes and the client is accounted for. An ordinary acknowledged BEGIN control can prove normal admission once. Label each by its actual boundary; together they still do not PASS the exact F2 race.

Any future candidate must correlate genuine native error delivery, executor acknowledgement and callback boundary without fabricating ordering or mutating production. If public observations cannot distinguish those times, stop with BLOCKED.

## Adversarial rejection rules

Zero callback calls may simply mean BEGIN never acknowledged. Wire T may precede client processing. A different healthy borrower does not prove disposition of the old one. HTTP failure is not admission evidence. Require independent lease/backend accounting and no retries for complementary cases. Never infer an internal latch transition from an unrelated error timestamp.

Continuation needs an explicit gate decision on this residual blocker; this plan does not waive F2 or mark D1 complete.
