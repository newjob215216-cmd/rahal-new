# One bounded R4 correction — registered Scratch acquisition cleanup

## Disposition and scope

Implemented one lifecycle correction in `withOwnedStaging`, plus its maintained
controlled-callback regressions. No application opening provider was enabled.
The corrected component is shared by the retained ownership/inspection paths;
those paths remain fixture/qualification paths, not an admitted application
Inspector. No real SQLite, filesystem deletion, Guardian, provider reservation,
or lease-release success is established by these tests.

**U2 OPEN. U3/U4 NOT ACTIVATED.** No full R4, LOCKSTEP-U2-R5 physical acceptance,
whole-engine resource accounting, B03, or unit closure is claimed.

Authority: the current `Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-read-only-sett_1795817308903.txt`
directive. All eight canonical skills were read; their GitHub mirrors matched
byte-for-byte before editing. `skills.json` records their hashes and matches.
The other 4,758 baseline source files, including both skill trees, remained
byte-identical.

## Starting and ending Git identity

The following are identical in `before.json` and `preservation.json`:

| Item | Starting = ending |
|---|---|
| Branch | `chore/dev-workspace-auth-hardening` |
| HEAD | `f215ec5188258c34e93a05d71023b3861fdac8b5` |
| Parent | `f4524efe8f8f915af6b2d61e82954efb0ca9295e` |
| Commit tree | `c7f7c7f4439d4a0eed4c5563774b2e31951fe7f2` |
| Index SHA-256 | `b69e79f91993faa5624e5d8d06f7a6ee9833658b3c6b9bd05fb765543f2faa96` |
| Index-entry flags SHA-256 | `597bf4e96d7800003fd7438fb9ebeb0f673c92ef73c07f9939fab97981a4a725` |
| Staged diff | Empty |

All local, cached-remote, symbolic and Replit refs recorded at the start are
unchanged at the end. These are local ref observations, not a fresh GitHub
query. No fetch was authorized or run.

The starting worktree was clean. The ending worktree contains exactly the two
unstaged modifications below. The unchanged commit-tree identity is not a claim
that the modified worktree is clean.

## Full R4 lifecycle / call-graph map

All filenames in this section are under
`artifacts/rahal/lib/rawEvidence/persistence/`.
Names identify current declarations, not historical line-number assumptions.
Existing tests listed but not present in the execution table were inspected
statically and **not rerun**.

