# RAHAL P2.12 — A40.3 Production Integration Directive

**Directive type:** Code-first implementation continuation  
**Baseline:** A40.2 verified source package  
**Expected source identity:** `1aa2719fb0f196be72d8c732b15e5447405caf7a38c37415c2bdea97655ce964`  
**Expected branch / HEAD per A40.2 report:** `chore/dev-workspace-auth-hardening` / `cfe730c0b99377ae420477aabb619b9a4d0f16c5`  
**Current gate status:** U1 CLOSED; U2 OPEN; U3 NOT_ACTIVATED; U4 NOT_ACTIVATED.

## 1. Purpose

A40.2 delivered real source progress, but the production paths still contain wiring gaps. This directive is not a request for another plan, another broad test batch, or a report-only checkpoint. The task is to implement the remaining production integration in source.

Do not repeat unchanged A39, A40.1, or A40.2 command batches. Use focused checks only when a changed source path needs immediate validation. Run the mandatory integrated U2 acceptance exactly once, after the production implementation and source inventory are complete.

The verified A40.2 package is the source baseline. Reconcile the live workspace against it before editing. Preserve any later live changes if they exist; do not overwrite them merely to restore the package snapshot.

## 2. Non-negotiable boundaries

1. Preserve P2.12 accepted contracts, schemas, D8/D9A, Sequence A/B, and all prior Owner decisions.
2. Preserve Health V9, Health V2, Task #8, Phase 1/2, and all listed protected inventories.
3. Keep the strict order U1 → U2 → U3 → U4. Do not activate U3 before U2 closes. Do not activate U4 before U3 closes.
4. Do not commit, push, merge, rebase, amend, cherry-pick, reset, revert, clean, force-checkout, rewrite history, or change branch/HEAD.
5. Do not promote to Main. Do not deploy, migrate, restart APIs/services, change environment/configuration/dependencies, or access live application, Health, database, or R2 data.
6. Do not fabricate capacity, allocation limits, provider receipts, preload receipts, actor coverage, mapping identity, COW evidence, or release authority.
7. Keep unsupported operations fail-closed. Do not relax device, inode, mount, generation, provenance, or signature checks to make a fixture pass.
8. Distinguish SOURCE_COMPLETE, BUILD_VERIFIED, TARGETED_CHECKED, FINAL_ACCEPTANCE_VERIFIED, and UNIT_CLOSED. None implies the next.

## 3. A40.2 facts that must guide implementation

The A40.2 package contains 262 canonical source files with source identity:

`1aa2719fb0f196be72d8c732b15e5447405caf7a38c37415c2bdea97655ce964`

A40.2 reported 23 changed files, 17 successful scoped checks, and 839 discovered allocation sites. The attached package independently records:

- 837 of 839 allocation sites are not reviewed.
- The R3 matrix has 25 terms × 8 phases = 200 rows. All 200 currently have `finite=false`.
- Only 32 rows have numeric `maximumPayloadBytes`; 168 remain UNKNOWN.
- All 200 rows lack known metadata bytes, maximum instances, actor multiplicity, maximum retainers, and whole-engine maximum.
- The R5 matrix has 10 categories. All 10 remain OPEN / MATERIALIZATION REFUSED.
- Seven R5 categories have no admitted production caller. The initial three are MAIN, WAL, and SHM.
- The runtime/mapping matrix records partial or targeted source integration, not complete actor, loader, mapping, or COW coverage.
- The kernel mapping observation reports file device `0:122`, VMA device `0:114`, and the same inode number. Exact backing identity is therefore not proven.
- The provider interface exists as a source component, but no approved endpoint, trust key, authenticated reserve/release receipt, or platform release authority is present in the package.

Treat these as implementation gaps. Do not convert UNKNOWN to a numeric value without a source-backed bound and enforcement point.

## 4. Priority 1 — Separate bootstrap journal authority from Scratch namespace identity

### 4.1 Concrete A40.2 integration defect

The current Guardian path initializes `local40` using the staging directory FD. The later native-create path requires the `local40` device/inode/mount identity to equal the registered Scratch root identity. Scratch is created as a child of the staging directory, so these are different directory inodes.

The namespace-journal helper `r402_namespace_bind()` exists, but it has no production callsite. The journal pair is not actually provisioned and bound by the production Guardian path. `r40_local_init()` alone does not set `journalReady`, `metadataReserved`, or the durable callback.

Do not patch around this by weakening the root identity comparison.

### 4.2 Required architecture

