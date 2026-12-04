# Health V2 — D01 closure evidence intake and acceptance package

**Read-only intake design; no evidence accepted here.** This is the checklist and review record *to use later*, not a re-audit, manufacturer catalog, populated mapping, verified fitment record or production contract. Current structural limits and unresolved cases are in the [D01 audit](health-v2-d01-component-domain-mapping-closure-audit.md). The [closure readiness register](health-v2-open-decision-closure-readiness.md) keeps D01 **OPEN** pending manufacturer/catalog evidence, mechanical review and duplicate-contribution fixtures (`docs/health-v2-open-decision-closure-readiness.md:11-16`). D03 verification and D09 privacy/replay remain independent gates. Fields and review states below are **conceptual package fields**, not schema/API enums. No example in this document assigns a domain or approves a part.

## 1. D01 closure target

**Question to be answered by evidence, not by this document:** Can RAHAL deterministically establish **motorcycle exact configuration → actual component/subassembly → physical slot/position → lifecycle generation → authoritative primary Health domain → reviewed fitment/equivalence → non-duplicating secondary relationships**, without owner assertion or unsupported assumption becoming physical truth? Intake must distinguish (1) manufacturer applicability for a configuration, (2) proof of the particular installed item/generation, and (3) expert-reviewed domain/relationship policy. The existing bike configuration, slot, optional profile and owner-submitted identity fields establish only structure (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:5-15,49-71`). Until each required link has scoped, authenticated evidence and a reviewed decision, leave it unknown, conflicted or unsupported as appropriate.

## 2. Required evidence classes A–L

**Common record for every class:** capture publisher/author or responsible actor, original document/artifact ID and independently retrievable location, edition/revision, publication/effective **and** acquisition/event dates as applicable, exact configuration applicability or *documented* broader applicability, part/assembly/slot/generation claim, language and lawful access. “Not specified” is recorded as missing, never backfilled by a model name. A source's claimed publisher is not authentication. Workshop/owner artifacts require D03 verifier and D09 access decisions before physical promotion (`docs/health-v2-d03-evidence-verification-closure-audit.md:5-17,133-156`; `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:33-51`).

| Class | Can support / cannot by itself prove | Required identity, version/date, exact-configuration scope; acceptable source / unacceptable substitute |
| --- | --- | --- |
| **A. Manufacturer parts diagrams** | Illustrated assembly boundaries, callouts, slots; **not** installation on one bike or measured condition. | OEM publisher + diagram/figure/revision/effectivity and covered dimensions; authenticated edition or licensed archive / marketing rendering or visually similar photo. |
| **B. Manufacturer service manuals** | Serviceability, procedures, functional boundaries; **not** a particular installed part or universal interchangeability. | Publisher/manual section/revision/publication and variant/market/year applicability; verified service edition / generic web instructions. |
| **C. Manufacturer parts catalogs** | Manufacturer-listed part-to-configuration applicability and part references; **not** actual installation or automatic equivalence. | Publisher/catalog edition/part callout/effective dates and exact scope; authenticated parts catalog / owner-entered part name or arbitrary catalog row. |
| **D. Official component/assembly specifications** | Defined unit/function and approved specification scope; **not** actual wear or independent subassembly replaceability absent supporting procedure. | Manufacturer/spec identifier/revision/effective interval, part and configuration; signed/official specification / seller advert or component brand reputation. |
| **E. Official supersession/cross-reference** | Versioned directional substitution *within stated scope*; **not** universal identical engineering or installed successor. | Issuer, old/new identifiers, notice revision/effective interval, market/config/assembly scope; authenticated OEM notice or qualified manufacturer approval / similar vendor SKU. |
| **F. Installation/removal procedures** | Which physical subject/position is serviced and how identified; **not** that work was actually performed. | OEM/service authority, procedure ID/revision/date, component/slot/configuration; official scoped procedure / a free-text “installed” note. |
| **G. Component replacement procedures** | Whether integrated/separable units may be independently replaced and required steps; **not** proof of a particular replacement event. | Publisher/procedure revision/effectivity, before/after part and slot applicability; official scoped instruction / merely shared service code. |
| **H. Workshop/service documentation** | Potential dated, bike- and slot-linked work/part/event evidence after authentication; **not** automatically manufacturer fitment, independent verification or physical condition. | Identified workshop/record ID, work date, bike identity, item/slot and work scope plus verifier method; authenticated scoped record / association, QR scan, unverified OCR or owner transcription. |
| **I. Qualified mechanical expert review** | Adjudicated physical boundaries, mapping/secondary links and conflict scope; **not** a substitute for missing source material or a condition measurement. | Reviewer role/qualification, case/source versions, decision date and exact applicable scope; independently accountable qualified review / model-generated answer or anonymous opinion. |
| **J. Existing RAHAL catalog/component structure** | Exact persisted configuration ID, type, slot, instance and transition fields; **not** manufacturer authenticity or physical fitment. | Checked-in schema/code version and selected bike/config/instance/transition identities and as-of; owner-authorized repository record / “matching” text/V9 category or wildcard UNKNOWN (`docs/component-lifecycle.md:5-23`). |
| **K. Historical lifecycle evidence** | Reported install/remove/replace chronology and generation linkage; **not** inherited successor condition or proof that a submitted timestamp is mechanically verified. | Bike/owner epoch, instance/transition/event/artifact ID, effective and recorded date, slot, source and revision; authorized authenticated subject-specific history / old owner private record without access or one shared evidence ID counted twice (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:67-71,114-118`). |
| **L. Controlled adversarial fixtures** | Reproducibility, failure to promote wrong/conflicting/private/duplicated evidence; **not** external fitment truth. | Fixture ID, synthetic configuration/source versions, input claims, expected withholding, reviewer/test revision/date; controlled reviewed cases / passing a happy-path test alone. |

