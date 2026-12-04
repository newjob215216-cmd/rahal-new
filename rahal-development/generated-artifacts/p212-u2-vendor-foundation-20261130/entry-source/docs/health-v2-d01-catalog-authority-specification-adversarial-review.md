# Health V2 — catalog authority specification adversarial review

## 1. Review scope

**Independent, read-only design review, 28 September 2026.** Target: [catalog authority and exact configuration specification](health-v2-d01-catalog-authority-specification.md), treated as a prospective implementation contract, against its [current-state audit](health-v2-d01-catalog-authority-closure-audit.md). No source search, OEM claim acceptance, implementation or amendment to the target specification. Scenarios below are **hypothetical exploits of incomplete requirements**, not claims that the unimplemented state machine already has these bugs. Severity: **BLOCKER** prevents safe implementation as written; **HIGH** needs a normative correction before implementation; **MEDIUM/LOW** improves completeness; **PASS** is a boundary already stated clearly.

## 2. Specification sections reviewed

All **26 sections** were examined. Crosswalk to the brief's 30 attack surfaces:

| Attack surface | Specification sections | Review finding |
| --- | --- | --- |
| Contradictions; claim/entry distinction; transitions; `OEM_VERIFIED`; missing-state misuse | §§4–6, 16–17 | C1, B1, B2, P1 |
| `GLOBAL`, `Standard`, model-code alias, family-to-exact, regional overlap/reuse | §§7–11, 14, 16–17 | B3, B4, H1, P2 |
| Conflicting sources, source revision/withdrawal, legal use, namespace | §§6, 12–13, 18, 23 | B4, B5, H2, H3 |
| Reviewer independence/two-person approval; admin `supported` bypass | §§5, 21–22, 24 | H4, H5 |
| Actual motorcycle vs catalog; profile and Health circularity | §§15–17 | C1, H6, H7 |
| History/replay, retired/demoted decisions, transfer/private proof | §§5, 12, 18–19 | C2, B5, H2, H8 |
| Legacy/null FK, old client, public UX | §§15, 20, 23–24 | H5, M1, M2 |
| AI and subscription escalation | §§4, 16, 20–21 | M3, P3 |

This crosswalk includes **all** requested topics (1–30), including exact code reuse, regional-to-global promotion, vendor/OEM source confusion and source withdrawal. The last section answers review questions **A–M** explicitly. Line references below are to `docs/health-v2-d01-catalog-authority-specification.md` as inspected; the specification is **not edited**.

## 3. Critical contradictions

**C1 — BLOCKER: circular eligibility definition.** **Specification §§16–17 (`:87-93`).** §16 defines `Eligible(config, scope, bike, asOf)` as requiring an *already approved profile/slot mapping*. §17 says profile eligibility first passes §16's prerequisites “without circularly requiring an already attached profile,” but does not define a separate callable/config-only predicate. **Scenario:** an implementation literally calls §16 to authorize the first profile, so none can ever be attached; another removes the profile check by accepting *any* draft profile FK. **Danger:** one path deadlocks, the other enables unsupported Health inference. **Required correction:** define independent, ordered gates—`ExactConfigurationEligible(config, authorityVersion, scope, atTime)`, `ProfileAssignmentEligible(exactConfigDecision, profileVersion, slot, fitmentScope)`, and `BikeComponentHealthEligible(assignmentDecision, bikeIdentity, installationEvidence, atTime)`—with precise inputs, outputs and failure codes; §16 must consume the first two rather than define them recursively.

**C2 — BLOCKER: replayable history versus reference-only manifest.** **Specification §§18, 22 (`:95-97,111-113`).** §18 pins IDs/versions and “privacy-safe immutable references,” while §22 requires entry history reconstructible without mutable joins; neither mandates immutable serialized decision/input payloads or hashes for every dependency. **Scenario:** a source is withdrawn, assignment overrides change, a component is replaced or a private file is erased; the old result has IDs but not the values needed to recompute it. **Danger:** old Health meaning can silently shift if replay joins current rows, or claimed reproducibility fails. **Required correction:** require a versioned canonical input serialization and immutable decision/profile/assignment/evidence projections (or content-addressed payloads with verified hashes), calculation/serialization versions, event-time and decision-time clocks, and explicit `REPLAYABLE`, `REPLAY_NOT_POSSIBLE` and privacy-`REDACTED` outcomes; never fetch a mutable current value as if it were historical evidence.

