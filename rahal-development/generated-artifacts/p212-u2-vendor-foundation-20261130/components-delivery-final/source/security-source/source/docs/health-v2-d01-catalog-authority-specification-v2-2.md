# Health V2 — server-driven catalog and exact authority contract, V2.2

**Normative design document only; NOT IMPLEMENTED. No implementation authorization.** This revision responds to R1–R9 of the [third adversarial review](health-v2-d01-catalog-authority-specification-v2-1-adversarial-review.md). MUST, MUST NOT and SHALL constrain a future independently reviewed implementation; they do not describe current functionality, approve policies or authenticate evidence.

## 1. Incorporation, precedence and unchanged boundaries

The entirety of [V2.1 §§1–26](health-v2-d01-catalog-authority-specification-v2-1.md), including its claim closure matrix, typed vocabulary, full `AuthorityDecisionKey`, namespace-qualified `SourceRef`, ordered eligibility gates, default privacy matrix, migration constraints, acceptance cases and pilot outcomes, is incorporated normatively. V2.1's incorporation of V2 remains effective. V2.2 controls where more specific and may only strengthen safety. Historical version/status footers describe their respective documents, not this revision. A conflict not resolved by a more specific rule MUST deny the affected authority-dependent operation pending review, never relax an earlier boundary.

The [D01 closure audit](health-v2-d01-catalog-authority-closure-audit.md) remains the current-state baseline. This document does not choose a formula, calibrate a profile, approve an evidence tier, enact a retention policy, perform a migration or establish present implementation readiness.

In particular:

- `GLOBAL` is an internal grouping, not worldwide applicability; `Standard` is internal taxonomy, not an OEM trim. Language role requires V2.1's explicit reviewed determination; only an approved versioned policy may exempt OEM product-language applicability when the stored language is a UI/publication locale. No locale default waives unresolved material applicability.
- Individual `VERIFIED` claims, `supported=true`, internal IDs/FKs, source hosting/checksums, owner statements, workshop submissions and catalog selection never equal full scoped `OEM_VERIFIED`.
- Full authority requires V2.1's jointly scoped mandatory claims, exact printed OEM code and reviewed joint mapping, source authentication, lawful use, conflict resolution and distinct human verifier and approver bound to the same immutable candidate set. No core identity waiver, transitive alias shortcut or latest-edition supersession assumption is permitted.
- An `IMMATERIAL` decision requires positive bounded evidence for the exact distinction, neighboring offerings and authorized profile domain. Silence, unknown boundaries or an ordinary reviewer note cannot waive it. Cross-system unresolved identity never proves disjointness.
- AI never authorizes; billing never changes truth. No broad row-level OEM_VERIFIED badge is permitted.
- Profile publication, assignment, bike identity, installed generation and physical inference remain separate. Catalog alone never proves physical installation. Gate order remains exact configuration → scoped profile/fitment → actual bike/component → Health. Upstream gates never call downstream gates.
- D01 domain and D02 calibration approvals remain necessary; D03 missing or unapproved identity/installation evidence remains `BLOCKED/INSUFFICIENT_EVIDENCE`. Unknown, missing, unsupported, stale or conflicting inputs never become zero, neutral, average or estimated physical condition.
- Legacy/null-FK bikes never auto-reconcile from labels or a VIN string. Reviewed prospective reconciliation does not reinterpret prior history. Health v9 history never changes; no V2 backfill.
- Decisions are append-only. Retired decisions never resurrect in place, including rollback. Historical `AS_EVALUATED` remains distinct from separately labeled `RECALCULATED_TODAY`.
- Former-owner private proof never transfers with a bike. V2.1's uniform prior-epoch suppression, grouped linkability assessment and role/consent restrictions remain mandatory.

Unchanged pilot conclusions: T-N5 `FLAG_IDENTITY_CONFLICT`; T-GW `TGW_CODE_CONFLICT_UNRESOLVED`; T-AT `TAT_EXACT_CODE_PARTIALLY_CONFIRMED`; T-MT `TMT_IDENTITY_PARTIALLY_ESTABLISHED`. None is promoted.

## 2. R1 — data evolution is not capability evolution

**Catalog is server-driven data. The mobile application is a generic consumer of catalog schemas and capabilities. Adding a motorcycle representable by the existing catalog schema, supported client capabilities and supported Health/component domains MUST NOT require a mobile app release.**

This guarantee covers new manufacturers/models, model years, variants, named markets, OEM codes, media, specifications, component generations and profile assignments expressible in those contracts. Publication and generic discovery/display/selection and consumption of already-supported features MUST require no React Native source change, motorcycle-specific branch, new APK, Play Store release, App Store release, client-side catalog rebuild, hardcoded per-model profile map or hardcoded per-model authority map. Routine additions MUST NOT require schema migrations or engineering involvement.

Bundled catalog truth is prohibited. Bundled generic icons, localization templates and schema parsers are permitted; bundled motorcycle records cannot define the available catalog, decide fitment or override server values. A local catalog is only a replaceable replica with provenance and freshness. New data cannot be rejected because its ID, year, label, code, image or model family was absent when the binary shipped. No static maximum model-year picker may prevent a schema-valid server year.

**DATA EVOLUTION** supplies values or assignments under existing semantics: no app release. **CAPABILITY EVOLUTION** introduces required parser, UI interaction, calculator, component/domain, permission or protocol behavior not already supported: app/backend engineering may be required. Encoding executable behavior as a remotely supplied “specification value” MUST NOT evade capability review. Profile parameters are data only within an already approved, bounded interpreter/calculator contract; arbitrary scripts are not data.

Five independent dimensions MUST be represented: (1) public visibility/selectability, (2) evidence/publication status, (3) scoped OEM authority and availability, (4) scoped profile applicability, and (5) actual bike physical-inference eligibility. Passing one does not imply any other. Safe searchable/selectable intake can remain visible while all authority and Health gates are blocked.

