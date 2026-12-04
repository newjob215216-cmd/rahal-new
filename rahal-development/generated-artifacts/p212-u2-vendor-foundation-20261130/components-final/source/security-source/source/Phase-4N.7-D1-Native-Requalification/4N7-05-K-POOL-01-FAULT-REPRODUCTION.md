NATIVE QUALIFICATION ONLY · NO PRODUCTION CHANGES · NO ACTIVATION

# K-POOL-01 fault-model reproduction

**Case F / K-POOL-01: PASS for the frozen historical counterexample.**

The same relay mechanism was retained: replace exactly one outgoing simple-query ROLLBACK frame with `SELECT 1/0 /* phase4n nonfatal rollback fault */`. PostgreSQL generates all backend messages. This is an injected transport cause with genuine native error/state, not a claim that ordinary ROLLBACK spontaneously fails.

## Native chain of evidence

| Event | Evidence |
|---|---|
| Original request | Real unchanged sync mutate, fresh synthetic operation |
| Original client | identity 2, lease 9, backend PID 2693 |
| BEGIN | BEGIN tag / T |
| New probe claim | native RETURNING DataRow, `INSERT 0 1`, T |
| Fault input | exactly one ROLLBACK frame replaced |
| Native fault result | SQLSTATE 22012 division by zero; ReadyForQuery E |
| Disposition | lease 9 public release destructive=true, duplicate=false |
| Actual pool removal | public remove event for client 2/backend 2693 |
| Request result | terminal HTTP 503 / Storage unavailable |
| Pool after request | total=0, idle=0, waiting=0 |
| Next checkout | client identity 3, backend PID 2694, lease 10 |
| Next query | SELECT 42 returns 42; ReadyForQuery I, no 25P02 |
| Independent observer | only 2694 idle, xact_start=null, backend_xid=null; 2693 absent |
| Independent retained effects | receipts=0, owner_states=0 |

The fault-mode wire trace contains one BEGIN, one receipt INSERT and the single rollback attempt, followed only by the distinct next borrower. There is no final D1 transaction, second domain attempt or retry.

The aborted state is proven by PostgreSQL E, not invented from an application error. The corrected implementation removes that connection rather than returning the same aborted client to the next borrower.

## Why this exceeds “release(true) called”

Public client-object identities, public remove event, zero pool membership before next checkout, a different backend PID, a healthy native query, and independent session disappearance agree. No zero-row/zero-lock observation or HTTP 503 is used alone.

The observer's lock query in raw evidence targets the **new borrower**, not the old backend. Old-backend absence is established by pg_stat_activity and removal evidence; do not relabel that lock query as an old-backend lock inspection.

## Scope of PASS

This closes the exact retained queryable-aborted rollback-failure counterexample in this completed native run. It does not certify all failure schedules, release exceptions, five callbacks, PI obligations, deployment drain or D1 as a whole.

Evidence: `native.json` rollback-error protocol events and `events[].independentFault`; unchanged original fault implementation is retained alongside the new isolated runner.