**P1 — PASS: claims are explicitly separate from entry status.** **Specification §§4–6 (`:17-49`).** A VERIFIED individual claim is not *stated* to verify the whole row, and `supported` is a separate selector. **Limit:** without B1's exhaustive composite predicate, this intention is not a sufficient implementation invariant.

## 4. Critical loopholes

**B1 — BLOCKER: “all required claims” is not an executable closure rule.** **Specification §§5–6, 8, 16 (`:34-49,55-57,87-89`).** There is no enumerated mandatory joint claim set for each of manufacturer, model, year, engine, variant, market and language, plus OEM code, code-to-row crosswalk, equipment and effectivity; `NOT_APPLICABLE` depends on an unspecified policy. **Scenario:** a reviewer marks code/year/market VERIFIED, waives missing transmission/trim as NOT_APPLICABLE, and publishes OEM_VERIFIED for a `Standard` row with two possible variants. **Danger:** a single or arbitrary subset of verified claims becomes apparent exact configuration truth. **Required correction:** define a field-by-field closure matrix and typed semantic roles (language as locale versus product applicability), mandatory joint code/variant/market/year/equipment proof, allowed N/A fields and **policy ID/version/approver**; fail closed on UNKNOWN, UNSUPPORTED, CONFLICT or unapproved N/A. Record the complete accepted claim-set IDs on each scope decision. Actual installed-bike proof remains **separate**, not an eighth catalog field.

**B2 — BLOCKER: broad ID can bypass a narrow scoped decision.** **Specification §§10, 14, 16–17, 24 (`:63-65,79-93,119-121`).** A reviewed regional overlay may use an imported `GLOBAL` ID, but the spec never requires every V2/profile query and cache key to carry the **overlay decision ID/version, region and effective interval**. **Scenario:** a US-approved profile is attached to the base `GLOBAL` configuration; a UK bike with the same FK (or an old client using only that ID) obtains a “verified” profile. **Danger:** regional-to-global authority escalation and false physical inference. **Required correction:** make an immutable scoped authority-decision key mandatory in every eligibility query, assignment and future manifest; equality on base config ID alone must never authorize a profile. Reject absent/ambiguous scope, including old-client and direct-admin paths; test cross-market, adjacent years and cache reuse.

**B3 — HIGH: alias chains can become an unreviewed exact crosswalk.** **Specification §§7–9, 16 (`:51-61,87-89`).** Exact aliases are required but directionality, cardinality and transitivity are not. **Scenario:** a Yamaha sales code, a parts code and a family label are connected A→B→C across different editions/markets; a consumer transitively treats C as a unique US trim despite many-to-many ambiguity. **Danger:** one code/variant/market gets inferred from another without an OEM statement. **Required correction:** type each code by issuer/publication system and scope; record directional, non-transitive alias or equivalence edges, supported cardinality and independent proof of the final code-to-exact-row mapping. Family-level links are discovery-only.

**B4 — HIGH: overlapping regions, VIN intervals and revisions have no deterministic precedence.** **Specification §§8, 13–14 (`:55-57,75-81`).** “Do not splice” and “record supersession” are strong, but no rule defines interval boundaries, overlapping jurisdictions or mutually applicable editions. **Scenario:** two publications cover the same VIN/year with different trim/equipment; a reviewer declares them non-overlapping by country label, or combines fields from both into a composite OEM_VERIFIED row. **Danger:** invalid or contradictory source applicability. **Required correction:** normalize scope with jurisdiction, closed/open interval convention, model year and VIN/serial namespace, edition precedence and explicit exclusions; require overlap detection and a reviewed conflict/supersession decision before joint approval. Unknown interval where material blocks eligibility.