Classes support different **claims**; collecting all twelve names does not itself authenticate their contents or establish one installed component. For any proposed acceptance, identify exactly which claims each artifact addresses and which remain unproven.

## 3. Exact-configuration evidence

Record saved `configuration_id` and its **manufacturer, model, year, engine, variant, market, language/configuration context** separately, alongside manufacturer document coverage for each applicable dimension (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:49-53`; `docs/component-lifecycle.md:5-11`). A verified OEM source may explicitly cover multiple years/variants/markets/engines/languages **only if** its applicability/effectivity says so; retain the source excerpt and a reviewed scope decision per dimension. A language translation may describe the same physical spec if validated as such; it must not silently stand in for a different market part. If a dimension is absent or literally `UNKNOWN`, do not infer another configuration or expand the source's scope. Intake should include bike identity basis (e.g., approved manufacturer identification method), saved-config vs artifact discrepancies and unresolved variants; “model name matches” is insufficient. No actual configuration is accepted by this template.

## 4. Component identity package

**Apply this field set independently to every proposed future family and physical subassembly**, not once per motorcycle: family/type candidate; manufacturer-identified assembly and replaceable part boundary; original/current part numbers and authenticated source revision; slot/side/position; unique instance/generation and before/after link; catalog fitment scope; observed actual item/installation and removal evidence with dates/authority; OEM/aftermarket/unknown/modified status and supporting claim; supersession/cross-reference and effective version; conflicts, unknowns, privacy and reviewer status. Store a *claim* and its proof reference separately from a reported field value. Phase 1 records owner-supplied part number/brand/OEM and install/remove anchors with instance identity; they do not authenticate physical identity (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:5-11,55-65`). No actual family/part/slot is populated here.

## 5. Primary-domain acceptance template

```text
Case ID [blank]                   Exact applicable configuration/version [blank]
Physical assembly/part ID [blank] Component instance/generation + slot [blank]
PROPOSED primary Health domain [blank — exactly one if eligible]
Technical secondary links [blank — explicitly non-scoring; independent part? proof ID]
Mechanical/functional rationale [blank]
Manufacturer/catalog source IDs + revisions/effective dates [blank]
Installation/identity and fitment claim + source IDs [blank]
Conflicting/withheld claims and scope [blank]
Qualified mechanical reviewer role/identity [blank] Review date/decision/scope [blank]
Mapping policy/version [blank]    Privacy/replay permission [blank]
```

