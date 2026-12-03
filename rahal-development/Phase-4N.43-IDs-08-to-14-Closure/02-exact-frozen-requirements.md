# Exact frozen requirements

Source: `Phase-4N.38-Callback-Manifest-and-Branch-Closure/01-frozen-remaining-gap-inventory.md`. Requirement text below is reproduced without reinterpretation.

| ID | Frozen branch | Exact remaining closure requirement |
|---|---|---|
| 08 | Ride insert/update/delete/finalization | Dedicated complete ride branch manifests, finalized-mileage eligibility, conditional motorcycle Y, child Y/receipt and no duplicate mileage. |
| 09 | State-API exclusion | Independently qualify rejection of a competing legacy official ride stream with the same stable clientRideId and no committed competing write. |
| 10 | Semantic duplicate | Exact existing-ride response/revision relationship, semantic mismatch rejection, and no new ride/Y/mileage on duplicate. Include the source numeric/date comparison, not direct equality. |
| 11 | Catalog create / mileage absent versus present | Full sync-specific supported catalog and identity checks, reservation/ownership/bike/mileage/profile/Y/receipt coupling and conflicts; distinguish UNKNOWN from INITIAL_OWNER_REPORTED. Do not substitute garage-create rules. |
| 12 | Profile changes | Join physical profile, per-field generated audit, Y and receipt into the full callback. Preserve null-to-empty no-audit behavior and keep audit distinct from history. |
| 13 | Motorcycle delete | Complete callback around selected tombstone/privacy/Y/receipt projection, including absent-bike behavior and generated clocks. Preserve no child cascade and no component-evidence unlink. |
| 14 | Classification/capacity | Derive conditional classification and create-only capacity entitlement effects from actual baselines and join them to child/profile/delete/create paths. Existing entitlement is a no-insert branch; not every access mutates classification. |

The frozen inventory's authority remains Phase 4N.37 reports 03–06. New obligations are independently registered in `contracts43/requirements.cjs`; no ID is closed by the Phase 4N.42 result or by test count alone.
