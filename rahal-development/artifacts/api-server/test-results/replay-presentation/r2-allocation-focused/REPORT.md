# Health V9 — R2 test-only allocation correction

## Final decision

**Focused corrected R2: PASS. Replay × Presentation: NOT PASS.**

The original saved run remains **15 executed / 11 PASS / 4 FAIL**, including original R2 **FAIL / ORDER_MISMATCH**. This is a new, separately scoped execution, not a rewrite or reinterpretation of that saved run. Adjudication B remains closed: a production history-ordering defect was not demonstrated.

Only the authorized R2 allocation correction and focused R2 validation were performed. No full 15-scenario run, Main Version operation, GitHub operation, production edit, deployment, comparator change, SQL-contract change or stored-ID repair was performed.

## Exact changed test-source files and SHA-256

All six source paths below are under `artifacts/api-server/src/test/`. `NEW` means the file did not exist before this correction.

| File | Before SHA-256 | After SHA-256 |
|---|---|---|
| `replayPresentationHarness.ts` | `cd893218afffc8a357caab816dc35c7c94f365a94e2c3161549b43089f5fbf19` | `3f2b5d7ede64f30fbb55ac52e1b02a96ab1979672c69271ff2238f6a81e41b20` |
| `replayPresentation.integration.test.ts` | `611477594bdd1fde6ee2ac17b0751eb35289991783570f9e40895d8ce89799cf` | `0443b55d5bea28da95455822ff386a63da938ffea87adae66a7bcc206058dc2a` |
| `replayPresentationR2Allocation.ts` | NEW | `75477a1f886689996a84d9406f8847d677644742706bbf4fb7a5365de03f33d7` |
| `replayPresentationR2Allocation.unit.test.ts` | NEW | `edf3cc535974ad8e63bc1b2a87582377d157b3aa2138574e9f2b5a1947ef9367` |
| `replayPresentationR2Allocation.focused.test.ts` | NEW | `c8f17f773ee6256a5c638d4b030e8cc4b7d0819cc401a7a20b37c56a5b16c7d6` |
| `replayPresentationR2Allocation.run.sh` | NEW | `60203c8e54246be917d6e89918a936743c34214cf649fc156b806c97621d3953` |

The harness adds guarded request dispatch, role/leg controls and unconditional cleanup. The existing integration test opts in for R2 only and delegates its unchanged business scenario to the shared R2 helper; it was **not executed** as a full suite. Its original baseline-status assertion is passed into the helper, preserving failure classification.

The helper contains allocation control and the shared original R2 create/update/delete sequence. The two new test files cover guard behavior and real paired HTTP/database executions. The new runner selects only those two files and writes only the new focused output directory.

Generated evidence and this report are under `artifacts/api-server/test-results/replay-presentation/r2-allocation-focused/`; they are not production or comparator source changes.

## Actual allocation boundary and R2 isolation

Inspection confirmed that production allocates a candidate snapshot UUID at `healthIntelligence.ts:181`, before persisted-result reuse at lines 194–195. Category UUID allocation is a separate call at line 204. Production history retains its SQL selection at line 333.

The test temporarily wraps the Node crypto builtin and refreshes its named exports. It does **not** seed every UUID call. Returning a controlled snapshot allocation requires all of:

1. An enabled R2 controller with no overlapping hook owner.
2. The real harness's disposable, unpoisoned database guard: loopback `127.0.0.1:55439`, generated `phase1_test_replay_*` database, motorcycle `rp-R2-bike`, actor `rp-R2-A`.
3. Server-side `AsyncLocalStorage` context established only for actor `rp-R2-A`, method GET and exact path `/api/motorcycles/rp-R2-bike/health`.
4. The actual first caller frame naming `calculateAndPersistUnshared`, the **full absolute path** of the production Health route, and its uniquely inspected snapshot-allocation source line.

Every other call delegates to the captured original native UUID generator. Category IDs are not seeded, relabeled, rewritten or substituted. Unit checks reject a same-basename caller from another path as well as wrong HTTP methods, actors and motorcycle paths.

