# Health V2 — T-GW OEM identifier conflict resolution gate

## 1. Scope

**Read-only, bounded Honda-source comparison, 28 September 2026.** Resolve only the `GL1800R` versus `GL1800P` discrepancy documented in the [T-GW acquisition pilot](health-v2-d01-t-gw-source-acquisition-pilot.md). This is not a component/domain, installation, Health, D03 or catalog-edit task. Public manufacturer publications were read for what they **explicitly** say; indexed snippets, dealer fiches, third-party parts websites and unofficial decoders are not evidence. Honda/government searches were stopped after the specific year, code, market and publication comparisons below; **absence of a found explanation is not proof of one code's invalidity**.

## 2. G1 identifier evidence

[G1, Honda Powersports “2024 GOLD WING TOUR SPECIFICATIONS*”](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800R&year=2024), has **HONDA** branding, title **2024 Gold Wing Tour**, `Engine Type | 1833cc`, `Transmission | Six-speed manual`, and **`Model ID | GL1800R`** on the same publicly reader-visible document. The `trim=GL1800R` URL parameter agrees with, but is not a substitute for, its printed Model ID. It states CARB/EPA emissions compliance, **not** a model-code territory or VIN-range definition. Its issue/revision/effective dates are not shown in the extracted text. Normal-shell HTTP HEAD/GET to this endpoint returned 403 on the pilot's check; a public document reader could extract text, but no byte-level edition/hash was independently authenticated. **SOURCE_AUTHENTICITY: manufacturer-domain, branded, partly verifiable; full edition/integrity unresolved.** **MODEL_IDENTIFIER: `GL1800R` is G1's printed ID, not a VIN or accepted RAHAL key.**

## 3. H1 identifier evidence

