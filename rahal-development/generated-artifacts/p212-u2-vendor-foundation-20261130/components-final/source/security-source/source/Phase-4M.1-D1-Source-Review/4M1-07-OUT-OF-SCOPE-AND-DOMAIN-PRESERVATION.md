READ-ONLY SOURCE REVIEW · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Out-of-scope search, exact suffix preservation and static review

## Complete-diff scope search

Actual pre/post production diff is limited to private body/prepared-value snapshots, moving stable hashes/keys to route scope, local sync kind representation, five private Symbols, five local transaction closures/exact catches, relocating original O into final, and raw's existing O import.

**PASS — SOURCE-CONFORMANT:** no new Health U/I/D4/H5, schema/migration, wrapper/pool/driver/retry/timeout/reset/recycle/global/shared-writer/generation/tombstone/account restoration/current-owner replay/delivery authorization machinery.

Existing fresh suffix contains old tombstones, Health eligibility denials, authority/access checks, privacy deletion and maintenance/profile/configuration effects. Their occurrence in source or context is not a newly implemented scope violation. An unchanged comment mentioning retries is not an automatic retry loop.

All other tracked source/test/generated/schema/migration/shared paths are unchanged against pre-implementation HEAD; all protected review-baseline paths are checked at exit. No current app/build/test/SQL execution or generated artifact writing.

## Independent exact source comparison

Extracted each actual pre/post domain block from git baseline/current source, compared complete text, hashed it, and parsed its statements. This is stronger than “same-looking” text, but still requires checking surrounding bindings/transaction lifetime.

| Callback | Old lines → current lines (inclusive domain text) | Bytes / statements | Identical domain-text SHA256 |
|---|---|---|---|
| Mutate | 195–516 → 201–522 (closing boundary begins at 522) | 23,291 / 22 | `b08c211289248a5027d734372fc6c235c1fe09499c79ee5185d03d465b88627e` |
| Clear | 546–576 → 568–598 (closing boundary begins at 598) | 3,416 / 11 | `5920a008824c18040745e7d6a8bd308ed5a434d22333dddcdca4c4d72914e1fc` |
| Raw | 151–477 → 155–481 | 19,573 / 11 | `b7d5eb19788df8cf642c7aa62f6dd266c6f5f1d2f857092d0d180b93d5f624eb` |
| Motorcycle | 314–424 → 316–426 | 6,980 / 18 | `a13c366d894e5ecb613e10309b1cd97ac68a385e944700188dd714a7c5c00928` |
| Actual legacy | 889–925 → 904–940 | 2,713 / 9 | `f0399da34ec8402a38adee0d9b8b2821cb527a2fee360c04edce21e920444815` |

Source slices begin at existing anchors and end before callback closing text. Boundary line numbers can include leading whitespace of the following closing line; no closing statement is included in the hash.

**PASS — SOURCE-CONFORMANT exact preservation:** statement order, SQL predicates, conditions, generated values, side effects and returns in the compared blocks are byte-identical.

## Surrounding semantic checks

* Mutate ownerState/lockedOwner come from the same original O initializer/lookup/read, now final-only (`routes/sync.ts:154–160`). Epoch/revision/Y bindings remain; replay returns before uninitialized probe-only variables can be used.
* Clear lockedOwner comes from original O before final I (`sync.ts:559–563`); same next-epoch math/filter predicates and one owner update stay in suffix.
* Raw now/session/target/SAVE facts remain inside fresh suffix (`ride.ts:155–481`); no live result is cached across the release interval.
* Motorcycle original UUID/service/profile/configuration paths are not executed in NEW probe (`garage.ts:314–426`); no-opId still uses one transaction, with no I.
* Legacy prepared value remains a Date-preserving private copy (`garage.ts:870,881–888`); no new UUID/date normalization between stages. Existing createRideOnce/hash/mileage/Y logic stays in same final tx.
* Stored response/domain operations use original tx; HTTP wrappers/catches stay outside awaited DB completion. Final replay/mismatch skips the entire domain block.

**PASS — SOURCE-CONFORMANT:** permitted transaction-order changes do not secretly refactor fresh domain semantics. Native lock/arbitration/atomicity remains OPEN.

## Static type/syntax analysis actually executed

Executed an inline Node **source-analysis-only** script using installed TypeScript **5.9.3**, fs/child_process git reads and crypto SHA256:

1. Read actual baseline text via `git show 62e570…:<route>` and current text via fs.
2. Extracted/compared/hashed all five domain blocks and parsed their statement lists.
3. Parsed the three complete TypeScript files; found **0 syntax diagnostics**.
4. Walked each runTransaction declaration; verified its expression calls `t.db.transaction` and that all five tx callbacks have **0 direct req-property reads**.

No production module imported/executed, no helpers/calculator invoked, no emitted JS/build info/test/harness/DB code. Manual source inspection checked all five awaited entry/final calls, awaited claims/O/response/domain operations, private throws, exact error guards and outer mappings.

**PASS — SOURCE-CONFORMANT syntax/promise handling.** No missed final await, nested transaction/savepoint, public marker, broad catch continuation or impossible fall-through found. ReceiptId-present/hash-absent is structurally unreachable under unchanged successful SHA256 digest.

Full API typecheck is **NOT REQUIRED / not rerun** in this read-only review: identical route hashes preserve the previous compiler observation. Phase 4M's recorded 99 baseline/current diagnostics are not a new execution or claim of global type cleanliness here. `any` bindings are not runtime evidence.

## Installed-source integrity, entry = exit

Five separately hashed files under `.pnpm`; exact package paths appear in report 04:

| File | SHA256 |
|---|---|
| Drizzle node-postgres/session.js | `cfcc5e8c5a4a8c02603905e8fad619981af13a42e3221b58e2878be0a4058855` |
| Drizzle pg-core/session.js | `57c3a206e679148757e97b2d41159091b4644e5c1aafdb7c01148fa4ce3b7d17` |
| pg@8.22.0 lib/client.js | `86cda0e1fda47e03d27dde65f10c7b9d597f7411f77ed853c8d27d5f150978a2` |
| pg@8.22.0 lib/connection.js | `5c17c585f307518f8369d6162d138c58eef1309128ad2fae2d6b315c8000234e` |
| pg-pool@3.14.0 index.js | `6f304776edaabde2954cbf8c4366fa6d9512bfba0e408e78cc56b3c46c69d058` |

No installed package/source edit or install performed. Installed source mechanics remain separate from actual deployed/native behavior.
