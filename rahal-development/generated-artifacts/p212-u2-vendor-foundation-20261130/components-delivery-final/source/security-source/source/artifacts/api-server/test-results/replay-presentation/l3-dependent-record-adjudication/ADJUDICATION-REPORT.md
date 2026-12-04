# L3 dependent-record adjudication — READ ONLY

## 1. Decision by record type; no closure

The accepted ownership correspondence is an input to this audit, not reopened work. The saved focused extension remains **19/19 passed**. No tests, ownership model, comparator, calculator or live scenario were executed here.

**Mixture by record type and proof dimension:**

| Record / dimension | Decision | Evidence limit |
|---|---|---|
| Initial-A Health snapshot | A — unique source-grounded materialization relation; admitted by existing model | Literal fingerprint equal; original hash-update bytes absent, so cryptographic/canonical-input validation remains C |
| Returned-A Health snapshot | A — unique structural/materialization candidate, not admitted full identity correspondence | Literal fingerprints genuinely differ; full original-input/derivation claim is C; this is not evidence of a product corruption |
| Initial-A categories | A — ten unique rows under the existing admitted snapshot FK family | Parent original hash-preimage validation remains unproved; category UUID/FK strings differ literally |
| Returned-A categories | A — conditional structural candidate family only; C — full parent/FK admission | Ten exact payload counterparts exist, but returned snapshot admission is blocked; no new accepted category aliases |
| Six ownership transfer audit records | A — existing typed ownership-transfer-audit namespace | No audit-specific digest; original acceptance-receipt cryptographic obligations remain separate and unproved |
| Motorcycle history source events | Empty in all captured states; no nonempty correspondence established | This is a Health input table, not a snapshot child; nonempty namespace/operation-hash proof is not demonstrated by L3 |
| Dedicated Health-calculation audit records | Not implemented in inspected Health producer; none evidenced here | Do not manufacture a HEALTH_CALCULATED namespace or generic audit UUID mapping |
| Other schema epoch-dependent tables and their children | C — not captured by this harness | Not captured is not proof of empty tables or valid correspondence |

**No global A/B/C verdict is forced.** The returned fingerprint field has a real literal inequality, not an aliasable allocation difference. That observation is distinct from claiming a genuine product mismatch. No inspected paired snapshot/category result payload mismatch was found; original input identity and cryptographic validation remain unproved.

**L3 remains NOT PASS. Global bounded 15 remains 11 PASS / 4 FAIL / 0 BLOCKED / 0 ADJUDICATION_REQUIRED.** No L4 work.

## 2. Exact evidence and source inspected

Saved execution/proof artifacts:

| File | SHA-256 |
|---|---|
| artifacts/api-server/test-results/replay-presentation/L3.json | 4c4c39966e68c2e11dfa4ba294094619c689738e0a2f46da4d29b95e18661322 |
| artifacts/api-server/test-results/replay-presentation/environment.json | 15441f583d2b2e0ea87543e18ae070c064be34ffa4deed14003ec4ef5191f693 |
| artifacts/api-server/test-results/replay-presentation/l3-epoch-extension-focused/L3.proof.json | 4e992317fb67e156a40ab65d5b85022bdb5521d32f818c96ef41a643e170718c |
| artifacts/api-server/test-results/replay-presentation/l3-epoch-extension-focused/ownership-only.proof.json | cef39b08fb241374ee8fd5df88dacadcc987394c6b5802ca0a2b5214b8940b71 |
| artifacts/api-server/test-results/replay-presentation/l3-epoch-extension-focused/runner.json | 50e039dbdbdf11c2ac815d81ec56ef26a53197f24bf25660df2395056f408aca |
| artifacts/api-server/test-results/replay-presentation/l3-ownership-epoch-adjudication/EVIDENCE.json | a2c4321f7e2ed6735f20ec05f2e93e9294ef008eb965f00010bf1bdfb76b5248 |

The current saved L3.proof.json is the completed ownership-focused run's whole-proof output, not a new run and not the older correspondence-focused proof. Its existing incomplete verdict is retained.

Material code/DDL inspected:

