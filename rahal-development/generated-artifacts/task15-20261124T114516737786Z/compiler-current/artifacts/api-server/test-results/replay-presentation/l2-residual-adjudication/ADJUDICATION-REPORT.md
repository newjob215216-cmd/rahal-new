# L2 Residual Obligation Adjudication — Read Only

## 1. Decision B

**B: historical own-preimage validation remains genuinely evidence-limited. No remaining obligation can be closed as satisfied under the existing strict model.**

This decision distinguishes two different residuals. The seven DERIVATION_UNPROVEN obligations lack original cryptographic input evidence. The seven EXACT_MISMATCH obligations are already objectively established literal inequality, not missing knowledge. They remain failing strict-contract observations even if original bytes were somehow recovered.

Therefore B does not mean the unequal digests are unknown or that historical evidence loss alone caused all failures. It means the unproven historical validation cannot be completed from the preserved record, while the known literal failure cannot be turned into equality without changing forbidden evidence or the model.

No implementation, source/model/test/harness/fixture edit, live rerun, aggregate promotion, Main Version/GitHub action or L3/L4 work occurred. Only new report/evidence outputs were added.

## 2. Exact source-grounded cryptographic obligation

Original production source is byte-identical to current ownership.ts. Historical/current SHA-256: **1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c**. The original execution source reference is preserved in environment.json; no production source reconstruction or modification was needed.

Source:

- ownership.ts:22 — credentialHash computes native SHA-256 over the original bearer string, returning hexadecimal.
- ownership.ts:23 — bearer is generated using native randomBytes(32), base64url-encoded with the RAHAL-XFER prefix.
- ownership.ts:410–417 — actual confirmation reads the bearer and constructs receiptBody with credentialId first and credential second; the latter is credentialHash(original bearer).
- ownership.ts:40 and 52 — claimReceipt/readReceipt hash the actual JSON.stringify(body) string with native SHA-256, returning hexadecimal.
- ownership.ts:416 — the composite receipt key includes the actual credential ID and acceptance operation.

The required outer input is **the actual original per-leg serialized receiptBody bytes supplied to native Hash.update**, not the saved HTTP request, returned response, receipt row or today's serialization of inferred values. Structurally, the body contains credentialId and the original inner credential digest. This report states the source formula only; it does not construct either original body or hash any guessed body.

For outer own-preimage validation, authentic original serialized bytes would suffice; the raw bearer would not additionally be required merely to recompute the outer hash. Validating that the inner digest came from the actual original bearer would require authentic original bearer/input material. Neither the original outer bytes, raw bearer, nor original inner credential digest is preserved here.

Recipient/owner, acceptance operation suffix, motorcycle identity, timestamps, epochs, Health settings and presentation inputs do not substitute for the missing receiptBody. Operation ID and owner are receipt lookup/context fields, not the two-field confirmation hash body. Issuance receipt bodies and maintenance canonical command strings use other serializers and are not confirmation preimages.

## 3. Already-proven semantic relations

| Relation | Control | Query | Existing proof status |
|---|---|---|---|
| Credential allocation/event | a461024f-3940-4416-834d-f1c824fb91ef | 3aeb99ae-65a9-4449-ba4e-c6a54da8217d | Unique and reverse-unique semantic relation |
| Receipt | ownership-transfer:a461024f-3940-4416-834d-f1c824fb91ef:accept-L2-away | ownership-transfer:3aeb99ae-65a9-4449-ba4e-c6a54da8217d:accept-L2-away | Exact namespace/recipient/operation plus proved typed credential |
| Acceptance operation | accept-L2-away | accept-L2-away | Actual completed acceptance event |
| Issuance intent | transfer-L2-away; issuer rp-L2-A; recipient rp-L2-B | Same actual business intent | Original HTTP issuance 201 and acceptance 200/COMPLETED |

These relations remain proved and have no unresolved relation obligations. All audit correspondence is resolved in the new saved original static proof; there are zero unmatched records. That does not establish equality of their cryptographic inputs or digests.

Original proof controlSecretMatches/querySecretMatches booleans do not expose or authenticate original bearer bytes: the saved issue response and acceptance request contain the same redaction marker. Marker equality must not be promoted to cryptographic evidence.

## 4. Exact status of each of the seven observations

Every row below is the same physical confirmation receipt reobserved at a different saved stage. There are **two distinct per-leg receipt digests**, not seven fresh hashing executions per leg. There remain fourteen proof outcomes: seven EXACT_MISMATCH and seven DERIVATION_UNPROVEN.

