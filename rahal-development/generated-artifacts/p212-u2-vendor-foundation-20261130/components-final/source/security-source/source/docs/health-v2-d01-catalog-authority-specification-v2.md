# Health V2 — catalog authority and exact configuration contract, V2

**SPECIFICATION_VERSION: V2. Design only, 28 September 2026. NOT IMPLEMENTED.** This is a prospective contract, not a description of current production behavior. The [original specification](health-v2-d01-catalog-authority-specification.md) remains historical V1; this V2 addresses its [adversarial review](health-v2-d01-catalog-authority-specification-adversarial-review.md). The [catalog authority audit](health-v2-d01-catalog-authority-closure-audit.md) remains the current-state baseline. **All MUST/MUST NOT/SHOULD clauses below are newly normative V2 requirements for any future implementation.** No implementation is authorized by publishing this document (§26).

## 1. Purpose

Specify how internally selectable catalog identities may acquire **claim-specific, independently approved and region/effectivity-scoped** OEM authority without conflating catalog design with a particular motorcycle or installed component. Define executable eligibility, immutable historical interpretation, privacy boundaries and fail-closed behavior before any implementation. A RAHAL ID is an internal identity; it is not an OEM model code.

## 2. Non-goals

No Health or wear formula, numerical weights, profile calibration, component domain, manufacturer claim, installation, worldwide fitment, subscription rule, AI authority, schema, migration, API or UI is approved here. D01/D02/D03 remain open. Do not recalculate or reinterpret Health v9 snapshots. Exact evidence thresholds, fitment expertise, rights, privacy retention and API rollout require the reviews in §25.

## 3. Existing-state summary

**Present behavior, not a V2 guarantee:** `motorcycle_configurations` stores seven exact-key fields, an internal ID and `supported`; `UNKNOWN` is a literal, not a wildcard. The 0035 curated source explicitly disclaims manufacturer verification; `GLOBAL` and `Standard` are internal seeded strings. Admin may toggle `supported` without an OEM document. Catalog-source/spec statuses and the separately versioned manufacturer-source/fact/conflict evidence system do **not** bind every row field to authenticated OEM evidence. Garage copies catalog identity; Maintenance takes some applicability dimensions from requests; component assignments use configuration IDs; the pure Health v9 calculator does not accept catalog identity ([audit §§2–11](health-v2-d01-catalog-authority-closure-audit.md)). Nothing in V2 silently upgrades those rows or changes those paths.

## 4. Authority concepts and normative types

`CATALOG_SEARCH_IDENTITY` is a discovery lead; `INTERNAL_CANONICAL_IDENTITY` is a stable RAHAL key; `OEM_PUBLISHED_CONFIGURATION` is an explicit manufacturer-document **claim bundle at a stated scope**, not an authenticated whole row; `OEM_AUTHENTICATED_CONFIGURATION` is an independently approved, complete **joint claim bundle at one scope**; `REGIONAL_CONFIGURATION` is the jurisdiction/effectivity-scoped bundle whether published or authenticated; `ACTUAL_MOTORCYCLE_CONFIGURATION` is a separately reviewed bike-specific match and installation history. These concepts do not imply one another.

**New normative types, not current database columns:**

- `ClaimState = UNKNOWN | NOT_APPLICABLE | UNSUPPORTED | PUBLISHED_UNVERIFIED | UNDER_REVIEW | VERIFIED | CONFLICT`. `UNKNOWN`: no adjudicated claim; `NOT_APPLICABLE`: a specific field is inapplicable under a pinned approved policy, **not missing evidence**; `UNSUPPORTED`: examined material fails to support the asserted claim, **not necessarily contradicted**; `PUBLISHED_UNVERIFIED`: explicit OEM statement exists but authentication/joint scope incomplete; `UNDER_REVIEW`: no usable decision yet; `VERIFIED`: independent field **and exact scope** decision; `CONFLICT`: materially incompatible applicable claims requiring disposition. A disputed claim MUST NOT be reset to UNKNOWN to clear a gate.
- `EntryGrade = IMPORTED | SEARCH_TARGET | REGIONAL | PARTIALLY_VERIFIED | OEM_VERIFIED`; `DecisionAvailability = ACTIVE | SUSPENDED | RETIRED | SUPERSEDED`. Entry grade describes the claims established by one immutable **scoped decision version**; availability controls **new use**. `RETIRED` is an availability/lifecycle state, not evidence that prior claims were false. No `OEM_VERIFIED` grade with `SUSPENDED`, `RETIRED` or `SUPERSEDED` availability is eligible for a new evaluation.
- `AuthorityDecisionKey = (configuration_id, authority_decision_id, version, jurisdiction_scope, effective_interval, applicable_variant, code_scope, decision_grade, availability_version)`. Every future authority-dependent query MUST use this **immutable scoped key** and validate its active availability; the key is a tuple/typed reference, not an assertion that all these values already have DB columns. A bare `configuration_id`, `supported`, `UNIQUE`, source link, profile FK, owner confirmation, AI text or subscription tier MUST NEVER grant OEM authority, physical fitment or verified UI.
- `SourceRef = (namespace, source_id, document_id, immutable_edition_id)`; unqualified source IDs are invalid in authority decisions. `CATALOG_CURATED`, `OEM_PUBLICATION`, `REGULATOR_OEM_AUTHORED`, `OWNER_PRIVATE`, `WORKSHOP`, `SYSTEM_GENERATED` and `OTHER` are distinct namespaces. A typed, independently reviewed binding from permitted OEM evidence to a catalog claim is mandatory; no automatic cross-namespace join (§12).

