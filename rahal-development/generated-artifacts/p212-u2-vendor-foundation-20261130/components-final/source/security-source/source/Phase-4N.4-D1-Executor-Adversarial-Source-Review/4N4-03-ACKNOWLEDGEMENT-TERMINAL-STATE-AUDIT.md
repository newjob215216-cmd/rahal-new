READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Acknowledgement and terminal-state audit

Executor references below use `E = lib/db/src/transactionDisposition.ts`.

## Source-supported acknowledgement

`E:109–123` requires an awaited native query result, no fatal latch, a non-array result, the exact expected command tag and public status T for BEGIN or I for the terminal command. It never checks an earlier cached idle sample or matches error-message strings.

Installed pg 8.22.0 `lib/client.js:383–390` updates transaction status at ReadyForQuery before completing the active query. `lib/query.js:136–149` completes a successful query there. Backend rejection (`client.js:421–433`, `query.js:122–133`) can occur before ReadyForQuery; the executor takes the exception path and does not use a stale status to excuse it.

`E:31–36,98` checks the public runtime method locally. No fallback guessed status, ambient type change or private driver access is present.

## BEGIN

There is exactly one BEGIN call (`E:126`). Callback invocation follows its successful acknowledgement, never precedes it. Failed setup, rejected query, wrong tag or wrong status bypass callback.

F2 remains: the acknowledgement function's last check and callback admission are separated by an await continuation without a new `requireLive`. The requested per-transition proof is therefore incomplete even though ordinary successful BEGIN sequencing is correct. Native occurrence of a fatal event in that specific interval remains unproved.

## COMMIT

One COMMIT follows a successful callback and live check (`E:137,143–147`). Outcome is set COMMIT_UNKNOWN before issuance. Rejected, multi-result, unexpected-tag or wrong-status completion is terminal. In particular, COMMIT returning a ROLLBACK tag cannot return the callback value.

No catch issues rollback after failed COMMIT, repeats COMMIT, replays the callback or makes a fresh domain attempt.

If COMMIT_CONFIRMED was already assigned and release fails, that outcome is retained independently of disposition. If a fatal latch is seen before acknowledgement proof is accepted, outcome remains UNKNOWN. This is conservative under the frozen predicate, which explicitly includes absence of a fatal latch; it is not evidence that the server did not commit. Do not reinterpret this as rollback.

## ROLLBACK

One full ROLLBACK is possible after captured callback rejection (`E:138–142`), unless the fatal check forbids commands. Query rejection or invalid proof goes directly to destructive disposition; neither callback identity nor clean release is reachable.

A fulfilled ROLLBACK result is not sufficient alone: tag/I/no fatal latch are required. No savepoint substitutes for full termination.

## Unknown and terminal paths

All settled unproven paths end in a new fixed infrastructure Error (`E:154–162`); they cannot reach `E:167–168`. No structured UNKNOWN public DTO is introduced. The outer route catches reject every nonidentical private Symbol before any final invocation.

An unresolved operation is not converted into success. This holds even if it lasts indefinitely. F1 concerns the missing event-notification path after a known fatal signal, not an invented requirement for finite cleanup on a silent socket.

These findings establish source control flow, not native command/wire/accounting qualification.