## 3. R3 — negotiated machine contract

### 3.1 Minimum handshake and compatibility window

Before bootstrap or authority-aware responses the client sends a versioned envelope:

`{handshake_version, client_contract_id, catalog_schema_ranges, ui_capabilities:[{id,version}], authority_contract_ranges, component_capabilities:[{domain_id,slot_contract_version,generation_contract_version}], calculator_contract_ranges, permission_capabilities:[{id,version}], max_page_bytes, max_media_bytes}`.

The server returns:

`{handshake_version, negotiated_catalog_schema, negotiated_projection_id, enabled_features:[{id,version}], disabled_features:[{id,reason,required_capabilities}], capability_registry_version, compatibility_policy_version, limits, catalog_head, sync_retention, authority_online_required:true}`.

Capability IDs/version semantics are immutable, machine-readable contracts with explicit dependency lists. The server enables a feature only when every required capability and dependency has a supported intersection. It MUST NOT infer capabilities from app name, model ID or subscription. The response pins the selected contract, not an unspecified “latest.” Unknown handshake major or absence of an intersection produces a typed incompatible-contract response; no speculative authority DTO.

A published schema major supports additive optional fields without changing the meaning of existing fields. Server publication MUST retain the selection projection for every supported negotiated major. The support registry records activation and sunset timestamps and MUST provide at least 365 days' support after a contract's activation and 180 days' announced sunset notice. Removing a contract is a separate capability lifecycle decision, never a consequence of an ordinary new motorcycle. Within this window the no-release guarantee applies to every compatible installed client. Unsafe pre-contract clients remain restricted to V2.1's selection-only DTO; if even that presentation is unsafe, that unsafe feature is suppressed, not falsely certified compatible.

### 3.2 Data/UI/authority/behavior classification

| Input category | Required treatment |
| --- | --- |
| Unknown catalog DATA value | Model/variant/market/code identifiers are opaque, nonempty server IDs, not client enums. Use remote plain-text display labels; preserve IDs exactly. Namespaced OEM codes retain exact printed spelling separately from lookup normalization. New IDs are accepted without upgrades. |
| Unknown optional field | Ignore its semantics while preserving known fields; never promote it to authority. It cannot be marked required by implication. |
| Unknown UI value | Use the protocol-defined generic icon/text or omit an optional decoration. A new required interaction disables that interaction only. Missing media is “Photo unavailable,” not an invalid motorcycle. |
| Unknown safety-critical AUTHORITY enum or missing required authority field | Treat authority as not provided for that client, disable the dependent authority feature and numeric inference. Never map to VERIFIED, ACTIVE, safe/default or the nearest known enum. Known catalog fields remain usable. |
| Unsupported component capability | Disable only that component feature and its dependent outputs; catalog browse and supported independent domains continue. No unsupported slot/generation may be guessed into an existing one. |
| Unsupported calculator/domain behavior | Do not execute or approximate that behavior. Disable dependent Health results; offer feature-specific upgrade only if a reviewed compatible implementation exists. |

Every feature DTO carries `{feature_id, contract_version, required_capabilities, state, payload}`. Unknown required capability, malformed safety payload or unmet transitive dependency fails that feature closed. A required field for an advanced feature cannot retrospectively make the base selection record invalid. The base projection always includes opaque record IDs, labels, publication/selectability state and a known safe explanation. Generic profile/slot/generation consumption is required for negotiated existing domains; client model-to-profile branching is forbidden.

Labels are escaped plain text; remote URLs are not code. Unsupported spec units/types are omitted with “Information unavailable,” never converted using guessed units. Unknown fields cannot create permission, evidence tiers or positive authority. Server authority gates run independently of the client's declarations.

## 4. Formal CATALOG_EVOLUTION_ELIGIBILITY gate

The gate is evaluated for each proposed immutable publication candidate and supported client contract, independently of OEM authority:

`CATALOG_EVOLUTION_ELIGIBILITY(candidate_hash, schema_contract, client_capability_set, server_capability_registry, supported_domain_contracts, projection_version)`.

Record inputs, versions, deterministic outcome, reasons, affected feature IDs and resulting base projection hash. Define:

- `B`: a valid, licensed, safe base selection projection is representable in the negotiated schema.
- `N`: the candidate requires any semantics not implemented in the approved server/client capability registry or approved domain contracts (including a new calculator, permission or required component behavior).
- `U`: the candidate's required advanced capabilities are implemented in the registry but missing from this client's negotiated set.

Evaluate in this exact order:

1. If malformed, unlicensed, unbounded or not safely base-projectable (`!B`), reject/quarantine publication with a validation error. This is a precondition failure, not a fourth eligibility value or an upgrade workaround.
2. If `N`, return `NEW_BEHAVIOR_REQUIRES_RELEASE`; no publication of enabled new behavior until separately reviewed app/backend capabilities exist. Base data may publish if `B`; the behavior stays disabled.
3. Otherwise if `U`, return `DATA_REQUIRES_CLIENT_CAPABILITY`; base visibility/selection and supported independent features remain available, only unsupported features require upgrade.
4. Otherwise return `DATA_ONLY_COMPATIBLE`; server publication and client synchronization are allowed without a mobile release, with guaranteed safe rendering and selectability when the separately declared selection state permits selection.

Optional ignored fields or decorations do not contribute to `N` or `U`. An unknown safety state affects the authority feature, not base visibility. Outcomes are per client contract, not a permanent motorcycle grade. `DATA_ONLY_COMPATIBLE` means representation and behavior compatibility, not that withheld data must publish or that withdrawn entries must be selectable. Evidence, lawful publication, authority, profile and physical-bike gates still apply independently. A failure of those gates MUST NOT be mislabeled “app upgrade required.”

## 5. R2 — catalog replication and publication

### 5.1 Independent clocks and identifiers

