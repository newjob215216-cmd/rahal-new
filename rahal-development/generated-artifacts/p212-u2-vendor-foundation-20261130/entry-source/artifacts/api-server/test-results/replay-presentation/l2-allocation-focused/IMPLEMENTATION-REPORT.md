# Health V9 — Focused L2 allocation correction

## Status: BLOCKED / NOT COMPLETE

The authorized test-only dual-allocation controller is implemented. Its allocation and new-preimage checks worked in all three live paired executions.

**The full focused run did not pass: 16 executed / 13 PASS / 3 FAIL, completed process exit 1.**

The unchanged strict correspondence model cannot pair independent audit-log row IDs. Fixing that would require a separately authorized model change; controlling audit IDs, omitting audit captures or weakening assertions would violate this brief. None was done.

**Replay × Presentation remains NOT PASS: original 15 executed / 11 PASS / 4 FAIL.**

## 1. Exact changed test-only files and hashes

Paths below are relative to `artifacts/api-server/src/test/`.

| File | Before SHA-256 | After SHA-256 |
|---|---|---|
| `replayPresentationHarness.ts` | `3f2b5d7ede64f30fbb55ac52e1b02a96ab1979672c69271ff2238f6a81e41b20` | `e4344802eebb0cb1efb8df945d6ed6d95dbf5c4eaf577cb633f79fa782705629` |
| `replayPresentationL2Allocation.ts` | ABSENT | `29cfececec7a6191cb16c6d82446be5585a64faee1b25071eb1f42d0bb220fd9` |
| `replayPresentationL2Allocation.unit.test.ts` | ABSENT | `9ec9a3525cbd8821b5a09654f4850d2d86dcdc7ab404e6603e3df616e9227ecd` |
| `replayPresentationL2Allocation.focused.test.ts` | ABSENT | `4ae92fcc83da3617ef0f140a9be542983de6b4a6b67b35545138bf21edac814d` |
| `replayPresentationL2Allocation.run.sh` | ABSENT | `d5e38ad05a48196a3724a5e40c8f1c7fc9206eb8cd1803499c087f39f7fcc4f3` |

The shared harness only adds an opt-in L2 dispatch/controller, mutual exclusion with R2, reset initiation and cleanup on setup/stop. Default behavior remains native. The original full-suite file and all comparator/model files are unchanged.

New evidence/report files are confined to `artifacts/api-server/test-results/replay-presentation/l2-allocation-focused/`. `before-hashes.json`, `integrity.json` and `IMPLEMENTATION-EVIDENCE.json` retain complete protected-file hashes. `DELIVERY-HASHES.json` records generated artifact hashes, excluding itself.

## 2. Controller boundaries

Fixture guard requires:

- Exact motorcycle `rp-L2-bike` and issuer `rp-L2-A`.
- Private generated `phase1_test_replay_*` database, loopback `127.0.0.1`, port `55439`.
- Non-poisoned disposable fixture.
- POST `/api/motorcycles/rp-L2-bike/transfer-credentials`, issuer header `rp-L2-A`, loopback peer.
- Parsed issuance operation **`transfer-L2-away`**, numeric expiry **30**, validated when allocation occurs after Express body parsing.

Controlled sources are identified from exact unchanged statements and the actual first caller frame at the **full absolute ownership source path**:

- `secureCredential` native `randomBytes(32)`: `ownership.ts:23`, used at issuance line 260.
- Credential-row native `randomUUID()`: `ownership.ts:263`.

No global ordinal or seed is used. Exact path boundaries reject a prefixed look-alike path. Callback/randomBytes overloads, wrong sizes, wrong methods/actors/paths/body intent and all unrelated source sites delegate to native functions.

Neither ownership epoch UUID, audit IDs, Health snapshot/category IDs, sync IDs, fixture IDs nor authentication entropy is controlled. Live checks confirm independent new ownership epoch and snapshot IDs in the two legs.

The new class refuses another active controller or foreign builtin bindings. The shared harness refuses simultaneous R2/L2 activation. Default and named builtin exports are restored on close and before teardown/next setup.

## 3. Proof of native capture and reset

Each live pair performs:

1. Fresh L2 setup and common DB/clock checkpoint.
2. Control leg with zero credential rows; capture one genuine native UUID and one genuine native 32-byte buffer at the production issuance sites.
3. Real HTTP issuance 201 and acceptance 200 / COMPLETED.
4. Restore the same checkpoint/semantic clock.
5. Query leg with zero credential rows and preserved private native plan.
6. Replay each allocation before the real row insertion, or inject the selected independent native-allocation fault.
7. Close the controller in `finally`, restore exports and clear retained entropy/preimage buffers.

