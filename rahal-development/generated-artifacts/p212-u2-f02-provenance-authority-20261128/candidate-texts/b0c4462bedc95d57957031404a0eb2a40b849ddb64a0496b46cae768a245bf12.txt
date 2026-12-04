# RAHAL P2.12 U2 — scalar statement lifecycle error preservation

## 1. Authority and scope

Controlling directive: `attached_assets/Pasted-OWNER-DIRECTIVE-PROJECT-RAHAL-ACTIVE-UNIT-P2-12-U2-SCHE_1795658171029.txt`.

| Requirement | Actual authority | Permitted operation | Unresolved boundary / consequence |
|---|---|---|---|
| Preserve descendant and nine previous cleanup files | Current directive §1; `replit.md` | Read-only reconciliation, new evidence and exact hash comparison | No restoration or recreation of historical packages |
| Audit every scalar caller before editing | Current directive §2 | Static source/AST audit and per-caller ownership map | Runtime transaction/native state is not observed |
| Repair scalar's statement lifetime only | Current directive §§3–4 | Reuse the existing synchronous cleanup helper | No change to SQL, connection/lease ownership, outer finally or transaction boundaries |
| Test real helper and relevant maintained callers via mocks | Current directive §§5, 7 | New focused tests, scoped types/boundaries, manifests, diff checks | No complete module import, SQLite/native load, database, qualification or prior suite reruns |
| Do not infer implementation or qualification approval | Owner Decision Register, 9 November 2026, §12 | Current directive supplies the bounded permission | No implied broader repair, Git write, deployment or closure |

Selected procedures: owner-authority, baseline-and-git-integrity, rahal-dev-loop, p212-u2-sqlite-native, gate-slicer and independent-verification. All were available. Work remained in the designated workspace without background/task copies, delegation or branch changes.

## 2. Baseline reconciliation

Actual entry HEAD: `743277df2fc14b10c6c741dda5c1c74b702c1be9`, a direct child of historical `999b3040ee56d61769b221131d95886f00a0928c`.

The initial working tree and staged diff were empty. The latest smoke package was already represented in this descendant. Both latest source bindings and all nine non-target previous cleanup/test files matched their delivered SHA-256 values exactly. The target module's previous hash was captured before its expressly authorized scalar change.

No historical archive was restored and no author/UI mechanism is inferred for the pre-existing descendant.

The fresh Umbrella Baseline records graph, local refs, staged entries/flags, index bytes, both diffs, source manifest union, authority hashes and four previous ZIP identities. There was no fresh remote access; no GitHub synchronization result is claimed.

## 3. Full caller map and distinct ownership contracts

The pre-edit AST audit found **10 direct scalar call sites**, **5 verifyRuntime delegates**, and **0 other references/aliases**. Both helpers are private. Exact call text, SQL expression, enclosing caller and lines are in `caller-audit-before.json`.

`CALLER_MAP_BEFORE.md` was written before the production edit and is included in full as Appendix A below. It documents SQL, connection and statement owners, explicit source transaction placement, expected return/error behavior and required outer cleanup for every call site.

Important distinctions:

- Scalar always borrows a connection and owns only its successfully acquired statement.
- Shared-reader read/checkpoint failure sets `closing`, prohibiting forced close/retry/release. Denial-probe finally instead resets `idle`; these are intentionally different contracts.
- Fixture preparation/adversary setup has no unconditional connection/lease finally. A disposer exists only after successful setup. This task does not invent one on failure.
- `catalogChild` calls verifyRuntime/scalar **before BEGIN**. Failure here owns connection close, not rollback. Its later transaction/smoke path remains unchanged.
- The retained Inspector staging path has an asynchronous connection finally and existing uncertainty/release guards. It is not equivalent to catalogChild's synchronous outer helper.
- Native transaction/autocommit/snapshot state is NOT OBSERVED. Absence of explicit BEGIN in source is not physical runtime evidence.

