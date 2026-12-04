# Exact prior N10-F1 timeline

Sources: evidence/case.json event sequences and snapshots, evidence/postgres.log, evidence/parent-observer-before-teardown.json. Times below are 2026-10-07 UTC. Monotonic event sequence and PostgreSQL wall clock are separate clocks; no invented cross-clock precision is asserted.

| Order / time | Established fact |
|---|---|
| 13:19:24.649 | Corrected host(inet_server_addr()) identity query on observer PID 4907 |
| 13:19:28.273 | Observer obtains session advisory lock key 4121001 |
| Event 35 | Client 1 / lease 1 / backend 4909 acquired |
| .445 / events 36–40 | BEGIN; server CommandComplete BEGIN and ReadyForQuery T received/forwarded |
| Event 41 | Callback entered once after BEGIN completion |
| Event 42 | Fixture records native-operation-start immediately before tx.execute |
| cases:45–47 | tx.execute invoked; entered gate opened; pending operation awaited |
| Event 43 | Relay records Parse message for SELECT pg_advisory_xact_lock($1::bigint) |
| .499 / .509 | Mandatory observer activity and lock queries |
| Event 44 | BLOCKED: native pending advisory wait not witnessed; no retry |
| .515 / .526 | Post-stop child evidence queries |
| .548 | Server logs execution of advisory-lock query; key 4121001 |
| .561 / .580 | Separate parent observes Lock/advisory and ungranted advisory lock |
| .636 | EOF with an open transaction during disposable process exit |
| 13:19:36.069 | Private cluster shutdown confirmed |

At the required checkpoint, backend 4909 was active but waiting on Client/ClientRead; its only captured lock was a granted virtualxid lock. The post-stop child snapshot still lacked an advisory wait.

The later parent snapshot contains the actual advisory wait. It is subsequent evidence, not a replacement for the failed earlier prerequisite. No pg_terminate_backend call occurred. No callback-settlement, executor-terminal, release or removal event occurred before teardown capture.

The client/lease/PID remained 1/1/4909. The event ledger ended at 44 with membership LEASED, releaseEvents 0, pool total 1/idle 0/waiting 0. Relay counts: BEGIN 1, COMMIT 0, ROLLBACK 0.
