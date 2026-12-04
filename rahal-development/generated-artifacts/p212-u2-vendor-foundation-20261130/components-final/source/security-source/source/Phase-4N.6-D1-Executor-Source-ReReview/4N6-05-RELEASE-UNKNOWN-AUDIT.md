READ-ONLY SOURCE RE-REVIEW · NO NATIVE QUALIFICATION · NO ACTIVATION

# Release and UNKNOWN audit

## Exactly once

`transactionDisposition.ts:96–117` tests and sets `releaseAttempted` before either public release call. Helper `release(true)` means clean eligibility and calls `client.release()`; helper `release(false)` calls destructive `client.release(true)`.

The clean call site is `:178`, after terminal proof and a live check. The infrastructure catch (`:181–189`) may release only if the attempt latch is false. No catch or finally can issue a second release. The new notification finally only clears a resolver.

A release exception sets DISPOSITION_UNCONFIRMED. There is no ordinary-release fallback, reset/end by a former owner, retry, reconnect or pool shutdown.

## Outcome precedence

* Original callback failure survives only clean rollback and release.
* Rollback failure or fatal latch suppresses callback identity, including the private Symbol.
* COMMIT ambiguity remains COMMIT_UNKNOWN, terminal, with no rollback recovery or replay.
* Previously confirmed COMMIT/ROLLBACK remains confirmed if release later fails; only disposition becomes unconfirmed.
* Fatality before proof acceptance prevents an outcome upgrade. It does not establish that the server rolled back.

Notification does not convert UNKNOWN to success. A fatal event after a proof check is still caught by later live checks before normal completion. Intermediate descriptive state assignments do not override the monotonic fatal latch.

## Native removal remains unproved

Installed pg-pool 3.14.0 `index.js:369–397` sets its once-only guard, installs its idle observer and routes a truthy release argument to removal rather than idle enqueue. Removal `:172–187` removes accounting membership and requests connection end; successful shutdown/waiter progression remains a separate observation.

For ROLLBACK_FAILURE_QUERYABLE_ABORTED_CLIENT, query rejection bypasses clean proof and selects destructive release, not ordinary reuse. That source path is established; no new next-borrower, lock, backend-shutdown or accounting observation was made.

REMOVAL_REQUESTED is not completed cleanup. DISPOSITION_UNCONFIRMED remains a blocking native qualification condition where authoritative accounting is required. No native PASS is inferred.