Acceptance checks uniqueness **per authenticated physical subject/generation**, not only per textual type key. Two proposed primary domains for the same item require `CONFLICT`, never two contribution edges. Secondary links are explanation only; separately serviceable items need separate source-backed identities, slots and scoped proof. The seven candidate domain labels are defined in the calibration gate, but its illustrative examples are **not installed-part mappings** (`docs/health-v2-calibration-gate.md:39-53`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:13-27,73-77`).

## 6. Ambiguous assembly intake

For **each** case obtain an exact-configuration OEM parts callout/part IDs, service replacement boundary, position, event/inspection subject and a qualified mechanical review of one possible primary domain and non-scoring secondary relationships. A listed function is a *question*, not a mapping. D01 identifies all these as unresolved (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:29-47`).

| Case | Additional evidence needed to decide unit, replaceability, primary vs secondary, independent service |
| --- | --- |
| ABS | Diagram/procedure differentiating controller, hydraulic modulator, sensors/harness; service record identifying replaced unit and whether controller/modulator are separate. |
| Wheel bearing | Front/rear wheel hub vs steering-head callouts and actual position, independent bearing removal/replacement evidence. |
| Cooling fan | Fan/motor/controller/shroud/harness callouts, temperature-control function and which unit can be replaced independently. |
| Regulator/rectifier | Catalog electrical unit vs integrated charging assembly and separate diagnostic/replacement procedure. |
| Alternator/charging system | Stator/rotor/alternator/regulator boundaries, mechanical/electrical interfaces and independently serviceable subparts. |
| Electronic suspension | Damper, actuator, controller and sensor part IDs; whether each is replaceable and which diagnosis concerns which physical part. |
| Combined brake/control | Brake-safety and shared-control functions, separate hydraulic/electronic unit callouts, diagnosed and serviced unit. |
| Integrated control | OEM function and replaceable-unit diagram; determine if one or multiple *physical* units, not domain count from functions. |
| Brake fluid reservoir/master cylinder | Reservoir, hydraulic master, seals and fluid circuit callouts; whether fluid observation and hardware replacement have distinct subjects. |
| Steering electronics | Steering sensor/controller/actuator/steering-bearing distinction, exact physical position and replacement procedure. |
| Fuel delivery/electrical crossover | Pump/injector/sensor/rail/line/harness boundaries and which actual part was diagnosed and independently serviced. |

If a source addresses only a shared assembly, do not claim independently installed components. If two sources disagree, withhold mapping pending §12 rather than prefer the convenient domain.

## 7. OEM, aftermarket, modified and unavailable identity

Record claimed state **OEM, aftermarket, unknown, modified, superseded or discontinued** as distinct claims with part ID, issuer, date and exact fitment. OEM requires authenticated manufacturer part applicability **and** scoped item identity; aftermarket requires a manufacturer/supplier's part identity plus reviewed fitment or independently validated engineering equivalence—an owner `AFTERMARKET` field alone establishes only an assertion. Modification requires before/after configuration, work/inspection source and impact on applicability; superseded/discontinued requires effective official notice, not merely absence in today's catalog. `UNKNOWN` remains unknown. Price, brand reputation, country, class and community opinion prove neither fitment nor quality; no origin-based Health adjustment is implied (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:55-65`; `docs/component-lifecycle.md:9-11`).

## 8. Fitment acceptance

**Evidence roles, not a numeric ladder:** (1) catalog assignment proves a *stored link* for an exact config/type/slot; (2) authenticated OEM part catalog/diagram/service-manual applicability or documented, independently reviewed equivalent supports *design fitment* in its scoped version; (3) part-number/physical identifier matching and authenticated dated installation/inspection or scoped workshop proof connects the *actual bike and generation*; (4) an owner assertion alone is a lead. No single role substitutes for the others. The present API permits an owner to submit even high-sounding `MANUFACTURER_VERIFIED` fitment provenance; a label is not independent verification (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:49-65`).

- **Fitment established (for this review scope only):** authenticated source covers exact configuration, part/assembly/slot and relevant effective time (or documented broader scope); independent subject-specific evidence identifies the actual item/installation or explicitly limits the claim to *design applicability*; qualified reviewer resolves relevant conflicts. A generic design fitment finding must not be presented as proof of installation.
- **Fitment unresolved:** required identity/source/installation scope missing, only owner/workshop association without verified subject, literal `UNKNOWN`, unreviewed cross-reference or inaccessible private proof.
- **Fitment contradicted:** authenticated applicable sources or item/slot/configuration claims conflict materially; retain both and seek qualified adjudication, not automatic newest-source preference.