The control leg obtains legitimate native UUIDs at the real snapshot call site for baseline/create/update. The restored query leg supplies those original UUIDs at that same call site before insertion. Role selection follows the already-known R2 operation, not UUID-call number. Repeated calculation attempts reuse the role's plan; delete aliases baseline because the restored baseline fingerprint already exists.

The live audit records **11 snapshot allocation attempts per leg**, but only **3 actual persisted snapshots per leg**. Each leg also records **30 category-site calls delegated to native UUID allocation**. Thus candidate calls and physical insertions are explicitly distinct.

Cleanup restores both default and named builtin exports. It runs in `finally`, on harness stop and before a new fixture setup. Both live paired executions and the unit cleanup check prove restoration. No other product scenario was executed.

## Reset proof

Both positive leg starts independently query the real database for zero R2 snapshot rows:

| Leg | Snapshot rows at start | Attempt counter at start | Control plan |
|---|---:|---:|---|
| Control | 0 | 0 | Empty; obtain native allocations |
| Restored query | 0 | 0 | Preserve only the three native control allocations |

The first snapshot attempt is numbered 1 in **each** leg. The role resets to baseline. The database checkpoint and original frozen semantic clock are restored before query execution. A nonempty checkpoint or absent/incomplete control plan fails closed.

The negative pair has its own fresh fixture/controller and control plan; no allocation plan leaks between positive and negative cases.

## Actual persisted TEXT-ID ranking

Positive run, PostgreSQL `ORDER BY calculated_at DESC, id DESC`:

| Descending rank | Snapshot role | Control persisted ID | Query persisted ID |
|---:|---|---|---|
| 1 | Create | `c9a00f90-cf11-4add-997a-32d36dbfd901` | `c9a00f90-cf11-4add-997a-32d36dbfd901` |
| 2 | Baseline / checkpoint | `76ff2310-45e2-4090-aa40-5e64cc08dfa2` | `76ff2310-45e2-4090-aa40-5e64cc08dfa2` |
| 3 | Update | `18366cee-2a93-403e-b6ff-e5f4451e8c76` | `18366cee-2a93-403e-b6ff-e5f4451e8c76` |

Ranking is deliberately **not** forced into chronological baseline/create/update order. Native random allocations may produce any ranking; the requirement is identical relative ranking in the two restored worlds. Here both are **create → baseline → update**.

All three snapshots in both positive legs retain exactly equal `calculated_at` values: **2026-10-04T00:46:53.167Z** in the pool-row capture. They retain calculation version **9.0.0**. This is the new disposable run's clock, not a rewritten timestamp from the original saved run.

No fingerprint, category ID/FK, calculation timestamp or version is edited after insertion. Category IDs remain independently native-allocated; the unchanged typed correspondence model proves their actual rows and snapshot relationships. The original serialized create/update/delete commands are compared exactly to the saved R2 commands. Existing replay, physical row-count and immutable-history assertions remain active.

## Focused validation command and completed result

From the repository root:

```sh
bash artifacts/api-server/src/test/replayPresentationR2Allocation.run.sh
```

The runner initializes a private loopback PostgreSQL cluster, applies existing committed migrations only to its generated disposable fixture and destroys the cluster afterward. No application or deployed database is targeted.

The command runs only:

```text
src/test/replayPresentationR2Allocation.unit.test.ts
src/test/replayPresentationR2Allocation.focused.test.ts
```

**Completed runner: 2 files passed; 11 tests passed; 0 failed; exit 0.**

Breakdown: 8 R2 guard/allocation unit checks, 1 positive live paired execution, 1 negative live paired execution and 1 saved-evidence/builtin-restoration integrity check. The intentional negative oracle failure is asserted as expected, not converted into a passing product contract.

Two earlier successful focused runs are retained separately in `initial-success/` and `status-preserving-success/`. They are not added to the final command's count. The final evidence uses the exact final source hashes above.

No broad typecheck or other scenario suite was run under this authorization.

## Positive proof-manifest and SQL assertion results