All 15 caller/delegate call texts and source lines are unchanged after the edit. The independently hashed maintained verifyRuntime, catalogChild and openSharedReader declarations are unchanged.

## 4. Exact production implementation

Only `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts::scalar` changed:

```diff
 const scalar = (db: Db, statement: string) => {
   const s = db.prepare(statement);
-  try { return s.get(); } finally { s.close(); }
+  return withInspectionCleanup(() => s.get(), () => s.close());
 };
```

The import/helper already existed and was not changed. No new cleanup abstraction or production export was introduced.

Acquisition is still before lifetime ownership; prepare failure gets no close. After successful acquisition, `get()` is called once and close is attempted synchronously exactly once. The exact get return value/object is returned only after successful close. No retry, rollback, database close, lease release or transaction operation was added to scalar.

The static checker reconstructed the entire ending module from its before-image with this single line replacement and demanded byte equality. Consequently all prior cleanup implementations, caller bodies, SQL/profiles, runtime pins, limits, catalog/Guard definitions, resource maxima, permissions and admission code are unchanged.

## 5. Error behavior and actual caller interaction

| Helper outcome | Result |
|---|---|
| get succeeds; close succeeds | Exact get result, including undefined or other false-valued mock results |
| get fails P; close succeeds | Exact P object/value |
| get fails P; close fails S | `AggregateError([P, S], 'V2_INSPECTION_CLEANUP_FAILED')` |
| get succeeds; close fails S | Exact S; no successful return |
| prepare fails P | Exact P; no get or statement close |
| P is already an AggregateError; close fails S | New aggregate retains the SAME original P object as its first child; no flattening |

False-valued throws (`undefined`, `null`, `false`, `0`, empty string) are failures, not absent errors.

**Real catalogChild + real verifyRuntime + real scalar, mocked dependencies:**

- Runtime scalar failure before BEGIN: statement cleanup if acquired, then one connection-close attempt; **zero BEGIN and zero ROLLBACK**.
- P + S + connection-close C failure produces `AggregateError([AggregateError([P, S]), C])`.
- Successful scalar setup followed by a later actual catalog failure after BEGIN still runs rollback and connection cleanup, preserving `AggregateError([AggregateError([P, R]), C])` when both outer cleanups fail.
- A successful catalog result is not returned if rollback or connection close fails.

No fabricated production scalar call inside a rollback-owned transaction was added to satisfy the test.

**Real shared-reader + real verifyRuntime + real scalar, mocked dependencies:**

- Successful read/checkpoint values are preserved; explicit db close precedes lease release.
- Dual readVersion/checkpoint failures preserve both objects and keep the reader in its existing `closing` quarantine. Subsequent reader operations/close are refused before database cleanup or lease release.
- Denial-probe finally still restores idle. A dual denial/statement-close failure is an AggregateError, not accepted as a clean not-authorized proof; both identities remain in errors.
- Runtime/trusted-schema setup failures do not force close/release of an unconfirmed connection.

### Explicit remaining caller limitation

The unchanged `inspectV2OwnershipFixture` line 522 still uses `finally { stageDb.close(); uncertain = false; }`. If stageDb.close also fails, it can still replace a scalar/other primary error. This task fixes preservation **at the scalar boundary**, not every asynchronous outer owner boundary.

Its existing release guard also rejects AggregateError. Newly preserved dual scalar failures therefore reach that conservative refusal path; this is not evidence of release or authority to bypass the guard. The full Inspector was not executed or tested here.

The unchanged `runWorker` error serializer at line 706 sends only `error.message` or `String(error)`, not the aggregate children. This package proves local causal-object preservation, **not** lossless cross-process error transport. No IPC protocol or response behavior was modified.

## 6. New tests and source binding

Added: `artifacts/rahal/lib/rawEvidence/persistence/scalarCleanup.node.test.ts`.

The approved private-declaration approach was narrowly adapted to extract the complete actual `const scalar = ...;` statement rather than inventing a public test hook. Tests also extract actual maintained verifyRuntime, catalogChild and openSharedReader declarations.

