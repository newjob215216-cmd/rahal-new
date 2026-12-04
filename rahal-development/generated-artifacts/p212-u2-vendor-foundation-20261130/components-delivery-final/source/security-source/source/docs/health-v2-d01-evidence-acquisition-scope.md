# Health V2 — D01 evidence acquisition scope and repository cohort inventory

**Read-only preparation, not evidence acquisition or acceptance.** Inventory means checked-in migrations, fixtures and code, **not** a query of live/deployed catalog rows or proof of manufacturer fitment. Use the existing [D01 audit](health-v2-d01-component-domain-mapping-closure-audit.md), [evidence-intake package](health-v2-d01-evidence-intake-package.md), and [closure readiness register](health-v2-open-decision-closure-readiness.md) for acceptance requirements. The exact seven-dimensional key in this report is `(manufacturer, model, model_year, engine_size, variant, market, language)`; a stored `configuration_id` identifies a repository row, not an authenticated physical specification (`lib/db/migrations/0034_curated_motorcycle_catalog.sql:30-40`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:49-53`). All source targets below are **requests to seek evidence later**, not assertions that documents are available.

## 1. Repository motorcycle configuration inventory

| Checked-in location | Exact configurations represented and origin | Evidentiary/production boundary |
| --- | --- | --- |
| Catalog schema and source metadata | `motorcycle_configurations` stores seven identity fields, normalized key and supported flag; source, configuration-source, specs and image tables store provenance/verification metadata (`lib/db/migrations/0024_catalog_provenance.sql:1-42`; `lib/db/migrations/0034_curated_motorcycle_catalog.sql:30-40`; `lib/db/migrations/0037_expanded_motorcycle_catalog.sql:1-8`). | Empty table definition or `supported` flag is not a manufacturer-authenticated configuration. |
| Migration 0034 curated | **19 base rows** specify all seven values for 2024 with IDs such as `curated-honda-gold-wing-2024`; SQL expands each base `(manufacturer,model,engine,variant,market,language,start_year)` through 2026 with generated `curated-…-<year>` IDs (`lib/db/migrations/0034_curated_motorcycle_catalog.sql:43-72`). | Earlier migration source is internally curated, `IMPORTED`, explicitly not manufacturer verified/exhaustive/regional; empty/unavailable specs/images (`lib/db/migrations/0034_curated_motorcycle_catalog.sql:9-28,112-128`). 0035 then replaces the catalog, so these rows must not be assumed current. |
| Migration 0035 global | **25 base model/year-range records**, all dimensions given per manifest row; `global-<slug>-<year>` exact IDs generated for each year in the specified range. The migration asserts 134 supported rows and 12 manufacturers *at its own completion* (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:38-96,114-157`). | 0035 clears prior configurations/sources and converts existing bikes to legacy identity first; new source is internally curated, `IMPORTED`, explicitly **not manufacturer verified**, with empty/unavailable specs and images (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:1-36,102-112`). This is migration-authored rider-facing catalog population, **not** proven deployed population or OEM truth. |
| Migration 0037 expansion | **27 base model/year-range records** (26 original rows plus an Africa Twin Standard row); `expanded-<manufacturer-model>-<year>-<variant>` IDs generated for every year, with conflict on exact normalized key reusing an existing row ID. The full enumerator contains all seven dimensions, including literal `UNKNOWN` engine for two rows (`lib/db/migrations/0037_expanded_motorcycle_catalog.sql:29-85`). | Additive to earlier migrations; internally curated `IMPORTED` and not manufacturer verified; specs/images inserted as unavailable unless a preexisting row retains metadata (`lib/db/migrations/0037_expanded_motorcycle_catalog.sql:10-27,87-116`). The number of distinct live rows is not derived from simply summing manifest years because duplicate exact keys can resolve to existing IDs. |
| Runtime vPIC importer | Uses externally retrieved NHTSA vPIC make/model/year as an **incomplete baseline**; creates deterministic `vpic-<hash>` IDs. Engine, variant, market and language remain literal `UNKNOWN`, not inferred (`artifacts/api-server/src/lib/vpicCatalogImporter.ts:4-8,29-37,139-164,184-200`). | Import path does not prove that it ran in any environment or that variants/parts/fitment are manufacturer verified. Do not use its UNKNOWN values as a wildcard. |
| Catalog API/admin | Selectors resolve supported exact rows; admin can create configurations with seven fields (`artifacts/api-server/src/routes/motorcycleCatalog.ts:87-142,180-247`; `artifacts/api-server/src/routes/admin.ts:595-627`). | Dynamic or admin-populated **live rows are UNKNOWN from checked-in sources**. No production DB dump or authenticated manufacturer corpus is included. |
| Integration fixture harness | IDs such as `test-catalog-honda-cb-2020` and other test Honda/Yamaha configurations are inserted by a test-only source, often with `UNKNOWN` engine and older normalized-key shapes (`artifacts/api-server/src/test/phase1Harness.ts:16-27,70-98`). | Test-only; explicit source says not manufacturer verified. Fixture DB does not establish deployment contents. |
| Curated/importer tests | Integration tests insert catalog sources, synthetic image/spec data and `vpic-test-2005`/`vpic-test-2024` UNKNOWN configurations, including ambiguity checks; importer unit tests check its UNKNOWN semantics (`artifacts/api-server/src/test/curatedCatalog.integration.test.ts:5-23,25-53,74-110,150-192`; `artifacts/api-server/src/lib/vpicCatalogImporter.test.ts:4-20`). | Test-only values, even if a field reads `MANUFACTURER_VERIFIED`, are not actual authenticated external sources. No sample image or test fixture is D01 fitment proof. |

**How to enumerate exact checked-in identities:** use each migration's base manifest **plus its SQL year expansion and conflict rule**, preserving all seven literal values and the resulting normalized key; do not turn a base row into one configuration, or assume every generated `expanded-` ID survives a key conflict (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:50-96`; `lib/db/migrations/0037_expanded_motorcycle_catalog.sql:37-101`). For example, `global-honda-gold-wing-tour-2024` corresponds **as a migration-generated identity only** to Honda / Gold Wing / 2024 / 1833cc / Tour / GLOBAL / en (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:53,77-96`); `test-catalog-honda-cb-2020` is **test-only**, not a counterpart to that catalog row (`artifacts/api-server/src/test/phase1Harness.ts:16-27`). The complete finite row-generation definitions are cited above; their plausible real-world names are not verified year/market fitment. The checked-in migrations *do* populate an internally curated catalog when run; they do **not** establish manufacturer-verified production catalog population or prove which migrations/imports/admin writes have actually run in a deployed database. No standalone production manufacturer part/spec dataset was found in inspected sources (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36,102-112`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:13-15,49-53`).

## 2. Component type inventory

`component_types` is extensible (`id`, unique `type_key`, `display_name`, active flag), not a closed installed-part taxonomy or enforced primary-domain mapping. `configuration_component_profiles` is structural exact configuration/type/slot assignment; component instances have owner-supplied optional brand/part number/OEM and reported fitment labels (`lib/db/migrations/0057_component_lifecycle.sql:1-12,154-245`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:5-15,55-65`). No checked-in migration seeds manufacturer-backed **production** component types, primary-domain mappings or component profile assignments (`lib/db/migrations/0057_component_lifecycle.sql:1-12,94-110,154-173`; `docs/health-v2-d02-component-profile-input-closure-audit.md:18-22`).

