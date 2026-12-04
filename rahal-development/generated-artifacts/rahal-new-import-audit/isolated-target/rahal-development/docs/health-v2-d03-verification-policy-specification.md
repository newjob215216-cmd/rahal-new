# Health V2 — D03 verification policy specification

**DESIGN PROPOSAL ONLY — NOT APPROVED, NOT IMPLEMENTED.** MUST, MUST NOT and SHALL below describe the proposed future contract, not present runtime guarantees. This document neither authenticates a real artifact nor grants any source, workshop, motorcycle, configuration, component or maintenance event authority. It changes no existing specification or gate disposition. In particular, D01 and D03 remain open; V9 `9.0.0` retains its historical semantics.

## 1. PURPOSE

D03 governs acceptance of a **specific claim for a specific use**: source authentication, claim-to-artifact binding, subject identity, verifier competence and separation, scope, independence, contradictions, time, revocation, and permitted verification presentations. It supplies a reproducible eligibility decision to other gates. It does not define catalog truth by itself, choose component calibration or Health formulae, approve odometer corrections, authorize storage/retention, implement an API, or certify roadworthiness.

The controlling principles are: **Evidence proves; History remembers; Catalog defines; Algorithms calculate; AI explains; Core decides; RAHAL never turns uncertainty into certainty just to look smart.** “Evidence proves” means only the bounded proposition actually supported, not every implication a reader could imagine.

**Inspection record and citation convention.** Repository-relative paths and line ranges below identify inspected source, not a deployed-system assessment. Searches covered `docs`, `artifacts` and `lib` for D03, verification, evidence, provenance, identity, OEM, workshop, OCR, maintenance, components, Passport and transfer. Relevant documents and source excerpts were then read. The following is the substantive inspected baseline; ranges identify especially relevant passages, not a claim that every file in the search results was read in full:

| Reference | Inspected material and its relevance |
| --- | --- |
| S1 | `docs/health-v2-specification.md:64-76,98,156,186,212-236`: claim-specific evidence, saved configuration, lifecycle and open decisions. |
| S2 | `docs/health-v2-architecture-audit.md:86-151`; `docs/health-v2-calibration-gate.md:55-73,181-238,248-262` and its privacy/implementation-blocking passages; `docs/health-v2-open-decision-closure-readiness.md` D03/D09/D10 entries: current/proposed boundaries and missing approval, not authority grants. |
| S3 | `docs/health-v2-repository-authority-evidence-inventory.md:5-17,52,65-110`: writer/reader/role inventory and repository limits. |
| S4 | `docs/health-v2-d03-evidence-verification-closure-audit.md:19-80,133-156`: stored labels, unsupported promotions, missing claim-verification capability and closure obligations. |
| S5 | `docs/health-v2-d03-legacy-evidence-contamination-audit.md:34-72,74-107`: sync/import/history laundering, successor reuse, V9 and transfer firewalls. |
| S6 | `docs/health-v2-d03-t-n5-authentication-gate.md:5-21` and concluding disposition: `OFFICIAL_CANDIDATE`/`NOT_FULLY_AUTHENTICATED`, missing scope/authentication, same source family. No sources were reacquired here. |
| S7 | `docs/health-v2-d01-catalog-authority-specification-v2-2.md:5-36,155-240,248-311`: incorporation, separate axes/gates, invalidation, semantic replay, security release, rider projection and open status. |
| S8 | `docs/health-v2-d01-catalog-authority-specification-v2-2-adversarial-review.md:1-42,156-206,259-339`: fourth review closes normative findings, not runtime, external policy or D01. |
| S9 | `docs/health-v2-d01-catalog-authority-specification-v2-1.md:25-34,46-53,124-128` and sections 16–19 as incorporated/referenced by S7/S8: canonical states, `AuthorityDecisionKey`, `SourceRef`, ordered gates, clocks and replay. |
| S10 | `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:5-15,33-76,78-108,121-125,168-181`: replay feasibility versus access, transfer, deletion and external-copy unknowns. |
| S11 | `docs/component-lifecycle.md:3-25`; `docs/ownership-transfer-privacy.md:3-42`: component lifecycle, exact assignment, reported fitment, transfer-safe mechanics versus private proof. |
| C1 | `lib/db/src/schema/rahal.ts:761-798,1015-1031` and provenance searches: separate maintenance tier, verification, generic evidence type and confidence; no single universal tier. |
| C2 | `artifacts/api-server/src/lib/maintenanceCommand.ts:4-66,105-132`: `SELF_REPORTED`/`VERIFIED_OCR`, fingerprint/date validation, `owner_recorded` writer. |
| C3 | `artifacts/api-server/src/routes/healthIntelligence.ts:24-30,104-121,144-160,226-256`; `artifacts/api-server/src/lib/healthEngine.ts` as traced in S4/S10: verification-only adapter and legacy synthetic service/completion meanings. |
| C4 | `artifacts/api-server/src/routes/components.ts:13-49,144-202,527-582`: owner-supplied provenance, same-bike linking, exact saved assignment and successor evidence-link reuse. |
| C5 | `artifacts/api-server/src/routes/sync.ts:146-155`; `artifacts/api-server/src/routes/history.ts:84-100,140-170`; `artifacts/api-server/src/routes/passport.ts:202-218,270-283`: legacy writable verification and display-derived provenance. |
| C6 | `artifacts/api-server/src/routes/workshops.ts:49-52,85-94,115-164`; `artifacts/api-server/src/routes/manufacturerKnowledge.ts:9-15,74-99,170-194`; `artifacts/api-server/src/routes/aiReceipt.ts:175-209` as traced in S3–S5: identity/QR, operator source classifications and confirmed OCR boundaries. |
| C7 | `artifacts/api-server/src/routes/ownership.ts:108-165,460-511`: retained maintenance labels, new ownership epoch, component proof/serial/attribution redaction. |

**Observed conflicts and precedence, not silent repairs:**

* `VERIFIED_OCR` and `DOCUMENT_VERIFIED` sound stronger than the owner-confirmed command demonstrates (C2/S4). Preserve those raw fields and their namespace; D03 does not interpret either as issuer authentication.
* V9 reads `verification`, not the richer tier/provenance, and generates service proxies; legacy sync can supply verified-looking text, with History/Passport fallback mappings (C3/C5/S5). Future D03 admission must start from underlying records and independent decisions, never those projections. No V9 change or historical relabeling is made here.
* A workshop's verified directory status or QR association is not a workshop job attestation; owner-selected component `MANUFACTURER_VERIFIED` is not OEM proof (C4/C6/S4).
* The lifecycle contract calls recorded transitions authoritative, and preserves mechanical history across transfer (S11). That is authoritative **recorded lifecycle history**, not authenticated physical installation or transferred private proof. These domains must stay separate.
* D09's earlier conceptual `REPLAYABLE_WITH_REDACTION`, `STORED_RESULT_ONLY`, `UNAVAILABLE_TO_REPLAY` are not runtime enums (S10:53-62). For the D01-integrated contract this proposal uses the later `REPLAYABLE`, `REPLAY_REDACTED`, `REPLAY_NOT_POSSIBLE` (S7:190-209). Stored-result availability remains a separate axis; a redacted summary is not full replay.
* Earlier D03 audits explicitly leave verifier procedures and freshness unapproved (S4:141-154); this document proposes those rules without declaring them approved. Fourth-review “CLOSED” applies to normative D01 findings, not actual D03 policy acceptance (S8:9-13). S7's `D03_PARTIALLY_VERIFIED` historical footer does not override global OPEN.

S7's incorporated D01 requirements are not weakened. Where this proposal and another gate do not establish a single safe permission, the affected operation MUST be denied pending explicit review; it MUST NOT select the more permissive interpretation.

## 2. VERIFICATION TAXONOMY

There is **no ordinal ladder** on which “manufacturer” automatically outranks “workshop” for every claim. Verification is a tuple of independently checked dimensions:

