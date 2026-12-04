# L3 ownership-epoch extension — TEST ONLY

## 1. Result and gate

**Implemented the approved ownership-only correspondence extension. Final focused runner: 19 tests, 19 PASS, 0 FAIL, successful process exit 0.**

Ownership correspondence is complete for the saved A → B → A lifecycle. Whole L3 proof remains incomplete and **NOT PASS**. The original global 15-scenario result remains **11 PASS / 4 FAIL / 0 BLOCKED / 0 ADJUDICATION_REQUIRED**. No scenario has been promoted.

This is a test-evidence correction, not a product correction. Health V9 calculation, Health identity, schema, migrations, production, saved fixtures and evidence, Main Version and GitHub were not changed. L2 was not reopened. No live scenario or full 15-scenario suite was run.

## 2. Implemented correspondence and strict boundary

The sole existing-file change is an L3-only dispatch in replayPresentationCorrespondence.ts. Non-L3 epoch code is unchanged. The new helper validates the full captured graph before admitting its three epoch relations: exact shared checkpoint root; real successful credential issuance and acceptance; proved motorcycle/credential/acceptance relations; fresh applied receipts; exact issuer/recipient and motorcycle membership; unique retired predecessor and fresh successor; exact retirement and interval/null semantics; motorcycle revision +1; exactly one current epoch in every capture; and all intervening/final ownership state. Actual audit membership backs the causal transitions, but this helper does not establish audit correspondences.

Both local graphs must contain exactly the scoped L3 A–B–A chain and cover all three captured epochs. Forward and reverse candidate counts must each be exactly one. Staged mappings are checked for conflicts with any existing epoch bijection before commitment. Missing/duplicate candidates, missing transition/predecessor evidence, wrong motorcycle/owner/status/interval/operation/revision, unknown persisted columns, unexplained historical mutation and non-bijective reuse reject the extension.

The correspondence mechanism contains no hard-coded evidence UUIDs. Known UUIDs appear only in focused assertions. It never selects identities by UUID sorting, row position, owner alone, timestamp alone or fixture labels. Baseline labels delimit the saved checkpoint capture only; event indices bracket actual transactions, not identify rows. The label/permutation regression changes nonboundary capture labels and reverses row arrays without changing the resulting relations. Frozen identical transfer timestamps and the zero-duration B interval also succeed without time-based pairing.

Exact owner_id, motorcycle_id, status, started_at and ended_at including null are compared at creation, retirement and terminal state. Predecessor relation, transition role/operations, revision transition and current cardinality are proved separately. Complete physical observations retain raw UUIDs and native created_at/updated_at values; no raw row or input event is rewritten.

| Lifecycle role | Control UUID | Query UUID | Semantic correspondence | Literal UUID equality | Derived integrity |
|---|---|---|---|---|---|
| checkpoint-root | 63758019-57ea-4fac-9385-84b0fb2101e4 | 63758019-57ea-4fac-9385-84b0fb2101e4 | proved; unique forward/reverse | true | causal lifecycle proved; cryptographic integrity not claimed |
| first-acceptance-successor | c655f89a-dc56-45d2-8b9d-0d3877d67491 | 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e | proved; unique forward/reverse | false | causal lifecycle proved; cryptographic integrity not claimed |
| return-acceptance-successor | 760c3431-1f8e-479b-ab7c-036cb0cf72c2 | ce12f10b-80ef-4971-8072-5c9ed1602626 | proved; unique forward/reverse | false | causal lifecycle proved; cryptographic integrity not claimed |

Proof output explicitly separates **semanticCorrespondence**, **literalEquality** and **derivedIntegrity**, both in ownership-only.proof.json and on epoch pairs in L3.proof.json. Semantic correspondence is not literal UUID equality and is not historical hash-input validation. Typed, scenario-local epoch references are never global UUID aliases.

## 3. Critical Health boundary preserved

The returned-A input_fingerprint values remain exactly:

- Control: **5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68**
- Query: **c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1**

These are literally unequal. Ownership epoch is a native fingerprint input (healthIntelligence.ts:149–160). The extension does not normalize, rewrite, equate or establish correspondence between fingerprints. No historical serialized preimage was reconstructed or manufactured. The existing exact comparison and digest implementation was not modified. Original per-leg validation remains null/null, and the returned fingerprint proof remains **DERIVATION_UNPROVEN**, with its separate **EXACT_MISMATCH** visible. Even the equal initial fingerprint has no independent original-preimage validation claimed.

The regression explicitly verifies successful ownership mapping for independent fresh epoch allocations while raw UUID inequality stays recorded. Synthetic UUID substitutions occur only on isolated in-memory test evidence, not on saved fixtures or fingerprint strings. No Health fingerprint is regenerated to fit those substitutions.

## 4. Focused verification and failed-attempt transparency

Executed command, and only this test scope:

    bash artifacts/api-server/src/test/replayPresentationL3OwnershipEpoch.run.sh

The runner invokes one focused Vitest file, in one worker, against saved L3 evidence; no database/server/full-suite harness is invoked. Final result: **19/19 tests passed, exit 0** — five positive/boundary tests and fourteen negative tests. Passing fault-rejection tests do not mean the underlying original L3 scenario passed.

Positive coverage: exact three-epoch bijection; returned A never retired B; independently allocated fresh UUIDs with literal inequality retained; row permutation and nonboundary label independence; frozen equal timestamps/zero-duration B; ownership success without Health fingerprint equivalence or fabricated preimages.