| Checked-in type key / ID | Where created | Classification |
| --- | --- | --- |
| `test.filter` / `component-test-filter`; `test.brake` / `component-test-brake` | Lifecycle integration fixture (`artifacts/api-server/src/test/component-lifecycle.integration.test.ts:56-74`). | Synthetic/test-only. “brake” is a string, not an approved domain or real part. |
| `contract.filter` / `component-contract-type` | Response contract fixture (`artifacts/api-server/src/test/component-response-contract.integration.test.ts:70-88`). | Synthetic/test-only. |
| `test.override.policy` / parameterized fixture type | Override-policy fixture (`artifacts/api-server/src/test/component-override-policy.integration.test.ts:64-99`). | Synthetic/test-only. |
| `privacy.test` / `transfer-privacy-type` | Transfer privacy fixture (`artifacts/api-server/src/test/ownership-transfer-privacy.integration.test.ts:46-63`). | Synthetic/test-only. |

Other request-derived or dynamic type rows may exist in live DB; they are not inventoried here. No checked-in type above has authenticated manufacturer identity, reviewed domain mapping or production-calibrated profile.

## 3. Existing profile and assignment inventory

Profile schema enforces immutable versioned rows and a parameter shape with unit/input/baseline/evidenceRequirements/uncertainty/sourceRefs/overridePolicy, but structural validation is not proof of engineering units or source authenticity (`lib/db/migrations/0057_component_lifecycle.sql:14-110,154-189`; `docs/health-v2-d02-component-profile-input-closure-audit.md:18-22`). The following are the **checked-in populated profile examples**, all in tests; their source refs are `[]` and assignment source is `TEST_FIXTURE`.