Only TypeScript type stripping/transpilation is applied. Bodies are not rewritten. Explicit direct dependencies are mocked; the existing cleanup helper remains real. No production module/top-level import is executed, no SQLite library is loaded, and no real connection, database, lease, actor, backup or provider is created.

The test's mock process/SQLite identity values satisfy unchanged caller predicates as deterministic data ONLY. They are not observations of the actual executable, engine, provider or approved qualification runtime.

Raw TAP declaration hashes independently match the static checker's hashes for scalar and all three maintained caller declarations.

## 7. Actual first-run results

| Authorized check | Result |
|---|---|
| New focused regressions | **48 passed; 0 failed, skipped or cancelled** |
| Helper cases | 31, including exact return, prepare/get/close failures, nested original aggregates and false-valued throws |
| Real catalog caller cases through narrow mocks | 10 |
| Real shared-reader caller cases through narrow mocks | 6 |
| No SQLite/import/export check | 1 |
| Scoped TypeScript | **0 baseline / 0 current diagnostics** |
| Production boundary | Exactly one scalar cleanup line; all other module bytes unchanged |
| Caller/delegate source positions and call texts | All 10 + 5 unchanged |
| `git diff --check` | Exit 0 |
| Fresh ending source manifests | Both parts created and verified; raw receipts attached |

Initial failures: **none**. First-run source/input hashes, raw TAP, type results, stdout/stderr and exact command exits are retained without overwrite. The harmless Node module-type warning remains in TAP; configuration was not changed to silence it.

Tooling runtime: Node 22.23.5; TypeScript 5.9.3; scoped checks use verified API-package Node declarations. These identities are tooling only, not native qualification.

The earlier **14/17/25/35 passing suites were not rerun**. Existing receipts remain historical for their actual source identities; unchanged bytes are not misrepresented as fresh native or suite results.

## 8. Preservation and U2 state

Exactly two source changes: one modified production file and one new test. All nine earlier non-target cleanup/test files, four historical ZIPs, and every other baseline source path are unchanged. The prior catalogChild declaration remains byte-identical, including all three nested cleanup layers.

Branch/HEAD/tree, index bytes/flags, staged content/diff, local graph and refs are unchanged. The new changes remain unstaged; the ending working tree is intentionally not clean.

No staging, commit, push, history rewrite, network/provider/R2 call, database access, SQLite load/open, native build/load, Guardian/Owner launch, migration, deployment, API restart or unit acceptance was performed by this task.

- SOURCE COMPLETE: this bounded scalar statement package only.
- SCOPED TYPES VERIFIED; 48 NEW MOCK REGRESSIONS VERIFIED.
- Native/runtime/integrated/physical acceptance: NOT RUN.
- U1 Owner-recorded CLOSED; original receipt verification NOT VERIFIED; not reopened.
- **U2 OPEN; U3/U4 NOT ACTIVATED.**
- Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.

## 9. Remaining Inspector/resource dependencies and next bounded package

The updated matrix carries prior requirements as historical and adds this package's current source/test evidence only.

| Item | Exact source/evidence boundary | Remaining impact |
|---|---|---|
| Inspector connection-close error preservation | `inspectV2OwnershipFixture`, line 522 | Asynchronous outer finally can mask primary errors; separate ownership-safe source change/authorization required |
| Existing worker error transport | `runWorker::sendError`, line 706 | Message-only IPC does not transmit aggregate children; local preservation is not an end-to-end transport claim |
| Other statement cleanup | `mutateCatalogFixture30::rewrite`, lines 191–194 | Existing SELECT changes() check still uses finally; get/assertion failure can be replaced by statement close |
| Complete trusted Inspector | Carried scratch-inspector matrix; storeOwnership staging/backup/supervisedCatalog chain | Trusted lease/identity, original-to-Scratch preservation, physical observations and complete Owner admission remain unproven |
| Physical Guard Catalog/Oracle | Carried complete-expected-catalog and Guard-to-Invariant rows | Approved complete edition/dispositions and operational acceptance evidence unresolved |
| RESOURCE-U2-R3 | Carried registry/memory rows; new allocation-delta record | Callback and conditional aggregate costs/lifetimes remain UNKNOWN, not zero; whole-engine admission incomplete |
| RESOURCE-U2-R5/provider | Carried provider reservation/release rows | Authenticated contract, trust provenance, reservation/verification/release and capacity evidence unresolved |
| Runtime/actors/mapping/COW/VFS | Carried runtime and actor rows | No changed pins, native qualification or new physical backing/cleanup evidence |
| Historical continuity | Carried missing documents/U1 receipt rows | Missing evidence stays explicit; no invented closure or reopened U1 |

