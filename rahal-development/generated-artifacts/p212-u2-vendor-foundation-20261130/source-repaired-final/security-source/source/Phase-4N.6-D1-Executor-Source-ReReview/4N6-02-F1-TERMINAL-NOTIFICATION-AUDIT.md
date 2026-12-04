READ-ONLY SOURCE RE-REVIEW · NO NATIVE QUALIFICATION · NO ACTIVATION

# F1 terminal-notification audit

All executor citations refer to `lib/db/src/transactionDisposition.ts`.

## Handler and ownership

The current invocation owns `fatalObserved` and `notifyPendingFailure` (`:56,60`). Handler `:62–65` sets the latch and invokes only its locally assigned resolver. It does not reject a promise, call user callback code, execute SQL, release, retry or throw. The flag is never cleared.

The listener is attached after successful checkout and before capability/setup/BEGIN (`:119–126`). The executor removes only its own listener after release returns (`:110`); it does not remove pool listeners. Release exceptions retain observation and mark disposition unconfirmed.

## Exact notification ordering

`observePending` attaches fulfillment and rejection handlers immediately (`:75–78`). Both produce a fulfilled classified record; even `throw undefined` remains an error record rather than success.

Its notification promise (`:79–84`) can fulfill with fatal or settled. If the event occurred before notifier installation, the fatal latch resolves it immediately. Operation settlement also resolves it. There is no Promise.race or rejected notification.

After fatal notification, `:86` marks UNSAFE_OWNED. Crucially, `:89` still awaits the classified operation settlement. The executor does not take the release path merely because notification arrived.

A later rejection is already handled and is thrown by identity at `:90` into the surrounding awaited command/callback path. A later value returns at `:91`, then existing live checks reject fatal continuation. Notification does not choose transaction outcome.

## Unhandled-rejection analysis

The operation has both handlers attached in the same synchronous helper invocation. Native promise reaction scheduling cannot expose a turn with an already-rejected operation left without those handlers.

`void settled.then(() => resolve("settled"))` is not an unobserved rejecting race: `settled` fulfills on both original outcomes, and this continuation only calls a native promise resolver with a literal string. Under normal native Promise semantics it has no rejection-producing application callback.

The helper's own rejection is awaited at `:142` or `:158`. Synchronous query/callback invocation errors occurring before helper entry are caught by the enclosing guards. No pending promise has been created in the ordinary synchronous-throw case.

Hostile thenables, modified Promise primitives or malicious callback behavior are not part of the frozen trusted-callback contract.

## Monotonicity and cleanup

Multiple events only set true and re-resolve the same notification. The finally (`:92–94`) clears the notifier, not the fatal latch. Serial executor operations prevent an old helper's finally from clearing a concurrently owned newer helper.

If settlement wins notification just before fatality, subsequent `requireLive` checks still see the fatal flag. Between operations the notifier may be absent, but the latch preserves the event.

If no settlement ever occurs, the executor retains ownership even after notification. This is accounted-for pending work, not cleanup success or a finite-response guarantee.
