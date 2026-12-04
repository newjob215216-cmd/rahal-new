IMPLEMENTATION CORRECTION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# F1 terminal-signal implementation

In `transactionDisposition.ts`, `notifyPendingFailure` belongs to one executor invocation. The existing active listener sets the monotonic fatal latch and invokes only the currently installed notification resolver. It does not throw, reject a promise, execute SQL or dispose the client.

`observePending` wraps each native control-command promise and the callback promise:

1. Attach both fulfillment and rejection handlers immediately, producing a fulfilled discriminated result containing either the value or exact rejection.
2. Install an invocation-local fulfilled notification for fatal signal or operation settlement. If the fatal event preceded installation, the existing latch immediately resolves that notification.
3. Await notification. A fatal notification marks UNSAFE_OWNED; it does not release.
4. Await the classified settlement even if fatal notification arrived first. A later rejection remains observed and is thrown by identity into the existing command/callback catch.
5. Clear the invocation's current notifier in a finally that performs **no release**.

There is no Promise.race. The settlement observer's continuation only resolves a native promise and cannot throw application code; neither notification path rejects. Operation settlement and notification are distinct facts.

A fatal event wakes the executor's notification wait but does not itself finish the route or prove cleanup. If pending work never settles, exclusive lease ownership continues indefinitely. No timer, premature handoff, detached callback execution or finite-cleanup claim was added.

If settlement wins notification immediately before a fatal event, the monotonic latch remains effective at the existing live checks. Events between operations are retained in the latch. Repeated events cannot clear failure or create another transaction.