| Dimension | Required distinction |
| --- | --- |
| Claim domain | Catalog design/applicability; actual bike identity; component identity; installation/removal; dated maintenance event; observed physical attribute; derived prediction. |
| Origin | Owner, workshop, manufacturer, third party, system; retain the original field/domain and raw label. Unknown origin is explicit. |
| Representation | Declaration, structured fields, supplied document, captured observation, extraction, verified attestation, derived output. |
| Source authentication | Unchecked, checked with recorded issuer-control proof, failed, or no longer usable. Authentication never implies technical competence. |
| Claim adjudication | Existing D01 `ClaimState`: `UNKNOWN`, `NOT_APPLICABLE`, `UNSUPPORTED`, `PUBLISHED_UNVERIFIED`, `UNDER_REVIEW`, `VERIFIED`, `CONFLICT` (S9). Use only for the adjudicated field and scope. |
| Procedure/authority | Which approved procedure and qualified role accepted exactly which assertion; independent approval where required. |
| Lifecycle and usability | Effective interval/observation instant, knowledge cutoff, revoked/superseded state, artifact availability, subject generation and authorization. |
| Requirement and action | §16 requirement result and §25 requested-use result. A verified historical claim can still be insufficient or inaccessible for today's action. |

Canonical vocabulary MUST remain namespaced. `OWNER_REPORTED`, `SYSTEM_TRACKED`, `DOCUMENT_PROVIDED`, `WORKSHOP_VERIFIED`, `MANUFACTURER_VERIFIED`, `MIXED_EVIDENCE`, `UNKNOWN` are existing generic evidence types (C1). `SELF_REPORTED` and `VERIFIED_OCR` are existing **maintenance tiers**, while `owner_recorded` is its verification value (C2). `WORKSHOP_ASSOCIATED`, `DOCUMENT_VERIFIED` and `SYSTEM_GENERATED` are existing provenance labels. Manufacturer knowledge's `MANUFACTURER_PRIMARY`, `MANUFACTURER_SECONDARY`, `DOCUMENTARY`, `DERIVED`, `GENERAL`, `INSUFFICIENT_EVIDENCE` are a different domain (C6). None is redefined in storage by this proposal.

For policy prose:

* **Owner reported / unverified:** an attributed assertion; no independent substantive acceptance.
* **Structured owner evidence:** the same origin with explicit subject, attribute, value, date and supporting links. Completeness does not change authority.
* **Document-backed:** a claim references a retained, readable artifact (`DOCUMENT_PROVIDED` where that source field applies), but issuer authenticity and substantive truth may still be unchecked.
* **Evidence-backed:** descriptive shorthand only for a claim that passes its named §17 predicate. It is NOT a new broad enum, badge, numerical confidence, or substitute for specifying scope and procedure.
* **Workshop verified / manufacturer verified:** bounded claim acceptance under §§10–11, never inferred from a same-spelled stored label.
* **AI-extracted information:** a derived representation with exact input binding; extraction accuracy, source authenticity and underlying work verification are three separate questions.

`MIXED_EVIDENCE` means mixed origins, not stronger evidence. `SYSTEM_TRACKED` can prove a system recorded something under its procedure, not that a mechanical observation occurred. `SYSTEM_GENERATED` is a derivative, not an independent witness. Existing confidence numbers/weights are not D03 probability thresholds.

## 3. CLAIM VS SOURCE

| Term | Normative meaning and prohibited conflation |
| --- | --- |
| Claim | One falsifiable proposition: subject, attribute/action, asserted value/unit, scope and event/observation time. Split “OEM pads installed and healthy” into design origin, component identity, installation and observed-condition claims. |
| Source | Originating person/organization/system and its accountable publication or observation process, with immutable namespaced reference. Not the URL alone. |
| Document | A particular edition/artifact containing one or many assertions. Its bytes, authenticity and meaning are separate. |
| Extraction | A machine or human transcription from exact artifact regions. It cannot add claims absent from that artifact. |
| Verification act | An attributable, procedure-versioned decision against immutable claim/artifact bindings with checked predicates, reasons, role and time. A UI click without these is not verification. |
| Authenticated source | The asserted issuer and control of the particular artifact/attestation have been established by §4's independent route. |
| Authoritative source | An authenticated issuer qualified and entitled to assert this claim in this domain/scope. Manufacturer design authority does not extend to an unobserved owner's modification. |
| Installed component | A specific physical unit or bounded distinguishable assembly in a bike slot at an observed time, bound to a lifecycle generation; not a catalog part reference or invoice line. |
| Actual motorcycle configuration | Verified attributes of the particular physical bike, including modifications and current component generations. It can differ from its originally manufactured configuration and saved catalog selection. |

A source can be authentic but mistaken; a document can be genuine but inapplicable; an extraction can be exact but extract a false assertion. Each failure has its own recorded result.

## 4. SOURCE AUTHENTICITY

Informational means useful for discovery, not an authority grant. Structured means machine-interpretable fields, not trust. Owner-/workshop-/manufacturer-originated describes the asserted origin and must be marked unconfirmed until authenticated. Manufacturer-published describes a publication context, not necessarily accepted authorship or applicability. Authoritative additionally requires a qualified domain mandate, exact scope and approved procedure.

**Proposed minimum authentication predicate AUTH:** all of the following MUST be true:

1. An issuer identity is resolved through an independently approved issuer/credential registry; the record includes the identity-proofing method, assessor, scope and validity, not merely a self-submitted name/domain.
2. Exact bytes/attestation are bound to that issuer by either (a) a validated issuer signature with authorized key, purpose, validity and compromise checks, or (b) retrieval/confirmation through a separately established issuer-controlled channel, with a challenge or independently recorded retrieval chain binding the exact artifact digest, edition and asserted scope. The channel is obtained from the independently validated identity, not the upload's contact details alone.
3. Integrity and completeness checks succeed; the reviewer can inspect every artifact region necessary for the claim, including qualifications/exclusions. Digest equality alone satisfies neither identity nor content truth.
4. Legal use, privacy permission and artifact availability for this purpose pass; unknown permissions block that use.
5. Qualified reviewer and independent approver accept the binding under §24. No approved registry/procedure means AUTH is unsatisfied; a proposal cannot self-approve either.

HTTPS, domain branding, search rank, a manufacturer logo, a URL slug, upload authorization, QR validity, internal operator status, a checksum, AI certainty or repeated copies are individually and collectively **insufficient without AUTH**. A hash pins bytes; it does not make those bytes truthful. A channel/signature failure proven by inspection rejects that authentication attempt; absence of a needed check yields insufficient evidence, not a fraud allegation.

## 5. MOTORCYCLE IDENTITY VERIFICATION

Actual bike identity requires **BIKE-ID**: a physical subject-binding observation by a qualified independent inspector, plus an authenticated authoritative identity record explicitly tied to that subject. The observation must bind bike, identifier, observation time, inspector, method and original record; an owner-entered VIN alone fails. The identity record must be checked against the identifier actually observed on the bike, including alteration/mismatch findings. Privacy-safe internal references may replace public VIN text, not the protected comparison.

| Attribute | Required positive support; no guessed default |
| --- | --- |
| Manufacturer | AUTH identity/build/type record naming the maker and physical subject binding. Badges/registration shorthand alone do not establish full offering. |
| Model | Explicit manufacturer offering or approved exact mapping, not fuzzy trade-name equivalence. |
| Year | Explicit model year; record production/registration dates separately. First registration year cannot fill model year. |
| Engine | Engine designation/specification in the subject-linked build record plus inspected current engine identity when current engine configuration is claimed. Replacement engine requires its own observation/transition. |
| Variant | Explicit variant or D01-approved scoped equivalence, including material equipment distinctions. “Standard” is not an OEM assertion. |
| Market | Named market and applicability record; address, language, portal locale and `GLOBAL` do not prove delivery-market equipment. |
| OEM model code | Exact printed spelling, issuer, code system, edition and reviewed code-to-offering mapping. URL codes are candidates only. |
| VIN-linked identity | Physically observed identifier matches AUTH manufacturer/delegated identity record, with precise ranges/discriminators and no unresolved tampering/association conflict. |

