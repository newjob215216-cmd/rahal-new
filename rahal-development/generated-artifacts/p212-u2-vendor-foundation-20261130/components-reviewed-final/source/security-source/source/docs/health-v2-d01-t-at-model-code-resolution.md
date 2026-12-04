# Health V2 — T-AT exact OEM model-code resolution gate

## 1. Scope

**Read-only, bounded official-source gate, 28 September 2026.** Resolve whether an exact Honda code maps to **A1's plain/manual 2024 Africa Twin** and the RAHAL target. This follows the [T-AT acquisition pilot](health-v2-d01-t-at-source-acquisition-pilot.md); newly inspected Honda MotoPub material adds code-level evidence, but it is **not** an automatic crosswalk to the imported row. No catalog, schema, profile, Health, D03, component-domain or installation work is performed. Sources are Honda-controlled or Honda-authored; third-party dealers, forums, VIN decoders, scraped catalogs and search snippets are not evidence.

## 2. Existing A1 evidence

[A1, Honda News “2024 Honda Africa Twin Specifications,” 13 February 2024](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406e153-2024-honda-africa-twin-specifications), prints four separate columns: **Africa Twin Adventure Sports ES DCT**, **Africa Twin Adventure Sports ES**, **Africa Twin DCT**, **Africa Twin**. The common Type row is **1,084cc**; the last, plain column has **six-speed manual**. **CONFIRMED at A1 publication level**: name/year/displacement/manual and separation from those other columns. **NOT_STATED in A1**: a model ID, VIN interval, “Standard” as a trim name, exact market or `GLOBAL`. Its US publication and EPA/California text are not an exact-code territory certificate. The earlier pilot records A1's partial source-authentication limits.

## 3. Exact-code candidates searched

