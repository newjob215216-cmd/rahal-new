READ-ONLY AUTHORIZATION REVIEW · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# D1 authorization scope

## Decision being reviewed

This package reviews whether the owner **may separately authorize** implementation of the already-defined D1 contract. It grants no permission to edit code, execute tests/native SQL, qualify runtime behavior or activate production. Authority for this review: `attached_assets/Pasted-PHASE-4L-D1-OWNER-IMPLEMENTATION-AUTHORIZATION-REVIEW-R_1791360824135.txt`, especially lines 12–28, 363–386 and 433–478.

Recommendation: the bounded implementation is source-feasible, subject to the unchanged qualification and immediate-stop conditions. No implementation was performed.

## Authoritative inputs and precedence

| Input | Operative interpretation |
|---|---|
| Owner Phase 4G decision, `attached_assets/Pasted-Owner-policy-decision-for-Phase-4G-REPLAY-A1-Historical_1791351607704.txt:3–26` | A1 historical replay; B1 database-authoritative uniqueness; C2/C3 actual new-user insertion/commit defines clean account recreation; fixed denial/privacy/authority rules |
| Owner released-probe decision, `attached_assets/Pasted-OWNER-DECISION-D1-RELEASED-PROBE-SEMANTIC-EXCEPTION-I-e_1791358420002.txt:3–31` | Approved bounded release exception, terminal original replay, terminal UNKNOWN, mandatory EX10; semantic approval only |
| Phase 4J and 4J.1 under `docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/` | Historical candidate/semantic analysis. Their then-pending approval wording is not the current owner decision |
| `d1-approved-contract/D1-APPROVED-IMPLEMENTATION-CONTRACT.md`, under that same documentation root | Issued implementation specification: §§2–8 fix semantics; §9 names future three-file responsibilities |
| `d1-approved-contract/D1-IMPLEMENTATION-GATE.md` | Separate source-edit, test, qualification and activation gates; exact EX10 predicate and original wider qualification matrix |
| `Phase-4K-D1-Pre-Implementation-Review/` | Source review identified a written pool-disposition gate defect, not rejection of the successful planned-abort protocol |
| `Phase-4K.1-D1-Contract-Correction/4K1-01-K-POOL-01-CONTRACT.md`, reports 02–04 and 06 | Operative addenda to the unchanged base contract/gate: K-POOL-01, nine disposition states, independent insertion evidence, PI-01–PI-10, scope stops |
| `Phase-4K.1-D1-Contract-Correction/4K1-08-FINAL-DECISION.md:5–36` | Correction complete; native qualification unproven and implementation still unauthorized |

The base contract and addenda must be read together. This review neither edits them nor supersedes their semantics. It does not ask for reapproval of A1/B1/C2/C3 or the released-probe exception.

## Exact proposed next-phase production boundary

| File | Only affected responsibilities |
|---|---|
| `artifacts/api-server/src/routes/sync.ts` | Sync mutate and sync clear; file-local receipt outcome representation; original schema compatibility; probe/full rollback/final ordering; original suffix and wrappers |
| `artifacts/api-server/src/routes/ride.ts` | Raw `/ride/state` callback; direct insertion evidence; planned rollback; existing O helper imported for final-only acquisition; original state/domain suffix |
| `artifacts/api-server/src/routes/garage.ts` | Motorcycle POST with operationId and actual generic-resource legacy ride POST with operationId; preserve earlier preflight and optional-no-I paths |

Exactly **three production files and five callbacks**. The actual legacy callback is `garage.ts:856–929`, not just `ownedMotorcycle` at `45–65`. No fourth production file is proposed or authorized.

The file-local `claimSyncOperation` is declared in `sync.ts:69` and called only at `181,541`. Its local signal is an expressly listed future responsibility in base contract §9. This is not permission to edit a shared module/helper: `garageAccess.ts`, `syncPrimitives.ts`, `privateHistory.ts`, DB wrapper, pool and driver remain read/reference-only. A route-local representation must not become a shared gateway or recovery abstraction.

## Fixed choreography, not new design

**Probe:** existing full BEGIN → original pre-receipt checks → unchanged I INSERT/conflict arbitration. EXISTING_MATCH is terminal historical replay with original replay checks; mismatch/known error/UNKNOWN cannot continue. Independently confirmed NEW stops before O/P/S/domain/Y/response-success, deliberately throws its invocation-private planned abort, and undergoes full rollback. Only positively established clean termination through the qualified boundary permits final.

**Final:** exactly one new BEGIN → O acquired and retained inside that transaction → independent final I arbitration → match replay / mismatch failure / NEW unchanged fresh suffix → original response and domain/Y atomic COMMIT. No standalone earlier O, savepoint, normal-return fresh marker or automatic retry.

## Unchanged accepted consequences and prohibitions

Loss of provisional priority, a same-key peer with h or h′, final O failure before late receipt observation, eligible clean-account recreation and later statement-time redaction/deletion remain approved. They apply to an abandoned **new** probe, never to an observed initial committed hit.

No committed probe placeholder; no key/epoch namespace change; no tombstone/generation schema; no account bootstrap or old-state restoration; no current ownership or delivery authorization added to historical replay; no global coordinator, timeout, reset/recycling/recovery mechanism, Health U/I coordination, D4 work or H5 authorization.

## Scope status

This review can recommend an owner decision for a separate implementation phase. **G2 remains CLOSED — NOT AUTHORIZED now.** K-POOL-01 and PI cases remain unqualified/not run. If implementation exposes an unavoidable forbidden edit or unsafe supported-runtime behavior requiring expansion, stop immediately for a new scope decision; do not work around it.

Health = OPEN

H5 = NOT AUTHORIZED