**B5 — BLOCKER: loss of evidence does not deterministically revoke *current* eligibility.** **Specification §§5, 12–13, 18, 20 (`:40-43,71-77,95-105`).** §12 suspends **new approval** when a source is inaccessible/changed; §13 says withdrawal demotes/suspends **future authority**; neither says exactly what happens to an already OEM_VERIFIED scope used for **new evaluations**. **Scenario:** one service keeps using the old active decision after a critical OEM correction or source withdrawal while another blocks it. **Danger:** conflicting outputs with both implementations claiming compliance. **Required correction:** define an append-only invalidation/suspension event with effective decision-time, reason (withdrawn, contradicted, revision, license), immediate fail-closed new-evaluation rule and cache invalidation; preserve prior as-of decisions with accurate historical labels. Differentiate temporary inaccessible source from proven false claim but specify each consequence.

**H1 — HIGH: `GLOBAL` and `Standard` presentation can still authorize a false scope.** **Specification §§9–11, 14 (`:59-69,79-81`).** The text prohibits these shortcuts but does not bind internal display labels to scoped code/variant authority at output boundaries. **Scenario:** a multi-region/multi-trim base row has one approved overlay; another endpoint labels the whole row “OEM verified Standard / GLOBAL.” **Danger:** user or downstream profile author treats an internal grouping as literal OEM trim/worldwide fitment. **Required correction:** prohibit row-level verification labels on broad IDs; public and internal outputs must return separate `display_label`, `verified_scope`, `OEM_term` and `scope_status`, with no aggregation that widens the approved region or variant. Tests must include descriptive lowercase “standard” and ambiguous manual/DCT offerings.

**P2 — PASS: family-level labels and URL slugs are expressly disallowed as exact codes.** **Specification §§7, 9–11 (`:51-69`).** The remaining risk is alias/overlay implementation, not an affirmative permission to promote such leads.

## 5. Security/privacy loopholes

**H2 — HIGH: transfer redaction has no ownership-epoch replay/access contract.** **Specification §§18–20 (`:95-105`).** §19 forbids disclosure but does not define the ACL for historical manifests and derived eligibility across old and new ownership epochs. **Scenario:** A's private VIN/invoice supports a result; B receives the motorcycle and requests replay, Passport or AI explanation that reveals A's VIN, source filename, timestamp or a distinguishable “record missing” error. **Danger:** prior-owner data leaks, including inference through supposedly safe authority references. **Required correction:** specify evidence privacy classes, immutable ownership epoch on results, request-time ACL intersected with event-time consent, uniform redacted responses/error behavior, and review of what mechanical references can transfer; B must not regain evidence through catalog joins or replay. If redaction prevents replay, report non-replayable without exposing why privately.

**H3 — HIGH: a generic `source_id` can cross the catalog/OEM/private evidence boundary.** **Specification §§6, 12, 23 (`:45-49,71-73,115-117`).** It verbally distinguishes source tables but does not require a typed source namespace or reviewed binding. **Scenario:** 0035's internally curated `catalog_sources` row is attached as if it were an OEM publication, or an owner upload is used as manufacturer proof. **Danger:** source provenance laundering. **Required correction:** namespace-qualified source/document IDs (`CATALOG_CURATED`, `OEM_PUBLICATION`, `REGULATOR_OEM_AUTHORED`, `OWNER_PRIVATE`, etc.), allowed claim-type/source matrix and an explicit independently approved manufacturer-evidence-to-catalog claim binding; reject ambiguous IDs in migration and runtime.

**M0 — MEDIUM: deletion/licensing collision lacks a privacy-safe historical state.** **Specification §§12, 18–19, 25 (`:71-73,95-101,123-132`).** An erasure request or expired excerpt license can make immutable payload retention unlawful. **Correction:** legal/privacy review should define minimal tombstones/hashes, retention and deletion classes, access controls, distinction between keeping a decision and keeping source content, and `REDACTED`/non-replayable old results; new authority evaluation fails closed if evidence cannot lawfully be used.

## 6. Authority-escalation loopholes

**H4 — HIGH: “independent verifier / second approver” can be the same person in practice.** **Specification §§5–6, 13, 21, 25 (`:34-49,75-77,107-109,123-129`).** Roles, distinct identities, conflict-of-interest/recusal and approval ordering are not enforceably defined; §25 defers reviewer-independence policy while §5 already relies on it. **Scenario:** one operator ingests a source, resolves their own code conflict, verifies the claim and supplies the “second” approval via another role/account. **Danger:** self-certification as OEM_VERIFIED. **Required correction:** require distinct human principals for claim verification and scope publication, separation from source submission where policy requires it, documented recusal/organization rules, approval on a pinned immutable candidate set and automatic invalidation if the set changes. D03 can refine qualifications, but a minimum separation rule must exist now.

