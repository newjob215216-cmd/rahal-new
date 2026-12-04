# Report 03/06 integration closure

## Implemented semantic relationships

`contracts39/semantic-input.cjs` is independent of application imports.

- Request hashing sorts object keys recursively while preserving array order.
- Ride semantic comparison follows its own fixed field order, one-decimal numeric conversion, duration string, Date normalization, nested key ordering and omitted-field defaults.
- It does not incorrectly unify differently formatted instant strings merely because they represent the same instant. Parser normalization is a separate boundary.
- Additional route-point telemetry participates in semantic comparison.
- Sync mileage allows the source's active-to-finalized transition.
- Legacy duplicate handling suppresses mileage even if a separately evaluated transition would otherwise qualify.

Source anchors: `artifacts/api-server/src/lib/syncPrimitives.ts:5–13`; `artifacts/api-server/src/lib/privateHistory.ts:116–181`; sync route mileage/duplicate branches and garage route `createRideOnce` use inspected during the work.

The semantic numeric helper requires finite inputs; it is not a substitute for the production input validator and does not claim to model arbitrary invalid values passed directly to a hash helper.

## Integration not completed

| Requirement | Result |
|---|---|
| DOMAIN separate from PUBLICATION | Local substitution rejection only; complete callback manifests absent |
| RECEIPT separate from DOMAIN | Local substitution rejection only |
| Y separate from DOMAIN | Local substitution rejection only |
| Parent separate from CHILD ROW | Existing child regressions retained; full child matrices absent |
| IDENTITY/RESERVATION separate from row shapes | Existing expected ledger retained; full coupling absent |
| Full parser/Date/route/default/DB numeric boundary | Not implemented by the semantic comparison helper |
| Child INSERT/UPDATE/DELETE/NO-OP for every type | Not newly completed |
| Wrong parent/owner/epoch/identity/callback attacks for every child branch | Not newly completed |
| Indirect garage changes joined to child receipts | Not newly completed |

Passing canonical or semantic helper checks does not discharge any of these integration obligations.
