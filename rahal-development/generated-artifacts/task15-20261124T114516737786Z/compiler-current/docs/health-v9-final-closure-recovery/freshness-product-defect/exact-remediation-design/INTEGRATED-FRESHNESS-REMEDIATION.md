# One proposed sequence

No new persistence model or numerical formula. T is captured once by the server; authorization is current, not frozen to numerical T.

| Step | Transaction / locks / reads | Mutation / terminal / failure |
|---|---|---|
| 1 Establish current authorization/epoch | Owned capture tx, explicit READ COMMITTED, candidate full protection | Access initialization may write owner/classification state; declare these non-Health-output effects. Denial ends without snapshot output |
| 2 Capture immutable C0 | Same tx; full M/H/catalog/ownership/access source set; timestamp profile and origin receipts | Normalize by validation/preservation; copy canonical bytes and numerical input; failure rolls back or UNKNOWN |
| 3 Detached calculation | Capture terminal acknowledged, lease released; no held DB locks | Unchanged 9.0.0 at original T; no snapshot/category mutations |
| 4 Enter persistence boundary | New owned READ COMMITTED tx; acquire complete protection before reads | Acquisition conflict fails under known cleanup or UNKNOWN |
| 5 Reconstruct C* | Full same loader set/context/T, not original snapshot | No output; missing/partial source denies admission |
| 6 Normalize timestamps | Same phase receipt/profile; same origin helper | No source repair or precision truncation |
| 7 Compare C0/C* | Full canonical bytes plus scope/context guards under locks | Mismatch: no lookup/output; controlled rejection if rollback known |
| 8 Revalidate access/epoch | Same protection; latest access clock, exact epoch/start | Denial before output; original T unchanged |
| 9 Snapshot/category lookup | Same tx; canonical format/key/epoch | No legacy key reinterpretation; validate category completeness |
| 10 Winner/arbitration | Same held source protection plus identity arbitration | Unique conflict handled only by approved winner path; no retry |
| 11 Persist snapshot/categories | Same tx, only if no eligible winner | Atomic inserts, original T; no history rewrite |
| 12 COMMIT acknowledgement | Executor retains ownership/terminal authority | COMMIT tag→known committed; lost ACK→UNKNOWN; never infer outcome from HTTP |
| 13 STORED/LIVE_ONLY delivery | After terminal, bound delivery access/expiry guard | Failed delivery does not roll back known commit; no delivery-time authorization substitution |
| 14 UNKNOWN handling | Revoked dispatch; bounded cleanup policy | No fallback lookup/replay or success upgrade; no health DTO |

The C*→persist race is prevented only if **all** consumed sources/predicates remain protected through step 12. Equality alone is insufficient. The residual lock-order/implicit acquisition proof in the lock document is a blocking condition, not omitted from this sequence.