**H5 — HIGH: `supported` and old/admin paths can bypass the authority service.** **Specification §§3, 5, 16–17, 21, 24 (`:13-15,30-43,87-93,107-109,119-121`).** Declaring selection and authority distinct is not the same as specifying a single mandatory server-side decision point. **Scenario:** an admin toggles `supported=true`; a legacy component endpoint or stale cache checks only that boolean/FK and lets a draft profile influence V2. **Danger:** unreviewed catalog selection becomes a Health authority grant. **Required correction:** require one centralized fail-closed V2/profile eligibility evaluator independent of client capability, billing and `supported`; every route/job and cache must consume the scoped decision version. Old selection endpoints may remain selectable but never return or imply authority; test admin toggles, direct writes, feature-flag fallback and stale responses.

**M3 — MEDIUM: AI and subscription **indirect** escalation is not operationally constrained.** **Specification §§4, 16, 20–21 (`:28,87-89,103-109`).** The direct prohibition is clear, but neither an AI evidence projection nor a single entitlement-independent authority result is specified. **Scenario:** premium AI reasons from a private invoice and asserts verified installation, or a subscription-gated path returns a stronger status than the free route. **Correction:** keep one shared structured authority decision across tiers; give AI only permissioned, claim-ID-cited and redacted projections; validate generated status against that decision, never accept AI output as evidence or allow billing to change verification.

**P3 — PASS: direct AI, billing and `supported` promotion is forbidden.** **Specification §§4–5, 16, 20–21 (`:28,43,87-89,103-109`).** M3/H5 concern indirect paths, not an explicit contradiction in that rule.

## 7. Historical/replay risks

**H8 — HIGH: historical authority needs two clocks and installation generations.** **Specification §§17–19, 22 (`:91-101,111-113`).** §22 asks for fact-time/decision-time, but §18's manifest does not say whether `asOf` chooses knowledge available **then** or a later-reviewed fact effective **then**; it also does not pin immutable replacement/removal event ordering and values. **Scenario:** a newly verified source backdates applicability to a prior model year, or a component replacement is backdated; recomputation makes last year's uncertain Health look verified or uses the new generation's profile. **Danger:** retroactive laundering and non-deterministic replay. **Required correction:** define `asEvaluated` (known/approved then) versus `asCorrectedToday` as separate labeled operations; historical snapshots must preserve event-time and decision-time state. Pin component generation, ordered install/remove/replace events, effective intervals, accepted mileage/odometer provenance, inputs and hashes; never read a later profile/authority state for an old result. C2 handles payload availability.

**M4 — MEDIUM: retirement and appeal/reinstatement are underspecified.** **Specification §§5, 18, 24 (`:30-43,95-97,119-121`).** It forbids silent resurrection but allows a “new reviewed version” without specifying whether it keeps the same internal ID, how references resolve or whether older retired scopes can be queried. **Correction:** define immutable decision-version identifiers, current-active pointer, historical lookup by exact version, prospective reinstatement after complete review, and explicit visibility behavior for retired versus superseded decisions. No in-place reactivation.

**PASS:** the ban on rewriting v9 snapshots and promoting later evidence into earlier history is explicit (§§2, 18, 23–24; `:9-11,95-97,115-121`); C2/H8 require making that ban mechanically testable.

## 8. Compatibility risks

**M1 — MEDIUM: old clients receive `supported` but no non-overclaiming response contract.** **Specification §§20, 24 (`:103-105,119-121`).** An old app may label `supported=true` as fitment; authority-version changes may leave stale cached positive results. **Correction:** version negotiation or stable legacy response semantics clearly limited to “selectable,” separate new authority DTOs, server-only eligibility enforcement, authority-version cache keys/invalidation and compatibility tests for downgraded/retired scopes. This overlaps H5 but is specifically an API/UX contract risk.

