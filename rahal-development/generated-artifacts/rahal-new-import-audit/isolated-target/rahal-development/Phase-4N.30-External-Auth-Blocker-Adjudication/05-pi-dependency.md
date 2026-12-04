# PI-01–PI-10 — preparation is not readiness

For **each** row, descriptor/schema preparation and pure oracle validation can be prepared without Clerk. Neither is executed here. Real route participants require genuine authenticated traversal of the unchanged production stack. Native primitive participants need not authenticate through Clerk, but require separately authorized native execution and cannot replace the real-route participant.

| Case | Descriptor/schema obligation | Pure oracle obligation | Deferred runtime evidence |
|---|---|---|---|
| PI-01 | Matching holder/contender hashes and exact shared key | Committed holder, contender no INSERT row, authoritative MATCH R | Actual pending unique wait, holder COMMIT and contender route replay |
| PI-02 | Matching rollback holder and competing actors | Rollback alone is not NEW; contender own RETURNING or peer R decides | Native rollback, wait resolution and route outcome |
| PI-03 | Different hashes with designated committing holder | Authoritative MISMATCH, original error, no fresh suffix | Native holder COMMIT plus route conflict |
| PI-04 | Different-hash rollback holder | Aborted hash proves no mismatch; own INSERT/R decides | Native rollback and independent contender decision |
| PI-05 | Probe-stage pending INSERT and correlation | No O/domain/response while pending; NEW needs completed rollback/disposition | Actual probe wait, ordering and disposition |
| PI-06 | Granted O followed by final-stage pending I | Final decision uses fresh INSERT/R, never cached probe | Native granted lock, final wait and actual route continuation |
| PI-07 | At least three actors with equal/different subgroups | Independent outcomes; no fairness or predetermined winner | Native concurrent wait graph and per-route outcomes |
| PI-08 | Legitimate committing waiter, survivors and roles | One retained fresh commit; survivors MATCH/MISMATCH; no probe placeholder | Native waiter commit and survivor observations |
| PI-09 | Rollback chain and independent claimants | Sequential NEW claims allowed, at most one retained fresh commit | Actual wait/rollback chain and final retained rows |
| PI-10 | Named loss actor at pending INSERT and survivors | Affected caller terminal UNKNOWN; survivors decide independently | Native command/connection boundary, backend/client disposition, route effects |

Source: current `plan.cjs:11–21,42–79` and Phase 25 report 06. Present descriptors do not validate all these obligations; no correction is claimed.

Each row has five distinct layers: (1) descriptor preparation possible, (2) pure model checks possible later, (3) real route execution blocked by Clerk, (4) native DB qualification not authorized, (5) authenticated traversal blocked. This includes cases with a direct native holder: lack of a Clerk requirement for that holder does not authorize its execution.

No PI case is READY based on compilation, descriptor validation, synthetic event acceptance or native primitive design. Every case remains unqualified with F-01 open, F-02–F-07 uncorrected and RELEASE/F2 unresolved.
