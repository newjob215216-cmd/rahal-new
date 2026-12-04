# Late-failure matrix

| Path | Consume then fail before domain | Consume, write domain, fail later | Source-grounded final observable state |
|---|---|---|---|
| Maintenance receipt | MISSING | MISSING | Not newly qualified |
| Part photo | MISSING | MISSING | Not newly qualified |
| Document storage | MISSING | MISSING | Not newly qualified |

No new late-failure vector was executed. No transaction atomicity, rollback or claim-consumption durability was inferred from a passing helper.

Completing these cells requires tracing the existing transaction boundary and adding qualification-only staged failure vectors against the actual manifest. It does not require permission to execute PostgreSQL or native qualification.

These are **BLOCKED — FIXTURE DEFECT** obligations. Missing native ingestion is not their explanation.
