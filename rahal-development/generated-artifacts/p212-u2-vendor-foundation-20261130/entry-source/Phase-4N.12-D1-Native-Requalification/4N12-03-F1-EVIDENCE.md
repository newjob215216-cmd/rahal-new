NATIVE REQUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# N10-F1 evidence

**BLOCKED. One native case invocation, no retry.**

The exact stopping message from `.qualification/phase4n9/observer.cjs:38` is:

```text
BLOCKED: native pending advisory wait not witnessed; no retry
```

## Observed sequence

The complete append-only event journal is `evidence/N12-N10-F1/case.json`, capture.events:

| Sequence | Observation |
|---|---|
| 35 | Client 1, lease 1, backend 4909 acquired; pool total 1, idle 0, waiting 0 |
| 36 | BEGIN command sent |
| 37–40 | BEGIN CommandComplete and ReadyForQuery(T) received and forwarded |
| 41 | Callback entered once, after authoritative BEGIN acknowledgement |
| 42 | Native operation initiated by callback |
| 43 | Extended-protocol Parse for SELECT pg_advisory_xact_lock($1::bigint) |
| 44 | Required one-shot observer witness failed; fixture recorded STOP |

The observer already held native advisory lock key 4121001. At the mandatory witness, backend 4909 was active but reported **Client/ClientRead**, with only a granted virtualxid lock. No ungranted advisory lock was present in that observation.

Because that prerequisite failed, the fixture did **not** issue pg_terminate_backend, release its callback gate, observe fatality, await executor settlement, test destructive removal or admit a replacement borrower.

## Later independent evidence—not a replacement witness

Native log timestamps establish the order:

* 13:19:28.499 / .509: mandatory observer activity/lock queries.
* .515 / .526: post-stop child evidence queries.
* .548: PostgreSQL executes the advisory-lock statement on backend 4909.
* .561 / .580: separate parent observer sees Lock/advisory and an ungranted advisory lock.

The genuine wait therefore appeared **after** the required checkpoint failed. This temporal difference is not conflicting identity/accounting and cannot retroactively qualify the failed gate. No additional fatal injection or resumed case occurred after the later observation.

The code opens the fixture's entered barrier after initiating tx.execute, before a native wait has necessarily become visible. This attempt demonstrates that the one-shot native observation can precede the actual lock wait; the transport's precise timing cause is not claimed.

## Qualification boundary

Proved: corrected identity, original client/lease/PID, BEGIN acknowledgement before callback, one callback entry, native observer lock and a later actual pending advisory operation.

Not proved: fatal event while pending, external callback fatal safety, terminal disposition, destructive removal or safe next borrower. No internal F1 notification was directly observed.

Executor terminal remained unobserved/null, not a successful transaction and not a demonstrated production defect. Child stderr is empty, but that is not PASS. Both child and invocation exited 2.
