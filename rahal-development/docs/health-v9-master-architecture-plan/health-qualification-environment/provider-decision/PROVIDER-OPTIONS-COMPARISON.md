# H4 infrastructure provider options — owner decision package

**Decision preparation only. No provider selected, evaluated live or provisioned.**

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-H4-INFRASTRUCTURE-PROVIDER-DECISION-PAC_1791300384086.txt`. Requirements are those already retained in the parent Health Qualification Environment design/security/topology/attestation documents and `../../h4-native-pre-entry-attestation/PRE-ENTRY-ATTESTATION-DESIGN.md`.

**NO PROVISIONING OR NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.** A recommendation is neither owner acceptance nor permission to acquire missing provider facts.

## 1. Scope and evidence boundary

Compare infrastructure **directions**, not named products with verified feature sets:

- **A — Dedicated managed PostgreSQL provider/environment:** database-focused managed PostgreSQL, plus a separately identified compatible application/runtime boundary and independent evidence custody.
- **B — New isolated Railway project/service:** a completely new project/service/resource/access/storage boundary. Database and runtime association must be evidenced; no co-location or capability is assumed.
- **C — Other managed PostgreSQL infrastructure:** another owner-specified managed PostgreSQL/runtime arrangement, evaluated against the same requirements. It is not a self-managed/fake-database exemption.

These categories overlap technically; a concrete managed PostgreSQL offering could be considered under more than one organizational direction. A emphasizes a database-first, portable contract; B names a platform direction; C reserves another arrangement. A category label proves no capability.

Only local text/path inspection and preservation hashing were used. No live configuration, environment-variable value, secret, cloud API, dashboard or external research was accessed. A missing repository fact remains UNKNOWN; no research around that gap occurred.

### Available repository evidence

| Reference | Established source fact | What it does not establish |
|---|---|---|
| `lib/db/src/index.ts:1–14,57–60` | PostgreSQL Pool through `pg`, Drizzle node-postgres and a runtime connection-string reference | Actual endpoint/role, session semantics, collector safety or provider capability; module was not imported |
| `lib/db/drizzle.config.ts:7–13` | PostgreSQL dialect, schema/migration paths and connection reference | Installed migration state or safe execution; config was not run |
| `lib/db/package.json:10–19,21–30` | Migration/push/phase commands and dependency declarations, including `pg` range `^8.22.0` | Installed/running dependency version, collector privileges or command authorization |
| `lib/db/migrations/0004_slow_patriot.sql:56–63` | `btree_gist` is declared for an ownership-period exclusion constraint | Extension installed on any candidate, complete dependency inventory or provider permission |
| `artifacts/api-server/src/lib/deploymentRuntime.ts:1–7` | Provider-neutral deployed-runtime signal with existing production-mode/Replit compatibility inputs | Replit hosting is required, any actual deployment state, or permission to alter those inputs |
| Parent `HEALTH-QUALIFICATION-ENVIRONMENT-DESIGN.md`, §§2–4,8–15 | Accepted documentary requirements for native semantics, identity, lineage, population and portable boundaries | Any provisioned target, installed candidate, major version or available safe collector |
| Parent ATTESTATION-MAP and retained pre-entry design | Eligibility, execution and minimal binding checks are separate stages | Prerequisites supplied or native entry permitted |
| Retained R1/R2/R4 reports and H4 evidence matrix | Structural/population/runtime facts remain blocked; source differs from installed proof | Exact denominator, effective role, native roster or target behavior |

The tracked-path search for provider/deployment references and the above inspected files yielded no binding for a new qualification provider or organizational requirement to choose Railway. This is a bounded source observation, not proof that no configuration exists anywhere.

## 2. Evaluation method — qualitative weighting, no invented score

Use a **non-compensating priority order**, not invented numerical weights:

1. **Mandatory safety/evidence gates:** unchanged PostgreSQL/application contract, isolation, identity/lineage/routing, effective least privilege, schema/session observability, source/build/runtime/storage chain, collector safety and legitimate population/roster completeness. Failure rejects the target or limits the supported claim; convenience cannot offset failure.
2. **Mandatory future-operability gates:** separately authorized controlled qualification support, independent evidence custody, credential separation and safe retirement/rebuild. Missing facts prevent asserting readiness.
3. **Preference criteria:** minimal coupling, portable operation, understandable responsibilities and manageable complexity. Consider only among concretely evidenced acceptable candidates.

**Why this weighting:** a wrong database, write-capable collector or incomplete denominator invalidates Health evidence regardless of cost, familiarity or ease of deployment. Optional convenience is not evidence.

Classification meanings:

- **STRONG:** specifically supported favorable engineering evidence for the claim, not marketing.
- **ACCEPTABLE:** evidenced satisfaction of its stated requirement, with declared limits.
- **LIMITED:** a evidenced boundary supports only a narrower claim.
- **UNKNOWN:** repository evidence does not establish the property.
- **BLOCKED:** missing/failed prerequisite prevents selection-as-verified, provisioning readiness or the relevant native conclusion.

Requirements alone are not evidence of satisfaction. The common RAHAL PostgreSQL interface is **ACCEPTABLE as a source compatibility starting point**, not proof that A, B or C meets it. All provider-specific capabilities below remain UNKNOWN. No weighted numeric total or demonstrated provider ranking exists.

## 3. All 26 criteria

For A, B and C, UNKNOWN means **REQUIRES PROVIDER EVIDENCE**, accompanied by target/runtime/operator evidence where the property is not provider-owned. Nonsecret evidence must be authenticated and applicable to the proposed concrete offering. The priorities are GATE (mandatory evidence/safety), FUTURE GATE (mandatory before the affected future stage), and PREFERENCE (tie-breaker, never safety compensation).

| # | Criterion / priority | A | B | C | Available basis and exact missing evidence |
|---|---|---|---|---|---|
| 1 | PostgreSQL compatibility — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Source uses PostgreSQL/pg/Drizzle; need offered server version/native feature behavior, required extension support and accepted application contract match |
| 2 | Match intended production major — GATE | UNKNOWN | UNKNOWN | UNKNOWN | No intended production baseline attested; need owner baseline, offered major/minor and justified topology/version difference register |
| 3 | Dedicated resource/database isolation — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Design requires independence; need concrete resource/access/storage/runtime boundaries. B specifically needs a new isolated project/service, not old Beta |
| 4 | Exact database/instance identity — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need provider/project/service/cluster-or-justified-equivalent/database bindings, timestamps and independently reviewable provenance |
| 5 | Restore/replacement lineage — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need replacement/clone/restore identity records, original-to-new lineage and invalidation mechanism |
| 6 | Routing/proxy/backend visibility — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Connection-string reference is not backend proof; need route/proxy/TLS/primary-replica binding and change/failover visibility |
| 7 | Effective least-privilege roles — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need effective memberships/PUBLIC/default/ownership/function/capability closure, not advertised role names |
| 8 | Genuinely read-only collector — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need no ownership/superuser/DML/DDL/repair/escalation or indirect write reachability, plus safe standalone execution boundary |
| 9 | Collector/app/admin/migrator separation — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need isolated principals, credentials and noninheritance of administrative capability |
| 10 | Schema/migration observability — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Source has migration tools only; need authorized ledger/checksums/manual-change and installed-revision evidence |
| 11 | Installed objects/constraints/indexes/triggers — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need transitive definitions, ordered FK actions/validation/deferrability, unique/partial/exclusion indexes and trigger enablement/bodies/ownership |
| 12 | Transaction/isolation observability — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need actual session/isolation/read-only/search-path/timezone/DateStyle evidence, acknowledged versus unknown outcomes |
| 13 | Connection/pool compatibility — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Source pg Pool only; need actual driver/parser/pool/proxy/affinity/settings/lifecycle semantics and accepted operation compatibility |
| 14 | Persistent storage identity — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need actual persistent resource/storage binding, relevant native durability/commit semantics and replacement continuity; no durability guarantee invented |
| 15 | Background-writer visibility — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need process/job/queue/cron/CLI/admin/external capable-actor roster, schedules and interval/completeness limits |
| 16 | Provider maintenance visibility — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need scope/records/limitations for maintenance, routing/replacement and material unobservable actors; no universal quiescence assumption |
| 17 | Legitimate runtime issuer inventory — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need approved safe control-plane/runtime observations linked to releases, storage/capabilities and active/disabled/old/unknown issuers |
| 18 | Legitimate nonproduction population preparation — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need supported workflow/import mechanism, authorized write phase, privacy/provenance and complete target denominator; no synthetic fixture shortcut |
| 19 | Evidence custody outside database — FUTURE GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need independently accessible artifact store, authenticated integrity/provenance/access controls and approved handling; provider backup alone insufficient |
| 20 | Portability — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Existing protocols are a starting point; need actual offering/runtime/export/configuration design showing no provider-specific Health changes |
| 21 | Provider lock-in risk — PREFERENCE | UNKNOWN | UNKNOWN | UNKNOWN | Need concrete proprietary API/role/proxy/storage/export dependencies and exit constraints; no claim A intrinsically eliminates lock-in |
| 22 | Operational complexity — PREFERENCE | UNKNOWN | UNKNOWN | UNKNOWN | Need concrete runtime/database/custody operations, owners, cost/region/support needs and recovery/retirement obligations; no price or staffing estimate invented |
| 23 | Qualification credential isolation — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need unique environment/principal secret-reference scopes and access/rotation design; no secret values |
| 24 | Exact source/build/running-release association — GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need authenticated source/candidate/build/executable/runtime/storage chain; Git commit or provider release label alone insufficient |
| 25 | Later R3/R5/R6/R7 support — FUTURE GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need permitted isolated controlled writes/competition/maintenance/transport fault/expiry mechanisms, bounds and independent inspection under new authorization |
| 26 | Retire/rebuild without losing sole proof — FUTURE GATE | UNKNOWN | UNKNOWN | UNKNOWN | Need ownership registry, renewal/decommission authority and independent evidence export/custody before replacement/deletion |

Current native readiness is **BLOCKED for all three**. That is a prerequisite finding, not an assertion any provider is inherently incapable.

## 4. Direction-specific engineering assessment

The following strengths/weaknesses describe proposed organizational structures, not verified provider features.

### A — Dedicated managed PostgreSQL provider/environment

- **Strengths:** expresses the portable database contract directly; permits evaluation without inheriting old platform/runtime history; database and runtime identities are made explicit rather than bundled implicitly.
- **Weaknesses:** still needs a separately identified application runtime, routing/network/credential coordination and independent evidence custody. A database-only purchase cannot establish R4 or source/build association.
- **Available evidence:** common PostgreSQL source interface and dedicated-environment requirements; no concrete supplier, major version, role model or resource evidence.
- **Missing evidence:** all 26 concrete criteria, plus selected runtime and database-to-runtime operator responsibility.
- **Qualification/runtime risks:** proxy/session behavior, hidden maintenance and identity changes may prevent claims despite standard PostgreSQL branding.
- **Portability/lock-in risks:** proprietary branching, pooling, IAM or export semantics could bind operations; prevent entry into scoring/identity/authority, and assess exit paths.
- **Security risks:** cross-service credential transport and incorrect administrative-role use; enforce separated secrets and effective privileges.
- **Schema-observation risks:** managed permissions or metadata visibility may not expose complete dependencies; declared extension availability is not installed proof.
- **Issuer/cutover risks:** split runtime/database inventory can miss old external issuers. Complete storage-capability linkage is required.
- **R2 risks:** new database may be empty or only fixtures; supported deployment-population preparation and consistent full accounting are required.
- **R3/R5/R6/R7 implications:** controlled maintenance/fault/inspection capability may be restricted; do not assume DB focus grants it. Separate scope/principals required.

### B — New isolated Railway project/service

- **Strengths:** provides a concrete platform direction for the owner to evaluate and a clearly named new-boundary requirement; a unified administrative arrangement could simplify association **if evidenced**, not because of familiarity.
- **Weaknesses:** strongest historical-confusion risk; “new service” must not retain old project/storage/access/writer boundaries. No current live platform capability was established.
- **Available evidence:** owner brief permits this conceptual option but expressly excludes historical Railway Beta / Competition; repository inspection supplies no new-target binding or organizational mandate.
- **Missing evidence:** all 26 criteria for the new arrangement, independent new identities, actual database persistence/management model and runtime/storage association.
- **Qualification/runtime risks:** undisclosed routing/storage/maintenance or hooks; no assumption of safe runtime diagnostics, persistent volume guarantees or PostgreSQL role restrictions.
- **Portability/lock-in risks:** platform release/secret/volume/proxy mechanisms could become operational dependencies; keep them external to business protocols and evidence interpretation.
- **Security risks:** historical credentials, project permissions or inherited deployments accidentally reused; new isolated principals/resources with proof are mandatory.
- **Schema-observation risks:** a platform service label says nothing about native definitions, revisions, extension support or effective isolation.
- **Issuer/cutover risks:** old Beta/Competition replicas/jobs/administrators retain access or releases are misidentified; no silent inheritance or automatic roster trust.
- **R2 risks:** copied historical data or direct fixture seeding is mislabeled legitimate new-target population; traceable authorization/provenance and denominator are required.
- **R3/R5/R6/R7 implications:** determine what controlled interruption, REINDEX/lock scenarios and independent terminal inspection are actually permitted; any missing mechanisms limit qualification.

### C — Other managed PostgreSQL infrastructure

- **Strengths:** permits owner-aligned infrastructure satisfying the same neutral contract; may fit a separately evidenced future production topology without precommitting to A/B organizational packaging.
- **Weaknesses:** broadest specification uncertainty until a supplier/runtime/access/storage arrangement is named; broader choice is not better evidence.
- **Available evidence:** accepted managed-PostgreSQL requirements and portable source boundary only; no actual offering or target.
- **Missing evidence:** all 26 criteria and a concrete operating model, management responsibility and production-topology comparison.
- **Qualification/runtime risks:** administrative boundaries or monitoring are fragmented; metadata and issuer identity may be inaccessible even if PostgreSQL is compatible.
- **Portability/lock-in risks:** custom IAM/network/backup/extension integrations may couple operations; no custom Health semantic adaptation allowed.
- **Security risks:** unreviewed account hierarchy, shared enterprise credentials or inherited ownership; strict role/environment separation needed.
- **Schema-observation risks:** external migrations/manual administration bypass expected ledger; installed-object observations must remain authoritative.
- **Issuer/cutover risks:** external schedulers/legacy services invisible to local inventory; unknown actors block required exclusivity conclusions.
- **R2 risks:** imports are convenient but provenance/access/configuration/epoch accounting may be unresolved; no silent filtering or customer-copy default.
- **R3/R5/R6/R7 implications:** owner must demonstrate separately authorized controlled campaign capability rather than assuming broad administrative access is legitimate test permission.

## 5. Weighted conclusion and recommendation

| Assessment layer | A | B | C |
|---|---|---|---|
| Common application interface | ACCEPTABLE source starting point only | ACCEPTABLE source starting point only | ACCEPTABLE source starting point only |
| Provider-specific mandatory gates | UNKNOWN | UNKNOWN | UNKNOWN |
| Target-specific native readiness | BLOCKED | BLOCKED | BLOCKED |
| Evidence-backed superiority over another provider | UNKNOWN | UNKNOWN | UNKNOWN |
| Fit to proposed neutral organizational direction | Recommended conditionally, not scored as proven | Viable alternative if its new boundary and all gates are evidenced | Viable alternative once concrete arrangement and all gates are evidenced |

**Recommend direction A: a dedicated managed PostgreSQL qualification environment, with explicitly associated independent runtime and evidence custody.** The rationale is a database-first neutral contract, clear separation from Development/Beta/Production and avoidance of premature platform coupling. It is not evidence that any unnamed managed PostgreSQL supplier has better roles, observability, durability, cost or fault support than Railway or C.

This is a conditional architectural preference. Do not finalize a concrete provider as technically accepted while critical selection facts remain unknown. If later supplied evidence favors B or C under the same mandatory gates, the owner may accept that alternative without changing Health. A cannot win by default merely because B/C are unfamiliar.

For unmet critical properties: **REJECT / LIMIT EVIDENCE**, never **MODIFY HEALTH TO FIT PROVIDER**. No scoring, Option B, exact server-authoritative T, STORED/LIVE_ONLY, epoch/history, authorization/freshness, acknowledged terminal authority, AI or G11/G49 semantics change is proposed.

## 6. Historical Railway exclusion

Historical RAHAL Beta / Competition Railway infrastructure is **not a candidate**. Its purpose/provenance does not establish a fresh qualification boundary. Renaming, adding a service or reusing a resource does not prove isolation. Historical credentials, writers, storage, releases, deployment history and evidence may not be silently inherited.

No access to that environment occurred. If B is selected later, independent new project/service/resource/access/storage identity must be evidenced, including proof that old releases and credentials cannot participate in the new target.

## 7. Owner decision section

### RECOMMENDED OPTION

Option A, conditionally, as the infrastructure direction described above. **OWNER DECISION REQUIRED.**

### RATIONALE

Prioritize portable native PostgreSQL, explicit identity and least privilege, real evidence strength and a clean new boundary. Keep runtime association and custody explicit. No numerical ranking or provider guarantee supports a final vendor award today.

### KNOWN TRADE-OFFS

Database-first organization requires runtime/network/operator coordination. B may offer a simpler administrative arrangement only if evidenced but has additional historical-confusion controls. C may align with future production infrastructure only if that topology is supplied. Actual costs, support, regions, version offerings and operational complexity are UNKNOWN.

### REQUIRED PROVIDER-SPECIFIC EVIDENCE

An authenticated nonsecret capability/limitations dossier covering all 26 criteria, proposed server/runtime/proxy/storage topology, identity/restore lineage, effective least-privilege design, visibility and controlled campaign constraints. It must distinguish provider statements from target facts, and declared capabilities from installed observations. Supplier marketing alone does not satisfy native gates. Acquiring additional evidence is separate authorized work; this package does not request secret values or authorize dashboard/API/native access.

### REQUIRED OWNER DECISIONS

Choose direction or hold; identify a concrete proposed supplier/arrangement; supply intended production-major/topology baseline; designate accountable infrastructure/runtime/release/security/evidence owners; set approved budget/location/privacy/operational constraints without inventing them; decide evidence limitations acceptable for explicitly bounded claims; approve each later stage separately.

### RISKS ACCEPTED

**None newly accepted by the agent.** Proposed owner-reviewable trade-offs: multiple administrative surfaces, evidence preparation effort, and explicit bounded conclusions for optional visibility limits. Acceptance must name limitation, scope and residual impact; it cannot waive required technical facts.

### RISKS NOT ACCEPTED

Wrong/ambiguous target, inherited old Beta boundary, production credential reuse, write-capable collector, unproven source/runtime linkage, hidden startup, silent denominator gaps, fixture substitution, missing material issuer visibility, automatic Production proof promotion, provider-specific Health semantics or permission inferred from selection.

### Decision choices — all unselected

| Owner response | Meaning | Does not authorize |
|---|---|---|
| **OPTION A — ACCEPT** | Approve dedicated database-first direction subject to evidence of the concrete supplier and runtime | Provisioning, schema, deployment, population or native access |
| **OPTION B — ACCEPT** | Approve evaluation/selection direction for a completely new isolated Railway boundary, subject to critical evidence | Historical Beta reuse or any resource creation/access |
| **OPTION C — ACCEPT** | Approve a named alternative managed-PostgreSQL arrangement subject to the same gates | Unspecified infrastructure, weaker safety or implementation |
| **DEFER / HOLD** | Make no selection; obtain legitimately authorized nonsecret evidence or clarify owner baseline | Research/access/provisioning by implication |

No choice is accepted here. Direction acceptance is not final technical supplier acceptance when critical selection evidence is missing. The future stage boundaries are specified in PROVIDER-PROVISIONING-READINESS.

```text
Provider Decision = DOCUMENTED
Provider Selected = OWNER DECISION REQUIRED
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
