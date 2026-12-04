# Health V2 — T-N5 final identity resolution gate

## 1. Objective

**Read-only, bounded identity search (28 September 2026).** Test whether an authoritative publication explicitly connects **`EX500GRFAL`** to the *entire* RAHAL search target Kawasaki / Ninja 500 / 2024 / 451cc / Standard / `GLOBAL` / `en`. This is a decision about **exact target identity**, not an edit to the catalog, a universal model-code decoder, or a motorcycle-specific VIN determination. The target is stored in the internally imported catalog (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36,59,77-96`). The [previous model-code inquiry](health-v2-d01-t-n5-model-code-resolution.md) and [D03 gate](health-v2-d03-t-n5-authentication-gate.md) remain separate reports. No component, installation, condition, supersession or Health claim is reviewed here.

## 2. Existing established facts

The Kawasaki Motors Corp., U.S.A.-authored [public stop-sale notice M1](https://static.nhtsa.gov/odi/rcl/2025/RCMN-25V146-1432.pdf), hosted by the US National Highway Traffic Safety Administration (NHTSA), contains a **single table row** headed `Year / Model Name / Model Code / Eligibility` with `2024 / NINJA 500 ABS / EX500GRFAL / Verify using VIP in K-Dealer.` The same-row **year, model name with ABS qualifier and model code** are the established narrow mapping. This notice does **not** state the code's displacement, `GLOBAL` applicability, all-market effectivity or equality to the RAHAL label “Standard.” The eligibility instruction is not an individual VIN finding. The [regulator acknowledgment](https://static.nhtsa.gov/odi/rcl/2025/RCAK-25V146-1640.pdf) and [manufacturer-filed report](https://static.nhtsa.gov/odi/rcl/2025/RCLRPT-25V146-9629.PDF) corroborate the US recall/issuer context but not the exact code's missing fields. The earlier D03 result remains **`D03_PARTIALLY_VERIFIED`**; M1's strong scoped row does not retroactively authenticate every D03 pilot source.

## 3. New sources searched

This pass searched the **exact code** together with `451`, `451cc`, displacement, “Standard,” ABS, market/country/US/GLOBAL and homologation within manufacturer-controlled Kawasaki domains and government-hosted manufacturer/regulatory publications. Searches only **located candidates**; search snippets, third-party code/valuation sites and scraped catalogs were **not evidence**. Each retained finding below came from opening the public source. The following is the final *bounded* source map; “no match” means no explicit connection was found in the **inspected public material**, not proof that no private/other publication exists.

| Priority / source inspected this pass or reconfirmed | Exact-code identity contribution; limitation |
| --- | --- |
| **1/4 — M1 [Kawasaki-authored model-code table in NHTSA public archive](https://static.nhtsa.gov/odi/rcl/2025/RCMN-25V146-1432.pdf)** | Exact same-row **2024 / NINJA 500 ABS / EX500GRFAL**. No displacement or market/effectivity column; US notice scope. |
| **2 — [Kawasaki 2024 Ninja 500 parts index, P1](https://www.kawasaki.com/en-us/owner-center/parts/2024/ex500grfal)** and [official manual listing, K4](https://www.kawasaki.com/en-us/owner-center/service-manuals/2024/EX500GRFAL) | P1 visible heading “2024 Ninja 500”; K4 visible heading “2024 Ninja 500 ABS.” URL includes code, but page headings **do not** supply displacement, global territory or an official “Standard = ABS” equivalence; K4 is *only* a listing. |
| **3 — [Kawasaki 2024 Ninja 500 specification sheet](https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2024-ninja-500)** and [Kawasaki US release, P4](https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/765/2055db99-775c-4aed-977e-01e12a0a1c8e.pdf) | Each describes **451cc** for a Ninja 500 offering/model family; neither opened extract mentions `EX500GRFAL`. The spec sheet mentions ABS and non-ABS values but is not an exact-code designation table. |
| **4 — [US regulator acknowledgment](https://static.nhtsa.gov/odi/rcl/2025/RCAK-25V146-1640.pdf), [manufacturer-filed recall report](https://static.nhtsa.gov/odi/rcl/2025/RCLRPT-25V146-9629.PDF)** | US issuer/campaign and EX500G/H/J *family* context. Neither explicitly supplies the full code with displacement, geographic validity or “Standard” equivalence. |
| **5 — [Kawasaki public VIN/manual lookup](https://www.kawasaki.com/en-us/owner-center/service-manuals)** | VIN/HIN search is offered but no public chart with exact code/engine/territory in the inspected page; no VIN was provided or queried. Targeted searches of Kawasaki global/European official sites and publicly indexed regulatory/homologation material found **no opened exact-code document** establishing missing fields. |

No paywalled manual, private dealer system, paid certificate, restricted VIN record or licensed catalog was acquired or bypassed. No third-party result is promoted to a source. This is a **negative result limited to the named, publicly inspectable avenues**.

## 4. Exact-code displacement evidence

**Question A — `EX500GRFAL → 451cc`: NOT ESTABLISHED.** M1's row gives code/year/model/ABS, but **no engine or displacement**. P4's “2024 NINJA 500 HIGHLIGHTS” and the manufacturer spec sheet's “Displacement” entry state **451cc** without the exact code. Joining the row to the model-family literature would be an **inference**, expressly disallowed by this gate. The US recall report uses broader EX500G/H/J families rather than the full code plus engine. No inspected official model-code sheet or regulator-hosted Kawasaki table directly paired **this exact code** with 451cc. This does not assert the actual motorcycle has some other displacement; the requested code-level fact is **UNRESOLVED**.

## 5. Exact-code market/effectivity evidence

**Question B — code → country/region: US notice context confirmed, territorial validity UNRESOLVED.** M1 is issued by Kawasaki Motors Corp., **U.S.A.** and retained in a US regulator's archive; that establishes where the *notice* applies. It does not explicitly define the code's sales territory, country of homologation, entire affected VIN population or an exclusive US designation. M1 instructs dealer-system verification of individual notice eligibility. P1/K4 are on `/en-us/` pages; a regional website's address is **not** a model-code effectivity statement. **Question C — valid across multiple markets: NOT ESTABLISHED.** No inspected OEM cross-market or homologation table names `EX500GRFAL` and multiple territories/effective ranges. Neither “US-only” nor “worldwide” is inferred.

## 6. Variant/trim equivalence evidence

**Question D — meanings:** M1 explicitly calls the exact code **`NINJA 500 ABS`**. P1's shorter “Ninja 500” heading omits a qualifier but **does not refute** ABS. K4 labels the code-context manual listing “Ninja 500 ABS,” without publishing the underlying manual's contents. P4 and the spec sheet distinguish ABS-related offerings or values at a **family/offer** level; none defines RAHAL's catalog word `Standard`. An OEM model name, a short generic page heading and an internal import value are **different kinds of labels** and must not be silently merged.

**Question E — `Standard` legitimately represents OEM `NINJA 500 ABS`: NOT ESTABLISHED.** There is no reviewed Kawasaki declaration, nor a documented RAHAL catalog policy, equating these terms. As an **exact OEM trim claim**, the catalog's `Standard` conflicts with M1's explicit `ABS` qualifier. If “Standard” was intended internally to encompass ABS, that *possible internal interpretation* requires a separate authorized catalog review; it is **not** an OEM equivalence finding. The code was not shown to be SE, nor was a generic “Ninja 500” label proven non-ABS.

## 7. GLOBAL evidence

**Question F — classification:** `GLOBAL` is **present as an internally imported RAHAL catalog value**, not supported by an explicit OEM code-level global declaration (`lib/db/migrations/0035_clean_global_motorcycle_catalog.sql:22-36,59,77-96`). For exact OEM applicability it is **UNSUPPORTED BY INSPECTED EVIDENCE / UNRESOLVED**, *not* established false and *not* partially proved worldwide by M1's US regulatory scope. It may be a repository catalog abstraction; its intended coverage and authorization are **not defined by these OEM publications**. A future broader-scope claim would require an official model-code/effectivity source covering each claimed market or an explicitly reviewed equivalence, not a US-to-GLOBAL promotion.

## 8. Conflict analysis

| Claims retained as issued | Classification / needed resolution |
| --- | --- |
| M1 exact-code `NINJA 500 ABS` vs RAHAL imported `Standard` | **Explicit catalog identity conflict at exact-trim label level.** Do not rename, retire or reinterpret either here. Determine RAHAL's intended meaning of Standard and obtain accountable catalog/OEM scope review before reusing T-N5 as an exact target. |
| P1 “2024 Ninja 500” vs M1 “2024 NINJA 500 ABS” and K4 “2024 Ninja 500 ABS” | **Different label granularity**: unqualified P1 heading is not evidence of non-ABS. M1 supplies the explicit code-to-ABS table row. |
| P4/spec-sheet family `451cc` vs M1 exact code with no displacement | **Missing code-level bridge**, not an opposing engine specification. Preserve both claims and their different scope. |
| RAHAL `GLOBAL` vs US-site/US-notice context | **Effectivity/scope gap**, not evidence that the code is necessarily US-exclusive. An internal global category is not an OEM worldwide claim. |

No default to newest-looking document, generic model family, inferred SKU characters or third-party code database.

## 9. Seven-field final identity matrix

Statuses refer to whether the **exact code-to-RAHAL value** is substantiated in the inspected evidence. A “confirmed” narrow row is **not** a complete seven-field manufacturer approval.

| Field / repository value | Final finding for `EX500GRFAL` | Basis |
| --- | --- | --- |
| Kawasaki | **CONFIRMED, issuer/notice scope** | M1 names Kawasaki Motors Corp., U.S.A. and includes the code row. |
| Ninja 500 | **CONFIRMED, with ABS qualifier** | M1 says **NINJA 500 ABS** in the same code row. |
| 2024 | **CONFIRMED** | M1 says 2024 in the same code row. |
| 451cc | **UNRESOLVED for exact code** | Family literature only; M1 omits displacement. |
| Standard | **CONFLICTS WITH OEM EXACT LABEL** | M1 says ABS; no reviewed Standard↔ABS equivalence or internal bucket definition. |
| `GLOBAL` | **UNRESOLVED / OEM support NOT FOUND** | US notice and portal do not give worldwide model-code effectivity. |
| `en` | **ENGLISH SOURCE CONFIRMED; CODE-LOCALE RELATION UNRESOLVED** | Inspected materials are English; they do not define a globally valid language dimension for the code. |

**The complete Kawasaki / Ninja 500 / 2024 / 451cc / Standard / GLOBAL / en identity is not an accepted exact OEM configuration.**

## 10. Evidence quality and provenance

M1 is a Kawasaki-authored notice held in a **US government archive**, with an explicit table row instead of a code inferred from URL formatting. At the preceding [model-code gate](health-v2-d01-t-n5-model-code-resolution.md), direct retrieval returned HTTP 200 `application/pdf` (48,407 bytes), SHA-256 `77c4e2c622d47a66df4dd121a493f3732ef79259b16137b3d295bcc2c28f85e0`. That **retrieval fingerprint** identifies inspected bytes; it is not a manufacturer digital signature, global homologation certificate, universal model-code decode, or independent VIN check. The NHTSA acknowledgment and manufacturer's filing contextualize the recall, while M1's model-code row provides the **narrow** positive claim. Separate Kawasaki spec/release materials provide *family-level* displacement only. The earlier D03 `www.kawasaki.com` curl self-redirect limitation remains documented in the [D03 report](health-v2-d03-t-n5-authentication-gate.md) and is not silently treated as full authentication. No copyrighted manual/PDF is committed; only short observations, identifiers and lawful source links appear here.

## 11. Search stopping rule

The bounded public search has covered (1) exact-code OEM-authored table material, (2) Kawasaki parts/manual listing context, (3) manufacturer model specification and press material, (4) government-hosted OEM/regulatory submissions, (5) public VIN lookup and targeted manufacturer global/European/homologation leads. No opened eligible source explicitly states **code + 451cc**, **code + worldwide or enumerated market effectivity**, or **OEM ABS = RAHAL Standard**. Additional broad web searching or joining snippets would not meet the no-inference rule, so **stop this public identity search now**. Reopen only on a specifically identified authoritative code-level specification/homologation edition, a lawfully accessible authorized VIN/model-code record relevant to the claim, or an accountable clarification of the repository's `Standard`/`GLOBAL` semantics. Inaccessible materials are **unknown**, not negative evidence of nonexistence.

## 12. Final identity decision

**`IDENTITY_PARTIALLY_RESOLVED_CONFLICT_REMAINS`**. The exact OEM-authored table positively establishes **2024 Ninja 500 ABS** for `EX500GRFAL`, so “not resolved” would discard a material finding. The engine, territorial effectivity and internal-label equivalence remain unresolved; **Standard is in explicit catalog identity conflict with the OEM ABS label**. `IDENTITY_EXACTLY_RESOLVED` is not permissible. No automatic retirement, rewrite or acceptance follows.

**Advisory recommendation: `FLAG_IDENTITY_CONFLICT`.** This makes the known trim mismatch visible to the later catalog owner/reviewer while preserving the row and search history. It is a recommendation **only**; no flag or catalog change is implemented in this task. `KEEP_PENDING_REVIEW` alone understates the explicit mismatch; `RETIRE_SEARCH_TARGET` would prematurely discard a partly verified code identity without authorized remediation.

## 13. D01 consequence

T-N5 **cannot currently be treated as the exact seven-field OEM configuration search target** represented by the stored Standard / `GLOBAL` row. Retain the bounded findings for later review, but do not promote T-N5 to accepted design/configuration evidence or infer missing fields from the family label. D01 global closure remains open. This identity decision does not modify or supersede D03, and it makes no claim about an installed motorcycle.

D01 global closure: OPEN

D02: OPEN

D03: D03_PARTIALLY_VERIFIED

Catalog row changed: NO

Production code changed: NO

Component profile created: NO

Primary domain approved: NO

Actual installation accepted: NO