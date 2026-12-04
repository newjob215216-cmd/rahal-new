# Health V9 — Approved L2 audit correspondence extension

## 1. Implementation status

**IMPLEMENTED — TEST ONLY. Final focused command: 32 executed / 32 PASS / 0 FAIL, exit 0.**

Authority: the completed L2 Audit Correspondence Adjudication, Decision A, and the user's approved extension brief. This change represents semantic child correspondence; it does not assert literal equality of independently generated audit UUIDs.

**L2 is not marked PASS. The global gate remains NOT PASS: original 15 executed / 11 PASS / 4 FAIL.**

## 2. Exact changed/new test-only files

Three existing files edited and three new test-only files added. No other existing source file changed.

| File | Before SHA-256 | After SHA-256 |
|---|---|---|
| artifacts/api-server/src/test/replayPresentationCorrespondence.ts | 7a1cc1821189531fb72d701bdb2140179a30af4d1952e676bc042018fe35b3dc | 1f2eae0662622ee90b2f2135c37932d7d417234f2a1ad874b4842987f330dc2d |
| artifacts/api-server/src/test/replayPresentationCorrespondenceComparison.ts | 8179540d4d0e908ac154e0a9a04a608045bb13a6139f8f43a8f2e9747192f356 | 5b01cc42cb703ecf1bb29c23e772538d2e471f57093d8d2e5844973d770366b1 |
| artifacts/api-server/src/test/replayPresentationProof.ts | d029dae5dfbb9379830a5a613e2eff55a31d29eaa8946add793d00089a3a3e3f | 05d04d31de5c6776f6d2a397e644cc1ee4f43b0129286b161e58cd3ed88ed321 |
| artifacts/api-server/src/test/replayPresentationOwnershipAudit.ts | ABSENT | 7debb9141a2b4622108a4c148a8c34bf7b34a3b5b5844817bf0deba26eaff26f |
| artifacts/api-server/src/test/replayPresentationOwnershipAudit.focused.test.ts | ABSENT | 7df4e692011d0463327fe6db83484996dfa5a8528593c88e39481b90aad5e1a2 |
| artifacts/api-server/src/test/replayPresentationOwnershipAudit.run.sh | ABSENT | 2f8d776115e4da4df553cfe80db7b6cf66db7229a899f7b75f5477d8cb50b077 |

The new helper keeps parent/child proof logic separate from the existing model. The new runner selects exactly one focused test file; it does not start a database, server or allocation controller. New artifacts are confined to l2-audit-extension-focused.

## 3. Correspondence boundary

The only generated audit namespace is **ownership-transfer-audit**. Only the three supported ownership-route producer actions can bind:

- TRANSFER_CREDENTIAL_CREATED
- OWNERSHIP_TRANSFER_COMPLETED
- OWNERSHIP_ACCEPTED

The main model first proves motorcycle, credential, acceptance-event and ownership epochs. Only then does the helper inspect actual issuance/confirmation requests, persisted receipts and before/after ownership transitions. Every supported action must have one control child and one query child under that proved parent.

Require actual successful issuance/acceptance, exact actor and event intent, motorcycle membership, issuer→recipient transition, prior/successor epoch relations, valid receipt ownership/operation/response, exact expected row and JSON payload key sets, nullability, status, expiry, owner/recipient and public motorcycle fields. No key is inferred from a fixture/scenario label, UUID order, row position or timestamp equality.

Forward candidate count must be 1 and reverse candidate count must be 1 before binding. Reverse ledger collisions are independently rejected. Repeated transfers use proved credential and epoch parents, not actor/action alone.

Every original observation remains untouched. A repeated occurrence of one physical ID is checked for complete within-leg immutability and recorded as a reuse reference. Separate physical rows with identical payloads remain separate candidates. Duplicate physical IDs within one capture, missing/extra/unknown rows, conflicting rows and unproved parents retain explicit obligations.

## 4. Literal IDs, typed references and metadata

The proof retains both original audit UUIDs as raw physical identities and generated fields, with an explicit literalEqualityResult. **All 12 paired audit UUID comparisons in the four saved captures remain false.**