| Transition | Current implementation / caller relationship | Boundary and test mapping |
|---|---|---|
| Application entry / Owner authorization | `sqlite.node.ts#SqliteStore` calls `requireV2OpeningPrerequisites` before `openStoreConnection29`; `privateConnectionA29.node.ts#openStoreConnection29` immediately calls `throwBeforeOpening29`. | Both retain `V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED`. No caller-supplied boolean or fixture binding admits an application open. Existing maintained integration tests extract the actual factory declaration and inject explicit test dependencies. |
| Native Host / Guardian authorization | `privateConnectionA29.node.ts#prepareGuardianRegistration413` uses the existing pinned/native registration path; `guardianAnchorA413.node.ts#registerGuardianAnchor413` is the registration boundary. `guardianSqliteUriA413.node.ts#guardianSqliteUri413` selects Guardian for the retained staging/backup opens. | Registration, disable/close, quarantine and false-valued failures are covered by maintained `integratedInspectionLifecycle.node.test.ts` callbacks. This is not native registration qualification. |
| Trusted Lease | `storeOwnership.node.ts#fixtureState` requires its privately registered fixture binding. `acquire` enforces Linux/x64/runtime/root/timeout identity, calls the existing native `acquire`, and returns verify/release plus no-argument Scratch create/clean capabilities. `inspectV2OwnershipFixture` and `inspectBoundedCore` hold that lease. | `storeOwnership.node.test.ts` is retained fixture coverage, not executed here. `integratedInspectionLifecycle.node.test.ts` covers causal cleanup and release ordering using controlled lease callbacks. The retained Node 26 executable was not executed. |
| Original file identity / immutability | `sqlite.node.ts#readV2InspectionFileIdentities` rejects aliases, nonprivate/nonregular files and rollback journals; `verifyV2InspectionFileContinuity` compares device, inode, size, mode and timestamps. `storeOwnership.node.ts#readSourceIdentity` checks owner/mode; `captureBytes` uses no-follow read-only source FDs, pinned identity and bounded positional copying/hash reads. | Both inspection routes recheck identity and source hashes. The bounded route pins present source descriptors before copying and uses the same originals for independent rehashing. Actual source files are not opened by the new tests; byte-copy and closure callbacks in the maintained integration file are exercised. |
| Resource admission before Scratch effects | `inspectionResourceRequirements` validates policy/measured source sizes before staging. `acquire(...).scratch.create` maps to `inspectionLeaseA27.node.c#scratch_create30`: `A39_ENGINE_ADMIT` precedes `A403_NAMESPACE_CREATE`. Guardian handles those messages in `inspectionGuardianA27.node.c`; the existing R39/native authority remains authoritative. | No new reservation mechanism or resource proof is introduced. `inspectionAdmissionA30.node.test.ts` verifies finite controls, OOM policy, invalid controls and refusal disposition using data-only inputs. Native admission was not executed. |
| Scratch creation and independent identity | `storeOwnership.node.ts#withOwnedStaging` requires the existing native capability, calls its `create`, reads initial directory identity/mode, and only then enters `use`. Both `inspectV2OwnershipFixture` and `inspectBoundedCore` call this shared function. `scratchLifecycleA28.node.ts#inspectRetainedScratch28` reaches the bounded A24 route through `inspectV2A24OwnershipFixture`. | **Selected correction:** the initial stat now belongs to the cleanup scope. New tests cover initial-stat failures, no use/open/backup/catalog entry, exact cleanup ordering, blocked closure, failed native cleanup and failed deletion verification. |
| Authorized copy / backup lifecycle | The retained A16 ownership route copies MAIN/WAL to registered staging, verifies those copies, then opens staging via Guardian URI and calls `backup` to a separate Guardian-routed inspection destination. It budgets simultaneous staging, backup and SHM allowance before backup; `withInspectionAsyncCleanup` waits for backup and closes staging DB. The bounded A22/A24 route instead reserves/copies pinned files and delegates Scratch WAL/SHM handling to its isolated worker. | These are distinct retained routes, not one fully connected admitted application provider. The actual source has **Scratch staging creation before SQLite backup**, unlike the high-level target's backup-then-Scratch wording. No order or authority was silently rewritten. Existing integration callbacks cover backup completion, errors, close-before-cleanup, and uncertain-close lease retention. |
| SQLite creation / limits / profile | A16 `storeOwnership.node.ts#catalogChild` verifies runtime, applies/checks Scratch pragmas and limits, begins/rolls back a read transaction and closes statements before DB close. `sqlite.node.ts#configureV2ScratchPragmas`, `applyV2ScratchLimits`, and `measureV2ScratchCatalogLogical` provide the existing readback and fixed scalar preflight pieces. | A16 performs profile setup before applying its SQLite limits and is expressly only a retained fixture preflight, not proof of preventive whole-engine admission. `scratchPreparationCleanup.node.test.ts` is existing focused coverage, inspected but not rerun for this directory-acquisition correction. |
| Bounded worker and materialization | `inspectBoundedCore` routes to `inspectionSupervisorA24.node.ts#runA24SupervisedFixture` or `inspectionSupervisorBounded.node.ts#runA22SupervisedScratch`. `inspectionWorker.node.ts#runA22ScratchWorker` refuses on unresolved maximum-live admission before opening, then specifies pin/limit/profile/readback/native capture/close/frame ordering. `catalogAcquireA28.node.ts#acquirePrivateRowBody28` uses bounded native begin/preflight/step/cleanup and `compareBoundedV2`; `acquireCompletePhysicalObservation28` additionally calls the preserved memory and disk gates. | No `.all()` call, row budget, byte budget, capture limit, statement lifecycle, runtime pin, or worker admission was changed. Existing row-reader evidence was retained rather than rerun. `a22Inspection.node.test.ts` and catalog tests were inspected statically, not executed. |
| Physical comparison | `boundedComparator.node.ts#compareBoundedV2` compares the bounded U2 pre-enforcement observation. `catalogStage.node.ts#compareV2CatalogStage` separates pre-enforcement and operational inventories. `sqlite.node.ts#compareV2PhysicalCatalog` retains unresolved/operationally-unaccepted disposition. | This correction does not resolve Guard Oracle approval or extend U2 acceptance into U3. `catalogStage.node.test.ts` is an existing static test mapping, not a new execution/acceptance receipt. |
| Statement / connection / worker cleanup | `withInspectionCleanup` and `withInspectionAsyncCleanup` preserve primary and secondary failures. `catalogChild` closes statements, rolls back, then closes DB. `inspectBoundedCore` tracks worker closure, descriptor-close uncertainty, confirmed staging cleanup and source proof before lease release. `withOwnedStaging` requires `closed()` before cleanup, checks known directory identity, invokes native registered cleanup, verifies `ENOENT`, then signals `onCleaned`. | The first-stat exception now enters this same cleanup path, not a parallel path. Callback tests cover original errors, false-valued failures, dual failures, no duplicate cleanup/release, and retained uncertainty. No arbitrary recursive deletion was added. |
| Native deletion / resource release | `inspectionLeaseA27.node.c#scratch_clean30` requires active/unlost/created state, closes its held root with uncertainty refusal, then sends `A30_SCRATCH_CLEAN`. Guardian calls `engine_cleanup402` and `scratchRegistryA30.node.h#cleanup30`. `cleanup30` checks registry compatibility, intact source, reaped actors, closed owner FDs, pinned root/object identity, lifecycle/digests and registered enumeration before unlinking. | A missing JS initial stat does not create native ownership: the already-created native registry remains the only deletion authority. No pathname is passed to the cleanup capability. Native/source/descriptor/resource refusal remains binding; tests inject refusal and retain causal errors and the lease. No native deletion was performed here. |
| Recovery | `inspectionGuardianA27.node.c#quarantine_recovery` / `release_proved` and `scratchRegistryA30.node.h#cleanup30(recovering)` retain quarantine, registry-compatibility and close-uncertainty checks. `inspectBoundedCore` uses explicit cleanup confirmation, closed descriptors, source rehash and guarded lease release; unknown child/native state is not converted into success. | No crash recovery, actor, provider release or real filesystem recovery run occurred. This slice does not qualify those paths. |
| Original immutability / final release | Both ownership inspection routes independently rehash and compare original identities; the bounded route closes pinned source FDs before releasing the lease and clearing `state.inspecting`. A16 preserves its existing primary/error release guard. | The new integrated tests require cleanup-before-release after a failed initial stat, and no release when registered cleanup fails. They are callback/source-order evidence only, not proof of real original immutability. |

