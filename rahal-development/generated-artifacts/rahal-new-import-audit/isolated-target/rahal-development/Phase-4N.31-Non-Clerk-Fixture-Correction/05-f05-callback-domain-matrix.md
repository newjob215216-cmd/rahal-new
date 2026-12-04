# F-05 — explicit callback and expected-domain preparation

`callbackMatrix()` now delegates to `domain-matrix.cjs`, not a copied common-cell list. Each of the five callback definitions explicitly declares success, callback failure, rollback, known/unknown COMMIT, disposition, ownership and accounting applicability.

Optional-no-operation-ID applies only to motorcycle/legacy ride creation. The global motorcycle-scoped access transaction applies only to legacy ride creation among these five paths. Invalid/non-applicable cells are rejected, not fabricated as executed successes.

| Callback | Expected domain obligations | Current source |
|---|---|---|
| Sync mutate | Selected entity/resource revision/tombstone, rides/mileage where the actual branch permits, maintenance schedule/permitted legacy record state | routes/sync.ts:135 onward, especially 205–244 |
| Sync clear | Exactly one fresh clear epoch; accessible motorcycle/entity tombstones; locked-bike exclusion; passport, sale, transfer and component evidence privacy effects | routes/sync.ts:549–613 |
| Raw ride | Command-specific session state/time/sequence; applicable official ride/mileage; discard audit event only on discard branch | routes/ride.ts:115 onward, finalizeDiscard |
| Motorcycle create | Created motorcycle/current ownership identity, initial configuration/mileage event, optional initial service/maintenance, generated identity/time and profile/resource state | routes/garage.ts:286–440 |
| Legacy ride create | Actual insertion versus clientRequestId duplicate, eligible insertion-only mileage, prepared identity/time and nonduplicate sync changes | routes/garage.ts:865–962 |

Source inspection confirmed that sync mutate **rejects history-event writes**. No history-event mutation expectation or generic service-completion expectation is attached to that callback. The authoritative completion boundary remains intact.

Expected observations explicitly carry callback-allowed domain, condition, selector, source, before/after values, FRESH/REPLAY/ROLLBACK/DUPLICATE scenario and EXACT/DELTA/UNCHANGED relation. DELTA arithmetic is checked; replay/rollback domain expectations must be unchanged; fresh clearEpoch must add exactly one. Every expected observation is marked observed=false.

The validator rejects wrong-callback domains and impossible supplied deltas. This is an expected-state contract and source obligation map, **not a live observer**. Branch-specific values must still be provided from the real later case, not inferred from a generic successful response. Existing native-observer query integration remains deferred.
