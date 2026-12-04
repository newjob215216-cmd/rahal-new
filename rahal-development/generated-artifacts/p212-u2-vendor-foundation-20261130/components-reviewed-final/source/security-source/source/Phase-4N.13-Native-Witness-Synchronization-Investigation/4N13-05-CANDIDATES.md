# Candidate synchronization mechanisms

All candidates below are proposals or rejected designs—not implemented behavior.

| Candidate | Determinism and error modes | Required server state? | Polling / timing | Production / internals | One-shot injection? |
|---|---|---|---|---|---|
| A: native log_lock_waits event, then exact observer check | Deterministic acceptance predicate; delivery/liveness not guaranteed. Stale/wrong events rejected; missed event causes BLOCKED | Log is a trigger; final native predicate supplies proof | No polling required; diagnostic delay and finite failure budget affect liveness only | Private cluster logging configuration only; public PostgreSQL facility | Yes |
| B: repeat pg_locks until matched | Bounded condition can be safe but repeated reads are polling; deadline can miss readiness | Yes when exact predicate passes | Polling; reject for this authorization | Fixture only, public views | Yes, but readiness polling conflicts with requested constraints |
| C: protocol ParseComplete/BindComplete or write acknowledgement | Can falsely announce readiness before lock request | No | Event-based, no delay needed | Relay-only/public protocol | Yes, but wrong boundary |
| C: operation completion | Deterministic completion, not pending state; false negative for required pending condition | No | Event-based | No production change | Injection would be too late |
| D: existing local entered gate | Deterministic local event only; demonstrated readiness false negative when observer runs early | No | No polling | Fixture only | Yes, insufficient |
| D: separate server-side coordination lock | Acquiring/releasing a preceding lock does not prove the following target lock is queued; possible hang if ordered incorrectly | Not by itself | Blocking is not polling but may deadlock | May require changing target SQL; unnecessary scope | Not sufficient |
| E: exact pg_locks/activity/blocker predicate | Reliable evidence at observation, not a mechanism to await change; one early sample can miss readiness | Yes, if matched exactly | No subscription API in these ordinary views; needs an external readiness event or polling | Independent observer, public views | Yes |

## Selected composition: A + E

Use a native **still-waiting** diagnostic event for the target backend to trigger exactly one precise observer validation. Do not treat a log line as authorization to terminate.

PostgreSQL log_lock_waits emits diagnostics for waits exceeding deadlock_timeout. That is a public diagnostic facility, not a private production hook. Its delay is not proof: no action occurs merely because the interval expired. The proposed design must validate actual diagnostic format and delivery in a separately authorized fixture phase.

Keep the existing diagnostic threshold unless separately justified. Do not shrink it to manufacture a fast PASS. A finite readiness deadline may only abort as BLOCKED; it must never open the success gate. Thus correctness has no “wait N milliseconds and assume ready” rule, although completion latency and timeout false negatives remain.

This is the smallest viable non-polling design identified under the stated constraints. It requires a native diagnostic feed in addition to an observer predicate; no existing protocol frame alone supplies the missing signal.
