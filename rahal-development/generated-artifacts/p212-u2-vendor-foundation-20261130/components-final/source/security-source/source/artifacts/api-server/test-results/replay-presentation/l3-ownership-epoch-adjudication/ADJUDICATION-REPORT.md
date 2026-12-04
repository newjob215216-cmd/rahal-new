# L3 ownership-epoch adjudication — READ ONLY

## 1. Decision and scope

**A — A valid historical paired-run correspondence/oracle defect caused the specific reported ownership owner mismatch. Confidence: HIGH.**

Both saved legs establish the same actual **A → B → A** transfer lifecycle. The returned-A and retired-B epochs each have unique, bijective causal counterparts. The original comparator instead bound control's returned-A epoch to query's retired-B epoch at array index 1. Their owners and statuses really differ, but they are not corresponding lifecycle records.

This decision is limited to attribution of the reported owner error and the ownership graph. It is **not** a claim that the whole L3 proof passes, that all raw persisted rows are identical, or that differing Health fingerprints can be treated as equal. No general product correctness certification is made beyond the inspected evidence. A source-grounded graph is derived correspondence, not a production rewrite.

No implementation, scenario rerun, comparator/model/harness/fixture/schema/configuration change, saved-evidence edit, Main Version/GitHub action or PASS promotion. L2 was not reopened; its files were only integrity-hashed with other protected evidence. No L4 work.

## 2. Exact observed failure and execution-source fidelity

Original file: artifacts/api-server/test-results/replay-presentation/L3.json.

Original SHA-256: **4c4c39966e68c2e11dfa4ba294094619c689738e0a2f46da4d29b95e18661322**.

Recorded assertion:

**$.state.motorcycle_ownerships[1].owner_id: expected 'rp-L3-B' to deeply equal 'rp-L3-A'**

The original execution's source reference is preserved in replay-presentation/environment.json. Both production ownership.ts and healthIntelligence.ts are byte-identical to the source at that execution. The comparator and harness have since changed; historical source was read from the recorded execution revision rather than incorrectly attributing the old failure to today's code.

| Module | Historical SHA-256 | Current SHA-256 | Identical? |
|---|---|---|---|
| artifacts/api-server/src/routes/ownership.ts | 1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c | 1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c | yes |
| artifacts/api-server/src/routes/healthIntelligence.ts | 226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de | 226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de | yes |
| artifacts/api-server/src/test/replayPresentationComparison.ts | f1b3cc10d808e444900e6e5c150a4535f1ba5c4ead9059b0ccd40b68178169df | 58e100c5ced79b87988b3a012f67e2e84f69e74f804c2b6ca8335178e26448ae | no — historical source used for original failure |
| artifacts/api-server/src/test/replayPresentationHarness.ts | cd893218afffc8a357caab816dc35c7c94f365a94e2c3161549b43089f5fbf19 | e4344802eebb0cb1efb8df945d6ed6d95dbf5c4eaf577cb633f79fa782705629 | no — historical source used for original failure |

Historical harness line **120** orders motorcycle_ownerships by raw id. Historical comparator line **66** walks ordinary arrays by index; line **44** binds arbitrary differing UUID-shaped strings when encountered. At index 1 it therefore bound:

- Control **760c3431-1f8e-479b-ab7c-036cb0cf72c2**: rp-L3-A, CURRENT, returned by the second acceptance.
- Query **99a9ef28-b748-4d33-9ef3-f7d46bb6c27e**: rp-L3-B, HISTORICAL, allocated by the first acceptance and retired by the second.

The saved correspondence event explicitly records that incorrect UUID pair before owner_id fails. The correct query counterpart is **ce12f10b-80ef-4971-8072-5c9ed1602626**, not query index 1. This is direct failure evidence, not a hypothetical explanation inferred from UUID order alone.

Today's comparator has a scoped causal-proof branch for L3, and the current correspondence design already includes causal epoch establishment. It would be false to claim today's entire comparator still pairs L3 epochs positionally. No current-model execution was performed.

## 3. Complete actual lifecycle in each leg

Event indices below point to the original L3.json evidence array. Capture labels help locate evidence only; they are not record identities. API operation IDs below are actual commands persisted by the service, not fixture-label-based pairing shortcuts.