The table walker uses the narrow namespace only for already-proved state.audit root IDs. Credential-creation entity_id can use the proved credential namespace only under that exact action/type/parent. Completion/acceptance entity_id and motorcycle_id remain typed motorcycle references. No arbitrary nested ID or global UUID alias is added.

Original created_at strings are recorded verbatim as generated metadata, not keys or normalized instants. All payload fields and original response ordering are retained. Unknown audit rows cannot become successful merely because their raw IDs happen to be equal.

The model identifier is test-correspondence-1+ownership-transfer-audit-1. Production versions and exact ordered-history/literal-digest contracts are unchanged. Digest calculation/comparison and proof completion rules were not changed.

## 5. Final focused validation

Command:

bash artifacts/api-server/src/test/replayPresentationOwnershipAudit.run.sh

The script expands to NODE_ENV=test pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1, selecting only src/test/replayPresentationOwnershipAudit.focused.test.ts, with verbose/JSON reporters and the new runner.json output. No live scenario is run.

**One test file: 32 executed / 32 PASS / 0 FAIL; completed exit 0.** command.log, command.exit and runner.json retain the completed result.

Coverage includes positive correspondence; forward duplicate; reverse duplicate/collision; missing row and both legs missing all rows; extra and unknown rows; wrong actor/old owner/recipient/motorcycle/credential/action/type; changed/extra payload and status; unproved or missing parent event; wrong receipt; within-leg mutation; duplicate physical key; three repeated transfers including an A→B→A→B round trip; four static saved-capture checks; and production/controller/evidence integrity.

The initial 32/32 completed run is preserved under initial-validation. The same focused file was rerun after isolating the unknown-action test from duplicate-ID effects and adding explicit inequality checks across all saved pairs. Both attempts exit 0. The reported count is the final single-command 32, **not a summed 64-test claim**.

Synthetic negative cases exercise the child-model boundary in memory. They are not new live-operation fault demonstrations. The saved allocation-negative captures came from the earlier real boundary faults and are only statically rechecked here.

## 6. New static proof results from unchanged saved inputs

Each row below is a newly generated model manifest, not a rewrite of a previous proof.

| Saved input | Audit pairs | Unmatched | New whole-model completeness | Remaining outcomes |
|---|---|---|---|---|
| original | 3 | 0 | false | EXACT_MISMATCH: 7; DERIVATION_UNPROVEN: 7 |
| positive | 3 | 0 | true | None |
| query-uuid | 3 | 0 | false | EXACT_MISMATCH: 8; DERIVATION_UNPROVEN: 8 |
| query-entropy | 3 | 0 | false | EXACT_MISMATCH: 8; DERIVATION_UNPROVEN: 8 |

The corrected saved positive's new static whole-model manifest is **complete=true, NO_DEVIATION_OBSERVED, zero literal mismatches, no unmatched records or audit ambiguity**. All eight confirmation digest comparisons remain literally equal.

The original L2 new static manifest is still incomplete with seven literal request_hash mismatches and seven DERIVATION_UNPROVEN obligations. UUID-fault and entropy-fault new static manifests each remain incomplete with eight literal mismatches and eight DERIVATION_UNPROVEN obligations. Audit matching does not reinterpret those digests as equal.

This answers completeness specifically: **the saved corrected positive is now complete under the existing strict model; original L2 is still incomplete.** No fresh live L2 acceptance run occurred, and the old 13-PASS/3-FAIL runner is unchanged. No L2 PASS or global PASS is asserted.

## 7. Preimage limitations remain explicit

Actual original receipt-body bytes were ephemeral and cleared after the earlier live allocation run. They are not available in this static investigation. The new static digest proofs therefore record eachLegDigestValid=null/null and result=DERIVATION_UNPROVEN. They do not inherit truth flags from earlier saved manifests or reconstruct bodies from redacted requests.

Under the unchanged model contract, equal literal digests with unavailable preimages do not themselves create a failing DERIVATION_UNPROVEN outcome; consequently the saved positive static manifest is complete. This is not a claim of fresh own-preimage validation. The earlier new-run own-preimage validation evidence remains preserved, while historical own-preimage validation remains unproven.

