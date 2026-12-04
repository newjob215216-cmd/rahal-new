# D4 attacks

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Classifications describe candidate claims, not executed results. SAFE SOURCE-LEVEL is conditional on the expressly stated scoped locks; it is never runtime PASS.

| Attack | Classification and reason |
|---|---|
| 1 Owner absent | SAFE SOURCE-LEVEL for reject-on-missing-O, not U/O equivalence |
| 2 Owner existing | SOURCE-ONLY UNRESOLVED for complete frame; O protects only its participants |
| 3 New motorcycle | SAFE SOURCE-LEVEL against source O-first creation after O acquired; raw compatibility cycles remain separate |
| 4 All-owner classification | SOURCE-ONLY UNRESOLVED until every mutating helper caller's retained O proven |
| 5 Billing insertion | SAFE SOURCE-LEVEL for cited billing O-first transactions; not a U FK-based fence |
| 6 Access reconciliation | SOURCE-ONLY UNRESOLVED if helper bootstraps entitlement or mutates outside retained O |
| 7 A→B transfer | SAFE SOURCE-LEVEL while relevant owner O is held; final epoch validation required |
| 8 B→A transfer | SAFE SOURCE-LEVEL via complete sorted O set |
| 9 A→B→A | PROVES DESIGN DEFECT in owner-ID-only comparison; epoch guard mandatory |
| 10 Account deletion | SAFE SOURCE-LEVEL for existing-O holder versus cited O-first deletion |
| 11 Maintenance mutation | SAFE SOURCE-LEVEL for O-first issuer plus protected complete target rows |
| 12 History correction | SAFE SOURCE-LEVEL only with original/correction membership protected, not displayed window alone |
| 13 Catalog new matching fact | PROVES DESIGN DEFECT in O/existing-row-only or equality-only protection: absent match inserted after C* |
| 14 Catalog retirement/change | SOURCE-ONLY UNRESOLVED for full predicate; individual existing locked row alone is insufficient proof |
| 15 Owner creation after capture | SAFE SOURCE-LEVEL rejection when capture found missing O; no capture success synthesized |
| 16 Owner deletion after capture | SAFE SOURCE-LEVEL final missing-state rejection, or blocked while final O held; no reuse based on U ID |
| 17 U FK insertion without explicit U lock | PROVES DESIGN DEFECT in assumption “no explicit U means no U dependency”; initializer/output dependencies must be traced |
| 18 O initialization race | SOURCE-ONLY UNRESOLVED for B; A avoids initialization and rejects absence |
| 19 Missing-O Health | SAFE SOURCE-LEVEL proposed rejection without retry/bootstrap; availability change explicit, not implemented |
| 20 Output after C* mismatch | PROVES DESIGN DEFECT if allowed; reject before output lookup/write |

Arbitrary DBA/provider SQL is OUTSIDE CONTRACT. Mounted admin catalog and source importers are not arbitrary DBA activity and remain in the proof.

C* detects changes already committed and visible to its complete collection. It cannot detect a future commit between comparison and output. No collection is presumed coherent merely because it reads every field sequentially.
