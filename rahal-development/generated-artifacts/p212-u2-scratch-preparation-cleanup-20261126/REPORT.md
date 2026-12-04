# RAHAL P2.12 — bounded Scratch preparation cleanup extension

## Authority and scope

Authority: `attached_assets/Pasted-WORKSTREAM-RAHAL-P2-12-ACTIVE-UNIT-U2-Schema-and-Catalo_1795654930827.txt`, sections 1–8. This supersedes no architecture, runtime identity, Guard decision or unit acceptance contract.

| Requirement | Authority | Permitted work | Boundary |
|---|---|---|---|
| Preserve live descendant and previous five files | §1, §7 | Fresh read-only baseline and hash comparison | No recreation, reset or Git writes |
| Reuse existing synchronous cleanup | §§2–3 | Change statement lifetimes in the two named functions | No new cleanup helper, opener, retry or admission |
| Focused deterministic coverage | §§4, 6 | Mocked real exported functions, source-boundary/type checks and manifests | No real SQLite binding, opening, native artifact or qualification |
| Preserve contracts and report limitations | §§5, 8 | Record current inputs and unresolved dependencies | U2 OPEN; U3/U4 inactive |

The controlling LOCKSTEP and Owner Decision Register remain unchanged. U1 remains Owner-recorded CLOSED, with independent original receipt recovery NOT VERIFIED, not reopened. This delivery does not claim full Inspector completion or U2 closure.

## Live baseline reconciliation

Actual live HEAD was `94a5517c7e6c6664aebd3ed1f1e781e7e12fee20`, not the directive's historical `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`.

The live commit is a direct child of the historical reference and contains exactly the previous five-file cleanup delivery. Every one of those five files matched its prior delivered after-hash. They were already committed before this task began; this task created no commit and did not attempt to recreate them as uncommitted changes.

The initial working tree and staged diff were empty. Exact branch/tree/index/staged-entry identities, local graph/refs, flags, diffs, source manifests and Umbrella Baseline fingerprint are attached. No network access or fresh remote synchronization claim was needed for this local task.

## Acquisition, ownership and relevant callers

- `configureV2ScratchPragmas` calls `db.prepare()` for each fixed PRAGMA readback and owns the returned statement until its synchronous cleanup completes.
- `measureV2ScratchCatalogLogical` uses its private `scalar` closure to acquire and close each statement used for encoding, fixed-plan row counts and logical measurement.
- Preparation happens before entry to `withInspectionCleanup`. A failed `prepare()` transfers no ownership and triggers no close of the nonexistent statement.
- Neither function acquires, closes or releases the connection, lease, Guardian, original MAIN or Scratch file.
- The maintained caller is `storeOwnership.node.ts::catalogChild`: it creates its connection, verifies runtime, configures the profile, applies limits, enters a snapshot, measures, then performs outer transaction/connection cleanup. Its code was inspected but not changed or executed.
- Existing callers in `sqlite.node.test.ts` were inspected, not imported or run because that suite includes real database operations.

## Exact implementation

Only the production file `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts` changed:

1. Import the existing `withInspectionCleanup`.
2. Wrap PRAGMA reading **and profile validation** in that helper, with `stmt.close()` as cleanup.
3. Replace logical scalar reading's `try/finally` with the same helper.

No helper was duplicated. No production export was added. No SQL, profile value, SQLite limit, query plan, cardinality, materialization bound, runtime pin, Guard definition, resource maximum, writable original MAIN path or admission condition changed. The source-boundary checker reconstructed exactly those three allowed replacements from the captured before-image and required byte equality with the ending production file.

Behavior:

- Successful read/cleanup preserves the original return behavior.
- Read failure with successful close rethrows the original object unchanged.
- Read/validation failure plus failed close retains both errors in causal order.
- Failed close after successful reading cannot return success.
- Each owned statement is closed once; cleanup is not retried.
- Multiple lifetimes retain separate original/cleanup identities.
- Inner cleanup failure does not prevent the caller's required outer cleanup from running. Nested mocked cleanup tests preserve all causes.

