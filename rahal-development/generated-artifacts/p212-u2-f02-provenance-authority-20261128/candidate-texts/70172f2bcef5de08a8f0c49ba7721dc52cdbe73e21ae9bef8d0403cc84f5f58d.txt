# RAHAL P2.12 U2 — Read-only protected-semantic and Owner-authority audit

**Development publication: BLOCKED. U2: OPEN. U3/U4: NOT ACTIVATED.**
No source/test edits, tests, builds, actor launches, SQLite opens, Git writes, qualification or Actions dispatch occurred.
All generated files are new ignored audit evidence. This is not a source implementation delivery.

## 1. Reconciled live baseline
- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `36cd603c75dbfaad1b19e5d3d118af932c2d43db`
- Parent: `3f0161fe49dc011e92eda4d37b83626dc312f458`
- Tree: `efd851549e44af9c4757562e86046a039ca497bc`
- Index SHA-256: `bfe4d4e6512c6aff44e74b742cddf5055dacc4ce8840c239ada8f3f087cb3718`
- Entry working tree clean; staged diff empty. Ending preservation evidence is in preservation.json.
- Fresh authenticated GitHub GET: Development `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`; Main `f53eabb3c6a552b603d9d169a146281a765d2f86`.
- Repository: `newjob215216-cmd/rahal`; default branch `main`.
- No configured upstream on the current local branch; do not confuse origin/main or gitsafe-backup with Development.
- Original requested history: 20 commits through `3f0161f…`, 0 behind/20 ahead.
- Actual newer descendant: `36cd603…`, 0 behind/21 ahead. Its exact two-file patch equals the preceding reviewed uncommitted R4 diff byte for byte.
- The actual clean descendant was preserved. It would have been incorrect to reset or recreate the requested historical unstaged state. Commit creator is not inferred.
- Prior delivered ZIP SHA-256 `908f45720f75e25409b2c7f3562e91fcf96308a7a2fbe707c018eb31aec6add4`, 7,688,834 bytes, CRC and all internal entries verified.

## 2. Authority rules and provenance
All eight canonical skills were read. The complete .agents/skills and .github/skills file sets contain the same eight SKILL.md files with identical bytes; copies and exact digests are included.
The actual Owner Decision Register PDF was bound independently to the uploaded A40.8 and A40.9 archive members. Its SHA-256 is `689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db`.
Fresh `pdftotext -layout` output is byte-identical to the retained text (`afac67fa481604c7957ce2411717e4d5f0aecdf3089faa81ba4abfa5bc398ad9`).
ODR §6 records approved directions, not automatic implementation permission. §12 explicitly excludes source/SQL/qualification/Git/deployment authorization; separate scoped Owner directives are required.
22 exact primary/reference records, their origin/status, SHA-256, sections and verbatim line quotes are in authority-register.json and authority/. Comments, source labels, reports, fixture assertions and earlier technical acceptance were not promoted into approval.
Wave 4's original proposal is supported by the explicit visible Owner answer **Approve Wave 4 implementation**, question reference `inv_10XW4OpT8FNZ4leWTJ8CHhHHjNtjTeaPKx:call_HjtCZnJhxixLelcQkqEY8qgc`, and subsequent explicit W4C/W4I continuation directives.
The terminal-settlement packet is explicitly **PROPOSED — AWAITING OWNER REVIEW**. The later R4 directive expressly does not approve universal E/S/W, Witness schema, D9A activation, TSEJ or a two-phase provider protocol. None is treated as approved.

## 3. Material findings and exact boundaries
### F01 — A422 category receipt changed meaning without a compatible bootstrap consumer
Result: **SOURCE_OR_APPROVAL_MISSING**; current unresolved boundary
- Exact source: `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h:r422_metadata_quantities`, `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h:r403_bootstrap_provision`
- Evidence: Parent emits required bootstrap quantities only for CleanupJournal/Registry/Scratch; new out[c]=*limit emits external ceilings for all ten categories. Unchanged r403_bootstrap_provision rejects any nonzero q for the other seven categories. This is a direct static incompatibility when those external ceilings are nonzero. With zero ceilings future producers cannot use them.
- Owner scope: W2 §§2–6 permits connected native metadata implementation, not fabricated local reservation; W3 §2C and W4I §3 protect journal meaning. No exact record authorizing reinterpretation of R403LocalReceipt.categories from local bootstrap quantities to general external ceilings was recovered.
- Impact: All-ten-category integration and compatible receipt semantics are not established. This is not a demonstrated runtime release or evidence of provider authority.
- Required resolution: Future bounded source correction must reconcile the existing receipt producer/consumer under the accepted contract. No correction was authorized or made in this audit.

