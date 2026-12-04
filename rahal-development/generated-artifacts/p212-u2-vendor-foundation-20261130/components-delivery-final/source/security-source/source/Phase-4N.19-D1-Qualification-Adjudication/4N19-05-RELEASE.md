# RELEASE adjudication

**N10-RELEASE: UNKNOWN.**

Source: Phase 4N.18 evidence/N18-R1-RELEASE-BEFORE-HANDOFF/{case.json,manifest.json,postgres.log,parent-observer-before-teardown.json,teardown-integrity.json}. No Phase 18 report exists.

Client 1/lease 1/PID 7630 executes BEGIN, SELECT 1 and one ROLLBACK. Journal 57 records public release, 58 fault entry, 59 subscriber throw, 60 infrastructure rejection, 61 unresolved evidence. Fault counters: entries=1, throws=1.

| Independent domain | Proven fact | Not established |
|---|---|---|
| A. Rollback truth | ROLLBACK_CONFIRMED; native completion and idle transaction state | Nothing implies failed rollback |
| B. Client handoff truth | One public release event followed by pre-handoff exception | Safe return or destruction |
| C. Pool ownership truth | total=1, idle=0, waiting=0; RELEASE_EVENT_NOT_HANDOFF_PROOF | Idle/reusable ownership |
| D. Backend lifecycle truth | Parent PID 7607 sees PID 7630 alive, idle, xact_start null, no locks | Pre-teardown backend removal |
| E. Cleanup/removal truth | No remove event; DISPOSITION_UNCONFIRMED | Successful cleanup |

The source-identified exception is `qualification public release subscriber failure` in retained accounting.cjs. The capture records its throw boundary/count and terminal infrastructure result, not an original exception stack. No later stack is invented.

No replacement checkout, compensating release, replay or retry occurred. Clean private shutdown is environmental cleanup only.

## Contract-based consequence

Phase 4N.6 report 05 and Phase 4N.8 reports 05/08 explicitly require unresolved ownership to block closure. The current result is acceptable **as a recorded terminal classification**, but is **not sufficient for D1 closure**.

It demonstrates the authorized application subscriber interrupting handoff. It does not establish a naturally occurring pool failure, unexpected production-contract violation or external infrastructure failure. The executor preserves the uncertainty as specified. The retained fixture intentionally stops without repair; this is its bounded evidence scope, not proof that cleanup happened invisibly.

Existing observations cannot establish safe ownership: the backend remains alive and the pool has no idle member. A historical teardown cannot repair that evidentiary gap.

A separate qualification-scope decision is necessary before any distinct further case. If safe cleanup remains a mandatory native obligation, new evidence is required; rerunning this unchanged case cannot retroactively provide it. Whether a legitimate new fixture boundary can supply that evidence is not established. No fixture change, cleanup design or new execution is proposed here.
