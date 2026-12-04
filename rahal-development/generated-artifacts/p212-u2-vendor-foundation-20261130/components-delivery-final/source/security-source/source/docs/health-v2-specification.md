# RAHAL Health V2 Specification — Design Contract

**Status: PROPOSED V2.** This is a design gate, not an implementation. It defines the intended contract for a future `HEALTH_CALCULATION_VERSION = "10.0.0"` without selecting final numerical weights, thresholds or wear formulas.

**Status: CURRENT BEHAVIOR.** Health `9.0.0` remains unchanged. Its stored snapshots retain their original meaning. The [Health V2 architecture audit](health-v2-architecture-audit.md) documents the current calculation and its code references.

## 1. Domain model

**Status: PROPOSED V2.** Health V2 has seven mechanical domains:

1. Engine & Drivetrain
2. Brakes
3. Tires & Wheels
4. Chain / Final Drive
5. Fluids
6. Electrical / Battery
7. Suspension / Steering

Each domain may contain distinct **predicted wear**, **observed condition**, **maintenance compliance**, **confidence**, **coverage**, and **uncertainty**. Overall Motorcycle Health is an aggregation of eligible domain results, not a synonym for any one of those quantities.

**Status: PROPOSED V2.** Service history, evidence coverage, AI, weather, ride count and generic documents are *not* Health domains. A dated service may support compliance or an attributed component fact; evidence supports the reliability and coverage of a claim; permitted operating context may inform a component profile. None becomes an independent mechanical score simply by existing.

**Status: OPEN DECISION.** The exact boundaries for components that span domains—for example, an engine-related electrical part—must be defined before aggregation so one fact cannot contribute twice.

## 2. Data contracts

**Status: PROPOSED V2.** Calculations consume a normalized, immutable-at-evaluation input manifest containing:

- Motorcycle and ownership-epoch identifiers; the persisted exact catalog configuration identifier and resolved identity dimensions.
- An explicit `asOf` timestamp; authoritative current mileage and its authority descriptor.
- As-of installed component instance and slot identifiers, lifecycle transition identifiers, pinned profile IDs and versions, effective parameters and attributed override layers.
- Applicable maintenance rule/source versions, completion identifiers and their domain relationships.
- Fact-specific evidence references, subject/lifecycle attribution, asserted values, provenance, verification information, observation time and mileage, conflicts and selection-policy version.
- Applicable structured incident and inspection facts, and only profile-supported usage inputs.

Outputs must distinguish a **known value**, a **supported estimate**, an **observed condition**, and **unavailable or insufficient evidence**. A missing number is not zero, 100, “new,” “failed,” or “healthy.” Units and applicability are mandatory for any numerical component output.

