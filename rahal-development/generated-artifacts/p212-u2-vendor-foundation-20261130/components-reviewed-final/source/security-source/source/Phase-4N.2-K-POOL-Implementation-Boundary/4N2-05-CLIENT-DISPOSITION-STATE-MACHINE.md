PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Client disposition state machine

## Per-invocation state, never a global manager

Track execution phase separately from lease disposition and known business outcome. A boolean “queryable” or a single success flag cannot represent them.

| Execution event/state | Lease state / owner | Required action and continuation |
|---|---|---|
| ACQUIRING rejects | NO_LEASE | Terminal error; no release and no retry. |
| Checkout succeeds | OWNED_UNPROVEN / executor | Enter guard immediately, before capability/adapter setup or BEGIN. Attach active-client error handler. |
| BEGIN pending | OWNED_UNPROVEN | Do not invoke callback or release. |
| BEGIN fulfilled with expected BEGIN and status T | OWNED_ACTIVE | Invoke existing callback once. |
| BEGIN fails, unexpected tag/status or active fatal event | UNSAFE_OWNED | Callback prohibited; destructive disposition once; terminal infrastructure failure. |
| Callback succeeds | COMMIT_PENDING | Preserve result privately; issue COMMIT once. |
| Callback rejects, connection not already terminal | ROLLBACK_PENDING | Preserve exact thrown value privately; issue full ROLLBACK once. |
| Expected terminal command fulfilled, status I, no fatal/uncertainty latch | CLEAN_OWNED | Clean release eligible, not yet completed. |
| Clean release returns normally | RELEASED_CLEAN / pool | Return original value after commit, or rethrow exact callback value after rollback. Only the latter can match a private planned abort. |
| Rollback rejects / E, T, unknown status / lost ACK surfaced as error | UNSAFE_OWNED | Never clean-release. Mark terminal, request destructive release once; never propagate private abort. |
| COMMIT rejects or lacks expected COMMIT acknowledgement | UNSAFE_OWNED, commit outcome UNKNOWN unless separately proved | No second COMMIT, rollback recovery or fresh attempt; destructive disposition; terminal error. |
| Destructive release returns normally | REMOVAL_REQUESTED / pool | No idle reuse on supported pool path. Original request terminal; physical shutdown/locks/waiter progress still require native proof, not inferred synchronous ACK. |
| Either release throws or finalization otherwise ambiguous | DISPOSITION_UNCONFIRMED | Terminal error, no second release, no normal fallback, no D1 final; do not claim accounting or cleanup completed. |
| Terminal command never settles and no terminal signal occurs | OWNED_PENDING | Retain exclusive lease; no reuse or continuation. No invented deadline or claim of bounded caller termination. |
| Late error/ReadyForQuery/end after terminal decision | State remains terminal | Observe/settle owned asynchronous work safely; cannot return original abort identity, resume callback or launch final. |

## Acknowledgement predicate

Before BEGIN or any terminal command, invalidate earlier clean proof. Native command results must be single-command expected tags: BEGIN/T for admission; COMMIT/I for successful commit; ROLLBACK/I for full rollback. In particular COMMIT returning a ROLLBACK tag must **not** return the callback result as committed.

Fulfilled pg query completion plus expected result tag and fresh public status, under exclusive serialized ownership, is the source-supported predicate. G:368–390 updates status at ReadyForQuery before Q:136–149 success completion. Backend error rejection can occur earlier (G:421–433; Q:122–133). An old I sample on an errored/pending command is never enough.

## Proven fault — exact answers

After `ROLLBACK_FAILURE_QUERYABLE_ABORTED_CLIENT`, the executor still owns the lease. It latches terminal uncertainty and calls `release(true)` **once** on that lease. A truthy argument is the installed public removal path, not a reset heuristic. It must never call argument-less release on this branch.

The pool is responsible for removal and connection end. Queryable-but-aborted does not alter that decision. No D1 final transaction follows, even if a later ReadyForQuery is I. Neither zero rows nor zero locks permits reuse.

Lost ACK with a surfaced error follows the same branch. A fatal/unusable client follows destructive disposition, not rollback on an unusable transport. With no signal the lease stays exclusively pending; boundedness remains unqualified.

## Finalization ambiguity without best-effort recovery

For unsafe release, the inspected pool sets the once-only guard, emits release, then removes instead of idle-enqueuing (P:368–397). A throw before removal can leave a checked-out client; after removal it can leave shutdown/accounting progress uncertain. Neither is a permission to invoke plain release. Do not edit private pool collections, retry release, reset the connection or flush the pool.

For clean release, a throw may occur before or after transfer. The client was clean before the attempt, but may now belong to another borrower; never end/reset it from the old owner. Return terminal infrastructure failure and suppress planned-final continuation.

Public counters or a PID lookup do not authoritatively assign ownership of one lease after an ambiguous release. Therefore **DISPOSITION_UNCONFIRMED is a real failure state, not “recovered.”** The application can prevent its own unsafe continuation without pretending it can repair vendor accounting. A required native case demonstrating incomplete removal/accounting blocks qualification and triggers a specific pool-boundary review. No broader change is preauthorized.

## Error/event ownership

The executor owns an active client's fatal `error` events while checked out; the existing pool owns idle errors after release. The active handler latches failure and resolves a terminal failure signal rather than throwing from an EventEmitter. Awaited operation settlement must be observed even when a fatal signal wins, so there is no detached rejection. Recheck the latch before each transition/release. Do not let a late event alter a completed route decision.

If release itself throws, retain safe error observation for any still-owned connection without SQL or recovery. Do not remove the pool's listeners or install lifecycle hooks to manipulate disposition. This does not establish completed cleanup.