- healthIntelligence.ts:47 (native JSON/SHA-256); 56–74 (DTO redaction); 85–91 (current epoch); 117–130 (service/history inputs); 149–160 (fingerprint dependencies); 167–206 (lookup, allocation and atomic snapshot/category persistence); 325–339 (current-epoch ordered history).
- healthEngine.ts:8–12 and 165 (9.0.0 and ten logical categories; pure result production).
- schema/rahal.ts:1600–1645 (snapshot/category fields and indexes); 949–972 (history source/operation hash); 1234/1262, 1301/1325, 1358/1368 (component epoch links); 1655–1689 and 1701–1740 (shares/listings).
- migrations/0012_phase9_health_snapshots.sql:1–48 (keys, unique indexes and mutation guards), 0015_compat_health_snapshot_ownership.sql (compatibility ownership backfill, not original lineage proof), 0036_authorized_health_snapshot_purge.sql (authorized purge exception), 0014_third_reavers.sql (listing operations/digests and listing epoch FK), 0057_component_lifecycle.sql and later lifecycle hardening/privacy migration definitions.
- replayPresentationHarness.ts:123–140, corresponding original-execution source 113–130 (Health/history GETs precede state collection; full category query; no hash-update-byte capture). No harness was run.
- replayPresentationCorrespondence.ts:217–280 (materialization candidates, literal fingerprint guard and categories); replayPresentationOwnershipAudit.ts:106–165 (supported audit namespace, unique typed roles); replayPresentationProof.ts:121–139 (independent original-preimage and exact-digest checks).
- ownership.ts:466–473 and 487–509 (retirement, listing archival, component provenance privacy/epoch transfer); 530–540 (ownership audit producer); syncPrimitives.ts:59–67 (native audit UUID allocation).

Historical execution and current source are byte-identical for Health producer, calculator, audit UUID allocator and schema:

| Source | Current SHA-256 | Historical SHA-256 | Same bytes |
|---|---|---|---|
| artifacts/api-server/src/routes/healthIntelligence.ts | 226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de | 226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de | true |
| artifacts/api-server/src/lib/healthEngine.ts | 38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b | 38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b | true |
| artifacts/api-server/src/lib/syncPrimitives.ts | ca534838211bb273efefea513a8442784ca5920df5a538aedadb16192e833d96 | ca534838211bb273efefea513a8442784ca5920df5a538aedadb16192e833d96 | true |
| lib/db/src/schema/rahal.ts | e79ef15bbfb684085af168e7d2440a2cf7cdd120b2a049b37854d5035d0698eb | e79ef15bbfb684085af168e7d2440a2cf7cdd120b2a049b37854d5035d0698eb | true |

This audit does not generalize present code into historical serializer evidence. Source explains consumption/allocation; it does not supply original hash-update bytes.

## 3. Dependent-record inventory and correspondence graph

Captured per leg: **2 health_snapshots, 20 health_category_results (capture key categories), 6 audit_logs (capture key audit), 0 motorcycle_history_events**. Rows recur unchanged across saved captures; unique IDs are counted once, not once per observation.

Source-grounded graph:

    proved original-A epoch → initial-A snapshot candidate → 10 logical category children
    proved B epoch          → no snapshot captured in this A-actor scenario
    proved returned-A epoch → returned-A snapshot candidate → 10 logical category children

    proved issuance/acceptance + predecessor/successor epochs
        → three exact-role ownership audit children per transfer (six total)

    active motorcycle_history_events / maintenance_records
        → upstream Health input and native fingerprint material, not snapshot children

The successful Health GET **after** a transfer is the snapshot materialization producer; transfer acceptance does not itself insert a Health snapshot. The harness then captures DB rows. Repeated GETs reuse each native key. First-seen row/request brackets and current-epoch membership support a unique materialization candidate, not an independently captured SQL insertion receipt. The first baseline has no prior captured snapshot table, so prebirth absence there is **not independently captured**. Returned snapshots are absent in the preceding captured state and present afterward. These limits are explicit in EVIDENCE.json.

No B snapshot is captured because the recorded A actor's Health/history requests return 404 while B owns. This does not establish that B could never calculate its own snapshot.

Snapshot.ownership_epoch is a **logical producer/query link**, not a declared direct ownership FK in the inspected Health schema/DDL. Snapshot.motorcycle_id and category.snapshot_id have declared FKs. The logical epoch/start/current-owner chain is independently checked from captured rows and producer/access code; it must not be inferred solely from a column's name.