[H1, Honda News “2024 Honda Gold Wing Specifications,” 27 October 2023](https://hondanews.com/en-US/powersports/releases/release-17db0ac392e05757a316a01194022e82-2024-honda-gold-wing-specifications), explicitly prints **`Gold Wing Tour (GL1800P)`** in the 2024 Model row; the table gives **1,833cc** as its engine type and distinguishes a **six-speed manual** Tour from seven-speed DCT offerings. Its adjacent Model entries include **Tour DCT (`GL1800DP`)** and **Tour Airbag DCT (`GL1800DAP`)**. H1's EPA/California footnote is a publication/compliance context, **not** a `GL1800P` market certificate. The Honda News web reader displayed the dated table; normal-shell HEAD returned 403, so independent raw-byte/signature verification was not obtained. The 2023-10-27 date is **H1's publication date**, not proof that it supersedes G1 or belongs to a different model year. **SOURCE_AUTHENTICITY: manufacturer-news provenance, partial integrity verification.** **MODEL_IDENTIFIER: H1 uses `GL1800P`, not `GL1800R`, for its 2024 Tour column.**

## 4. Additional authoritative sources

| Inspected Honda publication | Direct observation | Limit |
| --- | --- | --- |
| [Honda News 2023 Gold Wing specifications, 27 September 2022](https://hondanews.com/en-US/powersports/releases/release-1503019bd8a757ea08267d794429be36-2023-honda-gold-wing-specifications) | Its **2023** Model row labels **Gold Wing Tour (`GL1800P`)** and separately names Tour DCT `GL1800DP` / Tour Airbag DCT `GL1800DAP`. | Does not say how those identifiers relate to a later Powersports sheet's `GL1800R`. |
| [Honda News 2025 Gold Wing specifications, 4 February 2025](https://hondanews.com/en-US/powersports/releases/release-4fb5dea1a0c487cb289b0719be0c1cc7-2025-honda-gold-wing-specifications) | Its **2025** Model row *also* labels **Gold Wing Tour (`GL1800P`)**, with the same printed DCT-family identifiers. | Repeated P across years does **not** prove H1 is correct for G1, or that H1 is a template error. |
| [Honda Powersports 2024 Tour Automatic DCT specifications](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800DR&year=2024) | Prints seven-speed automatic DCT and **`Model ID | GL1800DR`**. | A **different transmission/trim** sheet, not an explanation of manual Tour P versus R. |
| [Honda Powersports 2024 Tour Airbag Automatic DCT specifications](https://powersports.honda.com/api/custom/downloads/specs?category=touring&segment=motorcycle&trim=GL1800DAR&year=2024) | Public reader extraction prints seven-speed automatic DCT and **`Model ID | GL1800DAR`**. | Confirms distinct G1-series DCT labels, not an OEM crosswalk to H1. |

The 2024 Powersports DCT sheets and the 2023/2025 News tables are **comparators**, not cross-market certificates. A bounded search of Honda-controlled regional publications and Honda-authored material hosted by regulators did not yield an inspected document defining **both** `GL1800P` and `GL1800R` or translating their market/year/effectivity. Unrelated general VIN identification material and search snippets were not used as configuration evidence.

## 5. GL1800R occurrences

**Direct printed occurrence:** G1, with `2024`, **Gold Wing Tour**, **1833cc**, **six-speed manual**, and `Model ID | GL1800R`. The [2024 Honda Gold Wing Tour brochure](https://powersports.honda.com/motorcycle/touring/-/media/products/family/gold-wing-tour/brochures/2024/2024-gold-wing-tour-brochure.pdf) distinguishes Tour/manual from DCT offerings but is **not** a verified P↔R code mapping. G1's endpoint URL also contains `GL1800R`, but its printed row is the actual citation. No separately inspected Honda regional, VIN-range, parts/catalog or homologation document unambiguously scoped `GL1800R` to a country or explained it against `GL1800P`. Do not turn an indexed listing or dealer claim into an additional Honda occurrence.

## 6. GL1800P occurrences

**Direct printed occurrences:** H1's **2024** Gold Wing Tour Model row, and the separately inspected Honda News **2023** and **2025** Gold Wing Tour Model rows linked in §4. All are Honda News pages. Their recurrence is a documented **publication pattern**, not proof of a single unchanged legal identifier across years, a model-year suffix rule, or an error in G1. No inspected Honda document identifies `GL1800P` as a 2024 `GL1800R` alias, parts catalog key, VIN discriminator or code valid for `GLOBAL`. The G1 public sheet does **not** print `GL1800P`.

## 7. Market/effectivity comparison

G1 is on Honda Powersports' US-oriented site and states CARB/EPA compliance; H1 is at `hondanews.com/en-US/powersports` and has EPA/California footnotes. That is **US publication context**, not an express `GL1800R` or `GL1800P` destination/effectivity list. **No inspected Honda regional publication explicitly assigns R and P to different countries, to the same country, or to worldwide markets.** A region difference is **possible but unproven**; so is overlap. Honda News' `en-US` URL is language/site routing, not an exact-code homologation statement. **MARKET_EFFECTIVITY: UNKNOWN for the pair; `GLOBAL`: unsupported by either.**

## 8. Year/effectivity comparison

G1's title and H1's table both state **2024**, so a simple “one document describes 2023 and the other 2024” explanation is **contradicted by their printed titles**. Separately, the Honda News **2023, 2024 and 2025** publications all print `GL1800P` for their Tour rows (§§3–4). These observations do **not** establish that the News code is a year-invariant designation, that the Powersports code is year-specific, or that one sheet is wrong: neither source supplies an **effective VIN interval, edition lineage, change bulletin, cross-reference, or correction notice** for P/R. **MODEL-YEAR/EFFECTIVITY CAUSE: UNRESOLVED.** Publication date is not model-year effectivity.

## 9. Configuration/transmission comparison

G1 gives `GL1800R` as **Tour/manual**; H1 gives `GL1800P` as **Tour/manual** in its own table. Both distinguish DCT: G1-series Honda Powersports sheets print `GL1800DR` (Tour DCT) and `GL1800DAR` (Tour Airbag DCT), while H1 prints `GL1800DP` and `GL1800DAP`. That confirms each publication's **manual-versus-DCT separation**, but **does not identify transmission or trim as the explanation for R versus P within Tour/manual**. Do not merge Tour, Tour DCT and Tour Airbag DCT, and do not assume differing DCT suffixes establish an OEM revision schema. Neither publication defines P or R as a parts-catalog identifier or regulatory/homologation class.

## 10. OEM explanation of code difference

**None found in the inspected authoritative material.** The record tests, without adopting, the allowed hypotheses: **market/region** (§7: no exact-code territory), **model-year or effectivity** (§8: both say 2024 and no VIN interval), **trim or transmission** (§9: both describe Tour/manual), **edition/version** (G1 revision unknown; H1 dated but no crosswalk), **regulatory/homologation identifier** (no Honda declaration), **publication error/inconsistency** (possible, not proved by repeated News entries), and **another OEM distinction** (none documented). The repeated Honda News `GL1800P` and separate 2024 Honda Powersports `GL1800R` cannot be reconciled by guessing which publication is newer or by treating document names as interchangeable code systems. **No authoritative explanation of their relationship was inspected.**

## 11. Seven-field implications

The imported RAHAL target remains `Honda / Gold Wing / 2024 / 1833cc / Tour / GLOBAL / en` (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:53,77-96`):

| Field | Supported publication-level observation | Exact catalog-identity disposition |
| --- | --- | --- |
| Manufacturer | Both outlets are Honda-branded. | **Honda supported as issuer claim**; edition/integrity checks incomplete. |
| Model | Both say **Gold Wing Tour**. | Separate RAHAL **Gold Wing** model parsing is an internal choice; no P/R resolution. |
| Year | Both explicitly say **2024**. | Code-to-model-year effectivity and edition **UNRESOLVED**. |
| Engine | G1 associates **1833cc** with R on one sheet; H1 prints **1,833cc** in its 2024 Tour-family table. | Same numerical value is **not** a P↔R equivalence certificate. |
| Variant | Both describe a **Tour/manual** offering; distinct DCT/Airbag labels. | “Tour” is a Honda name, but separate database field/correct **exact code** not confirmed. |
| Market | US-oriented publication/compliance context, no exact-code territory list. | Literal **`GLOBAL` NOT ESTABLISHED**; neither code may be installed as RAHAL's authoritative catalog identity. |
| Language | Material inspected in English. | This supports text language, not world-language or exact-code applicability for `en`. |

**SOURCE_AUTHENTICITY = partially corroborated provenance, not complete integrity/edition; CONFIGURATION_APPLICABILITY = conflicting code claims; MODEL_IDENTIFIER = unresolved P/R relationship; MARKET_EFFECTIVITY = unknown; DESIGN_FITMENT = not evaluated and not established.** Neither a Honda model ID nor the matching engine value proves a physical assembly.

## 12. Remaining UNKNOWN fields

An OEM-issued P↔R crosswalk or correction; which document edition accurately applies to which 2024 Tour/manual configuration; whether P and R denote different markets, model years, production/VIN intervals, legal types, internal product IDs or errors; G1's issue/revision/effective date and immutable bytes; any exact-code country list and the row's literal `GLOBAL`; whether either identifier is used as an OEM parts-catalog model selector. These fields remain **UNKNOWN** rather than being inferred from the 2023/2025 publication pattern. Physical installation was outside this identity gate and was not investigated.

## 13. Identity decision

**`TGW_CODE_CONFLICT_UNRESOLVED`** — equivalently, **`IDENTIFIER_CONFLICT_UNRESOLVED`** as the stopping condition. There is no inspected authoritative explanation of the relationship between Honda News' **2024 `GL1800P`** and Honda Powersports' **2024 `GL1800R`** for Tour/manual. Two publications agree on a broad product description, but a **proven cause of the code difference** (required for partial resolution) is absent. The result is **not** a declaration that the codes are equal, unequal, worldwide, replacements, or erroneous. **Neither may safely be used as the definitive OEM identity for the stored T-GW row** until an identified authoritative Honda source reconciles the code/effectivity and market scope.

## 14. D01 consequence

**Stop this bounded identifier search.** Hold T-GW at an unresolved exact-identity gate; do not progress to code-specific component evidence or attribute G1's 1833cc/parts to H1's code by joining family names. A future review needs a *specifically identified* Honda correction, market/effectivity publication or code cross-reference, and then a lawful exact-code parts source, before D01 configuration acceptance. Preserve prior selection and pilot as dated audit context, not retroactively corrected identities. No change to catalog, profile, primary domains, actual installation, D03 or Health behavior is authorized here.

T-N5: FLAG_IDENTITY_CONFLICT

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No catalog row changed.

No production code changed.

No component profile created.

No primary domain approved.

No actual installation accepted.