| Candidate | Inspected official occurrence | Status for exact A1 plain/manual 2024 mapping |
| --- | --- | --- |
| **`CRF1100A`** | [Honda MotoPub 2024MY Africa Twin listing](https://www.hondamotopub.com/model/HMEE/MLN241/) links a [Honda Africa Twin owner's manual](https://2rom-prd-data.hondamotopub.com/om/HMEE/CRF1100/2024/32MLN6000_web.pdf) that explicitly lists `CRF1100A` and its destination codes; Honda's [US Africa Twin owner-manual lead](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amln2424omen.pdf) also distinguishes `CRF1100A` in specifications. | **Some code/configuration relationship CONFIRMED** (2024MY Africa Twin publication, manual-type A group, 1,084cc); **exact A1 plain-column crosswalk UNRESOLVED**. |
| **`CRF1100A3`, `CRF1100A4`** | Same 2024 MotoPub manual explicitly lists both under destination codes and groups A/A3/A4 for clutch-lever/manual operation; A4 is listed separately in dimensional and tank-capacity rows. | **CONFIRMED distinct listed variants**; not silently equivalent to A1's plain US column. Neither is approved as T-AT's code. |
| **`CRF1100D`, `CRF1100D3`, `CRF1100D4`** | Same MotoPub manual groups D variants separately for DCT; US manual says **“CRF1100D is USA model only.”** | **CONTRADICTED for A1's manual transmission if proposed as a DCT-code match**; these do not certify A's exact regional scope. |
| **`CRF1100AR`** | Searched Honda Powersports/News, MotoPub and official regional material; no inspected Honda document explicitly prints this candidate with A1's plain 2024 specification. | **UNRESOLVED; no verified candidate-to-A1 mapping**. A guessed suffix is not evidence. |
| **`CRF1100` / `CRF1100L`** | The [MotoPub 2024MY model page](https://www.hondamotopub.com/model/HMEE/MLN241/) says “CRF1100 (Africa Twin)”; Honda's [NZ “CRF1100 Africa Twin Manual” product page](https://www.hondamotorbikes.co.nz/crf1100-africa-twin) uses a family-style name but does not establish the specific A1 US 2024 code/effectivity. | **MODEL_FAMILY_LEAD**, not an exact-code certificate. |
| **`CRF1100LR`** | A [Honda Powersports offers URL](https://powersports.honda.com/offers/motorcycle/adventure/crf1100lr) contains this slug; the read page serves a current-model offers interface, not a printed model ID/year/engine/manual crosswalk. A requested 2024 specifications-download URL with this `trim` returned a **404 page**. | **URL-ONLY DISCOVERY LEAD**, not a confirmed 2024 OEM Model ID. |

No code is chosen merely from resemblance, an endpoint path, or shared model-family displacement.

## 4. Authoritative exact-code evidence

Honda's MotoPub [2024MY model page](https://www.hondamotopub.com/model/HMEE/MLN241/) explicitly calls the family **“CRF1100 (Africa Twin) 2024MY”** and links the [English 2024 owner's manual (Honda document path `32MLN6000_web.pdf`)](https://2rom-prd-data.hondamotopub.com/om/HMEE/CRF1100/2024/32MLN6000_web.pdf). Its cover says **AFRICA TWIN / OWNER'S MANUAL / HONDA**. In the manual's **Destination Codes** opening, `CRF1100A`, `CRF1100A3`, `CRF1100A4`, `CRF1100D`, `CRF1100D3`, `CRF1100D4` and additional D variants have **separate** entries. For `CRF1100A`, `ED`, `II ED` and `GS` are listed with named destination groups; these are **code-and-destination applicability within this manual**, not a global approval. The manual explicitly associates **A/A3/A4** with a clutch lever/manual gear operation, separates **D** codes for DCT, and its Main Components table states **1,084 cm³**. This supports a **2024 Africa Twin publication's A-series manual/engine relationship**, not an exclusive identification of A1's US plain/manual column as `CRF1100A`, `CRF1100AR`, or a destination-specific full code. A manual covering **multiple A codes** is not a one-to-one plain-trim crosswalk.

The [US Honda owner manual](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amln2424omen.pdf) likewise gives distinct `CRF1100A`/`CRF1100D`/`CRF1100A4`/`CRF1100D4` specifications and a shared **1,084 cm³** displacement; it does **not** state “A1's plain Africa Twin = [one exact model ID]” or “Standard = CRF1100A.” Both documents are owner manuals, not VIN/model-year homologation lists. **Partially confirmed code properties are not a confirmed exact RAHAL identity.**

## 5. Plain vs DCT vs Adventure Sports

A1's **plain manual** and **plain DCT** are separate, as are **Adventure Sports ES manual** and **Adventure Sports ES DCT** (§2). MotoPub's 2024 manual distinguishes **A/A3/A4** (clutch/manual group) from **D/D3/D4/DL4** (DCT group), with A4/D4 also distinguished in capacity/dimensions. It does **not** provide an explicit printed four-column A1↔code table. [Honda News' 2024 Africa Twin Features & Benefits](https://hondanews.com/en-US/powersports/releases/release-6e6146bf6c9f2635d18736e07406d97f-2024-honda-africa-twin-adventure-sports-es-2024-honda-africa-twin-features-benefits) says the **“standard Africa Twin” is available with manual transmission or DCT**, contrasting that group with Adventure Sports. Consequently, the adjective *standard* by itself is **not a unique selector for A1's manual column**. Do not carry Adventure Sports, ES, DCT or non-US equipment into a plain manual identity.

## 6. Standard-label analysis

**NOT_STATED as an exact capitalized trim/Model ID in A1 or the MotoPub destination-code table:** `Standard`. Honda News' features prose uses **lowercase “standard Africa Twin”** to contrast the non-Adventure-Sports group with Adventure Sports, **and explicitly says that group includes both manual and DCT** (§5). This confirms a descriptive category but **does not confirm** that the repository's literal `variant = Standard` denotes specifically the manual trim, that Honda sells an official trim named “Standard,” or that it maps to one exact code. The RAHAL value is **UNRESOLVED as an authorized identity mapping**, not disproved simply because the specification table lacks that label.

## 7. Market/effectivity

A1's US English Honda News page has EPA/California caveats, **not a code-specific territory declaration**. The MotoPub **2024MY manual** expressly lists **destination groups for `CRF1100A`** (e.g. `ED`, `II ED`, `GS`) including multiple named countries/areas; it also distinguishes the destinations for A3/A4 and D variants. These are **CONFIRMED only for the printed manual code/destination entries**, not proof that A1's US plain-column identity is `CRF1100A` or that an A code has identical fitment in every listed destination. The US manual's **D is USA-only** statement is D-specific and cannot establish A's US or worldwide scope. An official Honda NZ current product page identifies a regional CRF1100 manual family, without a checked 2024 A1-code crosswalk. **A1 exact-code US market: UNRESOLVED. RAHAL `GLOBAL`: NOT_STATED / NOT ESTABLISHED.** Multiple destination names never amount to a `GLOBAL` equivalence certificate.

## 8. VIN/model-year evidence

**Model year 2024 is explicitly stated** by A1 and the Honda MotoPub **2024MY** model page, but they refer to different publication scopes; a similar name does not merge their regional code sets. The inspected MotoPub manual has **destination codes**, not an inspected **VIN production interval, VIN decoding rule, homologation type/variant/version, or effective change-point** for A1's plain column. The US owner manual is not a VIN-range certificate either. Searches of Honda-controlled regional records and Honda-authored government-hosted material did not yield an inspected explicit **2024 A1 plain/manual → exact code → VIN interval** statement. **Code-to-A1 effective VIN/model-year mapping: UNRESOLVED.** A date in a URL or manual filename alone is not a VIN assignment.

## 9. Conflicts

**No verified direct code-to-plain-2024 identity contradiction of the T-GW type was found.** The problem is non-uniqueness and missing links, not a proven contradictory ID. A1's plain manual column has **no code**; MotoPub's 2024 AFRICA TWIN manual has **several** A/manual codes (and separate D codes) and lists destination variants without a one-to-one A1 crosswalk. `CRF1100D`-series DCT is **CONTRADICTED as the manual-code choice**, not as a valid Honda offering. The Honda News **lowercase standard grouping includes both manual and DCT**, so using “Standard” alone to choose A/manual would conflate variants. The offers URL-only `CRF1100LR` versus the manual's `CRF1100A` is **not** a proven OEM code conflict: the former was not established as a printed 2024 ID. Do not manufacture equivalence or conflict from different URL schemes.

## 10. Seven-field mapping

Repository row `global-honda-africa-twin-2024` (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:54,77-96`):

| RAHAL field | Field state | Evidence limit |
| --- | --- | --- |
| Honda | **CONFIRMED** as issuer of the inspected publications. | Full edition/integrity checks outside this code gate. |
| Africa Twin | **CONFIRMED** in A1's plain column and MotoPub's 2024MY family listing. | No exclusive code-to-A1 plain column. |
| 2024 | **CONFIRMED** source model year in A1 and MotoPub page. | Code/VIN effectivity for A1 **UNRESOLVED**. |
| 1084cc | **CONFIRMED** for A1's table; MotoPub manual also lists 1,084 cm³ for its covered models. | Not proof that one candidate A code equals A1's US configuration. |
| Standard | **UNRESOLVED** as a literal single-trim mapping. | Descriptive “standard” in Honda News includes manual **and DCT**; exact name **NOT_STATED** in A1. |
| `GLOBAL` | **NOT_STATED** by the checked sources; cross-market applicability **UNRESOLVED**. | Honda manual destination lists are scoped, not an all-market declaration. |
| `en` | **CONFIRMED** as the inspected texts' language; exact global product-language applicability **UNRESOLVED**. | English source ≠ `GLOBAL` configuration. |

The code candidate `CRF1100A` has **partially CONFIRMED** 2024MY Africa Twin manual-family properties and listed destinations in Honda MotoPub; `CRF1100AR` and URL-only `CRF1100LR` are **UNRESOLVED**; `CRF1100` is a **MODEL_FAMILY_LEAD**. The **combined seven-field exact identity is UNRESOLVED**. These field states do not mutate the imported row.

## 11. Final model-code decision

**`TAT_EXACT_CODE_PARTIALLY_CONFIRMED`**. Honda MotoPub supplies a **2024MY Africa Twin** publication explicitly listing `CRF1100A` among several separately scoped codes and associating the A-series with manual operation and a common 1,084 cm³ displacement; that proves **some** code/configuration relationship. But **no inspected authoritative source explicitly identifies which one full code corresponds to A1's US plain/manual column and the stored `Standard / GLOBAL` target**, so `TAT_EXACT_CODE_CONFIRMED` would overstate the record. The manual's A/A3/A4 plurality, destinations and Honda News' descriptive use of *standard* prohibit choosing A by elimination. This is **not** permission to insert `CRF1100A`, `CRF1100AR` or `CRF1100LR` into the catalog. A future gate needs an explicitly scoped Honda one-to-one code/trim/year/market or VIN crosswalk; absent that, retain the unresolved exact identity.

## 12. D01 consequence

T-AT remains **outside a verified exact-configuration D01 component packet**. The new MotoPub code/destination evidence improves lead quality but does not approve `GLOBAL`, exact A1-code identity, Standard semantics, parts fitment, primary domains or installation. Do not carry manual-owner-document statements into a core parts diagram claim. Preserve the earlier pilot as dated audit context; do not silently upgrade its accepted status or change D03. Stop the bounded code search unless a specifically identified manufacturer code/market/VIN cross-reference is available.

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