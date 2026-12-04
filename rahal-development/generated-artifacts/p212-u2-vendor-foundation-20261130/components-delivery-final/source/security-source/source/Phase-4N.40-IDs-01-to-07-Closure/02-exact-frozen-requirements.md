# Exact frozen requirements

Quoted from the unchanged frozen inventory, lines 19–25:

| ID | Frozen branch | Exact remaining closure requirement |
|---|---|---|
| 01 | Schedule insert/update/delete/null | Complete field/default/null variants and independent insert, existing update, delete and absent-row no-op bundles, with exact Y and receipt. |
| 02 | Maintenance insert/update/delete/evidence | Complete positive legacy maintenance branches and evidence-authority denial; retain rejection of all three immutable markers. Include attachment-bearing paths through 07 and exact Y/receipt. |
| 03 | Fuel insert/update/delete | Independent full physical positives and negatives, existing-row revision handling, absent-row delete/no-op and rollback through the child manifest. |
| 04 | Expense insert/update/delete | Preserve retained literal positives; qualify absent delete/no-op, collision rollback and full callback integration rather than treating expense as proof for other children. |
| 05 | Part insert/update/delete/attachment | Independent full row-operation bundles, conditional photo attachment claim and consumption, non-reuse, no-op and rollback. |
| 06 | Document insert/update/delete/attachment | Independent full row-operation bundles, authority guards, storage attachment consumption, no-op and rollback. |
| 07 | Attachment MIME/expiry/consumption race | Complete type/MIME, omitted/null attachment, expiry, consumed-claim and conditional-update race matrix; couple claim effects to the applicable child and receipt, with no fabricated success. |

The inventory's lines 110–114 additionally require closed physical manifests, independent child bundles, absent deletes, collision rollback, indirect garage/receipt integration, independent expectations and source-derived hashes. These requirements were not waived.

No contradiction authorizing inventory changes was established. No item was renumbered, merged or removed.

Ride semantic equality and finalized-ride mileage decisions are **not applicable to these seven requirements**, because the six selected types are schedules, maintenance records, fuel logs, expenses, parts and documents. This is a subrequirement assessment, not a `NOT APPLICABLE` disposition for any numbered ID. Source: `routes/sync.ts:204–215,324–336`, relative to `artifacts/api-server/src/`.
