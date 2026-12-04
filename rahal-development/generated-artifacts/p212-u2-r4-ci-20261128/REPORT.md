# RAHAL P2.12 U2 — R4 Trusted Scratch and Development CI

## Result
One bounded production-declaration correction implemented: refuse a non-directory staging object before invoking its copy/inspection callback. **Local controlled regression PASS; publication BLOCKED; hosted candidate NOT RUN; U2 OPEN.** No full R4, R5, B03 or whole-engine acceptance is claimed.

## Exact source identity and reconciliation
Starting and ending branch: `chore/dev-workspace-auth-hardening`.
Starting and ending HEAD: `3f0161fe49dc011e92eda4d37b83626dc312f458`.
Parent: `feb19205c0510dbdbfd3cbad26a7a1f0d47148d2`; committed tree: `1543748bd3626f8c41c3cfde09d3dcf69b66ea87`.
Index SHA-256: `995b3ae106824f7c13e6e320396ec0fd4ca314fe6ebbcd9999ecf899a817a86b`; staged entries empty; flags/refs/index unchanged.
Initial working tree clean. Ending working tree has exactly the two unstaged modified files below; it is deliberately **not clean**.
The four readiness paths were already committed in HEAD, whose parent is the previously reported baseline. No duplicate commit was created. All 4,763 previous source hashes matched before editing. The preceding ZIP's size, SHA-256, CRC and internal checksums were independently verified:
```json
{
  "file": "generated-artifacts/p212-u2-readiness-evidence-20261128/RAHAL_P2.12_U2_READINESS_EVIDENCE_SOURCE_AND_CHANGE_PACKAGE.zip",
  "bytes": 1528731,
  "sha256": "c067524dd4f74b39a3e83cc08b463048a0c0ad79efd737ee19138ef1cc73d1cc"
}
```
After this change 4761 source files and 1626 historical evidence files remain byte-identical. Complete source maps: `before-source.json`, `after-source.json`. Original failed receipts remain unchanged.

## Eight canonical mirrors
| Skill | Canonical and mirror SHA-256 | Result |
|---|---|---|
| baseline-and-git-integrity | `bb1ad1506aa639776fa2f6cfe26b38a5c1aaa53d99ec95ba613393c5cc2d77ba` | Byte-identical |
| ci-test-orchestration | `07ceb504b651fd4a9226a7b25a091352f1bfcfb006d42faa13f9a5333ad31925` | Byte-identical |
| gate-slicer | `dc8b21e258e1cb37fb87de4acf481c3f12470d16c5a81dec2863057468ac43f7` | Byte-identical |
| independent-verification | `840485102443d0ab7217b85a681ebbdfd07e37c5f159ebb88a0cdab60bfcbcf5` | Byte-identical |
| owner-authority | `91eb7246433792ed0dd7e14f105601d51a4453b54902a0a58c108c40f0fddc87` | Byte-identical |
| p212-u2-sqlite-native | `0f02a0baa0daac804bf0b480a791d54761226470ad8214565beae52fe9f7b060` | Byte-identical |
| rahal-dev-loop | `7e8d8df612389b683abb7b8a31df3004d275de9d0197561e7b415f53df3ceea8` | Byte-identical |
| test-failure-triage | `46df51b909cefe1db86fe9a3d6c3a1b4ba49347cd2dd754db587a47b6093179a` | Byte-identical |

## Actual correction and focused verification
Changed production declaration: `storeOwnership.node.ts::withOwnedStaging`. The native creation capability is still required. The returned object must now pass `isDirectory()` **before** mode validation and before `use()`. This adds no issuer, permits no opening, and changes no persisted format.
The three new maintained regressions cover a mode-0700 non-directory, concurrent handle uncertainty, and normal directory success. The independent before/current-declaration witness proves that old source reaches `COPY_CALLBACK`, while current source refuses first. Both retain the Guardian-only cleanup refusal; neither invokes native deletion for the wrong object.
**67 tests passed, 0 failed, 0 skipped; scoped TypeScript 5.9.3: 0 diagnostics across 232 source/declaration inputs.** The tooling executable is Node v22.23.5, SHA-256 `ca9d9938774ef6c79f7343700964f77a0d4ff5e3108f0ba279d35b0b9a644d84`, not the approved qualification runtime.
The runtime boundary recorded childAttempts=0, sqliteImports=0, nativeAttempts=0. Declaration tests use injected dependencies; Owner-body mocks can replace the pre-open dependency only inside their isolated VM. They do not prove production opening or native settlement.
The CI command registry was read unchanged. It does not register this maintained R4 mock suite as a standard hosted component; its `native_inventory` is explicitly BLOCKED and requires Node 26. The local focused command uses the existing Node test runner and retained no-actor loader under the skills' focused-check authority, not a renamed native command. The untouched Fast/Component/Integration/Regression suites were not rerun locally.

