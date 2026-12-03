# Phase 4N.13 evidence-to-change traceability

| Established limitation | Implemented fixture response |
|---|---|
| entered.open follows client initiation rather than native readiness | Local entered remains admission only; observer awaits native readiness internally |
| Parse receipt does not prove a lock wait | No relay frame or write completion grants readiness |
| Required one-shot observation ran before the native wait | Matching native wait diagnostic is now required before the one validation query |
| Generic advisory row did not identify the intended lock | Exact fixed tag, database, mode, target epoch, holder and blocker checks |
| Later independent observation cannot repair the earlier failure | No validation retry; single-use guard is consumed before awaiting readiness |
| Logs alone can be stale or incomplete | Exact observer validation remains independently mandatory |
| Fixture errors must not become product conclusions | Feed, deadline and predicate failures fail closed without injection |

Prior N12 client 1 / lease 1 / PID 4909 observations are historical evidence only. No new native identity or result is fabricated.

The retained post-injection fatal observation, callback gate, executor settlement checks, removal checks and replacement borrower remain unchanged. Admission metadata is captured before submitting the target operation; it is not readiness validation.
