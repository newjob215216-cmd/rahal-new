# Branch and adversarial coverage

`cases.cjs` contains distinct literal cases for each of four operations for each of six types: **24 baseline branch cases**. Expense expectations are not substituted for another type.

For each baseline case, attacks target the actual manifest: wrong branch/callback/operation/identity/owner/ownership epoch/clear epoch/motorcycle, wrong mileage, missing child/receipt/Y/publication/claim receipt, fabricated child/publication/receipt/Y/cursor/clock/owner state, duplicate effects, forbidden effects, native/retained promotion, fake PID/transaction identity and dimension substitution.

Additional controls cover:

- Missing/stale revision, missing/deleted prior Y, wrong/deleted parent and stale clear epoch.
- Insert collision rollback and an unrelated identity that must not create a false collision.
- All three immutable maintenance markers on update and delete.
- Selected root/data/nested evidence denial and preclaim authority categories.
- Conditional classification effects joined to child receipts.
- Default owner-state insertion and optional legacy operation-hash column.
- Seven schedule nullable fields and required-null failures for all six types.
- Restricted-reference delete rollback and empty ORM update rollback.
- Maintenance/part attachment positives, non-reuse, explicit null and missing consumption.
- Attachment-bearing INSERT/UPDATE/DELETE/NO-OP for all three applicable types.
- Missing/blank/nonstring MIME, owner/parent/path mismatch, expiry boundary, consumed status/timestamp, wrong attachment type and missing claim.
- Zero-match consume outcomes for deleted or already-consumed claims; timestamp-only race; fabricated consumption rejection.
- No added MIME allowlist, no invented update-time expiry guard, and numeric text-parameter path matching.
- Reordered keys, JSON formatting, added fields, missing fields, null versus absent, wrong identity type, aliases, meaningful payload changes and integer-like keys.
- Separate payload object identities and preservation of untouched dimensions during attacks.

## Remaining independent coverage

The full required combination matrix is **not finished**:

| ID | Unfinished qualification |
|---|---|
| 01 | Remaining field/default/null combinations and independently established source-error precedence |
| 02 | Evidence/immutable/preclaim precedence combinations and preservation of all retained evidence metadata |
| 03 | Full numeric type/rounding/range vectors and late-error rollback coupling |
| 04 | Full numeric type/rounding/range vectors and late-error rollback coupling |
| 05 | Complete attachment type and source-specific late-failure matrix |
| 06 | Boolean/text parameter vectors and complete attachment type matrix |
| 07 | Object/array parameter claim matching and every applicable late-failure/consumption combination |

These are pure fixture obligations. Neither unavailable native evidence nor the pending merge explains them.
