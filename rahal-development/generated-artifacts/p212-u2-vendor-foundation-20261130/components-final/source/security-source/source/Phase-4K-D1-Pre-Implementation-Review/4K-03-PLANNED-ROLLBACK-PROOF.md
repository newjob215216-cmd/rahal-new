READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Planned rollback: feasible continuation, incomplete pool-failure gate

## Installed source boundary

Paths used:

* Drizzle: `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js`.
* Query wrapper: same package's `pg-core/session.js`.
* Pool: `node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/index.js`.
* Client/query: `node_modules/.pnpm/pg@8.22.0/node_modules/pg/lib/client.js` and `query.js`.

No wrapper is changed, imported for execution, or run against PostgreSQL. These are source observations, not deployed configuration or fault outcomes.

## Successful planned-abort proof

`session.js:180–194`: pool client acquired at 182; BEGIN awaited at 184; callback awaited at 186; normal return leads to COMMIT at 187. Catch awaits ROLLBACK at 190, then throws the original callback error at 191; finally releases at 193.

A per-invocation private object thrown **only after** INSERT-confirmed NEW and no domain effects can cross that catch unchanged only if awaited rollback succeeds and finally does not replace the outcome. A query failure is separately wrapped by `pg-core/session.js:36–42`; the direct callback throw is not a query execution and does not acquire that SQL-error identity.

Thus exact identity recognition outside the awaited full transaction promise is source-feasible. Do not recognize a message/name/public code, recursively unwrap generic causes as a continuation signal, return a “fresh” object, or catch arbitrary errors as permission to continue.

Identity alone is not a backend-independent transaction status API. Actual rollback acknowledgement, lock/FK release and transport behavior must be qualified. No implementation is present.

## Ten adversarial obligations

| Obligation | Evidence and verdict |
|---|---|
| 1. Normal return cannot commit a **new** probe | Current wrapper **does commit** on normal callback return. Target guard must deliberately throw its private identity for every NEW; matching existing-hit return is allowed. SOURCE-CONDITIONAL feasible, not automatic protection |
| 2. Ordinary errors cannot enter final | Only same-invocation private abort is recognized; source errors and query wrappers are distinct. SOURCE-CONDITIONAL; fault qualification required |
| 3. Rollback failure cannot enter final | Awaited rollback throws before rethrow of original sentinel (`190–191`). Same request cannot continue. SOURCE-CONFIRMED mechanics; see separate pool problem below |
| 4. Connection loss cannot enter final | No loss/error is the private callback object. UNKNOWN stops. RUNTIME-QUALIFICATION-REQUIRED for exact driver/error behavior, never broad fallback |
| 5. Commit failure cannot enter final | Planned new probe does not reach COMMIT; matching replay's commit failure is an ordinary error. Final commit has no subsequent retry stage. SOURCE-CONDITIONAL |
| 6. Abort cannot match application error | Object allocated in invocation-private scope, inaccessible to request/body/DB payload, thrown at one verified branch only. SOURCE-CONDITIONAL; no shared exported singleton/code-based match |
| 7. Pool client not reused before termination | Successful rollback promise precedes release. **Abnormal path is not guaranteed:** finally release occurs even if rollback throws, without error argument or transaction-status check. CONTRACT-DEFECT in gate's missing explicit failure-disposition requirement |
| 8. No SAVEPOINT substitution | Full `db.transaction`, not `tx.transaction`. Nested `session.js:205–220` RELEASE on normal return, ROLLBACK TO on error; not full termination. SOURCE-CONDITIONAL selection, inspect future diff |
| 9. No response from new probe | Private NEW branch delivers no response/placeholder; await outer completion before HTTP. Existing matching probe replay may deliver after normal completion, as approved. SOURCE-CONDITIONAL |
| 10. No fresh O/P/S/Y/domain effects in probe | Stop at current cut points: sync 191, clear 543, ride 151, create 313, legacy 888. Original mandatory preclaim reads remain; legacy earlier reconciliation is outside probe. SOURCE-CONDITIONAL |

## K-POOL-01 — targeted blocking gap

**Evidence:** Drizzle `session.js:190–193` enters finally even when ROLLBACK throws and calls `session.client.release()` without passing the error. Pool `index.js:384–428` removes on supplied error, ending/nonqueryable state, usage/lifetime conditions; otherwise places client in `_idle`. It does **not** test transaction status.

Client `client.js:368–390` tracks ReadyForQuery status in `_txStatus`; pool release above does not inspect it. Fatal socket error sets `_queryable=false` (`411–417`), which supports removal in that class. But backend query errors (`421–433`) do not themselves set `_queryable=false`; query error callback occurs through `query.js:122–133`. Therefore “an error occurred” does not source-prove “the pool cannot reuse the client before clean transaction termination.”

An abnormal rollback failure on a still-queryable client can reach release without a source-enforced idle-transaction guarantee. This is a **source-side conditional counterexample**, not a claim that a particular rollback failure has happened, that every error leaves live effects, or that today's deployed environment is contaminated. An aborted PostgreSQL transaction may already have released locks; that is distinct from a proven clean reusable client.

Additionally, BEGIN is outside try/finally (`session.js:184–185`). If it rejects after checkout, this wrapper's finally is not reached. Source alone does not prove safe disposal/return for all failed-BEGIN cases. Do not claim the wrapper universally releases clients on every transaction failure.

Stopping the original logical request on UNKNOWN is necessary but does not certify safety for a **different borrower** of a released shared pool client. This distinction is absent as an explicit required result in the issued qualification matrix.

## Exact targeted correction — proposed, not applied

Add to the contract/gate:

> The private-abort identity establishes eligibility to continue only following successful acknowledged full rollback. It does not prove clean pool disposition after failed/ambiguous rollback or BEGIN. Before activating this implementation, qualification must demonstrate that no client with unproven transaction termination can be reused by another borrower under the actual configured driver/transport/error classes, and that failed-BEGIN checkout is safely accounted for. Failed qualification closes the three-file approach; no route-local catch, automatic retry, vendor edit, pool/session redesign or fourth-file change is authorized as a workaround.

Add explicit scenarios: successful rollback before another borrower; rollback error while client remains queryable; delayed error/ReadyForQuery; client-side timeout if actually configured; fatal connection loss; BEGIN failure after checkout; rollback acknowledgement lost; release/finally failure. Record server-side transaction/lock termination **and** pool disposition, not just the original caller's HTTP failure. No SQL/tests are run now.

This is a qualification-gate correction, not a new protocol or semantic exception. If concrete later evidence shows safe disposition requires a wrapper/pool change, that violates the current implementation boundary and must be brought back for separate scope authorization. Do not conceal it as a local helper.

## Verdict

Successful new-probe planned rollback is source-feasible without modifying Drizzle. Universal abnormal pool safety is not source-proven and is not explicitly tested by the issued gate. **B — targeted gate correction required**, not C rejection of the successful protocol and not D missing source.