## 4. Snapshot facts, exact semantics and forward/reverse uniqueness

For each proved epoch, require its motorcycle, actual materialization/request bracket, native calculation version, exact ownership start and exact calculation timestamp. Both directions yield exactly one candidate in this capture. Full coverage: two populated candidate pairs; zero/zero B rows. Root/returned stages are identified from already-proved lifecycle relations, never fixture labels, UUID ordering or result similarity.

| Lifecycle role | Control snapshot UUID | Query snapshot UUID | Control epoch | Query epoch | Version | Exact stored calculated_at | Candidates forward / reverse | Existing model admits |
|---|---|---|---|---|---|---|---|---|
| checkpoint-root | 8dce2442-f9e7-447e-881d-bd6fece89cba | ed0de096-b389-4bbf-82f4-f79e137963e1 | 63758019-57ea-4fac-9385-84b0fb2101e4 | 63758019-57ea-4fac-9385-84b0fb2101e4 | 9.0.0 | 2026-10-03T18:00:25.690Z | 1 / 1 | true |
| return-acceptance-successor | 410eb7b8-a736-472b-b588-bed94aa9f8f3 | 4d69935a-a4ff-4237-9ea4-93dabbcc1932 | 760c3431-1f8e-479b-ab7c-036cb0cf72c2 | ce12f10b-80ef-4971-8072-5c9ed1602626 | 9.0.0 | 2026-10-03T18:00:25.690Z | 1 / 1 | false |

All nonidentity/result fields compare exactly: motorcycle_id, ownership_started_at, calculation_version, calculated_at, overall_score including null, overall_status, evidence_coverage, confidence, warnings, positive_factors, negative_factors, missing_evidence and source_references. Arrays preserve content/order. Both snapshots' result payloads are insufficient-evidence / null score / zero coverage and confidence; equality of those results is not input-identity equality.

Each raw ownership_epoch is retained and checked against its already-proved scoped epoch relation. Each raw input_fingerprint is retained as an independent literal/digest obligation, not treated as an allocation field. Snapshot UUIDs are independently allocated at healthIntelligence.ts:181; created_at is native DB metadata, not a matching key:

| Role | Control created_at | Query created_at | Snapshot UUID literally equal | Epoch string literally equal | calculated_at literally equal | created_at literally equal |
|---|---|---|---|---|---|---|
| checkpoint-root | 2026-10-03T17:59:25.878Z | 2026-10-03T17:59:27.581Z | false | true | true | false |
| return-acceptance-successor | 2026-10-03T17:59:26.194Z | 2026-10-03T17:59:27.843Z | false | false | true | false |

The two stages have the **same frozen calculated_at and version**, so timestamp/version alone would produce two candidates per leg. Initial-A's final ended_at even equals its snapshot calculated_at after the subsequent transfer. Retrospective half-open interval membership would therefore misidentify that legitimate initial snapshot. Use current-epoch state at materialization and the actual transaction/request sequence, not timestamp containment or the compatibility migration's heuristic fallback.

Health/history DTOs intentionally omit physical snapshot IDs, fingerprint and source-reference identity (healthIntelligence.ts:56–65). Matching public output cannot recover their identity. The stored capture spells calculated_at **2026-10-03T18:00:25.690Z**; the saved history DTO spells it **2026-10-03 18:00:25.69+00**. Exact comparisons are within each captured representation across legs, not a global time-format normalization. Ordered final history DTOs are equal and contain one current-epoch snapshot; the old initial snapshot remains persisted but is excluded from returned-owner current history.

## 5. Native input identity, keys, digests and original preimages

| Role | Exact control input_fingerprint | Exact query input_fingerprint | literalDigestEqual | Original per-leg validation | Derivation status |
|---|---|---|---|---|---|
| checkpoint-root | b1b93947548ae2108afb1729b3190c6c092d00f56bb8a2baa95e9205345b4f95 | b1b93947548ae2108afb1729b3190c6c092d00f56bb8a2baa95e9205345b4f95 | true | control null / query null | DERIVATION_UNPROVEN |
| return-acceptance-successor | 5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68 | c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1 | false | control null / query null | DERIVATION_UNPROVEN |