### F02 — Absence of both markers is not bound to accepted genesis/recovery evidence
Result: **INSUFFICIENT_EVIDENCE**; current unresolved boundary
- Exact source: `artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c:marker_present`, `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:engine_clear39`, `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:engine_admit39`
- Evidence: marker_present returns clear on ENOENT for both names; engine_clear39 checks refusal, volatile bootstrap phase, legacy reservation files and in-memory holds, then returns 1. No accepted durable genesis/recovery proof is an argument to that predicate. The later policy/provider gates still refuse independently.
- Owner scope: W4I §4 explicitly prohibits startup when original marker and refusal barrier are both absent without accepted recovery evidence.
- Impact: That specific startup invariant is not proved by the outgoing changes. This is not a claim that the current UNKNOWN policy/provider gates allow an actual production launch.
- Required resolution: Identify an existing accepted genesis/recovery binding or correct the connected source under a separately authorized slice; do not invent a genesis anchor from the unapproved settlement draft.

### F03 — Original A10/A20/A21 Owner records were not recovered
Result: **SOURCE_OR_APPROVAL_MISSING**; current unresolved boundary
- Exact source: `artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts`, `artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts`, `artifacts/rahal/lib/rawEvidence/persistence/guardResponsibilities.node.ts`
- Evidence: 114 loose uploaded texts and 14 uploaded ZIP central directories inspected; exact original names not found. Existing source citations and preceding proposals are not their complete original text. ODR §6 is directional; §12 requires separate implementation permission.
- Owner scope: Exact A10 §6, A20 §13 and A21 §§4–10, including source/disposition scope and originating approval provenance, remain unavailable in the searched corpus.
- Impact: No exact operational Guard SQL, drop/replace choice or name oracle is approved by this audit. Core Guard definition files did not change in the 20-commit range.
- Required resolution: Recover the original records or an already existing exact source-bound decision; do not reconstruct them or ask the Owner to repeat a known explicit direction.

### F04 — First metadata checkpoint implementation used the wrong sequence
Result: **INSUFFICIENT_EVIDENCE**; historical defect, later corrected
- Exact source: `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h:r422_checkpoint/r422_retired/r422_anonymous_settled/r422_anonymous_retired`
- Evidence: The new file initially stored metadata_pool422.sequence, a bootstrap metadata-settlement sequence, after namespace/reference writes. Subsequent 68ca064 changes bind r423_accepted to the exact namespace/reference record, object and transition.
- Owner scope: W3 §2C explicitly identifies this sequencing defect and authorizes its correction; it is not approval of the original defective checkpoint.
- Impact: Historical intermediate preservation was not established at 68832cb; this particular source defect is corrected by the later reviewed commit. No history is removed or rewritten.
- Required resolution: Retain both exact parent deltas and W3 correction provenance.

### F05 — Post-provider-release durable settlement has no accepted representation
Result: **NEW_OWNER_APPROVAL_REQUIRED**; current unresolved boundary
- Exact source: `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h:r403_provider_valid/r403_record_for`, `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h:r422_provider_ready`, `artifacts/rahal/lib/rawEvidence/persistence/lifecycleControllerWave4.node.h:r424_destroy_one/r424_final_allowed`
- Evidence: Authenticated provider RELEASED is required before terminal eligibility; existing journal/metadata writers require RESERVED. In-memory r39_destroyed is not a durable final record. Bootstrap/root/journal/refusal obligations cannot all be destroyed by the dynamic-object caller.
- Owner scope: W4I §3 explicitly says stop this part rather than bypass RESERVED checks or invent a post-release record format. DRAFT is PROPOSED. R4 preamble expressly does not approve TSEJ or two-phase provider release.
- Impact: No durable final settlement, release, reusable capacity, U2 closure, or later unit activation is justified.
- Required resolution: Only an explicit source-bound accepted contract for that missing representation, plus real authenticated provider and independent terminal evidence, could resolve it. No new format is proposed or implemented here.

