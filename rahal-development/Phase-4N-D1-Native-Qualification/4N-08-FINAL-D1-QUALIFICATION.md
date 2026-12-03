NATIVE QUALIFICATION · NO ACTIVATION

# Final D1 native qualification decision

**C — IMPLEMENTATION BOUNDARY INVALID / NEW SCOPE DECISION REQUIRED**

## Decision basis

The owner-required K-POOL-01 gate failed for the explicitly injected queryable rollback-failure transport model. The actual unchanged sync mutate callback correctly stopped its original request, but the actual unchanged shared native stack returned an aborted client to the pool and handed it to a next borrower. PostgreSQL itself returned 25P02 and independently reported that same backend idle in transaction (aborted).

This is native counterexample evidence for **that declared fault model**, not a source-plausibility judgment, ordinary/naturally occurring ROLLBACK-error claim or production-database observation. Report 04 describes the one-frame SQL substitution and its limits without concealing them.

The existing wrapper returns the client before the route's outer catch can act. Satisfying the mandatory safe-disposition boundary for this nonfatal failure requires an excluded wrapper/pool/driver/shared recovery scope, or an explicit support-contract/fault-model decision by the owner. The three-file D1 source authorization does not include that machinery. The current brief explicitly requires STOP/new scope rather than patching around the failure.

Accordingly no production correction, disposition/reset/recycle/retry workaround, Health work, activation or further qualification was performed. The remaining mandatory scenarios are BLOCKED by the STOP, not passing, waived or silently omitted.

## What actually executed

* Actual private PostgreSQL 16.10 with READ COMMITTED, real owner FKs/key uniqueness and unchanged installed stack.
* Actual sync mutate callback over private HTTP using its existing signed test-auth mode.
* One acknowledged probe-rollback control: final O precedes independent final receipt INSERT; original epoch conflict returns 409; final rollback cleans receipt/owner-state writes.
* One nonfatal rollback-rejection transport fault: native probe INSERT confirmed; caller 503/no final; real next borrower inherits same aborted client/PID and gets 25P02.
* Independent protocol observations, native statement log, separate observer counts/pg_stat_activity/pg_locks, public pool accounting and client PID.
* Successful recording command exited 0, child exited 0; private cluster stopped. That successful fixture command asserts the unsafe counterexample—it is **not a successful qualification campaign**.

Three earlier fixture-preparation commands exited 1 before any target callback. They remain failed setup evidence in report 01, not product runs, retries or PASS.

Fully qualified callbacks: **0/5**. Actual callbacks invoked: **1/5**. No valid fresh-domain-success path or retained historical replay was executed. Other four actual callbacks and full matrices are not natively qualified.

## Mandatory final statuses

D1 implementation = COMPLETE

Source review = A

K-POOL-01 = FAIL

PI-01 = BLOCKED — not run after STOP

PI-02 = BLOCKED — not run after STOP

PI-03 = BLOCKED — not run after STOP

PI-04 = BLOCKED — not run after STOP

PI-05 = BLOCKED — not run after STOP

PI-06 = BLOCKED — not run after STOP

PI-07 = BLOCKED — not run after STOP

PI-08 = BLOCKED — not run after STOP

PI-09 = BLOCKED — not run after STOP

PI-10 = BLOCKED — not run after STOP

PI qualification = BLOCKED

D1 qualification = C — NOT COMPLETE / NOT PASS

Activation = NOT AUTHORIZED

Health = OPEN

H5 = NOT AUTHORIZED

EX10 = OPEN — isolated native observations do not authorize activation

## Exact eight-report package

Under `Phase-4N-D1-Native-Qualification/`:

1. `4N-01-ENVIRONMENT-AND-INTEGRITY.md`
2. `4N-02-INSERTION-EVIDENCE-RESULTS.md`
3. `4N-03-PROBE-ROLLBACK-RESULTS.md`
4. `4N-04-K-POOL-01.md`
5. `4N-05-PI-01-PI-10.md`
6. `4N-06-FIVE-CALLBACK-FUNCTIONAL.md`
7. `4N-07-CONCURRENCY-LIFECYCLE-ATOMICITY.md`
8. `4N-08-FINAL-D1-QUALIFICATION.md`

All begin with the required banner. Qualification-only runner is explicitly isolated under `.qualification/phase4n/`; generated bundles/logs/data are disposable `/tmp` artifacts, not production changes or extra reports.

## Exit integrity

Entry and exit HEAD are identical: `374d4bee303d0b06aa446eb7c3223e901cca770c`; tracked count remains 2,762. Entry tree was clean. Protected per-path inventory is **3,203 → 3,211**: exactly eight new report entries, 3,202 existing entries byte-identical, and the one disclosed memory note below changed.

All 109 previous reports, three D1 routes, shared/bootstrap/helpers, existing tests, protected Health, schema/migrations and five separately hashed installed wrapper/driver/pool files are unchanged. Both complete schema/migration manifests and source/installed hash ledger were checked. The isolated CJS fixture is separately hashed (not included by the protected inventory's extension filter); it is the explicitly permitted disposable qualification-source exception, with no production integration or package/config change.

Observed exit working tree:

```text
?? .qualification/
?? Phase-4N-D1-Native-Qualification/
```

Documentary checks verified eight exact filenames/banners, one final C decision, every mandatory status, per-case PI results, source/schema/installed/fixture hashes and recorded native evidence. `git diff --check` is clean. No stopping case was rerun for these file/record checks.

One existing memory topic, `.agents/memory/verification-evidence.md`, receives a durable evidence-method note: modeled fault input versus native outcome, and no rows/locks versus clean next-borrower disposition. It does not modify product behavior or previous reports.

## Required next authorization

Stop. Review the declared fault model and native evidence, then authorize a separate scope decision for the rollback/shared-client disposition boundary—or explicitly redefine/justify supported faults and the missing evidence required for them. Do not interpret source review A or this phase's report delivery as qualification/activation approval.

No further test/correction/activation phase begins automatically. No Apply to Main, push, deployment or manual commit was performed.
