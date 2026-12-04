# RAHAL P2.12 U2 — Parallel Execution Dispatch

Date: 2026-11-28

## 1. Owner objective and execution boundary

Close U2 locally through R3, R4 and R5. Preserve LOCKSTEP order U1 → U2 → U3 → U4. U1 remains CLOSED. U3 and U4 remain INACTIVE until U2 closes.

Current admission limits remain unchanged:

- Application Admission: CLOSED
- Native Materialization: REFUSED
- Capacity: NOT_RESERVED
- `accounting.complete`: false
- Positive Authenticated Production Inspection Session: NOT RUN
- Guardian/Owner process launch: NOT AUTHORIZED
- Production SQLite opening: NOT AUTHORIZED

No agent may weaken a refusal, produce synthetic owner approval, use a fixture as production evidence, or turn UNKNOWN / NOT RUN / BLOCKED into PASS.

Main and Production remain protected. No deployment, migration, production provider operation, Main modification, stage/commit/push, reset/restore/rebase, Git-internal manipulation or hosted CI. Agents may use platform-provided isolated workspaces/branches for non-Main local work, but must not merge or publish their results. If Replit cannot isolate concurrent agents, run source-changing tasks one at a time in separate isolated sessions. Never allow concurrent writes to one shared workspace.

## 2. Evidence audit completed before dispatch

The three supplied evidence archives were independently checked in this session:

| Package | ZIP SHA-256 | Members | CRC | Manifest checks |
|---|---|---:|---|---:|
| R4 early A22 ordering | `b377b641d2baeaec59fd34b448af75380f1a863275adc90d4838c1304e881a75` | 945 | PASS | 943/943 PASS |
| R3 Guard Owner Review | `5e02e7b093042d2f692169769f1d6795810b82cb38a35122cf26919642482292` | 122 | PASS | 121/121 PASS |
| R5 five deferred edges | `ae2c8d99a7d99699cc637f98f8070143447770ec2b68b33b8f7bc6e1010e46c2` | 977 | PASS | 975/975 PASS |

The R4 package records branch `chore/dev-workspace-auth-hardening`, HEAD `41720ed98c741922091dd8bc765d536597bd3ad6`, parent `e02714693d5d467424e67aff6ad4d48e49872a95`, tree `88917d64fb61182f19d09c6309d0d8fe75cb1dc1`. These are package identities, not a fresh direct observation of the live Replit workspace. Every agent must capture and reconcile the actual live baseline before editing.

R3 source audit:

- 76 records: 21 SQL drafts, 27 fallback denials, 28 operational proposals.
- Exact SQL SHA-256 independently recomputed for all 76 records: 76/76 match.
- Each record's source path/hash binds to the packet source manifest: 76/76 match.
- Stable candidate IDs: no duplicates.
- Exact-definition Owner approvals: 0/76.
- Status: 75 `MISSING_APPROVAL`, one `CONFLICTING_EVIDENCE`.
- Historical Permit editions: 3.
- Known conflict remains `permits_delete_guard` in operational source versus `v2_permits_delete_guard` in the maintained test oracle. Neither side may be silently renamed or chosen.
- The 12 critical candidate-related source files present in the latest R4 source snapshot match their R3 source-bound hashes: 12/12.
- The earlier R3 packet reports 28 focused packet tests passing and zero scoped TypeScript diagnostics. Its source baseline was HEAD `f4524efe8f8f915af6b2d61e82954efb0ca9295e`; refresh packet identity against the actual live baseline before reuse.

R4 audit:

- The new A22 ordering correction is source/test complete within its stated scope. It does not establish the maximum-live bound.
- The remaining R4 matrix contains 17 stages. Steps 1–3 have source/negative boundary evidence but no positive authenticated runtime proof. Step 4 topology integration remains open. Step 5 quiescence and close effects remain runtime-open. Steps 6–7 Backup and Scratch production handoff remain open and admission-dependent. Steps 8–10 have not been reached. Steps 12–15 have not been reached in production. Step 16 is proven only for refusal fixtures. Step 17 has no successful production lease terminal-release proof.
- Current A22 source lists six unresolved maximum-live categories. They remain unresolved and must not be guessed or replaced with cgroup containment claims.

R5 audit:

- The current `physicalCatalogFile.node.test.ts` SHA-256 is `8b75ce5827996e4ce0f75379ae77fafa646197e31dda0866ce13ad1e56e30a10`, matching the last R5 package's accepted after-image.
- Prior fixture evidence physically observed 9 tables, 46 explicit indexes, 8 autoindexes and 39 FK relationships on pinned SQLite 3.54.0.
- All six deferred FK relationships now have bounded fixture evidence. The five-edge increment supplied 10 cases: resolved COMMIT and failure/rollback/exact retry for each of five relationships. The sixth relationship has prior evidence.
- Existing report still marks full R5 OPEN due remaining incompatible/legacy-file, relationship-specific adversarial/recovery, physical Guard catalog and trusted-chain acceptance. R3 approval and R4 trusted admission remain separate dependencies.

## 3. Workstream R3 — Guard Catalog

### Objective

Complete the source-bound Guard catalog review, including exact test/evidence traceability and a clean classification of every missing item. Do not create approval or operational SQL authority.

### Read-only source inputs

- `artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.test.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.test.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.test.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/guardAuthority.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/guardResponsibilities.node.ts`
- `docs/authority/guardDecisionRegister.node.ts`
- Current owner decision/authorization documents already supplied in the repository.

### Write allowlist

Only new, separately named R3 trace artifacts may be added under `scripts/p212/`, for example:

- `scripts/p212/guard-test-trace.node.ts`
- `scripts/p212/guard-test-trace.node.test.ts`

The existing Guard definitions, candidate SQL, maintained name oracle, approval state, schema, triggers and source tests are read-only. Do not modify them to obtain green tests.

### Required work

1. Re-export the existing 76-record packet against the reconciled live baseline using a fresh output directory. Verify source bindings and deterministic output.
2. Build an explicit candidate-to-test/evidence trace. For each candidate, report source path/symbol/hash, exact definition hash, relevant comparator/test file and test names or line ranges, negative controls, and any untested fields or behavior. Do not infer a test covers a candidate merely because it imports the same module.
3. Distinguish tests proving exact serialization/comparison from tests proving physical SQL enforcement. Keep U2 review evidence separate from U3 runtime enforcement.
4. Preserve the 21/27/28 classification and three raw historical Permit editions.
5. Keep 75 missing approvals and the one name conflict visible unless actual already-existing exact Owner approval evidence is found in the current supplied records. No wide historical research round.
6. Produce a final per-candidate decision request, but do not fill it in on the Owner's behalf.

### Tests and evidence

- Existing R3 packet tests, with final inputs identified by SHA-256.
- New trace generator tests for complete 76-record coverage, unique IDs, exact source/SQL hashes, no false test mapping, missing evidence visibility and deterministic output.
- Scoped TypeScript and `git diff --check`.
- New packet JSON/Markdown/validation, raw output, source hashes and candidate-to-test trace.
- Preserve the known maintained test name conflict and any failed aggregate; do not relabel it PASS.

### Dependencies and stop conditions

No R4/A22 or R5 result is needed to complete this source-bound inventory. Operational R3 acceptance remains blocked by exact per-definition Owner decisions and the unresolved Permit DELETE name conflict. Do not install any SQL.

## 4. Workstream R4 — Safe Scratch Inspector

Split R4 into two non-overlapping local tasks. Both are part of the same R4 gate. No positive production session or actor launch is allowed.

### R4-A — A22 maximum-live proof

Write allowlist:

- `artifacts/rahal/lib/rawEvidence/persistence/inspectionMemory.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionBudget.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionAddressSpace.node.ts`
- Their directly maintained tests, including `a22Inspection.node.test.ts`, `resourceProofA33.node.test.ts`, `resourceProofA34.node.test.ts`, `resourceCatalogProofA34.node.test.ts` and `inspectionAdmissionA30.node.test.ts` where directly relevant.

Do not edit files in the R4-B allowlist. Do not edit `productionInspectionSession.node.ts`, `privateConnectionA29.node.ts`, `pinnedImageA415.node.ts`, native Guardian launch paths, runtime pins, SQLite schema or production Store-opening refusal.

Required work:

1. Decompose all six current A22 unknown terms into individual allocation/lifetime claims and identify the exact runtime/source artifact needed for each.
2. Prove each maximum over simultaneous live allocations, including allocator alignment/metadata, native non-heap allocations, SQLite parser/VDBE, PCache/pager/WAL/statements, native BLOB and Buffer ownership, V8 row/string/container graphs, comparator snapshots/maps and teardown overlap.
3. Account separately for worker and supervisor maxima and cross-process overlap. A cgroup cap, RLIMIT ceiling, typed estimate or post-allocation observation is not itself preventive maximum-live proof.
4. Reuse the pinned Node/SQLite/runtime evidence already bound to the baseline. Do not substitute Node22 or a nearby version.
5. Add focused pure/static/isolated proof tests. No SQLite open, Guardian/Owner launch, lease acquisition or successful admission simulation.
6. Keep canonical A22 refusal until every term has admissible evidence. Keep the post-Guardian recheck unchanged.

Evidence required: allocation graph, simultaneous-live ledger, exact source/version/hash references, measurement/proof method, conservative maxima, tests/receipts, and explicit residual unknowns. If a term cannot be proved locally, mark it UNKNOWN and specify the exact required evidence; continue the other terms.

### R4-B — independent Source/Topology, Quiescence, Backup/Scratch preparation, Cleanup and Integrity work

Write allowlist:

- `artifacts/rahal/lib/rawEvidence/persistence/inspectionSourceA25.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionInventoryA25.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionMappingA25.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionMappingProbeA25.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionAsyncCleanup.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchLifecycleA28.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchCleanupA30.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchCloseA30.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/sourceBindingA403.node.h`
- Directly paired isolated tests only. Add a new R4-B test file rather than editing a file in R4-A's allowlist.

Protected from edits:

- `productionInspectionSession.node.ts`
- `privateConnectionA29.node.ts`
- `pinnedImageA415.node.ts`
- `inspectionActualA27.node.ts` as a production source; its current fixture-only status must remain explicit.
- Any source used by R4-A.

Required work:

1. Advance source-root identity and MAIN/WAL/SHM topology validation as pure/source-bound code where possible. Include symlink, replacement, inode/device, descriptor and missing/extra sidecar negatives.
2. Advance correlated quiescence and close-effect state validation without launching Guardian or Owner. Separate source-level proof, fixture proof and authenticated runtime proof.
3. Advance coherent Backup and Scratch registration/envelope construction only through already-approved fixture helpers or pure/native unit tests. No unqualified source open and no production Scratch creation.
4. Verify exact object ownership, cleanup ordering, file identity and original digest/metadata preservation on success and refusal fixtures.
5. Review lease terminal-release source behavior and all-path failure paths. Do not add an unconditional release shortcut, and do not claim successful production release without an authorized held production lease.
6. For every item in the 17-step R4 matrix, assign exactly one of SOURCE_PROVEN, FIXTURE_PROVEN, RUNTIME_NOT_RUN, BLOCKED_BY_A22, BLOCKED_BY_AUTHORITY or UNKNOWN. Do not promote fixture results to production.
7. Continue all local work that is independent of A22. Clearly identify the smallest remaining dependency for each blocked item.

Allowed tests must be pure, native helper unit tests, or existing isolated disposable fixture tests. They must not call production Store openers, create a production session, start Guardian/Owner, use an alternate source opener, or bypass A22.

## 5. Workstream R5 — Physical Catalog

### Objective

Complete the local file-backed physical catalog acceptance that can be proven without a production R4 session. Preserve the existing 9-table, 46-index, 8-autoindex and 39-FK baseline evidence, including the six deferred edges.

### Write allowlist

- `artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts`
- New R5-only test/helper files under the same persistence directory if necessary and if they do not modify shared production comparators or schema declarations.

Read-only inputs:

- `sqlite.node.ts`
- `store.ts`
- `catalogStage.node.ts`
- `catalogColumnAttributes.node.ts`
- `boundedComparator.node.ts`
- `boundedObservation.node.ts`
- `catalogManifestA36.node.ts`
- `guardCatalog.node.ts`
- Current R3 decision register and physical catalog source inventory.

### Required work