Claim state, entry grade, decision availability, selectability (`supported`) and bike-specific evidence tier are **independent axes**. `ACTIVE` means the decision is published, in its approved decision/effective window and not invalidated for new use; `SUSPENDED` means temporarily blocked pending re-review; `SUPERSEDED` means a later decision replaces it for new use; `RETIRED` means no new use. These are mutually exclusive *availability* values for a decision version; preserved historical versions remain addressable under permissions.

## 5. Catalog entry lifecycle states and transitions

**Future requirements only.** One RAHAL base ID can have multiple **distinct scoped decision versions**; entry grade is not a mutable global badge on that base ID.

| Grade | Entry condition | Who may trigger / permitted next grade | Source and conflict rule |
| --- | --- | --- | --- |
| `IMPORTED` | Ingested/manually curated data, no OEM assertion. | Importer or authorized curator creates; curator may make `SEARCH_TARGET`. | Import provenance if present; OEM source not required; contradictory leads retained. |
| `SEARCH_TARGET` | Research candidate/internal family; no exact approval. | Curator from IMPORTED; documentary reviewer may propose REGIONAL, independent verifier may propose PARTIALLY_VERIFIED. | OEM source required for *any published/verified claim*; no whole-row verified implication. |
| `REGIONAL` | Explicit manufacturer publication supports named year, region and variant claims; not necessarily independently authenticated. | Documentary reviewer proposes from IMPORTED/SEARCH_TARGET; verifier may propose PARTIALLY_VERIFIED or complete OEM_VERIFIED with second approval. | Source, edition, bounded scope mandatory; unresolved material conflict forbids OEM_VERIFIED. |
| `PARTIALLY_VERIFIED` | At least one independently VERIFIED field, other closure claims incomplete/blocked. | Independent verifier from SEARCH_TARGET/REGIONAL; separate authority approver may approve OEM_VERIFIED **only** after §6 closure. | List each gap/conflict; never infer an aggregate result from one verified claim. |
| `OEM_VERIFIED` | All §6 required claim rows VERIFIED, approved as a **joint** configuration at exact scope; reviewer separation and lawful-use decision pass. | Independent claim verifier proposes; **distinct human** scope approver publishes. Later correction makes a *new* decision version, never edits prior approval. | Blocking conflict, stale/revoked evidence, disallowed license or missing joint crosswalk bars publication. |

Direct promotion to OEM_VERIFIED by importer, owner, AI, subscription, `supported=true`, family name, URL slug, bulk migration or a single reviewer is forbidden. Demotion/review produces a **new** grade/availability version with reason, invalidates new-use caches and preserves old decisions. Retirement from any grade sets availability RETIRED, retains references for historical reads; reinstatement requires a **new reviewed decision version**, not reactivation in place. An active pointer is unique **per exact scope**; overlapping active scopes require §8's precedence/overlap review. The active pointer never silently widens a regional decision into the entire base row.

## 6. Claim-level provenance and finite OEM_VERIFIED closure

Every claim that might influence Health V2 MUST pin: configuration ID **and authority version**; typed field and claimed value/role; `SourceRef` with namespace, issuer, document/edition/revision and checksum or stable content reference; publication versus retrieval date; exact excerpt/page/figure; named code and publication system; named jurisdiction, model-year, effective interval and VIN/serial interval **if relevant/published**; authentication result; verifier/decision time; conflict references and disposition; and lawful access, license/retention/use decision. A source may verify one field without verifying any other. “Not stated” is recorded as an inspected-source outcome, not a guessed field value. Owner/workshop evidence may support **bike-specific** facts under D03 but not OEM issuance.

**Closure matrix for one scoped OEM_VERIFIED decision:** `R` = required VERIFIED claim; `R-role` = required reviewed semantic-role determination; `N/A` may replace only the narrowly described **nonphysical applicability subclaim**, never the stored row value or a critical identity/market/code claim. Unless stated otherwise, an unresolved **material** conflict in any row blocks composite approval. “Joint evidence” means an explicit reviewed link between the code, configuration fields and their **same** market/year/effectivity; independently true facts from different publications cannot be spliced.

