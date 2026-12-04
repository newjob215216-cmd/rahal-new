NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Lock-wait readiness evidence

Holder-before-target.json records holder PID 6206 with a granted ExclusiveLock on database 16384, classid 0, objid 4121001, objsubid 1. This read-only native snapshot was persisted after the retained fixture acquired the lock and before it submitted the target operation.

Target identity:

* Client 1, lease 1, backend PID 6207.
* backend_start: `2026-10-07 14:05:08.270592+00`.
* xact_start: `2026-10-07 14:05:08.278984+00`.
* Verified database: phase4n_qualification, OID 16384.

Native readiness record:

```text
N14:6207 LOG:  process 6207 still waiting for ExclusiveLock on advisory lock [16384,0,4121001,1] after 1000.120 ms
```

Native DETAIL independently reports:

```text
Process holding the lock: 6206. Wait queue: 6207.
```

diagnostic.jsonl contains exactly one accepted native-readiness event, followed by exactly one native-validation record. This is the intended lock and backend—not generic activity, Parse receipt or local entered.open.

The holder was retained through readiness, validation, fatal injection and replacement-borrower evidence. The native log places the retained pg_advisory_unlock only after the replacement probe, never as a synchronization mechanism.

No earlier failed checkpoint is being repaired retrospectively. This is a fresh attempt with both readiness conditions established before injection.