1. Reconcile every prior R5 test receipt to the current live source hash. Reuse unchanged successful evidence.
2. Implement missing V1/legacy/incompatible-file preservation tests using disposable local fixtures only. Prove no byte, identity or metadata mutation to the original.
3. Complete missing relationship-specific negative/boundary/recovery cases identified by the LOCKSTEP acceptance list. Preserve FK enablement and `defer_foreign_keys=0`; verify actual COMMIT behavior for deferred relationships.
4. Verify actual `sqlite_schema`, ordered columns, generated expressions, CHECK definitions, explicit indexes, autoindexes, index xinfo, every FK tuple/timing/action and catalog metadata on the pinned SQLite runtime.
5. Test connection-profile settings by readback, pre-query SQLite limits, WAL/Scratch cleanup on both success and failure, and source-file hash/metadata preservation.
6. For Guard physical catalog, test only the current U2 pre-enforcement condition that is actually authorized. Do not invent the final operational Guard set. Final Guard equality depends on R3's exact approved definitions/dispositions.
7. Do not route through the production Store or R4 session. Use only the existing approved isolated fixture harness and pinned runtime.

### Evidence

- Exact fixture path and temp-root ownership, SQLite version/source ID/compile identity, full physical rows and comparator result.
- Per-case expected/observed results, SQL error codes, independent observer snapshots, rollback/retry exact-ID evidence.
- Original file bytes/hash/device/inode/size/mtime/ctime before and after.
- All connections/statements closed and only exact owned objects removed.
- TypeScript, focused test and diff-check receipts.
- A separate residual matrix marking physical Guard finalization BLOCKED_BY_R3 and trusted source/Scratch handoff BLOCKED_BY_R4.

## 6. Independence and integration matrix

| Work item | R3 dependency | R4/A22 dependency | R5 dependency | Can proceed now? |
|---|---|---|---|---|
| R3 76-record source/test trace | none | none | none | YES |
| R3 exact Guard operational acceptance | Owner approval/conflict resolution | none | physical install depends on R5 later | NO, Owner decision evidence required |
| R4 A22 maximum-live ledger | none | this is the work | none | YES |
| R4 source topology and pure negatives | none | no positive session | none | YES |
| R4 quiescence/close effects fixture/static checks | none | positive runtime depends on A22 and authority | none | YES, fixture/static only |
| R4 production Backup/Scratch/observation/lease terminal proof | none | positive production session required | physical compare later | NO, do not launch |
| R5 schema/column/index/FK/legacy fixture acceptance | none for non-Guard catalog | no R4 session for existing isolated fixture | this is the work | YES |
| R5 final physical Guard set | exact approved R3 Guard catalog | no production session for static/fixture parts | this is the work | PARTIAL, wait for exact R3 approval |
| R5 trusted production source chain | none | R4 trusted session required | this is the work | NO, R4 dependency |

## 7. Parallel agent protocol

The coordinator must:

1. Inspect Replit's actual Agent/workspace isolation capability. Do not assume it exists.
2. Capture the live branch, HEAD, tree, index, staged/unstaged diff, refs and working source manifest before any agent edits.
3. Reconcile the live state against the package baseline. If unrelated drift exists, preserve it and create a new source snapshot; never reset/restore to the archive.
4. Create one isolated workspace per workstream/substream. Assign only the write allowlist above. Do not run concurrent editors against one shared worktree.
5. Keep each task's source diff, tests and evidence package separate. Agents may not consume another agent's unreviewed working diff as a dependency.
6. Do not merge, stage, commit, push or publish. Return independent diffs and immutable before/after manifests for central review first.
7. Run a central integration audit only after all three streams return. Reconcile overlaps, source hashes, test results, authority, and gate dependencies. Integration review is not automatic acceptance.

If Replit does not support isolated concurrent workspaces, the coordinator must still begin all three as separate scoped tasks, but run source-changing execution sequentially. Read-only review and evidence reconciliation can proceed in parallel.

## 8. Required delivery from every agent

- Live entry/exit baseline identity and source manifest.
- All eight skill/mirror verification evidence or a reference to the coordinator's same-baseline verification.
- Exact changed-file allowlist, before/after SHA-256 and full diff.
- Commands, tool/runtime identities, exit codes and raw stdout/stderr.
- First failures preserved and classified before corrections.
- Reused evidence references and hash-binding proof.
- New tests and per-acceptance-criterion evidence.
- Explicit UNKNOWN / NOT RUN / BLOCKED items and exact dependency.
- No Main/Production/hosted-CI operation.
- A fresh SHA-256 evidence archive.

## 9. Closure rule

R3, R4 and R5 each require separate SOURCE COMPLETE, TEST VERIFIED and ACCEPTED/CLOSED states. U2 closes only when all required R3, R4 and R5 criteria are complete and integrated evidence is accepted. No partial fixture or source result closes a gate. U3/U4 remain inactive until U2 is genuinely closed.
