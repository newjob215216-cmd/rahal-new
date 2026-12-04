# RAHAL P2.12 U2 — SELECT 1 smoke-statement cleanup

## Authority and scope

Controlling directive: `attached_assets/Pasted-OWNER-DIRECTIVE-PROJECT-RAHAL-ACTIVE-UNIT-P2-12-U2-SCHE_1795657291459.txt`.

| Requirement | Actual authority | Operation permitted | Remaining boundary |
|---|---|---|---|
| Preserve live descendants and previous seven files | Current directive §1; `replit.md` | Read-only baseline and exact hash comparison | Do not restore or recreate earlier deliveries |
| Repair the smoke-statement lifetime only | Current directive §§2–4 | Reuse existing `withInspectionCleanup` | No SQL, acquisition, outer cleanup, limit or ownership change |
| Test the actual private declaration with mocks | Current directive §§5, 7 | New deterministic tests, scoped static checks | No production-module import, SQLite load/open or native execution |
| Product principles do not imply implementation/qualification | Owner Decision Register, 9 November 2026, §12 | This directive supplies only the explicit bounded authority | No implicit gate closure, deployment or Git writes |

The recovered register text was read from `generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt`; its provenance remains historical, not a new qualification or provider receipt.

Selected procedures: owner-authority, baseline-and-git-integrity, rahal-dev-loop, p212-u2-sqlite-native, gate-slicer and independent-verification. All were available. No task agents, background copies, branch changes, CI or provider operations were used.

## Exact live baseline and preservation

The actual starting HEAD was `999b3040ee56d61769b221131d95886f00a0928c`, a direct child of historical reference `38d9198ecd209e5f2db728db8bf654e7fa285bba`. The initial tree/index/status were captured before source changes. The working tree was clean.

This descendant already contained the prior outer-cleanup delivery: both delivered source hashes matched exactly. All seven earlier cleanup files also matched their delivered hashes. No source was restored from an archive and no commit was made by this task. No author/UI mechanism is inferred for the pre-existing descendant.

The fresh Umbrella Baseline records local graph/refs, staged entries/flags/diff, working diff, source manifest union and governing directive/prior ZIP hashes. No new network request was performed; no claim of live GitHub synchronization is made.

## Production change and ownership

File: `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`.

Inside `catalogChild`, only:

```diff
-      try {
+      withInspectionCleanup(() => {
         statement.setReturnArrays(true);
         ...
-      } finally { statement.close(); }
+      }, () => statement.close());
```

This illustrative excerpt is not the complete diff; `complete-source.diff` contains every changed line and the full new test.

The existing helper import and outer transaction/connection wrappers were not changed. No additional cleanup abstraction or production export was added.

Ownership and order remain:

1. Existing source identity and connection setup.
2. Existing runtime, PRAGMA and limit operations.
3. Successful `BEGIN`.
4. Existing catalog measurement/preflight.
5. Existing `db.prepare('SELECT 1')` acquisition.
6. Existing `setReturnArrays(true)`, iterator creation, both `next()` calls and assertions.
7. Exactly one statement-close attempt after successful acquisition.
8. Existing rollback attempt.
9. Existing connection-close attempt.
10. Unchanged return value, only after all required cleanup succeeds.

If statement acquisition throws, no statement close is attempted. Rollback and connection close still follow their existing ownership contract. No acquisition moved across a transaction boundary. There is no cleanup retry.

SQL, return fields, connection options, runtime pins, catalog logic, limits, guards, materialization bounds, Scratch/original MAIN permissions, Guardian authorization and Owner admission are byte-preserved by the complete-module source-boundary check.

## Error propagation and outer cleanup interaction

P = statement-use failure; S = statement-close failure; R = rollback failure; C = connection-close failure.

| Failure set | Outward failure |
|---|---|
| None | Unchanged result |
| P only | Exact P |
| S only after successful use | Exact S; no successful return |
| P + S | `AggregateError([P, S])` |
| P + R | `AggregateError([P, R])` |
| P + C | `AggregateError([P, C])` |
| P + R + C | `AggregateError([AggregateError([P, R]), C])` |
| P + S + R | `AggregateError([AggregateError([P, S]), R])` |
| P + S + C | `AggregateError([AggregateError([P, S]), C])` |
| P + S + R + C | `AggregateError([AggregateError([AggregateError([P, S]), R]), C])` |
| S + R | `AggregateError([S, R])` |
| S + C | `AggregateError([S, C])` |
| S + R + C | `AggregateError([AggregateError([S, R]), C])` |

