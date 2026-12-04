# RAHAL Health V2 — calibration and decision gate

**Design and simulation planning only.** This document elaborates the [approved design contract](health-v2-specification.md) using the [code-grounded architecture audit](health-v2-architecture-audit.md). It does not authorize a production calculation. `9.0.0` and its historical results remain unchanged; `10.0.0` is a proposed future identifier. No numerical weights, wear curves, inspection cutoffs or score thresholds are selected here. **DECIDED** means a design constraint established by the approved specification, not an implemented V2 feature. **OPEN** requires evidence and review; **BLOCKED** cannot proceed until a named dependency is satisfied; **DEFERRED** belongs after the design gate.

## 1. Decision register

### Traceability checklist against the approved specification

Each cell lists the actual separately labeled statements in the specification, condensed without changing their status. A dash means that section has no statement with that label. The line references point to the approved contract, not to an implementation.

| Spec section | CURRENT BEHAVIOR | PROPOSED V2 | OPEN DECISION |
| --- | --- | --- | --- |
| Preamble ([spec:3-5](health-v2-specification.md)) | V9 unchanged; old snapshots retain meaning | Future `10.0.0`, no final weights/formulas | — |
| 1 Domain ([spec:7-23](health-v2-specification.md)) | — | Seven mechanical domains; service history, coverage, AI, weather, ride count and documents are supporting signals | Cross-domain component boundaries |
| 2 Data ([spec:25-40](health-v2-specification.md)) | V9 flattened evidence; no complete replay manifest | Versioned normalized input manifest; known/estimated/observed/unavailable distinct | Manifest retention, privacy and deletion |
| 3 Component ([spec:42-62](health-v2-specification.md)) | Foundation exists; no wear or Health integration | Exact configuration → current instance → pinned profile/version → engine → Health; typed component output | Profile families, units, ranges, calibration |
| 4 Evidence ([spec:64-72](health-v2-specification.md)) | Rich maintenance fields downgraded by V9 verification-only adapter | Claim-scoped provenance, independence, conflicts, coverage and confidence | Verification, expiry, independence and conflict taxonomy |
| 5 Catalog ([spec:74-82](health-v2-specification.md)) | Component lookup persisted; V9 maintenance query-driven | Server-resolved seven-dimension saved identity | Legacy-client mismatch behavior and V9/V2 rollout boundary |
| 6 Odometer ([spec:84-92](health-v2-specification.md)) | Current mileage authoritative; observations/proposals are not | Provenance-preserving authority adapter; no implicit substitution | Future accepted-correction/historical interpretation |
| 7 Maintenance ([spec:94-102](health-v2-specification.md)) | V9 synthetic compliance and 85 service proxy | Domain-attributed risk, not global deduction or inspection | Mapping, multi-domain work, risk aggregation |
| 8 Incident ([spec:104-110](health-v2-specification.md)) | V9 global uncertainty penalty/warnings | Scoped damage, unknown area as uncertainty | Affected-area vocabulary, resolution and severity |
| 9 Inspection ([spec:112-120](health-v2-specification.md)) | No V9 inspection condition input | Scoped structured evidence and controlled observation transition | Approved methods, measurements, verifiers |
| 10 Aggregation ([spec:122-130](health-v2-specification.md)) | V9 fixed, coverage-weighted categories | Staged domain aggregation and contribution ledger; no double counting | Weights, eligibility, risk transfer and calibration |
| 11 Insufficient ([spec:132-144](health-v2-specification.md)) | V9 35% and three-supported-category gates | Available/limited/insufficient distinct; nullable unknown | V2 eligibility and limited-confidence thresholds |
| 12 Versioning ([spec:146-152](health-v2-specification.md)) | V9 fingerprint, no full replay manifest | Pinned future version/manifest; no old rewrite | Manifest storage, canonicalization, privacy and external sources |
| 13 History ([spec:154-160](health-v2-specification.md)) | Lifecycle lineage; V9 ownership epoch and authorized purge | As-of component generations, version-labeled mixed history | Replay after transfer redaction/deletion |
| 14 Subscription ([spec:162-168](health-v2-specification.md)) | V9 formula plan-independent; access can be locked | Identical factual output across Free/Plus/Pro | Future entitlement/presentation policy outside calculation |
| 15 AI ([spec:170-176](health-v2-specification.md)) | AI snapshot read; user-confirmed OCR can indirectly create service | AI read/explain only; validated domain commands change facts | Additional AI-assisted input workflows |
| 16 Public output ([spec:178-195](health-v2-specification.md)) | V9 overall/category output | Versioned nullable output with domains, components, confidence, coverage, uncertainties | Wire names, units, localization, compatibility |
| 17 Simulation ([spec:197-203](health-v2-specification.md)) | — | Seeded 100+ multi-year motorcycles, event timelines and invariants | Acceptance tolerances and calibration data |
| 18 Tests ([spec:205-225](health-v2-specification.md)) | Existing tests cover V9, not V2 | Determinism, authority, lifecycle, evidence, history, AI, plans and fleet matrix | — |
| 19 Open design ([spec:227-241](health-v2-specification.md)) | — | Reject fabricated certainty, AI authority, double counting, request identity override, origin-based quality proxies | Nine enumerated design decisions, expanded in §22 |
| 20 Modules ([spec:243-254](health-v2-specification.md)) | No implementation change from specification | Future engines, adapters, schema, consumers and tests only | — |

