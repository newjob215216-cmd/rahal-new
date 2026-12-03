READ-ONLY SOURCE REVIEW · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Independent insertion evidence and collision audit

## Actual claims, not response-derived newness

API citations are relative to `artifacts/api-server/src/`.

| Claim | Actual independent NEW evidence | Existing/error decisions |
|---|---|---|
| Sync mutate/clear | `routes/sync.ts:69–91`: awaited raw INSERT RETURNING; positive claimed.rows length yields private NEW kind | `92–101`: original conflict SELECT; missing/h′ hashMismatch; matched h returns EXISTING_MATCH(response). Callers `190–200,565–567` inspect kind |
| Raw state | `routes/ride.ts:145–154`: awaited raw INSERT RETURNING; positive rows reach NEW throw/final suffix | No rows→original SELECT; absent/h′ fail at 151; h returns prior.response at 152 |
| Motorcycle | `routes/garage.ts:305–314`: awaited ORM returning array; claimed[0] | No claimed row→original SELECT; h′ hashMismatch at 311; h replay envelope at 312; absent row still original dereference failure |
| Actual legacy | `routes/garage.ts:893–902`: awaited ORM returning array; claimed[0] | Original SELECT; h′ hashMismatch at 899; h spreads stored response/default and marks replay at 900; missing row dereference stays generic |

**PASS — SOURCE-CONFORMANT:** all five claims make a fresh decision from their own awaited insertion evidence, independently in probe and final. No earlier rolled-back result is captured as final permission.

Sync's former `return null` insertion outcome is replaced locally, without changing metadata lookup or either operation_hash compatibility INSERT branch. The two callers no longer use `receipt !== null`. Shared helpers/public statuses/schema are untouched.

## Four logical outcomes

* **NEW_INSERT_CONFIRMED:** actual successful returned row(s); provisional only. Probe throws full abort; independently NEW final may run original domain suffix.
* **EXISTING_MATCH:** actual no-insertion conflict path plus authoritative matching row/hash. Payload quality does not change insertion status.
* **EXISTING_MISMATCH:** actual conflicting retained hash; original route-specific error, no domain.
* **UNKNOWN:** actual insertion/termination cannot be established; rejected operation never acquires planned private identity, no automatic final/retry.

These are control-flow distinctions, not a requirement to add four public enum values. Original missing-row/hash/wrapper known errors are preserved as known errors rather than relabeled UNKNOWN or forced to a new status.

## Explicit dangerous-inference search

| Trap | Actual handling / classification |
|---|---|
| Null/undefined/falsy response means NEW | Absent: sync's kind derives only from rows; other claims branch on actual rows/claimed[0]. **PASS — SOURCE-CONFORMANT** |
| Empty/malformed/missing-fields response means NEW | Existing match remains stored-response branch. Wrapper may fail or return original representation; no private abort is created. **PASS — SOURCE-CONFORMANT** |
| HTTP absence/error means NEW | No HTTP event/result controls runTransaction entry or claim classification. **PASS — SOURCE-CONFORMANT** |
| Peer rollback means NEW | No peer-state callback exists; only this invocation's INSERT result determines NEW. **PASS — SOURCE-CONFORMANT** |
| Discarded probe NEW reused by final | Final invokes the same actual INSERT/R again inside new O-held transaction. **PASS — SOURCE-CONFORMANT** |
| Missing conflict row means fresh | Sync/raw error; garage dereference failure. No repair/reinsert/fallback. **PASS — SOURCE-CONFORMANT** |
| INSERT still pending means NEW/contention | Awaited query has not completed; no throw/suffix/response decision occurs. **PASS — SOURCE-CONFORMANT source order; native resolution OPEN** |

`claimed.rows ?? []` and `!claimed[0]` are insertion-result checks, not JSON-response newness. A missing raw rows property cannot manufacture NEW: it goes to original conflict-read/error handling.

## Actual key/hash collision semantics

`routes/sync.ts:138,151,80–89,95`: original raw operationId/body hash.

`routes/sync.ts:551,556,565`: original clear operationId/full-body hash.

`routes/ride.ts:141,145–151`: original raw key/body hash.

`routes/garage.ts:299–300,305–311`: `motorcycle-create:<operationId>` and unchanged `{kind:"motorcycle-create",body}` hash.

`routes/garage.ts:887–888,893–899`: `ride-create:<operationId>` and unchanged `{kind:"ride-create",motorcycleId:value.motorcycleId,body}` hash.

Unaffected `routes/maintenance.ts:380–385` still uses `maintenance-complete:<bike.id>:<operationId>`. A supplied raw string can alias any existing prefixed string. No normalizer/namespace/generation/epoch component is added; different hashes do not avoid the same key's INSERT arbitration.

`lib/syncPrimitives.ts:5–12` is unchanged recursive sorted canonicalJson/SHA256; successfully returned digest is nonempty. Therefore optional receiptId-present/hash-absent probe fall-through is **STRUCTURALLY UNREACHABLE** under this helper: hash throws before transaction or returns its digest. No-opId/no-I paths are **NOT REQUIRED** for receipt arbitration, but their domain behavior remains required.

`lib/db/src/schema/rahal.ts:262–271` still declares U FK and unique(ownerId,operationId). JSONB NOT NULL is not a JSON-object shape guarantee. Effective deployed constraint/FK/isolation/result semantics are **OPEN**, not inspected through native SQL.

## PI-01–PI-10 source compatibility

| Cases | Source compatibility, not executed proof |
|---|---|
| PI-01/03 equal/different-h retained commit | No-row conflict branch reads h and returns match/error, never payload-derived NEW |
| PI-02/04 holder rollback | Waiter's actual returned insertion alone decides NEW; h′ rollback is not permanent mismatch authority |
| PI-05 probe pending | Await INSERT before private NEW abort; no O/fresh work while waiting |
| PI-06 final pending | Final O precedes independent INSERT; abandoned probe evidence cannot decide final |
| PI-07 multiple waiters | Private identities and claim results per invocation; no fairness or fixed winner |
| PI-08 waiter commit | No NEW probe can normal-return/commit placeholder; valid final or separately authorized primitive holder needed |
| PI-09 rollback chain | Each actual NEW probe independently aborts; only final/domain commit is durable success |
| PI-10 loss/ambiguity | Ordinary query failure does not match private identity; terminal caller, no retry; pool safety independently OPEN |

Two same-owner new finals becoming concurrent I claimants while both hold conflicting O is **STRUCTURALLY UNREACHABLE** under effective O locking assumptions; final can wait on a released probe holding I, but that probe must roll back. Label future primitive fixtures distinctly; never waive EX10 or allow placeholder commits to manufacture schedules.

PI-01–PI-10 = NOT RUN