Native fingerprint recipe: motorcycle revision/mileage; raw ownership epoch/start; Phase 7 maintenance calculation output excluding asOf; safe evidence identifiers/provenance/category/health/times/mileage; ordered active history event types; calculation version; UTC bucket (healthIntelligence.ts:149–160). Raw epoch UUID is directly consumed. Different returned epoch strings make those input materials nonidentical; different observed hashes are source-consistent, not a proof of hash injectivity or proof of complete own-input validity.

The snapshot uniqueness key is **(motorcycle_id, calculation_version, input_fingerprint)**, not semantic lifecycle role and not ownership_epoch alone (schema:1620). Native lookup additionally checks ownership_epoch; creation/re-read are owner/epoch guarded. Therefore semantic lifecycle equivalence does not establish equal native snapshot identity.

No original serialized native hash-update strings exist in the inspected captures/proof: serializerEvidenceReference is null and eachLegDigestValid is null/null. manifest.inputs is the pure Health calculator argument, not the fingerprint recipe's serialization; manifest.maintenance is the loader return, not the Phase 7 calculated maintenance object hashed by Health. Current-request loader/calculator data is partial evidence, not an original persisted canonical dependency manifest. No immutable canonical-input encoding or original canonical-input lineage is stored in these snapshot rows. Future canonical identity policy or present helper code elsewhere is not proof of this old snapshot's original inputs.

Both legs' captured input and loader data agree for corresponding materialization brackets. That fact does not authenticate the full native preimage or establish that epoch is its only differing byte. No input was reconstructed, no calculator/maintenance engine rerun, and no hypothetical preimage hashed.

Returned literal inequality stays **false / EXACT_MISMATCH** independently of **DERIVATION_UNPROVEN**. Even authentic original preimages later validating both native hashes would not make the unequal fingerprints equal, nor automatically authorize fingerprint or full-snapshot aliases.

Generated identifier consumption:

- **Ownership UUID:** native Health preimage dependency; retained as literal raw material.
- **Snapshot UUID:** category FK, lookup/PK and secondary SQL history ordering by id; not a direct input to the inspected fingerprint recipe. Multiple same-time snapshots in one current epoch would still require exact returned ordering—no global UUID-insensitive history rule.
- **Physical category UUID:** row PK; produced after fingerprint/result, not consumed by this producer's fingerprint. The API exposes logical category_id, not that UUID. Logical category identity remains exact and is not an allocation field.
- **Audit UUID:** log PK; no audit hash or Health fingerprint consumption shown for these transfer rows. Its payload credential IDs have typed parent relations and separate receipt hash obligations.
- **History event UUID / correction_of:** active-composition references and SQL id ordering can affect the ordered safe-history material, even though the fingerprint's safeHistory serializes event_type rather than event UUIDs. Do not infer all generated IDs are harmless from snapshot/category IDs.

## 6. Categories: parent first; counts, payloads and physical fields

Each populated structural snapshot family contains exactly ten categories in each leg, with all ten logical Health category IDs (healthEngine.ts:9–12). Candidate matching is **only within the corresponding parent family**, then by exact category_id; count equality, unique IDs, full coverage and forward/reverse uniqueness are checked. All fields except physical id and typed snapshot_id compare exactly: category_id, score including null, status, confidence, evidence_coverage, positive_factors, negative_factors, warnings, missing_evidence and evidence_count. Physical IDs and FK strings stay intact.

**Parent admission is not bypassed.** The existing model admits the initial snapshot/FK family and ten initial categories. The returned snapshot is deliberately not bound at its literal fingerprint guard (correspondence.ts:245–251); returned category observations below are **conditional structural candidates only**, not accepted FK or category aliases. Equal category payloads cannot prove their parent's canonical input identity.

