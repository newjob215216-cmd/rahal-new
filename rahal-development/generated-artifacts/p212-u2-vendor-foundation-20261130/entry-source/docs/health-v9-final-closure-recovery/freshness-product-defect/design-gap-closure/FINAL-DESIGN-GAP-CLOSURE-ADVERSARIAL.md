# Final design-gap attack review

All classifications concern source/design, **not executed runtime proof**. CLOSED BY DESIGN would require an unconditional argument within the claimed scope. Since producer and complete writer protection remain open, no attack dependent on them is promoted to closed merely because a candidate comparator exists.

| Attack | Classification | Exact residual / required argument |
|---|---|---|
| A. Mileage after C0 | OPEN | Active H has no C*; exact mileage recheck plus root protection required |
| B. Maintenance after C0 | OPEN | Full occurrence summaries, existing rows and new insert protection |
| C. Evidence after C0 | OPEN | Verification/time/mileage and owner-confirmed OCR path; precision source gap |
| D. History after C0 | OPEN | Corrections/tombstones/anti-join phantoms |
| E. Configuration/applicability | OPEN | Saved association plus new matching/active catalog members |
| F. Ownership epoch | OPEN | Current full E0/start admission, not owner string only |
| G. Access loss | OPEN | Access source set and clock expiry through terminal/delivery |
| H. Deletion | OPEN | Account/purge/cleanup paths and lock order |
| I. A→B | OPEN | Both-owner transfer order and current access |
| J. A→B→A | OPEN | New epoch cannot reuse old capture |
| K. Simultaneous source changes | OPEN | Coherent protection before all reads, no hybrid capture |
| L. Partial C* | OPEN | Complete receipt-to-ledger match, no default omissions |
| M. Mixed-source C* | OPEN | READ COMMITTED only coherent with complete held protection |
| N. Stale snapshot | OPEN | Explicit isolation requirement chosen, candidate plain BEGIN not enforcement |
| O. Change after final read | OPEN | Conditional lock proof awaits complete writer/predicate/order coverage |
| P. Implicit FK/index | OPEN | Initialization/unique/FK/commit can wait after NOWAIT success |
| Q. Unique arbitration | OPEN | All arbitration downstream of equality; installed canonical key unproved |
| R. Winner lookup | OPEN | No failed-capture fallback; complete epoch/format/category validation |
| S. Partial snapshot/categories | OPEN | Same transaction source exists, terminal/incompatible writer scope unproved |
| T. LIVE_ONLY | OPEN | Candidate ordering appropriate, active integration absent; mismatch never fallback |
| U. Commit ACK loss | OPEN | Candidate UNKNOWN state exists, active outcome mapping/integration unproved |
| V. Rollback ACK loss | OPEN | Preserve UNKNOWN; rollback request alone insufficient |
| W. Late callback | OPEN | Revoked/poisoned phase cannot dispatch/deliver/release unsafe lease; full integration proof needed |
| X. Old/incompatible writer | BLOCKED | Accepted-release/capable issuer inventory required; no blanket deployment assumption |
| Y. Direct SQL | OPEN | Ordinary constrained DML conditional; uncontrolled privileged SQL explicitly outside guarantee |
| Z. REINDEX | OPEN | No universal fence; local bounds and implicit lock/terminal proof |
| AA. Provider maintenance | BLOCKED | No provider activity/target facts or access acquired; unknowns not assumed harmless |
| AB. False canonical equality | OPEN | Raw-query timestamp vs Date receipt mismatch, array/metadata/precision proof |

Required later positive controls: unchanged C; revision-only mutation; same exact-T eligible winner; older same-bucket admitted LIVE_ONLY; unrelated motorcycle; access expiry after known commit; multiple updates that restore exactly equivalent canonical endpoints without hybrid capture. Rejecting every request is not a correct remedy. Generic revision remains excluded and is not used to make any attack pass.

No tests added/run and no qualification resumed. Detailed native barriers remain future authorization: capture completion, final source read, initial lookup, first output, category insert, commit send/ACK and rollback send/ACK. Preserve independent terminal/output evidence rather than inferring “no writes” from a client error.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
DESIGN INSUFFICIENT — MORE DESIGN REQUIRED
```
