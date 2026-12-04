# Health V2 — D01 external manufacturer source discovery

**Discovery ledger only; checked 28 September 2026.** This bounded public-web search does not authenticate publications, accept fitment, inspect private service records, or select a final D01 cohort. The repository [acquisition inventory](health-v2-d01-evidence-acquisition-scope.md) explains why migration-authored identities are **search targets**, not manufacturer truth; the [D01 intake package](health-v2-d01-evidence-intake-package.md) governs later authentication and review. URLs below are pointers, not reproduced manuals. `UNKNOWN` means the inspected public page did not establish the field, **not** that the field does not exist. This is not an exhaustive search of all generated catalog rows.

## 1. Source discovery rule and method

Search was restricted to plausible publisher-controlled motorcycle manufacturer sites for official specifications, diagrams/catalogs, owner/service publications, procedures, bulletins and supersession. Results were opened where noted, not merely accepted from search snippets. Search terms combined the exact catalog year/model/engine/variant with parts, service, specifications and targeted assembly terms; direct manufacturer pages and their linked figures were inspected. Search engines cannot prove completeness, publisher chain, document integrity or legal rights. Blogs, forums, marketplaces, mirrors, scraped catalogs, AI summaries and third-party inventories were **not** treated as OEM sources. No PDFs were copied into the repository.

## 2. Exact checked-in search targets (not an accepted cohort)

