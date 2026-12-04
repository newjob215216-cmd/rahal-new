# Accounting reconciliation and teardown

| Evidence | C1 | C2/C3 |
|---|---|---|
| Callback executions | 1 | 1 |
| Original BEGIN / COMMIT / ROLLBACK | 1 / 1 / 0 | 1 / 1 / 0 |
| Original identity | Client 1 / lease 1 / PID 7152 | Client 1 / lease 1 / PID 7214 |
| Borrower | Same client/PID, lease 2 | Client 2 / lease 2 / PID 7215 |
| Probe | 42 | 42 |
| Final pool total / idle / waiting | 1 / 1 / 0 | 1 / 1 / 0 |
| Journal events | 75 | 114 |
| Retry count | 0 | 0 |

C1's two normal releases belong to distinct leases. C2's original release is destructive; its replacement release is normal. No accounting contradiction with PostgreSQL state was found.

Each execution preserves manifest hashes, database identity, native log, full event journal, caller result, parent snapshot, child exit and teardown records. Adjudications are separate append-only files; original captures remain unchanged.

Both children/invocations exited 0, stderr is empty, and no uncaught-exception artifact exists. Both private clusters shut down successfully; native logs confirm shutdown and postmaster.pid absence is recorded. Disposal evidence was collected before environmental teardown.

Protected files: 5,683; changed: zero. Historical ACK evidence is included in protection. captured-evidence-hashes.json covers the captured evidence, and final-documentary-check.json records final report hashes and repository checks.