| Profile key / version | Type and test source | Source references; applicability/assignment | Real engineering data? D01 use? |
| --- | --- | --- | --- |
| `test.filter.standard` / v1, ID `component-test-profile-v1` | `test.filter`; lifecycle fixture (`artifacts/api-server/src/test/component-lifecycle.integration.test.ts:56-74`). | `sourceRefs: []`; exact test configuration `test-catalog-honda-cb-2020`, slot `oil-filter`. | `grade` is fixture baseline; **test only**, no authenticated engineering, not D01 evidence. |
| `contract.filter.standard` / v1, ID `component-contract-profile` | `contract.filter`; response fixture (`artifacts/api-server/src/test/component-response-contract.integration.test.ts:70-88`). | `sourceRefs: []`; same test configuration, slot `contract-slot`, fixture override. | Contract behavior only; **not D01 evidence**. |
| `test.override.one` and `test.override.two` / v1 each | `test.override.policy`; override fixture (`artifacts/api-server/src/test/component-override-policy.integration.test.ts:55-99`). | `sourceRefs: []`; same test config with `one-slot`, `two-slot`, `layer-slot` assignments (shared layer uses a test override). | Override-policy exercises, **test only**. |
| `privacy.test.standard` / v1, ID `transfer-privacy-profile` | `privacy.test`; transfer fixture (`artifacts/api-server/src/test/ownership-transfer-privacy.integration.test.ts:46-63`). | `sourceRefs: []`; same test config, `privacy-slot`, private test reason. | Privacy redaction exercise, **test only**. |

There **are** exact configuration/type/slot assignments in test fixtures; there is **no checked-in production profile/assignment seed**, no authenticated manufacturer source reference for these fixture profiles, and no component wear evaluator (`docs/health-v2-d02-component-profile-input-closure-audit.md:7-22,40-58`; `docs/component-lifecycle.md:5-11`). No profile here can select a D01 real-world cohort or establish installed-part fitment.

## 4. Proposed bounded external-acquisition cohort

**Cohort entries: NONE (unpopulated).** Checked-in catalog rows include plausible named motorcycles and seven-field IDs, but sources explicitly disclaim manufacturer verification and regional exhaustiveness; tests are synthetic, importer has unresolved dimensions, and production/manufacturer-backed component assignments are absent (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36,50-96`; `lib/db/migrations/0037_expanded_motorcycle_catalog.sql:10-27`; `artifacts/api-server/src/lib/vpicCatalogImporter.ts:4-8,29-37`; §3). This audit cannot establish which real exact configurations have collectible licensed OEM part/service documentation or installed examples. Selecting specific brands/models now would invent documentation availability.

**Selection rule for a later collection owner:** choose a deliberately bounded set of **exact** seven-dimensional identities only after independently confirming their manufacturer applicability, lawful access to scoped parts diagram/catalog/service procedures and feasible qualified mechanical review. Preserve the reviewed source's effective configuration ranges and a reason for each inclusion/exclusion; include a manageable set of ambiguities only if their documents can answer assembly boundaries. Test-only IDs and unresolved vPIC UNKNOWN tuples may serve synthetic checks, **never** substitute for real cohort members. This is an evidence-acquisition *gate*, not a ranking or populated cohort (`docs/health-v2-open-decision-closure-readiness.md:11-16`; `docs/health-v2-d01-evidence-intake-package.md:30-36,157-174`).

## 5. Candidate component family scope

For any future accepted exact configuration, request candidate **physical-item** evidence in brakes, tires/wheels, battery/electrical, chain/final drive, engine/drivetrain, suspension/steering, and fluids **where the claim concerns a distinct physical fluid or hardware assembly**. These names describe an intake search space, not a domain assignment, installed item list, profile or claim that every configuration has each part. For integrated brakes/charging/final drive/fluids, ask first whether there is a separately serviceable unit and slot; mark absence/unknown without assuming `NOT_APPLICABLE` (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:17-27,29-47,79-90`). No profile is created or accepted here.