| Name | Deterministic meaning |
| --- | --- |
| `CATALOG_SCHEMA_VERSION` | Immutable major/minor serialization and field semantics; unrelated to data revisions. |
| `CATALOG_REVISION` | Strictly increasing unsigned logical sequence assigned once to each committed publication transaction; never decremented/reused. |
| `CATALOG_BATCH_ID` | Globally unique immutable publication/idempotency ID bound to one canonical mutation digest. Same ID/digest returns same commit; same ID/different digest is rejected. |
| `CATALOG_SNAPSHOT_VERSION` | Immutable tuple `(dataset_id, projection_id, schema_version, snapshot_id, head_revision, manifest_digest)` identifying one consistent bootstrap image. |
| `CATALOG_CHANGE_CURSOR` | Integrity-protected tuple `(dataset_id, projection_id, schema_version, last_complete_revision, chain_digest)`; advances monotonically only after a complete batch. It is not an offset into mutable rows. |

These are distinct from authority availability generations, dependency invalidation generations, ownership epochs and security generations. A recent catalog snapshot is never evidence of current OEM authority.

### 5.2 Bootstrap, pages and deltas

The server issues a snapshot token with the snapshot version, exact row count/digest, page manifest, expiration and a delta cursor at the same head revision `H`. Pages use a stable opaque-ID sort and continuation token bound to that snapshot/projection; concurrent publication cannot alter its contents. The client stages all pages, checks schema/digests/count and installs the complete snapshot atomically. It then requests changes strictly after `H`. It MUST NOT merge pages from different snapshots or advance a cursor after a partial download. An interrupted bootstrap leaves the previous complete cache active and labeled with its old freshness.

Each delta batch supplies `{batch_id, revision, previous_revision, previous_digest, digest, mutations, end_of_batch}`. A projection with no changed visible rows still supplies a batch/no-op marker, so no committed revisions are silently skipped. Pagination can split batch transport, never batch application. Continuation tokens pin the bounded batch range and expected digest. Client stages all pages, verifies chain and applies mutations plus the new cursor in one durable transaction.

`UPSERT` replaces the full projected record at its stable ID and includes `record_revision`; no ambiguous omitted-field patch semantics. A tombstone carries stable ID, removal revision and a safe reason. It removes the record from new selection/search but preserves lawful local references and historical labels as unavailable; it does not cascade-delete bike history or reuse the ID. New publication restoring basic availability uses a higher revision and explicit UPSERT; it cannot restore authority.

Duplicate batch/revision with matching digest is an idempotent no-op; duplicate mutations of one ID within a batch are invalid. A previously applied revision with conflicting digest, wrong predecessor, missing end marker, broken page chain or unexpected projection is `CATALOG_RESYNC_REQUIRED`. Client stops applying deltas and retains the last complete cache as unvalidated. Transport retries reuse tokens and batch IDs, not new logical mutations. Full resync swaps the complete cache, removing records absent from the new snapshot without deleting user-owned historical records.

Delta and tombstone retention is at least 90 days after commit; the server advertises the exact earliest resumable cursor. Bootstrap tokens expire after 24 hours and their images and subsequent changes MUST remain recoverable for that lifetime. A cursor below retention, invalid dataset/projection or unverifiable chain returns `CURSOR_EXPIRED` or `CATALOG_RESYNC_REQUIRED`, with bootstrap instructions; never return an empty feed implying freshness. Longer offline absence is supported by full resync, not indefinite feed retention. These catalog retention rules concern non-private lawful selection data only; legal/security deletion overrides availability and triggers a new valid snapshot.

### 5.3 Bounds, ordering and compensating rollback

Maximum decoded page size is 1 MiB and 200 records; a selection record is at most 16 KiB; a batch is at most 1,000 records and 16 MiB; use lower negotiated limits when supplied. Batches exceeding limits MUST be split before preview into explicitly independent batches, or rejected if their invariants require indivisibility. A page cannot exceed a client's negotiated limit; use a smaller safe projection or explicit incompatibility, never silent truncation. Detailed specs/history are separately paginated at the same page limits; selection payloads never include complete evidence history.

At most eight media descriptors and 64 typed spec entries are included per detail page. Media bytes are fetched separately with declared type, digest, size, license and expiry; default compatible images are JPEG/PNG, at most 5 MiB and 16 megapixels. No inline base64, executable HTML, arbitrary script or unbounded source files in catalog sync. Unsupported/oversize media yields a generic unavailable image without blocking selection. Additional lawful assets/specs use paginated detail endpoints; none becomes authority by being displayed.

Publication validates referential closure and the evolution gate before committing. References must already exist in the installed projection or occur in the same complete batch. Commit ordering is: stage → validate immutable preview/approvals → dependency/security checks → atomically publish catalog batch and relevant invalidation barrier → expose committed head/feed. A crash before commit exposes nothing; after commit retries return the same batch. Search indexes, snapshots and replicas may lag, but cannot advertise a revision newer than all data needed for that projection; no partial positive feature is exposed.

Rollback is a new, monotonically higher **forward compensating revision**, with explicit UPSERT/tombstones and audit links to reversed batches. It never rewinds cursors, deletes audit history, reinstates retired authority, restores prior ACLs or changes v9. An independent reviewed decision is required for any renewed authority. Publication withdrawal removes new selection as appropriate while retaining safe historical reference labels.

### 5.4 Offline and reconnect

Cached catalog supports browsing and provisional local selection with “Catalog saved on [date]; reconnect to confirm availability.” It cannot show a newly published, never-downloaded record while offline. A locally selected record is pending server confirmation; on reconnect sync first, then confirm availability and exact current identity, or retain it as an unavailable pending choice. Do not substitute another model/market silently.

Any disconnection or failed current validation makes cached authority **unvalidated immediately** for new actions; catalog age does not grant an authority TTL. Last checked information may be shown only as dated historical information, without a current verified badge. No offline new Health inference, profile grant or exact-authority action may rely on it. Already committed lawful history remains labeled AS_EVALUATED and subject to access restrictions. Reconnect always initiates handshake/sync and current server validation for authority-sensitive actions. UX separates “Catalog available offline” from “Current verification unavailable.”