## Selected defect and safety argument

Previously, native Scratch creation succeeded and then the first `lstatSync`
ran outside the try/catch. A failure of that read bypassed the existing cleanup
path. In the bounded route this leaves staging without its cleanup-confirmed
signal and conservatively retains the lease. In the older retained route it
also bypasses the intended Scratch cleanup before the outer release handling.
Real native release/refusal behavior is not inferred from the callback tests.

The initial stat now runs inside the existing try/catch. If it fails, `use`
has not executed: no staging copy, SQLite open, backup or Inspector work has
started through this function. Cleanup still first requires closed resources.
If a JS identity was obtained, the original device/inode/directory comparison
is unchanged. If none was obtained, no identity or zero is invented: the
already-registered no-argument native capability must perform its independent
Guardian checks. Cleanup must then pass the existing absence verification
before the completion callback can run. The primary stat failure is still
thrown, even after successful cleanup. Native cleanup failure is aggregated in
causal order and does not authorize lease release.

This reuses existing ownership, registered cleanup and R39/resource authority.
It adds no external contract, Owner decision, broader deletion API, runtime
pin, provider call, persisted format or resource-admission bypass. Only the
directory-acquisition cleanup edge changed; bounded materialization did not.

## Exact changed paths, hashes and complete diff

Prefix: `artifacts/rahal/lib/rawEvidence/persistence/`

