READ-ONLY AUTHORIZATION REVIEW · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Planned full rollback and shared-client boundary

## Installed source examined, not executed

* **D:** `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js`.
* **Q:** same Drizzle package, `pg-core/session.js`.
* **P:** `node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/index.js`.

D:180–194 checks out the pool client, awaits BEGIN at 184 outside try/finally, awaits callback at 186, commits normal return at 187, awaits rollback in catch at 190, rethrows the callback error at 191, and releases without an error argument at 193. No new wrapper, native query, driver invocation or fault experiment is performed.

## Source-feasible successful planned-abort boundary

The approved route-local approach is an invocation-private abort identity thrown **only** when the probe has independently confirmed NEW and performed no O/P/S/domain/Y/response-success work.

The outer route orchestration recognizes only that exact invocation's identity **after awaiting the full transaction promise**. The direct callback throw crosses D's catch unchanged only after awaited rollback succeeds and finally completes without replacing the error. Q:36–42 wraps actual query failures in DrizzleQueryError; a direct callback throw is not itself a query failure.

This supports source implementation without changing the wrapper. It does not make the identity a backend-independent clean-transaction oracle. The actual acknowledged clean termination/lock and FK-effect release/client behavior must satisfy K-POOL-01 qualification. No production use of private driver fields or new status observer is proposed.

## Mandatory continuation conditions

All conditions are conjunctive:

1. Exact probe/invocation/key's awaited INSERT independently confirms NEW.
2. No fresh suffix, O/P/S/domain/Y, mileage/service or successful response in that probe.
3. A deliberate private throw, not ordinary error or normal return, triggers full rollback.
4. Outer full-wrapper completion exposes only that invocation's planned identity; rollback/finalization did not replace it.
5. Clean termination is positively established under the qualified supported runtime boundary, with no provisional transaction/FK/lock effect retained into O.
6. Only then may exactly one new final BEGIN occur; final errors/UNKNOWN never start a second final.

No public error-message/code match, generic cause unwrapping, shared exported abort singleton or body/DB-payload marker can grant continuation.

## Disallowed substitutes

| Substitute | Why not authorized |
|---|---|
| Normal probe return with fresh marker | D:186–188 commits, potentially retaining the placeholder |
| Nested transaction/savepoint | D:205–220 uses SAVEPOINT/RELEASE/ROLLBACK TO, not full termination |
| `tx.rollback()` error name alone | Q:144–145 throws a generic TransactionRollbackError; it does not establish this invocation's qualified planned identity |
| Manual rollback/release recovery or pool checkout | Would introduce a different lifecycle/recovery mechanism, not the approved wrapper boundary |
| COMMIT failure followed by successful rollback | Never the deliberate new-probe abort; no continuation |
| Eventual cleanup after UNKNOWN | Cannot reopen that terminal logical request |

## K-POOL-01 remains a separate blocking prerequisite

The source risk remains unchanged: D releases in finally even if rollback throws, without passing that failure to the pool; P:384–428 removes on supplied error/nonqueryable/ending/usage/lifetime conditions, otherwise queues idle without testing transaction status. D's BEGIN rejection after checkout bypasses its finally.

Thus an error received by the original caller does **not** prove safe disposition for the next borrower. A still-queryable failed-rollback client is a conditional source counterexample; this review does not claim a specific supported-runtime fault occurred or that safe qualification has been demonstrated impossible.

`lib/db/src/index.ts:14,47–57` constructs the shared Pool/Drizzle and attaches an idle-error diagnostic handler. That notification handler is not proof of active checkout accounting or recovery. It is unchanged and not a proposed repair.

## Nine mandatory abnormal-disposition cases

These are acceptance obligations from the operative Phase 4K.1 matrix, not newly qualified results.

| State | Caller continuation | Next-borrower safety / required evidence |
|---|---|---|
| A. Acknowledged successful rollback | Eligible only with all planned-new/identity/positive-clean conditions | Must qualify actual clean termination, release order and no inherited transaction/effects |
| B. Rollback failure while queryable | No | Unproven; establish clean state or native non-reuse/disposition, not HTTP error |
| C. Rollback ACK lost | No | Unknown caller outcome; correlate backend/client disposition, no silent unsafe reuse |
| D. Delayed ReadyForQuery/error | No while termination unproven | Establish ordering and safe next borrower; delayed completion does not reopen UNKNOWN |
| E. Fatal connection loss | No | Qualify actual removal/non-reuse and outstanding backend outcome separately |
| F. Supported configured client timeout, if present | No on unproven outcome | Determine actual applicability and disposition; do not add timeout or infer safety from its name |
| G. BEGIN failure after checkout | No | Account for checked-out client despite missing wrapper finally; no assumed return/disposal |
| H. Release/finalization failure | No if boundary failed/unproven | Establish before/after-return ordering and accounting; preserve known final commit versus UNKNOWN, no retry |
| I. Any unprovable termination | No | Treat unsafe/unproven until positive clean reuse or proven native non-reuse; gate closed without proof |

The full per-state conditional scope/external-evidence classification in `../Phase-4K.1-D1-Contract-Correction/4K1-02-POOL-DISPOSITION-MATRIX.md` remains operative and is not weakened by this summary.

## Authorization conclusion and stop

The **successful planned-full-rollback path is source-feasible inside the three files**. Universal abnormal pool safety remains **UNPROVEN / NOT QUALIFIED**. No runtime-supported impossibility has been demonstrated, so this risk is not itself grounds to certify outcome C or to require reopening fixed semantics.

If implementation or later qualification exposes that safe disposition necessarily requires wrapper/pool/driver changes, fourth-file/shared-module edits, a reset/recycle/timeout/retry mechanism, global coordination or schema changes: **STOP immediately for a new scope decision**. No workaround is recommended or pre-authorized. Missing proof keeps qualification/activation closed even without demonstrated necessity.