| Parent role | Category | Control category UUID | Query category UUID | Raw ID equal | Parent admitted | Category admitted |
|---|---|---|---|---|---|---|
| checkpoint-root | brakes | 1a7691dc-14e7-4ddf-a53f-41db87c4986f | 0ba8f7c5-d35a-4ad2-bccd-a4a20010d901 | false | true | true |
| checkpoint-root | chain_final_drive | 420dfff6-0f12-44f0-a33e-d465f10ad395 | 55e3712a-2be6-4a02-bc7a-b0c90e7addc3 | false | true | true |
| checkpoint-root | electrical_battery | 7653fb82-cbbb-4b8f-9a0a-dc60e68db934 | 8273359b-f5d6-4773-826a-2248fa86d922 | false | true | true |
| checkpoint-root | engine_drivetrain | 68d65a4c-f569-4edf-9eda-1aa527f415b4 | 52cdbad8-ac44-4409-b743-69ad1835517d | false | true | true |
| checkpoint-root | evidence_coverage | b3966279-fcc8-4c85-a1f7-e902824ad959 | 3d82cc20-b621-41a5-87f6-1731b6bfca71 | false | true | true |
| checkpoint-root | fluids | 849f7b00-d191-499a-9dc5-8dd286a508e3 | 4a9733c0-64b5-471c-ad62-15d7081671fc | false | true | true |
| checkpoint-root | maintenance | fdb9c7d7-1c75-413b-9943-650b4c5653bf | d702d998-4254-4295-a844-7e0300722ca8 | false | true | true |
| checkpoint-root | service_history | 463f44c7-104b-48d5-89b1-819db972c80b | 6c71c86d-a138-45e3-8b5f-2d3fbc8257e7 | false | true | true |
| checkpoint-root | suspension | 46752ff1-f7b1-4633-9484-8dceec82bfc8 | 5a519692-89dc-4fe0-9e2d-374bda964476 | false | true | true |
| checkpoint-root | tires | 167a77cf-9564-41ac-a64c-4fefc9bec85b | e595a77a-6934-46a2-acb6-064a980960de | false | true | true |
| return-acceptance-successor | brakes | 41921900-55b3-46e9-aa8a-273b6ea1a0db | 9bb9de8e-d2bd-4b53-a588-b82afffccf52 | false | false | false |
| return-acceptance-successor | chain_final_drive | 29ffaee0-e3fd-4b8e-b963-99a1aad778ef | f25e764a-5e72-48c7-9e0f-88cba239e5ee | false | false | false |
| return-acceptance-successor | electrical_battery | b261242a-af85-45cc-b4c9-180a7c5114cf | dca9fecc-13b9-43e0-84c3-53cc5a3c54b2 | false | false | false |
| return-acceptance-successor | engine_drivetrain | 7b53b0e9-a2d3-4399-bdbe-2544eba30f45 | 8c79d819-a036-4c7a-a052-5db5bc8106e8 | false | false | false |
| return-acceptance-successor | evidence_coverage | ada11fac-6f04-4754-90c0-3bc4c3d45a80 | b0c0171c-f46e-4d54-a3e0-043b60a36c17 | false | false | false |
| return-acceptance-successor | fluids | 3aa23f85-6f1a-4670-be44-a9a56e8bf343 | 34a6d7f7-1cf5-4337-bbb2-44e5093acb9e | false | false | false |
| return-acceptance-successor | maintenance | d940bba7-6508-4a3f-bac5-e71a26787c6c | 9239c4ff-1675-4962-bc58-f59dc175202a | false | false | false |
| return-acceptance-successor | service_history | 30ddab24-dda2-4cd1-b0ca-2e41e8bfb1af | 29ddf916-c33a-43ad-a322-5750be8e626a | false | false | false |
| return-acceptance-successor | suspension | a51aa22e-696f-469a-8575-a37d406b1e4f | 98114767-eb46-40b8-90a6-00e5fa6e369b | false | false | false |
| return-acceptance-successor | tires | 88e790ee-e824-4696-b45d-acaaaecfa68d | 1394a063-1b4c-4103-aa94-b88f5fcd4c3e | false | false | false |

All twenty physical category UUID pairs differ. Each typed FK equals its own native snapshot UUID; the cross-leg raw FK strings differ. FK correspondence follows only an independently admitted parent, never a category-only UUID relation. EVIDENCE.json preserves every row, FK, exact field list and both candidate counts. The DB declares a snapshot FK and unique (snapshot_id, category_id) index (schema:1629,1641), but forged/incomplete captures must still be rejected explicitly rather than assuming database constraints establish proof coverage.

## 7. Audit/history namespaces and cryptographic inheritance