| Path | Added / removed | Before SHA-256 | After SHA-256 |
|---|---:|---|---|
| `storeOwnership.node.ts` | 10 / 3 | `0ab4b3a7f2f98bbb68590b921189be9b48337c1c4a845ed69e9c63decec66ca7` | `b1a24ab686a31d92e8e5c8e1fc2b08b4a1052cb6976ac7276b7889530cfd817e` |
| `integratedInspectionLifecycle.node.test.ts` | 81 / 0 | `8eef3c0ccb1d1794ae68d6381363b1159cd13d042d24e5af3c4f2c5cbed50a9d` | `32b8f09130f3eb7777f567dfefb5689d39efdde259c0032038296cc3b6928fe3` |

Total: two files, 91 insertions, three deletions. Complete unabridged Git diff:
`complete.diff`. Actual ending files: `source/`. Original bytes:
`before-images/`. `before-source.json` / `after-source.json` bind all 4,760
baseline source files; `preservation.json` verifies exactly these two changed.
For independent source review, the archive also includes the unchanged current
top-level persistence source files and non-vendor TypeScript source inputs.
`source-inventory.json` distinguishes every included file/hash; their inclusion
does not mean they changed. Native binaries and historical build directories
are not copied. `reproduction-inputs/` retains the active directive, exact
existing mock-only loader and canonical source-manifest tool.

## Checks and raw evidence

| Command/check | Result | Raw records |
|---|---|---|
| Existing maintained lifecycle harness, seven new regression cases projected onto preserved old `storeOwnership` bytes using a read-only source overlay | Expected negative control: exit 1, 0 passed / 7 failed; registered cleanup count was zero. | `baseline-negative-control.*`; triaged in `TRIAGE-01.md` before current-source execution. No live file restoration occurred. |
| Maintained `integratedInspectionLifecycle.node.test.ts`, `inspectionCleanup.node.test.ts`, `inspectionAdmissionA30.node.test.ts` with existing mock-only loader | Exit 0; **81 passed, 0 failed, 0 skipped**. Includes 17 new acquisition regressions. | `focused-r4-cleanup-admission.stdout`, `.stderr`, `.json`. |
| Strict scoped TypeScript `noEmit` on changed source/test roots and their actual import graph | Exit 0; TS **5.9.3**; baseline diagnostics 0, current diagnostics 0, introduced diagnostics 0; 231 checked inputs recorded. | `scoped-types.*`, `typecheck.mjs`. Not a full API/mobile typecheck. |
| Relevant native warning-as-error compilation | **Not applicable / not run:** no C, header, native ABI, native build script or native implementation changed. No claim of a new native build, current compiled-artifact admission or native qualification. | Native-source preservation hashes; existing native receipts left unchanged. |
| `git diff --check` | Exit 0, no output. | `diff-check.*`. |
| Canonical scoped manifest creation / verification over 11 changed or directly relevant source/authority files | Both exit 0; **EXACT SCOPED MATCH**, added 0 / removed 0 / changed 0. | `scoped-source-manifest.json`, `scoped-manifest-create.*`, `scoped-manifest-verify.*`. |

Every executed check's exact command, exit code and source hashes are in its
JSON receipt; stdout/stderr are unabridged sibling files. No assertions or
budgets were reduced. No unchanged application or native-qualification test
batch was run.