- Unchanged comparator result: **NO_DEVIATION_OBSERVED**.
- Proof `summary.complete`: **true**.
- **39** matched records: 1 motorcycle, 1 passport, 3 commands, 1 ownership epoch, 3 snapshots, 30 category rows.
- **0** unmatched records and **0** unresolved record obligations.
- **11/11** ordered-response proofs: **ORDER_AND_PAYLOAD_EQUAL**.
- Every ordered proof passes each leg's production-order, current-epoch/filter/truncation, exact DTO and cross-leg index-correspondence checks.
- Independently executed PostgreSQL ordering queries return identical persisted-ID sequences across legs.
- **72/72** digest observations are literally equal. Their internal preimage derivations remain explicitly **DERIVATION_UNPROVEN** in the existing model; this report does not claim independent preimage verification or weaken the digest contract.
- Capture SHA-256 and source-code digests in both proof headers were checked against the actual files.
- Proof headers preserve original raw R2 result **FAIL** and global gate **NOT PASS**.

API responses are never sorted, normalized or rewritten. The oracle and production SQL source remain byte-identical.

## Intentional negative allocation-precondition result

The negative case executes the same real HTTP/database scenario. At the actual snapshot UUID call, **before INSERT**, query baseline is assigned the control create allocation, and query create is assigned the control baseline allocation. It does not edit captures or update stored identifiers.

The unchanged oracle throws `CorrespondenceFailure` with assertion-failure classification:

- Proof result: **ORDER_MISMATCH**.
- Proof complete: **false**.
- **10/11** ordered-response proofs report **ORDER_MISMATCH**; the initial single-row history cannot yet expose the rank reversal.
- Each leg's own SQL selection/order/filter checks still pass.
- The proof records 10 order outcomes plus 420 strict exact-value outcomes. No outcomes were removed.
- All 39 record correspondences are proved; no missing identity proof is used to manufacture the order result.
- Literal digest equality remains intact, isolating the fault to the paired allocation precondition.

The negative focused test passes only because it successfully observes the required failing product contract.

## Production/model and saved-original integrity

**525 protected API/DB/API-spec/mobile production files: 525 unchanged; 0 changed.** A repository-wide tracked-diff check permits only the two existing test-source edits listed above.

Before and after SHA-256 are identical for the production route:

```text
artifacts/api-server/src/routes/healthIntelligence.ts
226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de
```

The Health calculator, canonical identity, DB schema/migrations and production history SQL are unmodified. The comparator, correspondence model and proof-ledger sources are also byte-identical. No production database or old Health snapshot was modified.

Saved original R2, before = after:

```text
artifacts/api-server/test-results/replay-presentation/R2.json
365f429fe6d9d4fdde599cdb90d1f033aa69865299b23b77b3ca16455938b1cd
result: FAIL
```

Saved original R2 correspondence proof, before = after:

```text
artifacts/api-server/test-results/replay-presentation/correspondence-focused/R2.proof.json
e157a7714e78c323cc7712cbd034e8d77737a28260cb1cf766e111fdbc1cf095
```

Saved aggregate summary, before = after:

```text
artifacts/api-server/test-results/replay-presentation/summary.json
92935fb2cb6911e7d8c64e2029f97eda6ecf92beb3966a3169d59f73ca4f8a7a
15 executed / 11 PASS / 4 FAIL
```

## Evidence files and stop boundary

All paths below are relative to the new `r2-allocation-focused/` output directory:

- `before-hashes.json`: initial clean-worktree baseline and protected file hashes.
- `source-hashes-and-integrity.json`: full before/after production/source/protected-artifact checks and final scope/ranking results.
- `artifact-hashes.json`: hashes of the final runner, captures, proofs and integrity files.
- `focused-run.log`, `focused-run.exit`, `runner.json`: actual completed focused command evidence.
- `environment.json`: private-cluster/source-worktree provenance.
- `focused-summary.json`: separately scoped outcomes, native-builtin restoration and original saved-result integrity.
- `positive.capture.json`, `positive.proof.json`: new real positive execution and its unchanged-oracle proof.
- `negative.capture.json`, `negative.proof.json`: new real boundary-fault execution and retained failing proof.
- `initial-success/`, `status-preserving-success/`: preserved earlier successful focused executions.

**Final gate: Replay × Presentation NOT PASS. Original 11 PASS / 4 FAIL unchanged.**

Stop here. No full-suite authorization is inferred from the corrected focused R2 result.