## 6. Required document types per future cohort item

For each **future** `(exact configuration, candidate physical assembly, position)` case, seek a scoped manufacturer **parts diagram and catalog** for item/part callout; **service manual and official specification** for functional/replacement boundary; **installation/removal and replacement procedures** for serviceability; **official supersession/cross-reference** when part changes or claimed interchangeability matter; and **authenticated, consented qualified workshop installation/inspection records** where an actual bike/generation claim is made. Obtain independent **mechanical/catalog reviewer signoff** of physical boundary and one proposed primary domain. Log explicit `NOT_ACQUIRED` for each missing source rather than imply availability. Procedures prove design/possible work, not that work happened; workshop paperwork cannot alone prove manufacturer fitment (`docs/health-v2-d01-evidence-intake-package.md:15-29,84-101,157-174`).

## 7. Exact source targets

With the cohort empty, there is no valid model-specific publication title/URL to name. **Future case source-target template:** official OEM parts catalog edition and exact figure/callout for model/engine/variant/market/year; matching OEM service manual section; official technical/assembly specifications and service bulletins; manufacturer supersession notice by old/new part; authorized-service procedure; separately authenticated workshop record for a particular installed item. Record publisher, document identifier/revision/effective scope and lawful retrieval channel before treating a candidate as a source (`docs/health-v2-d01-evidence-intake-package.md:15-29,126-140`). Blogs, forums, marketplace listings, social media and arbitrary scraped catalogs are **not manufacturer evidence**. Third-party material can be logged separately only as corroboration/leads and cannot authenticate an OEM claim. No external document has been collected or cited as authenticated in this task.

## 8. Configuration coverage matrix

**No real cohort configuration has been selected**, so this is an unpopulated acquisition matrix, not a row about a hypothetical motorcycle. The checked-in exact manifest row *shape* is known (§1), but no source-verified brake/tire/drive/electrical/suspension setup can be filled from it. All setup fields below are deliberately UNKNOWN; even `GLOBAL` in an internally curated catalog is not independently proven regional scope.

| Configuration | Year | Engine | Variant | Market | Language | Brake setup | Tire setup | Drivetrain setup | Battery/electrical setup | Suspension setup | Evidence required | Evidence available | Evidence missing | Expert review required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **No cohort entry selected** | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | Per-case OEM A–G + scoped install H and review I (§6) | **None acquired for this task** | Authenticated exact applicability, physical item/slot, installed generation, issuer/rights | Qualified catalog/mechanical review **not performed** |

When a source is later found, add separate **design fitment** and **actual installation** claim columns (§15); do not convert an internally curated key to a manufacturer's configuration record without authentication (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36`; `docs/health-v2-d01-evidence-intake-package.md:75-83`).

## 9. Ambiguous assembly targets

