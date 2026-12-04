# Health V2 — T-AT exact identity and source-acquisition pilot

## 1. Scope

**Read-only, bounded public Honda-source inspection, 28 September 2026.** This report examines **T-AT only**, the repository's 2024 Africa Twin search target. It tests OEM configuration, exact code, market and lawful parts/service access, not component life, Health, actual installation, supersession or primary domains. The [earlier candidate comparison](health-v2-d01-next-target-selection.md) was a **search-order decision**, not T-AT acceptance. No catalog, schema, profile, D03 or production code is changed.

## 2. Exact T-AT target

The imported target `global-honda-africa-twin-2024` is **Honda / Africa Twin / 2024 / 1084cc / Standard / `GLOBAL` / `en`** (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:54,77-96`). Those are RAHAL's stored values, including the literal **Standard** and **`GLOBAL`**; no source cited here is presumed to have approved the row.

## 3. Primary Honda specification source

**A1:** [Honda News, “2024 Honda Africa Twin Specifications,” published 13 February 2024](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406e153-2024-honda-africa-twin-specifications). Its manufacturer-branded US English page explicitly presents four Model columns: **Africa Twin Adventure Sports ES DCT**, **Africa Twin Adventure Sports ES**, **Africa Twin DCT**, and **Africa Twin**. Its shared engine Type row states **1,084cc**; its Transmission row pairs the fourth, plain Africa Twin column with **six-speed manual**, and the third Africa Twin DCT column with **six-speed automatic DCT**. A1 has EPA and California/CARB caveats, says specifications are subject to change, and supplies **no exact model-code/VIN field for the plain column** and **no literal “Standard” trim**. The page date is a publication date, not an effective VIN interval. The public page reader returned the table; direct shell HEAD returned **403** during this inspection, so no independent byte hash, signed edition or direct-shell authentication was obtained.

## 4. Exact configuration mapping

A1 directly establishes a **2024 Honda “Africa Twin” (plain column), 1,084cc family-engine, six-speed manual** publication-level offering. This does **not** establish that RAHAL's “Standard” is Honda's name for that offering. The common engine row is applicable to the table's named columns **as published by A1**, but must not be transplanted to an unverified exact model code found elsewhere. The four columns make a real distinction: the Adventure Sports ES and DCT specifications are **not inherited by the plain manual offering**.

Honda's [US 2024 Africa Twin owner's manual lead, A3](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amln2424omen.pdf) contains `CRF1100A/D` and `CRF1100A4/D4` labels, explicitly discusses `CRF1100D/D4` dual-clutch transmission, and says “CRF1100D is USA model only.” It is a **multi-configuration owner publication**; it neither prints a checked crosswalk from A1's fourth column to one exact 2024 code/RAHAL “Standard” row nor certifies the `GLOBAL` row. `CRF1100` alone is a **family/name lead**, not an accepted exact-code mapping.

## 5. Seven-field configuration matrix

“Stated” means supported **at the source's scope**, not proof of a complete exact configuration or physical motorcycle:

| RAHAL field | Inspected official material | Pilot finding |
| --- | --- | --- |
| Manufacturer: **Honda** | Honda News-branded A1 and Honda-controlled A3. | **STATED issuer**; full source-byte/edition authentication incomplete. |
| Model: **Africa Twin** | A1's fourth column says **Africa Twin**, separately from DCT and Adventure Sports. | **STATED plain name**; no exact-code bridge. |
| Year: **2024** | A1 title/table; [Honda MotoPub Europe “CRF1100 2024” owner-manual entry](https://www.hondamotopub.com/om/HMEE/CRF1100/2024). | **STATED publication model year**; exact-code/VIN effectivity **UNKNOWN**. |
| Engine: **1084cc** | A1's **1,084cc** engine Type row spans its four labeled columns. | **STATED for plain A1 offering**; not tied to a verified exact code. |
| Variant: **Standard** | A1 says **Africa Twin** and lists a separate **Africa Twin DCT**; it never labels the plain offering Standard. | **STANDARD UNRESOLVED**; do not infer literal OEM trim from an unqualified name. |
| Market: **`GLOBAL`** | A1 is an `en-US` Honda News page with EPA/California notes; A3 has a US-specific caveat for **D**, not a world-market statement for the plain model. | **`GLOBAL` NOT ESTABLISHED**; exact-code territory also unknown. |
| Language: **`en`** | A1/A3 inspected in English; MotoPub entry is a Europe-portal publication lead. | Source language **English**, but code→global `en` applicability **UNKNOWN**. |

**Composite seven-field exact row: NOT ESTABLISHED.** Absence of an OEM Standard label does not itself prove the row is false; it does prevent acceptance.

## 6. Exact model-code availability

A1 identifies **no exact model ID** in the inspected specification table. A3 includes scoped **CRF1100A/D** and **CRF1100A4/D4** notation and states `CRF1100D` is USA-only, but its broad owner-manual coverage is not an explicit same-source statement that **A1's fourth column = a particular full 2024 model code + “Standard” + market**. The [MotoPub European 2024 CRF1100 owner-manual entry](https://www.hondamotopub.com/om/HMEE/CRF1100/2024) presents **Model Name CRF1100 / Model Year 2024** and access conditions, not the requested plain-manual-specific code. Honda's current US product pages are not automatically archives of the 2024 exact offering. **Exact T-AT OEM identifier linked to all critical fields: UNRESOLVED.** The A3 codes are *leads to check*, not a joined identity certificate or an authorization to rewrite the catalog.

## 7. Market/effectivity

A1's `en-US` site section, EPA statement and note that California models may differ due to emissions equipment define **publication/compliance context**, not a country list or VIN scope for A1's plain Africa Twin column. A3's explicit **“CRF1100D is USA model only”** is specific to **D** and cannot be transferred to a putative manual A variant. The MotoPub **Europe** 2024 `CRF1100` entry indicates a regional publication is listed, not identical fitment between European and US models. The Honda Canada accessory index described below is a **Canada-region source**, not `GLOBAL`. No inspected official material enumerates the target's markets, effective VIN/model-code range, edition changes or worldwide equivalence. **Market and `GLOBAL`: UNRESOLVED / NOT ESTABLISHED**, respectively.

## 8. Variant/Standard distinction

Honda's A1 calls the fourth column simply **“Africa Twin”** and explicitly separates **“Africa Twin DCT”** and both **Adventure Sports ES** columns. It pairs plain Africa Twin with **manual** and the DCT column with **DCT**. This supports a plausible **RAHAL internal convention** of using “Standard” to distinguish the plain offering in a menu, **not an OEM statement that its literal trim name is Standard**. The “Standard” motorcycle-category selector on [Honda Canada's accessory instruction index](https://powersports.honda.ca/en/parts-and-accessories/installation-instructions/motorcycle) is **not** an Africa Twin trim designation. Do not import Adventure Sports, ES, DCT, other years or regional equipment into T-AT.

## 9. Official parts-source search

Public Honda News/A1 is a spec table, not a parts fiche. [Honda MotoPub's publication portal](https://www.hondamotopub.com/pc) describes parts catalogues generally; the inspected [2024 Europe CRF1100 entry](https://www.hondamotopub.com/om/HMEE/CRF1100/2024) is explicitly an **owner-manual access page**, not an inspected exact 2024 plain/manual code parts figure. Targeted searches of Honda Powersports, Honda MotoPub and Honda-controlled regional publication entries yielded **no inspected lawful official core-parts diagram or exact-code catalog edition** tied to A1's plain column and market. Generic family pages, third-party sellers and scraped fiches were excluded. **Exact-code design fitment NOT ESTABLISHED**; “not publicly inspected in this bounded pass” is not “Honda has no catalog.”

## 10. Official service-source search

A3 is an **owner's manual**, which says that an official Honda Service Manual **can be purchased** for maintenance/repair tasks; this is **not public inspection of a particular 2024 plain Africa Twin repair manual or replacement procedure**. [Honda Canada's motorcycle accessory installation index](https://powersports.honda.ca/en/parts-and-accessories/installation-instructions/motorcycle) lists **2024 Africa Twin accessory** instructions, but these are **accessory-specific**, not verified exact-code core-component service/replacement procedures. No exact-code official workshop, repair, installation or replacement source for the target configuration was publicly inspected. Do not treat manual maintenance advice, an accessory installation index, or a possible purchasable manual as a verified replacement procedure.

## 11. Source authentication/provenance

| Source | Public provenance and scope observed | Missing authentication/applicability |
| --- | --- | --- |
| **A1, Honda News 2024 specifications** ([link](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406e153-2024-honda-africa-twin-specifications)) | Manufacturer-branded Honda News page, dated **2024-02-13**, with four-column model and specification table. | Direct shell HEAD **403**; no verified raw bytes/signature, revision or effective VIN range; no exact code/Standard/global equivalence. |
| **A3, Honda-hosted owner manual** ([link](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amln2424omen.pdf)) | Honda Motor Co., Ltd.-marked multi-model owner text; says D USA-only and points to purchasable service manual. | Not a scoped A1 plain-column crosswalk or service manual; issue/version and exact-market code applicability unverified. |
| **MotoPub Europe 2024 CRF1100 owner-manual entry** ([link](https://www.hondamotopub.com/om/HMEE/CRF1100/2024)) | Official publication portal presents `CRF1100`/2024 and license conditions; direct shell HEAD returned **200**. | Not the contents of an exact-code parts fiche or US/`GLOBAL` equivalence declaration. |
| **Honda Canada accessory index** ([link](https://powersports.honda.ca/en/parts-and-accessories/installation-instructions/motorcycle)) | Honda regional accessory installation listing for 2024 Africa Twin. | Accessory-only and no checked plain-manual/VIN scope for core service/fitment. |

`SOURCE_AUTHENTICITY = manufacturer-domain provenance observed, edition/integrity partly unknown`; `CONFIGURATION_APPLICABILITY = plain A1 column established only at product-publication level`; `MODEL_IDENTIFIER = unresolved`; `DESIGN_FITMENT = not established`; `PHYSICAL_IDENTITY = not evaluated`; `ACTUAL_INSTALLATION = not investigated`.

## 12. Copyright/access constraints

Only source titles, URLs, short factual observations, dates, identifiers and access limits are recorded here. **No copyrighted Honda manual, diagram, fiche or brochure bytes are copied into the repository.** Honda MotoPub's entry requires observing its access terms; a readable owner manual does not grant a license to redistribute it or imply service-manual access. A1's shell 403 was not bypassed for a hash, and an inaccessible exact-code catalog cannot be counted as inspected. For future evidence, identify its edition and confirm lawful access/reuse first.

## 13. Remaining UNKNOWN fields

The exact full OEM code (and explicitly documented code↔**plain 2024 Africa Twin / 1084cc / manual** crosswalk); whether “Standard” is an authorized RAHAL mapping or Honda's own trim; exact markets, effectivity/VIN intervals, revision and `GLOBAL`; A1's immutable edition/hash; a lawful exact-code parts figure and code-specific service/replacement procedure; any variant/market differences between US A1, A3, MotoPub Europe and Canada accessory entries. A code-family resemblance is not an answer to these questions. No actual installation or physical identity was examined.

## 14. D01 readiness assessment

The basic **2024 plain Africa Twin / 1,084cc / manual** source claim is strong at A1's table level, so the configuration is **not wholly unknown**. However the literal Standard variant, exact code crosswalk, market/`GLOBAL`, edition/effectivity and inspectable exact-code core parts/service evidence remain open. The target **cannot proceed as a verified exact-configuration D01 component-evidence packet**. Reopen only with a specifically scoped Honda code-to-plain-configuration/market source and an appropriately accessible official parts figure; preserve unknown if these cannot be inspected. Do not infer an installed component or primary domain from published family specifications.

## 15. Final pilot decision

**`TAT_IDENTITY_PARTIALLY_ESTABLISHED`**. A1 directly establishes several **basic offering-level** fields but not the decisive exact code, Standard semantics or territory. `TAT_IDENTITY_NOT_ESTABLISHED` would discard that explicit table evidence; `TAT_IDENTITY_ESTABLISHED_BUT_PARTS_SOURCE_MISSING` would hide the identity gaps; `TAT_READY_FOR_D01_COMPONENT_EVIDENCE` fails exact identity, market and lawful exact-code parts-source gates. This is a **pilot assessment, not catalog acceptance**.

T-N5: FLAG_IDENTITY_CONFLICT

T-GW: TGW_CODE_CONFLICT_UNRESOLVED

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.