Implement two explicit, separately pinned capabilities:

**A. Bootstrap/journal capability**
- Owns the pre-provisioned journal pair and the bootstrap evidence needed before a Scratch namespace exists.
- Pins both journal FDs and verifies their device, inode, mount identity, object type, link count, reservation identity, and expected generation.
- Proves that the journal storage is on the approved filesystem/mount and is covered by a real local metadata/extent reservation.
- Binds every journal record to the eventual namespace ID, Owner epoch, source token, category, and reservation generation.
- Refuses torn, stale, replayed, or mismatched journal state. Recovery remains quarantine-only.

**B. Scratch namespace capability**
- Is created only after R3 admission and the required pre-create local/provider reservations have succeeded.
- Pins the actual Scratch directory FD and its device/inode/mount identity.
- Is registered with the existing namespace/registry authority.
- Is explicitly bound to the bootstrap journal capability by `r402_namespace_bind()` or a reviewed equivalent production call.
- Does not pretend that the staging directory and Scratch directory are the same inode.

If journal files are stored in the staging area while Scratch is a child namespace, make the relationship explicit in the data model. Prove same approved mount and the journal's reserved capacity, but keep the two root identities distinct. The namespace journal must identify the Scratch namespace it governs.

### 4.3 Required production flow

Implement this order in the actual Guardian / Owner path:

1. Resolve and authenticate the requested source token, Owner epoch, namespace generation, and fixed category/site identity.
2. Evaluate the R3 envelope and reject if any required term, overlap, actor bound, or lifetime bound is unknown.
3. Reserve the bootstrap journal pair and all required local metadata/inode/directory-entry capacity before creating Scratch.
4. Obtain an authenticated provider reservation if the requested operation consumes provider-controlled capacity. If no approved provider authority exists, refuse the provider-dependent operation without creating Scratch or its payload objects.
5. Create the Scratch directory only after the preceding preconditions are satisfied.
6. Pin and register the Scratch directory FD. Verify its identity independently.
7. Invoke the actual production journal-bind function. Only after successful durable bind may the namespace transition to admitted/materializable.
8. Set `journalReady` and `metadataReserved` only from completed, source-bound reservation receipts—not by initialization defaults or caller assertion.
9. Keep the bootstrap journal capability alive until namespace teardown and all-reference release are proven.

The precise internal API may differ, but the ordering and proofs above are mandatory.

## 5. Priority 2 — Integrate all ten R5 categories in production

### 5.1 Complete the actual callers

The current interposer recognizes the three `a27_names[0..2]` cases (MAIN/WAL/SHM). The other seven matrix categories have no admitted production caller. Do not close R5 by merely marking their plan rows complete.

For every one of the ten categories:

- Identify every real production creation, copy, rename, truncate, journal, recovery, and deletion callsite.
- Route every allocation through one authenticated Guardian-issued reservation path before the first filesystem/object side effect.
- Bind category, fixed canonical leaf/site, source hash, namespace ID, Owner epoch, reservation ID, generation, byte ceiling, metadata ceiling, inode ceiling, directory-entry ceiling, and provider COW/snapshot/replication multiplier.
- Reject unknown categories, alternate leaves, path traversal, basename collisions, stale generations, and caller-supplied identity substitutions.
- Add exact Guardian-side canonical path/site validation before any create effect. Do not rely only on the Owner's later FD/path identity check.
- Cover open/open64 and all other actual creation APIs used by the project. An interposer that only catches selected open calls is not a complete admission boundary.
- Preserve the existing native R39 ledger as the only byte issuer unless an explicit Owner-approved design change replaces it.

### 5.2 Local reservation and provider reservation are separate

Local proof must include the actual reserved range/extent, metadata, inode and directory-entry budgets, pinned mount/root identity, journal capacity, and durable state transition.

Provider proof must independently include the authenticated provider namespace/volume identity, byte/inode/object quota where applicable, COW amplification, snapshots, replication, lease, renewal, recovery, idempotency, and authenticated release receipt.

Do not treat local `fallocate`, `statx`, a local journal row, or a guest-side adapter interface as a provider reservation.

### 5.3 Cleanup and release

Keep local and provider charges HELD until every Owner, Broker, Worker, tracer, open FD, OFD alias, mapping, clone child, journal, recovery object, and provider reference is proven gone.

A local release is not a provider release. A provider release requires an authenticated receipt from the approved provider authority. Preserve quarantine and retained charges whenever any reference or authority remains unknown.

## 6. Priority 3 — Establish the real provider contract