Without a selected configuration and its OEM diagrams, **presence and applicability are UNKNOWN** for every case. For any later cohort item that *does* contain one, mark **REQUIRES SOURCE REVIEW** of part callouts/replacement procedure **and REQUIRES MECHANICAL REVIEW** of primary-vs-secondary/non-scoring relationship; this is not a final mapping. Targets: ABS; charging/regulator/alternator; cooling/fan; electronic suspension; combined or integrated control; brake hydraulic/master-cylinder/reservoir vs fluid; steering electronics; fuel/electrical crossover. Wheel vs steering bearing similarly requires exact slot. These are unresolved examples, not evidence that every bike has each assembly (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:29-47`; `docs/health-v2-d01-evidence-intake-package.md:55-73`).

## 10. Deterministic conceptual D01 case IDs

**Format only:** `D01-EVID-<CANONICAL-CONFIG-REF>-<ASSEMBLY-AND-SLOT-REF>-<SEQUENCE>`. Use the exact seven-field normalized configuration key or an immutable, source-linked case reference (not an arbitrary display model); canonicalize separators/escaping, retain the original full key in the packet, and assign a stable local sequence for distinct cases at the same config/assembly/slot. Pin source/document versions **in the package**, not by mutating its case ID. Because no cohort is selected, **no case IDs are instantiated here**. These are document-intake identifiers, not DB IDs, component instance IDs, production catalog records or proof of part fitment (`docs/health-v2-d01-evidence-intake-package.md:236-254`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:49-53`).

## 11. Evidence status

Apply conceptual planning states **per case and per source/claim**, not as an automatic linear promotion pipeline: `NOT_ACQUIRED` (no item), `SOURCE_CANDIDATE` (a lead only), `REQUIRES_AUTHENTICATION` (publisher/chain pending), `REQUIRES_SCOPE_CHECK` (exact config/effectivity pending), `REQUIRES_INSTALLATION_PROOF` (design fitment only), `REQUIRES_EXPERT_REVIEW` (authenticated scoped packet not adjudicated), `READY_FOR_D01_REVIEW` (authorized complete packet, *not* accepted). For the **unpopulated cohort** the external evidence inventory is `NOT_ACQUIRED`; no case is `READY_FOR_D01_REVIEW` or `ACCEPTED_FOR_D01`. Later review states are defined separately in the [intake package](health-v2-d01-evidence-intake-package.md) and require actual evidence and signoff (`docs/health-v2-d01-evidence-intake-package.md:179-190,258-272`).

## 12. Source authentication plan

| Source type sought later | Authenticate and capture before relying on it |
| --- | --- |
| OEM parts diagram/catalog | Publisher-controlled issue or licensed archive, edition/figure/callout, part identifiers, publication/effective dates, complete year/engine/variant/market/language scope, retrieval URL/rights; compare digest only after origin verified. |
| OEM service manual/specification/procedure | Publisher/authorized archive, manual section/revision, date/effectivity, scoped serviceable assembly, language/translation basis, license and stable archive reference. |
| OEM supersession/bulletin | Issuer, signed/authorized publication chain, old/new part IDs, directional/effective dates and exceptions by exact configuration/position, archive/digest and rights. |
| Authorized service/workshop record | Provider/issuer authenticity, bike/item/slot/generation, work/inspection date, procedure/verifier role and scoped claims; consent and protected original; invoice/QR/OCR alone is not independent attestation. |
| Expert assessment | Qualified accountable role, actual source packet IDs/revisions, dated case-limited decision/rationale/conflicts and privacy permissions; an expert cannot authenticate an absent OEM publication by intuition. |

Record **claimed vs authenticated** publisher, title/ID/revision, date/effectivity, retrieval date/location, language, scope, access/license and optional checksum for each; this is a plan, **not performed authentication** (`docs/health-v2-d01-evidence-intake-package.md:126-140,260-266`).

## 13. Manufacturer versus other provenance

| Label in future intake | Possible support; never infer |
| --- | --- |
| **MANUFACTURER SOURCE** | Authenticated OEM design/fitment/supersession **within published scope**; not proof of installation. |
| **AUTHORIZED SERVICE SOURCE** | Authenticated official procedure or authorized work claim at defined item/time; not universal OEM interchangeability or all parts' condition. |
| **QUALIFIED EXPERT SOURCE** | Reviewed assembly boundary and primary-domain reasoning referencing a scoped packet; not a substitute for missing manufacturer/physical source. |
| **WORKSHOP SOURCE** | Potential dated bike/item installation or inspection after D03 verification; association or invoice alone is not source authenticity. |
| **THIRD-PARTY CORROBORATION** | Leads, independent cross-check within its credentials/rights; never promoted to manufacturer statement. |
| **OWNER-REPORTED** | Locates a possible bike/part/work event to verify; not independently established fitment or measured condition. |