Tests assert exact nested aggregate structure, message and original object/value identity, not just flattened leaves. Each aggregate preserves its inner relationship. All relevant paths assert statement → rollback → connection order, exact close counts and no retry. False-valued primary and cleanup throws remain failures.

## Test seam, source binding and checks

New file: `artifacts/rahal/lib/rawEvidence/persistence/catalogSmokeCleanup.node.test.ts`.

The extraction, compiler, dependency mocks and existing assertion-helper prefix are byte-identical to the approved `catalogChildCleanup.node.test.ts` prefix. That prior test file is read as source, not imported or executed.

The new tests parse and transpile the actual maintained `catalogChild` declaration and execute it through the existing isolated VM seam. The real unchanged cleanup helper is used. Database, statement, runtime, options, measurements, process-version metadata and SQL operations are deterministic mock values/operations. They establish no native/runtime/capacity authority.

No complete production module or SQLite binding is imported. No real database, connection, actor or provider is created. The source-body SHA emitted in raw TAP independently matches the static receipt.

Actual first/current attempt:

- **35 focused tests: 35 passed, 0 failed, 0 skipped, 0 cancelled.**
- **Scoped TypeScript: 0 baseline diagnostics, 0 current diagnostics.**
- **Exact two-line production boundary: verified.**
- **Approved extraction/mock prefix: byte-identical.**
- **`git diff --check`: exit 0.**
- Initial failures in this package: **none**. The original first-run receipts are retained without overwrite.
- A Node module-type warning is preserved in raw TAP; no configuration was changed to silence it.

Coverage: success, each statement-use stage failing with successful/failed statement close, close-only failure after successful use, acquisition failure with and without outer failures, all P/S/R/C interactions above, false-valued use and close throws (`undefined`, `null`, `false`, `0`, empty string), exact order/counts, unchanged result fields and no SQLite/module import.

Tooling: Node 22.23.5 and TypeScript 5.9.3, with API-package Node declarations. Tool/compiler/declaration input hashes and exact commands are in the raw receipts. These are tooling identities, not approved Node 26/native qualification.

The previous **14, 17 and 25 passing regressions were not rerun**. Their sources, receipts and three source/change ZIPs remain unchanged. The old 25-case receipt belongs to its historical declaration hash; it is not presented as a new run against the ending declaration.

## Remaining U2 state and next smallest independent package

SOURCE COMPLETE: this statement-lifetime package only.

SCOPED TYPES VERIFIED and NEW MOCK TESTS VERIFIED. No native build/runtime/integration/acceptance result is claimed.

U1 remains Owner-recorded CLOSED, original receipt verification NOT VERIFIED, not reopened. **U2 OPEN; U3/U4 NOT ACTIVATED.**

Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.

| Remaining dependency | Source/evidence location | Consequence / missing input |
|---|---|---|
| Other local statement error preservation | `storeOwnership.node.ts::scalar`, lines 60–63; used by `verifyRuntime` | Its `get()` failure can still be replaced by `close()` failure; outside this directive |
| Complete trusted Inspector and original-to-Scratch identity/backup chain | `storeOwnership.node.ts::supervisedCatalog`, `withOwnedStaging`; carried `scratch-inspector-matrix.json` references | Focused mock cleanup is not proof of trusted full inspection or physical preservation |
| Physical catalog and operational Guard Oracle | Carried U2 matrix `Complete expected catalog` / `Complete Guard-to-Invariant mapping` | Approved complete expected edition and operational Oracle evidence remain unresolved |
| Whole-engine resource admission | Carried RESOURCE-U2-R3 rows and `resource-allocation-delta.json` | Costs/lifetimes of added cleanup closures and error aggregates remain UNKNOWN; no zero-cost admission |
| Authenticated external reservation/release | Carried provider/RESOURCE-U2-R5 rows | Actual provider contract, trust provenance and reservation/release evidence absent |
| Runtime/native lifecycle | Carried runtime/actor/mapping/COW/VFS rows | Required current authorized runtime and physical/native proof not supplied by this package |
| Historical continuity | Carried U1 and missing-continuity-document rows | Preserve exact missing-evidence limits; do not infer closure or reopen U1 |

**Next smallest independent package:** reuse `withInspectionCleanup` for the existing `scalar(db, statement)` statement lifetime in this same module, preserving its acquisition, `get()` return, SQL callers and close order. Test only its actual maintained private arrow with a narrowly adapted deterministic extraction seam and acquisition/use/close failures. Do not alter runtime validation, lease release, Owner Close or any native behavior. This next package is not implemented here.

The updated U2 matrix carries prior evidence as historical and records ending hashes/current progress separately; no inherited historical PASS is promoted into a new acceptance claim.