F01 is a proven static producer/consumer mismatch, not a runtime exploit claim. F02 is an unproved required binding, not proof that existing UNKNOWN gates allow launch. Neither finding authorizes a repair in this read-only task.

## 4. Complete history accounting
Inspected every exact immediate-parent patch: **20 commits, 51 distinct paths, 236 hunks** (179 production/tooling; 57 maintained tests), plus 38 function-level entries for newly added native headers.
All parent and commit versions, exact hashes and full-index patches are included. The separate R4 descendant is not silently included in the 20-commit count.
| # | Commit | Subject | Paths | Hunks | Scoped Owner records |
|---|---|---|---:|---:|---|
| 1 | `94a5517c7e6c6664aebd3ed1f1e781e7e12fee20` | Implement inspection cleanup logic and add tests | 5 | 8 | W1A, INTEGRATED |
| 2 | `38d9198ecd209e5f2db728db8bf654e7fa285bba` | Implement SQLite persistence fix and add scratch preparation cleanup tests | 2 | 4 | W1A, INTEGRATED |
| 3 | `999b3040ee56d61769b221131d95886f00a0928c` | Implement catalog child cleanup logic and update store ownership persistence | 2 | 4 | W1A |
| 4 | `743277df2fc14b10c6c741dda5c1c74b702c1be9` | Add smoke test for store ownership persistence | 2 | 2 | W1B |
| 5 | `b2ebd403730539759eb3a2065e4b75faba89ca0d` | Add unit tests for scalar cleanup and fix store ownership persistence | 2 | 2 | W1C |
| 6 | `b421092c88d93fac2ebdb98c8b984e854b67ac6f` | Update guardian persistence logic and add associated test cases | 11 | 28 | INTEGRATED |
| 7 | `68832cb72222b4409f599c2552f7c0b871048b31` | Refactor and expand raw evidence persistence metadata structures | 8 | 25 | W2, INTEGRATED |
| 8 | `68ca06450095a4aee396219d7aa83783ab8b4366` | Update raw evidence persistence layer and metadata lifecycle services | 12 | 38 | W3, W2 |
| 9 | `53980160e1e8540c5f8f2d4f8ec23491ea559244` | Update persistence layer logic and testing for raw evidence nodes | 9 | 28 | W4, W4C, W3 |
| 10 | `b3113bd8c215ddd267cd47a47f8b94e78520d849` | Update persistence layer and add lifecycle controller tests | 11 | 28 | W4C, W4I |
| 11 | `ccf139bfaf2b49bb590a047a9e5c42e5422da3d8` | Implement lifecycle wave 2-4 persistence and testing updates | 4 | 11 | W4I |
| 12 | `2eaba46f2f4fa3f1623f4d558dc0b8041a41d207` | Implement row reader cleanup and update catalog persistence logic | 4 | 12 | READER |
| 13 | `fdbd0aa29347743799cd35a64f2d7a1436de7869` | Update catalog reader logic and expand row reader test coverage | 2 | 11 | READER2 |
| 14 | `f4524efe8f8f915af6b2d61e82954efb0ca9295e` | Update catalog reader and add row reader cleanup tests | 2 | 2 | READER3 |
| 15 | `f215ec5188258c34e93a05d71023b3861fdac8b5` | Implement guard owner review script and tests | 3 | 3 | GUARD |
| 16 | `1d8931a5ceabbffa608f5724e4d5f4b1e84cc1ad` | Implement integrated inspection lifecycle tests and update ownership storage logic | 2 | 4 | R4 |
| 17 | `6327b898f761cbe25629a7ba3fe1c633ba9723c0` | Implement resource catalog proof logic and add unit tests | 3 | 5 | CATALOG |
| 18 | `0e6a41c169fd290f19815cfa0f05b51e9757c8ed` | Implement resource catalog proof persistence logic and tests | 2 | 2 | SUPERVISOR |
| 19 | `feb19205c0510dbdbfd3cbad26a7a1f0d47148d2` | Update resource catalog proof tests and implementation | 2 | 9 | PROCESS |
| 20 | `3f0161fe49dc011e92eda4d37b83626dc312f458` | Update resource catalog proof logic and test coverage | 4 | 10 | READY, PUBLICATION |