Verification policy/acceptable independence require D03 review; no production `fitmentStatus` is changed here.

## 9. Generation and lifecycle acceptance

Use a scoped **instance ID and its ordered transitions** rather than assume a generation ordinal; the current schema has no explicit ordinal and replacement uses a new instance with a related predecessor transition (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:7-11,67-71`). Establish installation with identified bike/slot/item, effective date/mileage and authenticated work/inspection; removal with same predecessor identity, scope/date and reason as reported vs verified; successor with a *new* item/identity and its own installation/fitment proof. Shared part identity or repeated SKU does not merge generations. The replacement **event** may relate predecessor removal and successor installation, but a shared artifact/evidence ID does not independently prove both conditions. Retain epoch/actor rights and conflict in dates/anchors; absence of an install date is unknown, not “installed at bike creation.” Do not pass predecessor fitment, wear or verification to successor automatically (`artifacts/api-server/src/routes/components.ts:527-582`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:67-71,114-118`).

## 10. Supersession and equivalence

For an old→new→approved-equivalent chain require **each link**, issuer/manufacturer, old/new part IDs, notice/revision/effective date, exact configuration/slot/market scope, authorized substitution limitations and reviewer resolution of conflicts. Direction matters; a supersession notice for service stock does not prove bidirectional mechanical equivalence, physical installation or equal measured condition. A vendor SKU change, visual similarity or an OEM/aftermarket status field is not a link. Discontinued parts remain historical identities; if the official chain cannot be authenticated, leave equivalence unverified and profile sharing unsupported (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:55-59`; `docs/health-v2-d02-component-profile-input-closure-audit.md:100-125`).

## 11. Domain expert review package

Provide the reviewer: exact saved bike configuration with per-dimension source scope, part/assembly/slot and generation, authenticated parts diagram/catalog/manual/procedure versions, dated installation/removal and replacement chronology, OEM/aftermarket/supersession claims, proposed **one** primary domain and *non-scoring* relationships, alternative interpretations, every conflicting source and provenance/verification status. Use privacy-safe references or authorized access rather than raw prior-owner invoice or unrestricted personal text (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:92-106,114-118`; `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:33-39`).

The accountable reviewer returns conceptual **APPROVE** (specified claim/scope only), **REJECT** (supported counterevidence), **INSUFFICIENT** (missing prerequisites), **CONFLICT** (unresolved relevant claims) or **SCOPE_LIMITED** (only explicitly described configurations/positions/versions). Capture rationale, source versions, exclusions, role/qualification, decision date and reviewer conflict of interest where relevant. These are *intake review states*, not production API codes or mechanical measurements.

## 12. Conflict package

Retain each opposing claim **unaltered** with source issuer, authentication, exact config/part/slot, effective/publication dates, language, evidence access and reviewer notes. Include: parts catalog vs manual, two part numbers in a slot, year/market difference, owner number vs OEM catalog, OEM vs aftermarket, predecessor vs purported successor, workshop vs OEM. Classify whether the records really conflict at identical scopes or refer to different assembly levels/effectivity periods. Do **not** let the most recent or highest-sounding label win by default; an unresolved material discrepancy withholds the dependent fitment/domain/equivalence claim. Later resolution must cite the scoped arbitration and preserve the earlier evidence/version for historical interpretation (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:29-47,79-90`; `docs/health-v2-d03-evidence-verification-closure-audit.md:41-76`).

## 13. UNKNOWN versus affirmative classifications

| Conceptual state | Evidence necessary before that conclusion |
| --- | --- |
| **UNKNOWN** | No defensible authenticated decision on subject/configuration/fitment; record missing dimensions/reasons. Absence of records is not negative applicability. |
| **NOT_APPLICABLE** | Affirmative, versioned source and expert scope showing the identified physical subject/family does not apply to this exact configuration/slot—not “profile missing.” |
| **UNSUPPORTED** | Reviewed identity/applicability may exist, but this part/family lacks an approved D01 map or future evaluator; specify which support is absent. |
| **CONFLICT** | Material scoped claims disagree; retain both and withhold dependent promotion. |
| **UNVERIFIED** | A claim is present, but publisher/actor, item or method has not met D03 verification requirements. |

Current `fitmentStatus` includes reported `NOT_APPLICABLE`/`INCOMPATIBLE` and owner-supplied provenance; these fields **do not automatically produce** these reviewed conclusions (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:61-65,79-90`). D05 must separately define later output eligibility.