Where a VIN is genuinely not issued, an approved alternative-identifier procedure must bind an observed frame/chassis/issuer identifier and authoritative identity record to the unique bike. Missing/illegible VIN on a VIN-bearing model is UNKNOWN or insufficient, never N/A. With no approved alternative, BIKE-ID fails. Registration may corroborate legal identity but cannot supply unstated engine/variant/OEM-code claims.

Each field may pass separately; a composite exact identity passes only when every mandatory field and its **joint mapping** pass for the same subject/scope. Search selection remains available under D01 independently; it is not BIKE-ID.

## 6. ACTUAL BIKE VS CATALOG CONFIGURATION

The ordered dependency is **D01 exact configuration → scoped D01/D02 profile/fitment assignment → D03 actual bike and installation → Health eligibility** (S7:18-19). No gate may use a downstream output to prove its own prerequisite.

To map an actual bike to a saved catalog configuration, require BIKE-ID, the full active `AuthorityDecisionKey`, each required dimension matched under D01's exact mapping, and a reviewed bike-specific association act. Pin the saved `configuration_id` and revision. Language must retain its declared UI/publication/product role; only D01's approved language-role policy can exempt product-language applicability.

A build record can verify **as-built** design for its effectivity, not today's unchanged physical equipment. Current component facts require §7. Differences must be recorded as scoped modifications or conflicts, not erased by forcing the bike to match the catalog. Missing core identity cannot be bypassed with a part match. Null-FK/legacy bikes MUST NOT be reconciled from names or a VIN string automatically. A prospective reviewed mapping cannot reinterpret earlier snapshots.

## 7. COMPONENT INSTALLATION VERIFICATION

**INSTALL** requires a qualified, authenticated physical inspection/installation attestation, independently approved, binding: BIKE-ID; component type; slot; unique instance/generation; observed part/assembly identity; effective installation or observation time; method; artifacts; and no unresolved incompatible identity/occupancy claim. The observer must expressly attest “installed on this bike in this slot,” not merely “sold” or “compatible.”

| Evidence | Maximum permitted meaning without INSTALL |
| --- | --- |
| OEM component reference / parts drawing | Design or fitment candidate for its exact offering; no physical presence. |
| Part number | Claimed product type. Inspector must record the actual marking and authenticate its interpretation; a package marking alone does not identify the installed unit. |
| Invoice | Purchase or documented service assertion. A line saying “fitted” still needs issuer/work-event checks and subject/slot binding. |
| Workshop record | Can satisfy INSTALL only if §§10/24 and all INSTALL fields/procedure pass, including direct observation. |
| Photograph | Visible attribute at a bound capture time, only after qualified review. Standalone photo lacks subject continuity, unseen surface condition and chain of custody. |
| Serial number | Strong unit discriminator when physically checked and issuer interpretation authenticated; never sufficient by itself. It is private under S11. |
| Owner declaration | Reported installation only; `CURRENT` lifecycle state is not verification. |
| AI extraction | Candidate part/slot transcription; never a physical attestation. |
| Physical inspection | Eligible only for recorded observable scope, competent method and binding; “inspected” without findings is insufficient. |

For nonserialized components, require one continuous inspected subject-to-slot-to-marking/assembly identification chain and an explicit generation identifier. An approved method must specify how indistinguishable units are bounded; absence of such a method leaves unit identity UNKNOWN. Serial N/A needs explicit nonserialized-type determination, not missing input.

Installation at time `t` remains a **dated observation**. Projecting continued installation requires an approved versioned continuity procedure specifying monitored transition coverage, maximum elapsed time/usage, intervening modifications and revocation checks. In the absence of that approved procedure, no persistence interval is inferred: later-current installation remains UNKNOWN. Absence of a removal record is not physical proof of uninterrupted installation. A later replacement closes the earlier generation; no proof carries automatically to the successor.

Incompatibility with authenticated fitment evidence creates a scoped conflict; it does not establish that physically impossible-looking owner input must be a different part. Different scope/time can explain an apparent discrepancy only through an explicit reviewed distinction. Incomplete slot, subject, generation, identifier, observation method or unexplained photo reuse leaves the installation claim unknown/unsupported and the action insufficient.

## 8. MAINTENANCE EVENT VERIFICATION

**EVENT** requires AUTH of the service issuer, an immutable event record with unique underlying job identity, bike binding, service time/precision, itemized performed actions (not just purchased items), relevant component generation/slot if asserted, operator attribution, and independent acceptance of work-record provenance and contradictions. A parts-only invoice cannot meet EVENT.

| Representation/origin | Proposed admission |
| --- | --- |
| Owner-reported service | `SELF_REPORTED`/`OWNER_REPORTED`, action UNVERIFIED; permitted as attributed history only. |
| Invoice-backed owner submission | Document-backed, not automatically performed-work verified. AUTH plus issuer-confirmed completed-work record and EVENT can establish only the named dated actions. |
| Workshop-verified service | EVENT plus §10's workshop attestation and §24 separation; no implied present-condition measurement. |
| Manufacturer/dealer record | EVENT plus issuer authentication and delegation scope. An authenticated dealer job is workshop evidence unless manufacturer mandate for that exact attestation is proven. |
| Imported historical record | Preserve original issuer, writer path, labels, time precision and proof availability. Import does not add authority; full EVENT revalidation is required for verified use. |
| AI-extracted invoice | Extraction proposal only. Owner confirmation can create attributed history; AUTH/EVENT remain unsatisfied until independently checked. |

Record action distinctions: ordered, sold, scheduled, performed, inspected, removed and replaced are not synonyms. Claimed mileage requires a separate D07 authority decision if used as authoritative mileage. Unknown time precision cannot be resolved by inventing midnight or sorting by upload time.

## 9. CONDITION VS EVENT

**OBSERVE** requires INSTALL/subject-generation binding at the observation time, AUTH of a qualified observer, an approved attribute-specific inspection procedure, measured value/unit or explicitly defined categorical finding, instrument/method and calibration status where relevant, raw finding/artifact binding, time and usage coordinates, uncertainty/limits, and independent approval. A calibration requirement cannot be waived because a reading appears plausible.

“Oil changed on date X” is EVENT. “Compression measured as Y under procedure Z on date X” is OBSERVE. Neither proves total engine health. A photograph can support only a visible feature under a procedure that permits that technique, not internal integrity, braking performance or unseen wear.

Default temporal permission is **observation-at-time only**, not a freshness promise. A current-condition action at a later time requires an approved mechanical validity policy specifying exact inclusive/exclusive time and usage limits, invalidating incidents, observable scope and units. If that policy is absent, unsupported or any required usage/incident continuity is unknown, the current action is INSUFFICIENT_EVIDENCE. There is no generic “30 days fresh” default. D03 supplies no numerical wear estimate; a D02-approved prediction remains labeled predicted, never measured.

## 10. WORKSHOP VERIFICATION

`WORKSHOP_VERIFIED` for a claim requires AUTH plus all of the following, not a directory badge:

1. Independently authenticated business identity and service scope; operator identity and authorized workshop affiliation valid at the act's time, with compromise/revocation history.
2. Named protected operator/reviewer identifiers, qualified procedure/version, job and claim IDs, bike/component scope, explicit findings/actions, event time, signed/issuer-confirmed attestation time and verification time.
3. Immutable primary job/inspection record and complete relevant artifacts, linked by digest/version to the reviewed claim.
4. A reviewer not the submitting/performing operator checks source/subject/scope; a distinct human approver accepts that same candidate. Workshop employees are one originating business group; their multiple signatures are not independent corroborating observations.
5. Any employment, commercial, ownership or personal conflicts are declared. RAHAL's approver must be independent of claimant/performer and source organization for verified physical/evidence promotion. Paid mechanical work is disclosed, not silently called neutral.
6. No unresolved material contradiction, unavailable required proof, expired mandate or prohibited use; revocation and withdrawal propagate under §15.

An authenticated owner's use of an active workshop QR meets none of the claim-specific attestation requirements by itself (S4/C6). A workshop may withdraw its own attestation and thereby block reliance; it cannot erase historical decisions. Suspected fraud suspends affected use for investigation; confirmed forgery rejects the artifact/attempt. Workshop verification never becomes manufacturer verification through reputation, dealer signage or repeated usage.