| # | Saved stage | Exact original control request_hash | Exact original query request_hash | Status of both obligations |
|---|---|---|---|---|
| 1 | after-transfer | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |
| 2 | before-replay | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |
| 3 | after-replay-absent | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |
| 4 | after-replay-Q | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |
| 5 | before-rejection | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |
| 6 | after-rejection | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |
| 7 | final | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH proven; DERIVATION_UNPROVEN open (B) |

| # | Semantic relation | Literal equality | Control / query own-preimage validation | Dependency proof | Historical exact bytes | Closable under existing model |
|---|---|---|---|---|---|---|
| 1 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |
| 2 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |
| 3 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |
| 4 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |
| 5 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |
| 6 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |
| 7 | Proven credential + receipt + operation | false | null / null — not independently validated | Known UUID dependency; secret dependency incomplete | Absent / absent | No |

For **each** observation, the exact required control input is the authentic original receiptBody serialized input carrying credential a461024f-3940-4416-834d-f1c824fb91ef and its original inner bearer digest. The exact query input is the authentic corresponding serialized input carrying credential 3aeb99ae-65a9-4449-ba4e-c6a54da8217d and its original inner digest. Neither is captured at any of these seven stages. No content is invented in this description; the unknown inner values are not filled in.

Every proof digest pair was cross-checked against its actual original sync_operations row, recipient rp-L2-B and full per-leg receipt key. Appendix A gives every exact proof path; EVIDENCE.json retains per-leg original-row references and response/status metadata.

## 5. Historical availability and archive search

Preserved original evidence contains actual UUIDs, HTTP actor/operation/path/status, expiry intent, receipt keys/response and request_hash values. It does not contain original raw bearer material or the native serialized confirmation body.

The original harness redacted both request and response before persistence (original execution source lines 88–89; current equivalent lines 96–97). All four secret-bearing original HTTP captures contain **[ephemeral fixture credential omitted]**. The original fifteen-table manifests exclude motorcycle_transfer_credentials, so that table's stored credential_hash is not captured.

The availability investigation scanned **282 pre-existing preserved replay-presentation files** (124053496 bytes), including original captures/logs/manifests and derived reports/proofs. It searched for raw credential candidates and the source-ordered historical serialized preimage format using the two actual historical UUIDs, also inspecting parsed JSON strings. No candidate was found. The original capture also has no preserved preimage/receiptBody/credential_hash material field. No reconstructed bytes or candidate hash were generated or computed.

Archive file types/counts: .md: 14, .json: 211, .zip: 2, .log: 30, .txt: 7, .exit: 11, .html: 5, .cjs: 2. This is a statement about the inspected preserved record, **not proof that no external or deleted backup could ever exist**. No external database, secret flow, backup recovery or live scenario was accessed.

Corrected artifacts were searched only for availability/provenance; no corrected byte, value or validation flag was used to validate an original digest. The earlier read-only allocation adjudication's unavailable-input finding remains consistent with the current archive inspection.

## 6. Dependency proof versus own-preimage validation

The credential ID differs literally and is directly included by the source-grounded receiptBody producer. That establishes a known differing dependency and source-grounded non-identical body structure without materializing a body. It does not independently recompute either old outer digest or recover the inner credential digest.

Original bearer entropy was allocated independently in two actual issuances. Its values and equality/difference are not recoverable from marker strings. Do not infer the exact original secret or inner-hash difference from native randomness, timestamps or corrected allocation metadata. The model's dependencyDifferenceProofComplete remains false.

Observed unequal outer digest values are direct evidence of literal inequality. Source code, successful HTTP calls and semantic correspondence explain context, but do not replace authentic historical Hash.update input. This adjudication does not establish a production cryptographic defect; no own-preimage mismatch was demonstrated.

## 7. Can the existing strict model legitimately close anything?

**No — zero of the fourteen residual outcomes can be closed as satisfied.**

replayPresentationProof.ts:120–138 independently separates own-preimage checks from literal equality. Missing original context.preimages returns null/null and DERIVATION_UNPROVEN. Unequal strings always emit EXACT_MISMATCH and, when inputs are absent, DERIVATION_UNPROVEN. finish at lines 141–147 requires zero outcomes/unmatched records for completeness. Credential/audit aliases do not affect those digest rules.

The original receipt relationship can be semantically closed; it is already closed. The remaining seven literal-equality obligations cannot become true through additional source-grounding. Even authentic recovery of both original preimages would only potentially close their independent own-preimage-validation obligations, **not the literal inequality**.

