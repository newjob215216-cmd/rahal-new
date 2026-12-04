# Adversarial false-positive / false-negative analysis

| Adversarial condition | Required handling |
|---|---|
| Old log record / reused PID | Fresh private cluster and case identifier; record backend_start; accept records only after capture is armed for this operation |
| Another backend logs a wait | Reject PID mismatch |
| Target waits on wrong advisory key | Final check must match the known holder's exact advisory lock tag and intended key |
| Lock acquired before observer check | Reject granted=true or missing wait; do not inject |
| Holder disconnected / unlocked | Require holder still owns the exact granted lock; otherwise BLOCKED |
| Activity and lock rows change during sampling | Require matching wait, exact ungranted lock and blocker in one validation statement; retain holder. A statement is not an atomic frozen lock-manager snapshot |
| Log says “acquired after waiting” | Not the readiness event; reject |
| Event emitted before listener registration | Arm capture before target operation; retain ordered complete records and offsets |
| Duplicate / fragmented log records | Assemble full records, deduplicate and settle the gate once; never duplicate injection |
| Log reader drops data or exits | BLOCKED, never success from silence |
| Diagnostic event arrives after deadline | Already stopped; discard as late evidence, do not restart |
| Native operation errors or completes first | Stop; no pending-state claim |
| Statement timeout / cancellation / backend exit | Stop and preserve outcome; never compensate with retry |
| Release/removal observed before injection | Accounting inconsistency or changed prerequisite: stop |
| EOF/teardown clears locks | Cleanup is not a successful qualification result |

A fresh ordered pipe/stream is preferred over relying on individual filesystem-watch notifications. If a file feed is selected later, it must read from durable offsets and handle missed/coalesced notifications fail-closed; no periodic tail polling is authorized here.

The design reduces false-positive risk through conjunctive identity/lock checks. False negatives remain possible from a missing diagnostic, deadline, changed state or capture error. Such failures must remain BLOCKED.

There remains an observation-to-injection interval: a target can exit or be cancelled after proof. No stock view/log combination atomically freezes state through pg_terminate_backend. Preserve the live blocker, observe unexpected settlement/accounting and classify an unsuccessful or contradicted injection as STOP, not PASS. Do not claim absolute scheduling determinism or guaranteed liveness.

No network-buffering hypothesis is elevated to fact. No later observation may repair a failed earlier validation.
