# RAHAL P2.12 U2 — catalogChild outer cleanup error preservation

## 1. Authority and exact scope

Controlling directive: `attached_assets/Pasted-OWNER-DIRECTIVE-WORKSTREAM-RAHAL-P2-12-ACTIVE-UNIT-U2-S_1795656201142.txt`.

| Requirement | Authority | Permitted implementation | Preserved boundary |
|---|---|---|---|
| Live reconciliation and seven-file preservation | §1 | Read-only Git/source baseline and exact hash comparison | Preserve descendants, user changes and both prior deliveries |
| Connection and rollback cleanup | §§2–3 | Reuse `withInspectionCleanup` in `storeOwnership.node.ts::catalogChild` | No second abstraction or ownership change |
| Actual maintained function tests | §4 | Extract unchanged private function body, compile types away, inject mocked direct dependencies | No SQLite/module initialization, native launch or production export |
| Protection and validation | §§5–7 | Scoped TypeScript, source boundary, focused mocks, manifests/diff evidence | No previous suites, qualification or Git writes |

LOCKSTEP and the Owner Decision Register remain controlling. U1 remains Owner-recorded CLOSED, original receipt verification NOT VERIFIED, not reopened. U2 remains OPEN. U3/U4 remain NOT ACTIVATED.

## 2. Live baseline

Actual HEAD at entry was `38d9198ecd209e5f2db728db8bf654e7fa285bba`, a direct child of the historical `94a5517c7e6c6664aebd3ed1f1e781e7e12fee20` reference. The new descendant already contained the two-file Scratch preparation package. The initial working tree and staged diff were empty.

The previous five-file package and two-file package were reconciled by all seven exact after-hashes, not restored or recreated. Every previous file matched. This task created no commit and attributes no unproven author/UI action to the existing descendant.

The fresh pre-edit evidence contains branch, HEAD, committed tree, index hash, staged entries/flags, local graph/refs, diffs, source manifest union and Umbrella Baseline fingerprint. Original evidence was preserved read-only. No network or fresh GitHub synchronization claim was necessary for this local task.

## 3. Ownership and complete lifecycle

Original lifecycle, preserved in order:

1. Read/validate the source identity.
2. Evaluate existing Scratch connection options and acquire the connection with `new Database(...)`.
3. Validate runtime, apply existing profile, check limit readbacks and apply limits.
4. Execute `BEGIN`.
5. Perform catalog logical measurement and preflight.
6. Acquire the existing `SELECT 1` smoke statement, use its array iterator, close it.
7. Execute `ROLLBACK`.
8. Close the connection.
9. Return the unchanged logical result and existing metadata fields, or propagate failure.

Ownership boundaries:

- Identity/options failure: no connection acquired, no connection cleanup.
- Constructor failure: no returned connection to own or close.
- Successful constructor: this function owns exactly one connection-close attempt on subsequent exit.
- `BEGIN` failure: close the connection, but do not add a rollback attempt because `BEGIN` did not successfully return. This preserves the existing ownership contract; it does not prove uncertain native state.
- Successful `BEGIN`: this function owns exactly one rollback attempt, then exactly one connection-close attempt, even if catalog work/rollback fails.
- The smoke statement has its existing independent acquisition/close block. It is intentionally unchanged by this outer-cleanup package.
- No lease or Guardian handle is acquired or released here; no original MAIN permission or Scratch authority was changed.

## 4. Before and after behavior

**Before:** nested `finally` blocks attempted cleanup, but a rollback exception could replace the catalog failure; a connection-close exception could replace that failure again.

**After:** the existing synchronous helper wraps the connection lifetime and, only after successful `BEGIN`, the transaction lifetime. No SQL is moved into a different transaction phase.

Let `P` be primary failure, `R` rollback failure and `C` connection-close failure:

| Work / cleanup | Outward result |
|---|---|
| Work succeeds; rollback and close succeed | Original result |
| P; both cleanups succeed | Exact P object/value |
| P + R; close succeeds | `AggregateError([P, R])` |
| P + C; rollback succeeds | `AggregateError([P, C])` |
| P + R + C | `AggregateError([AggregateError([P, R]), C])` |
| Work succeeds; R only | Exact R |
| Work succeeds; C only | Exact C |
| Work succeeds; R + C | `AggregateError([R, C])` |

Nested aggregates preserve causal objects and leaf order P → R → C rather than flattening away the original inner aggregate. False-valued throws (`undefined`, `null`, `false`, `0`, empty string) remain failures. A cleanup failure never returns success. No retry, recovery, release or native-close proof is inferred.

## 5. Source changes and existing components

Changed production file: `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`.

Only:

- Import the existing `withInspectionCleanup`.
- Return its connection-lifetime wrapper.
- Return its nested transaction-lifetime wrapper.
- Supply the unchanged `db.exec('ROLLBACK')` and `db.close()` operations as synchronous cleanup callbacks.

The actual `catalogChild` body, internal smoke statement and complete surrounding module were checked against the captured before-image. A deterministic byte-boundary reconstruction accepted only that import and those outer cleanup wrappers.

No SQL statement, order, option, limit, maximum, guard, runtime identity, materialization bound, lease semantic, original file permission, Scratch authorization or Owner admission changed. No production export was added.

New test file: `artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts`.

## 6. Narrow private-function mock seam

The test reads the actual maintained source and uses the installed TypeScript parser to select the single `catalogChild` declaration. It transpiles that exact declaration only, without rewriting its body. `vm.compileFunction` receives explicit mocked direct dependencies in an isolated context and the real unchanged `withInspectionCleanup` helper.

The maintained module and its top-level imports are **not imported or executed**. The seam does not export private production internals. The injected constructor, identity/runtime/configuration functions, logical measurement, statement iterator, transaction commands and connection close only record mock events and throw deterministic test values.

The context receives an inert `process.versions` mock, not native loading, child-process or provider interfaces. The emitted declaration contains no import/require, and the test verifies no SQLite binding appears in loaded modules. No SQL or actual connection is used. Mock values are not approved runtime/limit/capacity identities.

The exact maintained declaration SHA-256 is emitted in raw TAP and independently matched against the scoped source-boundary receipt. This is current-source mock verification, not native or physical SQLite qualification.

## 7. Actual verification results and initial failure preservation

| Check | Initial result | Corrected/current result |
|---|---|---|
| New focused regressions | 25 passed, 0 failed/cancelled/skipped | 25 passed, 0 failed/cancelled/skipped after test-only typing correction |
| Scoped TypeScript | Baseline 0; current 2 diagnostics in new test only | Baseline 0; current 0 |
| Source-boundary check | Exact import and two cleanup wrappers | Same; production unchanged during correction |
| `git diff --check` | Exit 0 | Remained valid; production diff unchanged |
| Fresh ending source manifests | Not yet collected at first test run | Creation and verification logs attached |

Initial TypeScript diagnostics:

- TS2339: Node's installed declaration does not expose `process.moduleLoadList`.
- TS7006: the resulting test callback parameter had an implicit `any`.

Correction was limited to the new test: read the existing runtime property through `Reflect.get`, apply a local readonly-string-array type and assert the runtime array/string shape before checking it. No ambient declaration, production behavior, configuration or previous test was changed.

The initial test source, checker/driver source, failed TypeScript JSON, raw stdout/stderr and command/input hashes are retained separately. Corrected receipts have distinct filenames. The first 25-test pass is not erased, and two attempts are not reported as 50 unique regressions.

Coverage includes:

- Exact success result fields and complete operation/cleanup event order.
- Primary failure with successful cleanup.
- Every primary/rollback/connection failure combination.
- Success followed by failed rollback, close or both.
- Runtime/configuration/limit-application/BEGIN failures before snapshot ownership.
- Identity/options/constructor acquisition failure.
- Exactly-once cleanup, no retries and no close of unowned connections.
- False-valued primary and cleanup failures.
- Smoke statement read failure followed by required rollback/connection cleanup.
- Existing limit refusal.
- Actual function source binding and no SQLite import.

The previous 14 and 17 successful test deliveries were preserved and **not rerun**. The installed Node 22.23.5 and TypeScript 5.9.3 were tooling only, with the verified API package Node declaration context; they are not Node 26/SQLite qualification evidence.

## 8. Strict preservation and completion states

The new task has exactly two source changes: one modified production file and one added test. All seven previous source files and both prior source/change ZIPs are unchanged. All remaining baseline source paths—including Health V9/V2, Task #8, Phase 1/2, API, mobile callers, migrations, identity/history, workflow/skill/dependency files and runtime pins—are unchanged.

HEAD/tree/branch, index bytes/staged entries and local graph/refs are preserved. Current changes remain unstaged; the ending working tree is intentionally not clean. There were no Git writes, network/provider operations, database opens, native builds/loads, Guardian/Owner launches, crash/concurrency/COW/SHM tests, migrations, deployments, API restarts or unit acceptance.

- SOURCE COMPLETE: this bounded outer cleanup package.
- BUILD VERIFIED: scoped TypeScript only; no production/native artifact build claimed.
- TEST VERIFIED: 25 new deterministic cases.
- UNIT CLOSED: NO.
- U2 OPEN; U3/U4 NOT ACTIVATED.
- Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; whole-engine accounting incomplete.