The A40.2 package contains a platform contract request marked PREPARED BUT NOT SUBMITTED. No provider endpoint or approved signing key is supplied in the package.

Do not write a fake provider client, mock endpoint, fixture key, or locally generated provider receipt and call it production proof.

Use the available platform-support / platform-engineering route to submit the existing request. Require answers for:

1. Guest volume and namespace identity, including how a guest identifies the actual remote volume/lease.
2. Whether the guest can reserve and query remote bytes before writes or object creation.
3. Whether metadata, inode, directory-entry, snapshot, replication, and COW amplification have enforceable quotas.
4. Whether the platform supports lease renewal, idempotency, crash recovery, and authenticated release.
5. The receipt format, signing authority, approved public-key distribution and rotation, replay protection, and canonical verification procedure.
6. The exact semantics of local `fallocate` on the remote block backend and what guarantee it does or does not provide.

A current Replit engineering article describes sandbox storage backed by a remote block-storage service and a `vhost-user virtio-blk` backend, with copy-on-write disk behavior. That architecture confirms why guest-local extent allocation cannot be promoted into proof of provider-side reservation. Obtain the actual supported contract from the platform; do not infer an API from the architecture description.

If the platform offers no authenticated reservation/release interface, report that exact platform limitation to the Owner and keep only provider-dependent operations refused. Do not silently waive R5 or claim U2 closure if the accepted U2 contract requires that proof.

## 7. Priority 4 — Complete R3 with enforceable, source-bound finite limits

### 7.1 Review the 839 allocation sites

The current scanner is an inventory aid, not an automatic reviewer. It explicitly does not exhaustively capture all implicit JavaScript/V8, backing-store, libc, SQLite, kernel-object, page-table, stack, or indirect allocator activity.

Create a source-bound disposition for every discovered allocation site:

- fixed finite bound with derivation and enforcing code;
- routed through a bounded allocator/pool with an enforceable byte/object limit;
- unreachable under the admitted profile, with a production guard proving that it cannot execute;
- unsupported and refused before the first effect.

No site may remain unclassified on an admitted execution route. A source hash alone is identity evidence, not a finite resource bound.

### 7.2 Complete all 25 terms across all eight phases

For each term/phase, derive and enforce:

- maximum payload bytes;
- maximum metadata bytes;
- maximum instances;
- maximum concurrent actors/TIDs;
- maximum retainers and FD/OFD/mapping references;
- lifetime/overlap behavior;
- allocator overhead and safety margin;
- phase transition and cleanup/recovery charge;
- source hash and exact enforcing allocation boundary.

Use a conservative overlap model. If two phases may overlap and disjointness is not proven, sum them. Include child/worker multiplicity, temporary copies, buffers, Node/V8 memory, SQLite allocations, kernel objects, stacks, page tables, and COW amplification where applicable.

A finite policy must be derived from enforced ceilings, not from observed test peaks or average usage.

### 7.3 Defense-in-depth ceilings

Where supported by the actual runtime, use cgroup v2 and process limits as hard outer enforcement controls, including memory, task/PID, and file-descriptor ceilings, plus Node/V8 and SQLite-specific caps. Bind those controls to the authenticated launch profile and prove they are active for every admitted actor.

These controls are defense-in-depth, not a substitute for the per-term accounting model. In particular, Linux documents that `memory.max` is a hard limit but usage may temporarily exceed it, and `pids.max` bounds task creation. Do not present either alone as proof of pre-allocation reservation or exact whole-engine accounting.

Unknown terms must result in refusal of the affected route, or a deliberately restricted profile whose complete admitted surface is bounded.

## 8. Priority 5 — Complete Runtime, loader, actor, Mapping, and COW coverage

### 8.1 Actor and descriptor lineage

The five-slot controlled launcher and removal of fd80 executable injection are valid progress for the root launch path. They do not close Owner, Broker, and Worker lifecycle coverage.

Implement a single reviewed actor-launch contract for every admitted Owner/Broker/Worker spawn. Bind parent receipt, child identity, clone/fork/clone3 ABI and outputs, exec identity, inherited descriptors, descriptor generations, OFD origins, and exit/reap evidence. Unknown fork/clone paths must refuse before execution.

Prove all inherited descriptors, including initial inherited OFDs, rather than only SCM_RIGHTS transfers created after tracing begins. Keep unsupported transport and concurrent endpoint cases refused until fully supported.

### 8.2 Loader authority