| Leg | Edge | Issuer → recipient | Actual issuance / acceptance operation | Credential UUID | HTTP issue / accept indices | State bracket indices | Bike revision |
|---|---|---|---|---|---|---|---|
| control | initial A → B | rp-L3-A → rp-L3-B | transfer-L3-away / accept-L3-away | ad50de31-8427-4ead-8780-a60b4c20c299 | 8 / 9 | 5 → 12 | 1 → 2 |
| control | B → returned A | rp-L3-B → rp-L3-A | transfer-L3-return / accept-L3-return | 84cdbb7a-aae2-4bfd-85b1-b406706c8e64 | 33 / 34 | 32 → 37 | 2 → 3 |
| query | initial A → B | rp-L3-A → rp-L3-B | transfer-L3-away / accept-L3-away | 9f7c2e83-a1dc-4b42-955d-995d951b1cb2 | 66 / 67 | 63 → 70 | 1 → 2 |
| query | B → returned A | rp-L3-B → rp-L3-A | transfer-L3-return / accept-L3-return | 3c529262-886b-4a94-ba87-a29b0b4a942f | 91 / 92 | 90 → 95 | 2 → 3 |

In each leg, both issuances return 201/ACTIVE and both acceptances return 200/COMPLETED. Each is tied to its own issuance credential and exact motorcycle/public identity, authenticated issuer/recipient, newly applied scoped receipts, successor/current epoch and three exact-role audit rows. The acceptance receipt is absent before and applied afterward; this is not merely an idempotent response replay.

A's Health access is 200 initially, 404 while B owns the motorcycle, and 200 after the return. The initial command replay remains idempotent, and saved queued-command rejection changes from NOT_FOUND while away to REVISION_CONFLICT after return. Both legs finish at motorcycle revision 3 with A owning a fresh current epoch.

Production ownership.ts:409–438 authenticates confirmation, locks/validates the credential and owner state; **460–469** selects the exact current predecessor, retires it, and allocates the fresh successor with randomUUID(). **512–543** updates the motorcycle revision/owner and records ownership audit events. Epoch allocation is not a reuse of the previous A epoch.

## 4. Every ownership epoch: actual persisted facts

Final row facts are shown without normalization. All motorcycles are rp-L3-bike. Each role was established by the shared checkpoint or an actual acceptance plus its before/after state change, not by owner name alone.

| Leg | Causal role | Actual epoch UUID | Owner | Final status | started_at | ended_at | created_at | updated_at |
|---|---|---|---|---|---|---|---|---|
| control | original A | 63758019-57ea-4fac-9385-84b0fb2101e4 | rp-L3-A | HISTORICAL | 2026-10-03T17:59:25.678Z | 2026-10-03T18:00:25.690Z | 2026-10-03T17:59:25.678Z | 2026-10-03T18:00:25.690Z |
| query | original A | 63758019-57ea-4fac-9385-84b0fb2101e4 | rp-L3-A | HISTORICAL | 2026-10-03T17:59:25.678Z | 2026-10-03T18:00:25.690Z | 2026-10-03T17:59:25.678Z | 2026-10-03T18:00:25.690Z |
| control | B | c655f89a-dc56-45d2-8b9d-0d3877d67491 | rp-L3-B | HISTORICAL | 2026-10-03T18:00:25.690Z | 2026-10-03T18:00:25.690Z | 2026-10-03T17:59:25.954Z | 2026-10-03T18:00:25.690Z |
| query | B | 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e | rp-L3-B | HISTORICAL | 2026-10-03T18:00:25.690Z | 2026-10-03T18:00:25.690Z | 2026-10-03T17:59:27.643Z | 2026-10-03T18:00:25.690Z |
| control | returned A | 760c3431-1f8e-479b-ab7c-036cb0cf72c2 | rp-L3-A | CURRENT | 2026-10-03T18:00:25.690Z | null | 2026-10-03T17:59:26.156Z | 2026-10-03T17:59:26.156Z |
| query | returned A | ce12f10b-80ef-4971-8072-5c9ed1602626 | rp-L3-A | CURRENT | 2026-10-03T18:00:25.690Z | null | 2026-10-03T17:59:27.818Z | 2026-10-03T17:59:27.818Z |