## 6. R4 — deterministic discovery and canonical physical cells

### 6.1 Normalized inputs and conservative retrieval

Every discovery record retains raw descriptors and a versioned normalized descriptor: issuer/manufacturer identity, model/family tokens, declared model-year interval, engine descriptors, named jurisdictions, production/effectivity interval, issuer-defined VIN/serial range, equipment/transmission/ABS/trim/homologation/part generation, exclusions, and all namespaced printed codes with publication-system and edition. Unknown is an explicit tagged value, never empty-string equivalence or worldwide scope.

Normalization pins `NORMALIZATION_VERSION`: Unicode NFC, Unicode case-folding for search labels only, whitespace collapse and versioned reviewed token/alias dictionaries. Exact printed codes remain unmodified; no punctuation stripping may prove code equivalence. Units/dates use versioned lossless conversions with recorded precision and timezone. Years are half-open intervals, territories sorted named sets, VIN ordering issuer-defined. No comparison across incompatible VIN order schemes is disjointness proof. Display names, language, code spelling, namespace and edition do not by themselves define physical identity.

A `DiscoverySet` records `{id,version,domain_bounds,normalization_version,index_revision,search_predicate,source_inventory_versions,coverage_by_source_and_dimension,unknown_buckets,candidate_ids_and_versions,exclusion_proofs,candidate_hash,generation_evidence,completeness_state,reviewers}`. States are `UNBOUNDED`, `INCOMPLETE`, `BOUNDED_COMPLETE`. The last means complete **relative to an explicitly bounded, reviewed discovery inventory and search contract**, not omniscience about all OEM offerings. Exact authority requires BOUNDED_COMPLETE for its domain and no unresolved plausible overlap.

Candidate retrieval MUST use a shared conservative index across all namespaces/systems. For the proposed domain, retrieve the union of (a) compatible normalized make/family/year/region buckets, (b) explicit crosswalk or alias neighbors, (c) intersecting VIN/effectivity/equipment buckets and (d) every unknown/wildcard bucket for those discriminators. A record is excluded only by recorded positive, independently accepted disjointness proof on a physical discriminator. A model-family token mismatch alone is not such proof. Uncertain manufacturer/family mapping goes in the relevant unknown bucket; if its scope cannot be bounded, that broader domain remains incomplete.

Formally, `Candidates(q) = {r in inventory(domain(q)) | not ProvenDisjoint(q,r)}`; the index may over-return but MUST NOT under-return this set. Missing discriminator makes the predicate unresolved, hence included. Index construction records coverage manifests/counts and unknown postings; if coverage cannot be verified or an index lags the admitted inventory, completeness is INCOMPLETE. Review budget/timeouts may defer review, never truncate to “top N” and claim completeness. Indexed range/descriptor joins, incremental bucket maintenance and recorded exclusion proofs avoid brute-force comparison of every catalog row; genuinely unbounded unknowns block the affected domain rather than force invented completeness.

Candidate-generation evidence includes the inventory revision, exact queries, inclusion/exclusion reasons and evidence, index coverage digest and bounded-domain completeness approvals. New sources, aliases, neighbors, discriminators, normalization or source inventory changes increment discovery-set version even if accepted claims are unchanged. All decisions relying on the previous search domain are affected under §7. An introduced plausible neighbor cannot be ignored because it lacks an authority decision.

### 6.2 Physical identity, partition and lineage

A canonical physical-offering descriptor is the normalized, positively supported conjunction of manufacturer/offering family, years, territories, engine/equipment, effectivity and issuer-specific VIN constraints and exclusions. It carries explicit unknown dimensions and provenance; it is not merely a model code or a seven-field row. Shared registry assignment of `physical_offering_id` requires approved match evidence; uncertain alternatives remain linked by unresolved-overlap edges, not auto-merged or presumed distinct. All systems use this registry and normalization version.

A partition input manifest contains the complete DiscoverySet, physical identity relationships and all evidenced boundary endpoints. A deterministic partitioner sorts dimension names and canonical values, splits at every evidenced boundary, intersects constraints and subtracts exclusions; equipment combinations are canonical conjunctions, not display labels. Unknown material boundaries produce an unresolved region, not an approved cell. Unsupported constraint algebra returns unresolved rather than approximating it.

`physical_cell_id = digest(canonicalization_version || canonical_physical_predicate)` under a specified canonical UTF-8 serialization and SHA-256 digest; persist the predicate, not just its hash, and reject hash/content collisions. No namespace, source edition or catalog row ID is part of physical geometry. Equivalent predicates share registry identity even if expressed by different code systems; equivalence not provable by the reviewed normalizer leaves overlap unresolved.

Each partition has immutable `partition_id/version`, input manifest digest, parent versions, ordered cells, unresolved regions and lineage. Old→new mapping enumerates every predecessor cell's intersections with successor cells, unchanged/equivalent portions, excluded portions and unresolved portions, with proofs of union coverage and disjointness. No old cell may disappear from lineage merely because it has no surviving approved successor. Splitting does not copy approval: every successor needs its own bounded valid decision.

Concurrency serializes on canonical **physical predicates/ranges and discovery domains**, including insertion gaps, not only existing cell IDs. A worker on an old partition must conflict with a new intersecting partition even before the new cell exists. Publication and evaluation compare partition/registry/discovery versions and check all possibly intersecting current predicates; unproven disjointness blocks. Thus different source systems or differently partitioned workers cannot commit incompatible ACTIVE truths for one possible physical cell.

## 7. R5 — dependency-complete atomic transitions

Maintain a versioned directed dependency graph with immutable node content hashes and typed premise→consumer edges. Edges include **negative dependencies**: searched domains with no candidate, disjointness proofs, completeness inventory and policy applicability ranges. Otherwise newly introduced evidence could evade reverse lookup. Every decision publication records `DEPENDENCY_VERSION`, a closed dependency manifest and root digest. Missing or unverifiable dependency closure denies new reliance.

