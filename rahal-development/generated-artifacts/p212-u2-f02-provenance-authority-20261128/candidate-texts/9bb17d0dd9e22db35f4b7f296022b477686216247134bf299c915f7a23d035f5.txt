# Cloud SQL / RDS — evidence-bound shortlist comparison

**Shortlist: two owner-nominated candidates; no empty-shortlist fallback.**

**NO PROVISIONING OR NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-H4-CONCRETE-PROVIDER-SHORTLIST-REVIEW-P_1791301764840.txt`. Cloud SQL for PostgreSQL is the nominated primary; Amazon RDS for PostgreSQL is the nominated challenger. Neither is selected, provisioned or technically accepted. Option A remains architectural-direction acceptance only.

**Review disposition: BOTH — TECHNICALLY SUITABLE FOR NEXT REVIEW.** This means suitable for the next provider-specific capability/evidence review, not satisfaction of installed-target gates. No evidence-backed technical winner is established.

## 1. Evidence provenance and limitations

| Evidence class | Source and meaning | Limit |
|---|---|---|
| Owner nomination | Current brief lines 55–77 | Establishes the two review candidates, not fitness or supplier selection |
| Supplied official capability statements | Current brief lines 104–158, separated below | Accepted as the supplied capability-level review basis; no provider documentation page was fetched, and no primary URL/revision/version table was supplied |
| Repository facts | `lib/db/src/index.ts:1–14`; `lib/db/drizzle.config.ts:7–13`; `lib/db/package.json:21–30`; `lib/db/migrations/0004_slow_patriot.sql:56–63` | PostgreSQL/node-postgres/Drizzle source and declared `btree_gist` dependency, not installed state |
| Retained requirements | Parent qualification design/security/attestation map; retained pre-entry design; earlier concrete comparison | Defines native identity/privilege/startup/population/roster requirements. Previous empty-shortlist finding is historical and superseded by the new nominations, not edited retroactively |
| Installed/runtime evidence | None acquired for either candidate | Exact resource/schema/role/runtime/route/writer/population/storage facts remain UNKNOWN |

“Supplied official capability statement” is not a claim of independent documentation verification. Version-specific extension validation and exact feature limitations still require primary official evidence. No capability statement is promoted to an installed fact.

### Cloud SQL supplied capabilities

Managed PostgreSQL; standard PostgreSQL client/server protocol; IAM database authentication; PostgreSQL extension support including `btree_gist`; automated backups; point-in-time recovery; instance cloning; multiple PostgreSQL versions; high-availability configurations; controlled database users/roles.

These statements come from the current brief, lines 107–124. They establish a reasonable database-service basis for further review. They establish no exact offered version, account/region/configuration, effective grant graph, primary/backend identity, failover lineage, durability or actor visibility.

### RDS supplied capabilities

Managed PostgreSQL; multiple PostgreSQL versions; IAM database authentication; VPC deployment capability; SSL/TLS connectivity; Multi-AZ support; read replicas; PostgreSQL extension support including `btree_gist`.

These statements come from the current brief, lines 139–158. They establish a reasonable database-service basis for further review. They establish no exact offered version, effective collector privileges, chosen VPC/TLS/replica configuration, routing identity, restoration lineage, storage/commit guarantee or runtime linkage.

Missing features in either supplied list are **UNKNOWN**, not absent. Cloud SQL backup/cloning statements do not prove better restoration identity. RDS network/replica statements do not prove better isolation, complete issuer inventory or predictable failover. HA and Multi-AZ labels are not equivalent guarantees without evidence.

## 2. Non-compensating method

- **Tier 1:** all 23 mandatory safety/evidence gates in this brief, including independent evidence custody. Unknown target facts prevent provisioning/native acceptance, not discussion of their required proof.
- **Tier 2:** later controlled R3/R5/R6/R7 feasibility and retirement/rebuild without evidence loss.
- **Tier 3:** operational preferences and convenience, including costs, staffing, geography and operational lock-in once concretely supplied.

No numeric scoring. **STRONG** or **ACCEPTABLE** must name the scope of supporting evidence; **LIMITED** means only a narrower statement is supported; **UNKNOWN** means insufficient facts; **BLOCKED** is a dependent readiness/conclusion that cannot advance. A row can be ACCEPTABLE at general capability level while target satisfaction remains UNKNOWN. No row is a native PASS.

Any failed mandatory requirement means **REJECT / LIMIT SUPPORTED EVIDENCE**, never **MODIFY HEALTH TO FIT PROVIDER**. An explicit limitation cannot excuse the same missing prerequisite while claiming its dependent question passed. Convenience, cost, familiarity and dashboards cannot compensate.

The current brief has **25 criteria**: 23 Tier 1 plus two future gates. Earlier 26-criterion documents remain intact; lock-in is separately assessed as a risk/preference here, with semantic portability still mandatory.

## 3. Twenty-five criteria, evaluated independently

In each candidate cell, “target UNKNOWN” requires future target-bound evidence, not a hidden assumption that provisioned state exists.

| # | Gate / tier | Cloud SQL | RDS | Required provider/operator/target evidence |
|---|---|---|---|---|
| 1 | PostgreSQL compatibility / 1 | ACCEPTABLE supplied managed-PG/standard-protocol basis; target UNKNOWN | ACCEPTABLE supplied managed-PG basis; exact protocol/config/target UNKNOWN | Selected server/native features and unchanged RAHAL schema/driver semantics, not brand alone |
| 2 | Production-major compatibility / 1 | UNKNOWN; multiple versions only | UNKNOWN; multiple versions only | Attested intended Production major plus exact offered/selected major/minor and differences |
| 3 | Isolated nonproduction boundary / 1 | UNKNOWN | UNKNOWN; VPC capability is not actual separation | New resource/runtime/access/storage boundary excluding Development/Beta/Production |
| 4 | Database/resource identity / 1 | UNKNOWN | UNKNOWN | Provider/project-or-account/service/resource/database identifiers and authenticated scope, without invented values |
| 5 | Instance/cluster identity / 1 | UNKNOWN | UNKNOWN | Instance identity or justified independently reviewable equivalent, observation interval and replacement lineage |
| 6 | Routing/backend identity / 1 | UNKNOWN; standard protocol does not identify proxy backend | UNKNOWN; replicas/TLS do not identify actual primary route | Endpoint/transport/proxy/backend/primary-replica binding and invalidation on changes |
| 7 | Restore/replacement lineage / 1 | LIMITED backup/PITR/clone capability basis; target lineage UNKNOWN | UNKNOWN in supplied restoration evidence | Exact backup/clone/restore/replacement identity transitions and continuity limits; no names-only proof |
| 8 | Effective least privilege / 1 | LIMITED controlled-user/role and IAM basis; effective privileges UNKNOWN | UNKNOWN effective grants; IAM authentication capability only | Actual inherited/PUBLIC/default/column/ownership/function/SET ROLE/admin capability closure |
| 9 | Genuinely read-only collector / 1 | UNKNOWN / native entry BLOCKED | UNKNOWN / native entry BLOCKED | No superuser/owner/DDL/DML/migration/repair/escalation or indirect writes; standalone process/startup proof |
| 10 | Collector/app/admin/migrator separation / 1 | UNKNOWN | UNKNOWN | Distinct credentials, principals, effective memberships and actual runtime usage |
| 11 | Installed schema observability / 1 | UNKNOWN | UNKNOWN | Legitimate target-bound revision ledger/checksums/manual alterations and namespace/object evidence |
| 12 | Installed constraint/index/trigger observability / 1 | UNKNOWN | UNKNOWN | Transitive definitions, FK ordered actions/validation/deferrability, PK/unique/partial/exclusion indexes, trigger bodies/enablement/ownership and correctly decoded metadata |
| 13 | Extension support / 1 | LIMITED: supplied `btree_gist` support, relevant-version mapping UNKNOWN | LIMITED: supplied `btree_gist` support, relevant-version mapping UNKNOWN | Primary official version support matrix for proposed major/minor, dependencies/permissions, later installed receipt |
| 14 | Transaction/isolation observability / 1 | UNKNOWN | UNKNOWN | Actual isolation/read-only/settings/search path/timezone/DateStyle and terminal ACK/unknown outcome behavior under approved operation |
| 15 | node-postgres/pg compatibility / 1 | ACCEPTABLE standard-protocol basis for further review; exact pg/auth/proxy/pool UNKNOWN | LIMITED managed-PG basis for further review; exact pg/auth/proxy/pool UNKNOWN | Exact selected driver/parser/pool versions, credential flow, route/session affinity and transaction-local setting/lifecycle compatibility |
| 16 | Persistent storage identity / 1 | UNKNOWN; managed service/backups are not exact storage proof | UNKNOWN; managed service/Multi-AZ are not exact storage proof | Resource/storage binding, relevant persistence/durability/ACK/replace semantics and limits |
| 17 | Background-writer visibility / 1 | UNKNOWN | UNKNOWN | API/job/queue/cron/migration/admin/test/provider capable actors, schedules, observation intervals/completeness |
| 18 | Runtime issuer inventory feasibility / 1 | UNKNOWN; compatible runtime not nominated | UNKNOWN; compatible runtime not nominated | Actual independent runtime/control ownership, deployed routes/processes/releases and storage capability roster |
| 19 | Legitimate qualification population / 1 | UNKNOWN | UNKNOWN | Separately approved supported workflows/imports, root/epoch/access/config/deletion lineage, full consistent denominator and fixture separation |
| 20 | Evidence custody outside database / 1 | UNKNOWN; DB backup is not independent evidence custody | UNKNOWN | Named independent store/custodian/access/provenance/lifecycle that survives target restore/retirement |
| 21 | Portability / 1 | ACCEPTABLE general PG/protocol starting point; concrete coupling UNKNOWN | ACCEPTABLE general PG starting point; concrete coupling UNKNOWN | No provider IDs/SDK/clock/proxy/backup semantics inside scoring/identity/authority/history/freshness/persistence |
| 22 | Credential isolation / 1 | UNKNOWN; IAM capability does not prove no cross-environment reuse | UNKNOWN; IAM capability does not prove no cross-environment reuse | Unique nonsecret credential-reference scopes/consumers and rotation/access plan, no historical credentials |
| 23 | Source/build/runtime/database association / 1 | UNKNOWN | UNKNOWN | Dirty source/candidate/build/executable/process/dependency/config/storage chain with authenticated provenance |
| 24 | Controlled R3/R5/R6/R7 feasibility / 2 | UNKNOWN | UNKNOWN | Permitted isolated writes/competition/maintenance/transport faults/expiry, justified bounds and legitimate independent terminal/output inspection |
| 25 | Retirement/rebuild without sole proof loss / 2 | UNKNOWN; cloning does not preserve evidence applicability automatically | UNKNOWN | Named owner/renewal/decommission authority, independent evidence preservation and fresh target association |

RDS's narrower supplied protocol/restoration/role documentation is a **documentation gap, not an established technical inferiority**. Cloud SQL's explicit protocol statement is not proof its configured transport or IAM path works with this application's pool. Neither candidate has a native gate advantage from target evidence, because none exists.

## 4. Specific `btree_gist` capability check

RAHAL source migration `lib/db/migrations/0004_slow_patriot.sql:56–63` declares `btree_gist` for an ownership-period GiST exclusion constraint. Its applicability must travel with the accepted complete schema.

| Check | Cloud SQL | RDS |
|---|---|---|
| Generic service supports `btree_gist` | Supported by supplied official capability statement, brief lines 114–115 | Supported by supplied official capability statement, brief lines 151–152 |
| Relevant PostgreSQL major/minor identified | UNKNOWN | UNKNOWN |
| Official support documented for that chosen version | UNKNOWN / REQUIRES VERSION-SPECIFIC OFFICIAL EVIDENCE | UNKNOWN / REQUIRES VERSION-SPECIFIC OFFICIAL EVIDENCE |
| Allowed extension version/dependencies/installing-principal permissions | UNKNOWN | UNKNOWN |
| Installed/enabled in our target and used by accepted constraint | NOT OBSERVED | NOT OBSERVED |

**Bounded conclusion:** generic capability support is evidenced by the supplied statements for both. The requested **relevant-version verification cannot be completed** because neither the relevant major/minor nor its primary support table is supplied. Do not infer “supported on every offered version.” This remains a Tier 1 gap for technical/provisioning acceptance, not a reason to fabricate a PASS or reject further documentary review.

Next review needs official source URL/document identity, revision/date, exact version row and limitations, plus the proposed/Production major baseline. No installation, CREATE EXTENSION, schema change, connection or external retrieval occurred here.

## 5. Production difference registers — one per candidate

**PRODUCTION BASELINE = NOT YET ATTESTED.** Historical Development PostgreSQL, Railway Beta and provider defaults select no future Production major/runtime/topology.

### Cloud SQL register

| Production baseline | Qualification candidate | Difference | Affected Health/evidence claim | Required future evidence | Scope limitation |
|---|---|---|---|---|---|
| Major/minor/extensions unknown | Cloud SQL, version/config unspecified | UNKNOWN | Native schema/`btree_gist`/locking compatibility | Owner baseline + official version mapping + accepted installed objects later | No production-major match claim |
| Runtime/driver/pool/proxy unknown | Independent runtime/auth/route not chosen; standard protocol supplied | UNKNOWN | Exact T, session semantics, ACK/lease behavior | Runtime/pg/parser/pool and actual auth/route/affinity/settings evidence | No operation/transport equivalence |
| Role/storage/HA/restore/maintenance unknown | Generic role/backups/PITR/cloning/HA capabilities | UNKNOWN | Least privilege, identity, persistence and immutable-history interpretation | Exact effective grants/storage/restore/route/maintenance limits | No quiescence/durability/lineage guarantee |
| Issuers/population/custody unknown | No candidate deployment/population/custody identified | UNKNOWN | R2 denominator, R4 roster, transferability | Complete supported population, capable issuers, independent evidence custody and build/storage chain | Qualification scope only; no Production proof |

### RDS register

| Production baseline | Qualification candidate | Difference | Affected Health/evidence claim | Required future evidence | Scope limitation |
|---|---|---|---|---|---|
| Major/minor/extensions unknown | RDS PostgreSQL, version/config unspecified | UNKNOWN | Native schema/`btree_gist`/locking compatibility | Owner baseline + official version mapping + accepted installed objects later | No production-major match claim |
| Runtime/driver/pool/proxy unknown | Independent runtime/auth/route not chosen; TLS/VPC capabilities supplied | UNKNOWN | Exact T, session semantics, ACK/lease behavior | Runtime/pg/parser/pool and actual auth/route/affinity/settings evidence | No network/operation equivalence |
| Role/storage/replica/restore/maintenance unknown | Generic IAM/Multi-AZ/read-replica capabilities | UNKNOWN | Least privilege, identity, persistence and immutable-history interpretation | Effective grants, exact primary/replica route, storage/restore/maintenance limits | No failover/primary/durability guarantee |
| Issuers/population/custody unknown | No candidate deployment/population/custody identified | UNKNOWN | R2 denominator, R4 roster, transferability | Complete supported population, capable issuers, independent custody and build/storage chain | Qualification scope only; no Production proof |

Unknown differences are not presumed harmless. Matching brand or major alone would not establish equivalence. Every later material difference needs a claim-specific evidence requirement or explicit supported-scope limitation.

## 6. Comparative conclusion

Both managed PostgreSQL nominations have a supplied capability basis, including `btree_gist`, sufficient to proceed to **documentary provider-specific capability/evidence review**. Neither has a demonstrated failed mandatory property; unresolved mandatory facts prevent acceptance/provisioning/native entry.

No cost/region/account/runtime/store choice is invented. No arbitrary third supplier or Railway substitution is added. Historical Railway Beta / Competition remains excluded; prior credentials/storage/writers/evidence are not inherited.

Retain Cloud SQL as the owner-nominated primary and RDS as challenger; that ordering is not an engineering victory. The next review should resolve critical evidence for both, rather than provision either. Failure of the unchanged Health contract rejects/limits a candidate.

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