The exact persisted epoch columns are id, motorcycle_id, owner_id, status, started_at, ended_at, created_at and updated_at. **There is no epoch-row revision, predecessor UUID, successor UUID or transfer-event FK.** This is explicit absence, not a missing value silently filled in. Revision belongs to the motorcycle and acceptance response: 1 → 2 → 3. Source: schema/rahal.ts:203–218.

The predecessor/successor edges in this report are **derived** from exact state deltas surrounding real acceptance, backed by receipts/audits and unchanged atomic transfer code. The initial A epoch is retired by accept-L3-away; B is born through that acceptance and retired by accept-L3-return; returned A is born through accept-L3-return and has no captured retirement/successor.

Both acceptances use the same frozen semantic instant, **2026-10-03T18:00:25.690Z**. B therefore has a zero-duration historical interval. The schema permits end equal to start. Timestamp ordering alone cannot establish the edges or distinguish the two acceptances.

## 5. Actual causal graph and unique ownership relation

**control**

63758019-57ea-4fac-9385-84b0fb2101e4 [initial A] → c655f89a-dc56-45d2-8b9d-0d3877d67491 [B] → 760c3431-1f8e-479b-ab7c-036cb0cf72c2 [returned A]

**query**

63758019-57ea-4fac-9385-84b0fb2101e4 [initial A] → 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e [B] → ce12f10b-80ef-4971-8072-5c9ed1602626 [returned A]


Pairing starts at the actual shared checkpoint row, whose eight captured fields are identical in both baselines. From an already proved predecessor, require exactly one actual successful acceptance with the corresponding credential issuance, same motorcycle, exact issuance/acceptance operations, issuer and recipient; then verify the unique retired predecessor and fresh current successor in the transition bracket.

There are exactly two acceptance edges and three epoch nodes in each saved leg. One acceptance occurs in each bracket; all captures have exactly one current epoch and unique row IDs. Two fresh allocations occur, with motorcycle revision incrementing once each time. No additional captured ownership transition competes for either edge. These constraints—not array order, UUID lexicography, owner-only keys, elapsed time or fixture labels—identify the roles.

| Role | Control epoch | Query epoch | Forward candidates | Reverse candidates | Pair basis |
|---|---|---|---|---|---|
| original A | 63758019-57ea-4fac-9385-84b0fb2101e4 | 63758019-57ea-4fac-9385-84b0fb2101e4 | 1 | 1 | Exact restored checkpoint row, all eight fields identical |
| B | c655f89a-dc56-45d2-8b9d-0d3877d67491 | 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e | 1 | 1 | accept-L3-away from already proved predecessor |
| returned A | 760c3431-1f8e-479b-ab7c-036cb0cf72c2 | ce12f10b-80ef-4971-8072-5c9ed1602626 | 1 | 1 | accept-L3-return from already proved predecessor |

All three mappings are forward-unique and reverse-unique; both final epoch sets are covered, with no reuse, unmatched epoch or owner-only fallback. Returned A pairs uniquely through B's proved predecessor relation and the second acceptance. Retired B pairs uniquely through its first acceptance allocation, plus its exact later retirement by the second acceptance. Initial A must not be confused with returned A even though both owner strings are A.

This yields a scope-local typed relation, not replacement of any literal UUID in data.

## 6. Exact semantic comparison and disclosed physical differences

For each derived epoch pair, **motorcycle_id, owner_id, status, started_at and ended_at compare exactly**, both at allocation/retirement and in the final state. Motorcycle ownership/revision fields compare exactly across paired state brackets, and the actual issuance/acceptance relationship, actor roles and response revision are preserved. All observed post-return epoch rows remain unchanged through replay/rejection/final captures.

The initial epoch UUID is the same restored physical record. The B and returned-A UUIDs differ because two restored legs independently execute the actual randomUUID() allocation site. Freshness, state delta, receipt membership and audit roles support those allocation relations. Neither differing UUID is evidence of a different owner/lifecycle role.

**Raw row equality is not claimed.** Native epoch created_at values differ for B and returned A; returned-A updated_at differs too because it retains its insertion default. Those literal values are displayed above and retained in EVIDENCE.json. started_at/ended_at and retirement boundaries are semantic and remain exact. Schema defaults and the original comparator's explicit created_at/updated_at metadata allowance explain why wall-clock metadata is not an epoch identity key. No new metadata exception or global timestamp alias is introduced; an unapproved metadata difference must remain an obligation, not be erased.