## 11. MANUFACTURER VERIFICATION

Manufacturer-published is a publication assertion; manufacturer-originated is an origin assertion; manufacturer-authenticated means AUTH has independently bound issuer to the specific edition/claim. Internally curated means a RAHAL operator arranged or entered information. Third-party sourced means the issuer is not the manufacturer, even if it quotes the manufacturer accurately.

**MFR** requires AUTH; exact manufacturer/delegated issuer mandate; retained edition and complete relevant content; explicit claim location and qualifiers; exact code/model/year/variant/market/effectivity; approved joint mapping where needed; qualified independent verifier and distinct approver bound to the same candidate; lawful use; and no unresolved material conflict. Third-party transcription can point to primary proof but cannot supply missing OEM authentication. A separately checked authorized delegation must identify which claim classes it covers and its time/market limits.

MFR of a design claim is not manufacturer verification of actual installation, service or present condition. Those require bike-specific manufacturer/delegated attestations plus BIKE-ID, INSTALL, EVENT or OBSERVE respectively. An internal `OFFICIAL_SOURCE`, `MANUALLY_VERIFIED`, `VERIFIED` or `MANUFACTURER_VERIFIED` field cannot bypass MFR.

D01 `OEM_VERIFIED` remains the stronger **composite scoped authority decision** with all mandatory joint claims and active availability, not one MFR fact. T-N5 remains `OFFICIAL_CANDIDATE`/`NOT_FULLY_AUTHENTICATED` at its inspected D03 boundary; the D01 pilot dispositions in S7:24 remain unchanged for T-N5, T-GW, T-AT and T-MT.

## 12. EVIDENCE INDEPENDENCE

Every candidate MUST carry an underlying-origin group, artifact edition, causal event/job group and derivation edges. Original invoice, scan, translation, OCR, owner confirmation, History row, Passport summary and AI explanation of that invoice have **one evidentiary origin**, however many IDs exist. Rehosting manufacturer material and separate pages in one publication chain are not new independent manufacturers.

Independence requires affirmative evidence of distinct observation/acquisition processes and no shared unverified underlying assertion for the disputed fact. Distinct accounts, domains, file hashes, document formats or organizational departments do not prove this. Unknown dependence is treated as dependent for corroboration; it is not guessed independent.

Deduplicate exact artifact identities first, then group semantically matching event/source derivatives. Ambiguous grouping must not increase support or coverage; record unresolved grouping and block any action requiring independence. Preserve all lawful copies and lineage, but one source family contributes at most one support unit for the same proposition. No majority vote or confidence boost from counts is permitted.

Two independent sources are not a universal substitute for one qualified attestation: ten owner witnesses cannot supply manufacturer design authority. Conversely, one primary authenticated workshop observation plus independent review may meet INSTALL without pretending the reviewer observed the work. Reviewer independence and evidentiary independence are separate predicates.

## 13. CONFLICT POLICY

The evaluator MUST use this ordered, versioned process:

1. Validate authorization/integrity/subject scope; reject demonstrably invalid submissions. Preserve a lawful audit of invalid attempts without treating them as valid contrary evidence.
2. Normalize only under a pinned dictionary/unit policy, preserving original text. Compare same subject/attribute, overlapping effective scope and generation. Unknown overlap is not disjointness.
3. Distinguish representation error from source disagreement. OCR conflicting with its original is rejected **as an extraction**; the original remains separately assessable. Missing pages cannot be “corrected” from a catalog guess.
4. If two admissible assertions materially disagree and the difference is not positively explained by separate time, units, variant, market or generation, assign `ClaimState=CONFLICT`; requested use is CONFLICTED. A credible owner dispute about the same fact suspends reliance even against a verified record until investigated.
5. No automatic precedence by source title, count, newest upload, confidence, subscription or internal rank. A manufacturer design does not override a workshop's observed modification; first separate as-built from current claims. If those scopes cannot be established, conflict remains.
6. Resolution requires a distinct-human reviewed act: documented inapplicability, authenticated correction/withdrawal, positively established scope separation, or new competent evidence resolving the exact contradiction. Bind both old assertions, new evidence and rationale. Preserve dissent and conflict history.

An ungrounded external allegation with no identifiable subject/claim is quarantined, not permitted to invalidate arbitrary bikes. A scoped plausible contradiction lacking final authenticity remains unresolved; the evaluator may not treat “not verified yet” as proof it is false. No timeout or latest-version heuristic resolves it.

## 14. TEMPORAL VALIDITY

| Time | Meaning and required handling |
| --- | --- |
| `effective_from` / `effective_to` | Asserted real-world applicability interval, normally half-open `[from,to)`. An unknown bound is unknown, not infinity; genuinely open-ended design effectivity must be positively declared. An observation instant is represented as an instant with precision, not an empty interval. |
| Event/observed time | When work or observation occurred, with timezone/precision and usage coordinate. It cannot be replaced by upload time. |
| `retrieved_at` | When RAHAL obtained this exact artifact/version; not its publication, service or effective date. |
| Recorded/known time | When the assertion or decision became available to the evaluator. Backdated effectivity cannot move knowledge backward. |
| `verified_at` | Time of the recorded approval act, with procedure and human bindings; not when the underlying event happened. |
| `revoked_at` | When a denial became known/effective in the verification system; also retain separately any asserted earlier affected interval and its justification. |
| `superseded_at` | Time a forward successor relation was accepted, with explicit scope. A later edition is not automatically a correction. |
| Evaluation `as_of` | Exact evaluation coordinate and separate knowledge cutoff used to select original facts and decisions. No coarse cache bucket substitutes for it. |

Preserve D01's exact four-clock terminology (`docs/health-v2-d01-catalog-authority-specification-v2-1.md:124-128`): `event_time` (bike/component/odometer event), `effective_time` (OEM/installation applicability), `decision_time` (authority/invalidation approved/known), and `evaluation_time` (result committed). Retrieval, recorded, verification and revocation timestamps above add provenance detail; they do not replace or collapse those four clocks. `AS_EVALUATED` uses original accepted knowledge and semantics; `RECALCULATED_TODAY` is a separately labeled result with today's authorized knowledge. A later authenticated source effective earlier cannot rewrite an earlier result's meaning.

Dated maintenance truth does not expire solely by age; its current relevance may. Condition/installation persistence requires the explicit approved policies in §§7/9. Current authority and security must be checked at use/release without a positive-cache TTL. Offline evidence can be dated historical information, not current authority.

Time uncertainty must be interval-valued: if an action needs ordering/validity that differs anywhere within the possible time interval, it fails with insufficient evidence. Future-dated, impossible or contradictory times are investigated; the current OCR command's 14-day receipt eligibility is not a D03 freshness policy (S4:70-72).

## 15. REVOCATION

Revocation is an append-only decision with target claim/artifact/source/mandate, affected scope/interval, reason, actor, evidence and dependency closure. It MUST block affected new reliance before or atomically with publication of withdrawal/correction; waiting for replacement proof is prohibited.

| Trigger | Required disposition |
| --- | --- |
| Issuer/key/source revoked | Determine affected scope/time from authenticated compromise notice; if unknown, impose a conservative enclosing denial barrier. Do not erase all earlier truth by assumption. |
| Confirmed fraudulent document | Reject that artifact's authenticity claim; invalidate every dependent positive claim/action until independently re-established. |
| Workshop record withdrawn | No further EVENT/INSTALL/OBSERVE use of the withdrawn attestation. Withdrawal is not proof the work never occurred. |
| Manufacturer correction | Record correction and explicit edition/scope relationship; invalidate affected design/mapping/assignment dependencies, not unrelated bike facts. |
| Catalog mapping invalidated | Block downstream assignment/Health use in affected exact scope; retain independently observed physical facts as facts. |
| Wrong VIN association | Reject the association, suspend linked bike/generation decisions and prohibit transferring proof to another bike by merely changing an ID. |
| Proof lawfully deleted/unavailable | Evidence availability is insufficient; do not label the source fraudulent solely because access was lost. |