## 14. Privacy-safe evidence package

For private owner/workshop/invoice proof, retain only the **minimum authorized claim metadata** needed for this review: opaque source reference, source type, scoped assertion, case/bike/epoch/generation, verification status, version/date and access/replay restrictions. Separate protected original artifact from the review packet; redact direct owner identifiers, contact/payment details, serial or unstructured narratives unless an approved verifier truly needs them. After transfer/redaction, surviving component type/fitment label is not surviving accessible prior-owner proof. A reviewer without lawful access gets `PRIVACY_RESTRICTED`, not recovered bytes or “verified” from an orphaned digest. Define retention/deletion and historical stored-result/replay disposition under D09 and D03; no rule here overrides current transfer/purge behavior (`artifacts/api-server/src/routes/ownership.ts:479-511`; `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:33-51`).

## 15. Source authenticity

Record **claimed vs verified publisher**, title, document ID, revision/edition, publication and effectivity dates, retrieval date, original URL/location, license/access terms, digest *if available*, exact applicability/section/page/callout and language/translation provenance. Authenticate through an authorized publisher channel, controlled archive or independently documented chain of custody as applicable; compare revision and checksum to expected source where possible. A digest establishes byte identity **only** after authentic origin is established, not manufacturer authorship; a URL, screenshot, copied PDF or “official” title alone does not verify truth. Document conflicts and later withdrawn sources rather than delete them from decision history ([D03](health-v2-d03-evidence-verification-closure-audit.md); `docs/health-v2-d01-component-domain-mapping-closure-audit.md:92-106`).

## 16. Evidence versioning

Treat manual/catalog/notice v1 and v2 as separate immutable source versions with publication, applicability and observed retrieval dates. Pin accepted D01 decisions to exact edition, case scope and reviewer decision date; later revision triggers *new* reassessment for affected configurations, not silent retroactive substitution. Preserve historical interpretation subject to lawful deletion; a revoked/expired source may make future support insufficient or old replay unavailable without declaring past physical installation false. Current V9 snapshots are unrelated service proxies, not D01 decision history (`docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:53-76`; `docs/health-v2-d10-compatibility-versioning-closure-audit.md:91-109`).

## 17. Catalog cross-reference package