Receipt credential IDs, snapshot/category/audit UUIDs and their FKs likewise remain literal physical differences with separately typed causal membership. Their presence does not authorize arbitrary UUID aliasing, changes to owner strings, or weakening other exact comparisons.

## 7. Ownership epoch into Health identity and fingerprints

healthIntelligence.ts:84–91 selects the exact CURRENT ownership row for motorcycle/owner. **149–160** hashes the actual JSON serialization of a structure containing motorcycle revision/mileage, ownership epoch and start, maintenance output, safe evidence/history, calculation version and UTC bucket. The native hash helper is at line 47. **167–168** scopes snapshot lookup to epoch/version/fingerprint; **189–208** rechecks the current epoch, creates the snapshot and its category rows.

The raw physical ownership UUID is a direct consumed fingerprint dependency. Semantic correspondence of epochs does not alter that source input. Thus returned-A epochs with different raw IDs define different fingerprint input material even when the lifecycle and all visible scores are semantically equivalent. Differing saved fingerprints are source-consistent and expected under ordinary collision-resistance assumptions, **not mathematically guaranteed** by different inputs. No hash injectivity, normalized fingerprint or independently validated historical derivation is claimed.

| Snapshot role | Control ownership epoch | Query ownership epoch | Exact control input_fingerprint | Exact query input_fingerprint | Literal equality |
|---|---|---|---|---|---|
| original A | 63758019-57ea-4fac-9385-84b0fb2101e4 | 63758019-57ea-4fac-9385-84b0fb2101e4 | b1b93947548ae2108afb1729b3190c6c092d00f56bb8a2baa95e9205345b4f95 | b1b93947548ae2108afb1729b3190c6c092d00f56bb8a2baa95e9205345b4f95 | true |
| returned A | 760c3431-1f8e-479b-ab7c-036cb0cf72c2 | ce12f10b-80ef-4971-8072-5c9ed1602626 | 5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68 | c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1 | false |

The initial shared epoch's fingerprint is equal. The returned-A fingerprints are unequal and **remain unequal strict observations**. Original serialized fingerprint-update bytes were not supplied in the saved proof; own-preimage validation remains null/null. No bytes were reconstructed from rows, no maintenance calculation was rerun to manufacture a preimage, and no inferred body was hashed.

Both saved returned calculator inputs are asOf 2026-10-03T18:00:25.690Z, currentMileage 1000, empty evidence/conflicts/warnings and uncertaintyEvents 0. Both results are null score / INSUFFICIENT_EVIDENCE, coverage 0 and confidence 0. These equal outputs do not authenticate equal input identity. The capture records loader inputs, not the complete literal native fingerprint-update string.

History source **331–334** filters by the current epoch, not merely by A's owner name. Initial-A snapshots remain persisted but are not returned after A re-acquires the motorcycle through the new epoch. Returned history has exactly one snapshot in each leg; its ordered DTO is exactly equal. No B snapshot was captured: requests during B ownership use the old A actor and return 404. This does not prove that B could never calculate its own Health outside this scenario.

## 8. Dependent snapshots, categories and audit rows

Yes: epoch correspondence alone is insufficient. Each child needs explicit membership, freshness/materialization cause, forward/reverse uniqueness and exact payload comparisons.