## 9. Remaining local, Owner and external dependencies

The updated U2 matrix carries prior requirements forward and adds only current measured progress.

Remaining Inspector/resource blockers are not closed by this change:

- Trusted inspection lease and stable original/Scratch identity and preservation.
- Actual authorized read-only original MAIN to writable Guardian Scratch backup.
- Native statement/transaction/connection/actor cleanup evidence.
- Complete physical observation/materialization and eventual Owner admission.
- Source-bound whole-engine maxima, allocation costs, lifetimes and complete semantic registry. New cleanup closures retain UNKNOWN costs, never zero.
- Final operational Guard Oracle and explicit retain/replace/drop decisions.
- Existing runtime source/Owner pin divergence; no pin/artifact was changed.
- Authenticated provider reservation/verification/release contract, trust provenance and real capacity/lease evidence.
- Missing continuity-document bytes and original U1 receipt verification, without reopening U1.

The unchanged **inner `SELECT 1` statement `finally`** in `catalogChild` can still replace a statement-use error if statement close also fails. This is a narrower inner-statement gap, not a failure of the corrected outer rollback/connection layering. It is explicitly retained rather than silently widening this directive's scope.

## 10. Exact next bounded independent U2 package

Reuse `withInspectionCleanup` for the existing `SELECT 1` smoke statement inside `catalogChild`, preserving its acquisition point, SQL, array/iterator assertions and close ordering. Add focused mocks for simultaneous statement-use/statement-close failure and its composition with the now-correct rollback/connection wrappers. No other Store/lease/Owner Close semantics or native execution.

This is the next package only; it has not been implemented here.

## 11. Delivery

The source/change ZIP includes both complete changed files, production before-image, full diff including the new test, exact hashes, previous-seven bindings, immutable initial failure inputs and raw receipts, corrected results, static/type-check tooling, baseline and ending manifests, protected-source preservation, updated U2 matrix, allocation delta and `SHA256SUMS`.

Exact final source hashes and baseline/preservation counts are appended below by the evidence collector.

## 12. Exact identities and source hashes

- Branch: `chore/dev-workspace-auth-hardening`.
- HEAD: `38d9198ecd209e5f2db728db8bf654e7fa285bba` (unchanged).
- Tree: `ce7c6a3b250e3c946bcf0673ddfa9e3a7f5f6854` (unchanged).
- Index SHA-256: `f990a40a5245edf126e63571c6198a353638c6a5bc5cfad33d814ac782272327` (unchanged).
- Staged-content SHA-256: `3d77e962ec0b19635b53e325640e263339fbcad941913857af2abc155bad723a` (unchanged).
- Source paths: 4738 before; 4739 after. All other 4737 baseline paths unchanged.
- Both ending manifest creations and verifications exited 0.
- Tested exact declaration SHA-256: `1295a59a16e03ffb01e202310ace72546411c8f765c26a3358e67caea5a37b30`.

### `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`

- M; +5/−4 lines.
- Before: `53a3e84ef4b53aa8fa84a142d62d749759d33780898d992a86917aad1c52ad37`.
- After: `f6014d4765521235d6428ed4bdce266cb0ff53159ef01d44291034d1f5b5489a`.

### `artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts`

- A; +240/−0 lines.
- Before: `ABSENT (new test)`.
- After: `fa3f04cfee0856b66b601fce3b0c3bd300c6c11f6e7ec1d5e386e0c0b255bb53`.

### Previous seven files — exact unchanged SHA-256

- `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts`: `f39b52b24dec1e481acf72a4cedd55b165d5e7646777d896b95923d74636b8a4`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts`: `09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95`.
- `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs`: `0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts`: `985033bfbe4e00828c6a44e36726af3b5813935023c1b0c97c281697576ba83f`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts`: `dce2d0cb3b9fe89e2ada67735a1a30b1dcaef0b5822e02c3e3743af20b18af5f`.
- `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts`: `6abd8b626fa78c9895d496b0c874a43a9b697baecb13c281801590e9016b2901`.
- `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts`: `d3c8de2b667de3c88498365a3449e3f54eb691942914978f0742b5ff740ad3c4`.

### Actual commands and exits

```text
node --experimental-strip-types --test artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts
exit_code=0
node /home/runner/workspace/generated-artifacts/p212-u2-catalog-child-cleanup-20261126/check-source.mjs
exit_code=1
git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check
exit_code=0
node --experimental-strip-types --test artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts
exit_code=0
node /home/runner/workspace/generated-artifacts/p212-u2-catalog-child-cleanup-20261126/check-source.mjs corrected
exit_code=0
```

Initial diagnostics are in the new test only; all original and corrected receipts remain separately attached.