Repository `MANUFACTURER_VERIFIED`/`WORKSHOP_VERIFIED` labels can be owner submitted and do not authenticate the indicated institution (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:61-65`; `docs/health-v2-repository-authority-evidence-inventory.md:5-17`).

## 14. Actual installation evidence, by candidate family

**Common prerequisites for all families:** authenticated bike identity/configuration and access rights; exact physical item and part number or defensibly scoped identity; position/slot; distinct lifecycle instance/generation; installation time and mileage (or explicit missing/uncertain coordinate); dated service/inspection method; verifier identity/scope under D03. Part number typed by owner is not independent proof (`docs/health-v2-d01-evidence-intake-package.md:37-48,84-101`). Family-specific *targets*, only where the assembly exists:

| Candidate family | Additional subject/position proof to seek |
| --- | --- |
| Brakes | Wheel/axle and pad/disc/caliper/ABS/hydraulic unit callout; whether service changed one assembly or several. |
| Tires/wheels | Front/rear wheel or bearing vs steering-head identity; installed tire/rim/bearing marked position. |
| Battery/electrical | Battery vs rectifier/stator/charging controller; distinct unit ID and service subject. |
| Chain/final drive | Chain/belt/sprocket/shaft subpart and position; bundled service ≠ identical component generations. |
| Engine/drivetrain | Actual engine/clutch/gearbox/cooling/fuel unit and function-specific service/replacement scope. |
| Suspension/steering | Fork/damper/sensor/controller/steering unit position and separable replacement evidence. |
| Fluids/physical assembly | Circuit, fluid vs reservoir/master-cylinder hardware and actual fill/part change date; a fluid sample is not proof of installed hydraulic hardware. |

Do not infer any of these are installed merely because a candidate family appears in a conceptual seven-domain ontology (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:92-106`).

## 15. Design fitment versus actual installation

For every *future* case maintain **two independent columns**:

| Case (none selected) | DESIGN FITMENT | ACTUAL INSTALLATION |
| --- | --- | --- |
| `case ID — unassigned` | `NOT_ACQUIRED`: authenticated OEM applicability or reviewed equivalent to exact configuration/part/slot/effective date is needed. | `NOT_ACQUIRED`: authenticated bike/item/slot/generation-specific work or inspection proof is needed. |

