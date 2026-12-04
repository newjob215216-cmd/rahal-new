# RELEASE UNKNOWN scope decision

**Current result: UNKNOWN. D1 cannot PASS under the current contract.**

R1 evidence: Phase 18 case.json sequences 52–61 and independent parent observation, client 1/lease 1/PID 7630.

| Domain | Actual fact | Contract requiring proof |
|---|---|---|
| A. Rollback correctness | ROLLBACK_CONFIRMED; one rollback | IC-03; K1-02 state A requires acknowledged clean termination |
| B. Release/handoff correctness | Public release then subscriber exception; DISPOSITION_UNCONFIRMED | IC-04; K1-02 state H distinguishes before/after handoff |
| C. Pool ownership correctness | total 1 / idle 0 / waiting 0; release event is not handoff proof | K1-06 §3 requires checkout/disposition and later-borrower safety; IC-09 |
| D. Backend lifecycle | Alive, idle, xact_start null before teardown | K1-02 H/I require backend/accounting correlation; idle does not establish ownership |
| E. Cleanup/removal | No removal or reusable handoff proved | IC-05 forbids cleanup claims; IC-09 withholds closure |

A clean backend may remain outside usable pool ownership. Rollback does not prove that the lease was returned or destroyed. The retained source throws from a specifically authorized subscriber; observed uncertainty is not itself a product defect.

## What the contract permits

* **Terminal UNKNOWN:** yes, as a fail-closed infrastructure outcome with no continuation or release retry.
* **Blocked qualification:** yes; IC-09 expressly mandates withholding closure.
* **Further native qualification:** only under separate exact authorization after scope/feasibility review; no new run is authorized now.
* **Scope exception:** no automatic exception. Removing this obligation or authorizing outside-boundary work is OWNER DECISION REQUIRED. The present report cannot waive it.

The existing R1 result is not sufficient to close the mandatory ownership obligation. No new observation after teardown can reconstruct a successful historical handoff. Repeating the unchanged fixture is not the minimum solution and is prohibited.

The minimum unresolved evidence is authoritative disposition accounting under the declared supported release-failure obligation: clean reusable ownership or positively proven non-reuse/disposition, correlated with old client/backend and no duplicate release or continuation. The current counterexample remains preserved even if a separately authorized future scope supplies different evidence.

No cleanup mechanism, product fix or new fault boundary is designed here. Unsupported synchronous post-removal exceptions remain an unresolved scope/applicability question, not a case to invent.
