# L2 cryptographic dependency adjudication — READ ONLY

## 1. Decision C: stronger than observation alone, weaker than unavoidable output inequality

**C — Proven source-defined preimage nonidentity; observed digest inequality is consistent with, and expected under, SHA-256 collision resistance. The exact historical derivations remain independently unvalidated.**

A is too strong as written: different inputs do not mathematically guarantee different SHA-256 outputs. Collision resistance is not injectivity. B is too weak: the known credential UUID difference and unchanged serializer establish a differing input dependency and nonidentical source-defined preimages, even without their complete byte strings.

The UUID difference is sufficient to establish **input nonidentity**, not to establish an unavoidable or exclusive cause of **output inequality**. We can offer a source-grounded, cryptographically consistent explanation; we cannot certify the exact original hashing or isolate all historical contributions from unavailable material.

The prior residual adjudication's Decision B concerned historical input availability. It is not retracted or rewritten. This brief's A/B/C alternatives ask a different question: what dependency reasoning remains possible without those inputs.

## 2. Proven input differences and known versus unknown bytes

Production source: artifacts/api-server/src/routes/ownership.ts.

| Fact | Evidence / source | What it establishes |
|---|---|---|
| Control credential ID | a461024f-3940-4416-834d-f1c824fb91ef; original issuance response and actual confirmation URL | Known actual string |
| Query credential ID | 3aeb99ae-65a9-4449-ba4e-c6a54da8217d; original issuance response and actual confirmation URL | Known actual string, literally different |
| Credential UUID generation | line 263: native randomUUID(); returned at line 266 | Actual allocation dependency; not a digest normalization rule |
| Independent bearer generation | lines 23 and 260: native randomBytes(32), base64url and RAHAL-XFER prefix | Independent issuance events; does not prove historical bearer values differ |
| Inner digest | line 22: SHA-256 of the original bearer string, hexadecimal | Known formula and representation; actual original inner digests unknown |
| Receipt hash body | line 417: two-field object, credentialId then credential, where credential is the inner digest | UUID flows directly into the serialized hash input |
| Outer digest | lines 40 and 52: SHA-256 of JSON.stringify(body), hexadecimal | Known native serializer/hash formula |
| Receipt namespace | line 416: ownership-transfer, actual credential ID, acceptance operation | Proven receipt linkage; not itself the hash body |

The original execution source reference is recorded in replay-presentation/environment.json. That historical ownership.ts is byte-identical to current ownership.ts, SHA-256 **1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c**. Original HTTP events preserve the UUIDs and successful issuance/confirmation, not the bearer material.

**Known:** actual credential ID field values, their ordinary ASCII representation, source-defined property order, serializer/hash algorithms, hash field encoding, operation/recipient relationship, and the two saved hexadecimal digest strings.

**Unknown:** original bearer strings/entropy; actual inner SHA-256 values; complete original serialized receiptBody strings and exact native Hash.update byte sequences. The source gives the representation of the missing inner value (hexadecimal), not its actual characters. The exact complete preimages remain unavailable.

The original request and response bearers were redacted. The original fifteen-table manifests omit motorcycle_transfer_credentials and its credential_hash. The preceding unchanged availability investigation inspected 282 preserved files and found no original bearer or serialized confirmation-preimage candidate. This report uses that preserved finding, not a fresh recovery or a corrected capture. All 289 files now in the pre-existing evidence tree, including that report, are protected unchanged.

Equal redaction markers and the original proof's controlSecretMatches/querySecretMatches flags do not prove raw-secret or inner-digest equality. Independent allocation does not prove that the unknown bearer values or inner digests differ.

## 3. What is provable about the preimages

Let P_control and P_query denote the original source-defined serialized confirmation hash inputs; these are mathematical names, not constructed byte strings.

The producer forms an ordinary two-field object with the actual credentialId string. Standard JSON.stringify preserves that field's distinct string value; UTF-8 preserves distinct ordinary ASCII UUID text. The other field cannot replace or erase the credentialId member. Thus the source-defined serialized inputs are **nonidentical**, regardless of whether the unknown bearer strings or inner digests happened to coincide.

This is a source-grounded structural proof of input nonidentity. It does **not** disclose complete original bytes, authenticate their capture, compute either digest, or claim the persisted hashes were independently verified against those bytes. It also does not justify setting the existing dependencyDifferenceProofComplete field to true: the full original secret-derived material remains missing.

No raw credential, prefix/suffix preimage, request body or complete hash input was generated or reconstructed. No source formula was executed to hash guessed, symbolic, inferred or corrected inputs.

## 4. What is and is not provable about SHA-256 outputs

**Proven from saved evidence without hashing preimages:** the original digest strings are literally unequal. No cryptographic computation is needed to compare those already saved strings.

**General deterministic property:** identical actual inputs to the same unchanged SHA-256 computation give identical outputs. Conversely, unequal genuine outputs of that computation imply unequal inputs. That conditional statement does not independently authenticate these persisted historical digests as outputs of the presumed original inputs.

**Not a valid implication:** P_control different from P_query does not entail SHA256(P_control) different from SHA256(P_query). SHA-256 permits collisions in principle. Collision resistance makes finding collisions computationally infeasible under its usual assumption; it is not a proof that this particular pair cannot collide. No numerical collision probability or random-oracle assumption is asserted here.