| New command receipt | Exit/result |
|---|---|
| `r4-tests.json` | 0 |
| `types.json` | 0 |
| `directory-witness.json` | 0 |
| `mirrors.json` | 0 |
| `manifest-create.json` | 0 |
| `manifest-verify.json` | 0 |
| `diff-check.json` | 0 |
| `ci-review.json` | 1 — first offline console formatter failure, preserved/triaged |
| `ci-review-render.json` | 0 |

Exact argv, source hashes, stdout/stderr checksums and unabridged output accompany each receipt. `ci-review-triage.json` explains the offline formatter failure: standalone historical runs had a string aggregate field. Only the console summary was corrected and rendered again, with no redownload/test retry. The original failed receipt, completed verification and fresh blocker triage were preserved.
Other exploratory lookups encountered a nonexistent `package.py` / `final-manifest.json` and an incorrect guessed `failures` field (actual field `findings`). The first report-location resolver also omitted the generic `<T>` in the existing withOwnedStaging signature; its assertion and raw stderr are preserved in `report-generation.stderr`. The anchor was corrected before any report sealing output existed. These were evidence-discovery/rendering mistakes, not application/test failures. No suite was rerun for them.

## Full outgoing history and publication boundary
Origin (credential-free): `https://github.replit.internal/newjob215216-cmd/rahal.git`.
Authenticated live Development: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`, tree `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`.
Authenticated live Main: `f53eabb3c6a552b603d9d169a146281a765d2f86`, tree `a121dd3bda97d5f737c86402aaf166d3a84080ed`.
Both refs were read again at the end and unchanged. There are **20 outgoing commits, 0 behind, 51 outgoing paths**; the observed remote tip is the local merge base. Ancestry permits a fast-forward, but does not grant scope authority.
All twenty commit identities, parent relationships, path lists, numstats and after/current file hashes are inventoried in `outgoing.json`; every complete per-commit diff is attached in `outgoing-commits/`. The complete combined 6,447-insertion/160-deletion diff is `outgoing.diff`. These are existing historical changes, separate from this turn's two-file patch.
**Publication condition 4 is NOT VERIFIED for the complete outgoing history.** In particular, `68832c…` changes R39 reserve/quarantine/terminal hooks; `68ca064…`, `5398016…` and `b3113bd…` change bootstrap journal assembly/recovery and lifecycle wiring. The four-file readiness review alone cannot establish protected persisted-semantic/authority preservation for that entire earlier history. This is an explicit unproven review boundary, not a claim that earlier Owner approvals were invalid or that a semantic violation was found.
Consequently no staging, commit, push, capability-probe write or dispatch was attempted. The supported write path remains NOT EXERCISED, not falsely reported unavailable. Minimum remaining publication evidence: exact protected-semantic/authority crosswalk for those outgoing journal/resource changes, then all seven publication conditions; never cherry-pick around the history or push Main.

| Existing outgoing SHA | Subject | Paths |
|---|---|---|
| `94a5517c7e6c6664aebd3ed1f1e781e7e12fee20` | Implement inspection cleanup logic and add tests | 5 |
| `38d9198ecd209e5f2db728db8bf654e7fa285bba` | Implement SQLite persistence fix and add scratch preparation cleanup tests | 2 |
| `999b3040ee56d61769b221131d95886f00a0928c` | Implement catalog child cleanup logic and update store ownership persistence | 2 |
| `743277df2fc14b10c6c741dda5c1c74b702c1be9` | Add smoke test for store ownership persistence | 2 |
| `b2ebd403730539759eb3a2065e4b75faba89ca0d` | Add unit tests for scalar cleanup and fix store ownership persistence | 2 |
| `b421092c88d93fac2ebdb98c8b984e854b67ac6f` | Update guardian persistence logic and add associated test cases | 11 |
| `68832cb72222b4409f599c2552f7c0b871048b31` | Refactor and expand raw evidence persistence metadata structures | 8 |
| `68ca06450095a4aee396219d7aa83783ab8b4366` | Update raw evidence persistence layer and metadata lifecycle services | 12 |
| `53980160e1e8540c5f8f2d4f8ec23491ea559244` | Update persistence layer logic and testing for raw evidence nodes | 9 |
| `b3113bd8c215ddd267cd47a47f8b94e78520d849` | Update persistence layer and add lifecycle controller tests | 11 |
| `ccf139bfaf2b49bb590a047a9e5c42e5422da3d8` | Implement lifecycle wave 2-4 persistence and testing updates | 4 |
| `2eaba46f2f4fa3f1623f4d558dc0b8041a41d207` | Implement row reader cleanup and update catalog persistence logic | 4 |
| `fdbd0aa29347743799cd35a64f2d7a1436de7869` | Update catalog reader logic and expand row reader test coverage | 2 |
| `f4524efe8f8f915af6b2d61e82954efb0ca9295e` | Update catalog reader and add row reader cleanup tests | 2 |
| `f215ec5188258c34e93a05d71023b3861fdac8b5` | Implement guard owner review script and tests | 3 |
| `1d8931a5ceabbffa608f5724e4d5f4b1e84cc1ad` | Implement integrated inspection lifecycle tests and update ownership storage logic | 2 |
| `6327b898f761cbe25629a7ba3fe1c633ba9723c0` | Implement resource catalog proof logic and add unit tests | 3 |
| `0e6a41c169fd290f19815cfa0f05b51e9757c8ed` | Implement resource catalog proof persistence logic and tests | 2 |
| `feb19205c0510dbdbfd3cbad26a7a1f0d47148d2` | Update resource catalog proof tests and implementation | 2 |
| `3f0161fe49dc011e92eda4d37b83626dc312f458` | Update resource catalog proof logic and test coverage | 4 |

## Authenticated GitHub Actions audit
All six local workflow definitions and all five requested CI tooling files are byte-identical to the authenticated Development commit's Git objects (`workflow-source-comparison.json`). Fast/Component/Integration are reusable/manual workflows. Only the unified Development orchestrator is push-triggered. Regression is schedule/manual, not called by that orchestrator. Qualification is manual-only and was not dispatched.
The Actions catalogue lists four registered workflows. Exact Regression and U2 qualification workflow lookups return HTTP 404, despite their definitions in the Development source tree. No registration cause is inferred. A supported standard Regression registration/dispatch path remains unproven; no Main/configuration workaround is authorized.
Twelve returned relevant historical runs, thirty original artifacts downloaded, **30/30 GitHub archive digests matched; all ZIP CRCs and 583 internal SHA256SUMS entries verified**. Supplied original log digests were independently checked. Original tooling identities and unified aggregate commits match their run SHAs. Artifact IDs/digests/individual checks and job/step conclusions are retained in the raw JSON and ZIPs.
Passed/failed/skipped figures below are explicitly parsed test-summary totals across command receipts, not unique tests and not job status. They exclude not-run coverage and compiler-only failures. Install and command statuses are separately available. Historical standalone runs have no unified aggregate by design; no absent report is treated as PASS.

| Run / attempt | Exact SHA | Workflow | Jobs success/failure/skipped/cancelled | Tests passed/failed/skipped | Aggregate | Applies to candidate |
|---|---|---|---|---|---|---|
| 45697699126 / 1 | `1b6bf883b7704220dec1e290ad1ed99d0e70a72d` | .github/workflows/rahal-post-push.yml | 2/2/0/0 | 643/0/0 | BLOCKED | No |
| 45696265857 / 1 | `9f75dc6a4a3640f408008e3f8a0d2e1131833273` | .github/workflows/rahal-post-push.yml | 4/0/0/0 | 81/0/0 | PASS | No |
| 45672123621 / 1 | `ca863a77b33cbdf04ba959b431bec1eac64391d3` | .github/workflows/rahal-post-push.yml | 4/0/0/0 | 442/0/0 | PASS | No |
| 45628924359 / 1 | `b4ede99290c0a30f80857e175eedcc9a9f6fa871` | .github/workflows/rahal-post-push.yml | 0/4/0/0 | 640/2/0 | FAIL | No |
| 45511066125 / 1 | `e36ae373a86c7c9bacd32a7eb0aba2ad1199db46` | .github/workflows/rahal-post-push.yml | 1/3/0/0 | 440/2/0 | FAIL | No |
| 45393103308 / 1 | `f2e92e38a4bea9300f36c29e0831b256c403b888` | .github/workflows/rahal-post-push.yml | 0/4/0/0 | 603/4/0 | FAIL | No |
| 45293352960 / 1 | `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4` | .github/workflows/rahal-component.yml | 0/1/0/0 | 54/0/0 | NOT_CONFIGURED | No |
| 45293353067 / 1 | `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4` | .github/workflows/rahal-integration.yml | 0/1/0/0 | 109/47/170 | NOT_CONFIGURED | No |
| 45293352976 / 1 | `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4` | .github/workflows/rahal-fast.yml | 0/1/0/0 | 210/0/0 | NOT_CONFIGURED | No |
| 45271860015 / 1 | `6de302dafe3882e29c2c60bd48b659d00cd3b58e` | .github/workflows/rahal-component.yml | 0/1/0/0 | 54/0/0 | NOT_CONFIGURED | No |
| 45271860050 / 1 | `6de302dafe3882e29c2c60bd48b659d00cd3b58e` | .github/workflows/rahal-fast.yml | 0/1/0/0 | 179/0/0 | NOT_CONFIGURED | No |
| 45271859921 / 1 | `6de302dafe3882e29c2c60bd48b659d00cd3b58e` | .github/workflows/rahal-integration.yml | 0/1/0/0 | 109/47/170 | NOT_CONFIGURED | No |

All returned runs are on `chore/dev-workspace-auth-hardening`. No listed run has a missing returned artifact; full expected-name and job/report checks for unified runs are in their original aggregate artifacts. No Regression run was returned; that coverage is NOT RUN, not a passed missing artifact.
Latest run **45697699126/1**: Fast and Integration successful; all 54 selected storage tests passed. Component and post-push-review jobs failed because SQLite/native coverage was `BLOCKED_NOT_RUN`; the independently verified original aggregate is **BLOCKED**, not a production test failure or PASS. Fresh offline `triage.build_packet` classifies the specific receipt as Runtime Failure / BLOCKED; machine labels are retained, not promoted into a proven production defect. No unchanged historical job was retried or repaired.
The authenticated exact-HEAD query returned **zero runs for `3f0161fe49dc011e92eda4d37b83626dc312f458`**. Its hosted Fast/Component/Integration/Regression aggregate is therefore **NOT RUN / NOT VERIFIED**. No workflow was executed or dispatched by this turn.

## Fixture versus real production chain
`inspectionActualA27.main` and `inspectionFocusedA24.main` use `withV2OwnershipFixture`; the former also calls `inspectRetainedScratch28`, which calls `inspectV2A24OwnershipFixture` -> `inspectBoundedCore`. The four names are real fixture paths, not alternate application openers. `inspectRetainedScratch28` explicitly returns applicationAdmission=CLOSED and requires capacity NOT_RESERVED/accounting false.
`SqliteStore.constructor` validates policy and the exact Linux/x64 Node 26 image/exports, prepares Guardian registration, then invokes unconditional `requireV2OpeningPrerequisites`. If reached under its approved runtime, this throws `V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED`; the following application `openStoreConnection29` is not reached. Direct factory calls independently hit unconditional `throwBeforeOpening29` before file DB construction. Under the ordinary tooling runtime, the earlier REFERENCE_RUNTIME_MISMATCH is expected; none of those runtime paths was invoked here.
Important distinction: registration can create a **registration-only `:memory:` anchor** before the Store handoff gate when genuine pinned/authenticated prerequisites are supplied. This is not an application database or proof that no SQLite constructor anywhere precedes the gate. No anchor was started here.
The missing provider is the accepted production handoff binding trusted quiescence, original MAIN/WAL/SHM identity, coherent capture/reconstruction, physical catalog/profile evidence, all close/checkpoint effects and source immutability to continuous ownership before writable use. The fixture receipt and policy measurements do not provide that authority.
The requested catalog/handoff markers and A22 refusal locations are recorded exactly in `gate-literal-locations.json`; none was edited. The literal `A29_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF` is absent from the inspected live persistence source tree, so its existence cannot be confirmed. The actual A29 factory still unconditionally throws `V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED` at `privateConnectionA29.node.ts:180`; that complete file is byte-identical to the baseline. This source-reference discrepancy is not permission to invent or remove a gate. Maximum-live remains unproved, no raw-boolean admission switch was added, no provider authority was invented.

## Complete sixteen-stage R4 lifecycle map
Every populated row includes location/function, input authority, resource owner, transition, cleanup, evidence, tests, acceptance and missing prerequisites. The corresponding machine-readable matrix is `r4-lifecycle-map.json`.

### 1. Trusted Source Lease
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:71
- **function:** acquire / fixtureState
- **inputAuthority:** Private fixture binding plus native guarded_acquire; not an application-supplied boolean
- **resourceOwner:** Fixture Owner + independent Guardian
- **stateTransition:** Idle -> exclusive inspected fixture lease
- **cleanupPath:** Native lease release only after source/deletion/closure proofs
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated Inspector successful release-last and uncertainty/error cases
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Accepted production quiescence/continuity/writable handoff

### 2. Original MAIN Identity
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:294
- **function:** readSourceIdentity / inspectBoundedCore
- **inputAuthority:** Pinned fixture root and lease; original identities include MAIN/WAL/SHM
- **resourceOwner:** Fixture Owner holding source descriptors
- **stateTransition:** Path metadata -> exact regular-file descriptor identities
- **cleanupPath:** One close attempt per owned descriptor; uncertainty latches
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated byte copier and source verification assertions
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Independent actual-runtime identity witness for application source

### 3. MAIN/WAL/SHM consistency
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:597
- **function:** inspectBoundedCore / readV2InspectionFileIdentities
- **inputAuthority:** Source lease plus baseline identity, reject orphan SHM/rollback journal
- **resourceOwner:** Fixture Owner
- **stateTransition:** Baseline identities -> pinned originals and bounded hashes
- **cleanupPath:** Reverify all original identities/content before release
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated Inspector/copy tests; original Native identity suite not run
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Actual production quiescence across writes/checkpoints/replacement

### 4. Authorized Backup or coherent capture
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:303
- **function:** captureBytes / inspectV2OwnershipFixture / inspectBoundedCore
- **inputAuthority:** Fixture lease, original pins, bounded copy chunk and reservation
- **resourceOwner:** Fixture Owner
- **stateTransition:** Coherent fixture MAIN/WAL capture; original SHM hashed, Scratch SHM separately allocated/reconstructed
- **cleanupPath:** Close output then input; async backup awaited; aggregate cleanup failures
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated backup wait/rejection and byte-copy failure cases
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Application-authorized coherent source provider and actual runtime qualification

### 5. Scratch creation
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:422
- **function:** withOwnedStaging -> lease.scratch.create / scratch_create30
- **inputAuthority:** No-argument registered native Scratch creation capability
- **resourceOwner:** Guardian namespace; fixture Owner is consumer
- **stateTransition:** Registered creation -> private staging path
- **cleanupPath:** Only nativeCleanup.clean; no recursive/pathname fallback
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated initial-stat failure and registered-cleanup tests
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** B03/provider authority and fully admitted production namespace

### 6. Physical Scratch Identity
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:431
- **function:** withOwnedStaging / readSourceIdentity
- **inputAuthority:** Native-created path plus independent lstat; new directory check precedes callback
- **resourceOwner:** Guardian namespace
- **stateTransition:** Directory type -> mode 0700 -> callback; later exact dev/ino continuity
- **cleanupPath:** Reject non-directory/replacement/uncertain closure without native deletion or cleanup receipt
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Three new staging acquisition regressions; independent old/current declaration witness
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Full production identity handoff, alias/race and native qualification evidence

### 7. Guardian registration
- **source:** artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts:19
- **function:** registerGuardianAnchor413 / register_root30
- **inputAuthority:** Pinned extension/native images and authenticated Guardian; fixture registry separate
- **resourceOwner:** Guardian
- **stateTransition:** Unused -> loading -> closed or sticky quarantine; native Scratch registry owns names
- **cleanupPath:** Disable extension and close anchor; aggregate failures; retain/quarantine uncertainty
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated one-shot anchor, thrown values, load/disable/close failure cases
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Authenticated real production actor/loader/mapping chain; no mock authority

### 8. Resource admission before physical effects
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:488
- **function:** inspectBoundedCore / inspectionResourceRequirements / r39_reserve
- **inputAuthority:** Validated policy, measured source identities, actual Guardian ledger/provider (not a local counter)
- **resourceOwner:** Owner + Guardian resource issuer
- **stateTransition:** Logical envelope -> native reservations before copy; not whole-engine admission
- **cleanupPath:** Failed reservation outputs close once; unknown/destructor-uncertain capacity stays charged
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Existing integrated reservation/copy/cleanup ordering; unchanged resource evidence retained
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Whole-engine maximum-live accounting, all allocation routes and authenticated B03 reservation/release

### 9. SQLite profile application
- **source:** artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts:66
- **function:** openStoreConnection29 / workerTransformA29 / worker
- **inputAuthority:** Application factory is unconditionally gated; fixture Worker requires sealed manifest/admission
- **resourceOwner:** Private Owner or fixture Worker, distinct
- **stateTransition:** Production refusal before file DB; fixture read-only MAIN/attach-zero defensive profile
- **cleanupPath:** Statement/DB closure plus native quarantine/invalidation conditions
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated Owner method-body mocks; original factory gate is not exercised through a bypass
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Complete trusted production handoff before actual file SQLite construction

### 10. Effective profile readback
- **source:** artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1114
- **function:** configureV2ScratchPragmas / applyV2ScratchLimits / Worker readback
- **inputAuthority:** Actual private fixture DB and requested bounded profile
- **resourceOwner:** Fixture Worker
- **stateTransition:** Requested limits/PRAGMAs -> verified effective results
- **cleanupPath:** Finalize each statement; aggregate get/close errors; then DB closure
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Retained scratch-preparation receipts; method-body cleanup regressions; unchanged successful batch not repeated
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Readback under accepted current runtime and production connection chain

### 11. Bounded inspection
- **source:** artifacts/rahal/lib/rawEvidence/persistence/inspectionSupervisorA24.node.ts:41
- **function:** runA24SupervisedFixture / integratedWorkerSource29 / acquirePrivateRowWire28
- **inputAuthority:** Sealed artifact/source manifest, lease FD, Guardian state and bounded frame protocol
- **resourceOwner:** Supervisor + Worker
- **stateTransition:** Readiness -> row stepping/framing -> bounded parent parsing
- **cleanupPath:** Reap actor and verify closure; refuse malformed/incomplete evidence
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated causal-envelope/control tests; accepted Reader/Supervisor/Process/readiness evidence preserved
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Actual actor/loader/mapping/COW closure and whole-engine resource admission

### 12. Catalog comparison
- **source:** artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1224
- **function:** compareV2PhysicalCatalog / comparePreparedV2Catalog
- **inputAuthority:** Only correctly shaped complete private observation; not arbitrary manifest data
- **resourceOwner:** Inspector
- **stateTransition:** Bounded observation -> structural/catalog comparison, not application opening authority
- **cleanupPath:** No raw DB escape; refusal does not establish resource release
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Retained physical catalog/Reader receipts; no unchanged native run repeated
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Complete current physical Guard Catalog and trusted Inspector mandatory acceptance

### 13. Worker and statement closure
- **source:** artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts:6
- **function:** withInspectionCleanup / withInspectionAsyncCleanup / a24CleanupProved
- **inputAuthority:** Owned resources and independently proven child settlement (WeakSet in Supervisor)
- **resourceOwner:** Worker, Supervisor and Owner each own their handles
- **stateTransition:** Operation pending -> attempted close -> proved or uncertain
- **cleanupPath:** One close attempt; preserve primary/secondary/falsy failures; no retry of consumed numeric FD
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** 67 integrated regressions include DB, backup, statement, IPC and uncertainty cases
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Real runtime/native actor settlement and inherited descriptor/DSO/mapping coverage

### 14. Guardian Scratch deletion
- **source:** artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h:341
- **function:** cleanup30 / scratch_clean30 / withOwnedStaging.cleanup
- **inputAuthority:** Independent Guardian registry, exact identities, source/descriptor/resource checks
- **resourceOwner:** Guardian only
- **stateTransition:** Workers closed -> registered deletion -> independent absence check -> onCleaned
- **cleanupPath:** No blanket recursive deletion; failed checks retain namespace/lease/resources
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated refuses returned-but-not-deleted, changed directory and uncertain handles
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Actual physical deletion/destruction and release receipts under accepted runtime/provider

### 15. Original rehash and immutability
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:649
- **function:** inspectBoundedCore.checkOriginal / verifyV2InspectionFileContinuity
- **inputAuthority:** Original baseline, exact pins, bounded hash buffer and still-held verified lease
- **resourceOwner:** Fixture Owner
- **stateTransition:** Post-inspection identities/content must equal baseline before release
- **cleanupPath:** Failure retains ownership; combine release/proof errors; close descriptors once
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated successful release-last and failed cleanup/close/source paths
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Production source immutability including close/checkpoint effects and writable handoff

### 16. Lease and resource release
- **source:** artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:707
- **function:** inspectBoundedCore / guarded_release / r39_destroyed
- **inputAuthority:** Positive source, deletion, actor and descriptor proofs; R39 terminal hook remains authoritative
- **resourceOwner:** Owner for lease, Guardian/provider for resource obligations
- **stateTransition:** Only proven destruction -> terminal settlement; unknown is not free capacity
- **cleanupPath:** Sticky close uncertainty, quarantine and explicit no-release paths
- **evidenceReceipt:** r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt
- **testCoverage:** Integrated cleanup ordering, no-release-on-uncertainty and repeated-close tests
- **acceptance:** Source audited; controlled fixture only; production/native NOT VERIFIED
- **missingPrerequisite:** Authenticated external release/backup contracts and complete native terminal settlement

## Remaining blockers and exact next evidence
| Boundary | Source | Status / minimum missing evidence |
|---|---|---|
| Production R4 handoff | `sqlite.node.ts::requireV2OpeningPrerequisites`, `privateConnectionA29.node.ts::throwBeforeOpening29` | BLOCKED: complete accepted source lease/coherent capture/catalog/profile/closure/immutability/ownership handoff. No fixture substitution. |
| Whole-engine RESOURCE-U2-R3 | `inspectionMemory.node.ts::requireA22MemoryAdmission`, `inspectionAdmissionA29.node.ts::requireWholeInspectionMaterialization29`, `resourceProofA34.node.ts` | OPEN: all live allocations/retention/unknown routes and native/actor boundary must be source-bound and qualified; four local payload models are not whole-engine completion. |
| RESOURCE-U2-R5/B03 | `providerReservationA40.node.h`, `resourceAdmissionA39.node.h::r39_destroyed`, `scratchRegistryA30.node.h::cleanup30` | UNKNOWN external contract: authenticated reservation/release contract, trust provenance and physical destruction/release receipts; local allocations do not reserve external capacity. |
| Physical Guard Catalog / LOCKSTEP-U2-R5 | `catalogAcquireA28.node.ts`, `catalogReaderA28.node.c`, `sqlite.node.ts::compareV2PhysicalCatalog` | NOT VERIFIED by this turn: complete mandatory integrated acceptance under the accepted current runtime; operational Guard Oracle/Owner-governed inputs may not be invented. |
| Runtime/actor/mapping/COW | `inspectionProcessA24.node.ts`, `inspectionSupervisorA24.node.ts`, native Guardian/loader sources | Existing refusals retained. Exact backing identity, DSO/inherited-FD/actor/COW and maximum-live proof require separately permitted evidence; no unchanged UFFD probe or retained runtime execution. |
| Development publication | Exact four journal/resource commits in `publication-decision.json` | NOT VERIFIED protected-semantic crosswalk; no push until every condition is proven. |
| Hosted Regression | `rahal-regression.yml`; authenticated workflow lookup HTTP 404 | Supported registration/dispatch availability needed without Main or architecture changes. No dispatch guessed. |

## Changed paths and hashes
| Path | Before SHA-256 | After SHA-256 |
|---|---|---|
| `artifacts/rahal/lib/rawEvidence/persistence/integratedInspectionLifecycle.node.test.ts` | `32b8f09130f3eb7777f567dfefb5689d39efdde259c0032038296cc3b6928fe3` | `7bdee45e25fcd4e145f3bc5adaf533fb9e0568da2d4b66d3e82e9ccbb7b2e2c9` |
| `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts` | `b1a24ab686a31d92e8e5c8e1fc2b08b4a1052cb6976ac7276b7889530cfd817e` | `5d49dd0038a7cbb5f6f88fb2b84af34f5a0fcdda3c9ac88686ac577bb68d1fe1` |

## Exact current two-file diff
```diff
diff --git a/artifacts/rahal/lib/rawEvidence/persistence/integratedInspectionLifecycle.node.test.ts b/artifacts/rahal/lib/rawEvidence/persistence/integratedInspectionLifecycle.node.test.ts
index 55a7764..6878b59 100644
--- a/artifacts/rahal/lib/rawEvidence/persistence/integratedInspectionLifecycle.node.test.ts
+++ b/artifacts/rahal/lib/rawEvidence/persistence/integratedInspectionLifecycle.node.test.ts
@@ -147,7 +147,7 @@ test('Inspector retains lease when initial Scratch stat and registered cleanup b
   assert.equal(h.events.includes('db-open'),false);
   assert.equal(h.state.inspecting,true);
 });
