SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Wrapper, pool, driver and shared-DB analysis

Source aliases and exact installed versions are in reports 02 and 08. The following is source analysis plus the retained 4N native observation, not new runtime qualification.

## Drizzle transaction wrapper

D:180–194 owns a checkout when its client is a Pool. BEGIN sits outside try/finally; commit sits inside try; callback/commit errors trigger rollback; rollback failure replaces the original exception; finally releases without error. These explain both the observed unsafe reuse and the separate source-level BEGIN accounting gap.

A **complete** wrapper correction can own all required decisions: BEGIN protection, terminal acknowledgement, original-error preservation, unsafe-client removal, failed-BEGIN accounting, fatal/nonfatal distinction and ambiguous-commit classification. Adding only `release(error)` in the existing finally is not enough: it leaves BEGIN outside protection and does not define which errors still have proven clean termination, how delayed ACK is handled, or how release failures are accounted for.

Wrapper-layer authority is sufficient **under the supported pg/pool contracts**, whether implemented as a maintained vendor correction or a narrow app-owned executor. It is not sufficient to guarantee arbitrary failures within a nonconforming pool or transport. Neither approach is implemented or qualified here.

D:205–220 implements nested transactions with savepoints. That is not the D1 full-probe rollback boundary and must not be substituted for it.

## pg-pool

P:368–379 installs a once-only release closure. P:384–397 restores its idle-error listener, emits release, and removes for an error, pool ending, nonqueryable/ending client or use limit. Otherwise P:427–428 enqueues the client idle. There is no transaction-status gate, so an active-query error that leaves `_queryable` true can be reused after plain release.

P:172–187 first removes from idle/client collections, then calls client.end and later pulses pending work through its callback. Thus the existing **caller-supplied error removal path** is a source-supported capability; changing the pool to recognize transaction status is not currently demonstrated necessary.

The pool need not infer which transaction command a borrower intended. The lease owner knows whether it has a correlated terminal acknowledgement and can request non-reuse. A global “reject anything not I on checkout” patch is weaker than preventing unsafe release: a status can be stale while a new exchange is pending, and the unclean client has already crossed the ownership boundary.

Exceptions and limitations matter:

* P:389 release listeners run before removal. A throwing hook can interrupt disposition.
* Once release starts, its once-only flag is set before `_release`; calling it again can throw even if removal was interrupted.
* Socket end and waiter progress are not proved merely by calling release; accounting and native teardown require qualification.
* Existing idle-error removal P:51–62 is not active-transaction recovery.

Pool changes become necessary only if a **required, supported** failure state cannot achieve safe disposal/accounting through the existing public contract. That is an escalation criterion, not a current finding that multi-layer/vendor scope is unavoidable.

## pg driver

G:368–390 consumes ReadyForQuery and stores `_txStatus` before completing the active successful query; **public `getTransactionStatus()` at G:730–732 exists in installed pg 8.22.0**. Do not claim the driver lacks transaction-state information or build a workaround against private flags.

Q:136–149 completes successful queries at ReadyForQuery. Conversely, G:421–433 and Q:122–133 report active backend errors before a subsequent idle-ready message is necessarily consumed. G:411–417 marks fatal connection errors nonqueryable and errors queued work. These are materially different events.

The public status is last-observed state, not a command-correlated proof or a current outstanding-work counter. Under exclusive serial ownership, a successfully awaited expected COMMIT/ROLLBACK plus corresponding idle status is adequate source support for a design. An error, stale I, nonfatal E or pending promise is not. Detectable uncertainty can be evicted without adding driver recovery.

G:660–689 implements an optional query read timeout. Timeout callback completion is not rollback ACK or proof of server cancellation. No timeout is configured or changed here, and the fixture's earlier absence of one is not a claim about every deployment.

G:734–759 sets ending state and ends/destroys a connection according to active-query/queryability state. This supports terminal disposal, but calling end alone does not remove the pool's accounting. Driver modification is **not presently required**; changing driver query completion, cancellation or protocol parsing would be a new scope with a much larger portability burden.

## Shared application DB layer

The right application-owned location is a narrow shared transaction executor, not ad hoc route cleanup. `lib/db/src/index.ts` already exports the pool and Drizzle DB; its existing pool setup/idle-error policy should stay intact. A new export can make a focused executor available without replacing all other transaction consumers. `lib/db/package.json` exports `.` and `./schema`; using the existing root export avoids inventing a new package subpath/configuration edit.

Five D1 entry closures opt in. Do not automatically retrofit Health, D4, earlier legacy preflight or unrelated DB producers; their current safety cannot be inferred from D1 qualification. If the requirement is later expanded to universal safety for every producer sharing the pool, inventory and authorize those producers separately. That is not the current bounded D1 scope.

## Instrumentation versus recovery

Later authorized instrumentation can passively record original frontend commands, native backend completion/error/ReadyForQuery, pool public counts and checkout PID, server statement logs, independent observer state/locks, and actual next-borrower outcomes. A deliberately altered frontend command must stay labelled as fault injection, not passive observation or natural incidence.

Instrumentation must not replace rollback, swallow errors, force release, modify private flags, patch driver methods, synthesize backend evidence, or issue cleanup before observations. It proves or disproves a production boundary; it does not become that boundary. In this phase even those native observations are prohibited: only already recorded evidence and source were read.
