NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Exact observer validation

The native statement log and adapter journal each prove **exactly one readiness validation**. The query was executed by independent fixture observer/holder 6206, not by the blocked target.

Its single returned row:

| Predicate | Value |
|---|---|
| Target PID | 6207 |
| backend_start | 2026-10-07 14:05:08.270592+00 |
| xact_start | 2026-10-07 14:05:08.278984+00 |
| Database OID | 16384 |
| State / wait type / wait event | active / Lock / advisory |
| classid / objid / objsubid | 0 / 4121001 / 1 |
| Mode / granted | ExclusiveLock / false |
| Holder | 6206 |
| blocked_by_holder | true |

The SQL joins the holder's granted ExclusiveLock on the same database/tag, verifies the original backend and transaction epochs and current verified role, and requires pg_blocking_pids to include the holder. The fixture's JavaScript checks also passed.

The actual returned row was fsynced in diagnostic.jsonl. The invocation then synchronously persisted accounting-before-injection.json through a passive persistence wrapper before the retained function issued pg_terminate_backend.

At that point client 1/lease 1/PID 6207 was LEASED, releaseEvents 0, pool total 1/idle 0/waiting 0. BEGIN count was 1; COMMIT and ROLLBACK counts were 0.

The SQL log order is native wait diagnostic → exact validation query and its parameters → pg_terminate_backend. There was no second readiness validation. Later absence/accounting queries are distinct post-event checks, not retries of the readiness predicate.