**Next smallest independent package:** the existing `check` statement lifetime inside `mutateCatalogFixture30::rewrite` (the fixed `SELECT changes() AS n` check). Reuse the same cleanup helper to preserve get/assertion versus check.close failures, keeping adversary SQL, acquisition, connection/lease ownership and all actual native execution unchanged. Add only new private-declaration mocks. This is identified, not implemented or authorized for execution here.

The larger asynchronous staging connection boundary is separately documented rather than hidden behind that smaller next step.

## 10. Delivery

The source/change ZIP contains complete changed source, production before-image, complete unified diff including the new test, exact before/after hashes, complete pre-edit caller map and AST inventory, current-input raw validation/manifest logs, baseline/ending identity and manifests, nine-file/four-ZIP preservation, updated U2/resource matrices and `SHA256SUMS`.

Exact identities, source hashes, commands and the full pre-edit caller map follow.

## Exact final identities and source hashes

- branch: `chore/dev-workspace-auth-hardening` — unchanged.
- head: `743277df2fc14b10c6c741dda5c1c74b702c1be9` — unchanged.
- tree: `29aed31b5c698a3be1490e1662db122827fed39b` — unchanged.
- index_sha256: `f6b8610e1348ec76f52f2592d0677a8fe8dfe1dfb2767f1cd855627ff7c53481` — unchanged.
- staged_sha256: `13de8738f8ef70d0d3cb99fa4581d27fa5cbeeba17954699db82c3b3cb285e53` — unchanged.

Eligible source paths: 4740 before, 4741 after; all other 4739 baseline paths unchanged.

### `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`

- M; +1/−1.
- Before SHA-256: `0b394cd1c6751de411edb15a7fa695c3228fdfd135e1a7366a7a1fad89726fa6`.
- After SHA-256: `b534db533c759a3524a28513b97a5ad673d687ca651023b91f7c72f7c24f40f2`.

### `artifacts/rahal/lib/rawEvidence/persistence/scalarCleanup.node.test.ts`

- A; +355/−0.
- Before SHA-256: `ABSENT (new test)`.
- After SHA-256: `646f98d1a507637347f8fe318fe832a1910ae4d8e622ae9d5e527b9930e28a46`.

### Exact tested declaration hashes

- `scalar`: `e3be31541144d46bf4afb051fb97fc175ecad015680a0a493a7dbbcc399678b1`.
- `verifyRuntime`: `c62f37d73b02f64fdcd34e3b57ce182d81ca0b4f625688e6a50d6f178e106bcd`.
- `catalogChild`: `a7d5bb220c6676d7e0ac920e78b177395192dccab556affd8bb0f424793fcc61`.
- `openSharedReader`: `a79e76efc7eed733c4e98af3d7397f6e78f4579c0a2aadcef7b4b59177c1528e`.

### Nine previous non-target cleanup files — exact unchanged SHA-256

