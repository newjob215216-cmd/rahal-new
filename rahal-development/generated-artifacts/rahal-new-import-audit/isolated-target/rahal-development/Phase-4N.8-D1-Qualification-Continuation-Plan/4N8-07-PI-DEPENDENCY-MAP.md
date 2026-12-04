READ-ONLY CONTINUATION PLAN · NO EXECUTION · NO ACTIVATION

# PI prerequisite and dependency map

No PI runs are authorized here. Every row remains BLOCKED.

Exact schedule authority: `Phase-4K.1-D1-Contract-Correction/4K1-03-PENDING-INSERT-ARBITRATION.md:28–37`; retained native status: `Phase-4N-D1-Native-Qualification/4N-05-PI-01-PI-10.md`. PI identifiers are not redefined.

## Common prerequisites P

K-POOL exact-model PASS is retained. Additional P: separately documented execution authorization; valid executor safety gate including adjudicated residual blockers (not silent waiver); approved full private fixture; native uniqueness/FK/isolation; exact ID/hash/result decoding; backend/lease association; independent granted/waiting lock evidence and deterministic controller barriers; no retry/timer; complete runner/teardown.

Report 06 and PI qualification interleave: full J completion is **not** a prerequisite for starting every PI, since its concurrency proof includes PI. Require working actual callback fixtures and ordinary controls first; complete J only after relevant PI evidence. This avoids a circular gate.

| PI | Exact schedule / additional prerequisite | Native fixture and expected evidence | Dependency / independence / extra scope |
|---|---|---|---|
| 01 | Holder uncommitted same k/h, waiter pending, holder COMMIT | Separate native sessions; genuine wait edge; committed authoritative response; waiter no INSERT row then matching R, no fresh suffix | P; no prior PI logically required; independently executable. Primitive holder needs explicit scope if real final cannot supply schedule |
| 02 | Same k/h, holder ROLLBACK | Genuine rollback/I; waiter's own INSERT/R determines NEW, not holder rollback alone; probe must itself abort, final may run suffix | P; independent of 01; same holder-scope decision |
| 03 | Same k, different h, holder COMMIT | Pending arbitration then no returned row; authoritative h′ mismatch, original error/no domain | P; independent of 01/02; different hash does not avoid unique wait |
| 04 | Different-h holder ROLLBACK | Own returned row or authoritative intervening peer result; aborted h′ never permanent mismatch authority | P; independently executable; same fixture scope |
| 05 | Probe INSERT pending | Apply 01–04 plus multiwaiter/loss variants to each actual probe; no O/domain/newness before result; NEW rollback releases provisional claim | P and validated base oracle; cross-covers 01–04/07–10, not a separate dependency cycle. Stage cell executable independently with its actors |
| 06 | Final INSERT pending after O | Granted O and actual final wait; independent fresh INSERT result; discarded probe evidence cannot decide final | P, ordinary probe/final control; no prior PI logically required. Reachable probe holder or explicitly approved primitive fixture; never manufacture two O-owning same-owner finals |
| 07 | Multiple same-k waiters, equal/different h | Per-waiter PID/wait/result/response and eventual disposition; no fairness/fixed winner assertion; uniqueness and at most one retained fresh effect | P; single-waiter oracle should be established first, not a logical dependency on a particular run. Independent seeded campaign possible |
| 08 | One waiter inserts/COMMITs while another waits | Committing actor is valid final/domain transaction or approved primitive, never NEW probe; later waiter MATCH/MISMATCH, no second suffix | P + multiwaiter bookkeeping; recommended after 07, independently reproducible. Additional primitive scope if route schedule unavailable |
| 09 | One waiter inserts/ROLLBACKs with others pending | Actual each-waiter insertion/rollback chain; no winner inferred from predecessor; later commit changes successors to MATCH/MISMATCH | P + multiwaiter bookkeeping; recommended after 07; independently reproducible, no fairness guarantee |
| 10 | Pending INSERT followed by holder or waiter loss/ambiguity | Authorized loss mechanism from report 04, wait edge at fault, query settlement/UNKNOWN, no final/retry, full old-client/non-reuse proof; survivors use own results | P plus qualified loss/accounting mode; independent of other PI executions but cannot precede that gate; both probe/final and actor variants |

“Independent” means no retained results/data from another PI are required; it never bypasses P. Every primitive-vs-real-route distinction must survive into the result, not disappear in a combined PASS count.

## Adversarial requirements per cell

01/03/08: retained commit and waiter conflict/no-row evidence prevent false NEW from response content. 02/04/09: each returned insertion row prevents “peer rolled back, therefore I won.” 05: no provisional placeholder commit or O-before-result. 06: independently granted O prevents a simulated impossible schedule. 07: all waiter identities/results prevent one healthy winner hiding unsafe losers. 10: old-session/accounting and terminal outcome prevent HTTP failure or a successful survivor masking leaked ownership.

All cells require genuine native wait/lock observations, not concurrent HTTP starts as a substitute. Capture original request errors, not repaired rows. Do not silently retry a blocked schedule, change the fault model, alter timestamps to imply ordering, add a timeout or start a second domain attempt.
