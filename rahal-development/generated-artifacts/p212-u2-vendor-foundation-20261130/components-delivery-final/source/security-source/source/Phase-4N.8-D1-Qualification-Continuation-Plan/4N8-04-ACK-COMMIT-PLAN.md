READ-ONLY CONTINUATION PLAN · NO EXECUTION · NO ACTIVATION

# ACK and COMMIT ambiguity plan

The retained frame parser can identify C and Z and forward genuine server bytes (`phase4n/runner.cjs:105–117`); the current runner does not contain hold/drop modes. A qualification-only relay extension is the smallest scope, not a driver patch. Scope is E until separately authorized/prepared; the proposed server/relay/client evidence establishes external outcomes, not hidden client state.

## G mechanism matrix

| Mechanism | Event-driven fixture proposal | Required evidence / PASS boundary | BLOCKED boundary |
|---|---|---|---|
| Delayed, eventually delivered ACK | Retain exact native completion frames for one tagged command; independent observer/controller barrier then forwards them once | Before forwarding, lease remains owned, command/request pending, no final or clean release. After genuine C/Z delivered, correct normal continuation and single release | Cannot associate frames/command/client, cannot prove withholding, or timer needed |
| ACK lost, backend continues, connection remains live | Drop selected completion frames without fabricating replacement; observe backend state independently | B only: pending ownership/no continuation during established observation interval | Full terminal completion is E: no supported timeout; finite silence cannot prove eventual termination or permanent safety |
| Connection lost before delivered ACK | Withhold completion; cut fixture transport once at recorded protocol barrier | Terminal failure, no retry/final, no premature clean release; settlement and independent old-client removal/accounting | Native connection failure not delivered, operation never settles, or old client cannot be accounted |
| Ambiguous command outcome | Cut before reliable client completion; retain server and observer evidence separately | Caller stays unconfirmed even if observer later resolves DB outcome; no retry or inferred rollback | Caller outcome not observable independently of HTTP, or evidence cannot identify transaction |

For delayed successful acknowledgement, legitimate continuation **after** authoritative completion is allowed. “No continuation” applies during withholding and after terminal failure—not forever after an eventual valid ACK. Never change that distinction to obtain PASS.

Discarding only C while delivering Z may create an artificial protocol-result shape rather than normal loss. Prefer a contiguous completion suffix (C/Z and any not-yet-delivered response bytes), record exact byte boundaries, and never reassign later frames to another query.

## H COMMIT cases

1. **Accepted by PostgreSQL, unavailable to caller:** a unique disposable domain marker written by actual transaction work; observe genuine COMMIT command completion and server I at relay, withhold from caller, independently read committed marker, then close transport. This is observer-known COMMIT, caller-unknown—not globally unknowable outcome.
2. **Genuinely unresolved at observation time:** cut around COMMIT submission before reliable completion; record sent/forwarded/received bytes separately. Later observer result may resolve DB state but cannot authorize retry or upgrade earlier caller knowledge. If independent outcome stays unknown, preserve UNKNOWN and block full accounting where necessary.
3. **Connection failure after completion already delivered:** a different boundary; cannot claim lost ACK merely because a later socket closes. Trace delivered C/Z and client outcome.

Use actual executor results for infrastructure outcome, not route HTTP alone. `transactionDisposition.ts:165–174` distinguishes rejected work/rollback from returned work/COMMIT_UNKNOWN; acknowledge must complete before COMMIT_CONFIRMED. `179` can still detect a fatal event after release; terminal failure does not automatically mean callback failure.

| Classification | Evidence needed |
|---|---|
| COMMIT_CONFIRMED | Returned callback, authoritative client COMMIT/I completion and safe disposition; native committed effect |
| COMMIT_UNKNOWN | Callback returned, COMMIT attempted, authoritative client completion absent; infrastructure outcome COMMIT_UNKNOWN, explicit disposition; server outcome recorded separately |
| CALLBACK_FAILED | Actual work rejection before COMMIT admission, no COMMIT sent; error identity only preserved after confirmed rollback/clean release, otherwise infrastructure failure with callbackOutcome REJECTED |

A successful server COMMIT plus caller UNKNOWN is expected for the deliberate lost-ACK case. Do not require rollback of an already committed effect.

## Shared adversarial oracle

Correlate invocation/lease/client/PID/SQL/marker and all transport directions. Count domain attempts, not only retained rows; require one callback, no automatic second transaction. Observe old PID and pool membership as well as a healthy next borrower. Never equate HTTP error, empty rows or release(true) with cleanup. Never present deliberately held frames as naturally occurring timing. Event-driven withholding ends only on the declared controller event; teardown after a blocked case is not request completion.

Any required new timeout, production change, unsafe/unobservable client or unexpected behavior stops the campaign. No silent retry. These are proposals, not executed qualification.