### All 51 affected paths
| Path | Commit count | Hunk count | Results |
|---|---:|---:|---|
| `artifacts/rahal/lib/rawEvidence/persistence/bootstrapJournalA403.node.h` | 3 | 14 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts` | 2 | 3 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/catalogChildCleanup.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c` | 3 | 13 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/catalogSmokeCleanup.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts` | 1 | 2 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianGrantPolicyA417.node.h` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianNamespaceLifetime.node.test.c` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianReadonlyGrant.node.test.c` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianServiceA415.node.h` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h` | 2 | 6 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionAsyncCleanup.node.ts` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h` | 2 | 2 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionFailure.node.ts` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c` | 4 | 28 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c` | 2 | 7 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts` | 2 | 6 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/integratedInspectionLifecycle.node.test.ts` | 2 | 3 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/journalCheckpointWave3.node.h` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/lifecycleControllerWave4.node.h` | 2 | 3 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/lifecycleWave4.node.test.c` | 3 | 5 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h` | 2 | 7 | COVERED_BY_EXISTING_OWNER_DECISION, SOURCE_OR_APPROVAL_MISSING |
| `artifacts/rahal/lib/rawEvidence/persistence/localStorageA40.node.h` | 1 | 2 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/markerLifecycleWave3.node.h` | 3 | 10 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.h` | 4 | 13 | COVERED_BY_EXISTING_OWNER_DECISION, INSUFFICIENT_EVIDENCE |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataLifecycleWave2.node.test.c` | 4 | 10 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/metadataWiringWave2.node.test.ts` | 5 | 10 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/namespaceJournalA402.node.h` | 1 | 3 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/preleaseWave4.node.h` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts` | 1 | 5 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/providerReservationA40.node.h` | 1 | 2 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/readinessEvidenceA24.node.ts` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/recoveryHandoffWave4.node.h` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/resourceAdmissionA39.node.h` | 1 | 4 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.test.ts` | 4 | 11 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.ts` | 4 | 9 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/resourceEnvelopeA40.node.h` | 1 | 2 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts` | 1 | 3 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.c` | 3 | 9 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/rowReaderCleanup.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/scalarCleanup.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/scratchPreparationCleanup.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `artifacts/rahal/lib/rawEvidence/persistence/sourcePolicyA40.node.h` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts` | 1 | 3 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts` | 5 | 19 | COVERED_BY_EXISTING_OWNER_DECISION |
| `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `scripts/p212/export-guard-owner-review.ts` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |
| `scripts/p212/guard-owner-review.node.test.ts` | 1 | 1 | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE |
| `scripts/p212/guard-owner-review.ts` | 1 | 1 | COVERED_BY_EXISTING_OWNER_DECISION |