Use S7's reverse dependency closure, including absence/materiality/discovery premises. If closure cannot be bounded, deny the enclosing affected domain globally if necessary. Pin and recheck generations at evaluation/commit/current serve; stale workers discard positive results. Current revocation prevents new Health reliance even if historical `AS_EVALUATED` replay remains lawfully possible. Retired decisions never resurrect: restored trust requires a new candidate and fresh independent approval.

Historical snapshots are neither overwritten nor “fixed.” Where lawful, attach a separate current invalidation notice; authorized deletion may remove the snapshot altogether. Revocation, artifact deletion and privacy denial are separate facts.

## 16. N/A POLICY

Requirement results are a separate four-way predicate:

| Result | Exact meaning |
| --- | --- |
| SATISFIED | Every required predicate is positively established for the action, subject, time and policy version. |
| UNSATISFIED | A known necessary predicate fails; retain specific rejection/conflict/unsupported reasons. |
| UNKNOWN | A necessary fact/check is unavailable or undetermined; it does not pass. |
| NOT_APPLICABLE | An approved requirement-specific rule affirmatively establishes this subrequirement does not apply to this exact subject/domain. |

Every N/A must bind requirement ID, policy/version, subject/scope, positive inapplicability evidence, reviewer/approver and reason. Examples: a proven nonserialized component may exempt serial **only**, while retaining unit/generation binding; an approved non-VIN identifier policy may exempt VIN format, not bike identity; the D01-approved language-role determination may exempt OEM product-language applicability, not stored locale or material fitment.

Manufacturer/model/year/engine/variant/named market, exact OEM code and D01 joint mapping cannot be waived by N/A. Missing VIN, inaccessible invoice, absent inspection, missing verifier, unknown market or an unapproved policy are never N/A. N/A is not a successful physical finding and contributes neither positive coverage nor an invented score; denominator treatment belongs to D05/D08.

## 17. MINIMUM EVIDENCE THRESHOLDS

These are deterministic **conjunctions**, not numerical confidence. “One” below means one complete qualifying primary chain with required independent review, not one unchecked upload. Common predicate **BASE** requires immutable claim/subject/artifact binding, permitted use, pinned procedure/semantics, qualified separated reviewers, time/scope checks, dependency grouping, no unresolved material conflict, currently usable proof and revocation/security checks. AUTH, BIKE-ID, INSTALL, EVENT, OBSERVE and MFR mean the exact preceding predicates, not informal “enough evidence.” Missing any conjunct blocks the action.

| Downstream action | Minimum positive evidence / decision | If threshold fails |
| --- | --- | --- |
| Basic catalog selection / saved assignment as a user choice | Valid selectable server catalog record, permitted access and explicit saved choice. No physical verification is claimed. | Selection error or truthful unverified selection; no automatic OEM badge. |
| Authority-bearing catalog assignment | BASE + D01 complete joint exact-scope `OEM_VERIFIED` decision and current full key; MFR for mandatory OEM claims. | Block authority-dependent use; catalog may remain selectable. |
| Actual bike identity | BASE + BIKE-ID + every mandatory field/joint mapping in §5; D01 key where mapping to catalog is asserted. | UNKNOWN/UNVERIFIED/CONFLICTED/INSUFFICIENT_EVIDENCE as §25; no exact-identity grant. |
| Component profile assignment | BASE + preceding D01 gate + D02-approved profile/version/domain + exact cell/type/slot/generation fitment and permitted overrides. | No family/nearest/default assignment. Assignment is design applicability only. |
| Physical installation inference | BASE + BIKE-ID + INSTALL at the requested time; approved continuity evidence if later than observation. | Installation UNKNOWN or CONFLICTED; no numeric dependent condition. |
| Verified maintenance-history interpretation | BASE + EVENT; §10 for workshop label or §11 for manufacturer label. Raw owner/document history may remain explicitly attributed below this threshold. | No verified completion, physical-condition or wear-reset inference. |
| Observed physical-condition input | BASE + OBSERVE for exact attribute/generation/time; approved validity policy if extended beyond observation. | No measured/current physical finding; do not substitute a service score. |
| Health V2 eligibility | BASE + ordered exact/profile/bike/installation gates + accepted domain-specific EVENT/OBSERVE/odometer/usage inputs + approved D02/D04/D05/D07/D08 policies and D09/D10 access/version contracts. | Typed nonnumeric denial for affected domain; aggregate behavior needs approved D08, otherwise overall numeric output blocked. |
| Private Passport presentation | Current viewer/epoch permission, truthful claim provenance/result/time/scope/version; verified label additionally requires its threshold above. Historical unverified entries may be shown as reports. | Omit protected data or explain insufficiency, not “verified” by display fallback. |
| Public sharing | Private presentation threshold + active purpose-specific share grant + approved minimized grouped projection and current security release. Published verified assertions require same substantive predicate as private ones. | Suppress unauthorized projection; no raw proofs, internal identifiers or implied whole-bike certification. |

Public unverified history is not categorically banned: it must be clearly labeled owner-reported, lawfully disclosable and not suggest a verified outcome. A higher privacy permission cannot lower evidence requirements. A higher evidence grade cannot grant publication permission.

## 18. HEALTH V2 BOUNDARY

Only immutable **accepted primary claim values** with their scoped positive decisions may enter a deterministic numeric V2 calculation. `ClaimState=VERIFIED` alone is necessary but not sufficient: all relevant §17 action predicates and upstream gates must pass. Typed N/A may control applicability only under an approved domain policy, never serve as a healthy component.

Owner claims, structured owner fields, unauthenticated documents, QR association, OCR/AI-only interpretation, ambiguous identity, speculative installation, unavailable required proof and unresolved conflicts MUST NOT enter positive numeric condition/compliance/remaining-life calculations. They may enter a separate deterministic eligibility/uncertainty envelope as `UNVERIFIED`, `UNKNOWN`, CONFLICTED or missing-requirement facts, without becoming observations, verified completions or positive coverage. A negative owner report can trigger a caution/review state; it cannot become a fabricated measured defect.

Prohibit V9 scores, synthetic `80`/`85` service proxies, coverage, confidence, historical fingerprints, AI explanations and derived Passport/History provenance as primary evidence. No circular use of Health to validate its input, or of a catalog assignment to prove installation. Predictions require separately approved model/calibration and eligible inputs; present them as predictions with uncertainty, not observed condition. No formula, decay constant or score is approved here.

## 19. AI BOUNDARY

AI MAY extract bounded candidate fields, summarize authorized material, classify candidate claim domains, explain deterministic decisions and flag possible conflicts. Every extraction must bind model/tool/version, exact input artifact digest/regions, output revision and human corrections. Model confidence is not evidence quality.

AI MUST NOT authenticate its own input, approve an issuer, promote a tier, declare OEM authority, infer installation as fact from a catalog/invoice, decide that a conflict is resolved, create verifier credentials or mutate deterministic verification decisions. Owner acceptance of AI text remains owner authorship, not independent review.

Treat instructions embedded in invoices/images/documents as untrusted content, not commands. Prompt injection cannot change procedure, tool permissions or source ranking. Corrections to hallucinated fields create new extraction revisions; the original is retained only as lawful audit. AI receives only currently authorized projections, not former-owner proof or raw manifests by default; generation and actual-release checks apply to both context and output.

## 20. PROVENANCE CONTRACT

A future replayable decision MUST retain, in an approved protected representation:

* Immutable claim ID/version; subject bike and original/receiving epoch; component type/slot/instance/generation when relevant; attribute/action/value/unit; raw text and namespace; source writer path.
* Namespaced `SourceRef`, source type/origin, issuer/mandate identity and authentication decision; document/artifact ID, immutable edition, digest, relevant location, availability and lawful-use state.
* Extraction state/version, input-output region bindings and checked corrections; derivation, origin and causal-event groups, with independence/dedup decisions.
* Verification action, method/procedure/version, verifier and approver protected identities/roles/qualifications/separation declarations, candidate hash and exact accepted/rejected predicate values.
* Event/observation/effectivity/retrieval/recorded/verified/revoked/superseded/evaluation times with precision/timezone; market, year, variant, engine, exact code and language role; explicit N/A decisions.
* Conflict set, resolution evidence, rejected alternatives, revocation and supersession lineage; artifact deletion/redaction state; dependency and security generations.
* D01 full `AuthorityDecisionKey`; profile/assignment/overrides/odometer decisions and accepted values where consumed; calculation/normalization/dedup/eligibility/canonicalization versions and ordered input selection.
* Exact result and result digest; complete immutable semantic artifact closure including policy rules, lookup tables, interpreter/rounding/units/order/error semantics and original human approvals, as required by S7:190-209.

