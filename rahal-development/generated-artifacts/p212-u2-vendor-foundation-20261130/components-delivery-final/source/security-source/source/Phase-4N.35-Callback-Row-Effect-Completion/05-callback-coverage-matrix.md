# Callback coverage and explicit remaining effects

| Callback | New literal-positive coverage | Overall completeness |
|---|---|---|
| Motorcycle create | identity/configuration subset, ownership, initial mileage event, knowledge profile, initial service, receipt/replay, Y header | Incomplete |
| Legacy ride create | ride insert/duplicate, mileage increment/duplicate zero, receipt/replay, Y header | Incomplete |
| Raw ride | START session, saved ride, mileage, discard audit, receipt/replay, Y header | Incomplete |
| Sync mutate | profile update/audit, schedule insert subset, ride/mileage subset, receipt/replay, Y header | Incomplete |
| Sync clear | epoch, bike/entity tombstones, receipt/replay, Y header; prior privacy tests retained | Incomplete |

## Remaining unsupported or unqualified effects

Every row below is **pure-implementation feasible**. None needs native execution to implement the expected contract. Native/runtime evidence is needed only to prove actual execution afterward.

| Callback | Remaining effect | Source evidence | Precise fixture limitation |
|---|---|---|---|
| Motorcycle create | Public identity reservation, conflicts and retries | motorcycleIdentity.ts:40–75 | No reservation-row projection or bounded attempt/result relationship |
| Motorcycle create | Full catalog identity/defaults and supplied/generated private ID timing | garage.ts:286–379 | Only a selected identity projection; no complete catalog input-to-row derivation or generated-value capture relation |
| Motorcycle create | Existing-row/profile-conflict/no-service/replay/rollback combinations | garage.ts:379–426 | Recipes include some branches but independent literal combinations and cross-row required/forbidden sets are missing |
| Motorcycle create | Initial mileage hash relationship and service monotonicity | garage.ts:382–419 | Event hash supplied as expected text; no contextual hash derivation or monotonic baseline contract |
| Legacy ride create | Full semantic duplicate comparison and prepared identity/date normalization | privateHistory.ts:115–142; garage.ts:865–930 | Route geometry, location, speeds and codecs absent from ride projection; generated-time reuse not coupled across attempts |
| Legacy ride create | Coupled insert/mileage/Y/result/receipt behavior | garage.ts:930–943 | Effects validated independently; no complete branch-derived manifest |
| Raw ride | PAUSE, RESUME, STOP, DISCARD, finalize and RESTORE coverage | ride.ts:377–471,502–519 | Recipes exist but independent per-command positives/negatives and composed finalization behavior are missing |
| Raw ride | UNDO | ride.ts:367–381 | Not admitted by the command recipe |
| Raw ride | DELETE_SAVED no-row tombstone and STOPPING audit interaction | ride.ts:194–275 | No dedicated multirow tombstone/deletion branch |
| Raw ride | Saved delete/restore, deletion events and exact Trash timing | ride.ts:276–366 | No deletion-event insert/delete or saved-row privacy contract |
| Raw ride | Full session metadata, official ride payload and response coupling | ride.ts:187–191,442–480 | Selected projections omit private payload fields; no required-row manifest or response derivation |
| Sync mutate | Complete schedules and legacy maintenance records | sync.ts:205–327; syncPrimitives.ts:24–26 | Schedule only covers selected fields; no maintenance verification/evidence/append-only/delete contract |
| Sync mutate | Fuel, expense, part and document writes | sync.ts:205–327; syncPrimitives.ts:27–30 | No corresponding closed row schemas or field-to-effect derivation |
| Sync mutate | Upload-claim consumption/evidence checks | sync.ts:290 onward | No claim/effect pairing or consumed-row projection |
| Sync mutate | Existing child update/delete and finalized-ride transition | sync.ts:245–327 | Insert-oriented ride recipe does not encode full update/delete and revision protocol |
| Sync mutate | Motorcycle create, initial mileage and profile creation | sync.ts:428–512 | Cannot reuse garage-create receipt/mileage rules; dedicated sync creation branch absent |
| Sync mutate | Motorcycle deletion, children, immutable retained maintenance and history tombstones | sync.ts motorcycle delete branch; syncPrimitives.ts:90 onward | No cascade manifest; arbitrary history insertion remains forbidden |
| Sync clear | Independent SQL NULL/subscription selection and entity relationship selection | sync.ts:568–572 | New tombstone recipe receives eligible as an expected boolean instead of deriving eligibility |
| Sync clear | Combined bike/entity duplicate publication interactions | sync.ts:584–594 | Independent projections do not reconstruct prior-state overlap and sequential Y effects |
| All five | Full Y payload/state/change identity, timestamps and callback-specific epochs | syncPrimitives.ts:40–66; callback call sites | Header-only projection is not two independently validated physical row sets; common header recipe is not complete source choreography |
| All five | Complete receipt response coupling, optional-key/duplicate/rollback branch matrix | route receipt writers and phase-4j reconstruction | Key/hash/owner/response projections exist; full route result derivation and every branch's tests are missing |
| All five | Complete required-effect manifest, forbidden-row inventory and deep baseline typing | full callback suffixes | Caller supplies the declared projection list; omission from both lists is not detected; selected baselines are not complete domain schemas |
| Sync clear privacy | New envelope integration | existing clear-privacy-contract.cjs | Previous strict privacy API remains separate; it is preserved/tested, not migrated into the new set validator |

## Effects not established as authorized mutations

Generic motorcycle history insertion for create/legacy ride/raw ride, arbitrary sync history insertion, Health writes, new receipt epochs and current-owner replay gates are **forbidden**, not unfinished legitimate effects.

The existing `ROW_EFFECT_CONTRACT_NOT_IMPLEMENTED` failure still guards old label-only expectations. It is not a claim that source-established work is impossible. The separate typed entry is partial and has not replaced the old path end to end. Removing that guard without completing the above contracts would falsely admit unsupported effects.