| Changed premise | Minimum downstream closure to invalidate/review |
| --- | --- |
| Source, edition, licensing, claim | Bound claims, discovery sets, materiality/relationships, exact authority, assignments, bike eligibility and Health uses. |
| Materiality or cross-system relation | Dependent closure/cell proofs, exact authority and profile-domain applicability, then bike/Health. |
| Physical cell, catalog partition, discovery set/normalizer | Old and new intersecting regions, overlapping/negative discovery decisions and all downstream exact/profile/bike decisions. |
| Closure or D01 policy | All decisions in its applicability domain, including old-policy decisions without a successor, then downstream consumers. |
| D02 policy, profile or profile assignment | Affected fitment/calibration/assignment decisions and bike/Health consumers; exact authority only when its materiality/domain premises are affected. |
| D03 policy, bike identity or installation evidence | Applicable identity/installation/actual-component decisions, generations and Health; catalog design authority is not automatically revoked. |
| Ownership epoch | Bike evidence access/eligibility, assignments relying on epoch-specific proof, jobs and Health; security transition also required. |
| Availability | Every new-use consumer, active pointer and positive cache for that scope; old lawful history remains historical. |

Any changed premise, including withdrawal, inaccessibility, new edition, replacement, contradiction, policy semantics or consent restriction, MUST enter this machinery. No successor decision need exist for invalidation to take effect.

For mutation `m`, calculate `AFFECTED_DECISION_SET = reverseReachability(changedNodes ∪ intersectingNegativeDependencies ∪ old/newRangeOverlaps)` at pinned graph version, including newly inserted overlap ranges. Store the set or its complete immutable manifest, reason and digest. If downstream impact is unknown, install a denial barrier over the smallest **proven complete** enclosing domain; if none can be proved, block all new authority-dependent uses globally. Basic selection and lawful AS_EVALUATED history remain available. “Impact still being computed” cannot preserve a possibly unsafe positive decision.

The publication transaction contains `{transaction_id, mutation_digest, old/new_dependency_version, affected_set_manifest, old/new_partition_versions, invalidation_generation, authority_generations, catalog_batch_if_any, security_transition_if_any, denial_barriers, audit_event}`. Idempotency binds transaction ID to digest. Under one serial order:

1. Pin dependencies, policy applicability, discovery and old/new range locks or equivalent serializable predicates.
2. Compute closure, stage reviews and invalidation; compare pinned graph/domain versions. A changed graph retries.
3. Atomically advance `INVALIDATION_GENERATION`, suspend/retire/supersede affected new-use decisions, replace partition/active pointers, publish graph/invalidation/audit/cache barriers and associated catalog head. All affected scopes switch together.
4. Expose one committed epoch to readers. Positive successors may join that transaction only with complete independent approvals under the new premises; otherwise affected uses stay blocked.

Distributed staging is allowed, partial positive visibility is not. A denial barrier can commit first and remain while review/cleanup proceeds; positive publication MUST await a complete transaction. Evaluators pin the coherent graph/partition/authority snapshot and compare all relevant versions and intersecting denial barriers at commit. Stale workers discard derived results and cache writes, returning V2.1 `COMMIT_RETRY_REQUIRED` or `COMMIT_BLOCKED_STALE_AUTHORITY`; fresh results use `COMMIT_ACCEPTED`. Jobs revalidate at enqueue/start/commit; queued work never inherits an obsolete permission merely because it was accepted earlier. Generation service failure blocks positive use.

Catalog replicas may be eventually consistent for browsing. Authority evaluators and positive cache reads cannot rely on replica lag: validate against the current linearizable barrier/version service. Generation checks apply at serving current authority output as well as durable commitment. A result committed before invalidation is immutable AS_EVALUATED, not automatically a current positive answer.

## 8. R6 — replay semantics, dependency artifacts and retention

V2.1's full canonical **accepted-value** payload remains mandatory: all claims/joint mappings, scopes/exclusions, materiality values/domain, conflicts, approval binding, profile/fitment/overrides, bike identity/tier, ownership epoch, ordered installation/removal/replacement generations, odometer/correction lineage, all calculator inputs and four clocks. IDs, digests and live URLs alone remain insufficient.

Additionally a `SemanticArtifactManifest` MUST bind immutable bytes and content digests for:

- Closure and materiality policy semantics, required-field/N/A logic and domain rules.
- Cross-system discovery, normalization, partition, conflict and supersession rules.
- D01/D02/D03 policy semantics; profile and assignment interpretation including units, overrides and applicability.
- Bike identity, installation, component-generation and odometer interpretation.
- Evaluator, calculator, serialization/canonicalization versions and their executable or interpretable rules, lookup tables, dependency hashes and transitive dependencies.
- Runtime/interpreter semantics needed for deterministic replay: numeric precision, rounding, ordering, timezones, unit conversion, seeds where applicable and error behavior.

Each artifact contains `{kind, immutable_version, content_digest, retained_content_location, dependency_digests, format/interpreter_contract, lawful_use_class, retention_rule}`. Hash-addressed locations resolve immutable retained bytes, not mutable registries. Where executable code is not legally retainable, a legally retained complete interpretable semantic representation and pinned interpreter is required; a prose name or policy number alone is insufficient. Original approved human determinations and their evidence bindings are replay inputs; replay does not manufacture new human approvals.

`REPLAYABLE` requires intact, decodable accepted values **and the complete semantic dependency closure**, permitted execution and current viewer permission. Replay recomputes original gates/calculation against original known/effective/evaluation times and original semantic artifacts, checking the recorded result digest. Missing bytes, digest mismatch, unsupported interpreter, unavailable dependency or divergent deterministic result means `REPLAY_NOT_POSSIBLE` for an authorized viewer; never substitute current policy meaning or today's profile. No remote nondeterministic lookup can be a hidden historical input.

