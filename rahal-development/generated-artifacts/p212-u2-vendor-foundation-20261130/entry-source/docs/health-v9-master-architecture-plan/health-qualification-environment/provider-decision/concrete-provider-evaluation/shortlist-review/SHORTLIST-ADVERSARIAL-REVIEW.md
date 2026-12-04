# Cloud SQL / RDS — conceptual adversarial review

**A–T applied independently to both nominations. No native tests, API calls or provider access.**

**NO PROVISIONING OR NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

OPEN is unresolved operational risk; UNKNOWN is an absent fact; BLOCKED is a dependent readiness/claim that cannot advance. Capability names below are only those supplied in the brief. No configured behavior, actual account/project/role/backend or provider guarantee is invented.

| Attack | Cloud SQL counterexample / disposition | RDS counterexample / disposition | Required future evidence/control |
|---|---|---|---|
| A. Wrong project/resource | Nominated service label is paired with wrong project/database. **BLOCKED** identity | Nominated service label is paired with wrong account/resource/database. **BLOCKED** identity | Exact new nonproduction resource/runtime/access/storage association and authenticated provenance |
| B. Restored/replaced backend | Clone/PITR capability is mistaken for unchanged instance. **UNKNOWN**, stale claim **BLOCKED** | Replaced/restored backend preserves name; exact restore mechanism not supplied. **UNKNOWN**, stale claim **BLOCKED** | Instance/equivalent identity, lineage, observation interval and fresh association after replacement |
| C. Replica versus primary | HA capability is treated as proof of actual primary route. **UNKNOWN**; ambiguity **BLOCKED** | Read-replica/Multi-AZ capability masks which backend was observed. **UNKNOWN**; ambiguity **BLOCKED** | Explicit primary/replica designation and permitted consistency, never automatic substitution |
| D. Proxy/routing ambiguity | Standard protocol reaches an unbound proxy/backend. **BLOCKED** | TLS/VPC endpoint is authenticated but backend not bound. **BLOCKED** | Endpoint/transport/route/backend identity and stop on redirect/failover ambiguity |
| E. Collector superuser/owner | Controlled-users capability is mistaken for actual least privilege. **BLOCKED** | IAM login is mistaken for restricted database authorization. **BLOCKED** | Nonsuperuser/nonowner effective role, no DDL/DML/migration/repair/escalation, isolated process |
| F. Inherited/default/PUBLIC privileges | Intended read role inherits writes or default/function grants. **BLOCKED** | Intended read role inherits writes or delegated authority. **BLOCKED** | Membership/SET ROLE/PUBLIC/default/column/ownership/capability closure, scoped interval |
| G. Security-definer writes | SELECT/helper/extension invokes an indirect write. **BLOCKED** | SELECT/helper/extension invokes an indirect write. **BLOCKED** | Reachable view/function/dependency/capability review and exact allowlist; syntax is insufficient |
| H. Background writer invisibility | Independent runtime jobs/admin actors absent from DB-only inventory. **UNKNOWN**, exclusion claim **BLOCKED** | Independent runtime jobs/admin actors absent from platform/network inventory. **UNKNOWN**, exclusion claim **BLOCKED** | Complete actual API/queue/cron/migration/admin/test/provider roster and limits |
| I. Old-release access | Dormant external release retains storage credentials. **BLOCKED** cutover | Dormant external release retains storage credentials. **BLOCKED** cutover | Actual capable release/job/grant/storage inventory, positive disabled restrictions, no quiet-log inference |
| J. Provider maintenance | HA/managed-service label hides maintenance or route changes. **UNKNOWN** | Multi-AZ/managed-service label hides maintenance or route changes. **UNKNOWN** | Provider scope/limitations and continuity evidence; dependent claims **BLOCKED** if unavailable |
| K. R2 population consistency | Root/state/epoch changes while counts/pages are collected. **BLOCKED** | Root/state/epoch changes while counts/pages are collected. **BLOCKED** | Full denominator/visibility/exclusions/unknowns and coherent scoped observation |
| L. Synthetic population substitution | Managed DB containing seed fixtures is called real deployment population. **BLOCKED** | Managed DB containing seed fixtures is called real deployment population. **BLOCKED** | Supported separately approved workflow/import lineage; fixtures remain labeled synthetic |
| M. Source/build/runtime mismatch | Correct commit is paired with different runtime build/storage. **BLOCKED** | Correct commit is paired with different runtime build/storage. **BLOCKED** | Dirty-tree/candidate/build/executable/dependency/config/process/storage authenticated chain |
| N. Evidence custody loss | Automated DB backup/clone is the only evidence copy. **BLOCKED** | Evidence resides only in retired/restored database. **BLOCKED** | Independent custodian/store outside DB lifecycle, provenance/access and preservation rules |
| O. SDK/provider ID leakage | IAM/infrastructure SDK or resource ID becomes a Health input/authority. **OPEN**, semantic change **BLOCKED** | IAM/infrastructure SDK or resource ID becomes a Health input/authority. **OPEN**, semantic change **BLOCKED** | Operational adapters outside scoring/identity/authority/history/freshness/persistence |
| P. Production promotion | Same brand/version or build label turns qualification receipt into Production proof. **BLOCKED** | Same brand/version or build label turns qualification receipt into Production proof. **BLOCKED** | Independent Production binding and difference/claim register; qualification scope never relabeled |
| Q. Capability versus fact | Supplied `btree_gist`/role statement called installed/version-specific proof. **BLOCKED** inference | Supplied `btree_gist`/IAM statement called installed/version-specific proof. **BLOCKED** inference | Primary official chosen-version evidence, then legitimately acquired installed facts after approval |
| R. Provider lock-in | Proprietary auth/proxy/restore/evidence mechanisms become permanent required semantics. **OPEN / UNKNOWN** | Proprietary auth/network/replica/evidence mechanisms become permanent required semantics. **OPEN / UNKNOWN** | Concrete dependency/exit review and explicit owner operational trade-off acceptance, never semantic waiver |
| S. Future controlled limits | Required R3/R5/R6/R7 maintenance/fault/inspection not permitted or observable. **UNKNOWN**, campaign **BLOCKED** | Required R3/R5/R6/R7 maintenance/fault/inspection not permitted or observable. **UNKNOWN**, campaign **BLOCKED** | Provider-specific permissible mechanisms, independent terminal inspection, separate principals/authorization/bounds |
| T. Retirement/rebuild lineage | Clone/new resource retains old receipts without fresh binding. **OPEN**, stale proof **BLOCKED** | Rebuild/new resource retains old receipts without fresh binding. **OPEN**, stale proof **BLOCKED** | Owner/renewal/retirement registry, independent preserved evidence and new identity/attestation |

