READ-ONLY CONTINUATION PLAN · NO EXECUTION · NO ACTIVATION

# Release-exception qualification boundary

Installed pg-pool 3.14.0 `index.js:369–397` sets its one-release latch, enters _release, installs the idle listener and emits public `release` **before** removal/idle enqueue. `_remove:172–185` drops membership and emits `remove` from client.end's callback.

Executor `transactionDisposition.ts:96–116,181–189` sets releaseAttempted before either call and maps a synchronous exception to DISPOSITION_UNCONFIRMED. No fallback plain release is allowed.

## Cases and scope

| Case | Legitimate injection / evidence | Decision |
|---|---|---|
| Throw before destructive removal | One specifically authorized throwing public release listener, installed after passive recorder, on the target lease only | E in retained runner; feasible qualification-only public-API extension, no pg-pool patch |
| Throw before clean idle handoff | Same declared listener on a confirmed-rollback or committed control | Same scope; distinguish transaction cleanliness from pool ownership |
| Release throws synchronously after actual removal | No installed public event is known to guarantee this synchronous interval | E / BLOCKED |
| Error reported later after removal | Public remove observer may establish removal; throwing there is an asynchronous observer crash, not a release-call exception | NOT APPLICABLE as proof of synchronous release catch; required path remains E |
| Destructive/clean disposition ambiguous | Observe caller DISPOSITION_UNCONFIRMED, one attempted release, no fallback; inventory membership/leased identities/backend | Explicit unresolved accounting blocks closure; do not claim cleanup PASS |

The public-listener injection is an **application event-subscriber exception model**, not a naturally failing pg-pool release or transport failure. It was not implemented in 4N.7; its feasibility does not retroactively qualify that report. It requires explicit approval because it intentionally interrupts ownership handoff.

## Minimal future external proof

Establish native transaction state first, then fire only the designated listener once. Record release entry and throw, terminal infrastructure disposition, absence of a second release event/fallback and no resumed callback/final. Inspect public counts, known leases, pool remove event and exact old PID independently. Do not infer membership from a different borrower.

An interrupted release may strand a client neither idle nor successfully handed off. That is a legitimate unresolved result: preserve it, stop, and perform only declared private-fixture teardown **after** evidence capture. Killing the private cluster cannot retrospectively turn the result into successful disposal.

No retry, monkey patch, private membership mutation, manual “repair” release, client reset or vendor change is permitted. Arbitrary exception points cannot be certified by this one before-removal witness. Pure source proof of the latch remains separate from native coverage.

## Adversarial checks

The throw might prevent removal even on a transaction-clean connection: inspect ownership independently. A remove event might run asynchronously: do not label its thrown error as a synchronous API exception. One release event does not prove one attempted call if later calls throw before event emission; use terminal executor behavior plus the source-proven latch, and label the absence of direct private-call counting rather than patching release. HTTP error is not accounting. Any unresolved old client blocks full qualification.