Historical semantics answer “what did this evaluation mean then?” Current lawful access/consent/security policy answers “may this viewer receive or replay it now?” Current access checks can deny old semantics without rewriting history. If only a lawful privacy-safe summary can be released, return `REPLAY_REDACTED` and never present it as full replay. Unauthorized prior-owner requests receive the same uniform projection whether evidence never existed, was erased or is restricted.

Maintain an artifact inventory covering canonical inputs, semantic bundles, linkable hashes, source copies, summaries, caches, replicas, exports, backups and tombstones, with subject/epoch, custodians, locations, purposes, jurisdiction, license, retention/deletion/hold policy and derivation links. Legal review must explicitly classify each category; no assumed right to retain hashes or tombstones. Unapproved retention/release fails closed. Legal deletion removes required artifacts or their lawful usability and therefore changes available replay state, not past truth. Never reconstruct erased values from a surviving replica or today's catalog.

## 9. R7 — security generation and response-release ordering

`SECURITY_GENERATION` is a monotonic version vector over subject/ownership epoch, consent grant, viewer entitlement and applicable privacy/legal/linkability-policy domains. It is independent of catalog and authority generations. Ownership transfer, consent revoke, privacy-policy change, deletion, legal restriction and new linkability information or policy increment the relevant generation. Unknown affected security scope installs a broad denial barrier.

A security transition atomically publishes the new epoch/ACL/policy or denial state, generation and release barrier plus a cleanup outbox. Denial linearizes at this commit, not after asynchronous deletion. Private responses, replay, AI inputs/outputs, exports, signed download authorization and caches pin this vector when reading and MUST revalidate current principal, purpose, consent, epoch, generations and the **complete combined payload's** release permission immediately at release.

| Release outcome | Exact condition/action |
| --- | --- |
| `SECURITY_RELEASE_ACCEPTED` | Authorization, epoch and vector still current; grouped projection lawful; atomically authorize this specific payload digest and release in the same serialized operation. |
| `SECURITY_RETRY_REQUIRED` | Vector changed and a currently authorized fresh projection might exist. Discard all buffered old bytes/AI context/export artifacts; reread and reproject. No old payload is released. |
| `SECURITY_RELEASE_BLOCKED` | Current denial, unavailable generation/authorization service, unapproved policy, failed projection or safe retry exhausted. Release no private bytes; return only the permitted uniform denial/projection. |

These are internal outcomes; raw security/existence detail is not leaked to unauthorized viewers. A check-then-send interval is insufficient: the release gateway serializes the actual irreversible handoff against security transitions. Streaming validates each separately bounded chunk under this ordering; denial stops all unreleased chunks. Authority-dependent current output also passes §7's authority guard; security approval cannot revive authority.

Queued and in-flight jobs revalidate at start and release, not just scheduling. A replay or AI request authorized before transfer cannot hand off former-owner private data after the transfer denial point. Data already irreversibly handed off before denial counts as previously released; delivery cannot be recalled by this protocol. Do not claim recall of data legitimately downloaded, including lawful offline copies.

Cleanup inventory and outbox track revocation, purge or approved retention-hold isolation per cache/replica/export/backup copy, acknowledgment and deadline under the legally approved policy. Revoked copies MUST become unservable immediately through the gateway even if byte erasure is pending. Unreachable replicas are fenced until current generations/cleanup are reconciled; restores run deletion manifests before serving. Private data MUST NOT be placed behind irrevocable public URLs or a CDN bypassing release checks. Controlled export links are revoked; already downloaded exports are outside guaranteed recall. If cleanup cannot meet a required legal deadline, escalate explicitly and keep access blocked; never claim erasure completed.

A new public join that makes a previously safe summary linkable is a security change: revoke its release eligibility, invalidate derived caches and re-run the whole allowlisted grouped projection under current rules. V2.1's former-owner raw-proof prohibition cannot be overridden. Until an approved non-linkable release determination exists, suppress the entire combined projection with uniform response shape, existence/count behavior and timing class.

## 10. R8 — bounded operator/data-scale contract

The data-only workflow is **DISCOVER → DEDUPE → VALIDATE → PREVIEW → REVIEW → PUBLISH → SYNC → WITHDRAW / SUPERSEDE**. It must be executable by authorized trained catalog operators through data intake, not a developer editing source code. OEM authority review remains the separate V2.1 two-human scoped workflow.

1. **DISCOVER:** Create a draft with source namespace, `(provider_namespace, external_key, external_revision)`, raw descriptors, retrieval time and licensing state `UNKNOWN`, `ALLOWED`, `RESTRICTED` or `PROHIBITED`. Unknown/restricted rights block affected publication/use until an approved purpose-specific grant exists; metadata may be retained only lawfully.
2. **DEDUPE:** An idempotency key binds one canonical payload digest. Repeat key/digest returns the same draft/result; changed content at that key is `IDEMPOTENCY_CONFLICT`. Compare normalized identity descriptors and §6 candidates across systems. Exact reviewed internal duplicate references the existing stable ID; plausible duplicate goes to triage, never silently merges different editions/variants or auto-reconciles garage FKs.
3. **VALIDATE:** Check schema, bounds, references, license, field roles, scope syntax, external-key uniqueness and per-client evolution gates. Errors include field path, stable reason code and corrective action. Malformed, ambiguous, conflicting or unsupported items are quarantined, not quietly dropped.
4. **PREVIEW:** Produce immutable candidate hash, before/after diff, affected selection/search projections, supported-client rendering projections, tombstones, licensing flags, dependency invalidation impact and batch boundaries. Unknown impact is visibly blocked. Preview never grants authority.
5. **REVIEW:** An authorized catalog reviewer accepts truthful safe intake and duplicate/licensing dispositions. “Information not yet verified” is permitted for basic intake. Separate distinct-human authority approval remains mandatory for every scoped authority decision. Any content change invalidates preview/review bindings.
6. **PUBLISH:** Use §5 idempotent bounded batches and §7 barriers. A bulk import never promotes authority. Validation is all-or-nothing within each batch; an operator must explicitly approve a manifest of independent accepted batches and quarantined failures before partial bulk publication. Report each item disposition.
7. **SYNC:** Expose committed batches/search revisions and monitor acknowledgments/resync failures without pretending every offline device updated. Safe projections use the same publication state.
8. **WITHDRAW / SUPERSEDE:** Publish tombstones or explicit successor links in forward revisions, with reasons, lawful history handling and authority invalidation. Compensating rollback follows §5; no ID reuse or hidden last-write-wins repair.

