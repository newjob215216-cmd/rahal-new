SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Client lifecycle and authority boundary

## Installed source notation

All citations refer to entry HEAD `8a4a3175a17284f4c7a14ad907b5be94e9cb9fbe` and the separately hashed installed files in report 08:

* D: `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js`
* P: `node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/index.js`
* G: `node_modules/.pnpm/pg@8.22.0/node_modules/pg/lib/client.js`
* Q: same pg package, `lib/query.js`.

## Actual lifecycle, not proposed behavior

| Step | Current owner and source | Consequence |
|---|---|---|
| Route invokes transaction | Five local closures: `sync.ts:153,558`, `ride.ts:143`, `garage.ts:302,890` under `artifacts/api-server/src/routes/` | Routes supply a callback to `t.db.transaction`; they do not own a PoolClient lease. |
| Checkout | D:180–183 calls pool.connect and creates a session/tx; P:334–357 installs the per-lease release function | Pool/wrapper owns the actual lease, not the callback. |
| BEGIN | D:184, before its try/finally | If BEGIN rejects after checkout, this wrapper does not reach its release finally. This is a source-established accounting gap, not a newly executed native case. |
| Callback | D:186 | Callback may return historical replay, throw its invocation-private planned-abort Symbol, or run final domain work. |
| Planned probe abort | `sync.ts:200,567`, `ride.ts:154`, `garage.ts:314,902` | Only insertion-confirmed NEW reaches the deliberate throw; the route callback exits here. It cannot run code after its own throw to decide the wrapper's later rollback result. |
| Wrapper rollback | D:189–191 | Awaited rollback failure replaces the original callback error/Symbol. On success the original error is rethrown. |
| Wrapper finally/release | D:192–193 | Calls `client.release()` without an error, including after rollback rejection. This is the decisive clean-versus-unsafe release decision. |
| Pool disposition | P:368–397,427–428 | Release has a once-only guard. Error/nonqueryable/ending clients are removed; otherwise this queryable client can become idle. No transaction-status test. |
| Next borrower | P:147–163,334–357 | An idle entry can be handed out again. The actual 4N next-borrower 25P02 proves this occurred, not merely that it could. |
| Route outer catch | `sync.ts:531,604`, `ride.ts:487`, `garage.ts:432,946` | Runs after the wrapper finally. Nonmatching errors stop the request; they cannot retract a completed pool handoff. |

Paths in the last two route rows are in the same routes directory. The normal final calls follow at `sync.ts:532,605`, `ride.ts:488`, `garage.ts:433,947`.

**Exact authority loss:** the route never receives the disposition authority in the first place. Its last callback-level action is the throw/return at D:186. After that, D:190 decides termination and D:193 exercises the lease release. By the time the route can observe rollback failure, the client has already been released. Pool acquisition may occur before any route-level compensating action.

## Why three route files alone are insufficient

Changing the HTTP error, catching earlier outside `db.transaction`, tagging the Symbol, observing no rows, or later finding the PID cannot turn D:193 into an unsafe release. Callback-local try/finally runs before the wrapper's rollback and cannot certify that rollback. Request cancellation also does not certify server termination.

A route could theoretically acquire raw clients and reproduce full transaction/release logic itself. That is **not** the existing three-file D1 semantic boundary: it introduces the excluded lease/disposition implementation and duplicates it across five callbacks. File count is not authority scope. Accessing a Drizzle private session, monkey-patching release, or issuing a second rollback from the route would likewise be new shared-client machinery, not a clarification.

## Required future boundary

One transaction-lifecycle owner must encompass:

checkout → protected BEGIN → callback → terminal command and acknowledgement → clean release or unsafe removal → terminal result.

Its protection must begin immediately after checkout, before BEGIN or adapter construction can fail. No callback should receive release authority. A transaction's clean-disposition proof must be invalidated before every new command and never reconstructed from a stale status sample.

The smallest additional authority is **the D1 lease-owning transaction boundary**, not a global writer/Health coordinator. It must be shared implementation, explicitly adopted at the five D1 transaction entry closures; no blanket replacement of every exported `db.transaction` is proposed. This protects every next borrower from these D1 producers. It does not certify other unconverted transaction producers, raw SQL or all application-wide pool usage.

## Present shared bootstrap

`lib/db/src/index.ts:14` creates the pool; `:49` attaches the idle-error notification handler; `:57` creates Drizzle. The comments and handler at `:22–44` explicitly own notification only. P:51–62 removes an idle errored client before emitting that notification. It does not receive the active-query nonfatal error in the tested path and cannot preempt D:193.

The bootstrap can export a future narrow application-owned executor. Changing its idle-error handler into a reset/recovery mechanism is neither necessary nor appropriate.