**DECIDED:** Preserve V9; keep estimates, observations, compliance, confidence, coverage and uncertainty separate; persisted identity and `motorcycles.current_mileage` are V2 authority; one primary contribution domain per component; subscriptions and AI do not enter calculation; use pinned versions and an explainable contribution ledger. These are constraints, not calibrated outcomes.

**OPEN:** The decisions requiring empirical evidence or simulation are itemized in §22. **BLOCKED:** Production V2 formula approval, migrations and rollout are blocked on evidence/verification taxonomy, manifest retention/privacy, candidate comparison and acceptance review. **DEFERRED:** UI design, commercial packaging and any final numerical policy follow that approval; they cannot define factual Health.

## 2. Domain map

**DECIDED:** A component instance has exactly one *primary Health contribution domain*. Other systems may have secondary technical relationships for diagnostics and explanation, but no secondary score edge. An exact catalog configuration selects applicability; a type/profile mapping declares the primary domain. Do not guess a domain from an arbitrary name or use brand/country of origin as a quality signal. The seven approved domains are Engine & Drivetrain, Brakes, Tires & Wheels, Chain / Final Drive, Fluids, Electrical / Battery, and Suspension / Steering ([spec:7-23](health-v2-specification.md)).

| Primary domain | Major serviceable component examples | Secondary relationships without duplicate contribution |
| --- | --- | --- |
| Engine & Drivetrain | Engine internals, clutch, gearbox, intake/air filter, fuel-delivery hardware, cooling fan as engine-temperature-control hardware | Electrical supply, fluid service and cooling circuit can be referenced as causes, not additional scores for the same fan or engine fault. |
| Brakes | Pads, discs, calipers, hydraulic brake control, **ABS module**, combined brake/control module when its safety function is braking | ABS has electrical diagnostics; brake fluid service may be a Fluids maintenance fact. Do not score one ABS malfunction in both Brakes and Electrical. |
| Tires & Wheels | Front/rear tires, rims, **wheel bearings** | Steering or braking may be affected; their domains may show a linked warning, not a second numerical contribution. |
| Chain / Final Drive | Chain, sprockets, belt, shaft-final-drive service parts | Engine/drivetrain transfers power but does not receive the chain's wear result again. |
| Fluids | Oil, coolant and hydraulic-fluid condition *when the claim is about fluid itself* | An oil change's schedule risk can be attributed to Engine & Drivetrain; it cannot separately inflate Fluids condition without a fluid-condition observation. |
| Electrical / Battery | Battery, regulator/rectifier, alternator/**charging system**, harness and starter electrical hardware | Charging failure may explain battery condition, not create two independent copies of the same fault. |
| Suspension / Steering | Forks, shock, steering bearings, **electronic suspension** as an integrated suspension component | Its electronic controller may have electrical diagnostics, not a second mechanical score. |

**OPEN:** Cooling fan could be an electrical assembly rather than engine hardware in some catalog taxonomies; combined brake/control and electronic suspension modules can span separately replaceable subassemblies. Resolve at the **catalog component identity/slot** level: review manufacturer parts diagrams, physically distinct replacement boundaries and actual service records. If separable, model distinct instances and source facts; if inseparable, keep one primary domain and secondary non-scoring links. Do not infer a universal mapping from the examples alone. Generic legacy `parts` are not verified installed components ([`component-lifecycle.md:1-11`](component-lifecycle.md)).

## 3. Evidence taxonomy

**DECIDED:** These are *conceptual provenance/verification distinctions*, not new implemented enum values or a single sortable ladder. Preserve source origin, claimed fact, verification *scope*, verifier, source artifact/event identity, time, motorcycle/lifecycle subject, and dependency group separately.

| Label | What it can establish | What it cannot establish on its own |
| --- | --- | --- |
| `UNKNOWN` | An unattributed assertion exists | Verification, authenticity or condition |
| `OWNER_REPORTED` | An identified owner made a dated claim | Independent verification |
| `DOCUMENT_EXTRACTED` | Text/data was extracted, possibly by OCR/AI | Authenticity, accurate extraction or physical condition |
| `DOCUMENT_VERIFIED` | A document was checked under an explicit verification procedure and scope | Every statement in it or present condition beyond its dated claim |
| `WORKSHOP_ASSOCIATED` | A record/QR is associated with a workshop | That workshop verified the work or component |
| `WORKSHOP_VERIFIED` | A workshop attested a specifically scoped fact under approved verification | All unrelated components or later condition |
| `MANUFACTURER_KNOWLEDGE` | A manufacturer/source supplies a schedule or specification | Completion or condition of this motorcycle |
| `MANUFACTURER_VERIFIED` | A manufacturer-backed *specific claim* is verified with its scope and subject | All manufacturer knowledge becoming proof of installation/work |
| `SYSTEM_GENERATED` | Deterministic derivation from cited inputs and algorithm version | Independent observation or higher provenance than its inputs |

**DECIDED:** AI extraction ≠ verification; association ≠ workshop verification; knowledge ≠ verification of the user's bike; presence ≠ authenticity. A conflict is a set of incompatible assertions about the *same scoped claim* with IDs, subjects, source/dependency groups, values, times, verification scopes and unresolved/resolved disposition. Do not average contradictions into a confident condition. Deduplicate one invoice uploaded twice, OCR plus its source invoice, and a workshop association referencing the same work. V9 currently collapses rich maintenance fields through `verification` ([`health-v2-architecture-audit.md:7`](health-v2-architecture-audit.md)); do **not** reinterpret its old scores.

**OPEN:** Define documented procedures and qualified verifier roles for `DOCUMENT_VERIFIED`, `WORKSHOP_VERIFIED` and `MANUFACTURER_VERIFIED`; choose evidence expiry, independent-source rules and conflict arbitration using annotated examples and adversarial duplicate/conflict fixtures. Until then, an assertion cannot be promoted just because a high-sounding label appears in imported data.

## 4. Component result contract

**DECIDED:** Conceptual output per `componentInstanceId` and slot: `componentType`, `primaryDomain`, `profileId`, immutable `profileVersion`, effective-parameter reference, `asOf`, authoritative `asOfMileage`, `applicability`, `predictedWear`, `estimatedRemainingLife` (both nullable and unit-tagged), `observedCondition` (separate, nullable and scoped), `confidence`, `evidenceCoverage`, `uncertainty`, conflicts, reason codes and fact/evidence references. All numeric estimates state their basis and that they are estimates; no wear formula is defined here ([spec:42-62](health-v2-specification.md)).

| Conceptual result state | Meaning and output policy |
| --- | --- |
| `AVAILABLE` | Applicable profile and required inputs/evidence meet a **future approved** criterion; supported estimate and/or scoped observation may be emitted with provenance. Not proof of a measured physical condition. |
| `LIMITED_CONFIDENCE` | An applicable, computable estimate has disclosed missing/weak support; display its limitation and separate confidence/coverage. It cannot be presented as a verified observation. |
| `INSUFFICIENT_EVIDENCE` | Applicability may be known, but prerequisites for this particular estimate/condition are absent or contradictory; affected values are null with missing-requirement codes. |
| `NOT_APPLICABLE` | Configuration/slot/type is known not to require or support this component/profile; it is excluded, not a zero score. |
| `UNKNOWN` | Applicability or installed-instance identity cannot be established; do not turn `UNKNOWN` catalog dimensions or fitment into `NOT_APPLICABLE`. |

**OPEN:** Quantitative availability/limited-confidence gates, remaining-life units and bounds per profile need validation and simulation. Neither missing installation mileage nor unknown fitment permits a fabricated exact percentage.

## 5. Catalog context

**DECIDED:** On the server resolve `motorcycle → persisted configuration ID → manufacturer/model/year/engine/variant/market/language → exact profile assignment`. `UNKNOWN` is a literal dimension, not a wildcard. Keep source IDs/versions in the manifest. An old client's query triple may be accepted for display or compared against saved identity, but never silently select V2 facts. Component assignments already use stored exact configuration; V9 maintenance still uses request-provided variant/market/language ([`components.ts:167-202`](../artifacts/api-server/src/routes/components.ts), [`maintenance.ts:43-89`](../artifacts/api-server/src/routes/maintenance.ts)).

**OPEN:** Decide whether a conflicting legacy query is rejected, ignored with an explicit notice, or routed to a separately named V9-compatible endpoint. Run a matrix of old-client requests, partial triples, `UNKNOWN`, and saved seven-dimension identities. Preserve V9 historical request semantics regardless of the choice.

## 6. Odometer authority

**DECIDED:** `motorcycles.current_mileage` is the sole current-mileage authority. Installation/removal mileage, maintenance mileage, mileage events, ride-derived distance and pending corrections are separately attributed observations/anchors. Pending proposals do not change current mileage. A component distance estimate requires a valid as-of authority value *and* attributable installation anchor; absence yields insufficient evidence. Current V9 already reads the bike's current mileage ([`health-v2-architecture-audit.md:6`](health-v2-architecture-audit.md)).

| Input issue | Conceptual V2 handling |
| --- | --- |
| Missing install/recorded mileage | Preserve available time-based facts; omit distance-based estimate requiring the missing anchor. Never assume zero km. |
| Contradictory sources | Keep authoritative current value; expose conflicting observation IDs and uncertainty; withhold dependent estimate if its anchor is unresolved. |
| Decreasing observation | Treat as a contradiction/possible correction or rollover requiring review, not negative wear or a silent odometer rewrite. |
| Unusually large jump | Flag for validation of provenance, interval and units; do not invent a universal jump threshold. |
| Stale reading | Keep its recorded time and warn about estimate freshness; do not fabricate current usage. |
| Pending correction | Display separately, leave calculation authority unchanged until an existing authorized workflow actually commits a new authoritative value. |

**OPEN:** Define reconciliation and freshness policies from real event distributions, instrument behavior and the actual correction workflow; if no commit path exists, do not presume one. No odometer authority migration is proposed.

## 7. Maintenance model

**DECIDED:** A rule's conceptual signal has `ruleId/sourceVersion`, exact configuration applicability, service subject, **one primary affected domain**, optional component instance/slot, due basis/time, completion/evidence IDs, compliance state, uncertainty and independent causal ID. Overdue oil → Engine & Drivetrain; brake service → Brakes; tire inspection → Tires & Wheels. A completion can satisfy compliance without establishing present physical condition. Manufacturer schedule provenance is separate from actual completion or inspection provenance. No arbitrary global point deduction ([spec:94-102](health-v2-specification.md)).

**DECIDED:** If a verified replacement completion also starts a new component lifecycle, the ledger may record (a) obligation resolved and (b) new installed instance as distinct facts, but must not add two independent *condition* improvements for the same work. A rule spanning systems needs an explicitly documented allocation or one primary domain plus secondary non-scoring links. Legacy sync/garage service records stay distinguishable from validated authoritative completions ([`health-v2-architecture-audit.md:11`](health-v2-architecture-audit.md)).

**OPEN:** Complete a rule-to-domain/component mapping with a sample of manufacturer facts, ambiguous multi-system services and actual completion semantics, then test coverage and disagreements before enabling aggregation.

## 8. Incident model

**DECIDED:** Structured affected instance → scoped component/domain incident signal; affected domain only → domain uncertainty/risk; unknown affected area → motorcycle-level unresolved uncertainty, not invented damage or a global deduction. Keep `eventId`, corrected/tombstoned status, occurrence date, source, affected subject, reported severity, evidence IDs and resolution references. Severity is a claim requiring evidence; do not turn a word or unstructured description into an unreviewed numeric severity. Repeated claims about one underlying incident share a causal ID. V9's global adverse-event penalty is historical V9 behavior, not the V2 model ([`healthIntelligence.ts:123-140`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**OPEN:** Approve affected-area vocabulary, corroboration and closure rules from real annotated examples; simulate unknown-area cases and linked incidents before any numerical risk transfer.

## 9. Inspection model

**DECIDED:** `PASS`, `FAIL`, `ADVISORY`, `UNKNOWN` are conceptual *outcome labels*, not automatic score adjustments. Each result includes subject (instance or domain), inspected attribute/method, date, source/verifier and scope:

| Outcome | Scoped interpretation |
| --- | --- |
| `PASS` | Supports only the specifically tested claim and its freshness/confidence; not a whole-bike pass. |
| `FAIL` | Supports a relevant adverse observed claim only when subject, failure reason, method and verification are sufficiently structured; unrelated domains unchanged. |
| `ADVISORY` | Preserves a dated risk/observation with its actual wording and structured subject; not automatically a fail. |
| `UNKNOWN` | No condition assertion; record the missing method/outcome/scope and any data-quality warning. |

**DECIDED:** AI image interpretation alone cannot promote an observation to verified physical condition. **OPEN:** Inspection method/qualification taxonomy, recency and advisory interpretation require reviewed sample records, verifier procedures and conflict cases before any aggregation.

## 10. Severe-use context

**DECIDED:** The current maintenance path accepts request-level severe-use keys ([`maintenance.ts:23-42`](../artifacts/api-server/src/routes/maintenance.ts)); this is **not** authoritative V2 operating context. A future factor requires `factorType`, source ID and provenance, observation timestamp, valid-from/to or duration, confidence, applicability/configuration, affected profile/domain, and evidence/derivation IDs. It can affect only profiles/rules that explicitly declare the factor. An arbitrary client boolean cannot directly change Health.

**OPEN:** Validate supported factor families (heavy load, high-temperature operation, severe environment, repeated harsh use) and their time windows from defensible manufacturer/profile evidence or measured data. Define consent/privacy handling for telemetry. No motorcycle-specific numeric threshold or weather inference is invented here.

## 11. Double-counting policy

**DECIDED:** Distinguish *causal source*, *semantic role* and *score contribution*. One physical event may produce multiple factual records, but only explicitly permitted, non-overlapping causal roles can influence a result. A recent brake replacement can close maintenance obligation and start a new brake lifecycle; its invoice is evidence for those facts, **not** proof of “perfect maintenance,” an independently measured condition, and an extra score for document presence. Confidence/coverage can reflect corroboration without becoming a mechanical bonus.

**DECIDED:** One mileage progression can drive a component distance estimate and a maintenance due state, but a later aggregate may not add both as independent identical mileage penalties. A ride may contribute a separately evidenced harsh-use feature only if the profile declares it and the input ledger records the shared ride/distance dependency. One incident, one inspection, one service and their copies share causal IDs. One instance has one scoring domain; secondary system links are explanatory.

**OPEN:** Proposed dependency graph needs review on multi-effect service and ride cases. Compare paired simulations with and without duplicated records; the duplicate must leave physical output unchanged while distinct independently verified facts may change their own scoped outcomes.

## 12. Contribution ledger

**DECIDED:** Each future normalized calculation should produce a machine-readable *internal* ledger entry with at least:

```text
calculationVersion, calculationId, inputDigest, asOf
ownershipEpoch, motorcycleId, configurationId
primaryDomain, componentInstanceId?, lifecycleId?, profileId?, profileVersion?
sourceFactType, sourceRecordId, sourceVersion?, sourceEventId?, causalGroupId
signalType, semanticRole, evidenceRefs, verificationScope
inputValueAndUnit?, transformationIdAndVersion, outputValueAndUnit?
eligibility, uncertaintyReasons, contributionKind, contributionReference
```

`contributionKind` distinguishes condition input, estimated wear, compliance, risk, confidence, coverage and explanation-only links. `contributionReference` identifies the domain/overall stage and later calibrated operation; it need not expose a numeric weight before one is approved. A reason trace must explain a hypothetical “Why is Health 84?” by following only actually included contributions and by showing excluded/unknown facts, version, profile and uncertainty. The ordinary client receives bounded safe reason codes, not raw private evidence, unrestricted descriptions or the full ledger.

**OPEN:** Canonical serialization, privacy retention, access-controlled audit export and whether a reproducible redacted digest can survive authorized deletion require security/privacy review. No ledger storage schema is implemented.

## 13. Aggregation candidates

**OPEN:** Compare candidates with the *same* normalized simulation manifests, domain-eligibility policy and evidence layer; do not tune a model by silently changing its inputs. None is a final winner or numerical formula.

| Strategy | Advantage | Weakness / double-counting risk | Sparse, unknown and critical-domain behavior | Interpretability / complexity |
| --- | --- | --- | --- | --- |
| A. Weighted eligible-domain aggregation | Simple, stable decomposition into seven domains; transparent weights if approved | Reweighting known domains can overstate a sparse bike; independent maintenance and component terms may count one service twice | Must expose coverage and a null/limited state when few domains known; a poor critical component can be diluted by healthy domains unless an additional rule exists | High interpretability; low calculation cost, but eligibility and weighting still need calibration |
| B. Causal risk-based aggregation | Models unresolved domain risks and direct incident/maintenance mechanisms without arbitrary global deductions | Risk dependencies/correlation are harder to verify; same mileage/incident may enter multiple paths | Unknown domains remain unknown; poor supported critical component can remain prominent, but uncertainty must not masquerade as risk | Medium interpretability if causal trace is explicit; greater model/design complexity |
| C. Constrained weighted domains with critical-component safeguards | Retains explainable domain baseline while preventing a supported severe critical condition from being averaged away | A floor or constraint can cause jumps; duplicate critical evidence or inconsistent profile eligibility can trigger it twice | Requires scoped, *verified* critical state and explicit insufficient policy; unknown never triggers a fictitious critical condition | Medium-high interpretability with reason codes; moderate compute, highest policy/calibration burden |

**DECIDED:** Test A **first as a transparent calibration baseline**, not as the default production choice; then test B and C on identical seeds. Compare sensitivity, counterexamples, critical-component behavior, discontinuities, sparse-data behavior, causal trace and expert adjudications. Never convert “remaining life 68%” directly into a Health score. **OPEN:** Final policy, weights, constraints and thresholds require simulation plus expert/field validation.

## 14. Simulation design

**DECIDED:** Future offline lab, not a production wear engine: ≥100 distinct synthetic motorcycles and preferably ≥500 deterministic, multi-year scenario timelines. Fix and record generator version/seed, synthetic catalog configuration, initial authority value, ownership epochs, profile/override versions, lifecycle transitions, service, evidence, inspection, incidents, telemetry, as-of times and expected invariants. Every evaluated checkpoint yields a *full normalized input manifest*, candidate output, internal contribution ledger and machine-readable invariant results. Missing candidate formulas remain explicit placeholders in the plan; this document produces **no scores**.

| Scenario axes | Required contrasts |
| --- | --- |
| Age/usage | New vs old, low vs high mileage, long histories, smooth vs discontinuous ride mileage |
| Maintenance/evidence | Strong/poor/missing maintenance; owner-only vs verified vs missing vs conflicting evidence; duplicate OCR/document/workshop association |
| Component identity | OEM, aftermarket, unknown fitment; no profile, pinned profile revisions, single and multiple replacement generations |
| Catalog | Model years, engines, variants, markets, language, literal UNKNOWN and request identity mismatch |
| Events | Scoped and unknown-area incidents, inspections pass/fail/advisory, corrections and tombstones |
| Authority/privacy | Mileage observation vs pending correction, transfer, evidence removal/redaction, authorized deletion boundaries |
| Operating context | Profile-supported ride telemetry, time windows and severe-use inputs; duplicated distance/usage |

**DECIDED:** Use stratified pairwise coverage plus targeted adversarial sequences, not a claim that 100 bikes exhaust the Cartesian product. For each seed, run paired metamorphic variants differing in exactly one fact (e.g., duplicate document, new profile version, replacement, plan tier) and inspect the ledger for the causal delta. Keep seed, manifest/digest and expected policy invariant in version control for repeatable review; do not include real rider data.

**OPEN:** Reference observations, expert-labelled cases, fairness/market coverage and acceptable discontinuity/calibration tolerances require collection and approval before candidate scores are trusted.

## 15. Invariants

**DECIDED:** The following must hold for any eventually approved V2 implementation:

1. Same normalized inputs, versions and as-of clock produce byte-identical canonical factual result and digest.
2. AI text, explanation wording, UI state and Free/Plus/Pro do not enter factual calculation.
3. One owner's unauthorised actions cannot select facts or snapshots for another owner/bike.
4. Query parameters cannot override persisted exact motorcycle identity.
5. `UNKNOWN` provenance/fitment cannot spontaneously become verified/applicable.
6. Insufficient evidence cannot yield an invented exact physical condition; low coverage alone cannot create mechanical failure.
7. A replacement cannot modify predecessor lifecycle, evidence attribution or old snapshots.
8. New profile versions cannot mutate results calculated with old pinned versions.
9. Pending mileage corrections do not change authority; observations do not silently update `current_mileage`.
10. Duplicate source evidence or a second representation of one service/incident does not create independent mechanical contributions.
11. A component has one primary scoring domain; secondary links do not add score.
12. Manufacturer schedules and service documentation are not physical inspections.
13. Snapshots are immutable except for an explicitly authorized deletion policy; identical canonical inputs coalesce without changing result.
14. If an affected component/domain is unknown, an incident cannot manufacture a specific physical defect.
15. Old `9.0.0` snapshots retain their original interpretation and are never backfilled as V2.

**OPEN:** Continuity and bounded sensitivity for calibrated scores require policy-specific definitions; these invariants intentionally do not assert every score decreases monotonically with time or mileage.

## 16. Property-based testing

**DECIDED:** Generate well-typed normalized manifests and event sequences, shrink failing examples, fix seeds on regression, and test properties both at pure-engine and transactional adapter boundaries:

| Generator / mutation | Property |
| --- | --- |
| Reorder independent records, repeat identical inputs, cross time-zone serialization | Same canonical manifest → same output and digest; intentionally order-sensitive source selection must be normalized and specified. |
| Increase current mileage with *no new service, replacement, observation or authority change*, holding all other inputs fixed | Distance-derived used wear must not reverse if an approved profile declares monotonic distance; **overall Health need not be monotonic**, and an uncalibrated profile cannot assert numeric change. |
| Insert verified maintenance or replacement | May improve an eligible signal; predecessor history and prior snapshot unchanged. |
| Replay/remove/duplicate document or OCR link | Duplicates do not inflate independent support or mechanical contribution; removal affects future support only, subject to retention policy. |
| Change owner/bike ID; replay cross-owner command | No cross-owner read/write, evidence reuse, cache hit or snapshot contamination. |
| Revise profile with old pinned version held fixed | Old replay unchanged; only subsequent newly pinned evaluation may differ. |
| Vary plan tier, AI response and explanation wording | Same factual output for identical authorized normalized input. |
| Vary query context against fixed persisted config | No V2 identity substitution. |
| Propose correction without committing authority | Same authoritative mileage-dependent input; warning/uncertainty may change only if proposal is an explicit selected evidence input. |
| Correct/tombstone event, replace component, change fact source/version | Only future affected computations invalidate; no mutation of old snapshots. |

**OPEN:** Once formulas exist, approve profile-specific monotonicity and bounded-change oracles; do not assert blanket overall-score monotonicity because valid repairs and new observations can improve Health.

## 17. Scale plan

**DEFERRED:** No large infrastructure is provisioned in this design task. Future load tiers: 1,000, 10,000, 100,000 and 1,000,000 motorcycles. Specify measured variables rather than fabricated production volumes: let `C` be active components per bike, `E` evidence/events per bike, `S` retained snapshots per bike, and `R` recalculations per bike per time window. Input-row budget is approximately `N × (C + E + S)` and compute demand approximately `N × R × cost(selected evidence + components)`, with heavily skewed long-history bikes tested separately. Benchmark median/p95/p99 latency, queue lag, DB reads, memory, storage bytes per snapshot, lock contention and duplicate-job rate at each tier.

**DECIDED:** Design for bounded and indexed selection by motorcycle/ownership epoch, active lifecycle/slot, configuration/type/profile/version, fact/subject, event time, snapshot version/fingerprint and recalc queue key. Pin manifest before compute; use an immutable result cache keyed by version plus canonical digest/ownership scope, not just a clock bucket. Coalesce concurrent identical work with idempotent insert, transactionally recheck ownership/access, and persist once. Invalidate future eligibility when catalog/profile/evidence/authority/lifecycle revisions change; do not invalidate or rewrite historical snapshots. Async jobs need bounded retries, dead-letter visibility and deletion/transfer cancellation or reauthorization. Determinism must be independent of worker count, query order and cache hit.

**OPEN:** Choose recalc cadence, retention/storage costs, queue architecture, indexes and SLO targets only after representative benchmark measurements; include 1M-bucket projections and privacy/deletion costs in approval.

## 18. Data integrity

**DECIDED:** Proposed integrity contract, subject to future schema review:

| Boundary | Requirement |
| --- | --- |
| Identity/catalog | Motorcycle references a persisted exact configuration; reference resolves to an immutable identity/version for the calculation. Never trust submitted make/variant as authority. |
| Component lifecycle | Instance belongs to one motorcycle; one current occupant per slot; replacement is atomic; transitions append with ordered revision, predecessor/successor lineage and as-of interval. |
| Evidence | Same-bike and authorized-owner subject/link checks; reference specific claim and lifecycle; keep verification scope and independent underlying artifact identity. |
| Maintenance | Completion references applicable rule/source when known; retain actual provenance and evidence tier; legacy self-report remains distinguishable. |
| Odometer | Current value updated only by existing authorized paths; observation/proposal FK and idempotency independent of authority; no negative mileage deltas inferred. |
| History | Corrected/tombstoned composition explicit; transfer preserves nonprivate lineage and redacts private prior-owner details. |
| Snapshots | Immutable result + version/ownership epoch/config/profile/manifest digest; atomic write of result/category/ledger references with unique canonical input identity. |

**DECIDED:** Enforce ownership and foreign-key boundaries in the eventual DB/read model, validate input invariants at command boundary, and recheck authority within persistence transaction. Failed transaction leaves no partial result; concurrent same-input requests resolve one winner. Audit privileged purge, source verification and version transitions. Recovery replays *pinned* manifests under their engine version where permitted, not current mutable catalog facts. Existing lifecycle and purge protections must be preserved ([`component-lifecycle.md:15-25`](component-lifecycle.md), [`health-v2-architecture-audit.md:8`](health-v2-architecture-audit.md)).

**BLOCKED:** Designing actual columns, new migrations and retention policies is blocked until §22 privacy/manifest and evidence decisions close. Applied migrations remain untouched.

## 19. Security

**DECIDED:** Health truth is server-derived. AI, client cache/UI, arbitrary request params and subscription code cannot write facts or set scores; authorization is checked at both read/input selection and transactional persistence. Scope every source, evidence link, snapshot, cache key, history query and background job to motorcycle and ownership epoch. A prior owner’s private artifacts must not leak through reasons or ledger after transfer; do not expose document paths, invoice text, sensitive unstructured incident details or full internal ledger in normal API output. Treat OCR/AI text as untrusted until an explicitly validated user command commits a scoped fact.

**DECIDED:** Future tamper detection compares canonical input digest, versioned source IDs and stored output digest; audit privileged evidence-verification transitions, purge and recalculation initiation. Rate-limit and coalesce recalculation, protect against mass assignment and forged configuration/profile IDs, and ensure authorized deletion also removes or makes inaccessible derived sensitive manifests/caches. A digest is not authorization and cannot substitute for ownership checks. V9 Passport/AI currently use latest ownership-matched snapshots without a version selector, so future selectors must label versions safely ([`health-v2-architecture-audit.md:11`](health-v2-architecture-audit.md)).

**OPEN:** Retention/encryption/access roles for full manifests and internal ledgers need privacy and threat review. No security code is changed here.

## 20. Acceptance criteria

**DECIDED:** A production-implementation *proposal* may pass this gate only when reviewers can inspect: (1) closed or explicitly deferred policy decisions with owners and evidence, (2) one canonical input/output/ledger contract, (3) reproducible ≥100-bike/≥500-timeline simulation fixtures covering §14, (4) candidate A/B/C comparisons on identical manifests, (5) a documented source/verification taxonomy, (6) bounded privacy-safe historical replay/retention design, (7) planned scale benchmarks at all four tiers, and (8) an independent review of ambiguous domain mappings.

**DECIDED:** Later implementation validation must show zero observed cross-owner or cross-motorcycle leakage, AI/plan/UI factual influence, fabricated exact values, unauthorized identity overrides, unexplained included ledger contributions, unapproved duplicate contributions or historical V9 mutations in exhaustive specified fixtures and generated property tests. Same pinned manifest/version must replay identically. These are *zero-violation correctness criteria*, not claims of production statistical certainty. A real-world calibration set must be disjoint from tuning scenarios.

**BLOCKED:** Production approval cannot be claimed from this document alone: formulas, weights, per-profile validation, numerical tolerances, real measurements and review sign-off are still missing. **OPEN:** Select quantitative model-quality and latency/storage SLOs using expert-labelled field data and benchmark baselines, not arbitrary numbers.

## 21. Implementation sequence

**DEFERRED:** All items below are future work, **not implemented by this document**. Stage gates prevent a thin UI/API from presenting an uncalibrated estimate as fact.

1. **FOUNDATION:** Approve §22 evidence, privacy and compatibility decisions; write normalized contracts and ledger schema in `lib/api-spec/openapi.yaml` and versioned domain types under `artifacts/api-server/src/lib/`. Design new *forward* DB migrations in `lib/db/src/schema/rahal.ts` for manifest/snapshot references and any needed verified fact types; preserve applied migrations. Establish exact saved-configuration read adapter (`routes/motorcycleCatalog.ts`, `routes/maintenance.ts`), component transition/profile read model (`routes/components.ts`), odometer (`routes/garage.ts`, `routes/ride.ts`, `routes/sync.ts`) and evidence/history adapters. Protect V9 route and snapshot selection behavior during compatibility design.
2. **CALCULATION:** Build offline deterministic Component Intelligence, Evidence/Confidence, History and V2 Health candidate engines in new focused `artifacts/api-server/src/lib/` modules. Keep `healthEngine.ts` V9 behavior/version frozen; pin profile versions and override layers. Build machine-readable contribution ledger and insufficient-evidence semantics *before* numerical calibration. Implement A/B/C as **simulation candidates only** after their mathematical contracts are approved.
3. **INTEGRATION:** Only after calibration approval, add versioned V2 orchestration in `routes/healthIntelligence.ts`, maintenance mapping in `lib/maintenanceEngine.ts`/`lib/maintenanceCommand.ts`, and immutable versioned persistence. Add explicit V9/V2 read selectors to `routes/passport.ts`, `routes/ai.ts` and downstream clients (`artifacts/rahal/context/HealthContext.tsx`, `artifacts/rahal/lib/healthPhase9.ts` and generated API client). AI remains explanation-only; `routes/aiReceipt.ts` stays a confirmed domain-command boundary. Billing/access modules (`lib/garageAccess.ts`, `routes/billing.ts`, `lib/aiCredits.ts`) are checked for factual invariance, not used as score inputs.
4. **VALIDATION:** Build seeded simulation fixtures and property tests beside `lib/healthEngine.test.ts`, `test/phase9.integration.test.ts`, `test/component-lifecycle.integration.test.ts` and new V2 contract/load/security suites. Measure cohort behavior, expert review, replay, double counting, ownership, profile revisions, corrections and 1k→1M projected load. Reject unexplained deltas; keep V9 regression suite green.
5. **ROLLOUT:** After approval, deploy V2 as separately labeled version alongside V9, with migration backfill only of *new* schema metadata where justified, never recomputation or mutation of old V9 snapshots. Shadow-evaluate and compare safely before enabling public V2 output; stage by server capability, not plan tier. Monitor input invalidation, null/unknown rates, replay equality, queue health and privacy boundaries. Provide explicit fallback to historical V9 interpretation, not a silent switch of semantics.

**BLOCKED:** FOUNDATION's schema work waits for privacy and evidence decisions; CALCULATION's final formula waits for candidate comparison; INTEGRATION and ROLLOUT wait for approved calibration and security validation.

## 22. Open decisions

This is the final decision register. **OPEN** entries name the specific evidence required to close them; “DECIDED” entries are constraints from the approved specification, not retrospective claims that V2 exists.

| State | Decision / required closure evidence |
| --- | --- |
| **DECIDED** | Seven domains; each installed component has one authoritative scoring domain; secondary links never duplicate a score. Need catalog review to instantiate ambiguous type mappings (§2). |
| **DECIDED** | Persisted exact configuration and `motorcycles.current_mileage` are authorities; request context, mileage observation and pending correction are not (§5–6). |
| **DECIDED** | Preserve V9, propose new `10.0.0`, pin history, keep AI/plans/UI outside factual computation, keep predicted/observed/coverage/confidence separate (§1, §4, §15). |
| **OPEN** | **Ambiguous component map:** review manufacturer part identities, replaceable subassemblies, slots and expert sign-off for ABS, bearings, fan, charging, electronic suspension and combined controls; paired simulations confirm no duplicate contribution. |
| **OPEN** | **Profile families/inputs:** collect manufacturer/service engineering ranges, actual installation anchors and available operating-context data for brakes/tires/battery/chain/sprockets/filters/plugs; test unit/range and missing-input fixtures. No numerical wear formula before this. |
| **OPEN** | **Evidence taxonomy and observation promotion:** approved verifier procedures, annotated OCR/document/workshop/inspection samples, duplicate and conflict cases, freshness studies and explicit subject/scope rules (§3, §9). |
| **OPEN** | **Rule/incident mappings:** sample catalog maintenance facts, multi-domain services, structured incident/inspection cases and expert review; evaluate attribution and false-positive rate in seeded cohorts (§7–9). |
| **OPEN** | **Limited-confidence/insufficient policy:** compare sparse and contradictory cohort outputs with expert judgements; set evidence prerequisites and test that no unknown is upgraded to a measured condition (§4, §13–14). |
| **OPEN** | **Severe use and telemetry:** confirm available source, duration, provenance, applicable profiles and privacy basis; run paired cases that isolate distance from harsh-use features (§10–11). |
| **OPEN** | **Odometer anomalies/corrections:** obtain real observation distributions and documented correction-commit behavior; test decreases, large jumps, stale readings and pending proposals (§6, §16). |
| **OPEN** | **Aggregation policy:** compare A/B/C on identical ≥500 timelines and a disjoint expert-labelled sample, including sparse, unknown and verified critical cases; examine sensitivity, ledger causality and discontinuities before weights/constraints (§13–14, §20). |
| **OPEN** | **Manifest/privacy/replay:** security/privacy review of redaction, deletion, transfer and retention; demonstrate deterministic replay with permitted pinned data and explicit “unavailable to replay” when purged (§12, §18–19). |
| **OPEN** | **Compatibility/API:** replay old clients against persisted configuration, decide mismatch behavior, finalize wire names/units/version selectors and mixed-history labelling (§5, §21). |
| **OPEN** | **Scale and numerical acceptance:** benchmark representative history distributions at 1k/10k/100k/1M projections, set reviewed latency/storage SLOs and calibrated model-quality tolerances (§17, §20). |
| **BLOCKED** | Production V2 formulas, schema migrations, integration and rollout cannot be approved until evidence taxonomy, retention, candidate comparison and validation gates close. |
| **DEFERRED** | UI design, packaging, final numerical weights/thresholds, production infrastructure and production wear calculation are later work. Neither this document nor a simulated score authorizes their implementation. |