Before two exact configurations share a **family**, establish reviewed physical unit/function and assembly boundaries across the dimensions and known exceptions. To share a **primary domain map**, independently confirm the same replaceable subject and slot/function; to share a **profile**, D02 separately needs engineering applicability, units/ranges, calibrated behavior and version—D01 mapping alone is insufficient. Document per-pair manufacturer evidence/official cross-reference, effectivity/market/year/variant/engine/language scope, differences and mechanical approval. Common branding, visual appearance, capacity, displacement or country is not engineering interchangeability (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:49-59`; `docs/health-v2-open-decision-closure-readiness.md:11-23`).

## 18. Evidence-item acceptance matrix (unpopulated motorcycles)

“Can establish” means **can support the named scoped claim when authenticated, combined with required independent proof and reviewed**, not that this class automatically establishes it. `Yes*` = only in that combined package; `No` = not alone. This is an intake policy template, not an actual acceptance result.

| Evidence item | What it proves / exact scope | Independent verifier needed? | Manufacturer source needed? | Mechanical review needed? | Version/date required? | Privacy review needed? | Physical identity? | Domain mapping? | Equivalence? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A–C OEM diagram/manual/catalog | Documented design/callout/applicability only, scoped by config/edition | Authenticate issuer | Yes | Yes for ambiguity | Yes | Source license/access | Design only; actual item No | Yes* | No absent E |
| D official specification | Published assembly/spec scope, not installed state | Authenticate issuer | Yes | Yes | Yes | License/access | Design only | Yes* | No alone |
| E supersession/cross-reference | Directional substitution within issuer scope | Authenticate chain | Yes or qualified approved equivalent | Yes | Yes | License/access | No actual item | No alone | Yes* |
| F–G official procedures | Serviceable part/slot and replaceability in covered config | Authenticate issuer | Yes | Yes for integrated cases | Yes | License/access | Design only | Yes* | No alone |
| H authenticated workshop record | Reported work on bike/slot/generation at event time | Yes, D03 claim verifier | For design fitment, yes | Yes where identity disputed | Yes | Yes if personal | Yes* actual item | No alone | No alone |
| I qualified mechanical decision | Reviewed mapping/ambiguity for referenced item/scope | Role/qualification and accountable reviewer | Referenced source package | Yes | Yes | If private packet | Yes* with source | Yes* | Yes* with E |
| J repository structure | Stored configuration/slot/instance/transition | Authenticated owner/scope, not physical verifier | For actual fitment, yes | For D01 decision, yes | Schema/as-of | Epoch access | No alone | No | No |
| K lifecycle artifact | Reported installation/removal/related generation | Yes, if promoting physical claim | For design applicability, yes | If ambiguous | Yes | Yes for private/prior-owner | Yes* | No alone | No |
| L synthetic fixture | Expected rejection/decision behavior for a controlled claim set | Reviewed oracle | Fixture may cite scoped source | For ambiguity oracle, yes | Fixture version | Synthetic data preferred | No real item | No real map | No real equivalence |

The separate **class A–L detail table** in §2 specifies acceptable/unacceptable sources and required identity, date and configuration for every row; neither table is populated with actual motorcycle data.

## 19. D01 eventual closure checklist (not completed)

Each reviewer records `PASS / FAIL / INSUFFICIENT / CONFLICT / NOT_IN_SCOPE` **with case/source/review version**, never a naked boolean. `NOT_IN_SCOPE` needs a reviewed, explicit applicability boundary; it is not a pass for an unknown bike. None is marked complete by this document.

| Acceptance item | Evidence required for PASS |
| --- | --- |
| Exact configuration | All applicable dimensions plus authenticated source effectivity (§3). |
| Actual component identity | Identified installed part/assembly and independent claim verification (§4/§8). |
| Physical slot | Manufacturer/installation position resolved, not default guessed slot (§4). |
| Lifecycle generation | Distinct instance/installation/removal/successor proof (§9). |
| Fitment | Scoped design applicability **and** scoped installed-item claim where asserted (§8). |
| Primary domain | Exactly one mechanically reviewed authoritative map (§5). |
| Ambiguous assembly | Resolved separate vs integrated boundary or explicitly unsupported (§6). |
| OEM/aftermarket/modified | Supported state; `UNKNOWN` explicitly allowed as unresolved, not invented (§7). |
| Supersession/equivalence | Per-link source/effectivity/review **where relied on** (§10). |
| Unknown/not-applicable semantics | Affirmative not-applicable proof; no unknown promotion (§13). |
| Double-count relationships | Secondary links non-scoring and shared proof/part counted once (§5/§9). |
| Ownership/privacy | Lawful access, redaction and no prior-owner proof resurrection (§14). |
| Adversarial fixtures | Relevant cases passed against reviewed expected oracles (§21). |
| Expert signoff | Qualified reviewer signs scoped decisions, conflict disposition and versions (§11/§23). |

An explicitly unsupported item may permit a *scope-limited decision* about a subset only after that scope is approved; it cannot make a universal D01 closure claim (`docs/health-v2-open-decision-closure-readiness.md:11-16`).

## 20. Evidence quality states — conceptual only

| State | Intake meaning; next action |
| --- | --- |
| **PRESENT** | Artifact/claim received, *not* authenticated; check scope/origin. |
| **MISSING** | Required item not provided; withhold dependent claim. |
| **CONFLICTED** | Material opposing claims within overlapping scope; retain both and adjudicate. |
| **INSUFFICIENT_SCOPE** | Source does not cover this part/configuration/slot/time; seek scoped proof. |
| **UNVERIFIED** | Actor/origin/method unconfirmed; do not promote reported status. |
| **PRIVACY_RESTRICTED** | Source cannot lawfully be inspected/replayed by this reviewer; withhold dependent claim. |
| **EXPIRED** | Validity/effectivity or required revalidation lapsed; assess temporal scope, do not silently refresh. |
| **SUPERSEDED** | New edition exists; preserve old decision/source and review affected future scope. |
| **ACCEPTED_FOR_REVIEW** | Minimal, authorized packet is ready for expert examination, no conclusion. |
| **ACCEPTED_FOR_D01** | Qualified reviewer approves **only stated identity/fitment/domain/equivalence claim and applicable scope/version**, with D03/D09 limits; not universal physical truth, condition, wear or Health eligibility. |

These states do not overwrite current `fitmentStatus`/`fitmentProvenance`, which may be owner-supplied (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:61-65`).

