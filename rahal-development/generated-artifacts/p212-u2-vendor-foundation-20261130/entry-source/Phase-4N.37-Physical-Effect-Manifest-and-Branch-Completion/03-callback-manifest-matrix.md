# Callback manifest matrix

Every manifest here is a closed selected projection. None constitutes the complete callback suffix.

| Callback | Branch | Required physical effects | Forbidden effects | Child effects | Generated values | Publication | Receipt | Y | Coverage |
|---|---|---|---|---|---|---|---|---|---|
| sync mutate | Existing motorcycle delete | Motorcycle tombstone, selected privacy writes, Y/change, receipt | Cascade, evidence unlink, history, Health | None invented | Separate SQL/application clocks | Exact selected payload | Coupled selected result | Entity/change separate | 13 new checks |
| sync mutate | Profile change | Profile plus changed-field audit | History/publication substitution | Profile audit | Audit capture bound to operation | Not integrated | Not integrated | Not integrated | 10 new checks |
| sync mutate | Child insert/update/delete | Retained canonical child contracts | Wrong owner/parent/epoch, history | Six schemas, expense literals | Not completed | Retained expense coupling | Retained expense coupling | Retained expense coupling | Old 33/31 reproduced; remaining types unqualified |
| sync mutate | Create/capacity | Catalog-specific sync validation, classification, entitlement, identity/mileage/profile | Garage-create rule substitution | Ownership/mileage/profile | Full capture set unfinished | Unfinished | Unfinished | Unfinished | Capacity projection only; no complete manifest |
| sync clear | Fresh overlapping loops | Bike writes, selected privacy, two ordered loops, receipt, epoch | Cascade, dropped overlap, count dedup | Evidence unlink supported | Separate publication clocks | Earlier entity payload retained | Count includes bike and entity | Intermediate states modeled | 13 new checks |
| raw ride | Existing saved delete | Ride Trash, deletion event, Y/change, receipt | Mileage/history writes, receipt substitution | Deletion event | Separate publication clock | Reduced deletion payload | Official ride separate from Y | Server-time deletion marker | 10 new checks |
| raw ride | Saved restore/duplicate | Distinct prior-state and event rules | Invented inverse mileage/history | Deletion-event removal | Incomplete captures | Model path not independently qualified | Model path not independently qualified | Model path not independently qualified | Retained timing tests only |
| raw ride | No-row/session/SAVE | Source-specific session, audit, ride and mileage paths | Universal Y, fabricated ride row | Audit/official ride | Unfinished | Unfinished where applicable | Unfinished | Unfinished | No complete manifest |
| motorcycle create | Catalog/service/classification | Supported catalog, conditional maintenance, conditional classification/entitlement | Arbitrary history, forged catalog, unrelated classification | Maintenance | Expected service capture | Unfinished | Service key only | Unfinished | 17 catalog,12 service,10 garage checks |
| motorcycle create | Identity/profile/mileage/conflicts | Reservation, ownership, initial mileage, conditional knowledge profile | ID reuse, caller issuance | Ownership/mileage/profile | Expected ledger only | Unfinished | Unfinished | Unfinished | 10 shared generation checks; no full manifest |
| legacy ride create | Payload | Valid prepared JSON, bounds and ordered route | Invalid payloads and mismatched motorcycle | Ride | Prepared-ID provenance unfinished | Retained coupling only | Retained receipt-bearing subset | Retained subset | 27 new payload checks; old 16 reproduced |
| legacy ride create | Receipt-free/replay/rollback | Exact branch-derived physical effects | Current-owner historical replay gates | Branch dependent | Unfinished | Unfinished | Optionality unfinished | Unfinished | Unqualified |

Unknown top-level physical-effect slots reject. Fixed slots replace free-form effect lists in new delete, clear, profile, service and saved-trash contracts. This does not remedy missing callback-wide guards, codecs and branch orchestration.