| Claim | Required / permitted N/A | Minimum evidence and verification | Unresolved conflict |
| --- | --- | --- | --- |
| Manufacturer | **R**; no N/A. | Authenticated issuer and explicit make-to-model/code claim, independently verified for scope. | Blocks. |
| Model | **R**; no N/A. | OEM name and explicit mapping to the reviewed code/configuration, not family-name resemblance. | Blocks. |
| Model year | **R**; no N/A. | OEM year/effectivity applicable to the identified offering; URL date alone insufficient. | Blocks. |
| Engine | **R**; no N/A. | OEM engine/displacement or exact engineering identifier explicitly applicable to the code/variant/year/region; do not borrow family displacement. | Blocks if material or mapping unknown. |
| Variant | **R**; no N/A. | Literal OEM trim/equipment/transmission claim or independently approved **scoped** equivalence to the internal label, with competing variants distinguished. | Blocks if it could change identity/fitment. |
| Market | **R**; no N/A. | Named jurisdiction/destination and exclusions from a scoped OEM source; `GLOBAL` is not evidence. | Blocks. |
| Language **role** | **R-role**; N/A permitted only for *OEM product-language applicability* when a separately approved policy states that `language` is solely a RAHAL UI/publication locale for this claim; internal stored locale still has a truthful source/role. | Reviewer pins role, actual document language, policy ID/version/approver and any translation applicability. `en` alone is not OEM bike identity. | Blocks if role or source-language applicability is material and unresolved. |
| Exact OEM model code | **R**; no N/A. | Printed identifier, issuer, code type/system, version and scoped relationship to this offering; family/URL/media filename cannot substitute. | Blocks. |
| Code-to-configuration joint mapping | **R**; no N/A. | Reviewed explicit one-to-one *at scope* mapping across make/model/year/engine/variant/market, with language role and competing codes considered. | Blocks. |
| Effective scope | **R**; no N/A. | Named year/jurisdiction and bounded applicability. Production dates/VIN may remain UNKNOWN **only when** reviewer documents they are not material to distinguishing variants/parts at this scope; otherwise missing interval blocks. | Material overlap/unknown blocks. |
| Relevant transmission/equipment/part-generation distinctions | **R where it can distinguish configuration or profile fitment**; N/A only with pinned policy concluding a specified distinction is genuinely immaterial at this exact scope, not because a document is silent. | OEM evidence and expert review of manual/DCT, ABS, special trim, homologation, generation and exclusions; crosswalk to variant/code. | Material conflict blocks. |
| Additional critical fields declared by approved policy | **R** once declared; no implicit waiver. | Policy ID/version, field-specific source and independent verified joint scope; changing policy requires a **new** decision. | Blocks. |

**Closure algorithm (normative):** load the immutable candidate-set and approved closure-policy ID/version; require every `R` VERIFIED (or exactly permitted, reasoned, separately approved policy N/A for a specified subclaim); validate that the cited claims' code/variant/year/market/equipment scopes **intersect in one nonempty jointly supported region and interval covering the requested scope**; require no unresolved material conflict and lawful-use approval for *every relied-upon source*; require independent verifier and second approver on the same candidate-set hash; publish **that bounded scope only**. Missing scope data fails, never enlarges the intersection. Claim statuses `UNKNOWN`, `NOT_APPLICABLE` outside its policy, `UNSUPPORTED`, `PUBLISHED_UNVERIFIED`, `UNDER_REVIEW`, `CONFLICT` cannot masquerade as VERIFIED. Actual bike identity is **not** an OEM catalog-closure claim (§15). The approved decision stores the exact claim IDs and policy ID/version.

## 7. OEM model-code and alias contract

Each OEM code claim MUST specify verbatim code, issuer, namespace/publication system, type (sales/model/parts/homologation/etc.), edition, year, jurisdiction, effectivity and supported trim/equipment. A relationship edge is **directional by default**, explicitly typed (`SEARCH_HINT`, `APPLICABILITY`, `ALIAS`, `SCOPED_EQUIVALENCE`), versioned and bounded by issuer, code type, market, year, interval, transmission/trim and publication edition. `SEARCH_HINT`/family labels aid discovery only. An `ALIAS` is not equality of all equipment or regions. **No transitive closure**: A→B and B→C do not prove A→C. A reciprocal or many-to-many equivalence requires a separate independently verified **joint-scope** decision identifying both directions, cardinality, exclusions and code systems; each proposed final code-to-configuration crosswalk must itself pass §6. Neither internal config IDs nor URLs are OEM codes. Regional/temporal reuse of a string cannot inherit another market/year's code claim.

## 8. Market/effectivity and overlap contract

`Scope = (jurisdiction set of explicit named territories, model-year interval, effective production/date interval where known, VIN/serial interval with issuer namespace where applicable, code/type, equipment/variant qualifiers, source edition, exclusions)`. **Intervals are half-open `[start,end)`** using documented precision/timezone for dates; model years are integer inclusive on presentation but normalized to `[startYear,endYear+1)` for intersection. VIN/serial ranges use **issuer-specific ordering/format**; never compare as generic lexicographic strings across manufacturers. Open endpoints mean “not published/unknown,” **not infinite verified effectivity**. An approved scope must be bounded by positive evidence; unknown boundaries cannot justify broader approval. Exclusions are subtracted before overlap tests.

