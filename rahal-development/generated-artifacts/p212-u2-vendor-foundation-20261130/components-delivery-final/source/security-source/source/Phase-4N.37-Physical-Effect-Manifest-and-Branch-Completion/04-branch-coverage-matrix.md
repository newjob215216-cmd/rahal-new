# Branch coverage and unresolved conditions

The executable inventory is `.qualification/phase4n24/contracts37/coverage.cjs`. PROJECTED does not mean COMPLETE. Every entry remains a closure limitation until independently tested in a complete callback manifest.

| Callback | Branch / trigger | Expected / forbidden physical effects | Identity / generated behavior | Duplicate / no-op | Disposition |
|---|---|---|---|---|---|
| Sync mutate | Schedule insert/update/delete/null | Schedule + Y/receipt; no unrelated rows | Supplied child key | Delete absent fallback | Unqualified field/default matrix |
| Sync mutate | Maintenance insert/update/delete/evidence | Legacy maintenance only; immutable markers reject | Child/claim keys | No immutable overwrite | Unqualified positive matrix |
| Sync mutate | Fuel insert/update/delete | Fuel + Y/receipt | Supplied key | Exact existing revision | Unqualified |
| Sync mutate | Expense insert/update/delete | Expense + Y/receipt | Existing epoch preserved in Y update | Absent delete not newly tested | Retained projected positives |
| Sync mutate | Part insert/update/delete/attachment | Part and conditional claim | Claim matches owner/bike/path | Consumed claim must not reuse | Unqualified |
| Sync mutate | Document insert/update/delete/attachment | Document and conditional claim | Owner/bike/path | Authority and claim guards | Unqualified |
| Sync mutate | Attachment MIME/expiry/consumption race | Conditional claim update, no fabricated success | Claim identity | Race outcome representation missing | Unqualified |
| Sync mutate | Ride insert/update/delete/finalization | Ride, eligible mileage, conditional bike Y | Client key and parent | No duplicate mileage | Unqualified |
| Sync mutate | State-API exclusion | Reject competing legacy stream | Stable clientRideId | No second official ride | Unqualified |
| Sync mutate | Semantic duplicate | Receipt response to existing ride | Existing key | No fresh ride/Y/mileage | Unqualified |
| Sync mutate | Catalog create / mileage absent vs present | Bike, reservation, ownership, mileage, profile, Y/receipt | UNKNOWN versus INITIAL_OWNER_REPORTED | Conflict branches missing | Unqualified |
| Sync mutate | Profile changes | Profile and per-field audit; no history | Generated audit IDs | Null/empty audit no-op represented | Projected |
| Sync mutate | Motorcycle delete | Tombstone/privacy/Y/receipt; no cascade or evidence unlink | Existing bike, clocks | Absent-bike branch not independently tested | Projected |
| Sync mutate | Classification/capacity | Conditional classification; included entitlement only for create capacity | Owner entitlement identity | Existing entitlement no-op | Projected, not full callback |
| Sync mutate | History entity | Reject arbitrary history | No fabricated history key | No writes | Retained rejection |
| Sync mutate | Hash/replay/rollback | Historical receipt or full rollback | No new epoch key | Exact result wrappers unfinished | Unqualified |
| Sync clear | SQL NULL/subscription selection | Eligible bikes/entities only | Owner and payload-bike relation | No universal deletion | Retained projection |
| Sync clear | Overlapping bike/entity publications | Both ordered writes and change rows | Earlier revision/payload versus updated state | No deduplication | Newly projected |
| Sync clear | Privacy/unlink/epoch/receipt | Selected rows, incremented epoch, count | Separate SQL clock | Full privacy literal matrix missing | Projected |
| Sync clear | Replay/rollback | Receipt-only replay or no committed effects | Preserve historical authority | No owner gate on replay | Unqualified |
| Raw ride | No-row tombstone | Y/receipt without official ride insert | Bike-scoped client key | Prior tombstone suppresses Y | Unqualified |
| Raw ride | No-row STOPPING | Session discard/audit plus optional Y | Generated audit, original session | Audit conflict no-op | Unqualified |
| Raw ride | No-row duplicate tombstone | No Y, acknowledgement still returned | Existing tombstone identity | No recreation | Unqualified |
| Raw ride | Saved delete | Trash/event/Y/receipt, no mileage/history | Backdated row versus server Y timestamp | Fresh branch projected | Newly projected |
| Raw ride | Saved duplicate delete | Preserve original deadline, no Y | Existing identity | Retained relation test | Not full manifest-qualified |
| Raw ride | Saved restore | Restore row, delete event, publish full ride | Existing identity | Not inverse mileage | Full physical positive absent |
| Raw ride | START/PAUSE/RESUME/STOP | Session state/metadata transitions | Prepared session identity | State-specific guards | Unqualified full matrix |
| Raw ride | DISCARD/finalize/UNDO/RESTORE | Overlay, audit and Trash transitions | Captured audit/time | Deadline-sensitive no-ops | Unqualified |
| Raw ride | SAVE | Official ride, positive mileage, session, receipt; no Y | Stable client key | Conflict must rollback | Unqualified full manifest |
| Raw ride | Automatic finalization composition | Prelude may change session/audit before command | Multiple time captures | Conflict behavior missing | Unqualified |
| Raw ride | Microsecond/metadata/codecs | Preserve payload and instant ordering | No forced millisecond equality | Precision edges missing | Unqualified |
| Raw ride | Hash/replay/rollback | Exact receipt identity/result, no fresh effects on replay | No epoch receipt key | Full branch matrix missing | Unqualified |
| Motorcycle create | Catalog/defaults/private ID | Supported exact configuration | Caller private versus generated public | Catalog must still be checked on fresh command | Selected catalog projection |
| Motorcycle create | Reservation collision/exhaustion | Bounded reservations; rollback on exhaustion | Distinct public/private IDs | Prior attempt model only | Unqualified full matrix |
| Motorcycle create | Ownership conflict | Conflict-do-nothing ownership insertion | Generated ownership UUID | Exact absence/presence | Unqualified |
| Motorcycle create | Initial mileage hash | Owner-reported event | Contextual hash/source | Conflict aborts | Unqualified |
| Motorcycle create | Initial service present/absent/duplicate | Maintenance, never history | Generated maintenance ID, receipt-derived completion key | Duplicate skips service | Newly projected |
| Motorcycle create | Knowledge profile existing/conflict | Conditional PENDING profile insert | Configuration-scoped, no owner | Existing profile retained | Unqualified |
| Motorcycle create | Classification/capacity/entitlement | Conditional writes, not every access | System entitlement ID | Existing entitlement no-op | Projected |
| Motorcycle create | Y/result/optional receipt | Created-only Y, optional receipt | Full generated row/result relation | Existing-row combinations unfinished | Unqualified |
| Motorcycle create | Replay/rollback | Historical row or no committed changes | No current-owner replay gate | Response wrapper missing | Unqualified |
| Legacy ride | Prepared payload | Bounds/route/coordinate validation | Supplied/prepared identity | Parser normalization incomplete | Newly projected |
| Legacy ride | Numeric/date duplicate codecs | Source one-decimal semantic comparison | Persisted versus prepared values | Direct equality is insufficient | Unqualified |
| Legacy ride | Prepared identity reuse | Generate once before retries | Capture retained across attempts | No fresh identity on retry | Unqualified |
| Legacy ride | Insert/duplicate mileage/Y/receipt | Separate dimensions | Correct receipt namespace | Prior coupled subset | Projected |
| Legacy ride | Receipt-free create | No receipt required, domain/Y still required | Supplied identity | Full no-op cases absent | Unqualified |
| Legacy ride | Classification and prior Y | Conditional class changes and helper epoch default | Generated clocks separate | Prior variants absent | Unqualified full integration |
| Legacy ride | Hash/replay/rollback | Contextual body hash and historical response | Operation namespace | Exact rollback/replay behavior | Unqualified |

All unresolved rows are pure-implementation feasible. None is deferred because native execution is unavailable.
