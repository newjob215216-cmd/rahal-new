# Attachment lifecycle matrix

Each path has independently executed keys for maintenance `receiptUrl`, part `photoUrl`, and document `storageKey`. ID 07 repeats the three paths as its own obligations.

| State | Trigger | Expected relationship | Forbidden representation |
|---|---|---|---|
| CLAIM_AVAILABLE | Source-compatible selected claim baseline | Owner, motorcycle, path, status, expiry and MIME agree | Another owner/path or expired/consumed row |
| CLAIMED | Selection admitted | The selected identity is tied to this callback plan | Wrong selected/updated claim identity |
| CONSUMED | Conditional update matches | Exact status/timestamp update, preserving other fields | Missing update or invented metadata change |
| APPLIED | Successful callback and EXPECTED confirmed commit | All required callback effects remain present | Receipt or publication standing in for the child |
| FAILED_BEFORE_CONSUMPTION | Failure before consumption | No consumption stage in the trace | Fabricated consumption |
| FAILED_AFTER_CONSUMPTION | Failure after consumption | Prior consumption is retained in the attempted sequence | Erasing the attempted consumption stage |
| ROLLED_BACK | EXPECTED acknowledged rollback | No committed effects | Treating an unproven termination as rollback |

These are EXPECTED qualification states, not observed database events. `CLAIMED` denotes admitted selection, not a new persisted claim status.

Exact lifecycle keys use the path and state, for example:

- `02/attachment/receiptUrl/available`
- `05/attachment/photoUrl/claimed`
- `06/attachment/storageKey/consumed`
- `07/attachment/storageKey/failed-after`

The complete expanded list is in `evidence/coverage-matrix.json`. Each path additionally executes missing, wrong-claim, owner, motorcycle, operation, epoch, duplicate, already-consumed, mismatch, malformed, type, metadata-missing, metadata-invalid and applied controls.

Operation and epoch are callback-context constraints. The upload-claim schema has no operation or epoch column; no such binding was invented.

## Zero affected rows

Source: `artifacts/api-server/src/routes/sync.ts:287–309`.

The conditional consumption UPDATE does **not** check affected-row count. Duplicate/race cases therefore require `NO_MATCH_AT_UPDATE` and no fabricated claim mutation while preserving the successful child/Y/publication/receipt path. They are not automatically rewritten into rollback.

Claim MIME admission requires a nonblank string, not an invented MIME allowlist. Physical metadata constraints come from `lib/db/src/schema/rahal.ts:990–1012`.

**Named attachment suite:** 114 checks / 204 assertions.