Negative coverage: the original returned-A/retired-B oracle relation; same-owner wrong-lineage/predecessor relation; duplicate candidate; missing successful acceptance; wrong motorcycle; changed lifecycle/current cardinality; changed exact interval; non-bijective reuse; wrong actual operation; incorrect revision increment; missing applied receipt; wrong audit recipient; unknown persisted epoch field; later historical owner mutation. Faults are injected into isolated in-memory evidence or ledger proposals only. Original saved evidence is immutable.

First focused run: **18 PASS / 1 FAIL, exit 1**. The failed assertion used an incorrect expected field name for existing digest-validity output; it was corrected to the existing **eachLegDigestValid** field. The test still demands literal inequality, null/null own-preimage validation and DERIVATION_UNPROVEN. No production/digest comparison was changed to satisfy it. Final rerun passed 19/19. Both attempt logs/exit files and the first runner report are preserved. The two oracle-relation negatives were also strengthened to reject bad proposed mappings against unchanged valid graphs rather than relying on malformed row fixtures.

## 5. Proof completeness and remaining separate obligations

**Ownership-only proof: complete, three pairs, forward/reverse bijection.** Its local ledger summary is complete only within the ownership-only proof, while its gate remains NOT PASS. It is not a complete Health/history or whole-L3 verdict.

**Current saved-evidence whole-L3 proof: incomplete, NOT PASS.** This is an actual focused execution of the current model on original L3 evidence, not a reinterpretation of older saved proof counts.

| Current whole-proof observation | Count |
|---|---|
| EXACT_MISMATCH | 21 |
| DERIVATION_UNPROVEN | 21 |
| AMBIGUOUS | 94 |
| Unmatched records | 165 |

The returned-A snapshot remains unmatched at the unchanged fingerprint gate; its categories are not newly bound by this extension. The existing independent machinery establishes one initial-epoch snapshot and ten initial-epoch categories, plus six transfer-audit pairs. Those are separate pre-existing rules, not an expansion of this ownership helper. Remaining unmatched records/ambiguities and all digest obligations are retained in L3.proof.json. Audit membership used as causal evidence does not itself establish a child correspondence. No dependent-record obligation is silently waived.

The whole proof retains repeated observation-level literal digest mismatches and unproven derivations, including L3 acceptance receipt hashes; these are counts of proof observations, not necessarily distinct logical hash values. No L2 evidence was reconsidered.

## 6. Exact changed source files and SHA-256

All four source changes are under artifacts/api-server/src/test. No production file changed.

| File | Change | Before SHA-256 | After SHA-256 |
|---|---|---|---|
| artifacts/api-server/src/test/replayPresentationCorrespondence.ts | modified | 1f2eae0662622ee90b2f2135c37932d7d417234f2a1ad874b4842987f330dc2d | 48b9609ff5b1428b546e2437b3fcddc92a8428c5e083977bb9f174eb736b4b93 |
| artifacts/api-server/src/test/replayPresentationL3OwnershipEpoch.ts | added | new file | 057d0be3585d4ee7eb4f7f994339febc7151660676332dcdaf29e23be7d8f84f |
| artifacts/api-server/src/test/replayPresentationL3OwnershipEpoch.focused.test.ts | added | new file | ae2fd8dbc1b7fc0b4aa396079d834106972bc86f1432eaa4ba215356cee12e54 |
| artifacts/api-server/src/test/replayPresentationL3OwnershipEpoch.run.sh | added | new file | e174c2661ff4e97babcd6a289c8299e47be9742696d5ccf5bd6a6db2e4acb9c0 |

The existing correspondence file adds only the import and L3 dispatch (five lines); the legacy non-L3 implementation is untouched. The other files are the scoped helper, focused tests and focused runner. No Health/calculator/identity, shared digest proof, dependent comparison, audit implementation, production, schema/migration, package or configuration source was modified. The test-model identifier receives an L3 suffix only; Health calculation version remains unchanged.

## 7. Integrity and delivered evidence

Pre-edit SHA-256 baseline protected **739 existing source/assets and 307 pre-existing evidence files**. Exactly one existing test-only source changed; the other **738** protected source/assets and **all 307 evidence files are identical**. The three new test source files are separately hashed above. The original L3 capture, adjudication, L2 evidence and global summary remain unchanged. INTEGRITY-AND-RESULTS.json records the full before/after matrix. Git working changes are limited to the four listed test files and the new L3 output directory.

New evidence/report outputs are confined to:

    artifacts/api-server/test-results/replay-presentation/l3-epoch-extension-focused/

- before-hashes.json: immutable pre-edit baseline.
- runner.json and attempt-2.runner.log / attempt-2.runner.exit: final completed 19/19 runner evidence.
- attempt-1.runner.json / attempt-1.runner.log / attempt-1.runner.exit: first failed runner preserved.
- ownership-only.proof.json: complete scoped epoch relation, literal equality and causal-integrity separation.
- L3.proof.json: complete output of the current focused whole-proof evaluation, whose proof completeness remains false.
- validation.json: original-capture hash, fault outcomes, current source digests and unchanged global result.
- attempt-1.ownership-only.proof.json / attempt-1.validation.json: first-attempt auxiliary outputs preserved.
- INTEGRITY-AND-RESULTS.json: exact four source hashes, full protected before/after integrity and actual current outcomes.
- IMPLEMENTATION-REPORT.md / REPORT.html: this report.
- DELIVERY-HASHES.json: exact workspace-relative paths and SHA-256 for changed source files and every other new output (the hash index excludes itself).

## 8. Final status

**Approved test-only epoch extension implemented and verified. Ownership correspondence complete; literal UUID differences preserved. Health fingerprints remain unequal and independently unvalidated. Dependent obligations remain separate. L3 remains NOT PASS. Global original result remains 11 PASS / 4 FAIL. No production files changed; no live/full-suite rerun, L2 reopening, Main Version or GitHub change.**
