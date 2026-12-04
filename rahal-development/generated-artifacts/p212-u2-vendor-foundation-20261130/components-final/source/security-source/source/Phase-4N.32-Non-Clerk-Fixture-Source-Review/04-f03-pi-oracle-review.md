# F-03 / F-07 — PI and case identity review

## Structural improvements

`plan.cjs:43–71` and `pi-schema.cjs:20–43` validate actors, aliases, receipt prefix, shared owner/receipt, role lists, expected holder/waiters, stage, per-actor outcome enums and nonempty evidence/stop lists. Distinct keys for motorcycle-create and ride-create are preserved. There must be an actual-route waiter.

All ten PI cases share those fields, but no descriptor includes required typed native wait edges, actual returned INSERT rows, actual receipt-read MATCH/MISMATCH results or source-linked authority. Request hashes are arbitrary strings checked for equality/diversity, not derived from request material. Evidence and stop-condition lists accept arbitrary prose.

| Case | Enforced specialization | Remaining oracle gap |
|---|---|---|
| PI-01 | Equal hash variant; holder confirmed COMMIT | No enforced contender no-row/MATCH/no-fresh-suffix result |
| PI-02 | Equal hash; holder confirmed ROLLBACK | No own RETURNING versus peer receipt decision structure |
| PI-03 | Different variant; holder confirmed COMMIT | No required MISMATCH result; hash diversity alone does not relate every waiter to holder |
| PI-04 | Different variant; holder confirmed ROLLBACK | No independent INSERT/R result rules |
| PI-05 | Probe stage | Confirmed COMMIT expectation accepted for probe waiter; no enforced pending/no-O/no-domain condition |
| PI-06 | Final stage | No required granted O evidence or rejection of cached probe outcome |
| PI-07 | Three actors, mixed hashes and equal/different waiter subgroups | No actual independent wait edges or per-waiter resolution evidence |
| PI-08 | Named route waiter, final stage, confirmed COMMIT | Remaining waiters' R and non-placeholder evidence not validated; restricting committer to route also excludes the older legitimate primitive-committer branch |
| PI-09 | Named rollback waiters, expected confirmed rollback, maxRetainedFreshCommits=1 | Declared numeric cap is not checked against actual commit/receipt accounting |
| PI-10 | Named loss actor with UNKNOWN caller | No typed pending-INSERT loss boundary or survivor result evidence |

## R-02 — HIGH: unsupported PROVEN status

`pi-schema.cjs:16–18` accepts PROVEN_FROM_RETAINED_EVIDENCE with `['does-not-exist']`. No file/evidence resolver is called. `plan.cjs:74` forces nativeProofVerified=false, correctly preventing that flag becoming true, but leaves contradictory PROVEN text. This is not an observed native proof or an automatic qualification PASS.

## R-03 — HIGH: incomplete semantic oracle

Confirmed probe COMMIT acceptance and unstructured required result/evidence fields show why field presence is insufficient. A PI-01 waiter also accepts an arbitrary expected terminal outcome without specifying MATCH at all. A caller failure might be legitimate under a separately modeled delivery fault; the defect is that the descriptor does not distinguish such a fault model from the normative case.

## R-04 — HIGH: canonical ID guard bypass

The four literal strings toString, constructor, valueOf and __proto__ are correctly rejected by `Object.hasOwn(pi, s.caseId)`.

However, array `['PI-01']` is coerced to the own key PI-01 by Object.hasOwn and bracket access. Strict-string includes comparisons at `plan.cjs:62–68` do not match it. A different-hash descriptor is accepted as array-valued PI-01. The case boundary is therefore not closed.

The exported `validateDescriptor` additionally accepts an unknown case ID when called directly. Direct `validateRecord` accepts required inherited fields, although ledger structuredClone drops such inheritance before validating. No global prototype pollution was performed or proven.

Safest later remedy: canonical string discriminants at every public validator, closed case-specific oracle schemas, explicit native evidence provenance and cross-checks. Do not call descriptors native evidence or repair anything in this review.