For two claims, first normalize same issuer/code system, territories, year, intervals, equipment and edition; **any nonempty intersection on every applicable dimension is a potential overlap**. Unknown material dimensions yield `OVERLAP_UNDETERMINED` and block exact approval, not “disjoint.” Different countries are disjoint only where source jurisdiction is explicitly exclusive; the same model code alone is not proof of equivalence. If credible overlapping sources disagree, record both as a conflict and block affected OEM_VERIFIED/profile/V2 scope until independent reviewers accept a source supersession, explicit non-overlap with boundaries, or a narrower intersection/exclusion with rationale. Edition precedence is **not simply latest date**: supersession must be evidenced and pinned. Never assemble manufacturer from one region, engine from another and trim from a third without a source-backed scoped crosswalk. A source's retrieval date is not vehicle effectivity.

## 9. Variant semantics contract

Store literal OEM term, equipment/transmission and document scope separately from RAHAL's display taxonomy. Exact equivalence to an internal variant is a reviewed scoped claim, not string matching; if one internal label covers multiple OEM variants, split authority by scope or remain partial. An ABS feature row does not by itself name an “ABS” trim; descriptive “standard” does not identify the manual offering if manual and DCT share that group. Variant/part-generation differences material to profile fitment must be resolved before exact eligibility.

## 10. `GLOBAL` semantics and regional overlays

`GLOBAL` remains an internal exact-key grouping, **never a wildcard or worldwide certificate** ([audit §6](health-v2-d01-catalog-authority-closure-audit.md)). A regional decision may reference an unchanged broad imported ID **only through the full `AuthorityDecisionKey`**; assignment, API, background job, cache, UI and replay MUST carry its jurisdiction/effective interval/variant/code/decision availability version. There is **no base-row `OEM_VERIFIED` flag**. A cross-market union requires independently approved equivalence in each named territory plus exclusions; it never silently becomes “all countries.” A request outside the exact union fails closed, even if the FK, display name or `supported` matches. A potential worldwide policy and lawful territorial use remain open (§25).

## 11. `Standard` semantics

`Standard` remains an internal variant/search label, not an OEM trim ([audit §7](health-v2-d01-catalog-authority-closure-audit.md)). A literal manufacturer trim name or independently reviewed scoped equivalence to one specifically equipped offering is required. Descriptive lowercase “standard,” “standard equipment,” family-page text or UI fallback text cannot promote it. Keep the legacy string for historical identity but present the OEM term and bounded verification scope separately; ambiguous manual/DCT or ABS variants block exact mapping.

## 12. Source authentication and typed namespaces

Every relied-upon provenance reference MUST use the §4 namespace-qualified immutable `SourceRef`. `CATALOG_CURATED` supports internal identity, not OEM issuance; `OEM_PUBLICATION` and `REGULATOR_OEM_AUTHORED` can be candidates for OEM claims **only after** issuer/document/version/content and applicability review; `OWNER_PRIVATE` and `WORKSHOP` can support bike/installation claims only under D03; `SYSTEM_GENERATED` supports derived facts with explicit input lineage, never independent OEM identity; `OTHER` has no authority until reclassified through documented review. A shared text ID across namespaces is never an implicit FK. Migration must reject or quarantine ambiguous IDs; do not copy catalog-source status onto manufacturer fact verification. Existing separate source-version/fact/conflict structures can inform a future binding but no automatic catalog claim link exists today ([audit §5](health-v2-d01-catalog-authority-closure-audit.md)).

Authenticate issuer control, immutable edition/checksum or stable locator, explicit claim, correct model/code/market/effectivity and lawful access/retention/reuse **separately**. Manufacturer hosting alone does not prove exact fitment. A reviewed claim's excerpt, source version, reviewer, lawful-use decision and conflicts are pinned. `MANUFACTURER_VERIFIED` on a *source/spec* does not verify all fields. Loss/withdrawal, new edition, contradicting evidence or license change triggers §13 immediately for new evaluations; historical decision versions remain audit-addressable under privacy/legal rules.

## 13. Conflict, invalidation and decision availability

Record both sides of each disagreement, namespace/document edition, field, precise scope/overlap, detection time, severity, reviewer, decision and rationale. Distinguish contradictory IDs for the **same** offering from a missing crosswalk or different code systems. Critical conflict means a material difference in OEM identity, code, variant, market/effectivity, equipment or fitment; unresolved critical conflict blocks grade OEM_VERIFIED and any new V2/profile inference at the affected scope. A “non-overlap” resolution requires normalized boundaries and independent approval (§8); never delete adverse evidence.

**Append-only `AuthorityInvalidationEvent`:** decision key/version, event type, detected/decided time, affected scope, evidence/reference, reason, actor, prior/new availability version and cache generation. Types:

| Event | Required new-use behavior |
| --- | --- |
| `SOURCE_WITHDRAWN` | SUSPENDED at affected scope pending a separately reviewed alternative source. |
| `SOURCE_INACCESSIBLE` | SUSPENDED when authentication/lawful use cannot be re-established; no optimistic grace for a required sole source. |
| `SOURCE_REPLACED` | SUSPENDED until new edition and joint claims are independently re-reviewed; old edition stays historical. |
| `SOURCE_CONTRADICTED` | SUSPENDED immediately for material conflict; record both claims, resolve via new version only. |
| `LICENSE_EXPIRED` | SUSPENDED for new uses depending on that source; preserve only lawfully retainable historical decision metadata. |
| `SCOPE_REVOKED` | RETIRED at revoked scope for new use; unaffected scopes require explicit independent active versions. |
| `DECISION_SUPERSEDED` | SUPERSEDED for new use by a fully reviewed successor; a revoked predecessor never springs back automatically. |

Every new authority-dependent operation MUST read **current** availability, invalidation events and cache generation, then fail closed if unavailable; this includes existing approvals being used for *new* evaluations, future profile assignments, APIs and jobs. Invalidation changes no prior as-evaluated result; show its original decision version and original as-of status, and current status separately. Cache keys include decision/availability version and scope; invalidation purges or makes old positive entries unusable. Reverification/reinstatement creates a new decision/version, complete §6 closure and second approval; no in-place clearing of suspension or revival of RETIRED. Temporary access loss and demonstrated falsehood differ in reason and final disposition but **both block new reliance while unresolved**.

## 14. Regional configuration contract

A regional bundle is `(base configuration ID, AuthorityDecisionKey, named source/code/variant/year/territory/effectivity, exclusions)`; `REGIONAL` grade alone indicates a scoped published lead, **not** OEM_VERIFIED. Multiple bundles may refer to one internal ID without sharing authority. Cross-country equivalence is a separate reviewed claim; material overlap or uncertainty blocks the affected intersection (§8). Profile assignments must pin the exact regional decision and cannot inherit authority from the broad row.

## 15. Actual motorcycle configuration and evidence tiers

Keep distinct statuses for **catalog design publication**, **profile publication/calibration**, **profile assignment to an exact scoped design**, **bike-specific configuration applicability**, **actual installed component/generation**, and **physical-condition inference**. A verified catalog design says nothing about a bike's VIN or parts; a profile assignment says nothing about installation. Bike matching requires D03-approved, permitted bike-specific identity/effectivity evidence, decision version and ownership epoch; owner selection or a copied make/model alone is insufficient. Installed-component status requires D03's claim/subject/fitment/installation verification and time/mileage provenance; until the D03 minimum evidence tier is approved, actual physical-condition inference is **BLOCKED / INSUFFICIENT_EVIDENCE**. A draft/unprofiled component may exist without such an inference, as under current lifecycle behavior ([D02 input audit](health-v2-d02-component-profile-input-closure-audit.md)).

For legacy/null-FK bikes, prohibit automatic reconciliation based on text, VIN strings alone, catalog name, old import or family resemblance. Keep an explicit unresolved bike status; only a reviewed, bike-specific **reconciliation event** with evidence, scope, effective and decision times may bind a future authority decision. Existing pre-reconciliation history stays under its original identity/evidence tier. A later owner cannot use prior-owner private evidence merely because the motorcycle is the same.

## 16. Health V2 eligibility: ordered, noncircular evaluator

**Future normative decision functions, not implemented APIs.** One server-side evaluator owns these decisions; all future authority-dependent API routes, jobs, admin publish actions, profile assignments, imports and caches MUST use its rules. Imports may create leads but cannot call a path that grants authority; admin `supported` and direct FK existence are selection/structure inputs only, never eligibility. **Evaluation order and allowed calls:**

1. `ExactConfigurationEligible(configId, authorityDecisionKey, requestedScope, effectiveTime, evaluationTime)` → `{eligible, decisionKey, boundedScope, claimSetVersion, reasonCode}`. It may call only the §6 claim-closure, §8 scope-overlap and §13 availability evaluators; it requires active complete OEM_VERIFIED at the requested bounded scope/time. It **does not accept a profile, bike or installation**. Missing/ambiguous/revoked scope returns `eligible:false`.
2. `ProfileAssignmentEligible(exactDecision, profileIdVersion, assignmentIdVersion, typeSlotPartScope, effectiveTime, evaluationTime)` → `{eligible, assignmentDecisionVersion, boundedFitmentScope, reasonCode}`. It MUST take a **successful** step 1 result; then require independently approved D01 domain/fitment and D02 calibrated profile/version/source/override/slot/generation applicability to that exact scope, with no critical conflict. It may call step 1 but **never** step 3. A stored draft profile or catalog FK is not enough.
3. `BikeComponentHealthEligible(profileDecision, bikeId, ownershipEpoch, bikeIdentityDecision, componentGeneration, installationDecision, odometerContext, effectiveTime, evaluationTime)` → `{eligible, bikeEvidenceTier, installedEvidenceTier, replayInputVersion, reasonCode}`. It MUST take a **successful** step 2 result; then verify bike-specific regional/effectivity match and D03-approved installation/component/odometer evidence in the correct epoch. It may call steps 1–2 only through their pinned results; neither step 1 nor 2 may call step 3. Until D03 tier is approved, this step fails for physical inference.
4. **Health inference eligibility** consumes a successful step 3 plus a versioned V2 calculator/manifest. It does not authorize any upstream claim. If any prior step fails, **no configuration-derived component-condition number** is generated. Other separately sourced information may be displayed only under its own explicitly typed authority and version; there is no fallback from a failed V2 component gate to an estimated, neutral or v9 physical value.

