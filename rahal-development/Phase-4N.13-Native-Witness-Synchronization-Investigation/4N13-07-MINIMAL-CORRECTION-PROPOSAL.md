# Smallest safe fixture-only correction proposal

**Decision:** propose a native lock-wait diagnostic readiness gate followed by one exact native lock-state validation. Do not implement polling or change the transaction operation.

## Proposed sequence

1. In a fresh private cluster, enable supported lock-wait diagnostics and record the effective configuration. Establish a loss-detecting, append-only native log feed before the case starts. This is a future disposable-invocation change, never an edit to historical invocations.
2. Keep strict private identity checks. Acquire the intended session advisory lock as today. Record the holder PID and exact granted lock tag/key/database.
3. Retain client/lease/PID accounting. Arm the readiness gate for the target identity before submitting the advisory operation. Keep authoritative BEGIN-before-callback behavior unchanged.
4. Initiate the same tx.execute operation. Local entered remains an admission signal, not proof of native readiness.
5. Await a matching native “still waiting” record, operation failure/settlement, capture failure or a finite failure-only deadline. No timer grants success. No loop retries SQL or the case.
6. On the single matching event, perform **one** observer validation statement. Require target PID/backend_start/database, active transaction, wait_event_type Lock, wait_event advisory, an ungranted ExclusiveLock on the intended advisory tag, the known holder's granted conflicting lock on that same tag, and the holder in pg_blocking_pids(target).
7. Persist the raw event, validation rows and client/lease ledger before injection. If any predicate fails, STOP without querying repeatedly.
8. Only then issue the existing single pg_terminate_backend call. Continue the retained fatal-event, callback-pending, disposition, removal and replacement-borrower checks. Any failure remains terminal for the campaign.

## Exact lock identity

Use the matching native pg_locks tag fields—database, classid, objid and objsubid—plus expected mode and both PIDs, not merely locktype=advisory. Capture the holder's row for the intended key and independently validate its key encoding; for the existing positive bigint key 4121001, the expected classid/objid components are 0/4121001 and objsubid is 1 (the bigint advisory-key discriminator). Match database to the verified database OID. Validate that representation before implementation rather than broadening to arbitrary advisory rows.

Never release the holder as a synchronization trick. Its continuing ownership makes the target wait persist, subject to cancellation/disconnection that must be handled fail-closed.

## Future change boundary—not an authorized diff

* Disposable invocation/log-capture adapter: native diagnostic configuration, event feed, bounded failure handling and evidence.
* observer.cjs: exact lock identity/blocker validation and readiness integration.
* cases.cjs: await the readiness trigger before its single authoritative validation/injection.
* Fixture-local in-memory checks: stream fragmentation, duplicates, wrong identity/key, stale events and failure-only deadline.

Preserve production binding, transaction executor, relay/ACK controls, actual target SQL, ledger semantics, fatal injection, callback gate and teardown boundaries. Avoid changing generic gate behavior. Retain the independent parent observer as corroboration, not as a fallback that can resume a stopped case.

Before approving implementation, verify supported PostgreSQL diagnostic format/transport and define the finite resource budget. That verification is not supplied by the historical log, which did not have this readiness feed enabled.