**Status: CURRENT BEHAVIOR.** V9 receives flattened evidence, conflicts, uncertainty-event count, current mileage and a caller-supplied clock; its snapshot does not retain a complete reproducible source-input manifest ([`healthEngine.ts:59-67`](../artifacts/api-server/src/lib/healthEngine.ts), [`healthIntelligence.ts:144-160`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** The precise manifest retention, privacy and deletion policy—including how to reproduce a result after private evidence is redacted—requires approval before schema design.

## 3. Component Engine contract

**Status: PROPOSED V2.** The deterministic path is:

```text
Motorcycle
  → persisted exact catalog configuration
  → as-of CURRENT installed instance and slot
  → assigned reusable profile and pinned profile version
  → baseline, configuration and permitted instance parameters
  → normalized component inputs and attributed evidence
  → deterministic Component Intelligence Engine
  → component result
  → Health Engine
```

A result contains at least the component instance ID, type and slot; profile ID/version; calculation timestamp and as-of mileage; estimated wear used and remaining life **where calculable**, with units; applicability; confidence; uncertainty and conflict indicators; reason codes; and supporting evidence references. Predicted wear and observed condition are separate fields. The result must identify missing prerequisites rather than manufacture a percentage.

**Status: CURRENT BEHAVIOR.** Component instances, immutable profile versions, exact-configuration assignments, override layers and transitions exist, but Health does not read them and no component wear formula is evaluated ([`component-lifecycle.md:5-17`](component-lifecycle.md), [`healthIntelligence.ts:80-149`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** The supported estimate types, units, acceptable input ranges and model calibration criteria must be specified per reusable profile family before any evaluator is implemented.

## 4. Evidence/Confidence contract

**Status: PROPOSED V2.** Evidence is evaluated against the *specific claim* it supports: subject motorcycle and component lifecycle, fact type, source event/document, observation time and mileage, asserted value, provenance, verification scope and independence from other sources. The layer must distinguish owner statement, document evidence, OCR extraction, actual document verification, workshop verification, workshop association, manufacturer-backed *knowledge*, system-generated inference and unknown. It must not turn one of these into another by inference.

Deduplication uses the underlying event or document and independent source identity, not the number of records referencing it. Conflicting assertions remain visible as conflicts and uncertainty. A receipt can support that a service was documented; it does not by itself measure present brake-pad thickness. Evidence confidence describes how well a *particular claim* is supported. Evidence coverage describes how much of the relevant domain or motorcycle has adequate evidence. Neither is mechanical condition.

**Status: CURRENT BEHAVIOR.** Maintenance stores richer `verification`, `provenance` and `evidence_tier` fields, but V9 Health maps only `verification`; an authoritative `VERIFIED_OCR` maintenance insertion still has `owner_recorded` verification in that adapter ([`maintenanceCommand.ts:111-132`](../artifacts/api-server/src/lib/maintenanceCommand.ts), [`healthIntelligence.ts:24-30`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** Verification requirements for each claim type, evidence expiry, source-independence rules and conflict-resolution policy need an approved taxonomy. “Workshop associated” must not be silently promoted to “workshop verified.”

## 5. Catalog Context contract

**Status: PROPOSED V2.** Resolve manufacturer, model, year, engine, variant, market and language from the motorcycle’s **persisted exact configuration on the server**. Treat `UNKNOWN` as a literal unresolved dimension, not a wildcard or proof of compatibility. Select component assignments and applicable manufacturer knowledge through this resolved identity and pinned source versions. Record which identity and source versions were used.

Legacy request context may be accepted as a compatibility/display parameter or checked against the stored identity. It cannot silently choose different V2 facts for the same motorcycle. A mismatch should produce an explicit validation or compatibility outcome.

**Status: CURRENT BEHAVIOR.** Component profile lookup uses the persisted configuration, but the maintenance loader feeding V9 Health takes variant, market and language from request query parameters ([`components.ts:167-202`](../artifacts/api-server/src/routes/components.ts), [`maintenance.ts:43-89`](../artifacts/api-server/src/routes/maintenance.ts)).

**Status: OPEN DECISION.** The exact response for old clients that send incomplete or mismatching context—and the rollout boundary between V9-compatible and V2 requests—must be settled without changing V9 history.

## 6. Odometer Authority contract

**Status: PROPOSED V2.** `motorcycles.current_mileage` remains the authoritative current value. The Odometer Authority layer supplies that value, its as-of context and provenance alongside *separately labeled* installation/removal mileage, mileage events, ride-derived distance, maintenance completion mileage and pending corrections. Observations can establish a conflict or data-quality warning; they cannot silently replace the authoritative value. A pending correction never becomes authoritative merely because it is newer.

Component distance calculations must identify which installation anchor they use and refuse unsupported distance estimates when that anchor is missing or inconsistent. Reuse of the same ride distance through both odometer progression and an operating-context feature must be accounted for explicitly.

**Status: CURRENT BEHAVIOR.** V9 Health and maintenance read `motorcycles.current_mileage`; event observations and pending correction proposals do not replace it ([`maintenance.ts:60-65`](../artifacts/api-server/src/routes/maintenance.ts), [`garage.ts:483-554`](../artifacts/api-server/src/routes/garage.ts)).

**Status: OPEN DECISION.** How an approved correction would affect *future* calculations, historical mileage interpretation and input manifests requires a separate authority decision. This specification makes no change to odometer rules.

## 7. Maintenance integration model

**Status: PROPOSED V2.** A maintenance rule has an explicit applicable configuration, source/version, service subject and domain relationship. Its calculated compliance state produces a **domain-attributed maintenance-risk or compliance signal**, not a generic global point deduction or a physical inspection result. For example, overdue brake work is brake-related maintenance risk; overdue oil service is engine/drivetrain-related risk; a tire-service due state is tire-related risk.

A verified completion may resolve a schedule obligation and may support a component-specific fact only when its work and lifecycle attribution actually justify that fact. Manufacturer schedule knowledge establishes the rule, not that the work happened or that the part is presently sound. Legacy self-reported service remains identifiable as such.

**Status: CURRENT BEHAVIOR.** V9 creates synthetic schedule scores and a physical-category service-proxy score of 85 for recognized completion labels; it does not inspect an installed component ([`healthIntelligence.ts:104-121`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** A reviewed rule-to-domain mapping, handling of multi-domain service and the shape of maintenance risk in aggregation remain to be specified. No numerical penalty is selected here.

## 8. Incident model

**Status: PROPOSED V2.** A `DAMAGE` or `INCIDENT` event with a structured, supported affected subject is associated with that component lifecycle and domain. The event contributes an unresolved risk/uncertainty signal until applicable observations establish condition or resolution. If the affected area is unknown, expose motorcycle-level uncertainty and a reason code; do not claim every component is damaged or apply a blind point deduction. Corrected or tombstoned events follow the history layer’s active-composition rules.

**Status: CURRENT BEHAVIOR.** V9 counts active damage/incident events among its latest 200 history events and applies capped global confidence/coverage penalties and generic warnings, without assigning component damage ([`healthIntelligence.ts:123-140`](../artifacts/api-server/src/routes/healthIntelligence.ts), [`healthEngine.ts:150-176`](../artifacts/api-server/src/lib/healthEngine.ts)).

**Status: OPEN DECISION.** Approved affected-area vocabulary, resolution evidence and the treatment of unresolved severe incidents need domain review.

## 9. Inspection model

**Status: PROPOSED V2.** An inspection is structured evidence: inspectable subject, measured or assessed attribute, observation time, method, verifier and result. A passing result supports only the inspected claims within its scope and applicable recency; it does not certify the entire motorcycle. A structured failure can inform observed condition or a domain-specific risk only if its subject and failure reason are attributable. An unstructured “pass/fail” or AI image opinion alone cannot become authoritative observed condition.

A permitted transition to observed condition requires a defined claim type, attributable component/domain and lifecycle, approved evidence and verification rule, and a traceable decision. Predicted wear remains a separate estimate even when an observation exists.

**Status: CURRENT BEHAVIOR.** V9 Health does not load inspection records as condition inputs ([`healthIntelligence.ts:80-149`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** Which inspection methods, measurements and verifier roles qualify for each observed-condition claim requires explicit approval.

## 10. Aggregation architecture

**Status: PROPOSED V2.** Aggregate in stages: eligible instance results and observations inform a domain; domain-specific maintenance risk and incidents are reconciled without counting the same causal event twice; eligible domain condition results then inform overall Motorcycle Health. Confidence, coverage and uncertainty accompany these results but are not extra mechanical domains or automatic condition deductions. An estimated “68% brake life remaining” is neither “Brake Health 68” nor “Overall Health 68.”

Maintain a contribution ledger linking each output signal to its source fact, lifecycle and causal role. A service record cannot simultaneously inflate service history, component condition and maintenance compliance as independent proof. Mileage progression cannot be counted once as wear and again as a generic mileage penalty. A component/profile duplicated across slots cannot be counted twice without a real distinct installed instance and rule. Aggregation must expose the effect of missing domains instead of quietly reweighting sparse evidence into unwarranted certainty.

**Status: CURRENT BEHAVIOR.** V9 uses fixed category weights and coverage-weighted supported-category aggregation; its categories include service history and evidence coverage ([`healthEngine.ts:28-31`](../artifacts/api-server/src/lib/healthEngine.ts), [`healthEngine.ts:164-185`](../artifacts/api-server/src/lib/healthEngine.ts)). Those are V9 semantics, not the proposed V2 domain set.

**Status: OPEN DECISION.** Final domain weights, eligibility rules, risk transfer, calibration and numerical aggregation are deferred until simulation and review. No global deduction or component-percentage averaging is specified.

## 11. Insufficient-evidence model

**Status: PROPOSED V2.** Every component, domain and overall result can distinguish:

- **Score available:** sufficient applicable condition information under an approved policy, with confidence and coverage reported separately.
- **Limited-confidence estimate:** an explicitly labeled estimate with known limitations; it must not masquerade as a measured condition or normal high-confidence result.
- **Insufficient evidence:** nullable condition/score, a machine-readable reason and the missing prerequisite(s).

A missing installation anchor, unsupported or conflicting profile, unknown fitment, unresolvable evidence conflict or lack of relevant condition information can produce an insufficient component/domain outcome. Low coverage is not itself evidence of poor mechanical condition. A motorcycle may have sound evidence in some domains and insufficient evidence in others; the public result must preserve that distinction.

**Status: CURRENT BEHAVIOR.** V9 nulls a category score below 35% category coverage and the overall score below three supported categories or 35% weighted coverage ([`healthEngine.ts:111-118`](../artifacts/api-server/src/lib/healthEngine.ts), [`healthEngine.ts:164-181`](../artifacts/api-server/src/lib/healthEngine.ts)). These thresholds remain V9-only.

**Status: OPEN DECISION.** V2 eligibility criteria, permitted limited-confidence presentation and calibrated thresholds need simulation and validation; this contract does not choose arbitrary numerical cutoffs.

## 12. Versioning model

**Status: PROPOSED V2.** Reserve calculation version `10.0.0` for an approved future contract; do not activate it now. Every future snapshot identifies its calculation version, exact configuration, selected profile IDs/versions and effective override layers, installed instances/lifecycles, maintenance and evidence-selection versions, odometer authority, `asOf` timestamp, normalized input digest and result. Version the deterministic implementation and parameter semantics needed to replay that manifest. A profile revision changes subsequent calculations, not prior snapshots.

**Status: CURRENT BEHAVIOR.** V9 identifies itself as `9.0.0`; snapshots store version and fingerprint but not a complete replayable input manifest ([`healthEngine.ts:5-8`](../artifacts/api-server/src/lib/healthEngine.ts), [`healthIntelligence.ts:150-160`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** Manifest storage form, retention, privacy, exact fingerprint canonicalization and handling of nonreplayable external sources need approval before implementation.

## 13. Historical model

**Status: PROPOSED V2.** History is as-of and lifecycle-aware. A replacement closes one installed component lifecycle and begins another. Evidence attributed to Brake Set #1 remains with Brake Set #1 after Brake Set #2 is installed unless a separately supported fact explicitly concerns the successor. Wear origin never transfers automatically. Each historical Health result keeps its original calculation version, selected component generations, profile parameters and meaning; mixed-version views must identify non-comparability rather than draw an unlabeled continuous trend.

**Status: CURRENT BEHAVIOR.** Component transitions preserve replacement lineage, while V9 snapshots remain ownership-epoch-scoped and immutable except for authorized permanent purge; V9 does not consume component lifecycles ([`component-lifecycle.md:15-25`](component-lifecycle.md), [`healthIntelligence.ts:80-149`](../artifacts/api-server/src/routes/healthIntelligence.ts), [`healthIntelligence.ts:303-343`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** The limits of replay after ownership-transfer redaction and permanent deletion must be explicit. A saved historical result may remain interpretable even where its original private inputs can no longer be retained or recomputed.

## 14. Subscription invariance model

**Status: PROPOSED V2.** For identical normalized inputs and calculation version, Free, Plus and Pro produce identical factual component, evidence and Health results. A plan may govern access to explanation depth, AI guidance, reports, historical analysis or tools—but no plan field enters a deterministic calculation input, profile selection, evidence verification or score branch. Tests must compare both result invariance and separate access/presentation behavior.

**Status: CURRENT BEHAVIOR.** V9’s calculator has no plan input. Garage entitlement can restrict access to a motorcycle and thereby access to Health endpoints; it does not alter the formula ([`healthEngine.ts:59-67`](../artifacts/api-server/src/lib/healthEngine.ts), [`garageAccess.ts:40-129`](../artifacts/api-server/src/lib/garageAccess.ts)).

**Status: OPEN DECISION.** Future entitlement and product presentation policy is outside the factual calculation contract.

## 15. AI boundary

**Status: PROPOSED V2.** AI is downstream of deterministic facts and calculations. It may read authorized Health, component, history, maintenance, catalog and evidence outputs to explain or advise. It cannot calculate or overwrite Health, assign component wear, certify or promote evidence, edit catalog truth, rewrite history or change verification status. User-confirmed domain commands remain the only route by which AI-assisted input may become a core fact, subject to normal validation and provenance.

**Status: CURRENT BEHAVIOR.** V9 does not call AI. AI can read a stored Health snapshot; an OCR proposal alone does not change Health, while an explicit validated user commit can insert a maintenance record subsequently consumed by Health ([`ai.ts:206-251`](../artifacts/api-server/src/routes/ai.ts), [`aiReceipt.ts:79-202`](../artifacts/api-server/src/routes/aiReceipt.ts)).

**Status: OPEN DECISION.** Any additional AI-assisted input workflow needs its own explicit confirmation and fact-verification contract; none is authorized by this specification.

## 16. Public output contract

**Status: PROPOSED V2.** A future versioned API result should carry, at minimum:

| Field group | Meaning |
| --- | --- |
| Identity and version | Motorcycle/ownership context, calculation version, `asOf`, snapshot identifier and normalized-input digest. |
| Overall Health | Nullable score or result, explicit status, and whether the result is observed-supported, estimate-supported or insufficient. |
| Evidence | Separate coverage and confidence, their scopes, important missing prerequisites and conflicts. |
| Domains | Seven named domain states, with condition, attributed maintenance risk, confidence, coverage, uncertainty and reason codes kept distinct. |
| Components | Per-instance lifecycle/type/slot, profile/version, nullable predicted wear/remaining life with units, separate observed condition, applicability and evidence references. |
| Explanations | Bounded machine-readable warnings and uncertainty reasons, with traceable contributing facts; no private document paths or unstructured sensitive history by default. |

Null must mean “not established,” not zero. The API should distinguish an unavailable estimate from an observed healthy condition. Historical results expose their version and legacy semantic label; a V9 “brakes” category must not be represented as a V2 inspected-brake result.

**Status: CURRENT BEHAVIOR.** V9 publishes overall and category scores, statuses, confidence, evidence coverage and bounded explanation codes through its current routes ([`healthEngine.ts:68-92`](../artifacts/api-server/src/lib/healthEngine.ts), [`healthIntelligence.ts:299-343`](../artifacts/api-server/src/routes/healthIntelligence.ts)).

**Status: OPEN DECISION.** Exact wire names, units, localization and compatibility envelope require API review. UI design is outside this specification.

## 17. Simulation model

**Status: PROPOSED V2.** Build a deterministic, seeded simulation lab of **at least 100 synthetic motorcycles** over multiple years. Vary new/old motorcycles, high/low mileage, strong/poor maintenance compliance, sparse/conflicting evidence, OEM/aftermarket/unknown fitment, one and multiple replacements, model years, variants and markets, long histories, accidents, structured inspections, mileage observations, pending corrections and profile-supported ride telemetry.

Track a timeline of source events and as-of calculations for each bike. Check invariants and explain each change through the contribution ledger: replacement changes the current instance, not the predecessor’s history; missing evidence may lower coverage but cannot by itself create mechanical failure; a pending correction cannot change authority; a documented incident with unknown affected area cannot fabricate a damaged component. Detect unexplained discontinuities, contradictory outputs, double counting, confidence inflation and implausible calibration distributions. Include reproducible seeds and regression fixtures so a later parameter change can be compared against the same fleet.

**Status: OPEN DECISION.** Acceptance tolerances and numerical calibration cannot be finalized until candidate formulas and real-world validation evidence are reviewed.

## 18. Test matrix

**Status: PROPOSED V2.** Before release, test the following as separate contracts:

| Area | Required assertions |
| --- | --- |
| Determinism | Identical normalized input, pinned clock and version yield identical result and digest; relevant changes invalidate appropriately. |
| Catalog | Persisted seven-dimension identity wins over mismatching or partial request context; literal `UNKNOWN` is not wildcard fitment. |
| Profiles | Reusable profiles, immutable versions, units, baseline/configuration/instance override precedence and applicability; no per-model algorithm or origin-based quality proxy. |
| Lifecycle | `STAGED` excluded; one current instance per slot; removal/replacement and multiple generations retain attributable history. |
| Estimates and observations | Predicted remaining life does not equal domain Health; an inspection supports only its scoped claims; AI image opinion alone cannot verify condition. |
| Evidence | Owner, document, OCR, workshop-verified, workshop-associated, manufacturer-backed, system and unknown stay distinct; duplicates do not inflate support; conflicts remain visible. |
| Maintenance | Rules map explicitly to domains; completions do not become unearned observations; service history does not inflate multiple independent domains. |
| Mileage and rides | Current mileage remains authoritative; installation and completion anchors retain provenance; pending corrections have no authority; usage is not counted twice. |
| Incidents and inspections | Known affected subjects are attributed; unknown incidents create uncertainty without invented condition; corrected events and structured pass/fail remain scoped. |
| Insufficient evidence | Missing inputs produce nullable or explicitly limited results; coverage and mechanical condition remain independent. |
| History/versioning | V9 rows unchanged; V2 snapshots replay with pinned inputs; profile revisions and replacements affect future results only; privacy redaction is handled explicitly. |
| Subscription and AI | Same factual result across Free/Plus/Pro for identical inputs; AI explanation cannot write core facts; a proposal without a confirmed domain command has no effect. |
| Fleet simulation | At least 100 multi-year seeded motorcycles exercise the full scenario set and detect hidden arbitrary jumps or double counting. |

**Status: CURRENT BEHAVIOR.** Existing V9 unit/integration tests validate V9 behavior, not the unimplemented V2 contract ([`healthEngine.test.ts`](../artifacts/api-server/src/lib/healthEngine.test.ts), [`phase9.integration.test.ts`](../artifacts/api-server/src/test/phase9.integration.test.ts)).

## 19. Open design decisions

**Status: OPEN DECISION.** Approval is required before implementation for:

1. Candidate reusable wear-profile families, units, validated parameter ranges and operating-context inputs.
2. Which observations qualify as verified component condition, and how inspection scope, age and conflicts affect that claim.
3. Explicit rule-to-domain, incident-to-domain and cross-domain contribution mappings.
4. Eligibility and limited-confidence criteria for component, domain and overall results.
5. Final numerical weights, thresholds, risk treatment and calibration criteria—**none are selected here**.
6. Evidence independence, expiry, selection policy and conflict-resolution rules.
7. Historical manifest storage, reproducibility versus privacy/retention, and behavior after transfer redaction or authorized deletion.
8. Version-aware API compatibility and handling of legacy request context.
9. How profile-supported telemetry is attributed without counting the same mileage or ride signal twice.

**Status: PROPOSED V2.** Reject a candidate design if it invents exact condition from insufficient data, makes AI authoritative, conflates evidence quality with condition, changes V9 history, requires unnecessary per-model formulas, uses country of origin as a quality proxy, lets request parameters override stored identity, applies blind global deductions, or counts the same evidence or usage twice.

## 20. Exact implementation modules expected later

**Status: PROPOSED V2.** This is a future modification map, **not work performed by this specification**:

- **Calculation contracts and new focused engines:** retain V9 semantics in [`artifacts/api-server/src/lib/healthEngine.ts`](../artifacts/api-server/src/lib/healthEngine.ts); introduce separate V2 Health aggregation, Component Intelligence, Evidence/Confidence, Catalog Context, Odometer Authority and History modules under `artifacts/api-server/src/lib/`.
- **Authority and integration:** version-aware orchestration in [`artifacts/api-server/src/routes/healthIntelligence.ts`](../artifacts/api-server/src/routes/healthIntelligence.ts); persisted-context maintenance selection in [`artifacts/api-server/src/routes/maintenance.ts`](../artifacts/api-server/src/routes/maintenance.ts); schedule calculation and completion provenance review in [`artifacts/api-server/src/lib/maintenanceEngine.ts`](../artifacts/api-server/src/lib/maintenanceEngine.ts) and [`artifacts/api-server/src/lib/maintenanceCommand.ts`](../artifacts/api-server/src/lib/maintenanceCommand.ts); exact catalog/profile resolution in [`artifacts/api-server/src/routes/motorcycleCatalog.ts`](../artifacts/api-server/src/routes/motorcycleCatalog.ts) and [`artifacts/api-server/src/routes/components.ts`](../artifacts/api-server/src/routes/components.ts).
- **Odometer and history read models:** review [`artifacts/api-server/src/routes/garage.ts`](../artifacts/api-server/src/routes/garage.ts), [`artifacts/api-server/src/routes/ride.ts`](../artifacts/api-server/src/routes/ride.ts) and [`artifacts/api-server/src/routes/sync.ts`](../artifacts/api-server/src/routes/sync.ts) as sources; do not change their mileage authority merely to support V2.
- **Persistence and contracts:** propose future append-only snapshot/input-manifest schema in [`lib/db/src/schema/rahal.ts`](../lib/db/src/schema/rahal.ts) and **new forward migrations**, never changes to applied migrations; define version-aware API semantics in [`lib/api-spec/openapi.yaml`](../lib/api-spec/openapi.yaml).
- **Consumers and isolation:** update snapshot selection and explanation contracts in [`artifacts/api-server/src/routes/passport.ts`](../artifacts/api-server/src/routes/passport.ts), [`artifacts/api-server/src/routes/ai.ts`](../artifacts/api-server/src/routes/ai.ts) and [`artifacts/api-server/src/lib/aiGrounding.ts`](../artifacts/api-server/src/lib/aiGrounding.ts) without granting AI calculation authority; review [`artifacts/api-server/src/lib/garageAccess.ts`](../artifacts/api-server/src/lib/garageAccess.ts), [`artifacts/api-server/src/routes/billing.ts`](../artifacts/api-server/src/routes/billing.ts), [`artifacts/api-server/src/lib/aiCredits.ts`](../artifacts/api-server/src/lib/aiCredits.ts) and [`artifacts/api-server/src/routes/aiReceipt.ts`](../artifacts/api-server/src/routes/aiReceipt.ts) for access and user-confirmed indirect paths, not plan-specific scores.
- **Future client compatibility and tests:** adapt [`artifacts/rahal/context/HealthContext.tsx`](../artifacts/rahal/context/HealthContext.tsx), [`artifacts/rahal/lib/healthPhase9.ts`](../artifacts/rahal/lib/healthPhase9.ts) and generated API clients only after API approval; extend [`artifacts/api-server/src/lib/healthEngine.test.ts`](../artifacts/api-server/src/lib/healthEngine.test.ts), [`artifacts/api-server/src/test/phase9.integration.test.ts`](../artifacts/api-server/src/test/phase9.integration.test.ts), [`artifacts/api-server/src/test/component-lifecycle.integration.test.ts`](../artifacts/api-server/src/test/component-lifecycle.integration.test.ts) and new V2 simulation and compatibility suites.

**Status: CURRENT BEHAVIOR.** No code, migration, wear formula, Health `9.0.0` calculation, AI, subscription rule or UI was modified for this specification.