Audit metadata records two leg resets with allocation count zero, two UUID events, two 32-byte entropy events and source frames. Raw entropy/bearer values are never recorded. One-way entropy hashes establish equality/difference without revealing the values.

All three live pairs satisfy:

- Exactly two real issuances and two real confirmations.
- Exact original schedule command strings and original L2 business sequence.
- Six actual confirmation preimage observations: read/read/claim in each leg.
- Native export restoration and private-buffer clearing.
- No capture, persisted hash, UUID or response rewritten.

## 4. Positive live result

**Allocation/receipt input result: established. Full strict proof/test result: FAILED.**

- Both UUID events returned the same control-native UUID.
- Both entropy events returned identical 32-byte control-native input; query replay was not a new native allocation.
- Actual serialized confirmation body bytes are identical.
- All eight confirmation digest observations are literally equal: seven manifest stages plus the untouched returned final manifest.
- Each digest independently validates against its own actual captured input.
- Receipt, credential and ownership-epoch correspondence remains active.
- Strict digest comparison remains unchanged.

Nevertheless the proof is:

```text
complete: false
result: AMBIGUOUS
literalMismatches: 0
AMBIGUOUS outcomes: 24
unmatched audit record observations: 48
```

The test intentionally requires full proof completion and fails at that requirement. It was not changed to accept a partial pass.

## 5. UUID-negative live result

Fault: at the **real query credential-row UUID allocation**, supply a fresh native UUID instead of the control UUID. Keep the captured control entropy unchanged. The real query issuance and confirmation still succeed with their legitimate credential.

- Credential UUID differs; entropy hash remains equal.
- Actual serialized bodies differ.
- **Eight literal `request_hash` mismatches** are observed.
- Every new digest remains valid against its own original input.
- Strict proof summary is **EXACT_MISMATCH**, incomplete.
- An additional 24 audit ambiguities / 48 unmatched observations remain.

The negative's allocation-boundary mismatch detection is demonstrated, but its full focused assertion also requires absence of unrelated outcomes and therefore **FAILED**. No captures were edited.

## 6. Entropy-negative live result

Fault: at the **real query `secureCredential` randomBytes(32) allocation**, supply fresh native entropy instead of the control input. Keep the captured control UUID unchanged. The real query issuance stores its actual credential hash and confirmation accepts the corresponding real bearer.

- Credential UUID remains equal; entropy hash differs.
- Actual serialized bodies differ.
- **Eight literal `request_hash` mismatches** are observed.
- Every new digest remains valid against its own original input.
- Strict proof summary is **EXACT_MISMATCH**, incomplete.
- An additional 24 audit ambiguities / 48 unmatched observations remain.

Again, mismatch detection is demonstrated but the full negative focused assertion **FAILED** because additional audit ambiguities remain. No captures were edited.

## 7. Proof-manifest blocker and original evidence

The model establishes motorcycle, command, credential, epoch, snapshot and category relations in `replayPresentationCorrespondence.ts:278–287`. It does not establish an audit-ID relation.

The strict table walker uses each row's namespace-specific identity and requires one corresponding candidate (`replayPresentationCorrespondenceComparison.ts:5–14, 51–74`). For `state.audit`, the native row UUID remains unmapped, so it finds zero counterparts.

Each leg legitimately has three audit rows:

- `TRANSFER_CREDENTIAL_CREATED`
- `OWNERSHIP_TRANSFER_COMPLETED`
- `OWNERSHIP_ACCEPTED`

Those audit UUIDs must stay independently native under the user's brief. Across eight compared observations, this yields 24 ambiguity outcomes and 48 unmatched control/query record observations.

**This is pre-existing, not introduced by the allocation controller.** The saved original L2 proof contains:

```text
EXACT_MISMATCH: 7
DERIVATION_UNPROVEN: 7
AMBIGUOUS: 21
unmatched record observations: 42
```

Its seven stages versus this live comparison's additional returned-final stage explain 21 versus 24 audit ambiguities. The earlier hash-focused adjudication did not highlight those additional existing model obligations. Its B decision correctly identifies the hash-input precondition but does not establish that fixing it alone completes the entire proof manifest.

No audit IDs were controlled. No audit observations were omitted or sorted. No model/comparator extension was made. The failing assertions and raw runner output are preserved.

