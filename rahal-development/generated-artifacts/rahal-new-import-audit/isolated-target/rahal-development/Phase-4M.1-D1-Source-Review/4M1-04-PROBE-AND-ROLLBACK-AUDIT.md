READ-ONLY SOURCE REVIEW · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Probe, private abort and full rollback audit

## Actual probe cuts

Route references are under `artifacts/api-server/src/routes/`.

| Callback | Probe skips O | Actual claim/replay | NEW cut before fresh work |
|---|---|---|---|
| Mutate | `sync.ts:156–160` conditional !isProbe | 164–198 original prechecks/claim/replay-only evidence | Throw 200 precedes fresh epoch/target/domain/Y at 201 onward |
| Clear | `sync.ts:560–563` conditional !isProbe | 565–566 claim/match | Throw 567 precedes bike/entity selection, clock, tombstones, Y/epoch/response |
| Raw | `ride.ts:144` conditional !isProbe | 145–153 raw claim/R/match | Throw 154 precedes now/session/P/S/state/official ride/mileage/response |
| Motorcycle | `garage.ts:303` conditional !isProbe | 304–313 optional claim/R/match | Throw 314 precedes owner-state/capacity/server UUID/configuration/identity/service/Y |
| Actual legacy | `garage.ts:891` conditional !isProbe | 892–901 optional claim/R/match | Throw 902 precedes live bike/access/tombstone/createRideOnce/mileage/Y |

**PASS — SOURCE-CONFORMANT:** no O/P/S/domain/Y/clearEpoch/mileage/session/motorcycle/initialService/configuration effect or success response is reachable after confirmed NEW inside probe. Provisional I insertion and its implicit FK/native locking are the allowed arbitration, not a durable command effect.

Original sync forbidden-authority preclaim immutable-service lookup/assertions stay before I (`sync.ts:164–189`). Earlier legacy owned/access reconciliation can commit before the actual probe (`garage.ts:45–65,869`); it is explicitly preserved by the contract, not a new probe side effect. “No effects anywhere in the entire legacy request” would incorrectly replace the approved contract.

## Same-invocation private abort

Symbols allocated at `sync.ts:152,557`, `ride.ts:142`, `garage.ts:301,889`. Each closure throws only its own Symbol after actual NEW. Strict `error !== probeAbort` checks at `sync.ts:531,604`, `ride.ts:487`, `garage.ts:432,946` rethrow every other outcome.

No comparison by description/message/name/code, singleton, wrapped cause, payload field, normal-return marker or savepoint. Ordinary route errors cannot construct that invocation-private Symbol. A different invocation's equally described Symbol is not identical.

Each entry call is awaited. Final is invoked once in catch after exact recognition, never in a finally or catch-all fallback. An error thrown by final exits to the original outer mapping; it does not reenter the same catch or loop.

**PASS — SOURCE-CONFORMANT planned-abort choreography.**

## Existing wrapper actually read

Let D = installed `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js`.

D:180–194 checks out a client, awaits BEGIN at 184, awaits callback at 186, commits normal return at 187, awaits full ROLLBACK at 190 on throw, then rethrows at 191, and releases in finally at 193.

Installed sibling `pg-core/session.js:36–42` wraps query failures as DrizzleQueryError; a callback's direct Symbol is not a query execution and is rethrown directly by D after rollback/finalization. A rollback query rejection replaces that Symbol. A throwing release/finalization likewise prevents its delivery. Normal existing replay returns through COMMIT; NEW probe throws before COMMIT, so it cannot commit its placeholder through normal callback return.

The routes call `t.db.transaction`, not `tx.transaction`: the installed nested-savepoint method at D:205 onward is not selected. No wrapper/driver/pool change, client checkout/reset/release/recovery/timeout, cleanup retry or second ROLLBACK is added.

## Failure-path review

| Path | Actual source outcome | Classification |
|---|---|---|
| Planned NEW throw, rollback and finalization resolve | D rethrows exact Symbol; route may begin one final | PASS — SOURCE-CONFORMANT boundary; native clean termination OPEN |
| Ordinary validation/query/replay error | D may rollback, but original error ≠ Symbol; no final | PASS — SOURCE-CONFORMANT |
| BEGIN fails after checkout | Callback not called; no Symbol thrown/recognized; route stops | PASS caller source boundary; client accounting OPEN |
| Rollback rejects/ambiguous query error | Query failure replaces callback Symbol; no final | PASS caller source boundary; native disposition OPEN |
| Release/finalization throws | Finally prevents original Symbol propagation; no final | PASS caller source boundary; safe reuse OPEN |
| Delayed/lost protocol completion not established | No source claim of qualified cleanliness; supported transport evidence required | OPEN / NOT QUALIFIED |
| Final COMMIT fails | Final not inside entry catch; original outer mapping, no retry | PASS — SOURCE-CONFORMANT; native outcome may be UNKNOWN |

The route's identity check depends on the existing full wrapper resolving rollback and finalization before rethrowing it. It is not a positive native transaction-status probe. Eventual cleanup or another client's successful query cannot reopen a terminated UNKNOWN request.

## K-POOL-01 boundary, not qualification

D's BEGIN is outside try/finally, and release is called without an error argument even following failed rollback. Installed `pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/index.js:368–428` uses release's error/queryable/lifetime/ending conditions, not transaction-status verification. These preexisting risks are untouched.

Caller stop is not proof that an unproven client cannot be reused by a different borrower. Native A–I disposition cases—acknowledged rollback, queryable rollback failure, lost ACK, delayed protocol, fatal loss, supported timeout, failed-BEGIN accounting, failed finalization and other unproven termination—remain **OPEN**.

**PASS — SOURCE-CONFORMANT no-workaround boundary. NATIVE CLEAN-ROLLBACK PROOF: NOT QUALIFIED.**

K-POOL-01 = NOT QUALIFIED

Runtime qualification = NOT AUTHORIZED

If future supported-runtime proof requires excluded machinery/fourth-file changes, STOP for a new scope decision. This review neither repairs the wrapper nor conceals its limits.
