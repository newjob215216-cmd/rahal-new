# Independent database truth

Both markers are independently **COMMITTED**, not merely transmitted.

| Observation | Source and order |
|---|---|
| C1 marker visible | Fixture observer, sequence 59, after server completion and before delivery to caller |
| C1 marker still visible | Parent observer PID 7131, after case capture and before child teardown |
| C2 marker visible | Fixture observer PID 7213, sequence 59, before ACK drop |
| C2 marker still visible | Parent observer PID 7193, after affected-backend removal and before teardown |

Each case.json includes the complete monotonic event order and observer rows. Native postgres.log contains timestamped commands, parameters and observer queries. Parent-observer-before-teardown.json retains the separate parent result and database identity.

Independent visibility is obtained through separate connections, not from an uncommitted read on the transaction connection. The private environments have distinct ports/data directories and unique markers.

The native log and relay counts each establish one COMMIT per invocation. Database truth does not depend on inferring success from command transmission.

C2 remains `caller=UNKNOWN, database=COMMITTED`. Cleanup does not establish the commit; marker visibility establishes it independently.