**Supported expectation:** under the ordinary collision-resistance expectation, different source-defined receipt inputs are expected to yield different hashes. The observed inequality is consistent with that normal behavior and the known differing dependency. There is no requirement to expect identical hashes merely because the acceptance events correspond semantically.

**Not established:** exact historical recomputation; independent validity of either old digest; equality/difference of the old inner hashes; exclusive attribution of output inequality to UUID rather than all differing inputs; absence of every possible storage/runtime/hash defect. No production cryptographic defect is demonstrated either. A synthetic example or corrected positive would not answer these original-input questions and was not used.

## 5. Existing strict model: the correct separation and an implementation qualification

artifacts/api-server/src/test/replayPresentationProof.ts:120–138 separates literal digest comparison from own-preimage validation. It records null when authentic original preimage context is absent. For unequal original digests it emits EXACT_MISMATCH, plus DERIVATION_UNPROVEN when validation lacks input evidence. finish at lines 141–147 requires no remaining outcomes/unmatched records or unresolved relations for completeness.

For these seven original L2 observations, retaining both failures is correct under the unchanged strict contract:

- Proven semantic receipt/credential/acceptance correspondence cannot make unequal saved digests equal.
- Source-grounded preimage nonidentity and a collision-resistance-consistent explanation cannot validate either hash against its original bytes.
- Even valid original own-preimage checks would not remove the literal mismatch.
- Even hypothetical literal equality would not, as a matter of evidence, independently authenticate either digest's derivation.

**Code qualification:** this ledger emits the missing-preimage outcome conditionally inside its unequal-digest branch. In an equal-digest/null-preimage case, the digest proof records DERIVATION_UNPROVEN but that branch does not emit a standalone outcome. Consequently this report does not claim the implementation universally enforces an unconditional own-preimage gate for every equal-digest comparison. That does not alter original L2: all seven digests are unequal and both outcome types are present. No model change or new case execution was undertaken.

Neither requiring literal equality for a strict paired contract nor independently validating each original digest is weakened by the fact that the input difference is explainable. An explained failing precondition remains a failing strict comparison, not derived equivalence.

## 6. Every original request_hash obligation remains unchanged

Receipt owner / recipient: rp-L2-B. Acceptance operation: accept-L2-away. Unique credential, full receipt and acceptance-event relations were already proven. There is one physical receipt per leg, observed at seven stages; not fourteen independent hashing executions.

| # | Stage | Original control request_hash | Original query request_hash | Existing outcomes / closure |
|---|---|---|---|---|
| 1 | after-transfer | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |
| 2 | before-replay | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |
| 3 | after-replay-absent | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |
| 4 | after-replay-Q | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |
| 5 | before-rejection | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |
| 6 | after-rejection | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |
| 7 | final | e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373 | a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd | EXACT_MISMATCH + DERIVATION_UNPROVEN; not closable |

For each row: semantic correspondence is proven; source-defined preimages differ; literal digest equality is false; own-preimage validity remains null/null; existing complete dependency proof remains false; no outcome can legitimately be closed as satisfied from this evidence under the existing model. EVIDENCE.json retains each exact proof path and the unmodified fields separately.

## 7. Is this the final evidence boundary for L2?

**Yes, under the frozen preserved original evidence and unchanged strict model.** Source dependency reasoning can establish input nonidentity and explain why byte-identical hashing inputs were not established. It cannot recover unavailable exact input material or change the already observed literal inequality.

This is not a claim that no authentic historical input could exist in some external/deleted backup. None was recovered or sought. Such genuine recovery could address own-preimage validation if authenticated and tied to each leg; it would still not make the original unequal digest strings equal. No reconstruction, evidence substitution, corrected-run borrowing, exception, waiver or model weakening is allowed here.

The exact open gate remains **seven failed literal-equality observations plus seven unproven historical own-preimage validations**. There is no legitimate closure/promotion within the current evidence and contract. Completing this adjudication is not completing L2 as a passing proof.

## 8. Read-only checks, integrity and final status

**6/6 necessary read-only static assertion groups completed, process exit 0.** Checks verify prior protected hashes, the seven digest/outcome records, original HTTP credential linkage, historical/current source fidelity, strict ledger behavior and unchanged aggregate/file integrity. They do not execute the model, tests, live scenarios, or serializer/hash formulas on any credential/body. Only actual existing file bytes were hashed for integrity.

**738 existing source/asset files and 289 prior evidence files unchanged; zero protected-file changes.** Production, tests, harnesses, fixtures, correspondence model, original/corrected evidence, previous reports and aggregate remain SHA-256-identical. No Main Version/GitHub operation occurred. Full before/after hashes, assertions and source references are in EVIDENCE.json; delivery-file hashes are in DELIVERY-HASHES.json.

Only new report/evidence outputs were created in l2-cryptographic-dependency-adjudication. Prior wording/reporting is preserved; this report adds the explicit noninjectivity qualification rather than editing history. No implementation, live rerun, promotion or L3/L4 work.

- **Decision C:** nonidentical source-defined inputs; collision-resistance-consistent observed inequality, not unavoidable different outputs.
- **Original historical digest validation: still unproven.**
- **Residual outcomes closable as satisfied: 0.**
- **Original L2: remains NOT PASS.**
- **Global gate: NOT PASS; original 15 executed / 11 PASS / 4 FAIL unchanged.**
- **Final boundary:** reached for this evidence/contract; stopped after adjudication.