-function stagingAcquisition(fault:'initial-stat'|'changed-directory',options:{
+function stagingAcquisition(fault:'initial-stat'|'changed-directory'|'non-directory'|'none',options:{
   closed?:boolean; cleanupFailure?:unknown; remains?:boolean;
 }={}){
   const primary=new Error('initial Scratch stat'),events:string[]=[];
@@ -158,7 +158,8 @@ function stagingAcquisition(fault:'initial-stat'|'changed-directory',options:{
       events.push('stat');
       if(deleted)throw Object.assign(new Error('absent'),{code:'ENOENT'});
       if(++reads===1&&fault==='initial-stat')throw primary;
-      return {mode:0o700n,dev:1n,ino:reads===1?2n:3n,isDirectory:()=>true};
+      return {mode:0o700n,dev:1n,ino:fault==='changed-directory'&&reads!==1?3n:2n,
+        isDirectory:()=>fault!=='non-directory'};
     }});
   return {primary,events,get used(){return used;},get cleaned(){return cleaned;},
     run:()=>owned(()=>{events.push('closed');return options.closed!==false;},
@@ -205,6 +206,32 @@ test('staging acquisition preserves the normal-path directory identity refusal',
   assert.equal(h.used,1);assert.equal(h.cleaned,0);
   assert.equal(h.events.includes('native-clean'),false);
 });
+test('staging acquisition refuses a mode-0700 non-directory before copying',async()=>{
+  const h=stagingAcquisition('non-directory');
+  const error=await rejection(h.run);
+  assert.ok(error instanceof AggregateError);
+  assert.equal(error.message,'V2_STAGING_CLEANUP_FAILED');
+  assert.match(String(error.errors[0]),/V2_STAGING_NOT_DIRECTORY/);
+  assert.match(String(error.errors[1]),/V2_STAGING_DIRECTORY_CHANGED/);
+  assert.equal(h.used,0);assert.equal(h.cleaned,0);
+  assert.deepEqual(h.events,['create','stat','closed','stat']);
+  assert.equal(h.events.includes('native-clean'),false);
+});
+test('staging acquisition preserves handle uncertainty after refusing a non-directory',async()=>{
+  const h=stagingAcquisition('non-directory',{closed:false});
+  const error=await rejection(h.run);
+  assert.ok(error instanceof AggregateError);
+  assert.match(String(error.errors[0]),/V2_STAGING_NOT_DIRECTORY/);
+  assert.match(String(error.errors[1]),/V2_STAGING_CLOSE_UNCERTAIN/);
+  assert.equal(h.used,0);assert.equal(h.cleaned,0);
+  assert.deepEqual(h.events,['create','stat','closed']);
+});
+test('staging acquisition still uses and deletes a valid private directory once',async()=>{
+  const h=stagingAcquisition('none');
+  assert.equal(await h.run(),7);
+  assert.equal(h.used,1);assert.equal(h.cleaned,1);
+  assert.deepEqual(h.events,['create','stat','closed','stat','native-clean','stat','cleaned']);
+});
 for(const fault of ['PRAGMA trusted_schema=OFF','runtime','PRAGMA page_count','backup','backup-finished']){
   test('real Inspector closes once and cleans Scratch after '+fault,async()=>{
     const primary=new Error(fault),h=inspector({[fault]:primary});
diff --git a/artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts b/artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts
index 27490d4..b74e8a6 100644
--- a/artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts
+++ b/artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts
@@ -428,7 +428,9 @@ async function withOwnedStaging<T>(closed: () => boolean, use: (path: string) =>
   let before: { mode: bigint; dev: bigint; ino: bigint } | undefined;
   let result: T;
   try {
-    before = lstatSync(dir, { bigint: true });
+    const created = lstatSync(dir, { bigint: true });
+    before = created;
+    insist(created.isDirectory(), 'V2_STAGING_NOT_DIRECTORY');
     insist((before.mode & 0o777n) === 0o700n, 'V2_STAGING_PERMISSIONS');
     result = await use(join(dir, storeName));
   } catch (error) {
```

## Preservation and closure
No Health V9/V2, Task #8, Phase 1/2, Guard SQL/schema/migration, A403/A402/A418 semantics, R39 issuer/terminal authority, A22 admission, B03 contract, runtime pin/compile option, D9A/E/S/W, workflow, skill or U3/U4 source was changed by this turn. Exact all-other-file hashes, historical hashes and Git state were checked, not inferred from status alone.
No stage/commit/push/fetch/pull/reset/rebase/merge/cherry-pick/branch switch, Git internals edit, provider/R2/live database call, production service restart, deployment, migration or Main promotion. GitHub evidence GETs were the only authorized external reads.
**U2 OPEN; U3/U4 NOT ACTIVATED; applicationAdmission CLOSED; nativeMaterialization REFUSED; capacity NOT_RESERVED; accounting.complete=false.**

## Package contents
Actual ending persistence source and relevant compiler/CI/skill inputs under `source/`; exact changed before-images; `complete.diff` for this turn; `outgoing.diff` and twenty per-commit patches separately; all source/historical hashes; raw local command receipts/stdout/stderr; original authenticated GitHub JSON and thirty artifact ZIPs; fresh triage; full lifecycle/blocker/publication matrices. The package checksum ledger is independently checked after ZIP creation. No binary qualification or production data is included.