## 5. Protected-semantic source conclusions
### R39
68832cb adds one Guardian-private lifecycle binding outside the serialized ledger. r39_reserve completes existing owner/policy/slot/overflow checks, calls the metadata hook, then commits the obligation/counters; no new failure return occurs after that hook before commit. Quarantine retains charges and notifies the derivative metadata slot. r39_destroyed validates all counters before terminal validation and only then decrements them. A hook is not a new byte issuer.
Dynamic metadata is indexed by the existing R39 slot plus the five bootstrap slots. The metadata reserve hook rejects conflicting live entries and validates object, epoch, namespace/generation, canonical category request and independent dimensions. UNKNOWN/QUARANTINED does not become reusable capacity. The intermediate checkpoint error at 68832cb is preserved as F04 rather than retroactively accepted.
### A422
New metadata dimensions and state are volatile derivative evidence, not a separate serialized ledger. Recovery keeps unmatched dimensions unknown and slots quarantined; no live issuer or FD is restored. Local retirement is distinct from actual destruction. Terminal eligibility requires exact LOCAL_RELEASED checkpoint, dimensions, identity, authenticated provider-release provenance and an independent native terminal callback. The category-receipt change is specifically NOT cleared (F01).
### A403/A402/A418
Persisted-declaration-comparison.json verifies 13 actual serialized declarations byte-for-byte against Development, including nested R39 ledger/obligation/policy, R40LocalObject, namespace images, local receipt, reference records and provider body. The exploratory nonexistent name R39Limit was reported NOT ESTABLISHED, not counted as verified. No compiler/ABI/sizeof qualification is claimed.
Declaration equality alone is not semantic preservation. Record assembly now overlays exact Source-control RecoveryMetadata objects in the existing array, moving from two to three retained slots. Scratch binding copies exact mirrors and rejects collisions. The source-control parent is independently pinned Source, never relabeled Scratch. These are real record-population and lifecycle changes reviewed against W3/W4, not waved through because fields look frozen.
Namespace commit captures the requested transition before RPC normalization; durable base/reference writes precede publishing a volatile R423Checkpoint. It binds context, object bytes, reservation, epoch, namespace/generation, requested/actual phase and both exact hashes. SHM derives its checkpoint from the exact accepted reference record, not a bootstrap sequence or ACK.
Raw base/reference recovery now verifies a matching pair before the observer, then normalizes inventory to quarantine. Missing legacy sideband remains explicit unknown; malformed/partial/conflicting/torn pairs refuse rather than falling back to older FREE. Raw hashes identify historical bytes, not a newly hashed normalized image. The observer clears prior accepted knowledge on failure. Existing reference descriptors are retained rather than overwritten by another open.
This is source-level preservation evidence for those bounded mechanisms, not approval of a universal Witness schema or production recovery authority. F01/F02/F03/F05 prevent an unconditional complete-history preservation claim.
### Wave 3/4, provider and unlock
Legacy bare-path marker writing is disabled. Actual Guardian reserve and durable intent precede marker/baseline/refusal creation. Source controls retain exact typed objects and their own canonical holds. The prelease ACK only permits read-only acquisition of an already-existing lock; it does not grant Source writes or capacity. Subsequent handoff validates kernel credentials, actor start identity, root tuple and path before actual Guardian creation.
release_proved separates startup clear from local retirement; uncertain close is consumed once and never retried as successful cleanup. The refusal object is independently charged and durable before the original marker retires. ccf139b prohibits ordinary cleanup, terminal release and slot61 reuse of that barrier. The absence/genesis invariant remains unproved (F02).
The provider change retains only volatile provenance of the EXISTING authenticated r40_provider_release boundary. It does not invent a new external protocol, verifier, key, canonical provider bytes or two-phase release. A naked RELEASED assignment cannot satisfy r424_provider_released.
Dynamic canonical destruction requires pre-destruction eligibility, authenticated release, all-reference proof and a second metadata terminal check. Root, bootstrap, journals, refusal and any uncertain obligation remain separate. Final unlock requires every nonempty canonical obligation DESTROYED, not just local retirement. Production terminal callbacks/provider verifier remain unavailable; no synthetic production install was found in the outgoing patches.
Post-release durable settlement is still absent (F05). The refusal object remains deliberately unreleasable; this is preservation of an unresolved gate, not lifecycle completion.