All gate results MUST be based on **the same bounded authority/profile/bike context and decision-time snapshot**. Revalidate §13 availability immediately before a new calculation, not only when a profile was assigned. Owner-entered, AI-written, billed, requested query fields or copied motorcycle labels never replace scoped evidence.

## 17. Component Profile publication and assignment gate

Profile **publication** requires D01-confirmed physical subject/domain, D02 versioned calibration, OEM/aftermarket and part-generation applicability plus lawful source/fitment review; it can exist as draft without being eligible. Assignment to a **specific scoped design** requires `ProfileAssignmentEligible` (§16), independently reviewed exact code/variant/market/type/slot/part generation, effective interval, profile version, assignment version, overrides and source claim IDs. A reusable profile family needs **a separate fitment decision per exact scoped configuration**; family-level documentation, `Standard`, `GLOBAL`, name-only match, unresolved code/market conflicts or a DB FK cannot grant assignment authority. Actual-bike use and claimed condition require step 3 separately. A demoted/revoked authority decision blocks **new** assignment and new evaluation even if an existing assignment row still exists; old instances retain historical version/overrides, subject to §18 privacy/replay.

## 18. Historical versions, clocks and replay

**Four different clocks:** `event_time` = when a bike/component/odometer event is said to occur; `effective_time` = OEM applicability window of a source/decision and installation interval; `decision_time` = when a verified claim/authority/invalidation became known and approved; `evaluation_time` = when a calculation actually committed its decision/result. A retrospective effective date **does not** give an earlier evaluation knowledge of a later decision. `AS_EVALUATED` means reproduce the original result using **only the authority, profile, assignment, evidence and availability state approved and visible at that original evaluation_time**, for the original effective/event scope. `RECALCULATED_TODAY` is a **new**, distinctly labeled evaluation using current approved authority and separately authorized evidence; it MUST NOT replace or recast the prior result.

Each future V2 result MUST pin an immutable canonical serialized input/decision payload or content-addressed, immutable permitted projection **plus verifiable digest/hash and serialization version**. Include calculator version, AuthorityDecisionKey/claim/source-edition hashes, closure-policy version, profile/assignment IDs **and versions/overrides**, ordered component install/remove/replace generations and accepted intervals, bike identity and ownership epoch, odometer context, all four clocks, input/evidence tier and conflict/availability state **at evaluation**. Event ordering and correction lineage are explicit; backdated replacements do not mutate earlier snapshots. No current mutable catalog/profile/installation join is permitted during historical replay.

`ReplayState = REPLAYABLE` if authorized immutable payloads and dependencies can be validated and replayed; `REPLAY_REDACTED` if a privacy-safe historical status may be shown but requisite private payload is withheld for this viewer; `REPLAY_NOT_POSSIBLE` if required retained evidence/payload is absent, invalid, erased or legally unusable. Neither redacted nor impossible states may fabricate an approximation or reveal withheld reasons to an unauthorized viewer. Privacy-preserving derived decision summaries may remain where legally allowed; source content itself may need deletion (§19/§25). Every v9 snapshot keeps v9 calculation version and original meaning; no V2 manifest is backfilled, no old v9 scores are recomputed or promoted.

## 19. Transfer, privacy and evidence access

Every bike-specific decision/result is bound to an `ownership_epoch`. Evidence privacy classes: `PUBLIC_OEM_REFERENCE` (licensed public locator/claim), `TRANSFERABLE_MECHANICAL_SUMMARY` (explicitly approved privacy-safe derived fact, not source text/serial/VIN), `OWNER_PRIVATE` (VIN files, invoices, photos, free text, contacts, serials and direct identifiers), and `RESTRICTED_AUDIT` (reviewer/decision details available only by audited role). Class is not inferred from source namespace alone; a public source can reference private bike identifiers. At read or replay, enforce **both event-time consent/scope and request-time owner/role access**. Former-owner evidence does not become available to the receiving epoch merely because a mechanical decision exists. The receiving owner may see only approved transferable summaries and its own evidence; old-owner private records remain restricted to their original authorized context.