Audit every stage with actor, time, external/internal keys, content hashes, candidate/review binding, decisions/errors, before/after revisions, license, conflict owner and transaction outcome. Preserve dissent and failed attempts subject to legal limits. Conflict triage has an assigned owner and unresolved state; no timeout promotes it to verified.

At 100× catalog size, page/batch limits remain fixed, remote search is paginated, detail/evidence history is separated, sync is incremental and candidate discovery uses conservative indexed domains. Backpressure returns explicit retry information; resource exhaustion keeps drafts quarantined or inference blocked, not truncated approved candidate sets. No performance benchmark or technology choice is asserted. New rows never require new per-motorcycle tables, migrations, client enums or code maps.

## 11. R9 — rider-facing projection

Ordinary selection, Home, Garage and Passport show manufacturer, model, year, variant, named market and simple availability/verification explanations. Ordinary views MUST NOT expose raw `AuthorityDecisionKey`, `SourceRef`, physical cell, `MaterialityDecision`, `ReplayState`, ownership epoch, dependency graph or internal namespace. An explicit evidence/details view may expose only fields authorized for that viewer; choosing that view is not itself authorization.

| Internal situation | Safe ordinary projection |
| --- | --- |
| Selectable, unverified intake | “Information not yet verified”; selection remains available. |
| Missing profile/D03 proof | “Health estimate unavailable — more verified information is needed”; no condition number. |
| Unsupported advanced feature | “This feature needs an app update”; unaffected selection/features remain available. |
| Offline/unvalidated authority | “Catalog available offline. Reconnect to check current verification.” |
| Withdrawn selection | “This listing is no longer available”; historical saved identity retained where lawful. |
| Prior-epoch/private restriction | Uniform “No accessible earlier evidence”; no existence/count or deletion clue. |
| Scoped verified design | Plain bounded design-verification explanation, never a bike-installation or row-wide badge. |

Selection requires no rider approval of an internal authority decision, namespace, materiality waiver or cell partition. Selecting a catalog entry is not an owner attestation that proves OEM authority or installation. Loading, empty, unknown, denied, unsupported and media-failure states MUST render without crashing. Server projections suppress sensitive reason codes before AI/public/mobile presentation; clients cannot turn an internal blocked state into reassuring condition copy.

## 12. Twenty normative forward-compatibility examples

These are required behavioral examples, not executed tests or approvals of any real motorcycle. “No release” assumes an active compatible contract under §3. “Normal gates” means all V2.1 exact/profile/bike/D03 and current generation/security gates, not default permission.