**M2 — MEDIUM: null-FK/legacy reconciliation can silently infer authority.** **Specification §§15, 23–24 (`:83-85,115-121`).** It preserves legacy bikes but does not explicitly forbid later heuristic auto-attachment on copied make/model/year. **Correction:** keep legacy/unresolved bikes blocked from exact-profile eligibility; require explicit bike-specific, reviewed reconciliation event and effective date to link them to a scoped authority decision; preserve pre-reconciliation history. Test ambiguous, duplicate, text-only and null-FK identities.

## 9. Component Profile risks

**H6 — HIGH: profile attachment and actual-bike usage are not distinct enough.** **Specification §§15–17 (`:83-93`).** §17 says D03 installation policy is needed “where actual condition is claimed,” while §16 requires applicability to the bike and “accepted bike-specific identity/odometer context,” without a minimum identity/evidence tier. **Scenario:** a profile is valid for one verified catalog design and stored as an assignment, then a bike with an owner-selected unverified VIN or aftermarket part gets physical condition inferred. **Danger:** design fitment is misreported as actual installed condition. **Required correction:** specify separate *catalog profile publication*, *profile assignment to a scoped design*, *bike-specific applicability*, and *actual installed-component evidence* gates with distinct statuses; only the last can support physical-condition inference. Define D03-dependent minimum tiers; until then mark insufficient, not “eligible.”

**M5 — MEDIUM: family/profile reuse could bypass exact fitment.** **Specification §§7, 14, 17 (`:51-53,79-81,91-93`).** It forbids family documentation as sufficient, but does not define a verified per-scope assignment key or how a reusable profile family establishes compatibility across variant/part generation. **Correction:** pin each exact scoped configuration/type/slot/part-generation assignment with its own review and exclusions; family equivalence is a separate source-backed claim, not an inherited assignment.

## 10. Health V2 risks

**H7 — HIGH: `asOf` combines bike effectivity and current authority without a decision-time rule.** **Specification §§16, 18 (`:87-89,95-97`).** A code might be effective for a 2024 bike but only verified in 2026; `Eligible(..., asOf)` has no explicit knowledge-time argument. **Scenario:** a new calculation for a historical date uses today's OEM_VERIFIED decision and overwrites the interpretive status of an old uncertain evaluation. **Danger:** future evidence becomes historical fact and produces non-reproducible V2 history. **Required correction:** eligibility must take **evaluation/decision time** separately from vehicle/effectivity time; use the authority decision active and known at the original evaluation for replay; new prospective results may use current review but must be distinctly versioned/labeled, never replace old results.

**M6 — MEDIUM: “BLOCK or insufficient” needs one precise output contract.** **Specification §§16, 20, 26 (`:87-89,103-105,134-136`).** It mandates block inference and expose insufficient evidence but does not specify whether a partial overall score can still appear, how coverage/confidence is represented, or whether old clients see a plausible numeric component value. **Correction:** define a typed denied/insufficient result for the component and independent coverage/confidence status, no neutral/positive substitution, and consumer/API tests for absent/conflicted/retracted scope. Do not select a numerical Health formula in this review.

## 11. Required specification changes

Before implementation, revise the **original specification through a separate, approved edit** (not here) to:

1. Resolve **C1/B1** with a finite seven-field/role/code/scope closure matrix, explicit N/A policy identity and ordered noncircular predicates.
2. Resolve **B2/B3/B4/H1** with mandatory scoped decision keys in all consumers, typed directional alias edges, deterministic scope-overlap precedence and no row-level `GLOBAL`/`Standard` “verified” result.
3. Resolve **B5/H3/H4/H5** with typed evidence namespaces and reviewed bindings, distinct-person claim/scope approvals, a single server-side authority evaluator, and immediate new-evaluation invalidation on contradiction/withdrawal/licensing change.
4. Resolve **C2/H2/H8/H7** with immutable replay payloads or content-addressed retained projections, event-time versus decision-time semantics, generation-specific inputs, ownership-epoch access and explicit non-replayable/redacted outcomes.
5. Resolve **H6** with separate design/profile/bike/installation gates and an insufficient-evidence default until D03 defines the real-bike verification tier. Define typed insufficient outputs for H7/M6.

Each correction needs both **positive** scoped/independently reviewed examples and **negative** tests for import, owner/admin/AI/billing, wrong region/variant/VIN, overlap, revocation, transfer, legacy null FK, old clients and source deletion. These are *requested revisions*, not implementations or approvals. The specification itself remains untouched.