No private proof may leak through replay, catalog lookup/joins, AI prompts, Passport, sale views, IDs, timing, counts or distinguishable error responses. For public/receiving-owner requests involving prior-owner evidence, return the **same** permission-limited `REPLAY_REDACTED` projection regardless of whether the withheld source still exists, was erased or is otherwise unavailable; expose `REPLAY_NOT_POSSIBLE` and its detailed cause only to a viewer authorized for that evidence (and still subject to legal restrictions). The detailed private reason remains in restricted audit. Validate proposed transferable references against linkability to VIN/serial/private source. Deletion, retention, legal hold and license withdrawal must preserve only legally permitted decision/tombstone metadata; if replay is impossible, report it to authorized viewers rather than restoring erased evidence. Exact consent/erasure policy requires privacy/legal review.

## 20. Public presentation and AI/subscription rules

Return separate fields in any future authority-aware DTO: `display_label` (internal), `oem_term` (only if approved for that scope), `authority_status` (entry grade **and** availability), `verified_scope` (region/year/code/variant/effective interval), `authority_decision_id/version`, and `remaining_gaps`/typed conflict; public fields must be privacy-filtered. **Never** return broad-row “OEM VERIFIED,” “STANDARD VERIFIED” or “GLOBAL VERIFIED” when only an overlay is approved; no output may widen the decision scope. UNKNOWN, conflict and publication-only states have distinct labels; generic “Verified” is forbidden. Historic as-evaluated label and current availability appear separately. For old clients, `supported` continues to mean *selectable internally*, never fitment/authority (§24).

Authority status is computed once by the server evaluator independently of billing tier. Subscription may govern feature access, not truth or a different verification state. AI receives only a permissioned, privacy-redacted, authority-scoped projection and claim IDs; it may summarize/explain cited evidence, cannot infer missing code/installation or write/promote a claim, and its output status MUST be validated against the same pinned server decision. Public Passport and sale views never expose raw VIN, private proof or a stronger status than the scoped decision.

## 21. Admin and reviewer workflow

**Future conceptual workflow:** DISCOVER → REVIEW → VERIFY CLAIMS → RESOLVE CONFLICTS → APPROVE SCOPE → PUBLISH AUTHORITY STATE. Evidence submitter, claim verifier and final scope approver are recorded as distinct roles; **claim verifier and final approver MUST be distinct human principals**, not just role names or two sessions. The approver acts only after verifier's signed/recorded decision on an **immutable candidate-set hash/version** (claims, conflicts, scope, source edition, policy and lawful-use status). Any candidate-set change invalidates pending approval and requires verification/reapproval; no approval of mutable “latest” data. A submitter with direct conflict of interest MUST recuse from verifying/approving their own submission; organization/qualification details require D03/security review (§25). A separate reviewer decides critical conflict and lawful-use scope; specialist mechanical review is required for fitment claims.

The server-side authority evaluator (§16) is the single mandatory decision point for all future V2/profile/API/job/admin/reader paths. Admin `supported` can expose an internal selection but **cannot** call, override or substitute for OEM publication. Importers can create leads only; direct DB writes or background backfills cannot grant eligibility absent a reviewed published scoped decision. On invalidation, admin can publish a new approved version, never silently alter old decisions.

## 22. Required audit trail

Append-only events for source intake, claim creation/change/rejection, authentication, scope/alias decisions, conflict disposition, verification and second approval, publish, invalidation/demotion, reinstatement, profile eligibility, reconciliation, private access and transfer/redaction. Pin actor/human identity and role, prior/new values, candidate-set hash, policy, source namespace/edition/digest, reason, decision/effective/event/evaluation clocks, scoped key, conflicts, license state and cache generation. Preserve dissenting evidence and failed gate reason codes. Auditors can reconstruct decisions from immutable payloads without current mutable joins; public API never exposes private audit contents.

## 23. Migration requirements

**For a separately approved future migration only:** preserve every existing catalog ID/key and bike FK; add scoped decisions/claim bindings alongside old `GLOBAL`/`Standard` strings, never wholesale recode them. Classify existing curated/vPIC/admin rows conservatively as imported/search/unknown; no bulk OEM_VERIFIED. Review binding of distinct catalog and manufacturer source namespaces; quarantine ambiguous IDs, code aliases and overlapping regions rather than guessing. Preserve legacy/null-FK bikes, private ownership epochs, profile/instance version snapshots and all v9 results. Any legacy reconciliation is an explicit reviewed event, never make/model text matching. Migration is idempotent/rollback-aware and does not rerun the old destructive development-catalog replacement ([audit §§3, 16](health-v2-d01-catalog-authority-closure-audit.md)).

## 24. Rollback and backward compatibility

Legacy selection responses and clients may continue to use `supported` for **internal selectability only**; server-side V2/profile/verified UI decisions require the new scoped evaluator and must not accept an old client's bare ID or unsupported authority DTO. Provide separately versioned authority DTOs/endpoint or negotiated capability with explicit “authority not provided” default, not a field omission interpreted as verified. Cache keys include scoped decision and availability versions, jurisdiction/effectivity and ownership-epoch access; invalidation makes old positive entries unusable. Test old clients, unknown enum values, stale caches, retired decisions, direct admin toggles and feature-flag fallback. Fail closed for **new V2/profile use** if the authority service is unavailable while leaving v9 and old selection behavior unchanged. Historical decision IDs remain queryable by permitted viewers; do not delete audit events, sever bike FKs, resurrect retired scopes, copy private proof or rewrite v9 snapshots on rollback.