## Delivery and preservation evidence

The attached ZIP includes both complete changed files, modified-file before-image, complete unified diff including the new file, source hashes, raw first-run test/type/diff/manifest logs, baseline/ending identity and source manifests, prior-seven/eighth-test preservation, prior ZIP bindings, updated U2/resource matrices and `SHA256SUMS`.

The exact final identities, before/after hashes, full previous-seven hashes, counts and command exits follow.

## Exact final identities and source hashes

- branch: `chore/dev-workspace-auth-hardening` — unchanged.
- head: `999b3040ee56d61769b221131d95886f00a0928c` — unchanged.
- tree: `2043ea1e1d66ef6d841a9cc5394ae5f715dad5e0` — unchanged.
- index_sha256: `62422a85c5c39962d1a905bb2ff45f40b669d43b1ac32f90a2bdde8101be1cf8` — unchanged.
- staged_sha256: `c2e35552179f51c6bed86a741537a7c037fd17bf32cd683541ded45642f48239` — unchanged.

Eligible source paths: 4739 before; 4740 after; all other 4738 baseline paths unchanged.

### `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`

- M; +2/−2.
- Before SHA-256: `f6014d4765521235d6428ed4bdce266cb0ff53159ef01d44291034d1f5b5489a`.
- After SHA-256: `0b394cd1c6751de411edb15a7fa695c3228fdfd135e1a7366a7a1fad89726fa6`.

### `artifacts/rahal/lib/rawEvidence/persistence/catalogSmokeCleanup.node.test.ts`

- A; +237/−0.
- Before SHA-256: `ABSENT (new test)`.
- After SHA-256: `5fee840e9a9617471012297fd5275c5d866aa2df81f51b5816a2446e932fbb39`.

Maintained declaration SHA-256: `a7d5bb220c6676d7e0ac920e78b177395192dccab556affd8bb0f424793fcc61`.

### Previous seven files — exact unchanged SHA-256

- `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts`: `f39b52b24dec1e481acf72a4cedd55b165d5e7646777d896b95923d74636b8a4`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts`: `09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95`.
- `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs`: `0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts`: `985033bfbe4e00828c6a44e36726af3b5813935023c1b0c97c281697576ba83f`.
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts`: `dce2d0cb3b9fe89e2ada67735a1a30b1dcaef0b5822e02c3e3743af20b18af5f`.
- `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts`: `6abd8b626fa78c9895d496b0c874a43a9b697baecb13c281801590e9016b2901`.
- `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts`: `d3c8de2b667de3c88498365a3449e3f54eb691942914978f0742b5ff740ad3c4`.

Previous 25-case test file unchanged: `artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts` — `fa3f04cfee0856b66b601fce3b0c3bd300c6c11f6e7ec1d5e386e0c0b255bb53`.

### Historical ZIPs — unchanged

- `generated-artifacts/p212-u2-inspection-cleanup-20261126/RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `752c44e34268a11bf4f3de97a7d3a624fb8e25135d84d65c846bfb1df5d7ac3f`.
- `generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/RAHAL_P2.12_U2_SCRATCH_PREPARATION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `22acb51b6a800d748d4a9a66b2037b030715b11529be22ad773ae71c4ac5a018`.
- `generated-artifacts/p212-u2-catalog-child-cleanup-20261126/RAHAL_P2.12_U2_CATALOG_CHILD_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip`: `4901e5a834c064b64e0949d54a729e545de9ce215ba76972b5781b61105833da`.

### Actual validation commands

