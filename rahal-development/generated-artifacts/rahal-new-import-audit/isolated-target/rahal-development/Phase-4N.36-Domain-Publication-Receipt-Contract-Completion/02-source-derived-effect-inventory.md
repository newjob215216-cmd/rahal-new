# Source-derived effect inventory

Source paths below are relative to `artifacts/api-server/src/`.

## Corrections to the previous inventory

1. `routes/sync.ts:360–373` motorcycle delete writes the motorcycle tombstone and Passport/sale/transfer changes. It does **not** call `deleteMotorcycleChildrenWithTombstones`. The existence of that helper in `lib/syncPrimitives.ts` is not evidence of this callback invoking it. The old cascade/history-tombstone inventory item is withdrawn for this route; the retained report itself is not edited.
2. `lib/garageAccess.ts:60–101` reconciliation can assign null garage classifications and promote subscription-only motorcycles. Calls through sync mutate, motorcycle capacity checking and legacy ride access checking can therefore have indirect motorcycle writes. Raw ride and sync clear do not use that reconciliation path.
3. `routes/sync.ts:335–339` child sync-entity conflict update does not set clearEpoch; existing rows retain it. Insertion uses current owner clearEpoch.
4. `lib/syncPrimitives.ts:40–65` helper publication *does* update clearEpoch. Legacy creation invokes that helper without clearEpoch, so its default zero is material.
5. `routes/ride.ts:442–480` SAVE itself has no `recordSyncChange` call. Domain SAVE must not manufacture Y publications.
6. `lib/garageAccess.ts:134–147,173 onward` capacity checking also attempts an owner-keyed included-garage entitlement insert. That indirect write must be integrated for motorcycle creation and sync creation; it is not covered merely by classification effects.

## Inventory and dispositions

| Callback/effect | Evidence | New disposition |
|---|---|---|
| Sync child non-ride insert/update/delete and Y/receipt | sync.ts:205–343 | New bounded canonical child model; expense insertion independently tested; other schemas/branches not fully qualified |
| Attachment claim consumption | sync.ts:290–308 | Model includes required claim update; independent branch matrix missing |
| Sync history insert rejection | sync.ts:219 | Unknown child type rejects; explicit negative |
| Sync ride dedup/finalization/mileage | sync.ts:229–288,325–333 | Not added to new child model |
| Sync motorcycle profile/create/delete | sync.ts:344–523 | Prior row recipes retained; only logical profile roles added |
| Garage classification writes | garageAccess.ts:60–101 | Separate expected-write model and literal promotion/order controls |
| Clear SQL NULL/subscription selection | sync.ts:568–572 | New closed selector and independent controls |
| Clear privacy and tombstones | sync.ts:574–595 | Previous strict privacy projections retained; new role inventory only |
| Saved ride delete/restore | ride.ts:276–366 | Separate operations with deletion-event and time-window relationships |
| No-row DELETE_SAVED | ride.ts:194–275 | Role inventory only, no complete row bundle |
| Other raw session commands and SAVE | ride.ts:377–471,502–519 | Previous recipes retained; SAVE and session roles added, not complete branch qualification |
| Motorcycle public ID reservation | motorcycleIdentity.ts:29–78 | Bounded attempt/result relationship model; successful supplied-ID case tested |
| Motorcycle catalog/mileage/service/profile/Y/receipt | garage.ts:286–437 | Previous projections retained; new role inventory only |
| Legacy ride/domain/mileage/Y/receipt | garage.ts:865–950; privateHistory.ts:115–180 | New coupled model for receipt-bearing insert/duplicate with canonical ride fields |
| Historical replay | phase-4j source reconstruction; route claim/read branches | Role inventory preserves receipt-only replay; no current-owner replay gate added |

## Distinct resources

Initial service is maintenance, not arbitrary history. Raw discard audit is audit, not motorcycle history. Profile-change audit, sync entity, append-only sync change and receipt remain separate roles. Health writes are forbidden throughout.

Expected ownershipEpoch is qualification scope metadata, not an invented column on rides or receipts and not a new production authorization condition.