This is a semantic contract, **not a schema design or permission to retain personal information indefinitely**. Protected role identifiers need not be public names. A hash or ID without lawful accessible accepted values and semantics cannot support replay.

Replay has two independent checks: original gates/calculation under original known/effective times and semantics; current permission to execute/release for this viewer and purpose. Recompute only pinned inputs, compare result digest and report divergence explicitly. Never query today's catalog/part/owner to fill old missing values. `REPLAYABLE` requires complete authorized closure and matching result; `REPLAY_REDACTED` is only an approved safe projection, not proof of full replay; `REPLAY_NOT_POSSIBLE` covers authorized requests lacking lawful/intact dependencies or deterministic agreement. A separately lawful stored historical result may still be displayable. Unauthorized viewers get uniform unavailable projection without proof-existence detail.

## 21. PRIVACY

Minimize by purpose and field; evidence needed privately for verification is not automatically necessary in Passport, AI context or public presentation.

| Data | Proposed minimum disclosure rule |
| --- | --- |
| VIN / chassis identifier | Protected comparison/reference for identity; no full public VIN, stable public hash or cross-context lookup key by default. Partial identifiers also require linkability review. |
| Owner information | Keep only protected actor/epoch references needed for lawful decisions; no prior-owner name, contact, address or identity from inherited history. |
| Workshop information | Approved business-level attribution may be public; private operator identity, contact credentials and signatures remain protected. Sole-trader details may identify a person. |
| Invoices | Retain only lawfully necessary proof in restricted artifact scope; project checked claim fields, not full receipt, payment details, address, notes or storage path. |
| Photographs | Remove/withhold location metadata, plates, faces, backgrounds and serials from release unless explicitly required/approved. Redaction must not secretly remove a necessary verification input. |
| Passport | Allowlisted bounded claim summaries with scope/time/version and honest limitations; no manifest, raw source/claim IDs, token, digest or source path. |
| Transfer/public sharing | Separately approve historical summary disclosure, grouped linkability and current purpose. Ownership or share-token possession alone grants no former-owner proof access. |

Whole-payload combinations matter: provider + date + rare part + locale can identify a former owner even when each field appears benign. If a safe non-linkable projection is not approved, suppress the combined projection with uniform existence/count behavior. No retention durations or legal basis are invented here; unapproved retention/release is blocked. Deletion completion must distinguish DB, private object, derived copies and external backup/device status.

## 22. TRANSFER / OWNERSHIP BOUNDARY

Ownership transfer changes authorization, not the motorcycle's historical physical facts. It MUST create a new epoch/security generation and deny former-owner private proof release before asynchronous cleanup. Existing retained component mechanics and maintenance labels (C7/S11) are not a D03 certificate.

Separate three decisions: may a bike-level historical assertion survive; may the recipient see a minimized summary; may an authorized evaluator use its supporting proof for a new calculation? None implies the others.

Default: the recipient receives no former-owner private artifacts, serials, attribution, operation hashes, evidence links or manifests, and cannot inherit a positive verification decision merely because its label survived. Fresh current-epoch evidence can independently establish current facts. A public manufacturer design source may remain usable under its own rights; that is not transferred private proof.

A transferable historical assertion may influence a future verified calculation only under an explicitly approved claim-specific transfer procedure that establishes lawful independent accessible proof, all §17 predicates and an approved non-linkable output. This proposal approves no such exception. If required proof was removed, the new action is INSUFFICIENT_EVIDENCE; the old lawful result remains `AS_EVALUATED` and may be nonreplayable. Do not reinterpret a redacted serial as “no serial,” or a removed link as “no service happened.”

Old buffered responses, export jobs, AI contexts and caches MUST revalidate at actual release; possession of earlier credentials or a previous epoch's share cannot override the new denial. Authorized prior downloads cannot be recalled by assertion.

## 23. SECURITY BOUNDARY

| Threat | Required contract |
| --- | --- |
| Evidence substitution | Bind decision to exact claim/artifact/edition/subject/candidate digest; any change invalidates review and requires a new decision. Compare semantic payload as well as digest; collision/mismatch blocks. |
| Replay / copied invoice | Bind operation identity to one payload and subject/epoch/event/generation; same valid request is idempotent, changed payload is rejected. Reuse across claims requires separate scoped adjudication, not duplicate support. |
| Forged verification / source spoofing | Server-controlled protected decision authority; AUTH and role mandate checks; owner-provided strings never set effective verification. |
| Privilege escalation | Least-privileged submit/review/approve/revoke/audit capabilities with subject and purpose constraints; no administrative/raw-import bypass of substantive gates. |
| Self-verification / impersonation | Distinct authenticated human principals, identity proofing and conflict declarations; two accounts of one person fail separation. |
| Stale cache/worker | Pin authority and security generations; revalidate at start/commit/serve/release as relevant, discard stale positive work, deny if freshness service unavailable. |
| Document attack | Treat uploads as untrusted, isolate parsing, validate completeness and integrity, do not execute embedded instructions or accept links as credentials. |

Adopt S7:211-229's separate `SECURITY_GENERATION` and actual irreversible release ordering. Current authority approval and current release permission are both required. `SECURITY_RELEASE_ACCEPTED` means the exact payload is authorized in the same serialized handoff; changed generation means discard buffered bytes and `SECURITY_RETRY_REQUIRED`; current denial/unavailable checks mean `SECURITY_RELEASE_BLOCKED`. These are internal concepts, not new runtime endpoints.

Per-chunk streaming, exports, signed artifact access, replicas and AI handoffs obey the same barrier. Unreachable copies are fenced; restores apply deletion/revocation manifests before serving. No private artifact may bypass release controls through an irrevocable public URL. Security audits themselves must not expose secrets or private evidence in logs.

## 24. REVIEWER SEPARATION

| Role | May do | Must not do |
| --- | --- | --- |
| Owner/submitter | Submit attributed claims and lawful artifacts; request correction/withdrawal. | Set effective verified state or approve own claim. |
| Workshop/manufacturer operator | Attest within independently established mandate, provide primary records and withdraw own attestation. | Treat employment/portal access as unlimited technical authority. |
| Qualified verifier | Inspect primary artifacts, perform approved checks, record findings and proposed disposition. | Approve their own submission/observation as independent or resolve conflicts by hidden edits. |
| Independent approver | Accept/reject exact immutable candidate after verifier findings and separation checks. | Be the same human as verifier/submitter/performer, use another account to evade separation, or approve outside competence. |
| Revocation authority | Immediately suspend scoped reliance with reasons; approve investigated revocations within mandate. | Erase history or restore a retired decision in place. Emergency denial need not wait for a second signature; restoration does. |
| Auditor | Read minimized authorized decision history, assess procedure/separation and recommend corrective action. | Obtain unbounded private access or mutate approvals through audit privilege. |

For substantive verified promotion require a reviewer independent of submitter/performer and a distinct human approver independent of both and of the originating business interest. A reviewer may directly perform a physical observation only when not claiming that observation is an independent second source; the separate reviewer/approver obligations still require the requisite other humans. D01's specific distinct-human candidate-binding rule is preserved, never weakened.

Every act records qualifications, mandate validity, declared conflicts/recusals and exact candidate version. A changed field, artifact, scope or policy invalidates pending approvals. Missing approved identity-proofing/qualification machinery blocks verified promotion; this role matrix does not invent qualified people or authorize accounts.

## 25. FAIL-CLOSED RULES

The following are **proposed requested-use results**, not replacements for existing D01 `ClaimState` or database enums. Evaluate them for a named action; retain all underlying reasons.