## 6. Explicit approved-direction checks
Each result is restricted to source/delta evidence; unchanged code does not prove all historical implementations were accepted.
| Direction | Exact Owner section | Source evidence | Result | Limitation |
|---|---|---|---|---|
| CORE_WRITER distinct from COORDINATOR | ODR §6 / CORE_DISPATCH_PREVENTED | model.ts:validateInvocationEvent/reduceInvocation; immutable actor_category vs origin checks; core.ts unchanged | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE | No outgoing change conflates these roles; no certification of all historical operations. |
| RECOVER plus explicit Repository Control | ODR §6 / Recovery | namespace.ts:Authority is explicitly a controlled fixture; Namespaces.fence checks RECOVER; native --recover imports quarantined inventory or refuses | INSUFFICIENT_EVIDENCE | Unchanged fixture access checks do not establish production Repository Control wiring. Native --recover flag and dead-PID checks are not a replacement. |
| No timeout/PID/heartbeat-only transfer | ODR §6 / Recovery | inspectionGuardianA27.node.c:--recover and release_proved; r403_recover_readonly; null terminal/provider authority | COVERED_BY_EXISTING_OWNER_DECISION | Old process absence is only a necessary condition. New-format recovery returns 78, never reinstates live issuer/provider/ownership. |
| Duplicate Initial Permit RESOLVED_EXISTING, no transfer | ODR §6 / Duplicate Permit | model.ts:validatePermitFacts, validateRecordFacts, reduceInvocation; repository.ts unchanged | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE | No outgoing Permit transition or canonical ownership SQL change. No B4 release approval inferred. |
| Four distinct B4 reserves | ODR §6 / B4 Resource Policy | model.ts/core.ts/repository.ts unchanged; sourcePolicyA40/resourceEnvelopeA40 changes are native source admission, not an approved B4 accounting schema | INSUFFICIENT_EVIDENCE | No conflation found in changed code; complete B4 four-bucket operational accounting is not proved by these deltas. |
| No double-counting / mutually exclusive outcomes | ODR §6 / B4 Resource Policy | resourceEnvelopeA40:r40_evaluate retains phase peak evaluation; r40_reserve_request adds phase cap checks; resourceCatalogProofA34 global maximum stays null | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE | Per-invocation payload totals are not general Outcome Reserve totals. No numeric B4 approval is inferred. |
| E/S/W only in CORE_DISPATCH_PREVENTED | ODR §6 / CORE_DISPATCH_PREVENTED; R4 preamble | core.ts/model.ts/operationalGuards.node.ts unchanged; R423Checkpoint is volatile native checkpoint evidence, NOT an E/S/W Witness table | IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE | No universal E/S/W, D9A activation, TSEJ or two-phase provider protocol added. Existing D9A refusal remains. |
| UNKNOWN is not free or released capacity | W2 §§3–7; W3 §2D–F; ODR §6 B4 | r39_complete_policy; r40_evaluate; metadata recovery masks, QUARANTINED and retained R39 holds | COVERED_BY_EXISTING_OWNER_DECISION | Incomplete new resource terms remain R40_SITE-only; no global finite maximum. F01 limits compatible receipt proof. |
| No release from close/IPC/unlink/exit/local retirement alone | W3 §2D; W4/W4C; W4I §§3–4 | r424_predestroy_allowed → r424_destroy_one → r422_terminal_eligible → r39_destroyed; separate final_all_destroyed check and refusal barrier | COVERED_BY_EXISTING_OWNER_DECISION | Callbacks remain unavailable in production; per-object checks are not a completed terminal contract. Refusal/root/bootstrap obligations remain charged. |

## 7. Missing original authority
A10 §6, A20 §13 and A21 §§4–10 were not recovered as complete original source records. The search manifest covers all 114 loose uploaded txt/md files, the 14 uploaded ZIP central directories and governing docs filenames. No exact original-name candidate was found. Nested archive bodies and arbitrary unnamed PDF scans were not exhaustively searched; global nonexistence is not claimed.
Current Guard drafts/citations, the preceding proposed specification bundle, older source reviews and the directional ODR are not substituted for those records. Guard definitions and the core model/namespace/repository/recovery files remain byte-identical to Development; missing documents are not called proof of a newly introduced SQL violation.

## 8. Separate reviewed R4 two-file patch
- Actual entry commit `36cd603c75dbfaad1b19e5d3d118af932c2d43db`, parent `3f0161fe49dc011e92eda4d37b83626dc312f458`; exactly two paths, 32 insertions/3 deletions.
- Only refuse created.isDirectory()==false before callback use. Existing closed(), dev/ino, 0700, Guardian no-argument clean, absence check and uncertainty behavior stay intact.
- No R39, journal, Guardian, persisted-structure or application-opening authority path modified by this patch.
- Result: **COVERED_BY_EXISTING_OWNER_DECISION** within bounded R4 scope; not a result for the preceding history.
- The exact patch equals the prior delivered diff and is preserved in separate-r4.diff. It was already committed at entry; no uncommitted state was recreated.
- Historical mocked regression/compiler receipts were not rerun or promoted into real Native/SQLite/whole-engine evidence.