```text
node --experimental-strip-types --test artifacts/rahal/lib/rawEvidence/persistence/catalogSmokeCleanup.node.test.ts
exit_code=0
node /home/runner/workspace/generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126/check-source.mjs
exit_code=0
git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check
exit_code=0
python3 -B scripts/rahal_source_manifest.py create --output /home/runner/workspace/generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126/after-manifest-0.json --scope artifacts
exit_code=0
python3 -B scripts/rahal_source_manifest.py verify --manifest /home/runner/workspace/generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126/after-manifest-0.json
exit_code=0
python3 -B scripts/rahal_source_manifest.py create --output /home/runner/workspace/generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126/after-manifest-1.json --scope .agents --scope .github --scope .gitignore --scope .npmrc --scope .qualification --scope .rahal-transfer --scope AGENTS.md --scope E1 --scope Original RAHAL probe archive — verified bytes --scope Original reconciliation report — exact existing project file --scope Phase-4K-D1-Pre-Implementation-Review --scope Phase-4K.1-D1-Contract-Correction --scope Phase-4L-D1-Implementation-Authorization-Review --scope Phase-4M-D1-Implementation --scope Phase-4M.1-D1-Source-Review --scope Phase-4N-D1-Native-Qualification --scope Phase-4N.1-K-POOL-Scope-Decision --scope Phase-4N.10-D1-Native-Qualification --scope Phase-4N.11-D1-Fixture-Identity-Correction --scope Phase-4N.12-D1-Native-Requalification --scope Phase-4N.13-Native-Witness-Synchronization-Investigation --scope Phase-4N.14-Lock-Wait-Witness-Fixture-Correction --scope Phase-4N.15-N10-F1-Native-Requalification --scope Phase-4N.16-N10-ACK-Native-Qualification --scope Phase-4N.17-N10-COMMIT-Native-Qualification --scope Phase-4N.18-N10-RELEASE-Native-Qualification --scope Phase-4N.19-D1-Qualification-Adjudication --scope Phase-4N.2-K-POOL-Implementation-Boundary --scope Phase-4N.20-Residual-D1-Qualification-Scope --scope Phase-4N.21-Residual-D1-Feasibility --scope Phase-4N.22-D1-Owner-Scope-Decision --scope Phase-4N.23-Owner-Decision --scope Phase-4N.24-Option-2-Fixture-Preparation --scope Phase-4N.25-Option-2-Source-Review --scope Phase-4N.26-Option-2-Fixture-Correction --scope Phase-4N.27-Auth-Bootstrap-Feasibility --scope Phase-4N.28-Disposable-Clerk-Scope --scope Phase-4N.29-Disposable-Environment-Setup --scope Phase-4N.3-D1-Transaction-Executor-Implementation --scope Phase-4N.30-External-Auth-Blocker-Adjudication --scope Phase-4N.31-Non-Clerk-Fixture-Correction --scope Phase-4N.32-Non-Clerk-Fixture-Source-Review --scope Phase-4N.33-Evidence-Oracle-Fixture-Correction --scope Phase-4N.34-Evidence-Oracle-Contract-Completion --scope Phase-4N.35-Callback-Row-Effect-Completion --scope Phase-4N.36-Domain-Publication-Receipt-Contract-Completion --scope Phase-4N.37-Physical-Effect-Manifest-and-Branch-Completion --scope Phase-4N.38-Callback-Manifest-and-Branch-Closure --scope Phase-4N.39-Frozen-59-Item-Closure --scope Phase-4N.4-D1-Executor-Adversarial-Source-Review --scope Phase-4N.40-IDs-01-to-07-Closure --scope Phase-4N.41-IDs-01-to-07-Completeness-Closure --scope Phase-4N.42-IDs-01-to-07-Executable-Completeness --scope Phase-4N.43-IDs-08-to-14-Closure --scope Phase-4N.44-IDs-15-to-21-Closure --scope Phase-4N.45-IDs-22-to-28-Closure --scope Phase-4N.46-IDs-29-to-35-Closure --scope Phase-4N.47-IDs-36-to-42-Closure --scope Phase-4N.48-IDs-43-to-49-Closure --scope Phase-4N.49-Cursor-Feasibility --scope Phase-4N.49-ID56-Native-Qualification --scope Phase-4N.49-IDs-50-to-56-Closure --scope Phase-4N.49.1-Route-Auth-Boundary-Design --scope Phase-4N.49.2-Disposable-Clerk-Auth-Feasibility --scope Phase-4N.49.3-Disposable-Auth-Lifecycle-Policy --scope Phase-4N.49.4-External-Authorization-Boundary --scope Phase-4N.5-D1-Executor-Correction --scope Phase-4N.6-D1-Executor-Source-ReReview --scope Phase-4N.7-D1-Native-Requalification --scope Phase-4N.8-D1-Qualification-Continuation-Plan --scope Phase-4N.9-D1-Qualification-Fixture-Preparation --scope docs --scope eas.json --scope lib --scope package.json --scope pnpm-lock.yaml --scope pnpm-workspace.yaml --scope rahal-probe-only-linux-x64 (2).tar.gz --scope replit.md --scope scripts --scope threat_model.md --scope tsconfig.base.json --scope tsconfig.json --scope SUPPORT_SUBMISSION.md
exit_code=0
python3 -B scripts/rahal_source_manifest.py verify --manifest /home/runner/workspace/generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126/after-manifest-1.json
exit_code=0
```

The manifest-create commands inherited their exact two scope partitions from the fresh before-manifests. Full argv and raw outputs are attached. No original failure receipt was overwritten; this package passed its first attempt.