For unequal digests, strict EXACT_MISMATCH and DERIVATION_UNPROVEN outcomes remain active. No hashing, digest normalization, response sorting or historical promotion was introduced.

## 8. Production, controller, original evidence and aggregate integrity

**Production changes: NONE. Allocation controller changes: NONE. Original evidence changes: NONE. Aggregate changes: NONE.**

All **731 other existing source/assets** are byte-identical. The only three changed existing files are the approved test-model modules. The L2/R2 controllers, shared harness, existing focused suites and production API/Health/schema/migrations/SQL/API-spec/mobile/Control Center code are unchanged.

All **257 pre-existing saved evidence files** are SHA-256-identical before/after, including original L2 and its proof, original aggregate, prior failed L2 runner/captures/proofs, closed R2 results, and the read-only adjudication artifacts. Full protected-file pairs are retained in integrity.json and before-hashes.json.

No full 15-scenario suite, existing live allocation suite, L3/L4, production DB access, Main Version/GitHub operation, or saved-evidence rewrite occurred. DELIVERY-HASHES.json records new deliverable hashes, excluding itself.

## 9. Final status and stop

- Implementation: **complete for this approved test-only extension**.
- Final focused result: **32 PASS / 0 FAIL, exit 0**.
- Production / original evidence / aggregate changes: **NONE**.
- Corrected saved-positive static whole proof: **complete** under the existing model, with preimage limitations explicitly retained.
- Original L2 whole proof: **still incomplete**; literal hash/preimage obligations remain.
- L2 promotion: **NONE**. Prior live focused runner remains **16 executed / 13 PASS / 3 FAIL, exit 1**.
- Global gate: **NOT PASS — unchanged original 15 executed / 11 PASS / 4 FAIL**.

Stopped after focused implementation and validation. Further live execution or aggregate promotion requires separate authorization.

## Appendix. Preserved audit physical identities

| Saved source | Control audit UUID | Query audit UUID | Literal UUID equality | Forward / reverse count |
|---|---|---|---|---|
| original | b42d2b4e-421f-4ff8-ac94-3656f83a508f | c78dd504-f5a0-4f92-ba55-837776b0760a | false | 1 / 1 |
| original | 995a1b43-3d0d-4b97-957e-935ed5bb3361 | 92597ce5-7e96-4b2c-b6d2-584a8617bd53 | false | 1 / 1 |
| original | 4dce0069-b5e2-4611-8fbe-0dcfd8ce971d | fb74a0d1-abdd-41cd-91f8-6a326a82e09c | false | 1 / 1 |
| positive | 044ec007-836b-463a-bb28-244cb7effa3b | 4766f464-3b58-4e18-8e2b-2c93d56f6ae8 | false | 1 / 1 |
| positive | c10d57ce-5f07-4a62-971c-c5f674096ff9 | e78005a4-f653-43a9-bc48-1c48322e135b | false | 1 / 1 |
| positive | 19ddf869-61e3-4792-89cd-937ddaa528d7 | fafd7e6f-2da8-4013-a5bc-51071c430897 | false | 1 / 1 |
| query-uuid | d1240cd7-7b67-490a-b50f-bf2118bcd68c | fb61c5e9-e945-4f08-99e8-c0096d3f87f1 | false | 1 / 1 |
| query-uuid | 3f2079e3-6604-4efd-a304-170f38df4de9 | ea5b09b8-2c3e-43d6-8135-465d85326c86 | false | 1 / 1 |
| query-uuid | 5f472f40-8d15-4c1d-a9f8-074ed15fc432 | ff5abb4e-18dc-4316-a0ab-455303873d53 | false | 1 / 1 |
| query-entropy | 78699dbb-2f03-4814-a939-8f55e000c9c1 | bd79f089-7161-4093-b40f-ab008bf1fd0c | false | 1 / 1 |
| query-entropy | aba20599-28e0-48f1-98e3-5d85755cdca3 | d58e8e55-7bdc-401b-917e-148609650d60 | false | 1 / 1 |
| query-entropy | f4699d3d-d9df-44ee-b32c-dea8d626cd47 | 8b121a45-496b-4f7e-96e7-d4375e046733 | false | 1 / 1 |
