PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Failure ownership and lifecycle reconstruction

## Source reference key

Installed paths:

* D = `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js`.
* DD = the same package's `node-postgres/driver.js`.
* P = `node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/index.js`.
* G = `node_modules/.pnpm/pg@8.22.0/node_modules/pg/lib/client.js`.
* Q = the same pg package's `lib/query.js`.

Current entry HEAD is `69b86470af226a78ee1e68227116495960a892eb`. The three D1 source hashes still match Phase 4N/4N.1. Read-only current-source inspection corroborated the following boundaries.

## Proven chain

| Stage | Authority and evidence |
|---|---|
| Route | Five `runTransaction` closures call Pool-backed Drizzle: `sync.ts:153,558`, `ride.ts:143`, `garage.ts:302,890` under `artifacts/api-server/src/routes/`. |
| Wrapper / checkout | D:180–183 checks out the actual PoolClient and creates a transaction session. The route never receives the release function. |
| BEGIN | D:184 awaits BEGIN **before** its try/finally. Failed-BEGIN accounting is consequently a separate source-level gap, not a new native finding. |
| Callback | D:186 executes the route callback. INSERT-confirmed NEW probe throws its private identity at `sync.ts:200,567`, `ride.ts:154`, `garage.ts:314,902`. |
| Rollback | D:189–191 awaits rollback. In the tested model its outgoing command is replaced once by the relay; genuine PostgreSQL returns 22012/E. |
| Finalization | D:192–193 nevertheless calls release without an error. A rollback rejection prevents the private identity from propagating, but does not prevent clean-style pool release. |
| Pool | P:368–397,427–428 handles release. No error argument/nonqueryable flag forces eviction in the observed case; client is idle-enqueued. |
| Next borrower | P:147–163 and 334–357 can reacquire it. The actual recorded next borrower received PID 5390 and native 25P02. |
| Route catch | `sync.ts:531,604`, `ride.ts:487`, `garage.ts:432,946` sees the nonmatching error only after wrapper release. It stops correctly but cannot undo the previous handoff. |

Native record: `Phase-4N-D1-Native-Qualification/4N-04-K-POOL-01.md:9–105`. Observer state was `idle in transaction (aborted)`; rows/locks were absent. Those absences do not mean the transaction block ended.

**ROLLBACK_FAILURE_QUERYABLE_ABORTED_CLIENT** is an injected transport-input model with genuine native outcomes. No ordinary uncorrupted ROLLBACK was shown to fail spontaneously, and no production incidence is claimed.

## Exact loss of authority

The route's callback can decide to throw, but cannot decide what happens after the wrapper's subsequent rollback. It never owns checkout/release authority. D:193 executes the irreversible handoff decision before the outer route catch. Callback-local finally, a different HTTP error, extra Symbol tagging, or a later rollback cannot protect the intervening next borrower.

Putting raw checkout/release logic into those same three files would be an expanded lease-owning implementation, not retention of the old semantic scope. File count is not the authority boundary.

## Ownership after the proposed change

| Decision | Sole owner |
|---|---|
| Whether probe is NEW; private abort; final O/I/domain work | Existing route callback/choreography |
| Checkout, BEGIN, client-bound adapter, full COMMIT/ROLLBACK | New D1 executor |
| Whether a terminal command is acknowledged cleanly | Executor using awaited native command result and public status under exclusive ownership |
| Whether clean release or destructive release is permitted | Executor, before route sees settlement |
| Actual eviction/accounting/socket shutdown | Existing pg-pool/pg implementing their supported APIs |
| HTTP presentation | Existing route catch/response mapping |
| Whether a later implementation qualifies | Separate authorized qualification gate, not executor self-certification |

Neither route nor executor may convert later cleanup into business retry authority.