**Supported existing namespace: ownership-transfer-audit**, not a general Health audit namespace. Six saved matched pairs have unique forward/reverse parent and child membership. Minimum evidence: proved motorcycle and credential issuance/acceptance; actual successful statuses/operations; applied receipts; exact predecessor/successor epochs and revision transition; issuer/recipient; exact role-specific action, actor, entity type/reference, before/after payload and public identity; stable repeated observations; exactly one unused candidate in both directions. Audit creator source allocates randomUUID (syncPrimitives.ts:64).

| Transfer operation | Exact role | Control audit UUID | Query audit UUID | Literal UUID equal |
|---|---|---|---|---|
| accept-L3-away | TRANSFER_CREDENTIAL_CREATED | 6f8beba0-4910-4266-8ce9-8be2ccb3bff6 | 62f9970b-139a-45b3-ad88-7b7c59050d67 | false |
| accept-L3-away | OWNERSHIP_TRANSFER_COMPLETED | 39e8f7d9-31bc-4e5d-879b-8bf93824a137 | a3d521a4-ad04-40ff-879d-76621270d53e | false |
| accept-L3-away | OWNERSHIP_ACCEPTED | f22fe60e-2562-477e-8f87-f060387f2f33 | e919a08b-b1b8-4c27-81cf-89f647c8e406 | false |
| accept-L3-return | TRANSFER_CREDENTIAL_CREATED | 2d6537d5-0af1-4e1d-9de5-86747c5a2900 | 35fdc8f9-8c9d-4f0b-b0cb-2937eeffb239 | false |
| accept-L3-return | OWNERSHIP_TRANSFER_COMPLETED | cd03532d-7543-4228-a6b1-e8e6ada4c9f9 | 7b3da8ca-21c2-4c71-b2a1-ce987cda770e | false |
| accept-L3-return | OWNERSHIP_ACCEPTED | d0d1794b-5f08-41ec-94ed-f4eaaeffccf3 | d4183dd6-94b8-4d8b-be43-44414395d196 | false |

Actor/motorcycle/action/entity_type and before payloads compare exactly; generated credential entity/payload references are checked through their specific proved credential parent, not globally rewritten. created_at and physical IDs are retained literal observations. Native audits have no own hash/preimage field, so inventing an audit digest proof would be wrong. Acceptance receipts do have request_hash, whose input includes the generated credential ID and hashed ephemeral credential (ownership.ts:416–418); original secret/preimage bytes are unavailable. Existing saved L3 receipt literal mismatches/DERIVATION_UNPROVEN remain separate. No L2 receipt or audit issue was reopened.

**motorcycle_history_events:** zero rows in every captured manifest. This schema has operation_id/operation_hash, correction/tombstone lineage and actor/creator fields, but no ownership_epoch FK (schema:949–972). Health reads its motorcycle-scoped active composition and event-type order (healthIntelligence.ts:125–130). It is upstream evidence, not a Health-snapshot child. A nonempty typed history mapping would need actual creation/correction/tombstone command and immutable event membership, preserved actor/motorcycle/provenance/semantics, correction lineage, uniqueness and original operation-hash bytes; this empty capture supplies none. Do not pair hypothetical history UUIDs from an epoch or same event_type alone.

Health history is a view of immutable snapshots/categories, not a separately persisted Health-history-row table in this producer. Dedicated HEALTH_CALCULATED audit emission is not implemented here. The six recorded audit actions are ownership actions, not proof of Health-calculation auditing. Unknown actions/payload shapes must remain unresolved, not absorbed into an audit namespace by UUID shape.

## 8. Other epoch-dependent persisted types: captured versus not captured

A scan of **all captured final state tables** finds raw epoch references outside the ownership rows only in the four snapshots' ownership_epoch fields. That scan is limited to the tables the harness captured; it does not establish an exhaustive DB absence.

Additional schema dependencies:

| Type | Epoch link / downstream dependency | Captured in L3 manifest? | Adjudication |
|---|---|---|---|
| motorcycle_component_instances | ownership_epoch + motorcycle composite FK; instance children | No | C — no instance rows or lifecycle/evidence proof supplied |
| component_transitions | nullable epoch composite FK; before/after provenance and operation_hash | No | C — no original rows/operations/preimages; no hash-normalized mapping |
| component_evidence_links | epoch composite FK plus instance/evidence links | No | C — parent/evidence linkage cannot be inferred |
| motorcycle_passport_shares | epoch FK/composite scope; token_hash/public link state | No | C — no share allocations, parent/authorization/credential proof |
| motorcycle_sale_listings | epoch FK/composite scope, listing lifecycle | No | C — no listing/birth/archive evidence |
| motorcycle_sale_listing_operations | listing dependency plus request_hash and response | No | C — no command membership or original serialized input |