A narrowly documented missing-evidence finding is not a PASS, waiver, or new equivalence rule. The corrected saved positive being complete under the current model is separate evidence about its own inputs; it does not close original L2.

## 8. Permanently evidence-limited boundary and exact remaining gate

Within the frozen preserved original record, the native serialized inputs, inner hashes and original bearer material were not retained. A known serializer cannot regenerate absent original material without prohibited reconstruction. The outer SHA-256 digest is not an invertible record of its preimage. Repetition of the saved hash across stages adds consistency observations, not new input evidence.

Thus independent validation is **permanently evidence-limited from this preserved record**. Only genuinely recovered, authenticated original input evidence tied to the original leg, operation and digest could change the availability finding; this report neither claims such evidence exists nor authorizes its recovery. Borrowing corrected input, assuming a secret, serializing a guessed body or hashing a normalized UUID is not recovery.

The exact original L2 closure gate remains:

1. Literal equality of the original paired confirmation receipt hashes: **failed at all seven observations**.
2. Independent validation of each digest against its authentic original preimage: **unproven at all seven observations**.

Both are required for original whole-proof closure under the existing strict rules. Model change, exception/waiver or evidence substitution is outside scope and cannot be silently used. **L2 cannot be considered closed as a passing whole proof under existing evidence.** This read-only adjudication is complete; the original proof gate is not.

## 9. Read-only verification and integrity

**12/12 static assertion groups completed, exit 0.** They examined saved evidence, source/history fidelity, exact row/digest linkage, evidence availability, semantic relations, strict model rules and file integrity. No tests/model methods were executed and no live run occurred. The investigator executed only through Node stdin; no source/test script was added.

All **737 existing source/assets** and **282 pre-existing evidence files** are SHA-256-identical before/after. Production, model, tests, harnesses, fixtures, original L2, corrected captures, R2, adjudications, runners and aggregate are unchanged. Full hash pairs are in EVIDENCE.json and before-hashes.json. New output hashes are in DELIVERY-HASHES.json.

Only l2-residual-adjudication report/evidence output files were created. No memory or other project file was edited. No Main Version/GitHub, L3/L4, full suite, scenario rerun, hash reconstruction/normalization, obligation downgrade or promotion occurred.

## 10. Final status

- **Decision: B**, for historical own-preimage evidence limitation; literal mismatches remain known strict failures.
- **Seven observations:** each retains EXACT_MISMATCH + DERIVATION_UNPROVEN.
- **Closable residual outcomes under existing evidence/model: 0.**
- **Original L2 closed/PASS: NO.**
- **Exact open gate:** original literal digest equality plus independently validated original preimages.
- **Global gate: NOT PASS — original 15 executed / 11 PASS / 4 FAIL unchanged.**

Stopped after read-only adjudication. No next gate started.

## Appendix A. Exact seven proof paths

**1. after-transfer**

$.observations[["after-transfer","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

**2. before-replay**

$.observations[["before-replay","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

**3. after-replay-absent**

$.observations[["after-replay-absent","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

**4. after-replay-Q**

$.observations[["after-replay-Q","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

**5. before-rejection**

$.observations[["before-rejection","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

**6. after-rejection**

$.observations[["after-rejection","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

**7. final**

$.observations[["final","accept-L2-away","rp-L2-bike-schedule-upsert-0",["rp-L2-bike"]]].state.sync_operations[["rp-L2-B","ownership-transfer","a461024f-3940-4416-834d-f1c824fb91ef","accept-L2-away"]].request_hash

## Appendix B. Key unchanged evidence SHA-256

| File | Before = after SHA-256 |
|---|---|
| artifacts/api-server/test-results/replay-presentation/L2.json | dfe6913e7796229f4413ac7faad58f092e598f45d0a293cfc702416fc9ae096e |
| artifacts/api-server/test-results/replay-presentation/summary.json | 92935fb2cb6911e7d8c64e2029f97eda6ecf92beb3966a3169d59f73ca4f8a7a |
| artifacts/api-server/test-results/replay-presentation/l2-audit-extension-focused/original.new-static-proof.json | 39d0c6d5ebf022e017cab085b60ca1b0feb7926f4337319eee789375e6829e32 |
| artifacts/api-server/src/routes/ownership.ts | 1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c |
| artifacts/api-server/src/test/replayPresentationProof.ts | 05d04d31de5c6776f6d2a397e644cc1ee4f43b0129286b161e58cd3ed88ed321 |