- `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts`: `f39b52b24dec1e481acf72a4cedd55b165d5e7646777d896b95923d74636b8a4`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts`: `09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95`.
- `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs`: `0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts`: `985033bfbe4e00828c6a44e36726af3b5813935023c1b0c97c281697576ba83f`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts`: `dce2d0cb3b9fe89e2ada67735a1a30b1dcaef0b5822e02c3e3743af20b18af5f`.
- `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts`: `6abd8b626fa78c9895d496b0c874a43a9b697baecb13c281801590e9016b2901`.
- `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts`: `d3c8de2b667de3c88498365a3449e3f54eb691942914978f0742b5ff740ad3c4`.
- `artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts`: `fa3f04cfee0856b66b601fce3b0c3bd300c6c11f6e7ec1d5e386e0c0b255bb53`.
- `artifacts/rahal/lib/rawEvidence/persistence/catalogSmokeCleanup.node.test.ts`: `5fee840e9a9617471012297fd5275c5d866aa2df81f51b5816a2446e932fbb39`.

The target's earlier cleanup portions are byte-preserved separately by the full-module single-line reconstruction. The target file's ending hash changes only because this directive expressly authorizes its scalar edit.

### Four historical ZIPs — unchanged

- `generated-artifacts/p212-u2-inspection-cleanup-20261126/RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `752c44e34268a11bf4f3de97a7d3a624fb8e25135d84d65c846bfb1df5d7ac3f`.
- `generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/RAHAL_P2.12_U2_SCRATCH_PREPARATION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `22acb51b6a800d748d4a9a66b2037b030715b11529be22ad773ae71c4ac5a018`.
- `generated-artifacts/p212-u2-catalog-child-cleanup-20261126/RAHAL_P2.12_U2_CATALOG_CHILD_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `4901e5a834c064b64e0949d54a729e545de9ce215ba76972b5781b61105833da`.
- `generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126/RAHAL_P2.12_U2_CATALOG_SMOKE_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `01238dd708ab0be9dd715ee8756cc61ac22dafd3be0e5dc6e53bdd1d7886ea9f`.

### Actual validation commands

