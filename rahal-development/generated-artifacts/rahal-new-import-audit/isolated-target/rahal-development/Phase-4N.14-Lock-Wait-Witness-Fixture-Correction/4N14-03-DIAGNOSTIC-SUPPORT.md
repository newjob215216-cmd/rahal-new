# Diagnostic mechanism support verification

The retained native manifest identifies PostgreSQL 16.10 at:

`/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10`

Static inspection of that installation's binary strings found:

```text
log_lock_waits
deadlock_timeout
process %d still waiting for %s on %s after %ld.%03d ms
advisory lock [%u,%u,%u,%u]
```

The installed postgresql.conf.sample documents log_lock_waits as logging waits at least deadlock_timeout, and documents stderr/logging_collector/log_line_prefix. Its default deadlock_timeout example is 1s. No private PostgreSQL hook or extension is required.

The adapter uses the supported stderr diagnostic with a controlled prefix, not an assumed historical message. Required private environment: `log_lock_waits=on`, `log_line_prefix='N14:%p '`, `lc_messages=C`, `logging_collector=off`, `log_destination=stderr`. The observer checks these settings before arming. It does not change settings.

The parsed event must contain the same PID in prefix and body, ExclusiveLock, and the exact advisory tag `[verifiedDatabaseOid,0,4121001,1]`. Different supported output or unexpected localization will fail closed, not broaden acceptance.

Static support verification does not prove live log delivery or native qualification. A separately authorized future disposable invocation must supply the private server's live stderr Readable before any target operation, with the stated configuration. No historical launcher is rewritten.

The diagnostic threshold is not a correctness delay: elapsed time never produces readiness. Missing diagnostics lead to BLOCKED under a separate finite failure-only resource deadline.
