# PostgreSQL protocol and lock-state analysis

## What the present observations mean

1. **Client initiation:** cases:44–47 records initiation and opens a local Promise gate. This does not await native readiness.
2. **Relay reception:** relay:30–44 records Q or P messages before back.write(frame). Event 43 therefore proves relay receipt of Parse, not server execution, socket flush or acquisition attempt.
3. **Server parsing/binding/execution:** extended query protocol separates Parse, Bind and Execute. ParseComplete/BindComplete establish their own stages, not the advisory function's lock request. The current frontend journal does not separately record Bind/Execute/Sync messages. Exact reception times of those messages cannot be reconstructed.
4. **Native lock request:** the advisory function must execute before its conflicting lock request appears. PostgreSQL's .548 execute log and subsequent parent snapshot establish that progression in this attempt.
5. **Observer visibility:** the native lock manager's ungranted row is the relevant observable state. SQL initiation, active query text, and query-start time are not substitutes.
6. **Current decision:** observer:34–42 uses an activity snapshot plus a separate locks query, and injects only if both required predicates pass.

A backend may have the query text associated with the statement while still waiting for additional client protocol input. Here ClientRead is consistent with that state; the exact driver scheduling or transport cause is not established. Nagle buffering, lazy execution, Flush placement or event-loop scheduling must not be presented as proven causes from this journal.

## Signals that do not solve this boundary

* Socket write/drain: transport progress, not server lock state.
* ParseComplete or BindComplete: too early.
* Execute submission or statement-execution log: before the lock request is necessarily queued.
* CommandComplete / ReadyForQuery after this operation: too late; the operation has completed, rather than remaining blocked.
* BEGIN acknowledgement: authoritative for transaction admission only, not for the later statement.
* NOTIFY on the target transaction: normally delivered on commit, so unsuitable for this pending transaction.
* A preceding NOTICE or another session's notification: before/independent of the required target lock wait.

There is no ordinary extended-protocol completion frame that means “this backend is now queued on this advisory lock.” This is protocol analysis, not a new packet capture or an inspection of PostgreSQL internals.