## Cross-cutting approval attacks

- **Both suitable → provision:** “BOTH — TECHNICALLY SUITABLE FOR NEXT REVIEW” authorizes only the stated classification, not any action. Provisioning remains blocked.
- **Primary → winner:** Cloud SQL nomination order is owner intent, not comparative proof. RDS is not inferior because its supplied capability list omits a property.
- **IAM → read-only:** authentication neither defines grants nor removes ownership, membership, indirect-function or process-side writes.
- **HA/Multi-AZ → continuity:** deployment capability does not prove backend identity, acknowledged terminal outcomes, consistent denominator or no hidden provider actors.
- **Generic extension support → every version:** no relevant major/minor/version table is supplied. Version-specific check remains unresolved for both.
- **Collector bootstraps eligibility:** querying or starting a collector to obtain its own permission is forbidden. Independent legitimate pre-entry records and separate execution approval come first.
- **Owner assurance waives unknown:** risk acceptance cannot manufacture identity/role/startup/roster/denominator facts.
- **Error repair changes proof:** no fallback database, privilege escalation, retry, reseed, reconciliation, migration, cleanup or manifest auto-repair.

## Adjudication

All A–T risks remain explicitly OPEN, UNKNOWN or BLOCKED as above. This does not establish either provider is inherently unsafe; it establishes the current missing target/arrangement evidence and required controls.

Any provider-driven protected Health change is immediate STOP and separate reporting, not an implementation opportunity. Neither nomination weakens pre-entry safety, selects protection architecture or closes a gate.

```text
OPTION A = ACCEPTED AS ARCHITECTURAL DIRECTION ONLY
Cloud SQL = CANDIDATE
RDS = CANDIDATE
Concrete Provider = NOT YET OWNER-SELECTED
Provisioning = NOT AUTHORIZED
Infrastructure = NOT PROVISIONED
R1 = BLOCKED
R2 = BLOCKED
R4 = BLOCKED
Native Acquisition Eligible = NO
Health V9 = OPEN
H5 = NOT STARTED
G22 = NOT EXECUTED
G23 = NOT EXECUTED
AP01 = BLOCKED
```
