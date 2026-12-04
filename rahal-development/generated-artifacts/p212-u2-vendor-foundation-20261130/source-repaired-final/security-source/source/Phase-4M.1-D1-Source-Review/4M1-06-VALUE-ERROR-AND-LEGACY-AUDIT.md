READ-ONLY SOURCE REVIEW · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Once-only values, errors and legacy preflight

All route citations are under `artifacts/api-server/src/routes/`.

## Actual value construction

| Callback | Private once-only request inputs | Live suffix facts intentionally retained |
|---|---|---|
| Mutate | `sync.ts:136–138,151`: trusted owner, complete detached body/nested inputs, operationId/body hash; body entity/revision/epoch/path fields retained | Original O/lockedOwner, actual target/access/revision/domain state and now |
| Clear | `sync.ts:550–556`: trusted owner/op, exact full original body clone (no default/field selection), body hash once | O/current epoch, selected live bikes/entities/privacy state and now |
| Raw | `ride.ts:116–141`: private body, original op/clientRideId, uppercase command 124, validated/default recordedAt `133–139`, complete-body hash once | Fresh now/session/current P/S/state/trash/official ride; original DB-dependent SAVE merge |
| Motorcycle | `garage.ts:287–300`: private body/service nested data, suppliedId/op, original prefixed key/contextual hash | Original fresh capacity/catalog/configuration/server UUID 320; service parse/evidence clock/monotonicity/mileage/domain |
| Actual legacy | `garage.ts:869–888`: once-completed preflight; generated/supplied ID and normalized value 870; body clone 881; prepared nested payload clone 884; op/key/contextual hash | Current target/access/tombstone/duplicate row/hash, insertion-controlled mileage/Y |

An AST source scan found **zero direct req-property reads in all five runTransaction callback closures**. This is static evidence, not runtime immutability instrumentation. Copies are invocation-private, not deep Object.freeze; no outside request owner can mutate those nested originals between stages through the original req.body reference.

Structured clones preserve admitted JSON request representations and prepared Date values; existing canonicalJson algorithm is untouched. Non-cloneable executable/custom body objects are not an admitted JSON HTTP contract and were not used to fabricate an API regression or runtime PASS.

Raw recordedAt and validity-window/default clock are evaluated once before probe. Fresh suffix now remains later. Legacy has **no separate recordedAt local**; its actual prepared startedAt/endedAt/request date values are retained, not resampled or supplemented with an invented field.

**PASS — SOURCE-CONFORMANT once-only versus live separation.**

## Actual legacy preflight, not a duplicate D1 implementation

`garage.ts:45–65` runs ownedMotorcycle's separate DB transaction: O, classification reconciliation, owned/non-deleted bike lookup, optional configuration enrichment and accessibility. Invocation remains at 869 and is awaited before preparation at 870 or actual receipt transaction at 890.

That helper is byte-for-byte unchanged. It has no receipt insertion, createRideOnce, ride ID generation or mileage update. Reconciliation can mutate classifications through existing `lib/garageAccess.ts:60–100`; those existing earlier committed effects are expressly preserved. They neither retain O into probe nor are rolled back by the new probe.

Generated ID appears once at 870; normalized dates once there; private-copy assignment 884 clones the prepared values without new randomUUID/normalization. Actual callback independently implements probe/final and does not rerun ownedMotorcycle.

No-opId actual legacy uses one false-entry transaction (`942–948`), no receipt probe/reclaim. Domain insertion/clientRequestId matching/hash and mileage remain original `904–940`; helper `lib/privateHistory.ts:171–179` increments only after its own successful ride insert. Receipt insertion alone never controls mileage.

**PASS — SOURCE-CONFORMANT separate preflight and domain identity.** Future route schedules must preserve the pause between preflight completion and actual callback entry.

## Original error mappings

| Route | Source and original behavior |
|---|---|
| Mutate | `sync.ts:534–545`: 200 original configuration/evidence wrapper; authority 403; hash/identity/capacity 409; garage 423; original conflict-specific 400/409/423; generic 503 |
| Clear | `sync.ts:607–608`: original response; mismatch 409 with clear-specific text; generic 503 |
| Raw | `ride.ts:490–498`: annotations; NOT_FOUND 404; expiry 410; conflict/invalid transition 409; unclassified ordinarily 400 |
| Motorcycle | `garage.ts:435–436`: created 201/non-created or replay 200; configuration truth and original unsupported/hash/capacity/configuration/identity/storage branches |
| Actual legacy | `garage.ts:949–951,985–990`: internal marker removed; duplicate/replay 200/inserted 201; authority 403, garage 423, hash 409 (including literal “hash”), validation 400, generic 503; earlier owned-preflight absence 404 remains at 869 |

An actual later legacy ResourceNotFoundError is not newly converted into the earlier preflight's 404. Missing conflict receipts remain sync/raw hash/conflict errors versus garage's generic dereference failure. No broad normalization/public UNKNOWN status is added.

**PASS — SOURCE-CONFORMANT original wrappers/denial precedence; runtime HTTP outcomes OPEN.**

## Approved prospective arbitration/error changes

Exact private abort is recognized only after wrapper completion. Ordinary error/mismatch/replay check/BEGIN/rollback/finalization failure stops. Final error is not retried. UNKNOWN cannot become fresh.

Released priority permits peer same-h or different-h win; final O can fail before late replay/mismatch. Clean new-U insertion/commit under C2/C3 may change ordinary fresh eligibility; no generation predicate, automatic bootstrap or history/receipt/ownership restoration is added. Equal numeric ownerId/epoch is not continuity.

**PASS — SOURCE-CONFORMANT approved exception.** Actual account deletion/recreation, redaction, pending arbitration and native UNKNOWN disposition remain OPEN; no timing experiment was run.