## 21. Controlled adversarial intake fixtures — future, unexecuted

Each numbered case is a **synthetic review fixture**, not accepted fitment data or a passed test. For all: preserve both source versions, subject and scope; withhold dependent claim on missing/conflicted/private proof, and never duplicate a physical contribution. Expected dispositions are conceptual, pending approved oracles and implementation.

| # | Intake challenge | Expected review behavior |
| --- | --- | --- |
| 1 | Right-looking part, wrong model year | Insufficient scope; reject year carryover. |
| 2 | Correct model, wrong market | Withhold market fitment. |
| 3 | Same model, wrong engine | Do not infer engine interchangeability. |
| 4 | Another variant's part number | Retain variant conflict. |
| 5 | Translated manual covers different language/config context | Verify translation/effectivity; no language wildcard. |
| 6 | Front part asserted in rear slot | Reject position without source proof. |
| 7 | Duplicate number reused for distinct assemblies | Require callout/assembly identity; no number-only match. |
| 8 | Official old→new supersession notice | Verify direction, date and exact scope; no automatic reverse. |
| 9 | Discontinued number without substitute notice | Preserve old identity; equivalence unknown. |
| 10 | Aftermarket claim without scoped fitment | Withhold interchangeability. |
| 11 | OEM state unknown | Preserve unknown; no origin/quality assumption. |
| 12 | Forged part-number label or copied PDF | Authenticate issuer and item chain before review. |
| 13 | Visually similar component from other model | No physical-identity promotion. |
| 14 | Workshop document belongs to another bike | Block cross-bike attribution. |
| 15 | Predecessor inspection attached to successor | Keep evidence with predecessor generation. |
| 16 | Successor install invoice cited as predecessor condition | Event may link both; no duplicated condition proof. |
| 17 | Install date missing | Generation chronology insufficient; no default date. |
| 18 | Two contradictory installation dates | Retain conflict and withhold affected timeline. |
| 19 | OEM catalog and service manual disagree | Authenticate editions/scope; expert adjudication, no latest-wins. |
| 20 | Workshop record and scoped catalog disagree | Separate actual work claim from design fitment; escalate. |
| 21 | Owner part number disagrees with OEM catalog | Do not let owner assertion override source. |
| 22 | Unclear integrated assembly boundary | Withhold independent subassembly lifecycles. |
| 23 | ABS controller and modulator listed together | Require independent replacement procedure before splitting. |
| 24 | Alternator/regulator combined on one variant | No independent charging part assumption. |
| 25 | One integrated controller serves multiple systems | Require one reviewed primary, secondary links non-scoring. |
| 26 | Transfer-redacted source behind fitment label | Recipient cannot recover prior-owner proof; limit replay. |
| 27 | Invoice contains private owner identifiers | Redact/minimize; restrict raw access. |
| 28 | Manual edition outside part effective interval | Mark expired/insufficient scope; retain historic edition. |
| 29 | Revised OEM manual reverses earlier applicability | Pin old decision; review new scope, never rewrite silently. |
| 30 | Vendor asserts unsupported equivalence | Withhold until official/reviewed evidence. |
| 31 | Same part proposed for two primary domains | Conflict; no two score edges. |
| 32 | Wheel-bearing text could mean steering-head bearing | Require exact callout/slot and subject. |
| 33 | Cooling fan's electrical supply is mistaken for second part | Separate power link from replaceable item proof. |
| 34 | Brake fluid inspection attached to master cylinder | Keep fluid observation distinct from hardware identity. |
| 35 | Owner supplies `MANUFACTURER_VERIFIED` fitment label without manufacturer artifact | Treat as unverified claim, not external attestation. |
| 36 | Two configurations share name and displacement but different parts | Require pairwise engineering cross-reference. |