OEM catalog listing does not prove that the part is on the particular bike; an invoice showing a claimed installation does not establish manufacturer-approved fitment. Reviewer may accept a scoped **design-only** conclusion while withholding installed-identity claim; do not silently merge columns (`docs/health-v2-d01-evidence-intake-package.md:75-83`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:92-106`).

## 16. Primary-domain review

For **every eventual case:** `PRIMARY DOMAIN = UNDECIDED`; `SECONDARY RELATIONSHIPS (NON-SCORING) = blank`. Populate neither by regex service name, motorcycle class, visually similar part or conceptual calibration example. Qualified mechanical reviewer later needs authenticated assembly/replacement boundary, exact slot/generation, affected system, conflicting claims and rationale to propose exactly one primary domain and distinguish non-scoring technical links. One integrated unit must not appear in multiple scoring domains; an independently serviceable subpart needs its own identity/proof (`docs/health-v2-d01-component-domain-mapping-closure-audit.md:13-27,73-77,108-112`; `docs/health-v2-d01-evidence-intake-package.md:50-54`).

## 17. Supersession/equivalence acquisition targets

**No specific configuration selected for targeted collection.** When a cohort is later justified, search **only for the identified part/assembly with a claimed revision, replacement, discontinued item or cross-configuration sharing proposal**: old ID, proposed new ID, OEM/qualified issuer's directional notice, effective date/revision, market/variant/year/engine/slot exceptions and installation/service relevance. If none is claimed, record “not relied upon,” not an invented equivalence; if claimed but unavailable, leave it unresolved. Common SKU, branding or database key is not official cross-reference (`docs/health-v2-d01-evidence-intake-package.md:102-109,142-150`; `docs/health-v2-d01-component-domain-mapping-closure-audit.md:55-59`).

## 18. Privacy-sensitive planned evidence

Potential workshop work orders and invoices can include owner identity, workshop employee identity, address, phone, invoice/payment detail, serial and bike identity; ride/installation context may reveal location/time. **No such evidence is collected in this task.** Future collection needs authorized purpose and consent/legal basis; minimum source/claim/verification metadata for reviewer; protected original with scoped access, removal of unrelated PII/payment/location, and separate transfer/retention/replay/erasure decision. A surviving fitment label after transfer is not lawful access to prior-owner invoice; absent access means `PRIVACY_RESTRICTED`, not an authenticated fact (`docs/health-v2-d01-evidence-intake-package.md:119-125`; `docs/health-v2-d09-manifest-privacy-replay-closure-audit.md:33-51`).

## 19. Evidence gap matrix

There are **no cohort items** to evaluate individually. This matrix represents the **unfilled case template and repo-wide status**, not a claim about a selected model:

| Cohort item | Known from repository | Known only structurally | Needs manufacturer source | Needs installation proof | Needs mechanical review | Needs D03 verification | Needs D09 privacy review | Unknown |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **None selected** | Migration-authored exact row-generation rules and test fixture type/profile keys (§§1–3) | Configuration/type/slot/instance/transition fields, not authenticated physical identities (`docs/component-lifecycle.md:5-23`) | Yes for any future actual config/part fitment, part boundaries and scope | Yes for any claim of installed item/generation | Yes for assembly/one primary domain | Yes for publisher and bike-specific claims | Yes when private owner/workshop proof used; access/replay design separately | Actual eligible configuration, available licensed OEM documentation, installed parts, chosen assembly/slot, field records, domain mapping |

Do not mark “evidence available” because a source ID, data-shape schema, repository URL or test record exists (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36`; `docs/health-v2-d01-evidence-intake-package.md:15-29`).

## 20. D01 closure readiness by prospective case

| Case population | Readiness state | Reason |
| --- | --- | --- |
| No selected cohort/case | **NOT_READY** | No authenticated exact configuration/collectible source/installed subject packet chosen. |
| Future exact identity with authenticated accessible source targets, before collecting/validating all required artifacts | **EVIDENCE_COLLECTION_READY** *only after that prerequisite is evidenced* | This is permission to assemble a packet, not fitment acceptance. |
| Future complete, authenticated, scoped, privacy-authorized packet with conflicts disclosed | **EXPERT_REVIEW_READY** *only after D03/D09 and source checks* | Still not a D01-approved mapping. |

Neither latter state is currently assigned to an actual cohort entry; no case is closed or `ACCEPTED_FOR_D01` (`docs/health-v2-d01-evidence-intake-package.md:157-174,179-190,268-272`).

## 21. Adversarial acquisition fixtures — future planning only

These **30 unexecuted** cases test source selection and packet completeness, not mechanical outcomes. Their expected action is to withhold or seek the specified proof until authenticated review; they do not assert the named bike or part exists in the cohort.