The frozen-Node hook fixture is not production loader authority. Implement a trusted, non-caller-controlled manifest chain for the interpreter, Node executable, native addon, preloads, Workers, and every loaded DSO. Bind canonical paths, file identities, hashes, ELF build IDs where available, load bias, and actual mapped objects to the launch receipt.

Prove that hooks cannot be replaced or bypassed by application code, environment mutation, alternate loader paths, dynamic loading, or Worker startup. The native DSO mapping and Worker preload path must be independently covered. Otherwise refuse the corresponding execution mode before exec/worker creation.

### 8.3 Kernel mapping identity mismatch

Do not waive the current device mismatch and do not accept inode equality alone. The observed file is `0:122` while the VMA is `0:114`, despite the same inode number.

Investigate the exact mapping object using the pinned FD, `/proc/<pid>/map_files/<start>-<end>` where permitted, `statx` including mount ID, device and inode, the mapping's kernel-reported identity, and any overlay/union filesystem layer relationship. Establish a direct object/layer proof that explains the mismatch. If exact identity cannot be established, keep that mapping/exec route refused.

Linux `PROCMAP_QUERY` reports backing device and inode. OverlayFS can expose layer-dependent device/inode behavior, but this is only a diagnostic possibility—not proof that this specific mismatch is safe. Do not normalize the values or remove the device check.

### 8.4 COW

Separate these proof domains:

- anonymous/process-memory fork COW;
- file-backed private mapping COW;
- provider remote-block/disk COW and snapshot amplification.

The A40.1/A40.2 self-process `userfaultfd` attempt returned EPERM. Do not repeat the same UFFD test unless the capability/security context changes and the change is explicitly authorized.

Either obtain an approved kernel capability and implement an independent tracer + UFFD write-protect observation path with full page/mapping coverage, or keep all profiles requiring unproved COW refused. `PAGEMAP_SCAN`/`PAGE_IS_WRITTEN` alone is not proof of COW; the Linux documentation ties written-page observation to the UFFD write-protect async feature sequence. Provider disk COW requires separate provider evidence regardless of local memory-COW observations.

## 9. Implementation order

Work in this order, making source changes before broad qualification:

1. Fix the bootstrap-journal versus Scratch-namespace capability split and call the production namespace bind.
2. Wire real pre-provisioning, metadata reservation, and correct identity binding.
3. Integrate all ten R5 categories at every production creation/copy/recovery/cleanup callsite, with Guardian-side canonical site validation.
4. Establish provider contract/receipt support or keep provider-dependent routes explicitly refused.
5. Finish R3 site disposition and derive the finite whole-engine envelope from enforceable bounds.
6. Complete actor/descriptor/loader/Mapping/COW authority for every admitted runtime profile; refuse unsupported profiles before effects.
7. Only after source stabilizes, execute the mandatory integrated U2 acceptance once.
8. Close U2 only if every binding source, resource, lifecycle, provider, and acceptance requirement is proven. Then and only then activate U3.

Do not start U3 implementation during this wave. U4 remains unactivated until U3 closes.

## 10. Evidence required at delivery

Deliver source, not a plan-only document:

- exact baseline and final source identities;
- complete source diff and changed-file list;
- production callsite map for all ten R5 categories;
- source-bound dispositions for all 839 allocation sites;
- fully populated R3 term/phase matrix with numeric finite limits or explicit refused-route disposition;
- local reservation and journal receipts tied to actual namespace identities;
- real provider contract, trust material provenance, and authenticated reserve/release evidence—or a clear statement that provider-dependent paths remain refused;
- actor/descriptor/loader/Worker/mapping/COW evidence for each admitted profile;
- targeted check receipts for genuinely changed code;
- one final mandatory U2 acceptance receipt after source stabilization;
- protected inventory verification and explicit statement of all actions not taken.

Also disclose the auxiliary A40.2 inventory rerun that failed with `EEXIST` because its output path already existed. It does not invalidate the separate 17-command successful qualification receipt. Do not rerun the batch to erase or replace the historical receipt; use a unique output location in future runs.

## 11. Required gate reporting

Until all evidence above is complete, retain:

- U1 = CLOSED
- U2 = OPEN
- U3 = NOT_ACTIVATED
- U4 = NOT_ACTIVATED
- applicationAdmission = CLOSED
- nativeMaterialization = REFUSED
- capacityStatus = NOT_RESERVED
- accounting.complete = false

Do not report a partial route, fixture, source helper, successful build, or targeted regression as unit closure.

**Start implementing the production source paths now. Do not return another plan-only report.**