Logical row validation still occurs in its original location after its scalar statement is closed. No evaluation order or validation assertion was weakened.

## Focused test seam and results

New file: `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts`.

It exercises the **actual exported functions**, not copied implementations or newly exported private internals. Its deliberately required test-process loader is included as `mock-only-loader.mjs` in this evidence package. The loader intercepts `node:sqlite` before builtin initialization, supplies throwing placeholder exports, rejects `.node` resolution and refuses `process.dlopen`. The test file checks the loader marker before dynamically importing the actual module. Therefore these mocks cannot accidentally become a physical SQLite test.

Mock readers expose only the methods the functions already require. Their SQL strings are not executed. Fixture numeric values are copied from maintained test inputs, not new production policy or capacity claims.

| Coverage | Result |
|---|---|
| PRAGMA getter success / successful cleanup | Verified |
| PRAGMA getter failure / successful cleanup | Verified with exact error identity |
| PRAGMA getter and close failures | Verified with separate causal identities |
| PRAGMA profile validation and cleanup | Verified for both successful and failed close |
| Logical measurement success | Full source-derived mock plan result verified |
| Logical cell validation failure | Existing unsupported-cell assertion retained; each acquired statement closed once |
| Logical read and close failure | Both errors verified in order |
| Failed final close after all prior measurements | No successful result |
| Acquisition failure | Verified for both functions; no unowned close |
| Multiple independent lifetimes | Earlier errors remain unchanged |
| Required outer cleanup | Verified for both functions with nested failure causes |
| Test isolation | SQLite imports intercepted; zero native execution attempts |

**Actual run:** 17 selected, 17 passed, 0 failed, 0 cancelled, 0 skipped.

**Scoped TypeScript:** compiler 5.9.3, verified API-package Node declaration context; 0 baseline diagnostics and 0 current diagnostics. Only source/type checking occurred, not application execution.

**Source boundary:** exact helper import plus two statement-lifetime replacements; no production exports added.

**Diff:** `git diff --check` exit 0. New-file whitespace is checked separately in the delivery collector because ordinary Git diff does not include untracked files.

**Initial failures/corrections:** none in this task. All three initial check commands succeeded. The harmless existing Node module-format warning is preserved in raw TAP output; no configuration was changed to suppress it.

Exact commands, input hashes, exit codes, stdout and stderr are attached. The original 14 successful cleanup regressions were preserved byte-for-byte and **not rerun**. No combined 31-test execution is claimed.

## Checks deliberately not run

No complete SQLite or unrelated application suite, Node 26 execution, SQLite binding initialization/open/probe, native build/loading, Guardian/Owner launch, crash/reopen, file concurrency, COW/SHM probe, provider operation, migration, deployment, API restart, Git staging/commit/push or unit acceptance was performed.

The shell-selected Node 22.23.5 was tooling only, not a substitute for the approved native qualification runtime.

## Preservation and completion states

The old five-file source delivery and prior source/change ZIP remain unchanged. Only this task's one production file and one new test file differ from the fresh baseline. All other baseline source paths remain unchanged, including protected Health V9/V2, Task #8, Phase 1/2, API, mobile callers, migrations, identity/history, skills, workflows, dependency files and runtime pins.

- SOURCE COMPLETE: this bounded statement-lifetime extension.
- BUILD VERIFIED: scoped TypeScript verified; no production/native build claimed.
- TEST VERIFIED: the 17 new mocked/source-boundary regressions only.
- UNIT CLOSED: **NO**. U2 remains OPEN; U3/U4 remain NOT ACTIVATED.
- Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.

The final working tree intentionally contains the two unstaged current-task changes. HEAD, committed tree, branch, index bytes/content and local refs/graph must remain equal to the captured live baseline; see `preservation.json`.

## Updated U2 dependencies and remaining limitations

