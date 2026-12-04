READ-ONLY DOCUMENTATION CORRECTION · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# K-POOL-01 — SHARED POOL CLIENT DISPOSITION SAFETY

## 1. Issued correction and authority

This is the operative **documentation-only addendum** to the issued D1 implementation contract and qualification gate. Authority: `attached_assets/Pasted-PHASE-4K-1-TARGETED-D1-CONTRACT-CORRECTION-READ-ONLY-DO_1791359913390.txt`.

The unchanged base documents are in `docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/d1-approved-contract/`: `D1-APPROVED-IMPLEMENTATION-CONTRACT.md` and `D1-IMPLEMENTATION-GATE.md`.

Read that contract together with this package. This report supplements contract §5's rollback boundary; report 04 specifies insertion evidence; report 06 supplements gate §5 and its stop conditions. Only abnormal shared-pool disposition and pending-INSERT qualification are corrected. Every unrelated contract clause and owner decision remains fixed. Previous documents/reports are preserved, not retrospectively rewritten.

**Written correction: issued. Actual K-POOL-01 qualification: NOT RUN / UNPROVEN. Implementation, tests/native qualification and activation: NOT AUTHORIZED.**

## 2. Normative prerequisite

**K-POOL-01 — SHARED POOL CLIENT DISPOSITION SAFETY is a mandatory blocking prerequisite for qualification/activation of D1.**

Successful acknowledged full rollback authorizes the invocation-private continuation **only when clean client/transaction termination is positively established**, the private abort belongs to that invocation, actual NEW insertion was confirmed, and the probe performed no O/P/S/domain/Y/response-success work.

Failed or ambiguous rollback, failed or ambiguous BEGIN, connection-loss ambiguity, or any failure in which transaction termination cannot be established **MUST NOT authorize continuation into final**. Ordinary errors, successful rollback after an ordinary error, and final COMMIT failure are never the private planned-new-probe outcome. UNKNOWN remains terminal for this logical request; no automatic retry, reread repair or fresh fall-through.

Qualification **MUST establish that a client with unproven transaction termination cannot be silently reused by a different pool borrower** under the actual supported runtime/driver/transport/error behavior. It MUST establish correct accounting/disposition of a client when BEGIN fails after checkout. A failed release/finalization must not silently grant continuation or establish safe reuse.

The requirement is an acceptance condition, **not an implemented recovery mechanism**. This phase adds no reset, recycle, timeout, cleanup retry, wrapper change, driver patch, fourth file or coordination facility.

## 3. Caller result and client safety are independent

| Dimension | Required interpretation |
|---|---|
| Caller result | Existing route success/error wrapper; original request is allowed to continue only on its own qualified planned-abort boundary |
| Transaction outcome | Known acknowledged full rollback/commit, known terminal failure, or UNKNOWN; HTTP absence/error alone proves none |
| Shared client safety | Positively established clean reusable state, or proven non-reuse/disposition when termination is unproven |
| Next borrower | Cannot inherit another request's unproven transaction, effects, locks or delayed protocol completion |

A caller receiving 400/503, a thrown Promise, `_queryable=true`, an idle-array entry, or a disconnected HTTP client is **not** proof of clean transaction termination. A caller's UNKNOWN stop does not by itself protect a different borrower.

Qualified native disposal/non-reuse of an unsafe client can satisfy the pool requirement without proving that the original request rolled back cleanly. It still **cannot** authorize that failed/UNKNOWN logical request to continue. Proof of eventual cleanup cannot reopen a terminal request.

## 4. Source support, not runtime proof

Reviewed at HEAD `6bf4d2512345c9eae03c978a3fee3c03aafc3671`.

Installed source references:

* **D:** `node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js`.
* **P:** `node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/index.js`.
* **C:** `node_modules/.pnpm/pg@8.22.0/node_modules/pg/lib/client.js`.
* **Q:** same pg package, `lib/query.js`.

**SOURCE-CONFIRMED:** D:180–194 checks out a client, awaits BEGIN **outside** try/finally, commits normal callback return, awaits rollback before rethrowing a callback error, and releases without an error argument in finally. Rollback failure replaces the callback sentinel but still reaches finally. BEGIN rejection after checkout does not enter that finally.

**SOURCE-CONFIRMED:** P:368–378 passes release's supplied error to `_release`; P:384–428 removes clients for error/nonqueryable/ending/usage/lifetime conditions, otherwise makes them idle. It does not test transaction status. C:383–389 tracks ReadyForQuery status; C:411–417 marks fatal connection errors nonqueryable. C:421–433 handles active backend errors without itself setting that flag. Q:122–149 distinguishes error callback from ReadyForQuery completion.

**RUNTIME-QUALIFICATION-REQUIRED:** actual clean rollback acknowledgement and lock/FK release; disposition of still-queryable failed-rollback clients; checkout accounting on failed BEGIN; delayed messages and actual supported timeout/transport conditions. Installed source is not proof of deployed fault outcomes.

`lib/db/src/index.ts:14,47–57` uses the shared Pool/Drizzle and an idle-error diagnostic handler. That handler owns notification, not active borrower cleanup. Do not reinterpret its presence as K-POOL-01 protection.

## 5. Nine disposition states and scope boundary

Report 02 classifies states A–I individually: acknowledged rollback; queryable rollback failure; lost rollback ACK; delayed ReadyForQuery/error; fatal loss; configured supported client timeout; BEGIN-after-checkout failure; release/finalize failure; any unproven termination.

If K-POOL-01 can later be qualified using the existing supported runtime/driver/pool **without production source-boundary expansion**, the three-file D1 boundary remains valid.

If qualification demonstrates safe disposition requires wrapper/pool/driver changes, a fourth production source file, global coordination, schema changes or retry/recovery machinery, **implementation MUST STOP and return for a new scope decision**. Nothing here pre-authorizes such changes or designs a workaround. Inability to obtain required proof also keeps qualification/activation closed.

## 6. Fixed protocol remains unchanged

Original committed matching probe receipt remains terminal replay, with no later O. Only confirmed NEW, domain-free probe takes the qualified deliberate full rollback path; its placeholder never commits. Final is one new BEGIN→O→unchanged I arbitration→replay/mismatch or original fresh suffix→atomic response/domain→COMMIT.

Request-derived identity/hash/generated legacy ID/recordedAt remain frozen; fresh domain facts remain live in the original suffix. Optional-no-I paths and legacy's earlier committed preflight stay unchanged. No historical ownership gate, delivery extension, key/generation change or Health U/I coordination.

Loss of provisional priority, late replay/mismatch/O failure, C2/C3 clean recreation and statement-time observation stay approved. K-POOL-01 adds no new semantic exception. EX10 fence/drain remains mandatory and unwaived.