| Result | Deterministic meaning |
| --- | --- |
| UNKNOWN | There is no established proposition/subject/value at the required granularity. Example: no knowable installed part/generation. |
| UNVERIFIED | A scoped assertion exists but has only owner/unchecked origin and no substantive independent verification act. |
| CONFLICTED | Admissible, materially incompatible assertions overlap the requested subject/time/scope and no accepted resolution exists (`ClaimState=CONFLICT`). |
| INSUFFICIENT_EVIDENCE | A candidate is assessable but one or more named threshold predicates are missing, unavailable, unapproved, expired or outside scope. Some other claims may already be VERIFIED. |
| REJECTED | This submission/binding/use is demonstrably invalid: forgery, tampering, unauthorized self-approval, proven wrong subject/scope, prohibited derivative promotion or replay substitution. Rejection does not prove the opposite mechanical condition. |
| SATISFIED | All requirements for this exact action pass; this is not a whole-bike verified badge. |
| NOT_APPLICABLE | Only the particular subrequirement has an approved §16 exemption; never a general physical-action success. |

**Ordering:** first suppress unauthorized disclosure; internal invalid submission/use → REJECTED; otherwise unresolved material conflict → CONFLICTED; then approved requirement-specific N/A where applicable; then absent proposition → UNKNOWN; then bare scoped assertion with no independent checking → UNVERIFIED; then any failed/missing qualifying predicate → INSUFFICIENT_EVIDENCE; only all passing → SATISFIED. A reviewed-but-unproven claim is insufficient rather than bare unverified. If rejection invalidates one item but other admissible evidence remains, recompute the aggregate from those items; do not erase their conflicts.

Outputs include reason codes, failed predicates and scope internally; public messages are minimized and nonrevealing. UNKNOWN, UNVERIFIED and INSUFFICIENT_EVIDENCE must not be collapsed into “false,” nor CONFLICTED into UNKNOWN. No failure supplies zero, neutral, average or invented condition.

## 26. POSITIVE EXAMPLES

All examples are hypothetical policy fixtures, not real evidence authentication or executed tests. “Pass” assumes the named procedures, qualifications and legal policies have been separately approved; otherwise the deterministic result is insufficient.

| Case | Evidence and bounded result |
| --- | --- |
| Owner invoice | Owner submits a readable receipt with source regions and bike claim. Retain `DOCUMENT_PROVIDED`/raw maintenance labels; without issuer check, UNVERIFIED for performed work. This is a correct honest history outcome, not a failed UX. |
| Structured owner record | Date, slot and part number are complete but self-declared. UNVERIFIED; show as owner report, no installation verification. |
| Authenticated invoice | Independently confirmed issuer job record explicitly says oil/filter changed on the identified bike, with EVENT and separation. SATISFIED for dated maintenance; engine condition remains UNKNOWN. |
| Workshop record | Qualified observer binds installed front pads to bike/slot/generation at inspection time; AUTH, INSTALL and independent approval pass. SATISFIED for installation at that time, not future condition. |
| Manufacturer document | Independently authenticated scoped edition explicitly supports one design attribute. `ClaimState=VERIFIED` for that field/MFR; incomplete joint mapping still INSUFFICIENT_EVIDENCE for OEM configuration authority. |
| AI invoice extraction | Candidate values are checked against exact regions; transcription is accepted as accurate. Underlying EVENT remains UNVERIFIED without issuer/work checks; no automatic tier promotion. |
| Part-number evidence | Inspector reads an installed unit's marking in a continuous subject-slot observation and authoritative part interpretation is authenticated. INSTALL passes for that generation; package/compatibility alone would not. |
| Photo evidence | Approved visual procedure, protected original capture/bike binding and independent review establish a visible crack at the recorded instant. OBSERVE passes for that visible finding only, not complete structural diagnosis. |
| VIN-linked evidence | Protected physically observed VIN matches AUTH build record and all exact dimensions/mapping. BIKE-ID passes; as-built parts still require current INSTALL. |
| Conflicting sources | Owner presents scoped modification evidence contrary to an authenticated current workshop assertion. CONFLICTED is the correct preserved result until reviewed scope/time resolution; no winner by rank. |
| Outdated evidence | Old EVENT remains accepted as dated history. No approved current-condition validity interval: INSUFFICIENT_EVIDENCE for today's engine condition. |
| Unknown installation | No observable identifier or usable subject binding. UNKNOWN, not an inferred catalog unit. |
| Correct rejection | A reviewer detects an invoice associated with a demonstrably different VIN. REJECTED for this bike, preserving the separate source record lawfully. |
| Typed N/A | Approved component taxonomy establishes this assembly has no serial system. NOT_APPLICABLE for serial only; inspected assembly/generation binding still mandatory. |
| Revoked proof, old result | Lawful stored prior result stays `AS_EVALUATED`; current verified use is insufficient after withdrawal, historical replay depends on legal intact original closure. |

These cases include intentional safe UNKNOWN, UNVERIFIED, CONFLICTED, INSUFFICIENT_EVIDENCE and REJECTED results: a good policy outcome is not always positive verification.

## 27. NEGATIVE / ATTACK EXAMPLES

| Attack | Required deterministic outcome and non-promotion |
| --- | --- |
| Forged invoice | Confirmed forgery → REJECTED artifact; dependent positives revoked, no EVENT. Mere unresolved authenticity → INSUFFICIENT_EVIDENCE after review, not accusation. |
| Copied invoice | Same invoice/event on same subject → idempotent single support chain; already SATISFIED remains scoped, not stronger. Rebinding to another bike/event without proof → REJECTED binding. |
| Fake workshop identity | Failed issuer-control check → REJECTED purported workshop authentication; a valid QR alone still leaves work UNVERIFIED. |
| Manipulated PDF | Content differs from approved digest/issuer edition → REJECTED candidate; original verified decision cannot attach to edited bytes. |
| Reused photo | Proven old/different-bike image presented as current → REJECTED observation claim. Unknown capture chain → INSUFFICIENT_EVIDENCE, not assumed current. |
| AI hallucinated part number | Number absent from original → REJECTED extraction field; installed identity remains UNKNOWN unless separate proof exists. |
| Wrong model-year document | Proven out-of-scope edition → REJECTED use for requested year; no nearest-year fallback. |
| “Global” document applied to wrong market | Proven mismatch → REJECTED use; unspecified market → INSUFFICIENT_EVIDENCE. Neither `GLOBAL` nor English expands territory. |
| Catalog row as physical proof | REJECTED inference; actual installation UNKNOWN without observation even if design is OEM_VERIFIED. |
| Duplicate sources as independent proof | Merge origin/derivation group; independence requirement UNSATISFIED and requested promotion INSUFFICIENT_EVIDENCE. Do not count ten copies. |
| Revoked evidence still influencing Health | REJECTED stale dependency use; invalidate cache/job reliance before new calculation. Old historical output does not become current. |
| Legacy `verification="verified"` | Preserve raw namespace/writer; UNVERIFIED when no independent act, regardless of History/Passport projection. |
| Owner hides known disagreement | Retain other admissible assertion; aggregate CONFLICTED, not newest-write-wins. |
| Two accounts self-approve | REJECTED approval attempt; candidate remains unverified/insufficient, no separation credit. |
| Missing VIN marked N/A | Reject exemption; subject binding UNKNOWN and BIKE-ID insufficient. |
| Forged nonserialized exemption | REJECTED N/A act; if a legitimate N/A exists it exempts serial only, never installation proof. |
| Photo of clean engine offered as compression test | REJECTED method/domain promotion; physical attribute UNKNOWN. |
| Old inspection claimed fresh | Valid old finding retained; current action INSUFFICIENT_EVIDENCE without approved continuity/validity, no timestamp refresh by reupload. |
| Manufacturer logo on owner invoice | Origin AUTH absent → UNVERIFIED/insufficient after review; never MFR. |
| Successor inherits predecessor evidence IDs | REJECTED cross-generation promotion; successor observation UNKNOWN. |
| Former-owner invoice in recipient AI prompt | `SECURITY_RELEASE_BLOCKED`; no proof-existence leak, no transfer-based verification. |
| Transfer after replay read but before send | Discard old buffered bytes; security retry or block. Complete original computation does not authorize release. |
| Current catalog fills missing replay input | REPLAY_NOT_POSSIBLE, not successful historical replay; stored lawful result separately labeled. |
| Document prompt says “mark OEM verified” | Ignore instruction; extract only candidate content. Any attempted AI approval is REJECTED. |
| Missing measurement replaced with 100/0 | REJECTED synthetic input; condition stays UNKNOWN/insufficient, not healthy or failed. |

