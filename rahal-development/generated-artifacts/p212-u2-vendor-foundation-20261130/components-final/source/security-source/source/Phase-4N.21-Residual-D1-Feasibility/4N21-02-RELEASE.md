# RELEASE feasibility

**Positive closure classification: NOT CURRENTLY FEASIBLE under the retained exact fault/boundary.**

IC-04/05 require one release attempt and separate outcome/disposition; IC-09 forbids treating DISPOSITION_UNCONFIRMED as acceptable qualification. K1-02 H/I require actual accounting, not inferred cleanup.

| Question | Evidence-supported answer |
|---|---|
| A. Ownership | Prove exact lease ended in legitimate reusable pool ownership or positively established non-reuse/disposition. A release event is insufficient |
| B. Pool | Correlate client/lease, total/idle/waiting, checkout/checkin/removal. No unresolved original may be checked out again; no hidden stranded ownership may be called completed cleanup |
| C. Backend | For safe return: known clean terminal state and usable independent next lease. For removal: original absence/termination and old work/locks accounted before teardown |
| D. Return or destruction? | Either as selected by the contract: clean proof ordinarily permits clean release; unsafe proof requires destructive release. A thrown release permits neither to be assumed |
| E. Can existing exception fixture prove successful handoff? | Not for its exact synchronous pre-handoff throw with unchanged installed pool/executor. It correctly proves interruption/UNKNOWN |
| F. Observability sufficient? | Yes to establish the present gap: one throw, no idle member/removal, backend alive. No to invent successful ownership transition or universally prove future behavior |
| G. Smallest fixture-only evidence boundary | Passive before/after correlation of the same public release, pool ledger/remove events and independent original backend. That boundary already exists. There is no demonstrated additional passive witness that could make this interrupted transition complete |
| H. BLOCKED versus FAIL | Missing legitimate observation/capability or unsupported fault boundary is BLOCKED; the observed supported unresolved terminal is UNKNOWN. Unsafe reuse, swallowed exception or false cleanup success would be FAIL if actually observed |

R1: client 1/lease 1/PID 7630, ROLLBACK_CONFIRMED, DISPOSITION_UNCONFIRMED; pool total1/idle0/waiting0; original backend idle with no active transaction; no removal or second checkout.

The causal limitation is not merely sparse logs. pg-pool emits public release before its removal/idle-enqueue branch. The subscriber throws there. The executor sets its attempt latch before calling release and cannot retry. More logging cannot execute the skipped branch.

Do not force a different result by terminating the server, manually releasing, detaching the fault before it fires, altering pool internals or adding a replacement checkout. Those would change the case or repair it, not prove the original handoff.

The fixture is sufficient to qualify the stated UNKNOWN behavior, not IC-09 closure. A clean teardown does not help. No unexpected production defect is inferred from this intentionally disruptive subscriber model.

Any route to positive closure while retaining this exact obligation needs an explicit owner boundary decision; no fixture-only evidence remedy has been established. This is not authorization or a design for production repair. **D1 cannot PASS under the current implementation/evidence boundary.**