```text
node generated-artifacts/p212-u2-scalar-cleanup-20261126/audit-callers.mjs
exit_code=0 (pre-edit source audit)
node --experimental-strip-types --test artifacts/rahal/lib/rawEvidence/persistence/scalarCleanup.node.test.ts
exit_code=0
node /home/runner/workspace/generated-artifacts/p212-u2-scalar-cleanup-20261126/check-source.mjs
exit_code=0
git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check
exit_code=0
python3 -B scripts/rahal_source_manifest.py create --output /home/runner/workspace/generated-artifacts/p212-u2-scalar-cleanup-20261126/after-manifest-0.json --scope artifacts
exit_code=0
python3 -B scripts/rahal_source_manifest.py verify --manifest /home/runner/workspace/generated-artifacts/p212-u2-scalar-cleanup-20261126/after-manifest-0.json
exit_code=0
python3 -B scripts/rahal_source_manifest.py create --output /home/runner/workspace/generated-artifacts/p212-u2-scalar-cleanup-20261126/after-manifest-1.json --scope .agents --scope .github --scope .gitignore --scope .npmrc --scope .qualification --scope .rahal-transfer --scope AGENTS.md --scope E1 --scope Original RAHAL probe archive — verified bytes --scope Original reconciliation report — exact existing project file --scope Phase-4K-D1-Pre-Implementation-Review --scope Phase-4K.1-D1-Contract-Correction --scope Phase-4L-D1-Implementation-Authorization-Review --scope Phase-4M-D1-Implementation --scope Phase-4M.1-D1-Source-Review --scope Phase-4N-D1-Native-Qualification --scope Phase-4N.1-K-POOL-Scope-Decision --scope Phase-4N.10-D1-Native-Qualification --scope Phase-4N.11-D1-Fixture-Identity-Correction --scope Phase-4N.12-D1-Native-Requalification --scope Phase-4N.13-Native-Witness-Synchronization-Investigation --scope Phase-4N.14-Lock-Wait-Witness-Fixture-Correction --scope Phase-4N.15-N10-F1-Native-Requalification --scope Phase-4N.16-N10-ACK-Native-Qualification --scope Phase-4N.17-N10-COMMIT-Native-Qualification --scope Phase-4N.18-N10-RELEASE-Native-Qualification --scope Phase-4N.19-D1-Qualification-Adjudication --scope Phase-4N.2-K-POOL-Implementation-Boundary --scope Phase-4N.20-Residual-D1-Qualification-Scope --scope Phase-4N.21-Residual-D1-Feasibility --scope Phase-4N.22-D1-Owner-Scope-Decision --scope Phase-4N.23-Owner-Decision --scope Phase-4N.24-Option-2-Fixture-Preparation --scope Phase-4N.25-Option-2-Source-Review --scope Phase-4N.26-Option-2-Fixture-Correction --scope Phase-4N.27-Auth-Bootstrap-Feasibility --scope Phase-4N.28-Disposable-Clerk-Scope --scope Phase-4N.29-Disposable-Environment-Setup --scope Phase-4N.3-D1-Transaction-Executor-Implementation --scope Phase-4N.30-External-Auth-Blocker-Adjudication --scope Phase-4N.31-Non-Clerk-Fixture-Correction --scope Phase-4N.32-Non-Clerk-Fixture-Source-Review --scope Phase-4N.33-Evidence-Oracle-Fixture-Correction --scope Phase-4N.34-Evidence-Oracle-Contract-Completion --scope Phase-4N.35-Callback-Row-Effect-Completion --scope Phase-4N.36-Domain-Publication-Receipt-Contract-Completion --scope Phase-4N.37-Physical-Effect-Manifest-and-Branch-Completion --scope Phase-4N.38-Callback-Manifest-and-Branch-Closure --scope Phase-4N.39-Frozen-59-Item-Closure --scope Phase-4N.4-D1-Executor-Adversarial-Source-Review --scope Phase-4N.40-IDs-01-to-07-Closure --scope Phase-4N.41-IDs-01-to-07-Completeness-Closure --scope Phase-4N.42-IDs-01-to-07-Executable-Completeness --scope Phase-4N.43-IDs-08-to-14-Closure --scope Phase-4N.44-IDs-15-to-21-Closure --scope Phase-4N.45-IDs-22-to-28-Closure --scope Phase-4N.46-IDs-29-to-35-Closure --scope Phase-4N.47-IDs-36-to-42-Closure --scope Phase-4N.48-IDs-43-to-49-Closure --scope Phase-4N.49-Cursor-Feasibility --scope Phase-4N.49-ID56-Native-Qualification --scope Phase-4N.49-IDs-50-to-56-Closure --scope Phase-4N.49.1-Route-Auth-Boundary-Design --scope Phase-4N.49.2-Disposable-Clerk-Auth-Feasibility --scope Phase-4N.49.3-Disposable-Auth-Lifecycle-Policy --scope Phase-4N.49.4-External-Authorization-Boundary --scope Phase-4N.5-D1-Executor-Correction --scope Phase-4N.6-D1-Executor-Source-ReReview --scope Phase-4N.7-D1-Native-Requalification --scope Phase-4N.8-D1-Qualification-Continuation-Plan --scope Phase-4N.9-D1-Qualification-Fixture-Preparation --scope docs --scope eas.json --scope lib --scope package.json --scope pnpm-lock.yaml --scope pnpm-workspace.yaml --scope rahal-probe-only-linux-x64 (2).tar.gz --scope replit.md --scope scripts --scope threat_model.md --scope tsconfig.base.json --scope tsconfig.json --scope SUPPORT_SUBMISSION.md
exit_code=0
python3 -B scripts/rahal_source_manifest.py verify --manifest /home/runner/workspace/generated-artifacts/p212-u2-scalar-cleanup-20261126/after-manifest-1.json
exit_code=0
```

No initial failed run occurred. Exact argv/input digests and first-run raw outputs are attached.

## Appendix A — Full pre-edit caller map

# Pre-edit scalar caller and ownership map

