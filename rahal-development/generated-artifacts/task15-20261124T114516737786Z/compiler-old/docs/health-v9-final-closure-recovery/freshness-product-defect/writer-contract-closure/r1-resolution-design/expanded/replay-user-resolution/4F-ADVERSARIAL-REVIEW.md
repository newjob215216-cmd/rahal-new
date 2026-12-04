# 4F — Required adversarial schedules

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Source citations and candidate definitions are in the seven companion documents. These classifications concern the precise schedule, not a runtime campaign. R-C/E plus L is evaluated, not approved.

| # | Attack | Classification and reason |
|---|---|---|
| 1 | Pending I insertion + replay | **SEMANTIC INCOMPATIBILITY** for A/B absent-read inference; C/E waits outcome but later release interval remains |
| 2 | Committed I + deleting owner | **SOURCE-ONLY UNRESOLVED** replay contract relative to deletion; I depends on U, not O |
| 3 | Deleting I + replay | **SEMANTIC INCOMPATIBILITY** A returns old while current claim waits; C/E retains old-hit arbitration |
| 4 | Redacting I + replay | **SEMANTIC INCOMPATIBILITY** B adds locking; A changes read point; C/E preserves old-hit protocol, not delivery-time state |
| 5 | Late I commit after miss | **SEMANTIC INCOMPATIBILITY** O may fail before available replay/mismatch, including C/E release interval |
| 6 | Same ID/different body | **SOURCE-ONLY UNRESOLVED** late mismatch versus parent failure precedence; no rehash allowed |
| 7 | Duplicate fresh request | Double domain execution **NOT REACHABLE** if final I/domain/response remains atomic and claim is mandatory; race timing still unresolved |
| 8 | Username reciprocal exchange | **SOURCE-ONLY UNRESOLVED** concrete R4-UN index-wait schedule; no candidate closes it |
| 9 | Email reciprocal exchange | **SOURCE-ONLY UNRESOLVED** R4-UE conditional on trusted inputs; provider exclusion unproved |
| 10 | Username + delete | **SOURCE-ONLY UNRESOLVED** full cross-account graph; own-U pair alone not evidence of cycle |
| 11 | Email + delete | **PROVES DESIGN DEFECT** in original R3; L still needs lifecycle semantics |
| 12 | Bootstrap + delete | **SEMANTIC INCOMPATIBILITY** L loses existing parent or initial INSERT recreates after deletion |
| 13 | Bootstrap + existing O | Specific old U→O edge **NOT REACHABLE** on L existing branch; other UN/UE dependencies survive |
| 14 | Bootstrap + missing U | Atomic new U/O supported, but **SOURCE-ONLY UNRESOLVED** distinguishing legitimate creation from overlap resurrection |
| 15 | Concurrent second bootstrap | **SOURCE-ONLY UNRESOLVED** PK winner known, lifetime after conflict not leased |
| 16 | Bootstrap + transfer | **PROVES DESIGN DEFECT** if U-first generic coordination is added: N1 against transfer UF; L keeps sorted owners |
| 17 | Bootstrap + receipt claim | **PROVES DESIGN DEFECT** in parent-first alternative via O→UF versus U→O |
| 18 | Transfer + old-owner replay | **SEMANTIC INCOMPATIBILITY** if maintenance/legacy/current checks bypassed; original early raw replay not fresh authority |
| 19 | A→B→A old I | **SOURCE-ONLY UNRESOLVED** candidate replay timing against cleanup; retained A receipt is reachable again and has no epoch suffix. A matching replay must not reapply the domain action |
| 20 | Mixed old/new build | **PROVES DESIGN DEFECT** old garage I→O versus new raw O→same I; complete callback coverage required |
| 21 | Uncharacterized enabled issuer | **SOURCE-ONLY UNRESOLVED**, would force BLOCKED if found; none specifically identified by current searches |
| 22 | Cross-owner I redaction | **SEMANTIC INCOMPATIBILITY** if candidate adds owner filter or omits shared responses; current worker updates every matching receipt |
| 23 | Keep fresh probe I while acquiring O | **PROVES DESIGN DEFECT** restores R1/R2 |
| 24 | Reject occupied name before update | **SEMANTIC INCOMPATIBILITY** can reject a key whose holder would release before original unique check |
| 25 | Provider/DBA arbitrary DML | **OUTSIDE CONTRACT**, not a reason to exclude app admin/provisioning |

No “PostgreSQL rejects one” argument resolves the wait graph. No “new row inserted” argument proves that deletion-overlap resurrection did not occur. No “same final payload” argument establishes unchanged denial/availability order.

Decision B follows from concrete bounded gaps, not from the prohibition on runtime qualification.
