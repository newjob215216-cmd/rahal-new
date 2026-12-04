# Source mapping

## Continuation trace

`evidence/continuation/adjudicated-trace.json.gz` links every cell to its source locations, executable command, concrete inputs, independently authored candidate, and observed return or exception. Date instances, undefined and non-finite values retain explicit type tags in evidence rather than being silently converted to strings/null.

- `create-sequence.cjs` models access → parent → initial mileage → configuration profile → optional maintenance → created-only publication → optional receipt completion in source order.
- `sequence-vectors.cjs` supplies independent complete parent and child row expectations. SQL default timestamps share a captured transaction time; access, mileage-recording and Y application timestamps remain separate captures.
- `state-cases.cjs` covers source coercions, existing parents, conflicts, generation, monotonic mileage, subscription/entitlement filters, classification and capacity ordering.
- `wrapper.cjs` and `wrapper-cases.cjs` cover configuration/auth/evidence/odometer/identity/mileage/image/retry-ID precedence, early replay, released-probe continuation, owner acquisition before late replay, receipt hash mismatch and receipt absence.
- `parser.cjs` and `parser-cases.cjs` model preparation without replacing Date objects with JSON strings. The new parser deliberately avoids the retained prepared-JSON validator's stronger nonempty-ID restriction.

Profiles are configuration scoped, not owner scoped. Purchased slots do not use validUntil; premium-AI entitlements do. CANCELED/PAST_DUE still grant Plus while the period remains in the future. Capacity failure can occur after classification attempts; its effects are not represented as committed.

## Original source mapping (historical candidate descriptions)

| IDs | Source | Observed distinction |
|---|---|---|
| 36 | `artifacts/api-server/src/routes/garage.ts:382–394` | Only created parent inserts initial mileage. Hash uses numeric request mileage, stored mileage uses one decimal; operation key uses private ID. Missing returned insertion errors. |
| 37 | `artifacts/api-server/src/routes/garage.ts:402–419` | Service parsing occurs only when created and service is an object; authoritative maintenance insertion owns mileage/history validation. |
| 38 | `artifacts/api-server/src/routes/garage.ts:395–401` | Profile insert is conditional on row.configurationId, not created status; conflict target is configurationId. No owner assignment. |
| 39 | `artifacts/api-server/src/routes/garage.ts:317–322`; `artifacts/api-server/src/lib/garageAccess.ts` | Capacity and classification precede parent insertion. The candidate does not reproduce these full baselines. |
| 40 | `artifacts/api-server/src/routes/garage.ts:420–426,435` | Publication is created-only; optional receipt response update is separate; wire status is 201 for creation and 200 otherwise. |
| 41 | `artifacts/api-server/src/routes/garage.ts:299–315` | Hash is contextual `{kind:"motorcycle-create", body}`; historical receipt result returns before current owner/capacity/catalog processing. |
| 42 | `artifacts/api-server/src/routes/garage.ts:870–888`; `artifacts/api-server/src/lib/privateHistory.ts:78–113,212–233` | Preparation normalizes dates before payload validation, detaches nested values without a second identity generation, and supports Date values at this boundary. |

The source-binding command checks six inventory/source conditions without importing application modules. This is drift detection, not exhaustive source equivalence.

The missing-return mileage case records committed effects as **NOT ESTABLISHED**. It does not fabricate rollback. Full executor/termination coupling remains missing.