Captured before changing the production helper. Exact AST call texts/lines and module SHA-256 are in `caller-audit-before.json`. There are ten direct call sites, five `verifyRuntime` delegates, and no other lexical references/aliases to either private helper.

## Common statement contract

For **every scalar invocation**, the helper owns only the statement returned by `db.prepare(statement)`. It borrows the caller's connection. Acquisition failure owns no statement. After acquisition it calls `s.get()` once and synchronously attempts `s.close()` once before returning the exact `get()` result.

Pre-edit error contract **F**: prepare failure propagates without statement close; get failure plus successful close propagates the same primary; close failure propagates; if get and close both fail, `finally` replaces the primary with the close failure. Connection/transaction/lease ownership is never transferred to scalar.

## Connection and outer-error contexts

| Code | Actual connection owner and profile | Explicit source transaction placement | Existing outer cleanup/error contract |
|---|---|---|---|
| R | `openSharedReader` owns the shared-lease connection, created with `noExtensions`. It is write-capable for the fixed WAL checkpoint, with state-based authorizer, not a generic SQL writer. | Setup and methods issue no explicit BEGIN. Read/checkpoint states are authorization/lifecycle states, not proof of a runtime SQLite transaction. | Setup exceptions after `constructing=true` do not close/release; uncertainty is process-isolated. `readVersion`/`checkpoint` exceptions set `closing`, blocking later close/retry/release. `proveWriteDenied` resets `idle` in finally even on failure. Explicit successful close calls db.close then lease.release; close failure does not retry or release. |
| P | `prepareFixture` owns the exclusive-lease initializer connection. | Runtime scalar precedes fixture PRAGMAs/DDL; no explicit BEGIN at the call. | Setup has no connection/lease finally. Only a successfully returned disposer closes db then releases lease. Setup failure must not be represented as a successful close/release. |
| M | `mutateCatalogFixture30` owns the exclusive-lease disposable adversary connection, with defensive mode disabled only for that fixture. | Runtime scalar precedes mutations; checkpoint/count scalar calls occur in selected adversary branches. No explicit BEGIN surrounds them. | Setup/mutation has no connection/lease finally. Returned disposer closes db then releases lease, only after successful construction/mutation. No generic ownership-release change is authorized. |
| C | `catalogChild` owns its Scratch connection with existing `v2ScratchConnectionOptions(policy)`. | Runtime scalar runs **before BEGIN**. Later smoke statement runs after BEGIN, but is not a scalar call. | Existing outer helper closes db after acquisition. Rollback is owned only after BEGIN successfully returns. A scalar failure must close db without rollback. Nested cleanup errors are already preserved by the outer helper. |
| I | `inspectV2OwnershipFixture` owns `stageDb` within the existing exclusive inspection lease and `withOwnedStaging` callback. Guardian URI/profile unchanged. | mmap/runtime/page scalars precede awaited backup; no explicit BEGIN at these sites. Implicit engine/backup snapshot state is not observed. | Existing finally executes stageDb.close then uncertain=false. A failed stageDb.close still replaces the in-flight error and leaves uncertainty true. Successful close permits later Scratch cleanup; outer release additionally requires its existing continuity/uncertainty/error guards. AggregateError refuses the release path. No async cleanup/release change is authorized here. |

All runtime SQLite transaction states remain **NOT OBSERVED**. Source placement is not a native observation.

## Every direct scalar call site

All rows have statement owner **scalar**, common pre-edit statement error contract **F**, and connection/outer cleanup from the named context above.