Four bounded, differently named **2024** identities were sampled from the 0035 migration manifest and generated ID rule (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:53-59,77-96`). These values are *repository values*, not verified OEM configurations.

| Target / conceptual search case | Manufacturer / model / year / engine / variant / market / language from migration | Scope caveat |
| --- | --- | --- |
| T-GW / `global-honda-gold-wing-tour-2024` | Honda / Gold Wing / 2024 / 1833cc / Tour / `GLOBAL` / `en` | A regional GL1800R publication does not by itself prove `GLOBAL`. |
| T-AT / `global-honda-africa-twin-2024` | Honda / Africa Twin / 2024 / 1084cc / Standard / `GLOBAL` / `en` | “Africa Twin” in a US source needs review against “Standard” and market scope. |
| T-MT / `global-yamaha-mt-07-2024` | Yamaha / MT-07 / 2024 / 689cc / Standard / `GLOBAL` / `en` | US specs cannot silently become global fitment. |
| T-N5 / `global-kawasaki-ninja-500-2024` | Kawasaki / Ninja 500 / 2024 / 451cc / Standard / `GLOBAL` / `en` | A US-site model-code page must be mapped to the seven-field target before reuse. |

No other year or configuration was substituted when a result was unavailable. `GLOBAL` is the internal manifest's literal value; it is **not** proof of all markets.

## 3. Source-target search by configuration

Codes: **A** diagram, **B** parts catalog, **C** service manual, **D** official specification, **E** install/remove procedure, **F** replacement procedure, **G** official supersession/cross-reference, **H** bulletin/technical notice. `CANDIDATE` points to a ledger row; `NO_SOURCE_FOUND_IN_DISCOVERY` means this limited public search found no *scoped* publication of that class, not that none exists. Owner's manuals and purchase listings are recorded separately; they do not equal an inspected service manual.

| Target | A | B | C | D | E | F | G | H |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-GW | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | CANDIDATE G1 | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY |
| T-AT | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | CANDIDATE A1 | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY |
| T-MT | NO_SOURCE_FOUND_IN_DISCOVERY | Portal lead Y2, no model-specific catalog page inspected | NO_SOURCE_FOUND_IN_DISCOVERY | CANDIDATE Y1 | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY |
| T-N5 | CANDIDATES K2, K3 | CANDIDATE K1 | Manual **listing** K4; contents not inspected | CANDIDATE K5 | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY | NO_SOURCE_FOUND_IN_DISCOVERY |

Other official material: G2 and A3 are **owner's** manuals with family/trim questions; A2 is a Canadian **accessory** installation directory, not a verified Standard-bike component replacement procedure. K5 is a press release, not a service bulletin. No official supersession chain, scoped service bulletin or complete component-specific replacement procedure was found **in this pass**. “No source found” never authorizes substituting another year/model or a third-party parts listing.

## 4. Exact scope matching

Only the fields **stated by the source** count. G1 explicitly titles 2024 Gold Wing Tour, identifies model `GL1800R`, 1833cc and manual transmission; it discusses EPA/CARB, not a documented all-market applicability. G2 titles “2024 Gold Wing,” but the owner's-manual family labels are not independently reconciled to `GL1800R` or the repository's Tour variant. A1's February 2024 US Honda release distinguishes four Africa Twin variants and prints 1,084cc plus a US EPA/California caveat; its “Africa Twin” column may be relevant to Standard, but translation to the migration's `Standard / GLOBAL` is **unreviewed**. A3's 2024 Africa Twin owner's manual mentions `CRF1100D` as USA-only and multiple CRF1100 labels, also without that mapping. Y1 is a Yamaha Motorsports **USA** “2024 MT-07” page with 689cc; its market cannot be broadened to `GLOBAL`. K1–K3 identify “2024 Ninja 500” and site model code `ex500grfal`; K5's 2024 US press release prints 451cc and separates Ninja 500 from ABS/SE variants, but does not equate the site's model code with the migration's `Standard / GLOBAL`. The **exact seven-dimensional match is unproven for all four targets**. See linked sources in §15; a page label does not establish a particular installed part.

## 5. Source classification

Each **ledger row** in §15 has exactly one status: `OFFICIAL_CANDIDATE` (publisher-site lead, still not authenticated), `AUTHORIZED_SERVICE_CANDIDATE`, `THIRD_PARTY_LEAD`, `UNVERIFIED_COPY`, `OUT_OF_SCOPE`, or `NO_SOURCE_FOUND`. A search failure is tracked by document class in §3, not invented as a document with a URL. No third-party page, PDF mirror or service-manual retail copy was admitted as manufacturer evidence; none is needed to fill a missing OEM cell. `OFFICIAL_CANDIDATE` means discovered **on an apparent publisher site**, not that the document's origin, integrity and scope have passed D03.

## 6. Authentication status

**Every ledger row: `AUTHENTICATION = NOT_PERFORMED`.** Browsing manufacturer-branded URLs and PDF covers is not an independent issuer/edition/chain-of-custody check. All G, A, Y and K ledger records require publisher-origin and revision validation by a qualified catalog custodian; any protected service content needs lawful access. No repository-verified independent chain for these exact external documents was identified. No row is `AUTHENTICATED` or `ACCEPTED_FOR_D01`.

## 7. Potential claim type and fitment scope

G1, A1, Y1 and K5 could **potentially** support *configuration applicability* and broad published technical specifications in their stated regional/version scopes, **not** installed-part identity or measured condition. G2 and A3 could support owner-level inspection/maintenance descriptions for their stated model families, but not an official parts callout without further review. K1–K3 could potentially support diagram-level *assembly boundary* and design part context for a verified model-code/market; the fetched K2 HTML listed a front-brake diagram, while its part table was empty in extracted text—do not claim a verified part number. K4 proves only that a manual is **listed** for purchase; the manual's serviceability instructions were not inspected. A2's accessory instructions do not establish brake/engine replacement boundaries. No generic document here supports `ACTUAL_INSTALLATION`, an old→new supersession, approved equivalence or a primary Health domain.

## 8. Component search targets and source-only observations

`FOUND` below means a **named section/spec/figure is visible in the inspected candidate source**, **not** that the assembly is verified for all markets, separately replaceable or installed on any bike. `UNKNOWN` means not established by these inspected pages; no `NOT_FOUND` conclusion is justified. K1 index enumerates sections, which is weaker than inspecting each drawing. Sources: [G1](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800R&year=2024), [A1](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406e153-2024-honda-africa-twin-specifications), [Y1](https://www.yamahamotorsports.com/models/24-mt-07/specs), [K1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal).

| Candidate assembly/position | T-GW G1 | T-AT A1 | T-MT Y1 | T-N5 K1 index / K2–K3 |
| --- | --- | --- | --- | --- |
| Front brake | FOUND (spec) | FOUND (spec) | FOUND (spec) | FOUND (diagram K2) |
| Rear brake | FOUND (spec) | FOUND (spec) | FOUND (spec) | FOUND (index) |
| ABS | UNKNOWN (G2 describes Combined ABS for a model family, variant match unresolved) | FOUND (spec) | FOUND (spec) | UNKNOWN (K4 lists ABS manual, not the K1 bike) |
| Hydraulic/brake control | UNKNOWN | FOUND (hydraulic caliper spec, not independent controller) | FOUND (hydraulic disc spec, not independent controller) | FOUND (front master cylinder diagram K3, separate control boundary unknown) |
| Front tire / wheel | FOUND (tire spec; wheel boundary UNKNOWN) | FOUND (tire spec; wheel boundary UNKNOWN) | FOUND (tire spec; wheel boundary UNKNOWN) | FOUND (index labels both) |
| Rear tire / wheel | FOUND (tire spec; wheel boundary UNKNOWN) | FOUND (tire spec; wheel boundary UNKNOWN) | FOUND (tire spec; wheel boundary UNKNOWN) | FOUND (index labels both) |
| Wheel bearing | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN (not verified from wheel figure) |
| Battery | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| Charging system | UNKNOWN | UNKNOWN | UNKNOWN | FOUND (index “Generator,” actual system boundary UNKNOWN) |
| Regulator/rectifier | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| Alternator/stator | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN (generator label is not a stator identity) |
| Chain/belt/final drive | FOUND (shaft final drive spec) | FOUND (chain spec) | FOUND (chain spec) | FOUND (index “Rear Wheel/Chain”) |
| Sprockets | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| Engine | FOUND (spec) | FOUND (spec) | FOUND (spec) | FOUND (index engine subassembly labels; engine size unverified) |
| Clutch | UNKNOWN | FOUND (spec) | FOUND (spec) | FOUND (index) |
| Gearbox/transmission | FOUND (transmission spec) | FOUND (spec) | FOUND (spec) | FOUND (index) |
| Cooling fan | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| Cooling system | UNKNOWN (liquid-cooled engine spec only) | UNKNOWN (liquid-cooled engine spec only) | UNKNOWN (liquid-cooled engine spec only) | FOUND (index radiator/water pump; system boundary UNKNOWN) |
| Suspension | FOUND (spec) | FOUND (spec) | FOUND (spec) | FOUND (index) |
| Steering | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN (index has handlebar, not a verified steering-system boundary) |
| Relevant fluid circuits | UNKNOWN (spec mentions fluids, no circuit proof) | UNKNOWN | UNKNOWN | FOUND (index “Brake Piping”/oil pump; exact fluid condition UNKNOWN) |

The K1 index also labels fuel pump/injection, but says nothing by itself about electrical crossover. No `NOT_FOUND` here means absence of a part.

## 9. Ambiguous assemblies flagged

G2 describes **Combined ABS** at owner-manual level for its Gold Wing family; whether it applies to G1's GL1800R and how its controller, hydraulic unit and fluid reservoir separate is `UNKNOWN — REQUIRES_MECHANICAL_REVIEW` after scoped source review. A1's ABS/brake and optional electronic suspension columns differ by Africa Twin variant; transfer of ES details to Standard is prohibited. A3 mentions ABS, but its manual's CRF1100 labels also need reconciliation. K5 describes ABS as available on some variants, not proof the K1 page has an ABS unit. K1 distinguishes “Front Brake” and “Front Master Cylinder” figures but gives no adjudicated hydraulic/electronic split. K1's “Generator,” “Radiator” and “Fuel Injection” labels are leads for charging, cooling and fuel/electrical boundary review, **not** a resolved assembly. Cooling fan, steering electronics and integrated controls remain UNKNOWN where no inspected document addresses them. Each potential mapping needs exact part/procedure/effectivity and `REQUIRES_MECHANICAL_REVIEW` where boundaries remain unclear (`docs/health-v2-d01-evidence-intake-package.md:55-73`).

## 10. Source quality and missing metadata

For every ledger record, retrieval/check date is **2026-09-28**, authentication `NOT_PERFORMED`, revision and effective date `UNKNOWN` unless explicitly stated. The URL/domain and visible copyright/publisher are *observations*, not independently verified provenance. Record exact page/figure and PDF edition in any later licensed packet; publication date is `UNKNOWN` for G1/Y1/K1–K4/A2/A3/Y2 (a product/model year, site copyright or URL is **not** publication date). G2 visibly bears ©2023 Honda Motor Co., Ltd., but its precise edition/effective date is UNKNOWN. A1 prints **February 13, 2024** as release date; K5 prints **January 23, 2024**. Language of inspected pages is English except that an English-only model-specific source for Y2's UK catalog portal was not opened; market of G1/G2/A1/A3/Y1/K1–K5 is **regional US-context or unresolved**, not `GLOBAL`. Copyright/access: G2 and A3 explicitly prohibit reproduction without written permission; K4 service manual is listed for purchase; otherwise per-document license/reuse rights are `UNKNOWN`. No checksum was computed. §15 records the specific scope for each.

## 11. Duplicate and near-match handling

K1 index and K2/K3 individual diagrams are **same Kawasaki catalog context**, not independent corroboration. K4 is a manual listing for **“2024 Ninja 500 ABS”** (model code `EX500GRFAL` in URL), whereas K1's page title is “2024 Ninja 500”; do not collapse labels into a Standard/ABS fitment decision. K5 is a press release, not an independent parts identity attestation. G1 and G2 are distinct publication types, not two independent part-identity attestations. A1 covers four listed Africa Twin variants; do not duplicate it into four independent sources; A3's CRF1100 labels need their own applicability check. The 2025 Africa Twin PDF and third-party Honda/Yamaha parts listings returned by search are **wrong year or unverified source**, and were not used as 2024 manufacturer evidence. No translated copies, mirrors or republished identical documents were accepted as corroboration; if later found, retain their common document ID and relation.

## 12. Revision and version handling

No comparable authenticated old/new editions for the **same exact document and scope** were established. Therefore `OLDER_SOURCE`, `NEWER_SOURCE`, `SCOPE_DIFFERENCE` and `POTENTIAL_CONFLICT` remain **not assessed for a revision pair**, rather than guessing from a URL year or ©2026 on a generated page. A future later revision must be separately logged with date, scope and differences and cannot silently replace earlier evidence (`docs/health-v2-d01-evidence-intake-package.md:127-130`).

## 13. Supersession search

For each of T-GW, T-AT, T-MT and T-N5, targeted public searches sought OEM old-part/new-part replacement, discontinued/supersession or service-substitution notices alongside the official parts/manual searches. **No exact-configuration and exact-part official supersession chain was found in this discovery pass.** No old/new part number, date, variant restriction or interchangeability conclusion is recorded. A number in K2's diagram is a *callout*, not proof of supersession; third-party seller “replaces” text is not an OEM notice (`docs/health-v2-d01-evidence-intake-package.md:93-96`).

## 14. Cross-configuration reuse

`SOURCE_COVERS_MULTIPLE_CONFIGS = YES` **only as publication scope** for A1: its table separately names “Africa Twin Adventure Sports ES DCT,” “Africa Twin Adventure Sports ES,” “Africa Twin DCT,” and “Africa Twin” **for 2024** on a US Honda news page. G2 similarly mentions multiple GL1800 variants, but its mapping to the seven-field target remains unresolved. Neither document claims one interchangeable component across those variants or `GLOBAL` applicability. No profile, component family equivalence, shared primary-domain map or other-year fitment is created from shared document coverage (`docs/health-v2-d01-evidence-intake-package.md:131-134`).

## 15. Candidate evidence ledger

**Status** is exactly one discovery value per source row. `Auth` is `NOT_PERFORMED` for **every** row. `D03?` is **Yes**, if promoted beyond a lead; `D09?` means later rights/privacy/replay review is needed for retained/redistributed material (public page metadata alone contains no rider data). All source dates not shown below are `UNKNOWN`. References are public URLs, not copied documents.

| Case | Exact configuration search target | Class / assembly; title, publisher/site, document ID | Revision / effective date / exact stated scope | URL | Discovery status; Auth | Potential claim / limitation | Mechanical? / D03? / D09? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G1 | T-GW (§2) | D / engine, drivetrain, brakes, tires, suspension; “2024 GOLD WING TOUR SPECIFICATIONS”; Honda Powersports, `powersports.honda.com`; model ID `GL1800R` | Revision UNKNOWN; effective UNKNOWN; 2024 Gold Wing Tour / 1833cc, US EPA/CARB context; section “ENGINE,” “DRIVETRAIN,” “CHASSIS SUSPENSION BRAKES”; `GLOBAL` not stated | [G1](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800R&year=2024) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Configuration/spec lead, not a parts catalog, global approval or installation | Yes for assembly / Yes / Rights scope later |
| G2 | T-GW (§2) | Owner manual (not C service manual); “2024 GOLD WING OWNER'S MANUAL”; visible Honda Motor Co., Ltd., `cdn.powersports.honda.com`; PDF filename `ml.remawmom.amlj2424omen.pdf` (formal document ID UNKNOWN); Combined ABS / reservoir references in text | Revision/effective UNKNOWN; visible ©2023; 2024 Gold Wing family, various GL1800 labels and Canada/USA qualifiers; Tour/GL1800R match unreviewed | [G2](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amlj2424omen.pdf) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Maintenance and owner-level system lead; not replacement procedure, independent brake-part fitment or proof for G1 variant | Yes / Yes / Copyright and replay later |
| A1 | T-AT (§2) | D / drivetrain, ABS, tires, suspension; “2024 Honda Africa Twin Specifications”; Honda News/Powersports `hondanews.com`; release URL ID `release-6e6146bf6c9f2635d18736e07406e153` | Revision/effective UNKNOWN; **published 2024-02-13**; four separately named 2024 Africa Twin variants, 1,084cc; US EPA/California caveat; `Standard / GLOBAL` linkage unreviewed | [A1](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406e153-2024-honda-africa-twin-specifications) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Variant-dependent specs/possible design scope only; not a parts diagram, fitment determination or installation | Yes (ABS/variant) / Yes / Rights scope later |
| A2 | T-AT (§2) | E **accessory-only directory**, not core assembly; “Motorcycle Accessory Installation Instructions”; Honda Powersports Canada `powersports.honda.ca`; individual document ID UNKNOWN | Revision/effective UNKNOWN; directory includes 2024 Africa Twin accessory links; Canadian portal; no reviewed exact Standard core-part procedure | [A2](https://powersports.honda.ca/en/parts-and-accessories/installation-instructions/motorcycle) | `OUT_OF_SCOPE`; `NOT_PERFORMED` | Search lead for accessories **only**, cannot fill E/F for brake/drive/engine or `GLOBAL` | If later reused / Yes / Rights later |
| A3 | T-AT (§2) | Owner manual (not C service manual); Honda CRF1100 family manual PDF, visible Honda Motor Co., Ltd., `cdn.powersports.honda.com`; filename `ml.remawmom.amln2424omen.pdf` (formal document ID UNKNOWN) | Revision/publication/effective UNKNOWN; extracted portion mentions CRF1100A/D, `CRF1100D` USA-only; **year/title not visible in inspected extract**, verify cover/edition before attaching to 2024; Standard/GLOBAL bridge missing | [A3](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amln2424omen.pdf) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Owner-level ABS/inspection lead only; even 2024 applicability remains unconfirmed | Yes / Yes / Copyright/replay later |
| Y1 | T-MT (§2) | D / engine, chain, clutch, brakes, tires, suspension; “2024 MT-07 — Specifications”; Yamaha Motorsports USA `yamahamotorsports.com`; document ID UNKNOWN | Revision/publication/effective UNKNOWN; 2024 MT-07 / 689cc; USA site, exact variant and `GLOBAL` applicability not stated | [Y1](https://www.yamahamotorsports.com/models/24-mt-07/specs) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Regional design-spec lead, not part/slot number or installation | Yes for boundary / Yes / Rights later |
| Y2 | T-MT (§2) | B **catalog entry portal**, no MT-07 page inspected; “Parts catalogue”; Yamaha Motor UK `yamaha-motor.eu`; document ID UNKNOWN | Revision/effective UNKNOWN; portal offers VIN-based parts lookup, no 2024 MT-07 assembly/figure in inspected extract; UK portal ≠ GLOBAL | [Y2](https://www.yamaha-motor.eu/gb/en/service-support/genuine-parts/parts-catalogue) | `OUT_OF_SCOPE`; `NOT_PERFORMED` | Route to search later, not a discovered model-specific parts catalog | If later reused / Yes / Rights later |
| K1 | T-N5 (§2) | B / catalog index; “2024 Ninja 500” parts index; Kawasaki Owners Center `kawasaki.com`; site model code `ex500grfal` | Revision/publication/effective UNKNOWN; 2024 Ninja 500 index with named diagram sections; site includes CA/CN/US qualifiers on some sections; 451cc/Standard/GLOBAL mapping not established | [K1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Component search leads, not globally applicable part or installed unit | Yes / Yes / Rights later |
| K2 | T-N5 (§2) | A / “2024 Ninja 500 - Front Brake”; Kawasaki Owners Center; figure ID `347314`, downloadable page labels “PARTS DIAGRAM Front Brake” | Revision/effective UNKNOWN; page/figure scoped to `2024/ex500grfal`; extracted HTML has empty part table, downloadable figure shows callout numbers but no accepted part identities | [K2](https://www.kawasaki.com/en-us/owner-center/parts/347314/2024/ex500grfal) ([figure](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/347314?modelcode=ex500grfal&modelyear=2024)) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Potential front-brake assembly boundary; cannot resolve serviceability, market, actual installation or primary domain | Yes / Yes / Rights later |
| K3 | T-N5 (§2) | A / “2024 Ninja 500 - Front Master Cylinder”; Kawasaki Owners Center; figure ID `347313` | Revision/effective UNKNOWN; `2024/ex500grfal`, front position; extracted part table empty; not proof of independently serviceable master cylinder | [K3](https://www.kawasaki.com/en-us/owner-center/parts/347313/2024/ex500grfal) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Brake-control/hydraulic boundary lead; not a component generation | Yes / Yes / Rights later |
| K4 | T-N5 (§2) | C **listing only** / “Service Manual, EX500G/H/J”; Kawasaki Owners Center; listed item `99832-0307-04`; owner's manual `99803-0445` separately listed | Edition/publication/effective UNKNOWN; page heading **2024 Ninja 500 ABS**, not proven equivalent to `Standard`; service manual contents paywalled/not inspected | [K4](https://www.kawasaki.com/en-us/owner-center/service-manuals/2024/EX500GRFAL) | `OUT_OF_SCOPE`; `NOT_PERFORMED` | Availability lead, not a reviewed service instruction or applicability to T-N5 | Yes if acquired / Yes / Access/license later |
| K5 | T-N5 (§2) | D / “NEW MODEL PRESS RELEASE — 2024 KAWASAKI NINJA 500 MOTORCYCLE”; Kawasaki Motors Corp. U.S.A. `content2.kawasaki.com`; URL press release folder `765`, formal document ID UNKNOWN | Revision/effective UNKNOWN; dated **2024-01-23**; states 451cc and distinguishes Ninja 500, SE, available ABS, US issuer; no `GLOBAL` scope or site-model-code bridge | [K5](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) | `OFFICIAL_CANDIDATE`; `NOT_PERFORMED` | Regional design-spec lead, not a part callout, global fitment or installation | Yes for variant / Yes / Copyright/rights later |

No row is classified `AUTHORIZED_SERVICE_CANDIDATE`, `THIRD_PARTY_LEAD`, `UNVERIFIED_COPY` or `NO_SOURCE_FOUND`: absence-of-search-result cells in §3 are **not documents**. No publisher/license or part-ID truth is inferred from a link.

## 16. Actual installation

Maintain two independent fields for every target: **DESIGN FITMENT SOURCE = G1/G2, A1/A3, Y1 or K1–K3/K5 as candidate leads only, exact applicability unverified**; **ACTUAL INSTALLATION SOURCE = NOT_DISCOVERED** for T-GW, T-AT, T-MT and T-N5. Generic specifications, manual, part diagram and procedure cannot identify a real bike, installed component instance, date, odometer or generation. This task deliberately did not seek private invoices or owner records (`docs/health-v2-d01-evidence-intake-package.md:79-91`).

## 17. Source authenticity risks

Risks retained in the packet: publisher/domain ownership **not independently authenticated**; missing exact revision/effective dates for all candidates; public PDFs may be stale or incomplete, and extracted page text can omit figures or parts (K2/K3 HTML part tables blank). G1's generated spec sheet has an observed later © year, **not** a 2024 edition date; G2's manual covers a family but lacks an approved GL1800R bridge. K4's ABS heading and page model code demand reconciliation with T-N5 Standard, as do A1/A3's multiple variants. `GLOBAL` is not stated by the regional pages. Third-party reuploads, altered PDF appearance, broken custody, missing figures/pages and ambiguous translation remain explicit **screening risks**; no mirror or edited copy was relied upon (`docs/health-v2-d01-evidence-intake-package.md:123-130`).

## 18. Copyright and access

Only titles, metadata, short observations and public URLs are recorded; no copyrighted manual or figure is republished here. G2/A3 visibly disclaim reproduction without written permission; K4's listed service manual requires purchase/access and is **not** present here. Later reviewers must obtain lawful access, retain source edition/section reference rather than distribute full documents, check permitted caching/quoting and record rights before claim verification. Public visibility alone is not a license for a production source corpus.

## 19. Privacy

No customer invoice, name, phone, address, private workshop record, GPS route or personal document was collected. Even official public pages may contain third-party content or usage restrictions, but none of these URLs provides bike-specific service evidence. Later installation proof must have a separate consent/retention/minimization and D09 transfer/replay review (`docs/health-v2-d01-evidence-intake-package.md:119-125`).

## 20. Candidate cohort result

**`CANDIDATE_COHORT_FOUND_PENDING_AUTHENTICATION` — discovery-only, not a real accepted cohort.** Four manifest identities have at least one manufacturer-domain source *candidate* resembling the year/model/engine search, but **zero** are fully matched to all seven fields, especially `GLOBAL`, and none has authenticated installation or engineering-equivalence proof. The four are *potential search continuations*, not selected D01 review cases. This does not overturn the prior repository-only result of no established real cohort.

## 21. Negative result

This pass did **not** find public exact-scope A–H sets for any of the four. In particular, no scoped official supersession/bulletin was found; no Honda/Yamaha core-component official diagram, complete Yamaha model-specific parts catalog or Kawasaki inspected replacement procedure was found in this limited search. It would be improper to insert a 2025 manual, ABS-only listing, Canadian accessory procedure or third-party fiche in the missing cells merely to produce a fuller cohort. `NO_SOURCE_FOUND_IN_DISCOVERY` is **not** proof that a document does not exist.

## 22. Search bias control

The four identities are a **small transparent sample of manifest targets**, not a ranking of motorcycles, manufacturers, reliability or availability of physical parts. Kawasaki's publicly visible diagram index and Honda's published specification releases may make their documentation easier to discover, but that is solely a property of **this search and access context**. Different publication channels/rights can change the result; no quality score or preference for a bike is assigned.

## 23. D01 boundary

This report establishes only `SOURCE_DISCOVERED` (and explicit unsuccessful class searches). It does **not** establish `MANUFACTURER_AUTHENTICATED`, `FITMENT_ACCEPTED`, `ACTUAL_INSTALLATION`, `PRIMARY_DOMAIN_ACCEPTED`, `EQUIVALENCE_ACCEPTED` or `D01_DECIDED`. Manufacturer-site appearance and an “official” heading are discovery signals only. D03 must authenticate claim-specific issuer and scope; a qualified mechanical/catalog reviewer must resolve boundaries; D09 must govern protected originals and replay (`docs/health-v2-open-decision-closure-readiness.md:11-16,25-30,67-72`).

## 24. Final discovery summary

- **4** exact seven-field repository **search targets**; **4** with at least one official-site document candidate (partial year/model/engine overlap, **0** fully proven seven-field matches); **0** with only third-party leads; **0** with no source of any class found. **All four** have missing document classes (§3); no complete source packet.
- Visible sections/specifications mention brakes, tires/wheels, drive/chain or shaft, engine/clutch/transmission, suspension, cooling leads and brake hydraulic pieces at varying scope (§8); **not** a verified installed-component list.
- Ambiguous leads: Combined ABS/linked braking, hydraulic master cylinder vs brake assembly, charging generator/regulator, cooling/fan and variant-dependent electronic suspension (§9). No primary domain adjudicated.
- Major gaps: publisher/edition authentication, `GLOBAL` applicability, Standard/ABS/model-code bridges, figures' part table completeness, official old→new chains, actual installation evidence and permitted reproduction/retention.
- Required next human review: authenticate each publisher publication and lawful access; match document model codes and exact market/variant/engine/year/language without guessing; request missing diagrams/procedures through authorized channels; separately establish installed generation with consented D03 proof; submit bounded assembly/domain issues to qualified mechanical reviewers, with D09 controls where private records are needed. No numerical score is calculated.

## 25. Final rule

No D01 evidence is accepted by this task.

External source discovery is not evidence authentication.

No component domain mapping is approved.

D01 remains OPEN