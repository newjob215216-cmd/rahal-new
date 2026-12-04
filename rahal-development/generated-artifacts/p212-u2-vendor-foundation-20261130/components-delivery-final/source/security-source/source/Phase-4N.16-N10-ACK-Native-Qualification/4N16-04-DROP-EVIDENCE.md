NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# ACK-DROP evidence

**N16-ACK-DROP: UNKNOWN at the caller; not relabeled PASS.**

Target: COMMIT, client 1, lease 1, backend 6719. The prepared drop-and-disconnect path ran once in a fresh private database.

| Sequence | Observation |
|---|---|
| 53–58 | COMMIT targeted; C and Z completion frames withheld |
| 59 | Marker independently visible; original lease still held, releaseEvents=0 |
| 60–61 | ACK dropped and connection cut requested |
| 62–64 | Native sockets close; passive client error monitor observes failure |
| 65–66 | Destructive release and affected-client removal |
| 67 | Executor rejects with COMMIT_UNKNOWN / REMOVAL_REQUESTED |
| 102–114 | Different client/backend passes read-only health probe |

The exact terminal is D1TransactionInfrastructureError, callbackState RETURNED, callbackOutcome RETURNED, command COMMAND_UNKNOWN, outcome COMMIT_UNKNOWN, disposition REMOVAL_REQUESTED.

Distinguish three facts:

1. **Caller operation outcome:** UNKNOWN because the intended completion was dropped.
2. **Independent database outcome:** COMMITTED—the marker is visible to a separate observer before the drop and to the independent parent afterward.
3. **Connection disposition:** removal is established by ledger and absent old backend/locks.

A thrown error does not prove database rollback. Marker visibility does not retroactively deliver an ACK to the caller. The UNKNOWN caller classification is preserved despite known committed database state.

No ACK-release event occurred in this invocation. No transaction or marker operation was reissued. The replacement connection only executed SELECT 42 for pool-health accounting; it was not used to obtain a cleaner result by retrying the uncertain operation.