`updated-u2-dependency-matrix.json` retains the previous requirement matrix and adds only this package's measured progress, with current source bindings. Original read-only MAIN, Guardian-controlled writable Scratch, trusted Inspector and eventual Owner admission roles are unchanged.

Still unresolved:

- Full trusted Inspector, source/file/lease continuity, original-to-Scratch backup and native cleanup evidence.
- The inspected `catalogChild` caller still uses its existing transaction and connection `finally` blocks. They still execute on failure, but an additional failure there can replace an inner error; this task does not claim those outer lifetimes were corrected.
- Operational Guard Oracle and approved retain/replace/drop decisions.
- Whole-engine resource costs, maxima and complete semantic registry; new synchronous callback allocations have UNKNOWN costs, never zero.
- Runtime source/Owner pin divergence. This task changes no pin or artifact.
- Authenticated provider reserve/verify/release authority and exact trust/lease/capacity provenance.
- Missing continuity-document bytes and original U1 receipt verification, without reopening U1.
- Physical database acceptance and later-unit qualification, neither authorized here.

## Exact next independent bounded U2 package

Apply the existing cleanup contract to **`storeOwnership.node.ts::catalogChild`'s transaction rollback and connection close lifetimes**, with focused nested mock failures proving that both outer cleanup attempts occur and retain the inner/rollback/close causes. Preserve connection options, SQL order, runtime refusal, lease semantics and all Owner opening restrictions. Do not open SQLite or launch the child.

This identifies the next source package; it has not been implemented here. No broad new roadmap or later-unit activation is proposed.

## Delivery contents

Complete ending changed source, original production before-image, full unified diff including the new untracked test, exact hashes, previous five-file bindings, raw commands/results, mock-only loader, compiler/boundary checker, baseline and ending manifests, preservation results, updated U2 matrix, source-allocation delta and `SHA256SUMS` are attached in the source/change ZIP.

## Exact baseline and ending evidence

- Branch `chore/dev-workspace-auth-hardening`.
- HEAD `94a5517c7e6c6664aebd3ed1f1e781e7e12fee20` (unchanged).
- Tree `ee810588fc60596793fe0b991f468ad812e588e4` (unchanged).
- Index SHA-256 `2876a3d955d4aa8b29daf2294c9738201a72764a167168fdcc7fdbe4a80ccc6f` (unchanged).
- Staged-content SHA-256 `46ce2eb3d6ff85eecd08abe330eda5c8281b75d2da7c3752e4eaf49fcaa48199` (unchanged).
- Eligible source: 4737 baseline paths; 4738 ending paths; all other 4736 baseline paths unchanged.
- One modified production file and one new untracked test; no staged changes.

### `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts`

- Status: M; +4/−3 lines.
- Before: `39ec6beb8842519cc1b616ba1a48c99600f0c6a915ea32ffa06ded197a2105b9`.
- After: `6abd8b626fa78c9895d496b0c874a43a9b697baecb13c281801590e9016b2901`.

### `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts`

- Status: A; +230/−0 lines.
- Before: `ABSENT (new test)`.
- After: `d3c8de2b667de3c88498365a3449e3f54eb691942914978f0742b5ff740ad3c4`.

### Original five-file preservation

- `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts`: `f39b52b24dec1e481acf72a4cedd55b165d5e7646777d896b95923d74636b8a4` — unchanged.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts`: `09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95` — unchanged.
- `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs`: `0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8` — unchanged.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts`: `985033bfbe4e00828c6a44e36726af3b5813935023c1b0c97c281697576ba83f` — unchanged.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts`: `dce2d0cb3b9fe89e2ada67735a1a30b1dcaef0b5822e02c3e3743af20b18af5f` — unchanged.

### Actual validation commands

```text
node --import /home/runner/workspace/generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs --experimental-strip-types --test artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts
exit_code=0
node /home/runner/workspace/generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/check-source.mjs
exit_code=0
git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check
exit_code=0
```

All ending manifest creation/verification commands also exited 0; see `manifest-receipts.json`.
