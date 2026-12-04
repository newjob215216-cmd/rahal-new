READ-ONLY SOURCE RE-REVIEW · NO NATIVE QUALIFICATION · NO ACTIVATION

# Adversarial counterexample matrix

PASS means source conformance under the frozen supported integration, not successful native execution. No scenario below was executed against a real or mocked database.

| Case | Classification | Source reasoning |
|---|---|---|
| A. Fatal while BEGIN pending | PASS | Notification marks unsafe, settlement remains awaited, command live check rejects; no admission. |
| B. Fatal after BEGIN acknowledgement before admission | PASS | Immediate post-await requireLive precedes ACTIVE assignments/callback. No await after that check before invocation. |
| C. Fatal during callback query | PASS | Callback promise remains observed; fatal latch blocks subsequent terminal SQL/continuation after settlement. |
| D. Fatal during rollback | PASS | Settled query still faces fatal check; no clean release or private Symbol. |
| E. Fatal during COMMIT | PASS | No proof upgrade without live state; UNKNOWN is terminal. Already confirmed outcome is retained if disposition later fails. |
| F. Fatal while callback remains pending | PASS | Notification is consumed but callback still awaited; no early release or invented finite liveness. |
| G. Fatal then operation rejects | PASS | Error handler was already attached; classified rejection is observed and propagated into existing catches. |
| H. Fatal then operation resolves | PASS | Returned value cannot clear latch; enclosing live check stops continuation. |
| I. Multiple fatal events | PASS | Latch only becomes true; native promise resolution is idempotent; no second operation/release. |
| J. Fatal followed by release exception | PASS for source terminality; native accounting BLOCKED | Attempt latch already set; unconfirmed disposition, no fallback or retry. |
| K. Fatal followed by destructive release | PASS for source selection; native removal BLOCKED | Only after pending settlement, one truthy public release; records request, not completed shutdown. |
| L. Notification cleanup itself fails | NOT APPLICABLE under supported execution | Cleanup is a lexical assignment to undefined, with no await, hook, user code or resource operation. Process-level failures are not a recoverable notification path. |
| M. Planned-abort-shaped callback error | PASS | Shape/description cannot match request-local Symbol identity. Original rejection remains exact only after clean rollback/release. |
| N. Planned rollback completes with fatal also observed | PASS | Fatal latch prevents private identity and clean continuation despite successful query settlement. |
| O. Operation rejects after unsafe state selected | PASS | UNSAFE_OWNED is not release; classified settlement still awaited and rejection consumed. |
| P. Notification causes premature release | PASS: prevented | Both command and callback callers await observePending; its second await cannot be skipped by notification. |

Additional ordering checks: fatal before notifier installation is recovered from the latch; fatal between helper completion and caller continuation is caught by caller live checks; notification settlement winning first does not erase later fatality.

The pending-work guarantee is conditional on the frozen no-escaped-query callback contract. Capturing builders for later use would violate that contract; this re-review does not certify it.

Native client removal, the retained queryable-aborted rollback counterexample, pool accounting, backend termination and waiter progression remain BLOCKED until separately authorized qualification. The source PASS does not change K-POOL-01 FAIL.
