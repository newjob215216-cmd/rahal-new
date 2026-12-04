# Source-supported physical effects

Paths are under artifacts/api-server/src unless otherwise stated.

| Source | Established effect | New representation |
|---|---|---|
| routes/garage.ts:321–379 | Supported catalog configuration, matching submitted identity, canonical engine size | catalog.cjs, selected canonical motorcycle columns |
| routes/garage.ts:402–420; lib/maintenanceCommand.ts:69–132 | Optional initial maintenance, rounding, monotonic mileage, owner-recorded evidence, generated maintenance identity | initial-service.cjs, explicit maintenance column set |
| routes/sync.ts:485–504 | Profile mutation plus per-changed-field audit, not generic history | profile.cjs, separate profile/audit slots |
| routes/sync.ts:360–373 | Motorcycle tombstone and Passport/sale/transfer updates; no child cascade | motorcycle-delete.cjs, separate domain/privacy/Y/receipt slots |
| routes/sync.ts:568–598 | Clear selection, privacy unlink, bike and earlier entity loops, receipt, epoch | clear.cjs, ordered selected physical row projections |
| lib/garageAccess.ts:60–101,134–147 | Conditional classification, capacity-path included entitlement insertion | garage.cjs, explicit branch map wrapping retained classification contract |
| lib/privateHistory.ts:5–112 | Prepared ride fields, numeric compatibility, timestamp/coordinate/route bounds | legacy-payload.cjs, standalone payload validator |
| routes/ride.ts:276–376,474–480 | Saved Trash mutation, deletion event, Y and acknowledgement | saved-trash.cjs, coupled selected row projections |
| motorcycleIdentity.ts and UUID/clock writer sites | Server-generation relationships | generated.cjs, expected issuance/use ledger |

## Material distinctions

- Clear publishes the motorcycle payload with its earlier updatedAt, even though the motorcycle row receives now.
- Clear selects entities before publishing bikes. Overlap uses the earlier entity revision/payload for the second change row while retaining the first loop's payload in sync_entities.
- SQL transaction time and application publication time are separate fixture inputs, not forced equal.
- Saved delete's Y deletedAt is server now, not the backdated ride deletion time.
- Null-to-empty profile changes can physically change a profile field without generating a profile audit: the source compares null-normalized strings.
- Included-garage entitlement insertion belongs to capacity checking, not every garage-access call.
- Initial service writes maintenance, not history.

These are source-derived EXPECTED rules. They are not observed execution, callback-wide completeness or native provenance.
