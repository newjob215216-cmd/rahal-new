# Five-callback completeness matrix

**No callback is claimed complete.** Role inventories must not be mistaken for complete callback oracles.

| Callback | Required effects | Optional effects | Forbidden effects | Child writes | Publications | Receipts | Y | Delete/Restore | Independent tests |
|---|---|---|---|---|---|---|---|---|---|
| SYNC_MUTATE | Selected child/profile, corresponding Y, receipt; conditional indirect classification | Attachment claim, ride mileage, profile audit | Arbitrary history/Health, wrong resource/owner, unrelated claim | Six non-ride schemas modeled; expense positive | Child domain/payload relationships modeled | Mandatory, coupled to child result | Entity + change separately compared | Child delete modeled but unqualified; bike delete not coupled | Expense insertion + 32 negatives; classification/roles shared controls |
| SYNC_CLEAR | Fresh epoch, selected bikes/entities/privacy/Y, receipt | Selected privacy rows based on baseline | Locked-bike effects, SQL-NULL bike selection, physical child deletion | Existing component evidence unlink contract retained | Roles only beyond prior projections | Mandatory; full result coupling absent | Full overlapping loops absent | Recoverable tombstones, not hard delete | Nine selection controls + prior privacy suite + role controls |
| RAW_RIDE | Command-specific session/ride/audit/trash effects, receipt | Positive SAVE mileage; deletion-event effects | SAVE Y, arbitrary history, delete/restore mileage | Deletion-event subset modeled | Saved-trash requirement flag, not physical rows | Requirement flag, not complete response derivation | Delete/restore Y roles only | Saved-row delete/restore modeled separately; no-row branch incomplete | Saved-trash literal delete/restore/duplicate + negatives; role controls |
| MOTORCYCLE_CREATE | New identity reservation/bike/ownership/initial mileage/Y | Profile insert, initial service, optional receipt, classification writes | Arbitrary history, supplied public ID authority, unrelated identity | Previous ownership/service/profile projections | Role inventory only | Prior key projection retained; full row/result coupling absent | No new whole-result derivation | Not a delete/restore writer | Twelve reservation controls; prior projections; role controls |
| LEGACY_RIDE_CREATE | Successful ride insert; eligible mileage; ride/bike Y | Optional receipt, classification writes | Duplicate mileage/Y, arbitrary history/Health | Ride modeled with canonical semantic fields | Coupled insertion/duplicate bundle | Receipt-bearing insertion/duplicate coupled | Four physical publication projections | Not a delete/restore writer | Sixteen coupled tests; previous row tests |

## Individually remaining work

All items below are pure-implementation feasible. Runtime/native evidence is required for observing execution, **not** for implementing these expected contracts.

| Callback | Effect/branch still incomplete | Representation limitation |
|---|---|---|
| Sync mutate | Maintenance schedules: remaining fields and update/delete/null variants | Schema admitted but no independent literal branch matrix; DB defaults not derived |
| Sync mutate | Maintenance records: evidence denial and update/delete | Immutable status is now derived from three marker columns and independently rejected; complete positive maintenance/evidence branches remain missing |
| Sync mutate | Fuel/part/document writes | Schemas present; independent full positives/negative branches absent |
| Sync mutate | Attachment upload consumption | Required claim modeled, but MIME/type/expiry/null/consumption races lack full fixture matrix |
| Sync mutate | Ride insert/update/delete, state-API exclusion, duplicate return, mileage | Dedicated branch absent from new coupled child model |
| Sync mutate | Motorcycle catalog create, unknown-vs-reported initial mileage, knowledge profile | No coupled source-specific row/receipt/publication model |
| Sync mutate | Profile changes/audit/generated IDs | Logical roles only beyond prior selected projections |
| Sync mutate | Motorcycle delete and its three privacy updates | No full required physical-effect set; child cascade is not supported by this route |
| Sync clear | All selected bike/entity loops and overlap | Selector implemented; full intermediate/final state and multiple change rows not reconstructed |
| Sync clear | Privacy/tombstone/epoch/result/receipt coupling | Prior row validators remain separate rather than one required manifest |
| Raw ride | No-row tombstone, STOPPING discard audit and existing tombstone duplicate | Role counts only; no closed row/response bundle |
| Raw ride | Session command matrix, UNDO, automatic finalization composition | Prior recipes remain partially tested; new physical branch bundle absent |
| Raw ride | Saved delete/restore physical Y and receipt | New result carries requirement flags; full payload/response rows not implemented |
| Raw ride | Full ride/session metadata and microsecond ordering | Saved projection omits metadata and uses Date.parse; complete codec/precision model absent |
| Motorcycle create | Catalog fields, defaults, supplied/generated ID, capture provenance | Previous selected projection remains incomplete |
| Motorcycle create | Reservation conflict/exhaustion and ownership conflict paths | Attempt model added; only successful supplied-ID case independently qualified |
| Motorcycle create | Initial mileage contextual hash and service monotonic baseline | Previous scalar/hash declarations not coupled to request/maintenance history |
| Motorcycle create | Profile-existing/conflict, optional service, receipt-free create | Required roles exist; no complete physical branch bundle |
| Legacy ride | Receipt-free insertion and full replay/rollback | New coupled model requires operationId and represents fresh insert/duplicate only |
| Legacy ride | Numeric/date codecs, route validation and prepared generated-ID reuse | Canonical fields are checked; source parser/validator and generation lifetime not modeled |
| Legacy ride | Classification and Y prior/default variations | Separate classification model and selected Y model not yet integrated |
| All five | Complete source-derived branch facts and required physical sets | Role descriptor still supplies booleans/counts; not derived from all baseline rows |
| All five | Complete operation/body hash derivation and replay result wrappers | Hash remains declared expected input; new coupled tests do not derive route contextual hashes |
| All five | Generated timestamps/IDs and cross-operation reuse | No complete capture/uniqueness/timestamp relationship model; fixed-clock canonical examples are not universal source behavior |
| Applicable three | Garage classification/capacity side effects coupled to callbacks | Separate expected classification writes do not yet join full callback manifests |
| Motorcycle create / sync create | Included-garage entitlement insertion through capacity helper | garageAccess.ts:134–147 inserts an owner-keyed SYSTEM entitlement with conflict-do-nothing; no row/absence/duplicate fixture integration yet |
| All five | Error/rollback/no-op/existing-receipt branch coverage | Successful subsets do not cover all source-established terminal paths |

These are specific implementation/testing gaps, not a claim that qualification-only work cannot represent them. None is hidden behind a generic complex-effects status.

Additional independently authored expense UPDATE and DELETE fixtures now cover coupled domain/Y/receipt effects, preservation of prior clearEpoch, stale/deleted/missing prior state, and cross-dimension negatives. These do not complete every child type.
