# C2 — Unknown COMMIT

**COMMIT-unknown: UNKNOWN at the caller. Database: independently COMMITTED.**

Evidence: `evidence/N17-C2-UNKNOWN-COMMIT/`.

One fresh private transaction ran on client 1, lease 1, backend 7214. The unique marker is N17-C2-UNKNOWN-COMMIT.

| Sequence | Event |
|---|---|
| 53–54 | COMMIT sent and selected by exact PID/command |
| 55–58 | Native C(COMMIT) and Z(I) completion suffix received and withheld |
| 59 | Independent marker visible; original lease still held with zero releases |
| 60–61 | Prepared ACK drop and transport disconnect requested |
| 62–64 | Native socket closure and passive client error observation |
| 65–66 | Destructive release and affected-client removal |
| 67 | Executor rejection with COMMIT_UNKNOWN |

Exact terminal: D1TransactionInfrastructureError; command COMMAND_UNKNOWN; callbackState RETURNED; callbackOutcome RETURNED; outcome COMMIT_UNKNOWN; disposition REMOVAL_REQUESTED.

No completion suffix was released to this caller. No second acknowledgement was sought. No COMMIT, INSERT or transaction was reissued.

The child exited 0 because the retained fixture's expected-unknown assertions completed. This does not make the caller outcome successful. The raw candidate-result status remains unmodified; independent adjudication records the three evidence domains separately.