## 8. New versus historical own-preimage evidence

The controller performs a pass-through observation only at confirmation `readReceipt`/`claimReceipt` SHA-256 constructor sites (`ownership.ts:52 / 40`), in the exact recipient confirmation path with operation `accept-L2-away`.

Native `Hash.update` receives the original production serializer's bytes; native `Hash.digest` returns the original native result. The observer copies the actual input, never rebuilds it from a redacted HTTP request or table row. Native hashing is not replaced.

The unchanged proof ledger receives these actual inputs privately and independently rehashes them. The raw serialized strings are not persisted in captures/proofs. Private buffers are cleared and proof-context strings dropped after comparison.

| Claim | Positive new pair | UUID-negative new pair | Entropy-negative new pair | Old historical L2 |
|---|---|---|---|---|
| `literalDigestEqual` for confirmation | true | false | false | false |
| Own original preimages validate | true / true | true / true | true / true | null / null; unavailable |
| Digest status | `OWN_PREIMAGES_VALID` | `OWN_PREIMAGES_VALID` | `OWN_PREIMAGES_VALID` | `DERIVATION_UNPROVEN` |
| Actual UUID + entropy coordination | both equal | UUID deliberately different | entropy deliberately different | UUID different; bearer/inner hash unavailable |
| Model `dependencyDifferenceProofComplete` | false, unchanged | false, unchanged | false, unchanged | false, unchanged |
| Semantic receipt/credential/epoch relation | established | established | established | previously established |
| Whole manifest complete | false — audit gap | false | false | false |

These claims remain independent. Native entropy/UUID audit metadata supports new allocation dependencies but is not used to override the model's dependency-proof flag. Equal saved redaction markers still are not treated as proof of historical bearer consistency. Unrelated digest fields without separately captured inputs are not promoted to own-preimage validation.

## 9. Production and saved evidence integrity

**729 other existing source/asset files are byte-identical.** The only changed existing source is the test harness; the other four source files are newly added tests/helper/runner.

All production API, Health, schema/migrations, SQL contract, API spec, mobile and Control Center sources are unchanged. All model/comparator and closed R2 implementation files are unchanged.

**233 pre-existing evidence files are byte-identical**, including:

- Original `L2.json`.
- Original L2 proof and saved aggregate.
- Closed corrected R2 captures, proofs, runner results and reports.
- Closed L2 adjudication artifacts.

No Main Version/GitHub operations, full 15-scenario execution or production database access occurred. The private cluster is stopped/deleted by the shell trap after the failed runner.

The disclosure scan found **zero actual bearer-pattern matches** in the new saved output.

## 10. Focused command and completed results

Executed from repository root:

```sh
bash artifacts/api-server/src/test/replayPresentationL2Allocation.run.sh
```

Exact runner selection:

```text
replayPresentationL2Allocation.unit.test.ts
replayPresentationL2Allocation.focused.test.ts
```

Actual expanded Vitest command and migration output are in `command.log`; JSON results in `runner.json`; completed exit in `command.exit`.

**12/12 unit tests PASS.** Coverage includes fixture guards, wrong request/body/source rejection, overlap, callback delegation, empty/reset/duplicate guards, native single-input sensitivity, dual-input equality, buffer cloning/clearing and named/default export restoration.

**Live focused file: 1 PASS / 3 FAIL.**

- PASS: production/model/R2/saved-evidence integrity and cleanup.
- FAIL: full positive strict-proof completion.
- FAIL: UUID-negative full-outcome exclusivity.
- FAIL: entropy-negative full-outcome exclusivity.

**Single completed run: 16 executed / 13 PASS / 3 FAIL; exit 1; two files, one failed / one passed.**

No rerun was made merely to conceal the known model blocker. No passing count is inferred by summing hypothetical or partial executions.

## 11. Final global gate and next approval boundary

**L2 work is not complete against the requested positive whole-proof criterion.**

Implemented test-only allocation correction is working at its intended native boundaries, but focused acceptance remains blocked by existing audit correspondence. The safest next step would be a **separate authorized audit-correspondence investigation/proposal**, not automatically modifying the model, pinning audit IDs or weakening the oracle.

**Replay × Presentation remains NOT PASS: original 15 executed / 11 PASS / 4 FAIL. Original L2 remains FAIL and original R2 remains FAIL in the untouched saved aggregate.**

Stopped after focused L2 validation and this blocked-result report.