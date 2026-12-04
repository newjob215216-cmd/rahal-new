NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Fatal-event execution evidence

The retained injection ran once:

```text
SELECT pg_terminate_backend($1) AS terminated
parameters: $1 = '6207'
```

Result: terminated=true. Native server and wire evidence report FATAL `57P01`, “terminating connection due to administrator command,” while the advisory operation was pending.

Relevant case.json event sequence:

| Sequence | Event |
|---|---|
| 35 | Original client/lease acquired |
| 36–40 | BEGIN sent; CommandComplete BEGIN and ReadyForQuery(T) received/forwarded |
| 41 | Callback entered exactly once |
| 42–43 | Intended advisory operation initiated and Parse observed |
| 44 | Native readiness validation plus termination result recorded |
| 51–52 | FATAL wire frame received/forwarded |
| 53 | Native operation settled |
| 55 | Passive native-client error monitor fired |
| 56 | Callback still pending; original client has zero release events |
| 57–58 | External callback gate released; callback failed |
| 59–61 | Destructive release, removal, executor rejection |

The diagnostic and observer records precede injection; the later fatal/barrier journal is corroborating evidence, not the readiness trigger.

Only the external callback-pending safety contract is qualified. Literal internal F1 notification dispatch was not directly observed.

The process completed cleanly: child exit 0, invocation exit 0, empty child stderr, and no uncaught-exception artifact. No test-only listener swallowed a leased-client error; retained passive errorMonitor behavior was unchanged.