## 9. Seven publication requirements
Exact condition wording comes from PUBLICATION / Development publication authorization; current CURRENT directive independently prohibits publishing now.
| # | Exact Owner condition | Assessment | Evidence |
|---|---|---|---|
| 1 | The current local source has passed its required focused checks. | **NOT VERIFIED FOR COMPLETE LIVE CANDIDATE** | Prior R4/other receipts retained as historical source-bound evidence; no new tests run. No full candidate pass inferred. |
| 2 | Every outgoing commit from live Development to the local branch has been inspected. | **INSPECTED** | 20 original commits / 51 paths / 236 hunks plus exact separate 36cd603 two-file descendant; current remote Dev verified read-only. |
| 3 | Every outgoing commit belongs to a previously authorized or reviewed RAHAL increment. | **PARTIALLY ESTABLISHED** | Scoped primary directives identified per commit; exact protected receipt/format implications and missing authority remain as F01–F03. Technical review is not approval. |
| 4 | Protected and unexplained changes are absent. | **NOT VERIFIED / BLOCKED** | F01 receipt-category semantics mismatch; F02 missing accepted absence/genesis/recovery binding; F03 original Guard records unavailable. No broad protected-semantic PASS. |
| 5 | The push is strictly fast-forward. | **ANCESTRY ESTABLISHED; NO PUSH** | Fresh remote Dev is ancestor of live HEAD; behind=0/ahead=21. Snapshot evidence is not a push result. |
| 6 | The destination is the existing Development branch only. | **DESTINATION IDENTIFIED; NOT USED** | newjob215216-cmd/rahal refs/heads/chore/dev-workspace-auth-hardening. Main untouched. |
| 7 | The normal supported Replit Git integration or Git Pane path is available. | **NOT EXERCISED / NOT VERIFIED** | No write capability probe; API read access does not prove supported Git write capability. |

**No publication. No cherry-pick/history rewrite/Main workaround.** Fresh read-only remote ancestry is 0 behind / 21 ahead; no commit or push was performed.
Regression remains **NOT RUN**: the prior authenticated workflow lookup returned HTTP 404. Its original raw CI evidence is retained separately. No dispatch route was guessed, no workflow architecture changed, and no historical run was applied to a newer candidate.

## 10. Commands, preservation and evidence
Raw exact per-parent Git outputs are in commits/, versions/, production-hunks.txt and test-hunks.txt. Git invocation disables optional locks, fsmonitor, untracked-cache writes and diff index refresh. Authenticated GitHub requests were GET only: repository metadata and the existing Development/Main refs. No Git transport or local remote-tracking ref update occurred.
The audit collector's first run stopped on an incorrectly transcribed uploaded filename. collection.stderr preserves that failure. The filename was corrected only in the new ignored audit collector; collection2.stdout/stderr record the successful read-only collection. No application check failed or was retried.
preservation.json records ending equality of branch, HEAD, tree, parent, refs, index/staged flags, all 4,763 prior source/input hashes and all retained historical-evidence hashes. Source/test diff introduced by this audit: empty.
Tests/builds/qualification/application/provider/database operations: **NOT RUN**. No new receipt claims they ran.
Large-diff text-query navigation outputs are included as explicitly assistive and non-authoritative. Final classifications use actual source, exact parent deltas and primary Owner records; assistive guesses (for example volatile bootstrap pointers being persisted fields) are not adopted.
SHA256SUMS and SHA256SUMS.json bind every package entry other than the checksum ledgers themselves. The ZIP is CRC-checked and every entry digest independently rechecked after creation; external ZIP size/hash are in delivery.json.

## Final state
Read-only crosswalk delivered. Development publication BLOCKED. U2 OPEN. U3/U4 inactive. No unsupported PASS/CLOSED claim.