Sources: schema lines listed in section 2; lifecycle migration 0057; listing DDL 0014. These are relevant types, not newly discovered rows. Presence of operation_hash/token_hash/request_hash columns is not a proof that epoch or child UUID is in their preimages; no claim of complete dependency tracing or hash validity is made for uncaptured records. If original bytes are absent, any future actual digest obligation stays DERIVATION_UNPROVEN; do not invent a digest result for a row not captured at all.

Component instances can preserve physical IDs while their owner/epoch changes through authorized transfer; transitions may have private old-owner/epoch data withheld (ownership.ts:487–509). Sale listings archive against the retired epoch (473). Those domains cannot inherit an immutable Health snapshot rule by analogy. Passport share access is epoch-bound, not merely current motorcycle/owner similarity. They each need separate captured producer/transition proof before any correspondence recommendation.

Other captured maintenance/sync rows are motorcycle/owner operation data or upstream Health inputs, not directly epoch-FK Health children. This audit does not use epoch proof to close their command/digest obligations. No generic UUID namespace is justified.

## 9. Adversarial counterexamples — every proposal must reject

The first three use concrete saved evidence. Others are explicit hypothetical corrupt/missing evidence, not mutations of saved fixtures or executed fault tests.

1. **Same category, wrong snapshot:** control initial brakes UUID **1a7691dc-14e7-4ddf-a53f-41db87c4986f** versus query returned brakes UUID **9bb9de8e-d2bd-4b53-a588-b82afffccf52**. Their logical category and every result field are equal. Native parent FKs point to different lifecycle stages. A category-only match would falsely pass. Reject because the parent family does not correspond.
2. **Global category-ID ambiguity:** brakes appears twice per leg, one row for each snapshot. Matching logical category globally yields two forward and two reverse candidates, and a single UUID alias could reuse one child for both stages. Reject candidate count other than one and any reverse reuse.
3. **Swapped stages by timestamp/version:** initial and returned snapshots both have 9.0.0 and the exact same calculated_at. They even have the same insufficient-evidence payload. Swapping them on these fields would hide a wrong epoch/FK and discard the different fingerprint. Reject parent/materialization role mismatch; neither timestamp nor output equality identifies a record.
4. **Same fingerprint, wrong epoch:** give a returned-stage candidate the initial fingerprint while leaving its returned epoch/start. A hash-only matcher might join it to the initial control snapshot. Reject exact epoch/start/materialization membership; equal raw hashes still require independent own-input/parent proof. Do not fabricate preimages to justify the value.
5. **Correct parent candidate, wrong category FK:** move a returned brakes row's FK to the initial snapshot while retaining the matching category/payload. Reject FK membership, changed family count/coverage and any ambiguous second brakes child. There is no global child alias to repair the bad FK.
6. **Duplicate generated child or snapshot:** insert a fresh UUID with identical category_id/FK/payload, or a second snapshot candidate for the same proposed materialization. Reject duplicate logical candidates, row-count mismatch and forward/reverse ambiguity—even if the production unique index should normally prevent it.
7. **Missing dependent record:** remove one of the ten category rows, or omit one stage's snapshot while returning an identical bounded DTO. Reject full raw family coverage/count equality and orphan child membership. API limit/score equality is not database completeness.
8. **Swapped audit transfer parent:** join an away-transfer audit to a same-action return audit or change its payload credential to the other transition. Reject exact role/actor/credential/predecessor/successor membership and unique parent association. No action-only or UUID-shape fallback.
9. **Manufactured derived equivalence:** replace epoch IDs in reconstructed JSON and hash a new body to justify unequal stored fingerprints. Reject as non-original preimage evidence; keep literalDigestEqual=false, exact mismatch and DERIVATION_UNPROVEN. This is a prohibited change to interpretation, not a record correspondence proof.

The static investigation verifies saved-row witnesses 1–3, exact local membership/counts and preserved mismatch status. It does not claim mutation-test execution or proof that every future malformed capture is already covered by today's implementation.