| Line / actual caller | Exact SQL or retained source expression | Context | Expected return/use | Caller-specific error behavior |
|---|---|---|---|---|
| 65 `verifyRuntime` | `SELECT sqlite_version() AS version, sqlite_source_id() AS sourceId` | R, P, M, C or I, as enumerated below | Row is checked for existing process version, SQLite version and Source ID; successful verifyRuntime returns undefined. | Scalar errors propagate. A returned row/absence that fails identity validation throws `V2_OWNERSHIP_RUNTIME_MISMATCH`; no pins or acceptance predicates change. |
| 105 `openSharedReader` setup | `PRAGMA trusted_schema` | R | Require row.trusted_schema === 0. | F, then setup uncertainty contract; failed assertion is `V2_OWNERSHIP_TRUSTED_SCHEMA`. |
| 126 `openSharedReader.readVersion` | `SELECT version FROM main.meta` | R | Return optional row.version exactly. | F propagates through catch that sets closing; finally does not restore idle once closing. |
| 133 `openSharedReader.proveWriteDenied` | `INSERT INTO meta(version) VALUES(2)` | R | Expected authorizer denial throws; method discards any scalar result. | Finally restores idle. `runWorker` independently demands a not-authorized error; a cleanup AggregateError is not accepted as proof of expected denial. |
| 139 `openSharedReader.checkpoint` | `PRAGMA main.wal_checkpoint(PASSIVE)` | R | Return the exact scalar row. | F propagates through catch that sets closing; no automatic db close/release or retry. |
| 201 `mutateCatalogFixture30`, no-sidecars branch | `PRAGMA wal_checkpoint(TRUNCATE)` | M | Convert optional busy to Number and require zero. | F or `A30_MISSING_SIDECARS_CHECKPOINT_BUSY`; no automatic disposer on setup failure. |
| 212 `mutateCatalogFixture30`, duplicate-object branch | `` SELECT count(*) AS n FROM sqlite_schema WHERE name='${V2_INDEXES[0].name}' `` | M | Retained template expression, not evaluated here; convert optional n and require 2. | F or `A30_DUPLICATE_FIXTURE_NOT_INSTALLED`; existing returned-disposer semantics unchanged. |
| 508 `inspectV2OwnershipFixture` staging callback | `PRAGMA mmap_size` | I | Convert optional mmap_size and require zero. | F or `A413_BACKUP_SOURCE_MMAP`, followed by existing stageDb finally and Scratch/lease guards. |
| 510 same staging callback | `PRAGMA page_size` | I | Number(optional page_size) stored for budget/envelope checks. | F enters existing stageDb finally. |
| 511 same staging callback | `PRAGMA page_count` | I | Number(optional page_count) contributes to predicted byte budget and backup count check. | F enters existing stageDb finally. |

## Every verifyRuntime delegate

These all use the exact runtime SQL in the first direct row; statement owner remains scalar.

| Line / actual delegate | Connection owner | Transaction placement | Outer cleanup |
|---|---|---|---|
| 103 `openSharedReader` | R | Before authorizer installation; no explicit BEGIN | R setup quarantine, not unconditional close/release |
| 161 `prepareFixture` | P | Before schema initialization; no explicit BEGIN | Only later returned disposer on success |
| 184 `mutateCatalogFixture30` | M | Before mutations; no explicit BEGIN | Only later returned disposer on success |
| 361 `catalogChild` | C | Before BEGIN | Connection close; **no rollback** for this failure point |
| 509 `inspectV2OwnershipFixture` | I | Before backup; no explicit BEGIN | Existing stageDb finally, then conditional Scratch/lease handling |

## Bounded implementation and validation consequence

Only replace the scalar statement finally with the existing synchronous helper. The new dual-error AggregateError must preserve primary and close identities; unchanged caller guards continue to act on the outward error. In particular the Inspector's existing AggregateError refusal must not be bypassed.

Test the actual maintained scalar arrow, real verifyRuntime/catalogChild chain and real shared-reader methods via deterministic mocks. Do not synthesize a scalar invocation inside an owned rollback scope: no such production call site exists. Instead prove that scalar failure before BEGIN does not roll back, and that a later actual catalog failure after successful scalar setup still performs rollback/connection cleanup.

The Inspector's old asynchronous stageDb finally can still mask earlier errors if connection close also fails. That is a documented separate boundary, not permission to widen this patch.