Tooling runtime: **Node v22.23.5**,
`/nix/store/anjmzx10vyy8vsxjp6xvqpxvahklsaa1-nodejs-slim-22.23.5/bin/node`,
SHA-256 `ca9d9938774ef6c79f7343700964f77a0d4ff5e3108f0ba279d35b0b9a644d84`.
The existing test-only loader requires that version and substitutes throwing
SQLite entrypoints and disables native addon loading. The maintained harness
extracts actual production declarations using TypeScript and evaluates them
against explicitly injected dependencies. Test names inherited from that
harness containing “real” or “actual” refer to those declarations, **not**
real database/filesystem/native execution.

## Preservation and remaining boundaries

- Index bytes, index-entry flags, staged diff, branch, HEAD, parent, commit tree
  and every recorded ref are identical at start/end. Exactly two unstaged files.
- The other **4,758** baseline source files are byte-identical, including Health,
  Task #8-related source, runtime pins, manifests, provider/native code and
  protected application areas represented by that baseline.
- **209 historical artifact files** across the three preceding Guard
  review/authority/settlement packages were independently rehashed unchanged.
  Older artifacts outside that explicit hash set were not written by any
  command in this work. No historical receipt was overwritten or reclassified.
- All new reports, snapshots, receipts and archive files are in a fresh,
  already-ignored `generated-artifacts` directory. No ignore/config change.
- No reset/restore/clean/stage/commit/fetch/push/ref rewrite, isolated task copy,
  deployment, migration, API restart, Main promotion, production DB/SQLite/R2
  access, provider operation, retained Node 26 execution, native qualification,
  Guardian/Owner launch or acceptance run occurred.
- No E/S/W rule change, Witness schema, D9A, TSEJ, two-phase provider protocol,
  B03 semantic change, SQLite compile-option change or persisted-format change.

| Remaining issue | Exact source / evidence boundary | Required work or missing input; unchanged impact |
|---|---|---|
| Admitted application Trusted Scratch handoff | `sqlite.node.ts#requireV2OpeningPrerequisites`, `privateConnectionA29.node.ts#throwBeforeOpening29` | Trusted production quiescence/coherent copy/close-effects/immutability/continuity provider remains unresolved. The retained fixture lifecycle is not a substitute. Application opening remains refused. |
| Whole-engine preventive memory and bounded admission | `inspectionMemory.node.ts#requireA22MemoryAdmission`; `inspectionAdmissionA29.node.ts#requireWholeInspectionMaterialization29`; `resourceProofA34.node.ts` | Maximum overlapping allocations, multiplicity and allocator overhead remain unproved. UNKNOWN remains unknown, never zero. Native materialization remains refused; accounting incomplete. |
| Whole-volume RESOURCE-U2-R5 reservation/lifecycle | `resourceProofA34.node.ts#requireDiskReservation35`; Guardian's unchanged `engine_cleanup402` / R39 message handlers | Complete quota/CoW/metadata/overlapping-obligation proof and authenticated external provider reservation/release authority were not supplied or qualified here. This slice does not complete or fabricate B03/provider capacity. |
| Physical Guard Catalog acceptance / original authority | `catalogStage.node.ts#compareV2CatalogStage`, `boundedComparator.node.ts#compareBoundedV2`; prior Guard authority recovery package | Original missing Guard authority and the retained Permit naming conflict remain as previously reported. No operational Guard Oracle approval was inferred. |
| Real R4 lifecycle and LOCKSTEP-U2-R5 acceptance | Native Guardian/lease/registry paths above, workers/supervisors and catalog reader | Real SQLite/FS/actor/runtime acceptance remains outstanding and was outside this authorization. Callback success is not physical acceptance or recovery proof. |
| Runtime/mapping/COW and full U2 qualification | Existing runtime/mapping/native source and historical receipts, all unchanged | Not requalified in this slice. No existing mismatch refusal was removed. U2 remains OPEN; U3/U4 remain inactive. |

Only the selected acquisition-cleanup implementation item was corrected. All
broader unit, provider, Owner-authority and physical acceptance gates remain.
