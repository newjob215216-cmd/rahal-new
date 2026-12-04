# Pre-entry attestation design for R1/R2/R4

**Status: PRE-ENTRY ATTESTATION DESIGNED — prerequisites not attested.**

**NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-PRE-ENTRY-ATTESTATION-FOR-R1-R2-R4-POWE_1791295525421.txt`. Plan/documentation only. This document defines evidence to be supplied and reviewed; it does not collect that evidence, inspect credentials, create a collector, connect to a database, execute SQL or change any target.

## 1. Target identity: three distinct identities

Every supplied artifact needs an authenticated operator/issuer, observation time in UTC, acquisition scope/mechanism, content digest, provenance reference, limitations and a validity/drift condition. A hash protects artifact identity; it does not prove the artifact's claims or origin. Authentication may use an established operator approval channel or verifiable signed record; no signing infrastructure is assumed.

| Identity | Minimum prerequisite evidence | Insufficient substitutes |
|---|---|---|
| Workspace | Repository/revision, dirty-tree manifest and full scoped path/hash manifest; documentary candidate root and deterministic tree-hash algorithm | Repository name, task status, an old HEAD |
| Installed target | Operator-designated **nonproduction** environment ID; provider/project/service/resource identities; exact database name; PostgreSQL cluster/instance identifier where available; server version; endpoint/proxy/TLS routing binding; namespace and installed revision/object manifest | DATABASE_URL variable name, accessible hostname, source migrations, workspace DB label |
| Running release | Actual process/deployment/build/artifact identity and storage binding; candidate/source digest association or explicit incompatibility/not-deployed finding; relevant jobs/old releases included | Current checkout, candidate folder or an intended future deployment |

The operator must distinguish an intended release from an actually running release. If the candidate is not installed, say so; never label workspace behavior candidate behavior. An absent running candidate may be legitimate for a scoped structural observation, but any applicability limitation must be accepted explicitly before acquisition. It cannot satisfy the candidate-applicable population or cutover claim by implication.

An instance identifier, when unavailable, must be marked unavailable with provider/operator explanation and an independently reviewable equivalent binding sufficient to exclude stale/replaced instances. A database name alone is not unique. If identity cannot be distinguished sufficiently, entry stays BLOCKED. No provider or equivalence is invented here.

The attestation records restore/clone/replacement lineage and observation interval. “Immutable evidence” means an immutable record of observations, not a promise that the target never changes. Replacement, restoration, routing changes or unaccounted drift invalidate the association.

## 2. Database/schema binding and the pre-entry sequence

### Stage A — prerequisite package, before collector startup or connection

An authorized owner/operator supplies **already legitimately obtained** attestations or authoritative administrative records, with provenance:

1. Exact nonproduction target/database/provider/instance routing binding.
2. Installed schema/revision attestation tied to that target and observation window: applied-migration ledger where present, checksums, structural/object manifest and any unapplied, manually altered or unknown state.
3. Source/candidate/build association, including intended versus installed differences.
4. Effective privilege proof, collector/startup proof and writer-condition evidence described below.
5. Frozen acquisition manifest, bounds, evidence handling and separately scoped owner/execution approval.

This design does **not** authorize an operator to run new database/admin commands to generate missing prerequisites. If those records do not exist, obtaining them needs its own legitimate, explicitly authorized process. The collector cannot bootstrap its own eligibility by opening an unapproved connection.

Applied migration names/checksums alone do not prove the resulting current object definitions; source files prove neither. Stage A needs a sufficiently trustworthy installed binding to identify what is being approached, not advance PASS judgments on the detailed R1 facts.

### Stage B — eligibility review, still no native work

Reviewer verifies provenance, scope, complete identity links, permissions and all safety controls. Unfilled fields, stale/contradictory evidence or inaccessible provenance block eligibility. Owner consent is necessary but cannot substitute for a technical fact. A proposed connection string is not acceptable as an identity attestation, and no secret is requested in chat.

“NATIVE ACQUISITION ELIGIBLE” means prerequisites have been evidenced for one exact manifest and target. It is **not execution authorization**. Both eligibility and a separate execution approval must exist before any connection.

### Stage C — future authorized collector's binding verification

Only after Stages A/B and separate execution approval may the reviewed collector start. It must validate the approved endpoint/transport/route binding before dispatching native queries, then perform only the approved minimal identity/schema/session binding checks before any substantive R1/R2/R4 query. These checks are native acquisition and are not performed or authorized here.

Any mismatch stops collection; the collector does not learn a new target and silently adopt it. It never repairs revision drift or regenerates its approved manifest. Where transaction/session consistency is needed, its exact semantics must be separately reviewed in the manifest; no witness-building transaction, lock experiment or concurrency test is allowed.

Pre-query evidence is Stage A/B evidence, not a claim that the collector has already verified native state. Stage C confirms or rejects it. This separation avoids a circular demand to query an unknown database before being allowed to query it.

## 3. Effective read-only boundary

The owner/operator must provide target-bound evidence of the **effective** role/privilege graph, not a username or a connection option. It must cover:

- Login identity, effective role and all inherited/membership/SET ROLE paths, including PUBLIC grants and default privileges relevant to this window.
- No superuser, role/database creation, replication or other administrative escalation; no relevant database/schema/table/function ownership enabling alteration or grant escalation.
- No INSERT, UPDATE, DELETE, TRUNCATE or column-level write grants; no CREATE/DROP/ALTER authority through ownership, memberships or delegated administration. Database/schema CREATE and temporary-object capabilities must not offer a write escape.
- No execution paths to mutating, security-definer, extension, foreign/external-access or repair/recovery functions/procedures; inspect reachable view/function dependencies, not just top-level SELECT syntax.
- No file/program execution, server-side import/export or equivalent indirect write capability; large-object or extension capabilities must be assessed where exposed.
- Narrow approved metadata and population SELECT access; row-level visibility restrictions explicitly accounted for so hidden rows cannot silently improve the denominator.
- A reviewed effective read-only session/transaction guard as defense in depth, not the sole restriction; privileges and the execution allowlist must remain decisive if a configurable guard can be changed.

The intended collector principal must be **incapable of the forbidden data/DDL/repair actions within the approved boundary**. A superuser, owner or write-capable principal with a “we will only SELECT” promise fails. No destructive negative permission probes may be used under acquisition authorization. Existing legitimate privilege/control evidence is required; missing proof blocks entry.

A database role alone cannot prevent application-side writes. The collector's process must have no application bootstrap, Health HTTP path, migration CLI, repair helper or credentials/network capabilities that enable another write path. Invocation of side-effecting functions, advisory locks or provider actions is excluded even if submitted through SELECT-like syntax. Migration capability is excluded through both effective privileges and the executable/dependency/command boundary.

No role is created, privileges revoked, connection option changed or database configured by this design.

## 4. Startup safety

Required evidence package:

1. Exact collector source and executable/container-or-package artifact identity **if applicable to the actual environment**, dependency/driver versions and hashes, launch command and approved arguments. No new packaging technology is prescribed.
2. Reviewed call/import graph and all initialization hooks showing no app import/startup, migrations, recovery, cleanup, cache initialization, worker/scheduler setup, account/state provisioning or Health persistence.
3. Independent evidence from the actual execution mechanism/operator about launch hooks, environment injection, driver initialization SQL, provider connection hooks and background services. Source inspection establishes intent only.
4. Exact capabilities available to the process, including filesystem output scope, executable allowlist, network targets and secret-access scope, without disclosing values.
5. Explicit owned-connection lifecycle and local evidence-write plan; no target-data cleanup, rollback-based repair, process termination of other actors or migration recovery on errors.

A previously vetted artifact may supply startup evidence only with exact artifact/environment association and scope; a disposable fixture or mock cannot prove deployment behavior. If actual startup/hook behavior cannot be substantiated independently before this collector runs, entry remains blocked; this document does not authorize a rehearsal.

## 5. Background-writer condition

Inventory each actor class separately: API processes/replicas, workers, schedulers, cron jobs, background services, migration workers, administrative jobs/connections and external/provider actors. Record authority responsible for inventory, process/version/storage linkage, activity/schedule visibility, observation window and completeness limitations.

| Classification | Required meaning | Acquisition consequence |
|---|---|---|
| KNOWN QUIESCENT | Positive scoped control-plane/operator evidence covering identified actors and a defined interval, with a stated way to detect loss of the condition | May support only conclusions whose required interval and actor scope are covered |
| NOT OBSERVED | Reviewed observations contained no activity, but existence/visibility/completeness not established | Never treated as absent or quiescent |
| UNKNOWN | Identity, scope, activity, permissions or visibility unavailable | Blocks every conclusion that requires exclusion of that actor |

A writer explicitly included in a separately accepted observational scope is recorded as **KNOWN ACTIVE / IN-SCOPE**, not quiescent. Its permitted effects, observation consistency and invalidation rules must be explicit. This exception does not authorize manufactured contention or permit a moving population to be called an exact stable denominator.

For R1, schema-changing actors and target replacement must be accounted for throughout relevant observation. For R2, all population/eligibility-changing actors require an accepted consistency basis. For R4, the actual issuer inventory must include capable-but-currently-idle actors, old versions and external administration. A quiet log sample cannot establish an exhaustive roster.

Provider maintenance visibility may be limited. Record that limitation rather than requiring an invented universal gateway or claiming absolute quiescence. If a required inference depends on unavailable exclusion/consistency evidence, that inference and its gate stay blocked. No job is stopped or disabled by this plan.

## 6. Pre-first-query evidence manifest

Before any native query—and before connection, for pre-entry items—the immutable approved manifest must record:

| Field | Required record |
|---|---|
| Time | UTC creation/approval times, observation windows and clock/provenance source; no invented numeric TTL |
| Environment | Exact nonproduction designation and operator approval reference |
| Database | Provider/resource/database/instance identity and endpoint/proxy binding; no secrets |
| Schema | Target-bound installed revision/object evidence digest, scope and discrepancies |
| Source/candidate | Workspace revision plus dirty-tree manifest, candidate tree/hash algorithm and actual build association |
| Role class | Effective principal class, privilege-proof digest, membership/ownership limits; no passwords/tokens/URLs containing credentials |
| Read-only proof | Independent access controls plus collector allowlist and process capability boundary |
| Writer condition | Per-class classification, interval, exceptions and completeness limitations |
| Collector | Source/binary/dependency hashes, launch identity, startup review and independent evidence |
| Manifest identity | Immutable manifest ID/digest, authenticated approving authority and evidence chain; artifact references resolve to fixed contents |
| Acquisition scope | Exact R item, approved query/mechanism allowlist, parameters and selected objects/population definition |
| Bounds | Approved statement/result/resource/time limits, completeness/truncation handling and cancellation/disposal rules, with justification; no arbitrary values selected here |
| Handling | Allowed fields, redaction, private storage/access rules and local output destinations; no invented legal retention or encryption guarantee |
| Stop/approval | Eligibility decision, separate execution authorization, abort rules and responsible escalation contact |

The first native verification records are appended as new, linked evidence; they do not overwrite pre-entry claims. Query hashes, raw/decoded result types, collection timestamps, results, errors, completeness and limitations accompany every later observation. No role/target/manifest fallback. Any privacy-required redaction must preserve auditable linkage without publishing owner identifiers.

## 7. Immediate-stop conditions

Stop before further queries or substantive collection on: environment/target mismatch; database mismatch; schema/revision mismatch; source/candidate/build mismatch; unexpected privilege or role escalation; unexpected writer; hidden startup; migration/recovery; cleanup; unexpected mutation; ambiguous provider/runtime/route identity; manifest or collector drift.

Also stop on incomplete/unverifiable required evidence, unauthorized endpoint/redirect/failover, expired or invalidated approval conditions, unexpected side-effecting statement/hook, evidence export beyond scope, exceeded bounds, silently truncated denominator/roster, or connection uncertainty that defeats identity/consistency.

Stop means no retry, target switch, repair, fixture creation, compensating write, privilege alteration, forced transaction termination or automatic resumption. Record the reason and last acknowledged step. Use only the separately approved closure/disposal procedure for the collector's own resources; do not claim disposal, rollback or no mutation without evidence. No R6 fault/ACK qualification is implied. Unauthorized/unknown effects must remain explicit.

## 8. Narrow future collector contract

This is a specification, not executable code or an implemented collector:

1. Load only the fixed approved manifest and supplied attestations; reject missing/changed items **before connecting**.
2. Require exact eligibility and separate execution authorization for the named R1/R2/R4 scope.
3. Launch only the reviewed standalone artifact with least privileges/capabilities and no application imports.
4. Bind to the one approved nonproduction target; no environment-variable discovery, alternate DB, production fallback, silent proxy redirect or replica substitution.
5. Verify binding under the approved minimal native sequence; abort on mismatch before substantive acquisition.
6. Execute only reviewed read-only queries/mechanisms: R1 structural metadata; R2 explicitly defined legitimate population with complete denominator and reason-coded exclusions; R4 approved control-plane/runtime issuer observations plus separately labelled source inventory.
7. No arbitrary SQL, user-defined mutating function invocation, Health endpoint, test runner, migration/repair/cleanup tool, fixture, REINDEX, concurrency, interruption or fault-injection path. R3/R5/R6/R7 excluded.
8. Bound resources/results without silently reducing coverage. If pagination is necessary, its approved consistency mechanism must preserve an exact scoped observation; otherwise report incomplete/BLOCKED, not PASS.
9. Write only authorized evidence artifacts, not target/application caches. Maintain source-derived, installed-state-derived and runtime-observed distinctions.
10. Close owned resources only under the approved normal lifecycle, finalize evidence, classify limitations and stop. No automatic repair, retry, acquisition escalation or design selection.

State progression: **DESIGNED → PREREQUISITES SUBMITTED → REVIEWED ELIGIBLE → SEPARATELY EXECUTION-AUTHORIZED → BINDING VERIFIED → BOUNDED ACQUISITION**. Each transition requires evidence; failure leads to BLOCKED/STOPPED, never directly to acquisition. No state beyond DESIGNED is reached by this task.

## 9. Exact owner/operator evidence needed next

Supply a nonsecret package containing:
1. Authenticated target designation and provider/database/instance/routing/replacement-lineage records.
2. Legitimately obtained installed schema/revision/object attestation tied to that same target.
3. Workspace/candidate/build hashes and actual running-release/storage association, including mismatches and old issuers.
4. Effective role/privilege/membership/ownership/function-capability evidence proving the required read-only boundary.
5. Collector artifact/launch/dependency identity, startup inspection and independent actual mechanism/hook evidence.
6. Complete scoped actor inventory with KNOWN QUIESCENT / NOT OBSERVED / UNKNOWN distinctions and any explicitly approved active observation.
7. Frozen query/mechanism, population, bounds, evidence-handling, abort/disposal manifest.
8. Authenticated review of those prerequisites and separately scoped execution authorization.

Do not send secrets in chat. Missing technical evidence is not replaced by an owner's assurance or waiver. These records are not invented, acquired or requested through a native tool here.

## 10. Stop rule and retained status

**NO NATIVE ACQUISITION IS AUTHORIZED BY THIS DOCUMENT.**

R1/R2/R4 remain BLOCKED. Health V9 remains OPEN; H5 NOT STARTED; G22/G23 NOT EXECUTED; AP01 BLOCKED. H3/H4 and G11/G49 retain their prior scoped closure. Frozen 9.0.0, Option B, exact T, epochs, STORED/LIVE_ONLY, immutable history and acknowledged authority remain unchanged. No protection architecture is selected.