| Child role | Control ID | Query ID | Evidence / limit |
|---|---|---|---|
| original A snapshot | 8dce2442-f9e7-447e-881d-bd6fece89cba | ed0de096-b389-4bbf-82f4-f79e137963e1 | Exactly one snapshot per corresponding captured epoch, same version/start/calculated_at; fingerprint retained separately |
| returned A snapshot | 410eb7b8-a736-472b-b588-bed94aa9f8f3 | 4d69935a-a4ff-4237-9ea4-93dabbcc1932 | Exactly one snapshot per corresponding captured epoch, same version/start/calculated_at; fingerprint retained separately |
| accept-L3-away / TRANSFER_CREDENTIAL_CREATED | 6f8beba0-4910-4266-8ce9-8be2ccb3bff6 | 62f9970b-139a-45b3-ad88-7b7c59050d67 | Unique persisted role of proved issuance/acceptance with exact actor/motorcycle/payload membership |
| accept-L3-away / OWNERSHIP_TRANSFER_COMPLETED | 39e8f7d9-31bc-4e5d-879b-8bf93824a137 | a3d521a4-ad04-40ff-879d-76621270d53e | Unique persisted role of proved issuance/acceptance with exact actor/motorcycle/payload membership |
| accept-L3-away / OWNERSHIP_ACCEPTED | f22fe60e-2562-477e-8f87-f060387f2f33 | e919a08b-b1b8-4c27-81cf-89f647c8e406 | Unique persisted role of proved issuance/acceptance with exact actor/motorcycle/payload membership |
| accept-L3-return / TRANSFER_CREDENTIAL_CREATED | 2d6537d5-0af1-4e1d-9de5-86747c5a2900 | 35fdc8f9-8c9d-4f0b-b0cb-2937eeffb239 | Unique persisted role of proved issuance/acceptance with exact actor/motorcycle/payload membership |
| accept-L3-return / OWNERSHIP_TRANSFER_COMPLETED | cd03532d-7543-4228-a6b1-e8e6ada4c9f9 | 7b3da8ca-21c2-4c71-b2a1-ce987cda770e | Unique persisted role of proved issuance/acceptance with exact actor/motorcycle/payload membership |
| accept-L3-return / OWNERSHIP_ACCEPTED | d0d1794b-5f08-41ec-94ed-f4eaaeffccf3 | d4183dd6-94b8-4d8b-be43-44414395d196 | Unique persisted role of proved issuance/acceptance with exact actor/motorcycle/payload membership |

Each of the two corresponding snapshot candidates has ten categories. The **20 category pairs** are unique by their locally verified snapshot FK and exact category_id. All nonidentity category fields compare exactly: score, status, confidence, evidence_coverage, factors, warnings, missing evidence and evidence_count. Full raw category rows are in EVIDENCE.json; no child UUID or FK was rewritten.

Snapshot result fields, semantic times, version and result arrays compare exactly; snapshot id, ownership_epoch, input_fingerprint and native created_at are retained as separate raw comparisons rather than discarded to assert whole-row equality. The initial-epoch snapshots were created separately by each leg's first Health request; a shared epoch does not mean a shared physical snapshot row.

The six audit candidates have exact parent/role membership: credential-created (issuer, credential entity), transfer-completed (issuer, motorcycle, before/after owner and credential), ownership-accepted (recipient, motorcycle, credential). Pairing by action or array position alone would be unsafe because each action occurs twice. Native IDs/creation times differ and are disclosed. Audit payload UUID relations are path-specific; unknown/nested UUID leaves cannot globally alias.

**These are report-derived structural relationships, not newly admitted whole-proof aliases.** Current correspondence.ts:233–245 identifies a candidate by proved epoch/materialization role and records the exact fingerprint comparison; when fingerprints differ it records an unmatched snapshot and does not bind its categories. This guard was not bypassed. The older saved L3 proof already establishes the three causal epoch pairs but remains incomplete; its results are not a fresh execution of today's model.

Snapshot/category UUID allocation is native randomUUID() in healthIntelligence.ts:193–206. Audit UUID allocation is native randomUUID() in syncPrimitives.ts:59–64; that helper is also byte-identical between original execution source and current source. Those generated child identifiers still need their own explicit parent/role relations, not a global UUID allowance.

## 9. Adversarial attempts to justify the original oracle or hide a product mismatch

The hypothesis that index 1 names the same lifecycle role fails against the actual creation/retirement events: the original binding joins different acceptances and opposite final statuses. The hypothesis that return-to-A reused the old A epoch fails against the fresh row/UUID, retirement chain and revision 3. The hypothesis of a failed return fails against the real 200/COMPLETED response, applied receipt, A-current row and two return audits. The hypothesis that equal scores/history allow hash equality fails against the raw epoch dependency and unequal saved fingerprints.

Concrete negative counterexamples a proposed relation MUST reject:

1. **The actual bad pair:** control 760c3431-1f8e-479b-ab7c-036cb0cf72c2 returned A with query 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e retired B. Reject owner, status, edge and predecessor mismatches. A UUID-shaped pair is not sufficient.
2. **Owner-only A pairing:** control original 63758019-57ea-4fac-9385-84b0fb2101e4 with query returned ce12f10b-80ef-4971-8072-5c9ed1602626. Both owners are A, but status/start/end and allocation/predecessor differ. Reject, even if scores agree.
3. **Skipped-B lineage:** propose that query returned A was allocated from the original A predecessor rather than actual B 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e. Reject the missing proved predecessor edge and revision chain, even with the same terminal owner/current status and frozen instant.
4. **Non-bijective or ambiguous graph:** map both A epochs to one query returned-A UUID, or supply two possible successors for one acceptance. Reject reverse reuse or candidate count greater than one; never resolve by UUID sorting, position, timestamp or fixture label.
5. **Real semantic mutation:** a candidate B retirement ends one millisecond later, remains CURRENT, changes motorcycle/owner, or has a revision jump 2 → 4. Reject exact boundary/status/scope/revision comparison. Causal-looking labels cannot waive persisted semantics.
6. **Dependent history/Health corruption:** a returned snapshot points to the initial epoch, a category is attached to another snapshot or changes score/status/evidence, or an audit references the other transfer credential. Reject exact parent membership and payload comparisons. Retain every literal fingerprint mismatch; an equal DTO or normalized hash must not make a wrong dependency pass.

Cases 1–2 use concrete saved rows and their actual unequal fields; the others are explicit hypothetical contract counterexamples. This was read-only reasoning/static inspection, **not executed live faults, modified fixtures or mutation-test proof**. No model method was run.

## 10. Narrow proposed TEST-ONLY extension / hardening — NOT IMPLEMENTED

Only because A is supported, the following bounded design is proposed for later authorization:

1. Reuse the existing causal epoch design, rather than inventing a fresh global UUID aliaser. Anchor the actual shared checkpoint record and exact root semantics; require capture completeness and deny ambiguous/missing roots.
2. Derive edges from actual successful issuance/acceptance, exact scoped receipt membership and before/after state delta. Require a unique issuer-current predecessor, exact actor/motorcycle/public identity, fresh successor, predecessor retirement, contiguous exact boundaries and motorcycle revision +1. Do not treat redaction equality as secret proof.
3. Join corresponding edges only after their predecessors and credentials/events are proved. Require unique candidates in both directions, typed scope-local relations, no candidate reuse and full coverage of both epoch sets. Exact API operation IDs are evidence only with the rest of the transaction chain; fixture labels are never identity.
4. Record raw control/query UUIDs and literal equality separately. Compare every nonidentity semantic field exactly, both at the transition and in final state. Retain all physical metadata observations and existing explicitly authorized metadata policy; do not add date coercion/rounding or new exemptions.
5. Preserve Health hashes literally. Epoch correspondence may explain differing input material but cannot normalize, regenerate, alias or waive fingerprints, nor validate missing original serialized inputs. Unequal fingerprint and missing-preimage obligations remain open.
6. Require independently proved snapshot materialization and child membership before any dependent relation is admitted. Categories use verified snapshot parent plus category_id; audits use verified transfer parent plus exact role/payload. Do not bypass the current fingerprint gate to bind returned snapshots/categories merely to reduce unmatched counts. The report's structural candidates are not implementation approval or PASS evidence.
7. Keep API history arrays in returned order. Unknown actions, payload columns, scopes, duplicate successors, broken edges and any of the negative cases above must fail explicitly. No fallback to position, owner-only matching, raw UUID sort or global UUID/timestamp canonicalization.

Possible later TEST-ONLY locations: replayPresentationCorrespondence.ts (existing epoch proof hardening/coverage), replayPresentationCorrespondenceComparison.ts (only declared typed reference handling), and narrowly scoped saved-evidence correspondence tests. Keep replayPresentationProof.ts literal-digest and own-preimage rules unchanged. No production, fixture, harness, schema or configuration change is proposed by this adjudication. Current code already contains much of the causal design; a future change needs demonstrated missing proof coverage, not duplication of an already correct epoch mapping.

## 11. Exact unresolved obligations and evidence limits

The reported positional owner error is adjudicated as an oracle defect. Original L3 nevertheless remains FAIL/NOT PASS; source-grounded correspondence does not alter its saved result.

Known remaining boundaries:

- Returned-epoch Health fingerprint **5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68** versus **c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1** remains literally unequal; original own-preimage validation is unproven.
- The two actual L3 acceptance receipt digest pairs remain unequal and independently unvalidated:

| Acceptance operation | Exact control request_hash | Exact query request_hash | Status |
|---|---|---|---|
| accept-L3-away | a28360cc52a59dd21f2406cc4c9779615acad063a878a71cdc9559e3adcf5cc0 | 2a916fe46ce69e5e87b1a817a37b59f71cfa159621941fdbf82337f895845f8a | Literal inequality; original own-preimage validation UNPROVEN |
| accept-L3-return | 2c98d2cc6132755be878b88d62e047121d9b1b80d727dd26038a6fd7ca94da64 | 6cb7ebbf82294dfff59172b897b333164fbda9fa2c7f854a3521dc5c48efa021 | Literal inequality; original own-preimage validation UNPROVEN |

Original bearer strings are redacted and credential rows/inner hashes are not in the saved manifests. Semantic issuance/acceptance is not cryptographic preimage evidence. This is a statement about original L3 only; L2 was not re-adjudicated.

The earlier saved correspondence-focused/L3.proof.json, model test-correspondence-1, remains **21 EXACT_MISMATCH, 21 DERIVATION_UNPROVEN, 154 AMBIGUOUS, 285 unmatched records**. It already contains the three correct causal epoch relations. These are older saved-proof counts, not adjudicated new/current-model outcomes. Some unmatched children are downstream of the fingerprint gate; others need explicit typed correspondence. None is silently deleted or relabeled here.

The current model has evolved since that proof, including ownership audit/receipt relations. It was not executed, so no claim is made about its new whole-proof counts or completeness. There is no promoted corrected L3 run. Native snapshot fingerprint-update bytes are not captured merely because calculator inputs are visible. Missing evidence blocks independent historical derivation, not the source-grounded attribution of the owner mismatch.

## 12. Static verification, failed investigator check and integrity

**Final read-only static investigation: 8/8 assertion groups completed, exit 0.** The actual expanded stdin command is preserved in STATIC-COMMAND.txt and its command stdout in static-command.stdout. It reads saved L3/source and hashes existing files for integrity; it does not execute the application, comparator/model, calculator, tests or a scenario.

The first investigator attempt exited 1 before its first completed group: it incorrectly expected the persisted issuance receipt to equal the direct HTTP response including ephemeral credential fields. Production ownership.ts:266–275 intentionally persists a secretless public response and adds credential/credentialAvailable only to the fresh HTTP response. The revised check enforces that exact persisted public projection and validates the HTTP-only fields separately. The failed log/exit are preserved as attempt-1.static-check.log / attempt-1.static-check.exit. This was a reporting-check correction, not a production/test change or suppressed scenario failure.

**739 protected source/assets and 296 pre-existing evidence files are SHA-256-identical before/after.** Full pairs are in EVIDENCE.json and before-hashes.json. Source fidelity/historical snippets are retained separately. New deliverable hashes are in DELIVERY-HASHES.json.

Only new adjudication report/evidence outputs were created. No production, harness, comparator, model, fixtures, schemas, migrations, configuration, saved evidence, global results, Main Version or GitHub modification. No live/full-suite rerun, no preimage reconstruction/hash, no fingerprint normalization, no L2 reopening and no L4 work.

## 13. Final gate and stop

- **Decision A; HIGH confidence for the specific original owner mismatch and bijective ownership graph.**
- **Observed fact:** the original comparator chose returned A versus retired B by raw-UUID-sorted array position.
- **Derived correspondence:** three unique causal epoch pairs, with exact lifecycle semantics; separate structural child membership.
- **Unresolved evidence:** literal Health/receipt digest differences, historical preimage validation and whole-proof dependent correspondence/completeness.
- **Proposed future change:** narrowly scoped test-only causal proof hardening/reuse, not implemented and not authorized by this report.
- **Original L3 remains NOT PASS; no PASS promotion.**
- **Global bounded 15 unchanged: 11 PASS / 4 FAIL / 0 BLOCKED / 0 ADJUDICATION_REQUIRED.**

Stopped after read-only L3 adjudication. L2 remains untouched and no further gate was started.
