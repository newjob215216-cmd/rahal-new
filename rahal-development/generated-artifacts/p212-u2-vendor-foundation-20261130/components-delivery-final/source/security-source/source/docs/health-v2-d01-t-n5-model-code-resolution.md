# Health V2 — T-N5 OEM model-code resolution

## 1. Target

**Read-only exact-code inquiry, checked 28 September 2026.** Determine whether OEM-controlled material explicitly maps **`EX500GRFAL`** to the seven fields of RAHAL's T-N5 row: Kawasaki / Ninja 500 / 2024 / 451cc / Standard / `GLOBAL` / `en` (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:59,77-96`). The row is internally imported catalog data, **not** an OEM-certified mapping (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36`). This report does not assess component domains, assemblies, installation, profiles or Health. It follows, but does not overwrite, the [D03 gate](health-v2-d03-t-n5-authentication-gate.md)'s `D03_PARTIALLY_VERIFIED` decision.

## 2. Sources searched

Only **opened OEM publications, an OEM-authored notice hosted by a US regulator, and its regulator provenance context** inform the findings. Search results served to *locate* sources, never to prove facts. No third-party sellers, marketplaces, scraped fiches, forums or unofficial VIN decoders are evidence.

| Priority / opened source | Purpose and result |
| --- | --- |
| **1. Official model-code listing: [Kawasaki Motors Corp., U.S.A. stop-sale notice](https://static.nhtsa.gov/odi/rcl/2025/RCMN-25V146-1432.pdf)** (OEM-authored, regulator-hosted; designated **M1**) | The notice's **“Year / Model Name / Model Code / Eligibility” table**, exact row `2024 / NINJA 500 ABS / EX500GRFAL / Verify using VIP in K-Dealer.`, explicitly connects code, model year and ABS model name. Issuer footer: Kawasaki Motors Corp., U.S.A. Public archive, not an OEM site's editorial web page. It gives **no** 451cc or `GLOBAL` mapping. |
| **2. Official parts index [P1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal)** and [manual *listing* K4](https://www.kawasaki.com/en-us/owner-center/service-manuals/2024/EX500GRFAL) | P1 heading “2024 Ninja 500”; K4 heading “2024 Ninja 500 ABS.” Both URLs use code as a selector but neither page's visible heading spells the code out as a *model-code table*. K4 is a listing, **not** an inspected service manual. M1 resolves the previously ambiguous trim **for the scoped OEM notice row**, not by inferring from either URL or heading. |
| **3. Official [VIN/manual lookup portal](https://www.kawasaki.com/en-us/owner-center/service-manuals)** | Offers VIN/HIN search, but no reviewed public code-to-displacement, trim or global-market chart for `EX500GRFAL`. No particular bike's VIN was supplied or checked. |
| **4. Official regional/homologation context: [NHTSA recall acknowledgment](https://static.nhtsa.gov/odi/rcl/2025/RCAK-25V146-1640.pdf) and [Kawasaki's filed recall report](https://static.nhtsa.gov/odi/rcl/2025/RCLRPT-25V146-9629.PDF)** | Acknowledgment dated **2025-03-11** names Kawasaki, recall **25V-146**, and 2024 Ninja 500, but **does not contain exact code**; the manufacturer's filed report, submitted **2025-03-06**, names EX500G/H/J **families**, not full `EX500GRFAL`. They contextualize M1's US regulator archive and issuer; they do **not** establish a worldwide code definition. |
| **Separate model-family-only leads: [P4 press release](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) and [Kawasaki's 2024 Ninja 500 specification sheet](https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2024-ninja-500)** | Each describes **451cc** in 2024 Ninja 500-family material, but neither inspected extract prints **`EX500GRFAL`**. Neither is an exact-code displacement or global-market certificate; the specification sheet also lists both ABS and non-ABS values, so its title is not a code-level trim mapping. |

## 3. Exact OEM model-code mapping evidence

**Decisive scoped claim:** M1's first table contains an explicit **single-row association**: `Year: 2024; Model Name: NINJA 500 ABS; Model Code: EX500GRFAL`. This is not assembled by joining P1 and P4, nor decoded from letters in the model code. M1 is a public PDF bearing **KAWASAKI MOTORS CORP., U.S.A.** in its footer, retrieved from `static.nhtsa.gov/odi/rcl/2025/RCMN-25V146-1432.pdf`. The regulator-hosted [25V-146 acknowledgment](https://static.nhtsa.gov/odi/rcl/2025/RCAK-25V146-1640.pdf) and [manufacturer-filed report](https://static.nhtsa.gov/odi/rcl/2025/RCLRPT-25V146-9629.PDF) corroborate issuer/recall context, **not every field of the table**. M1 returned HTTP **200 application/pdf**, **48,407 bytes** at inspection; a retrieval-only SHA-256 is `77c4e2c622d47a66df4dd121a493f3732ef79259b16137b3d295bcc2c28f85e0`. This identifies the checked bytes, **not** a publisher signature or a permanent edition. HTTP Last-Modified was **2025-03-12**; no printed issue/revision date was established for M1, so this is not an asserted effective date.

The table is within a **US stop-sale notice**, not a universal model catalog. Its “Eligibility” column says **“Verify using VIP in K-Dealer.”** Code inclusion **does not** prove that every specific motorcycle with that code is in the affected VIN population, and no individual VIN was checked. Do not use this notice as a service or component-condition claim.

## 4. Seven-field mapping table

Statuses address the **exact-code OEM claim**; publication language and source geography are not silently promoted to product configuration. “Confirmed” means explicit OEM-authored row evidence within **M1's stop-sale scope**, not global D01 closure.

| RAHAL field / value | Exact-code status | Evidence and boundary |
| --- | --- | --- |
| Manufacturer: **Kawasaki** | **CONFIRMED, notice scope** | M1 footer identifies Kawasaki Motors Corp., U.S.A. as issuer of the model-code table; regulator archive provides an independent hosting context. |
| Model: **Ninja 500** | **CONFIRMED, notice scope** | M1 *same row* gives `NINJA 500 ABS`; “Ninja 500” is explicitly in that name, with the **ABS qualifier retained**, not omitted. |
| Model year: **2024** | **CONFIRMED, notice scope** | M1 *same row* gives `2024`. |
| Engine/displacement: **451cc** | **UNRESOLVED for exact code** | M1 does not state displacement; P4 and specification sheet state 451cc for model-family material **without the code**. No cross-document inference. |
| Variant: **Standard** | **CONTRADICTED as an exact OEM trim label in this notice** | M1 expressly labels `EX500GRFAL` **`NINJA 500 ABS`**, not “Standard.” If RAHAL's “Standard” is intended as a *generic* bucket including ABS, that equivalence is **UNRESOLVED** and must be separately defined; it cannot be assumed. The current exact-seven-field Standard mapping is not approved. |
| Market: **`GLOBAL`** | **UNRESOLVED** | M1 is a **US issuer/regulator notice**; it does not assert `GLOBAL` model-code applicability or enumerate all markets. Inclusion in a US stop-sale list establishes at most a US regulatory context, not worldwide coverage. |
| Language: **`en`** | **CONFIRMED only as inspected publication language; code→locale UNRESOLVED** | M1 and the cited Kawasaki pages are in English. An English notice is not an OEM declaration that the code has a globally stable `en` product-language identity. |

**Net result:** some same-row fields are positively established, one exact trim claim conflicts with the target, and required displacement/market fields are not explicitly established. The complete seven-field mapping is **not** confirmed.

## 5. Standard vs ABS vs SE resolution

The prior [D03 gate](health-v2-d03-t-n5-authentication-gate.md) held P1's generic “Ninja 500” heading, K4's “Ninja 500 ABS” heading and P4's separate ABS/SE descriptions apart. **M1 now directly links `EX500GRFAL` to `NINJA 500 ABS`** in an OEM-authored table. This supports **ABS in that notice's model-name scope**, independently of K4's label. It does **not** say that the code is `SE`, that all years/markets use the same code meaning, or that a particular VIN has ABS installed or is recall-eligible. M1 uses different rows for named KRT and SE editions; they are not inherited into `EX500GRFAL`. There is **no reviewed manufacturer statement equating “Ninja 500 ABS” with RAHAL's `Standard` variant**. Do not erase the ABS qualifier just because P1's heading omits it.

## 6. Market resolution

M1 was issued by **Kawasaki Motors Corp., U.S.A.** and is hosted in a **US NHTSA safety-recall archive**. The 25V-146 acknowledgment is US regulatory context. This is evidence that the code was **listed in a US-issued notice**, not an affirmative statement of all countries to which `EX500GRFAL` applies. No opened OEM-controlled document asserts `GLOBAL`, a cross-market equivalence, or a seven-field international configuration. `GLOBAL = UNRESOLVED`; US context must not be relabeled globally valid.

## 7. Engine resolution

[P4](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf), “2024 NINJA 500 HIGHLIGHTS,” and the [manufacturer specification sheet](https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2024-ninja-500), “Displacement,” both state **451cc** at the *model-family/spec-sheet level*. The opened M1, P1, K4, and VIN lookup page **do not explicitly pair `EX500GRFAL` with 451cc**. Thus `EX500GRFAL → 451cc = UNRESOLVED` under the requested no-inference rule, even if a family-level cross-reference might appear plausible. An OEM model-code-specific engine declaration or verified equivalence is needed.

## 8. Source authentication status

The M1 PDF's direct HTTP **200**, `application/pdf` type, source URL under the US regulator archive, exact table row and Kawasaki issuer footer are **stronger provenance for that narrow row** than either a site heading or a search snippet. The distinct [regulator acknowledgment](https://static.nhtsa.gov/odi/rcl/2025/RCAK-25V146-1640.pdf) identifies Kawasaki as the submitter for **25V-146**; the [manufacturer-filed report](https://static.nhtsa.gov/odi/rcl/2025/RCLRPT-25V146-9629.PDF) provides family context. Limits: no OEM digital signature/edition attestation was verified; NHTSA's hosting authenticates a public archive entry, **not** complete global homologation, all VIN eligibility, or a source revision for other markets. The direct-shell self-redirect discrepancy on `www.kawasaki.com` pages described in the [D03 gate](health-v2-d03-t-n5-authentication-gate.md) remains; it does **not** affect M1's independently retrieved HTTP 200, and does **not** thereby authenticate P1/K4/P4 as a single merged claim. **D03 overall remains `D03_PARTIALLY_VERIFIED`** pending its separate wider authentication gate. No copyrighted document has been copied into the repository: only links, metadata, a short table-row observation and the retrieval digest appear here.

## 9. Conflicts

1. **Exact trim mismatch:** the imported T-N5 row says `Standard`, whereas M1's same-code OEM row says `NINJA 500 ABS`. Record both unchanged. Whether an internal “Standard” bucket could legitimately include ABS is **undocumented**, so do not silently normalize them. K4's ABS heading now agrees with M1's label, but K4 was not used to prove it.
2. **Different document granularity:** P1 calls the page “2024 Ninja 500” (omits trim); this is **not by itself a denial of ABS**. P4 and the specification sheet give 451cc without the exact code; their family-level claim is **not a code-level contradiction**, just insufficient specificity.
3. **Regional versus imported scope:** M1's US-issued notice does not affirm the imported `GLOBAL` target. This is a **scope gap**, not proof the code is exclusively US. Do not choose the newest-looking document or a bare title to reconcile it.

## 10. Final mapping decision

**`OEM_MAPPING_PARTIALLY_CONFIRMED`**. An OEM-authored, regulator-hosted table positively maps `EX500GRFAL → 2024 / NINJA 500 ABS` in the notice's scope. That resolves a meaningful subset of the identity question and makes `OEM_MAPPING_UNRESOLVED` too coarse, but **does not** certify `EX500GRFAL → 451cc / Standard / GLOBAL`. In fact, `Standard` as an exact OEM trim label conflicts with the explicit ABS name. `EXACT_OEM_MAPPING_CONFIRMED` is prohibited. Required follow-up for the full target: an authoritative code-specific displacement and market/effectivity statement, and a reviewed decision whether the imported `Standard` row represents a mismatched or intentionally broader internal classification. **No catalog value is edited here.**

## 11. D01 consequence

M1's code/ABS/year/name association is a **new, narrow OEM mapping lead for D01 review**, not a global closure or permission to treat the repository's Standard / `GLOBAL` row as OEM-verified. Keep the original pilot's claims and the D03 overall outcome separate. Qualified reviewers must reconcile the variant mismatch and missing exact-code displacement/worldwide scope before admitting the T-N5 configuration. The notice's K-Dealer VIN check is only an eligibility instruction, not a bike-specific installation fact. No Health or profile implications are calculated.

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

No production formula changed.

No component profile created.

No primary domain approved.

No actual installation accepted.