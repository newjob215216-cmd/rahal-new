# Attachment lifecycle matrix

No new attachment lifecycle vectors were completed in this phase.

| Path | Required new coverage | Status |
|---|---|---|
| Maintenance receipt | Full claim identity/context/type/metadata and lifecycle matrix | BLOCKED — FIXTURE DEFECT |
| Part photo | Full claim identity/context/type/metadata and lifecycle matrix | BLOCKED — FIXTURE DEFECT |
| Document storage | Full claim identity/context/type/metadata and lifecycle matrix | BLOCKED — FIXTURE DEFECT |

The retained suite still checks existing claim consumption relationships and zero-match outcomes. It does not establish the new requested separation of CLAIMED, CONSUMED, APPLIED, FAILED_AFTER_CONSUMPTION and ROLLED_BACK.

Preserved source finding: `artifacts/api-server/src/routes/sync.ts:287–309` performs conditional claim consumption without checking affected-row count. No new rollback or affected-row assertion was invented.

The ID 07 separation tests reuse the document-insert fixture to test independent evidence dimensions only. They are **not** counted as new attachment lifecycle vectors.