| # | Case | Acquisition response |
| --- | --- | --- |
| 1 | Right model, wrong year | Seek year/effectivity source; do not reuse. |
| 2 | Source covers wrong market | Require reviewed applicable market or retain UNKNOWN. |
| 3 | Same model, wrong engine | Request engine-specific callout. |
| 4 | Wrong variant | Require variant/effectivity proof. |
| 5 | Duplicate part number across catalog contexts | Capture callout/assembly/context, not number alone. |
| 6 | Different assembly uses same number | Require distinct physical function and replacement scope. |
| 7 | Old part marked superseded | Obtain original directional official notice. |
| 8 | Discontinued part, no replacement citation | Preserve historic identity; no inferred equivalent. |
| 9 | Aftermarket part listed as compatible by seller | Seek qualified fitment/equivalence; seller listing is lead only. |
| 10 | OEM status unknown | Record UNKNOWN; no brand/country inference. |
| 11 | Forged official catalog page | Verify publisher/channel/edition/chain. |
| 12 | Copied PDF with altered callout | Compare authentic revision and digest after origin validation. |
| 13 | Correct item, wrong slot | Seek position-specific diagram and installation evidence. |
| 14 | Work order belongs to another bike | Do not attribute; verify bike/owner scope. |
| 15 | Predecessor proof cited for successor | Separate generation IDs and packet sources. |
| 16 | Missing installation date | Record unknown anchor, no default generation start. |
| 17 | Missing installation mileage | Record missing coordinate; do not assume odometer at creation. |
| 18 | Two OEM sources conflict | Preserve both versions/scope for expert arbitration. |
| 19 | Workshop work conflicts with OEM catalog | Separate performed work from approved design fitment. |
| 20 | Only owner assertion exists | Keep lead; require independent claim proof. |
| 21 | Private invoice needed for subject proof | Minimize and authorize access first; no public copy. |
| 22 | Prior-owner evidence redacted on transfer | Mark unavailable; do not recreate from label. |
| 23 | ABS controller/modulator ambiguous | Seek exact parts/procedure and separability review. |
| 24 | Charging assembly ambiguous | Seek stator/regulator/alternator unit IDs and replacement scope. |
| 25 | Cooling fan vs controller ambiguity | Seek exact OEM callout/function and replaceability. |
| 26 | Electronic damper/controller ambiguity | Seek separate part/service evidence. |
| 27 | Combined brake/electronic control | Require integrated boundary and non-scoring link review. |
| 28 | One physical part proposed in two domains | Require one mechanically reviewed primary, no second contribution. |
| 29 | Visually similar part from another manufacturer/model | Obtain authenticated exact applicability, not image match. |
| 30 | Same display model name, different exact config | Keep all seven fields and source effectivity separate. |

## 22. Dependency-aware collection order, not brand ranking

1. Authenticate exact configuration and seven-field applicability.
2. Establish candidate assembly boundary/replaceability from OEM callouts.
3. Collect manufacturer design-fitment scope/version.
4. Obtain consented, verified actual bike/part/slot installation proof where claiming an installed generation.
5. Resolve install/remove/successor lineage without transferring proof.
6. Acquire official supersession/equivalence **if relied upon**.
7. Submit scoped **undecided** primary-domain and blank secondary links for mechanical review.
8. Obtain accountable catalog/mechanical/D03/D09 signoffs as applicable.
9. Execute adversarial fixture set against reviewed oracles; record failures.
10. Only then submit a bounded D01 acceptance package for decision.

These dependencies do not rank motorcycles or authorize implementation (`docs/health-v2-d01-evidence-intake-package.md:157-174,258-272`).

## 23. External collection boundary

The external collection itself must occur **outside this repository-only audit** under an authenticated source chain, retained revision/effective scope, lawful retrieval/license, provenance and qualified reviewer access, with privacy minimization for real service records. Before selecting a bounded cohort, independently confirm OEM publication coverage for the *exact* config, the assembly/slot question it can answer and authorization to store/use references. Repository migration rows may suggest **search leads**, not manufacturer evidence or real installed part proof. This task did not download, query, authenticate or process external source material or private rider data (`docs/health-v2-open-decision-closure-readiness.md:11-16`; `docs/health-v2-d01-evidence-intake-package.md:15-29,119-140`).

## 24. Future D01 closure package output

Only a later, actually completed case may be submitted with: authenticated seven-dimensional configuration and source effective range; part/assembly identity, actual slot and generation; independently distinguished **design fitment** and **actual installation** with verifier/method and date/mileage; applicable directional supersession evidence; exactly one proposed primary domain plus non-scoring secondary relationships; full conflicting claims/disposition; publisher/document IDs, authentic revisions/rights; qualified reviewer role/rationale/date/scope; lawful owner epoch/private-artifact/replay boundary; and results of **executed** relevant adversarial fixtures. The [intake package](health-v2-d01-evidence-intake-package.md) remains the detailed acceptance checklist. A blank template or completed migration cannot substitute for these artifacts (`docs/health-v2-d01-evidence-intake-package.md:236-272`).

## 25. Final rule

No D01 evidence is accepted by this task.

D01 remains OPEN.

Repository inventory is not manufacturer evidence.

Test fixture data is not production catalog truth.

No component domain mapping is approved by this task.

D01 remains OPEN