## 25. Open expert/policy decisions

| Review | Decision required before affected implementation |
| --- | --- |
| **D03 verification** | Exact evidence tiers for bike/VIN/part installation and source authenticity, whether any component physical claim may be VERIFIED, further reviewer qualifications and approved N/A policy. Until approved, bike physical inference stays BLOCKED. |
| **Mechanical/catalog** | OEM code/alias system, variant/equipment and homologation crosswalk, material VIN/effectivity boundaries, regional equivalence, profile fitment/calibration, possible worldwide claims. |
| **Privacy/security** | Epoch/ACL and consent/erasure rules, transfer-safe summary/linkability checks, two-person role implementation and recusal audit. |
| **Legal/licensing** | Lawful source access/retention, excerpt use, withdrawal, territory/public attribution, expiry and minimal retained decision metadata. |
| **Statistical/simulation** | Incomplete/conflicting evidence behavior, uncertainty and coverage, cross-market bias, replay/invalidation, long-running multi-year fleet tests; no numerical V2 formula selected. |
| **API compatibility** | Authority DTO version/negotiation, old-client text and status, typed errors, cache invalidation, phased rollout/rollback and unknown-enum handling. |

These open choices are **not implicit approvals**; a missing critical policy decision blocks its gate. A final approved closure policy must be pinned by ID/version and cannot silently relax the §6 mandatory identity/market/code claims.

## 26. Acceptance and implementation gate

**Canonical denied/insufficient output for future V2 component inference:** `{blocked:true, reason_code, coverage_state, authority_state, profile_state, numeric_inference_allowed:false, authority_decision_id/version_if_publicly_permitted}`. Reason codes distinguish missing/partial, conflict, wrong scope, withdrawn/inaccessible source, expired license, retired/superseded decision, profile inapplicability, unresolved bike identity and missing installation tier **internally**; public error projection hides private reason differences (§19). Coverage/uncertainty is independent of a physical condition score. A missing/UNKNOWN/CONFLICT/revoked/stale authority MUST NOT silently become `0`, neutral, average or estimated physical condition. If the requested feature has other separately sourced data, its presentation must not imply a component score.

Acceptance requires executable positive **and negative** tests for: claim-set closure and N/A policy; two-person approval and candidate-set changes; alias direction/cardinality; market/VIN/year overlap and regional-to-global rejection; `Standard` and family ambiguity; source namespaces, revision, inaccessibility, contradiction, revocation and cache invalidation; admin `supported`, importer, old APIs/clients, AI and subscription isolation; scoped profile, bike and actual-installation gates; legacy/null-FK reconciliation; transfer ACL and no privacy side channels; immutable AS_EVALUATED versus RECALCULATED_TODAY replay across replacement/backdated decisions, redaction and legal expiry; preserving every v9 snapshot. These are tests **to require later**, not tests claimed to exist now.

**Non-authoritative examples of the gates, not approvals:** T-N5 has a scoped 2024 `EX500GRFAL` Ninja 500 **ABS** OEM notice but the RAHAL `Standard / GLOBAL` mapping and 451cc for that code are not authenticated; identity conflict blocks §6. T-GW has `GL1800R`/`GL1800P` code relationship unresolved and no `GLOBAL` equivalence; overlap/crosswalk review blocks §6. T-AT has a 2024 manual-family `CRF1100A/A3/A4` lead but no unique plain/manual A1-to-code or `Standard / GLOBAL` mapping; a family manual cannot close §6. T-MT has manufacturer-published 2024 MT-07/689cc product facts but no exact code/Standard/market or inspected exact-code figure; a product page plus parts portal cannot pass §6 or §17 ([candidate gates](health-v2-d01-t-n5-final-identity-gate.md), [T-GW](health-v2-d01-t-gw-identifier-conflict-resolution.md), [T-AT](health-v2-d01-t-at-model-code-resolution.md), [T-MT](health-v2-d01-t-mt-source-acquisition-pilot.md)). All remain below OEM_VERIFIED; examples do not update the catalog.

**NO IMPLEMENTATION AUTHORIZED** until this V2 specification passes a new independent adversarial review **and** D03 policy decisions, mechanical/catalog review, privacy/security review, legal/licensing decisions and API compatibility review are completed and approved. Publication of this document is not that approval.

SPECIFICATION_VERSION: V2

T-N5: FLAG_IDENTITY_CONFLICT

T-GW: TGW_CODE_CONFLICT_UNRESOLVED

T-AT: TAT_EXACT_CODE_PARTIALLY_CONFIRMED

T-MT: TMT_IDENTITY_PARTIALLY_ESTABLISHED

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

CATALOG_AUTHORITY_FOR_EXACT_HEALTH_CONFIG: NOT_ESTABLISHED

NO IMPLEMENTATION AUTHORIZED

No schema changed.

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.