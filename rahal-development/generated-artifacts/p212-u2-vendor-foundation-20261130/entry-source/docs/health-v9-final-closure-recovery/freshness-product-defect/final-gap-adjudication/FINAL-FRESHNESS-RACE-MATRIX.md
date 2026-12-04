# Cross-gap final race

No test execution. This table evaluates the current proposed design against active source; it does not repeat the full prior attack inventory.

Required sequence:

```text
immutable admitted C0 at fixed T
→ detached unchanged calculation
→ fully protected fresh C*
→ exact canonical equality
→ current authorization/epoch validation under retained protection
→ snapshot lookup → category lookup
→ snapshot/category persistence
→ acknowledged COMMIT
```

The active route instead calculates outside transaction, checks access/epoch, looks up/inserts and delegates COMMIT. It has no C*. An earlier authorization check during capture does not replace the final one. Equality and access must both precede output, with no protection release between them.

| Attack | Active behavior | Current proposed design disposition |
|---|---|---|
| 1 Mileage change | Can calculate old mileage then store after change | Remains vulnerable until complete root protection and exact current reconstruction integrated; intended detection before persistence |
| 2 Maintenance change | Old anchor/summary/evidence can persist | Remains open: all-row aggregates plus existing-child and phantom protection |
| 3 Evidence change | Verification/date/provenance change not rechecked | Remains open: OCR and maintenance writers inside scope; timestamp admission must match producer |
| 4 History change | Old active composition not rechecked | Remains open: corrections/tombstones and anti-join insert predicates |
| 5 Applicability/configuration | Old selected facts/configuration may persist | Remains open: configuration plus complete catalog predicate protection |
| 6 Ownership epoch | Final differing epoch returns null/404 | Active detects ordinary changed epoch before write; proposed guarantee still depends on full protection through terminal |
| 7 Access loss | Garage error/null or current access check; later expiry possible | Detects some loss before write, not all expiry/delivery schedules; remains open |
| 8 A→B | Owner/access/epoch check generally rejects changed owner | Controlled denial where observed; no universal terminal/lock proof |
| 9 A→B→A | New epoch differs even if owner returns | Epoch check detects changed epoch; preserve it, never owner-only comparison |
| 10 Writer after C* acquisition | No active C* exists | Retained native locks would prevent covered ordinary DML; unresolved order/implicit locks make conclusion conditional |
| 11 Implicit FK/index acquisition | Can wait/fail beyond explicit locks | Remains open; not closed by NOWAIT on selected row queries |
| 12 Unique arbitration | ON CONFLICT, then winner lookup without equality | Remains open; comparison must precede both winner paths; error not a fallback |
| 13 REINDEX | No Health-local bounded phase | Remains open; intended controlled failure with known rollback, otherwise UNKNOWN; no universal maintenance fence |
| 14 Connection failure | Generic error/no response; cleanup wrapper limitations | Remains open; intended known terminal retained or UNKNOWN, no retry |
| 15 COMMIT ACK loss | Rollback attempted; 503/no response possible even if committed | Remains open; requires UNKNOWN rather than inferred no writes or success |

The graph in `FINAL-WRITER-LOCK-COVERAGE.md` and timestamp ledger supply specific residuals. None is closed merely because a second read is specified. Correctness is not achieved by rejecting all valid requests either: unchanged input, revision-only changes, valid same-T reuse and approved older-instant LIVE_ONLY must retain their settled semantics.

Calculation correctness, source freshness, normal writer concurrency, maintenance, provider autonomy and terminal authority remain separate claims. Uncontrolled privileged SQL/provider mutation is outside the application guarantee; that limitation does not justify omitting known application writers.
