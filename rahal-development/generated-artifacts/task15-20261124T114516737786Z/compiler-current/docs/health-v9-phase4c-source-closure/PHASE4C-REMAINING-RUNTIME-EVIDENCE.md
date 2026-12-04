# Exact non-source evidence boundaries

None of these requests authorizes execution. No numeric timeout or environment equivalence is selected. Source shortcomings and future design work are listed in the main document, not disguised here as “more testing.”

| ID | Exact fact to establish | Why source cannot establish it | Minimum future evidence | Boundary affected |
|---|---|---|---|---|
| R1 | Actual FK, key/index and trigger definitions/enabled/validated/immediate state for user/state, root/children, billing, catalog and output relations | Migrations and ORM are declarations; installed schema may differ. Candidate checks omit owner-state FK. | Authorized read-only native catalog receipts identifying schemas, ordered columns, deferrability, validity/readiness, predicates, trigger bodies/enabled state, server version and accepted schema identity. | Implementation cannot assume effective exclusion without this contract; schema-dependent execution and G22/G23 qualification blocked. |
| R2 | Whether eligible deployed accounts/root/epoch/configuration states lack owner-state rows, and their supported provenance | Source permits absence but cannot count or authenticate current/historical rows. | Authorized read-only existence/provenance evidence for the legitimate deployment population; must not expose owner data in public reports. Absence in a sample is not a universal invariant. | Existing-row-only semantic-equivalence claim blocked; current B result not changed merely by finding zero rows; applicable G22/G23 cases remain required. |
| R3 | Exact missing/duplicate/existing owner-state insert behavior against H's user lock, including unique/FK order, terminal SQLSTATE and victim | Statement order is visible, but native executor interleaving and transaction conflict outcomes are not. | Separately authorized deterministic barrier schedules with actual statements/constraints; effective settings; both transactions' results, rollback acknowledgements and writer-victim accounting. Cover both directions and non-cycle controls. | No writer-safety implementation claim; G23 and dependent qualification blocked. Execution itself needs separate safe authorization, not a prior PASS. |
| R4 | Actual compatible issuer roster and storage cutover exclusivity | Checkout locates route/test/candidate issuers, not running old replicas, external jobs or administrative connections. | Deployment-owned version/process/job inventory tied to storage identity, plus evidence no incompatible issuer remains active during the intended qualification window. | Cutover implementation assumptions, authorized execution, independent-issuer G23/G24 evidence and dependent G22 scope. |
| R5 | Implicit relation/index/FK/unique conflicts for output writes and REINDEX under the eventual accepted operation | Explicit NOWAIT does not describe every acquisition; catalog metadata alone does not demonstrate bounded failure or writer outcomes. | Authorized native schedules recording holder/acquirer resources, exact SQLSTATE/subphase, effective per-operation bounds and acknowledged rollback/no partial categories. Ordinary-writer schedules distinct from maintenance schedules. | Native concurrency/terminal qualification, G23 and affected G22 persistence paths; no promotion of historical timeout receipts. |
| R6 | Provider/driver lease and COMMIT/ROLLBACK acknowledgement behavior, including late lease and connection disposal | Code can request and classify completion but cannot manufacture transport acknowledgement or provider guarantees. | Real accepted provider/driver receipts for acknowledged commit/rollback and deliberately interrupted acknowledgement, with independent persisted-output inspection where legitimately available. UNKNOWN must not become assumed rollback. | Execution environment qualification, G22 persistence and G23 terminal claims; no claim of provider equivalence. |
| R7 | Effective access expiry at collection, persistence and delivery under the accepted clock/environment | Time predicates are visible; source cannot attest clock behavior, actual entitlement population or delivery delay. | Authorized expiry-boundary receipts using the actual access path and clock contract, with phase and response timing, epoch and outcome evidence. | Temporal/access qualification in G22/G24 and dependent population; not a license to freeze access at C0. |

Installed facts and finite schedules do not themselves prove every possible interleaving. The accepted source-level design proof must still explain why those facts are sufficient. No item asks an owner to decide a technical fact or waive a contract.

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

PROTECTION GRAPH STILL RUNTIME-BLOCKED