## 22. Reusable minimum evidence package template

```text
Case ID [blank]; package version/as-of [blank]; intended review scope [blank]
Motorcycle: saved configuration ID + manufacturer/model/year/engine/variant/market/language [blank]
Component family/type [blank]; assembly/part identity [blank]; part number(s) [blank]
Physical position/slot [blank]; instance and generation/lineage [blank]
OEM / aftermarket / unknown / modified state and claim source [blank]
Installation evidence (effective/recorded time, mileage, source, scope) [blank]
Removal / replacement evidence and predecessor/successor links [blank]
Fitment evidence (design applicability vs actual installation distinguished) [blank]
Manufacturer references (publisher/ID/section/revision/effectivity/language/authenticity) [blank]
Supersession/equivalence references, per-link applicability [blank]
Proposed ONE primary domain [blank]; technical secondary non-scoring links [blank]
Conflict set: each claim, source version/scope and withheld conclusion [blank]
Independent verifier/method/status per claim [blank]
Qualified reviewer role [blank]; outcome/reason/scope/date/version [blank]
Evidence versions/retention [blank]; privacy access/owner epoch [blank]
Replay permission and result-only/unavailable implications [blank]
Adversarial fixture IDs/results once actually run [blank]
```

This is a **document template, not a database schema**. Empty fields remain empty; an unsigned packet is not `ACCEPTED_FOR_D01`.

## 23. Acceptance authority by role

**Manufacturer-source custodian/catalog specialist** authenticates OEM publication/effectivity/part applicability; **qualified mechanical/service-domain reviewer** signs replaceable boundary, primary mapping, secondary links and assembly ambiguity; **manufacturer engineering or independently qualified equivalence reviewer** adjudicates supersession/equivalence to its stated scope; **claim-verification lead** approves method/verifier scope with D03; **privacy/security reviewer** authorizes access, minimization, transfer/replay and deletion with D09; **acceptance owner** records whether all necessary signoffs/fixtures have passed. One role cannot waive another's proof: an operator who creates a catalog row cannot verify an installed part, and a mechanical reviewer cannot grant access to prior-owner invoice. No named person or institution, approval delegation or production role is created here (`docs/health-v2-open-decision-closure-readiness.md:11-16,25-30,67-72`).

## 24. D01 closure boundary

D01 concerns **physical identity, exact configuration/slot/generation, scoped fitment/equivalence and reviewed primary-domain vs secondary-relationship attribution**. It does **not** approve D02 wear physics/lifetime curves, D03 verification system, D05 sparse eligibility, D06 telemetry, D07 mileage authority, D08 aggregation/weights, D09 lawful replay or D10 API compatibility. Even a fully accepted D01 case would not assign Health points or claim measured condition (`docs/health-v2-specification.md:42-70,122-144`; `docs/health-v2-open-decision-closure-readiness.md:11-16,18-79`).

## 25. Final D01 closure rule

D01 may become **DECIDED** only when the *reviewed in-scope set* has: (1) defensible physical-identity semantics for every family; (2) acceptable scoped actual fitment proof where an installed item is claimed; (3) ambiguous assemblies resolved or explicitly unsupported; (4) exactly one reviewed primary-domain map per eligible component; (5) versioned, directional equivalence/supersession where relied upon; (6) authentic source/provenance/version; (7) material conflicts adjudicated or withheld; (8) predecessor/successor and shared-event isolation demonstrated; (9) private owner/transfer/deletion rights approved where applicable; (10) relevant adversarial fixtures **actually pass**; (11) qualified catalog/mechanical decisions signed; and (12) no missing fact is promoted into a physical fact. Cases outside approved scope remain unknown/unsupported; a decision about a bounded catalog subset is not universal closure. This document supplies **requirements and blank templates only**, not any of those outcomes (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:175-190`; `docs/health-v2-open-decision-closure-readiness.md:11-16`).

D01 remains OPEN