# Health Qualification Environment — engineering design

**Architecture specification only. No infrastructure or native readiness established.**

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-DEDICATED-QUALIFICATION-ENVIRONMENT-SPE_1791298985364.txt`. The environment is an **evidence target, not a new RAHAL source of truth**. The preferred dedicated-environment direction is adopted; no provider, protection architecture, deployment or scoring change is selected.

**NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.** All requirements below describe future work needing its own approval and evidence, not existing controls.

## 1. Environment topology

Development → Health Qualification → Beta → Production is a promotion/review sequence for identified release artifacts, **not database replication, shared credentials, automatic deployment or automatic evidence promotion**. The companion TOPOLOGY document defines each trust boundary, database role, persistence, writer population and authority.

Health Qualification must use independent managed PostgreSQL resources and isolated runtime/access boundaries, outside Replit Development, historical RAHAL Beta / Competition and Production. It may be disposable at infrastructure level, but observations must come from the actual identified managed deployment, not an in-process fake or throwaway fixture passed off as that deployment.

Historical Beta cannot be renamed or repurposed as this target: its existing purposes, release history, writer population, data and credentials do not establish the new isolation contract. This is a design exclusion, not a newly observed statement about its current infrastructure.

## 2. Database requirements

| Required by RAHAL / this qualification contract | Later acceptance evidence |
|---|---|
| Real managed PostgreSQL with a documented supported major version | Exact server major/minor and intended future production baseline. Prefer the same major; any difference needs a feature/behavior compatibility assessment and limits on transferable conclusions. No numeric major is invented here |
| Dedicated database and explicitly identified namespaces | Environment/resource/database/schema identity, search path, object ownership and isolation from all other environments; separate names alone do not prove isolation |
| Accepted source-specific schema and migration lineage | Approved migration chain and checksums, installed ledger where available, actual definitions, manual changes and deviations. A candidate directory is not a migration authorization |
| Required extension support | Source migration `lib/db/migrations/0004_slow_patriot.sql:56–63` requires `btree_gist` for an ownership-period exclusion constraint. Later schema review must establish its applicability/version and complete dependency inventory. No speculative PostGIS/vector/other extension requirement |
| Native constraints and indexes | Actual ordered FK columns/actions, validation, deferrability/immediacy; PK/unique/exclusion definitions; partial predicates, index validity/readiness and relation identity, including source/output/state dependency closure. Names alone are inadequate |
| Native trigger semantics | Installed definitions, dependencies, enablement and ownership, including immutable history and authorized purge boundaries. Migration text does not prove installed behavior |
| Separated object owner, migrator, writer and observer roles | Effective privilege graph, function reachability and ownership evidence; collector must own no database/schema/relevant objects |
| Compatible PostgreSQL driver/connection semantics | Exact driver/parser/pool versions, TLS/endpoint/proxy bindings, session affinity where needed, transaction-local setting behavior, read/write routing and connection lifecycle |
| Explicit isolation and session contract | Manifest records actual effective transaction isolation, read-only state, search path, timezone and DateStyle where material; accepted operation's assumptions must match. Plain BEGIN is not isolation proof |
| Durable native transactions and storage | Evidence of atomic commit/rollback, MVCC and native locking semantics, WAL/durability settings relevant to claims, acknowledged terminal outcomes versus unknown outcomes, actual persistent volume/storage binding |
| Infrastructure continuity and replacement visibility | Restart/replacement/restore/failover lineage, resource IDs, provider maintenance limitations and invalidation rules. Database name surviving replacement is insufficient |
| Sufficient observable capacity and justified limits | Workload-specific resource, result and time bounds; no unqualified timeout, throughput or latency threshold. Exhaustion/truncation blocks affected conclusions |

This is an acceptance checklist, not a claim that any provider meets it. Intended future production topology is not established here: owner/operator must supply its proposed server/runtime/proxy/driver/storage characteristics and a difference register. Unresolved differences restrict evidence applicability rather than forcing invented production assumptions.

**Provider-specific optional features:** dashboards, private networking mechanisms, branch/snapshot services, automated backups/PITR, replicas, failover automation, audit export and identity federation. A mechanism is optional; required identity, security, continuity and evidence properties are not. Feature availability, RPO/RTO, durability, isolation and maintenance guarantees require real provider evidence. A branch or replica is never silently substituted for the designated target.

Repository anchors: `lib/db/src/index.ts:1–14` selects node-postgres/Drizzle and a connection string; this establishes no live target or collector safety. `lib/db/src/schema/rahal.ts:1600–1642` declares snapshot/category structures, not installed state. The retained R1 report and H4 evidence matrix describe differences between workspace and documentary candidate contracts; neither is accepted here as deployed.

## 3. RAHAL source association

Required chain: **workspace source → candidate tree → build artifact → deployed/installed release → qualification database**.

For each edge retain authenticated issuer/operator, UTC interval, mechanism, fixed artifact reference/digest and known limitations:

1. Workspace: repository identity, commit, dirty/untracked scope, relative path/byte-hash manifest, exclusions with reasons.
2. Candidate: accepted source set and relative-path tree manifest, explicit overlay/diff from workspace, approval reference. Use a recorded deterministic hash algorithm/serialization; never infer selection from a folder name.
3. Build: input tree digest, lockfile/dependencies/toolchain, build recipe, permitted nonsecret configuration digest and resulting executable/package digest. Build receipt binds inputs to output; a hash alone proves no build provenance.
4. Running release: independent deploy/control-plane and process/artifact receipts identifying what actually runs, entrypoints, replicas/jobs, effective nonsecret configuration and intended-versus-actual differences.
5. Storage: each issuer's effective database resource/routing association bound to the target identity and interval, including old releases and inactive-but-capable actors.

Signing or an authenticated established operator evidence channel may establish provenance; no new signing service is assumed. Preserve originals and append superseding receipts, not rewrites. Unknown, stale or contradictory edges block applicability. Commit equality alone, candidate presence, CI success or a screenshot of a release label does not establish the chain.

## 4. Database identity

Required evidence tuple: environment designation; provider/project; service/resource; PostgreSQL instance/cluster identifier or justified independently reviewable equivalent; database; namespaces and installed revision/object digest; server version; routing/proxy/TLS binding; writer/read-replica distinction; restore/replacement lineage; observation interval.

No actual values are discovered or invented here. Names, aliases, URLs and hashes of old receipts are insufficient. Restore, clone, backend replacement, route/proxy change or unaccounted failover invalidates earlier target association even when names remain unchanged. A newly reviewed identity requires new attestations and authorization, never automatic rebinding. Wrong project, stale database, replica, environment or old release means STOP/BLOCKED.

## 5. Read-only qualification access

A future dedicated collector principal is separate from every application writer, migrator, owner and administrator. It has only approved metadata/population visibility; no superuser, database/schema/object ownership, DDL, DML, migration, repair/recovery or escalation authority. Effective memberships, PUBLIC/default/column grants, SET ROLE and reachable privileged functions matter, not the role's name.

The SECURITY document specifies capability closure and startup isolation. Read-only session settings are defense in depth, not a substitute for effective least privilege. No role, collector executable or SQL script is created now.

## 6. Writer model

TOPOLOGY specifies application API, background jobs, schedulers, migrations, administration, compatibility/test tooling and external/provider actors. For each, record identity, owner, version, effective storage/privileges, schedules, interval and visibility limitations.

Desired observation mode is positively evidenced KNOWN QUIESCENT for relevant mutators; explicitly approved KNOWN ACTIVE / IN-SCOPE is possible only with accepted consistency and drift rules. NOT OBSERVED and UNKNOWN never mean absent. R4 includes idle-capable issuers. R2 must not hide mutations behind a quiet log sample or inconsistent paginated reads.

## 7. Qualification database lifecycle

| Stage | Required future exit evidence; none reached here |
|---|---|
| Provision | Separately approved owner/operator resource creation, isolated target designation, security controls and administrative records; provisioning is not qualification |
| Schema establishment | Separately approved exact migration/source contract, object/extension/ownership inventory and installed evidence; discrepancies remain explicit, no automatic repair |
| Candidate deployment | Separately authorized accepted artifact installation/runtime configuration; candidate readiness is not assumed |
| Source/build association | Complete chain in §3, not intended-release labels |
| Writer registration | Full actor/capability/route/storage roster, active/disabled/unknown distinctions and maintenance scope |
| Evidence attestation | Legitimately obtained prerequisites, startup proof, read-only proof, population provenance and frozen manifest |
| Native acquisition eligibility | Reviewer accepts exact target/collector/manifest evidence; still no execution authorization |
| R1/R2/R4 | Separate explicit execution approval, binding verification, then bounded structural/population/runtime inventory; outcomes not predetermined |
| Later R3/R5/R6/R7 | Separate gate prerequisites, accepted protection design, controlled mutation/fault/maintenance/expiry scope and execution authorization; no inheritance from read-only access |
| Retire or renew | Owner-approved lifecycle review and independently retained evidence; new target/revision requires fresh association. No automatic destructive cleanup |

Provisioning/schema/deployment/population may involve writes in the future; they are **not read-only acquisition** and each needs its own authorized procedure/principals. Stage names are not commands. G22/G23, H5 and AP01 are not authorized by this sequence.

## 8. Data population strategy

No owners, motorcycles, counts or rows are asserted or created. Real qualification population means records legitimately established through separately approved supported application workflows or approved traceable imports on the **actual identified deployment**, with lifecycle/ownership/access/configuration provenance. Human-operated qualification accounts may be nonproduction; “real” describes their deployment provenance, not a requirement to copy customers.

Direct fixture inserts, canned datasets and scenario generators remain **synthetic fixture evidence** even if stored in real managed PostgreSQL. They can later support expressly scoped scenario testing, never become deployment-population evidence by relabeling. Avoid live customer copies by default; any import of personal data needs separate necessity, privacy and authorization review.

| Scope | Legitimate population/evidence requirement |
|---|---|
| R1 | Installed object/dependency facts; an empty database can establish some structural facts, not R2 coverage or runtime behavior |
| R2 | Complete scoped root population and ownership-state lineage at an accepted consistent window; current ownership epochs, deleted/transfer-era roots, access/configuration states, existing/missing/duplicate/unknown classifications and reason-coded exclusions |
| R4 | Actual running and capable issuer roster, versions and storage bindings; row population cannot prove issuer exclusivity/cutover |

Freeze eligibility against the actual accepted release and schema before collection. Never exclude missing owner state, unresolved configuration or uncertain entitlement merely to improve results. Account for all scoped roots using disjoint reconciled partitions; report eligibility unknowns separately and observed missing/duplicate counts within defined groups. Visibility gaps and truncated results block completeness. A→B→A requires distinct epochs; old/deleted records are not silently discarded.

Do not invoke Health, access reconciliation, state establishment or repair helpers to make rows eligible during observation. Population preparation is an earlier separately approved write phase, followed by provenance review and writer-condition attestation. Exact denominator remains unknown now. A verified empty population would be reported as empty and insufficient for nonempty population claims; zero missing does not prove permanent state existence. Coverage requirements must be adjudicated, not invented as a numeric sample size.

## 9. Issuer/cutover model

Capture actual route registrations/entrypoints and deployed artifact provenance, not requests to Health endpoints. Roster fields: issuer ID/class; owning operator; source/build/release; process/service/replica/job/CLI identity; active/inactive/disabled/unknown state; effective grants; storage binding; schedule/trigger; source dependencies/output capability; canonical/legacy compatibility; authority designation; interval and provenance.

Include Health routes, other source-changing API routes, background issuers, migrations, compatibility/test tools, old releases, administrators and external/provider actors. Source inventory supplies candidates, never proves roster completeness. Disabled means positively evidenced configuration/access/process condition with validity interval, not absent logs. An authoritative issuer is a reviewed compatible runtime authority set, not necessarily one process; no global serialization architecture is selected.

A future cutover plan must separately approve retirement/restriction of incompatible issuers, credential/storage segregation and verification of old-release nonparticipation. Read-only R4 records what is true; it cannot stop/scale/redeploy/revoke access to make it true. Any unknown incompatible issuer blocks exclusivity conclusions.

## 10. Provider-neutrality

| Option | Mandatory evaluation | Optional mechanisms / lock-in risk |
|---|---|---|
| A. Dedicated managed PostgreSQL provider | PostgreSQL compatibility, independent target, least privilege, runtime reachability, identity/lineage and evidence access | Branches, proprietary identity APIs or proxy behavior must not become business semantics |
| B. New isolated Railway project/service | Same requirements; new resource/access/storage boundary, explicitly **not historical Railway Beta / Competition** | Provider deployment/secret/volume/route mechanisms need target-specific evidence, not assumptions from old project familiarity |
| C. Other managed PostgreSQL infrastructure | Same properties plus reviewed application runtime/storage topology fit | Vendor IAM, failover/backup or monitoring interfaces stay within operations/evidence adapters |

No provider is chosen and no repository evidence inspected for this specification establishes an organizational mandate. These are conceptual categories, not live feature comparisons or endorsements. No provider API/documentation capability claim is made.

The portability boundary is PostgreSQL + existing application protocols/contracts, with external operational configuration, credentials, deployment descriptors and evidence adapters. No provider SDK or provider-specific Health branch enters scoring, canonical identity, persistence authority or application business rules. If a provider cannot meet the unchanged contract, reject/limit that target rather than alter Health to fit it. No Replit-hosted runtime or workspace gateway is a qualification dependency.

## 11. Security boundary

See SECURITY for credential separation, collector capability limits, evidence handling and target binding. No secrets in chat, documents, evidence manifests or logs; record nonsecret secret-reference identities only. No legal retention period, encryption guarantee or provider permission capability is assumed.

## 12. Pre-entry attestation integration

ATTESTATION-MAP maps all ten existing design domains and nine requested evidence categories. Its Stage A prerequisites must be supplied legitimately **before startup/connection**. Stage B eligibility does not permit execution. Stage C minimal binding verification is itself native acquisition and requires separate approval.

Provisioning administration may legitimately produce future prerequisite records only under its own authorization; it is not a loophole permitting an unapproved collector to query first. Missing prerequisite records require separate acquisition permission. Source inspection alone cannot establish actual startup hooks or live role scope.

## 13. Failure / abort model

Each is **STOP and BLOCKED**: wrong database, schema or build; unexpected writer or privilege; routing ambiguity; restored/replaced instance; schema drift; application startup side effect; migration start; collector artifact/dependency/manifest drift. The SECURITY document defines additional incomplete-evidence, truncation and unauthorized-export stops.

Stop before further substantive acquisition; quarantine the receipt as invalid/incomplete, record last acknowledged action and uncertainty, use only the approved owned-resource closure procedure, and return to review. No fallback target, retry, reseed, role escalation, repair, termination of other actors or automatic resumption. Unexpected effects are not erased by a presumed rollback.

## 14. Health architecture impact — no semantic change required

This is a dependency-boundary argument, **not a runtime correctness proof**: environment-specific provisioning, routing, role administration and evidence custody are outside Health semantics. A compatible target hosts an already separately accepted release/schema; collection uses an independent observer. Neither operation logically requires changing calculation or authority contracts.

| Protected item | Preservation obligation / why environment creation does not require its modification |
|---|---|
| `healthEngine.ts`, `healthEngine.test.ts`, frozen 9.0.0 scoring | Treat source/test bytes as protected; server location is not a formula input. Do not edit them to accommodate a provider |
| Option B identity | Preserve admitted canonical material, version/epoch/access context; no provider ID, generic revision or new environment fingerprint field |
| Exact T | Same pinned evaluation instant and freshness policy; provider clock/settings differences are qualification questions, not permission to bucket-relabel results |
| STORED/LIVE_ONLY | Preserve distinction and terminal authorization/ACK requirements; infrastructure existence confers no storage authority |
| Ownership epochs | Preserve transfer/deletion/access meaning and A→B→A distinction; never remap historical authority as environment setup |
| Immutable history | No recalculation, normalization, replay or snapshot rewrite to establish the target; future permitted imports preserve provenance and are not production proof |
| AI read-only rule | No AI role becomes a Health calculation/persistence authority or collector; no AI implementation work |
| G11, G49 | Retain accepted closed behavior/scope. New environment observations cannot redefine or silently reopen/extend those closures |

This does not claim the documentary candidate is deployable or existing defects resolved. If deployment appears to need protected code/schema changes, STOP and request a separate precise change review; do not implement under provisioning authority. The current delivery changes none of those artifacts.

## 15. Future native qualification readiness

**NATIVE ACQUISITION ELIGIBLE** requires: exact isolated target and intended-topology difference register; accepted installed schema; complete source/build/running/storage association; actual effective least-privilege proof; reviewed standalone collector artifact and independent startup/capability evidence; actor inventory/accepted writer consistency; legitimate population/visibility basis for requested scope; fixed approved manifest with queries/mechanisms, bounds, privacy, identity and abort rules; authenticated review with no unresolved prerequisite.

Eligibility is scope-specific. R1-only evidence cannot imply R2 or R4 eligibility. An owner waiver cannot replace technical facts. **EXECUTION AUTHORIZED** additionally requires a separate authenticated approval for the exact eligible target, artifact/manifest digest, R scope, principals, operator, observation window, bounds and closure/escalation procedure, with all attestations still valid and no drift. Only then may minimal binding verification precede substantive acquisition. Neither state is reached.

R3/R5/R6/R7 require independent controlled-qualification approvals and applicable earlier evidence. Read-only collector privileges must not be upgraded for those campaigns. A later qualification pass remains target/version/window-scoped and never automatically proves Production.

## 16. Adversarial review and delivery boundary

The companion ADVERSARIAL-REVIEW covers A–M. All attacks remain OPEN or BLOCKED pending real evidence; proposed controls are not proven mitigations. TOPOLOGY, SECURITY, ATTESTATION-MAP and CLOSEOUT are part of this specification. Only six requested Markdown files are created. No other implementation, environment, memory or historical report file is changed.

The next step is separately authorized owner/operator infrastructure provisioning and evidence preparation, not native collection or Health closure.

```text
Qualification Environment = DESIGN ONLY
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
