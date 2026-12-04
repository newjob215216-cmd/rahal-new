# Late-failure matrix

The following six scenarios execute for all three attachment paths, including separate ID 07 obligations: **36 checks / 72 assertions**.

| Executable suffix | Failure site | Attempted effects before failure | Final EXPECTED state |
|---|---|---|---|
| not-consumed-failure | Before consumption | Selection only | ROLLED_BACK only with confirmed rollback |
| consumed-failure | Y write | Consumption and successful domain write | ROLLED_BACK only with confirmed rollback |
| domain-success-later-failure | Final receipt write | Consumption, domain, Y, publication | ROLLED_BACK only with confirmed rollback |
| domain-failure | Domain write | Consumption | ROLLED_BACK only with confirmed rollback |
| success | None | Consumption, domain, Y, publication, receipt | APPLIED with confirmed commit |
| termination-unproven | Publication write | Consumption, domain, Y | UNPROVEN; effects are unknown, not an empty committed-effects list |

Example exact references: `02/late/receiptUrl/domain-failure`, `05/late/photoUrl/domain-success-later-failure`, `07/late/storageKey/termination-unproven`.

Each positive final state is paired with a fabricated opposite final state, which the actual extended manifest rejects.

## Source basis and evidence limits

The callback's ordering is in `artifacts/api-server/src/routes/sync.ts:287–342`. The transaction executor awaits the callback and chooses rollback for callback rejection or commit for return. It recognizes confirmed termination only after command acknowledgement, expected transaction status and liveness checks: `lib/db/src/transactionDisposition.ts:135–175`.

The fixture does not run or modify that executor. Its termination input is explicitly **EXPECTED/unobserved**. A successful callback plan is not represented as a committed write when a later statement fails. The plan is checked by the retained manifest; the staged envelope checks the attempted sequence and final-state relationship.

No automatic compensation, retry, recovery or affected-row assertion was added. Unproven termination stays unproven. No native rollback or native transaction identity is established by these tests.