| # / case | Server behavior | Client behavior | App release required? | Authority behavior | Health behavior | Safe UX result |
| --- | --- | --- | --- | --- | --- | --- |
| 1. 2027 new model after App X release | Gate DATA_ONLY_COMPATIBLE; publish opaque model/year IDs and labels in a bounded batch. | App X syncs and generically displays/selects the model, with no baked-in year cap. | **No.** | New record is not automatically OEM_VERIFIED; scoped review separate. | Existing domains usable only after normal gates. | Model/year visible; “Information not yet verified” where appropriate. |
| 2. New model year | Publish a distinct year offering/effectivity record; refresh affected discovery domains. | Remote year choice appears after sync. | **No.** | Prior year's authority is not inherited. | New year/profile scope must pass normal gates. | New year selectable without implying prior fitment. |
| 3. New variant | Publish opaque variant and remote label; check neighboring candidates and invalidate impacted premises. | Generic variant selector adds it, no model branch. | **No.** | Distinct material equipment requires new scoped review. | No inherited family assignment or installation. | Variant visible; blocked estimate explained plainly. |
| 4. New market | Publish named market ID/label and explicit boundaries. | Add remote market option; never substitute GLOBAL. | **No.** | Existing regional decision does not become worldwide. | Require exact market fitment plus bike evidence. | Named market displayed with bounded verification. |
| 5. New OEM code | Publish opaque code reference with exact printed spelling/system; review mapping separately. | Generic permitted detail/search consumption, no hardcoded code map. | **No.** | Alias/code spelling is not joint mapping approval. | Block until exact mapping and normal gates pass. | Motorcycle remains selectable; code detail only where useful/permitted. |
| 6. New photo | Validate rights/type/size; publish descriptor and digest. | Fetch remotely or show unavailable image on failure. | **No.** | Photo alone proves no authority. | No eligibility promotion from image. | New image or neutral “Photo unavailable,” never a selection crash. |
| 7. New optional catalog field | Add optional typed field under compatible schema; preserve base projection. | Ignore unknown field, safely render known ones. | **No.** | Unknown field grants no authority. | No guessed input/unit or numeric fallback. | Existing catalog information remains usable. |
| 8. New profile in existing domain | Publish approved parameter/profile and independently reviewed per-cell assignment through existing capability. | Generic domain/slot/generation renderer consumes server assignment. | **No.** | D01/D02 and exact materiality-domain fitment still required. | Assignment never proves installation; D03 still blocks if absent. | Supported feature displays when eligible, otherwise clear insufficiency. |
| 9. Authority state unknown to old client | Negotiate/disable that authority DTO feature while retaining base projection. | Fail unknown safety enum closed, no “closest” known state. | **Only for that unsupported authority feature**, not catalog selection. | Server still applies exact truth; old client receives no positive authority. | Dependent unsupported inference blocked. | Record visible; verification feature unavailable/update explanation. |
| 10. Genuinely new capability | Gate NEW_BEHAVIOR_REQUIRES_RELEASE for new domain/calculator/permission; keep behavior disabled pending reviewed implementation. | Browse base record; do not execute unknown behavior. | **Yes for a new mobile behavior; backend release may also be required.** | Catalog authority cannot authorize unknown behavior. | New domain blocked; independent supported features retain their own gates. | Feature-specific update message, no whole-catalog lockout. |
| 11. Offline app and newly published motorcycle | Commit server batch; retain feed/snapshot for reconnect. | Cannot see never-downloaded row offline; on reconnect sync then show/select it. | **No.** | Offline cache grants no current authority. | No new offline authority-based inference. | “Catalog available offline” and later new model after refresh; no claim of live completeness. |
| 12. Expired cursor | Return CURSOR_EXPIRED with fresh bootstrap; maintain consistent snapshot/delta boundary. | Keep stale browse cache, stage full resync, atomically swap and resume deltas. | **No.** | Resync freshness is not authority validation. | Authority-sensitive action separately rechecks current gates. | Refresh status, no silent empty catalog or stale verified claim. |
| 13. Compensating rollback | Publish higher revision restoring safe data/tombstoning bad listing and invalidating impacted authority. | Apply ordered compensation, retain lawful historical saved identity. | **No.** | Retired decision never reactivated; new approval needed. | Affected new uses block; old AS_EVALUATED unchanged. | Listing corrected/unavailable with simple explanation. |
| 14. New evidence invalidates materiality | Increment discovery/dependency versions; atomically suspend affected decisions before new reliance. | Refresh availability; retain basic selectable data where safe. | **No.** | Old IMMATERIAL premise cannot remain active pending successor. | Stale worker retries/blocks; no new numeric output on invalid premise. | “Verification being reviewed”; no infrastructure jargon. |
| 15. New neighboring variant changes cells | Regenerate conservative candidates and old→new lineage; serialize all intersecting ranges in one transition. | Sync variant and plain availability projections. | **No.** | Incompatible old/new active truths forbidden; unresolved cells blocked. | Assignments on old invalidated cells cannot infer; history preserved. | Variants selectable with verification unavailable on affected scope. |
| 16. Ownership transfer during replay | Atomically advance epoch/security vector and deny old buffered release; retry only with current lawful projection. | Discard stale response/cache; show authorized new projection. | **No.** | Public design authority does not transfer private evidence. | No former-owner proof inherited; new-epoch Health needs own permitted evidence. | Uniform “No accessible earlier evidence,” no raw replay details. |
| 17. Legal deletion during replay | Commit release denial first; fence copies, erase per legal policy; missing semantics/inputs cannot replay. | Receive permitted redacted/unavailable projection, never old buffered bytes after denial. | **No.** | Deletion is not an authority grant; invalidate affected new reliance if premises unusable. | Authorized replay NOT_POSSIBLE or redacted; history not reconstructed from current rows. | Plain unavailable history; unauthorized viewers get indistinguishable denial. |
| 18. 100× catalog growth | Keep fixed page/batch bounds, incremental feed, indexed conservative candidates and separate evidence endpoints. | Paginate/search/cache generically; never download all history to browse. | **No.** | Discovery incompleteness under load blocks affected approval, not shortcuts comparison. | Gates unchanged; unavailable evaluator blocks new inference. | Bounded loading/refresh and usable search, no artificial model whitelist. |
| 19. Bulk intake without migrations | Idempotent external keys; validate/preview independent bounded batches; quarantine failures and publish explicit accepted manifest. | Consume normal batches, no catalog rebuild. | **No.** | Bulk searchable intake never bulk OEM approval. | Missing authority/D03 remains blocked per item. | Valid new listings visible; failures not silently misrepresented. |
| 20. Catalog-visible but Health-blocked motorcycle | Publish licensed safe selection record separately from missing profile/identity/installation proof. | Permit selection; render known labels and typed blocked projection. | **No.** | Entry may remain IMPORTED/partial, not OEM_VERIFIED. | No condition number, zero, neutral or estimate fallback. | “Information not yet verified” / “Health estimate unavailable,” selection still works. |

## 13. Future acceptance and unresolved approvals

A future implementation must demonstrate these contracts with independent positive/negative review: no-release new-data consumption across supported client projections; duplicate/gap/expiry/bootstrap/rollback atomicity; unknown-data versus unknown-authority separation; discovery completeness and missing-discriminator behavior; concurrent repartition and insertion-range conflicts; every dependency trigger including unused policy successors; historical semantic artifact loss/corruption; transfer/deletion/consent races at actual release; replica/export fencing; grouped linkability suppression; bounded bulk intake and ordinary rider projection. These are acceptance obligations, **not tests claimed executed**.

D03 tiers, mechanical/catalog evidence, D01/D02 domain/calibration, legal retention/licensing, privacy/security release policies and concrete API compatibility rollout approvals remain external gates. A missing approval denies the dependent feature; it does not waive a mandatory proof or authorize engineering. Independent adversarial review of this specification remains required. Specifying a protocol is not proving its implementation, catalog completeness or production readiness; catalog evolution therefore remains partially defined at project status.

V1 unchanged. V2 unchanged. V2.1 unchanged. All prior reviews unchanged. No schema changed; no migrations created. No catalog row changed; no authority state changed. No production code changed. No OEM authority approved. No tests claimed executed. This document does not close D01, D02 or D03.

SPECIFICATION_VERSION: V2.2

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

CATALOG_AUTHORITY_FOR_EXACT_HEALTH_CONFIG: NOT_ESTABLISHED

CATALOG_EVOLUTION: CATALOG_EVOLUTION_PARTIALLY_DEFINED

NO IMPLEMENTATION AUTHORIZED