## 10. Narrowest justified future test-only design — NOT IMPLEMENTED

Initial snapshot/category and six audit relations already have supported current rules; no new generic namespace is needed for them. The returned snapshot has a unique **materialization candidate**, but a full snapshot/category identity-admission extension under unequal fingerprints is **not justified** by this evidence.

At most, a separately approved test-only diagnostic could expose structural materialization candidates and conditional child-family observations while retaining the existing strict gate:

- Anchor only to accepted ownership/motorcycle and actual successful Health request/current-epoch/version/time evidence; record source limits and verify full coverage and both directions. No fixture-label, UUID-sort/position, timestamp-only or score-based pairing.
- Emit separate semanticCorrespondence, literalEquality and derivedIntegrity cells. Preserve raw rows, all parent/child UUIDs, all timestamps and fingerprint strings. A candidate annotation is not an admitted FK relation.
- Initial categories use the already admitted snapshot relation; returned category annotations explicitly require the candidate parent and remain conditional/unmatched. Require exact category identities, counts, payloads, no duplicates, no cross-parent leakage or reuse. Never admit categories simply to reduce unmatched counts.
- Keep the current snapshot fingerprint guard and independent own-preimage rules unchanged. No fingerprint namespace, no p.bind(snapshot) for the unequal returned pair, no derived-equivalence bypass and no historical input reconstruction.
- Reuse the existing exact-role ownership audit namespace only; unknown Health audit/history types and uncaptured component/share/listing records remain unresolved. Do not alter the ownership extension or reopen L2.
- Add rejection coverage for section 9 only under later authorization; no code, tests or fixtures were changed now. Original hash bytes, if later supplied, validate each leg independently but cannot override literal inequality or imply PASS.

This would improve transparency only. It would not close the returned fingerprint obligation, authorize Health identity changes or make L3 PASS. No implementation is recommended as a closure step on present evidence.

## 11. Remaining obligations and verification

Current saved whole-proof output is unchanged: **21 EXACT_MISMATCH, 21 DERIVATION_UNPROVEN, 94 AMBIGUOUS, 165 unmatched records/observations**. These are prior completed focused-proof counts, not newly executed model results. The unmatched set includes one returned snapshot and ten category namespace obligations, plus 14 snapshot and 140 category repeated observation records. Repeated records must not be silently collapsed to erase coverage obligations.

Unresolved: original native fingerprint update bytes and own-digest validity; full canonical/native input identity linkage; strict returned snapshot admission and thus its category FK admission; original L3 receipt preimages; nonempty source-history command/digest lineage; uncaptured component/share/listing dependencies; absence of a supported dedicated Health-calculation audit namespace. Exact input/result similarity closes none of these by itself.

**Read-only static investigation: 9/9 assertion groups completed, exit 0.** Expanded command/stdout are saved in STATIC-COMMAND.txt and static-command.stdout; raw facts, 20 child pairs, six audit pairs, first-seen materialization brackets, exact field lists, hash statuses and integrity matrix are in EVIDENCE.json. No test/model/calculator or scenario was rerun. Nine assertion groups are report verification, not nine product tests.

**742 source/assets and all 323 pre-existing evidence files are SHA-256-identical before/after.** The accepted ownership source/proof/19-test runner, prior adjudication, original L3, L2 evidence and global summary remain untouched. Only this new report/evidence directory was created. DELIVERY-HASHES.json indexes exact deliverable hashes (excluding itself).

## 12. Final gate and stop

- semanticCorrespondence: unique source-grounded snapshot candidates; initial admitted category family; conditional returned family; six existing typed audit pairs.
- literalEquality: physical child IDs/FKs are retained differences; returned fingerprint equality is **false**; exact payload/version/time observations remain separately recorded.
- derivedIntegrity: source/parent membership supported; original native fingerprint/receipt cryptographic and canonical-input validation **unproven**; uncaptured dependencies unresolved.

**L3 remains NOT PASS. Global result remains 11 PASS / 4 FAIL. No production, calculation/identity, ownership correspondence, comparator, tests, fixtures, schemas, migrations, configuration, Main Version, GitHub or saved evidence changed. No L2 reopening, full-suite run or L4 work.** Stopped after dependent-record adjudication.