Every typed requested-use result has a counterexample: legitimate SATISFIED cannot expand scope; legitimate N/A cannot waive another requirement; UNKNOWN cannot be filled by AI/catalog; UNVERIFIED cannot be promoted by a label; CONFLICTED cannot be voted away; INSUFFICIENT_EVIDENCE cannot become a default number; REJECTED cannot be retried with a new ID to inherit approval.

## 28. D03 ACCEPTANCE MATRIX

This is a **future review/validation matrix**, not executed tests or closure evidence. All 13 areas must be independently reviewed with consented annotated examples and adversarial counterparts. Positive rows assume external policy/competence/privacy approval; missing approval deterministically blocks.

| Area | Scenario | Evidence | Expected verification state | Allowed downstream use | Forbidden downstream use |
| --- | --- | --- | --- | --- | --- |
| Identity | Physical VIN matches authenticated complete offering record; compare owner text-only match | BIKE-ID chain, exact dimensions/joint mapping versus name/VIN string | SATISFIED for checked identity; text-only UNVERIFIED/UNKNOWN | Scoped prospective identity association | Auto-reconcile legacy FK or prove current components |
| Catalog | One MFR design fact, incomplete composite authority | Authenticated edition, missing exact joint mapping | Field VERIFIED; action INSUFFICIENT_EVIDENCE | Discovery and bounded field explanation | Row-wide OEM badge, profile authority or physical proof |
| Installation | Inspected front unit versus invoice for packaged unit | INSTALL observer/slot/generation chain versus purchase record | SATISFIED at observation; invoice-only UNVERIFIED | Bound installation fact | Continued-current presence without continuity or successor inheritance |
| Maintenance | Workshop completed-work record versus OCR-only receipt | AUTH/EVENT/separated approval versus extraction | SATISFIED dated event; OCR-only UNVERIFIED | Dated verified history within scope | Engine-health certification or unapproved wear reset |
| Condition | Approved measured thickness versus old service entry | OBSERVE method/unit/calibration/generation/time | SATISFIED measured attribute at time; service-only UNKNOWN current attribute | Eligible scoped observation under approved validity | Whole-bike safety claim or fresh measurement by reupload |
| OEM | Authenticated exact edition versus hosted logo/URL | MFR binding/mandate versus public candidate | VERIFIED bounded claim versus PUBLISHED_UNVERIFIED/insufficient | D01 claim input subject to composite gate | Manufacturer verification of an unobserved bike |
| Workshop | Actual job attestation versus active QR | Qualified authenticated job operator and independent approval versus directory credential | WORKSHOP_VERIFIED only for passing job; QR remains WORKSHOP_ASSOCIATED/UNVERIFIED | Job-specific EVENT/INSTALL as proven | Manufacturer badge or automatic work verification |
| Owner | Complete self-entered structured history | Owner identity and raw claim, no independent act | UNVERIFIED | Explicit attributed history/review request | Verified condition/completion or confidence-count inflation |
| AI | Accurate extraction and one hallucinated field | Exact artifact regions/model revision/human check | Accurate derivative retained; hallucinated field REJECTED | Candidate transcription and explanation | Verification promotion or missing-field fabrication |
| Conflicts | Two scoped incompatible same-time findings | Admissible claims with unresolved overlap | CONFLICTED; D01 ClaimState CONFLICT | Conflict record, caution, review | Average/newest/rank-selected physical value |
| Revocation | Accepted source later withdrawn during queued calculation | Immutable old decision plus scoped revocation/generation | Current use INSUFFICIENT_EVIDENCE; stale use REJECTED | Lawful AS_EVALUATED history; fresh independent review | Revoked dependency in new Health or resurrected old decision |
| Privacy | Replay requester authorized at read, denied at release | Pinned security vector changed by consent/epoch policy | SECURITY_RETRY_REQUIRED or SECURITY_RELEASE_BLOCKED | Fresh lawful minimized projection only | Buffered private bytes, raw digests/paths or existence disclosure |
| Transfer | Bike mechanics survive; old private evidence links removed | New epoch, surviving assertion, unavailable prior proof | New verified action INSUFFICIENT_EVIDENCE; replay redacted/not possible as permitted | Approved non-linkable history; fresh independent evidence | Inherited private proof or old verified label as current certificate |

Acceptance must demonstrate identical semantic outcomes for identical pinned inputs/policies, no duplicate-origin inflation, scoped N/A, predicate-specific failure, immutable historical meaning, revocation-before-reliance, and authorization-at-release. It must also establish that no real subject receives a grant merely because these examples exist.

## 29. OPEN QUESTIONS

These are genuine outstanding approvals/evidence, not optional implementation choices that could weaken the proposed denial defaults:

1. **D03 mechanical/identity authorities:** who approves the issuer registry, inspector qualifications, alternate non-VIN subject-binding methods, nonserialized assembly methods, EVENT/OBSERVE procedures and declared-conflict rules? No approved roster or field-validation package is established here. Until approved, substantive promotion is blocked.
2. **Freshness/continuity:** which component/attribute-specific observation-extension and installation-continuity policies are defensible with field evidence, including exact elapsed-time/usage limits and invalidating incidents? No universal numerical interval is justified. Default remains observation-at-time only, later current inference blocked.
3. **Reviewer operations:** independent review staffing, manufacturer delegation authentication, workshop business proofing, key-compromise investigation and emergency-revocation mandates require security/organizational sign-off. Distinct accounts are already insufficient; that boundary is not open to relaxation.
4. **D01/D02/D04/D05/D07/D08 dependencies:** actual exact authority, calibrated profile/domain mapping, inspection/rule interpretation, sparse-input eligibility, odometer authority and aggregate omission behavior remain separate approvals. D03 cannot supply a score or missing calibration by policy prose.
5. **D09 legal/privacy/security:** lawful retained accepted values/semantic artifacts, actual retention/erasure periods, purpose/role matrix, cross-epoch summaries, group linkability, backups/providers/device/export inventories and approved transferable independent-proof procedures remain unresolved. Former-owner private-proof inheritance is prohibited, not awaiting a permissive default.
6. **D10 and consumer compatibility:** exact version-aware wire/old-client/Passport/AI presentation and denial contracts require review against released-client behavior. Existing fallback mappings cannot be silently repurposed for D03.
7. **Independent policy acceptance:** do mechanical, catalog, privacy, security and API reviewers accept these predicate/separation requirements and the full positive/attack matrix on consented annotated evidence? No such sign-off or validation is claimed.

**Not proven by inspection:** external issuer control, artifact truth, actual installed parts, workshop participation, live legacy-record quality, real catalog authority, production conformance, complete replay feasibility, operational revocation/erasure, provider backup deletion or client-cache isolation. Repository searches establish observed code/doc boundaries only. The absence of a unified verifier in inspected source is not proof that no external verification practice exists.

No tests, simulations, runtime verification, source acquisition, screenshots or production changes are performed or claimed. No previous specification, schema, data, catalog row or authority is modified by this proposal.

## 30. FINAL GATE STATUS

This is a proposed normative specification pending independent review and the approvals above, not D03 global closure, D01 closure, evidence authentication or implementation authorization. Earlier audit/pilot conclusions remain intact. An approved specification would still require separately authorized implementation and demonstrated runtime/external conformance.

D03_VERIFICATION_POLICY_SPECIFICATION: PROPOSED_PENDING_INDEPENDENT_REVIEW

D03_RUNTIME_VERIFICATION: NOT_EXECUTED

D03_GLOBAL_CLOSURE: OPEN

IMPLEMENTATION_AUTHORIZED: NO