## 12. Non-blocking improvements

**LOW:** Supply a glossary for “published,” “authenticated,” “verified,” “eligible,” “supported,” “current,” and “as-of” with machine-readable enum names. **LOW:** Add worked claim/decision examples for the already assessed T-N5, T-GW, T-AT and T-MT without assigning any of them OEM_VERIFIED. **MEDIUM:** Put API status/version negotiation and cache-invalidation examples beside §24, and a table showing allowable public fields by viewer (owner, new owner, anonymous Passport). **PASS:** the current specification explicitly refuses silent `GLOBAL`/`Standard` normalization, family-level code inference, actual-installation inference and v9 history rewriting (§§7–11, 15, 18).

## 13. Open decisions that cannot be resolved in specification alone

**D03 verification policy:** acceptable official/regulator/portal evidence, specific claim authentication, level and independence of verification, owner/workshop physical proof, and N/A rules. **Mechanical/catalog:** OEM code namespaces, part/scope equivalence, exact variant/slot/profile calibration and any cross-market fitment. **Privacy/security:** epoch ACL, transfer-safe data classes, approved reviewer role separation, deletion/tombstones. **Legal/licensing:** source access, excerpt retention, withdrawn/expired content and allowed public claims. **Statistical/simulation:** uncertainty/coverage behavior, validation cohorts and long-running/multi-year simulations (no formula selected). **API compatibility:** typed authority DTOs, version negotiation, rollback/cache behavior and legacy clients. These decisions must be reviewed **before** implementing corresponding authority gates, not treated as defaults. The review cannot resolve any OEM identity conflict or authorize D01 closure.

## 14. Final review verdict

**`SPECIFICATION_NOT_READY`**. The conceptual boundaries are directionally sound (**PASS** on internal ≠ OEM, `GLOBAL`/`Standard` caution, AI/billing non-promotion and historical-v9 preservation). But **C1/C2 and B1/B2/B5** leave the core eligibility, scope and replay/security behavior fundamentally underspecified; multiple HIGH loopholes permit incompatible implementations. This is not a finding that an OEM configuration was verified, nor an implementation authorization. Required revisions in §11 are prerequisites for a new review.

| Required review question | Answer, with finding |
| --- | --- |
| **A. All prerequisites before OEM_VERIFIED?** | **No enforceable composite rule** yet: B1, B3–B5, H4. |
| **B. One claim → whole row?** | Prohibited in intent (P1), but B1 permits implementation by incomplete claim closure. |
| **C. `GLOBAL` → worldwide?** | Explicitly prohibited (P2), but B2/H1 permit scope loss at FK/output. |
| **D. `Standard` via UI?** | Explicitly prohibited (P2), but H1/M1 permit overclaiming display. |
| **E. Profile before verified identity?** | Prohibited in intent; C1, B2 and H6 allow ambiguous bypass. |
| **F. Later catalog changes old Health?** | Prohibited in intent; C2/H8/H7 leave replay vulnerable. |
| **G. Transfer leak/redacted evidence?** | Prohibited in intent; H2 leaves epoch/side-channel access ambiguous. |
| **H. Old client treats `supported` as authority?** | M1/H5: server/DTO/cache boundary not specified. |
| **I. AI or admin bypass?** | Directly prohibited (P3); indirect admin path H5 and AI path M3 remain. |
| **J. Withdrawn/conflicting OEM source remains active?** | B5: no deterministic immediate current-eligibility invalidation. |
| **K. Regional claim reused for another country?** | B2/B4: mandatory scoped key and overlap checks absent. |
| **L. Code reused across years/markets via alias?** | B3/B4: directionality/cardinality/effectivity rules absent. |
| **M. Bike inferred from catalog selection?** | Prohibited in concept; H6 needs an enforceable bike/installation tier. |

T-N5: FLAG_IDENTITY_CONFLICT

T-GW: TGW_CODE_CONFLICT_UNRESOLVED

T-AT: TAT_EXACT_CODE_PARTIALLY_CONFIRMED

T-MT: TMT_IDENTITY_PARTIALLY_ESTABLISHED

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

CATALOG_AUTHORITY_FOR_EXACT_HEALTH_CONFIG: NOT_ESTABLISHED

Review only.

No schema changed.

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.