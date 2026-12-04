# RAHAL P2.12 — A40.7 Single Owner Master Directive

**Single active execution instruction. Production implementation first. Strict U2 → U3 → U4 sequence. No plan-only checkpoints. No fabricated closure.**

## 0. Owner direction

This directive consolidates and supersedes the earlier A40.4, A40.5, and A40.6 execution prompts. Do not execute those historical prompts as separate jobs. Use the latest A40.5 source/evidence package as the current implementation baseline, the P2.12 LOCKSTEP v1.0 document as the governing unit contract, and the Owner Decision Register as the authority for accepted semantics.

The requested campaign is continuous, but it is not parallel:

`U1 CLOSED → U2 implementation → U2 final acceptance → U2 UNIT CLOSED → U3 implementation → U3 final acceptance → U3 UNIT CLOSED → U4 implementation → U4 final acceptance → P2.12 final closure`.

Do not ask the Owner for another prompt between units. This is pre-authorization to continue automatically after a predecessor is genuinely UNIT CLOSED. It is not permission to skip or weaken a gate.

Do not stop at another report-only checkpoint while source-level work with a valid path remains unfinished. Continue implementation in coherent groups. Do not spend the campaign repeating unchanged historical test batches. Run the mandatory acceptance for each unit once, only after that unit's source is complete and stable.

## 1. Source of truth and terminology collision — resolve before coding

There are two naming layers in the retained materials. Do not mix them.

### 1.1 P2.12 LOCKSTEP U2 requirements

The canonical P2.12 LOCKSTEP v1.0 document names its original U2 work as:

- `LOCKSTEP-U2-R3`: build and verify the physical Guard Catalog. It must not be `null` or silently empty. Each guard must bind name, table, timing, INSERT/UPDATE/DELETE events, WHEN condition, SQL body, approved definition hash, protected invariant, and retain/replace/drop decision with a reason.
- `LOCKSTEP-U2-R4`: Safe Scratch Inspector. Use a trusted inspection lease, pinned file identities, a coherent SQLite-native backup, exact connection profile and SQLite limits before materialization, row/size preflight before `.all()` or equivalent full materialization, bounded `V2PhysicalObservation`, exact catalog comparison, cleanup, and proof that the original source stayed unchanged.
- `LOCKSTEP-U2-R5`: physical catalog and Inspector acceptance. Verify nine tables, 46 explicit indexes, eight PK autoindexes, 39 foreign-key relationships and their actual timing; guard presence/absence/extra/altered definitions; V1 and incompatible-file immutability; WAL/Scratch consistency; size/row boundaries; effective connection-profile readback; and cleanup on success and failure.

### 1.2 A40.x resource and runtime workstreams

Later A40.x implementation reports also use the labels `R3` and `R5` for different resource-proof work:

- `RESOURCE-U2-R3`: finite whole-engine memory/resource envelope, all allocation sites, lifetime/overlap accounting and preventive admission.
- `RESOURCE-U2-R5`: local and external storage reservation/release across the ten categories.

Keep these labels qualified exactly as above in code comments, reports, matrices and prompts. Do not confuse `LOCKSTEP-U2-R3 Guard Catalog` with `RESOURCE-U2-R3 memory accounting`, or `LOCKSTEP-U2-R5 catalog acceptance` with `RESOURCE-U2-R5 storage reservation`.

## 2. Current baseline to reconcile — do not restore over the live workspace

The latest A40.5 report states:

- Branch: `chore/dev-workspace-auth-hardening`.
- Preserved HEAD: `493375679a32d2786b49e4634e012e9235d9fe33`.
- Source set: 281 files.
- A40.5 changes: 17 changed/new files, including 12 production-source files.
- A40.5 changed-path verification: 15 commands reported successful.
- A40.5 `/dev/userfaultfd` attempt: `ENOENT`; the device path was absent in that run.
- A40.5 Guardian VFS: wrapper source exists, but private Guardian authority transport is not installed, so protected access remains refused.
- U2 remains OPEN; U3/U4 remain NOT ACTIVATED; no final integrated U2 acceptance was claimed.

The previous A40.6 review records source identity `626d00f27706564125be2d0eb722f58cac78a76a0f360e0acce12d1d2ec94ddb` for its 281-file A40.5 baseline. Treat this as the archived baseline identity, not permission to restore an old tree.

At task start, record the actual live branch, HEAD, parent chain, working tree, source identity, ignored/untracked files and tool/runtime identities. If the workspace is a legitimate descendant of the above HEAD, preserve it. If its source identity differs, reconcile the exact delta without resetting, overwriting, or rebuilding from an old ZIP. Preserve all 4,256 protected-file checks, 113 Health pins, 8,293 historical files, and retained A40.3 evidence as reported, but recompute their actual current values rather than copying old totals blindly.

## 3. Global constraints

Preserve all accepted P2.12 contracts, H1–H20, D8/D9A, Sequence A/B, the approved schema/catalog, U1 closure, Health V9, Health V2, Task #8, Phase 1/2 and all historical evidence.

Do not:

- commit, push, merge, rebase, amend, cherry-pick, reset, revert, clean, change remotes, rewrite Git history/refs/branch/HEAD, or promote to Main;
- deploy, migrate, restart the API/workflows, change Replit configuration, package manifests, lockfiles, dependencies, secrets, environment, cgroups, mounts, seccomp, Yama, LSM or host policy;
- use sudo, privilege escalation, kernel patching, or prohibited credentials;
- access live application/Health databases or live R2, or activate production application writes;
- fabricate provider endpoints, signing keys, receipts, local metadata authority, capacity, memory bounds, COW proof, mapping identity, actor lineage or cleanup/release evidence;
- treat a helper, mock, structural fixture, compilation, or refusal-only behavior as production integration or UNIT CLOSED;
- weaken assertions or change required scenarios to make qualification green.

Keep these runtime gates unchanged until exact approved evidence authorizes a transition:

`applicationAdmission=CLOSED`

`nativeMaterialization=REFUSED`

`capacityStatus=NOT_RESERVED`

`accounting.complete=false`

## 4. U2 — finish the complete U2 contract before activation of U3

### 4.1 LOCKSTEP-U2-R3 — physical Guard Catalog

Reconcile the physical catalog from the approved SQL/schema source, not only TypeScript declarations. `V2_EXPECTED_PHYSICAL_CATALOG.guards` must be a complete expected catalog, never `null` or an empty placeholder used to bypass comparison.

For each guard, bind exact name, table, timing, event set, WHEN expression, SQL body, definition hash, invariant, and approved disposition (`retain`, `replace`, or `drop`) with provenance. If a guard is unnecessary, prove that from the accepted contract and other enforced constraints.

The catalog verifier must detect missing, extra, modified, wrong-table, wrong-event, and wrong-timing guards. Do not install U3 operational enforcement during U2; preserve the accepted U2 phase boundary, including zero U3 operational triggers where required by the retained phase decision.

### 4.2 LOCKSTEP-U2-R4 — Safe Scratch Inspector

Complete the actual retained Owner/Inspector workflow:

1. Acquire the trusted Inspection Lease so the source cannot be written or replaced during the inspection window.
2. Pin and verify source identity, file descriptors, parent/root identity, inode/device/mount identity, symlink and replacement resistance.
3. Create a consistent Scratch copy through the exact approved SQLite engine and native backup mechanism.
4. Verify page count, database size, WAL/SHM state and Scratch identity before query materialization.
5. Open the Scratch copy only. Never grant the Inspector write access to the original database.
6. Apply the approved SQLite connection profile and read back the effective values on the actual connection.
7. Apply exact SQLite limits before queries or value materialization.
8. Preflight row counts, maximum row/cell/value sizes and aggregate bytes before `.all()` or any full materialization.
9. Refuse before allocation/materialization if any bound is exceeded or unknown.
10. Materialize only after successful preflight and produce the complete `V2PhysicalObservation`.
11. Compare the result with the complete approved physical catalog.
12. Close every statement/connection and perform bounded Scratch cleanup.
13. Verify the original database and its protected evidence remain byte-identical.

Do not replace pre-allocation bounds with iterator streaming, post-allocation memory measurements, or an after-the-fact check.

### 4.3 LOCKSTEP-U2-R5 — physical catalog/Inspector acceptance

Verify the exact nine tables, column order, generated columns, CHECK constraints, 46 explicit indexes, eight PK autoindexes, all 39 FK relationships and actual deferrability/timing. Test missing/extra/altered/wrong-event/wrong-timing guards. Test V1 and incompatible files without changing one byte. Test WAL and coherent Scratch, row/size boundaries, effective connection profile, and cleanup on both success and failure.

The full U2 acceptance must distinguish U2 catalog/Inspector checks from U3 enforcement checks. Do not count U3 G1–G10 as installed U2 work.

### 4.4 RESOURCE-U2-R3 — actual finite memory/resource policy

The latest A40.x inventory reports 839 historical allocation sites and 860 current sites, with 25 terms × 8 phases = 200 matrix rows and zero accepted finite dispositions. Reconcile the historical/current difference; do not discard removed sites or newly discovered sites.

For every site, bind exact source path/function/hash, allocator class, owner actor, allocation and release calls, maximum payload, metadata/allocator overhead, maximum live instances, actor/TID multiplicity, FD/OFD/VMA retainers, lifetime, overlap, crash retention, recovery behavior and the exact preventive enforcement point.

Use only source-proven dispositions:

- `FINITE_ADMITTED`: exact finite maximum and preventive enforcement before allocation;
- `STRUCTURALLY_UNREACHABLE`: complete call-graph proof plus a production guard that blocks every entry;
- `REFUSED_BEFORE_EFFECT`: a real gate rejects before allocation/open/write/other side effect;
- `UNKNOWN`: proof incomplete; blocks closure.

A list of rejected site labels is not semantic review. A policy that rejects every useful Owner/Inspector operation is not a useful production profile. Implement at least one real, bounded Owner/Inspector workflow with fixed/streamed buffers, bounded rows and payloads, strict actor counts, and the canonical R39 reservation issuer.

Build a maximum-live formula over all eight phases. Include Node/V8 heap, strings/Buffers and external backing stores, native allocations, SQLite parser/VDBE/pager/page cache/column values/mappings, libc/allocator metadata, threads/stacks, process state, descriptor/OFD/VMA graph, Worker data, trace buffers, journal/registry, temporary files, and quarantined/recovery obligations. Count phase overlap conservatively unless a source-enforced barrier proves phases disjoint. Never use averages or observed peaks as maximum bounds.

Inspect cgroup v2 read-only. Use only an existing delegated subtree if it is already authorized and covers the complete actor tree before workload allocation. `memory.max` is a hard safety limit with documented conditions under which usage may temporarily exceed it; it is not by itself predictive pre-allocation accounting. Do not create or move cgroups or change host policy.

### 4.5 RESOURCE-U2-R5 — local and external storage reservation

Complete the ten categories independently:

1. MAIN
2. WAL
3. SHM
4. SQLiteTemp
5. WorkerFiles
6. Scratch
7. Registry
8. CleanupJournal
9. RecoveryMetadata
10. Other

For each category, identify actual production create/open/grow/write/copy/sync/rename/unlink/recovery/release callers. Bind category, canonical site/slot, source hash, actor, owner epoch, namespace/generation, reservation ID, byte cap, metadata cap, inode cap, directory-entry cap, concurrent object count, lifetime and release authority. Validate inside Guardian before the first side effect.

Do not rely on the Owner's later FD/path validation alone. Do not use one static leaf or Scratch scope for Bootstrap, Source, Registry, Journal or Recovery objects. Use Guardian-generated bounded slot IDs for dynamic/internal objects and distinct pinned capabilities for Bootstrap/Source/Scratch.

The existing local slot/retention pool is not proof of metadata/inode reservation merely because it retains file descriptors. A positive local authority must inspect real pinned directories/mounts, exact preallocated object slots/extents, inode and entry counts, durable journal state and release conditions. Implement and wire native `R403LocalAuthority.reserve` and `.verify` only where the filesystem exposes a real authority. Do not sign unsupported claims locally.

Keep two separate proof domains:

**Local/guest:** real file/object slots, bytes/extents, metadata/inodes/entries, filesystem/mount identity, journal capacity, sync/durability, all-reference cleanup and physical local release.

**External provider:** authenticated workspace/volume identity, provider reservation/lease, bytes/metadata/object quotas, COW/snapshot/replication amplification, renewal/idempotency, crash recovery, signed provider receipt and authenticated release/reclaim receipt.

A local `fallocate`, static pool, cgroup, VFS, `statx`, or guest-generated journal row does not prove external remote-volume reservation. The A40.5 support request remains an Owner-side action unless the Agent obtains an actual supported submit capability. Do not claim it was submitted. Continue all independent local source implementation while the provider contract is pending. If provider proof is mandatory and unavailable, keep the dependent part of U2 open.

### 4.6 U2 Runtime / Mapping / Loader / COW

Complete the real production Owner/Guardian/Worker/Tracer/Broker/Inspector actor graph, not only clean fixtures. Observe actors before relevant execution. Bind initial inherited descriptor/OFD origins, fork/clone/clone3/exec outputs, descriptor generations/transfers, process/thread identity, FD-to-OFD-to-VMA causal edges, mmap/mremap/mprotect/pkey_mprotect/madvise/munmap, actor exit/reap and lost-observer transitions.

Complete interpreter, Node, preloads, Worker preloads, native addons and DSO authority. A Node module hook alone is not a security boundary. Bind trusted manifest bytes and actual mapped image/ELF identity to the process/actor graph. Refuse unsupported loaders before execution.

Preserve the recorded file/VMA device mismatch `0:122` versus `0:114`. Do not normalize device numbers or accept inode/path/hash equality alone. Inspect `/proc/<pid>/mountinfo`, `statx` mount IDs, pinned FD identity, OverlayFS upper/lower configuration and actual mmap/exec causality. OverlayFS is a diagnostic possibility, not a waiver.

A40.5 reported `/dev/userfaultfd` `ENOENT`. Do not repeat that open while the device is absent. A40.6 proposes one distinct attempt using `userfaultfd(UFFD_USER_MODE_ONLY | O_CLOEXEC | O_NONBLOCK)`. This route can trap user-space page faults only; it does not provide kernel-originated fault coverage. Attempt it once in the existing bounded capability path, negotiate exact API features/ioctls, and correlate exact ranges/events with the pre-established actor graph. Use only the proven subset. Do not claim full anonymous fork-COW, kernel COW, inherited child-mm, file-backed mapping COW or external disk COW unless each is separately proven.

### 4.7 U2 VFS and SHM integration defects identified in the A40.5 source review

Verify these against the current live source before editing; preserve any later correction already present:

- `catalogReaderA28.node.c` was reported to call `r405_vfs_register405(NULL)`, marking the VFS registered without the private Guardian host. Later non-NULL installation then returns `SQLITE_MISUSE`. Install the authenticated native Guardian host before registering the VFS. No JavaScript setter, caller Boolean or unauthenticated ACK may install it.
- A40.5's VFS wrapper was reported to refuse access because private Guardian transport remained uninstalled. Complete the same-DSO one-use capability handshake or the accepted same-engine fallback, and prove actual target connections use the registered VFS.
- `xShmMap` was reported to use MAIN grant fields after changing the category to SHM; `xShmLock` and `xShmUnmap` also used MAIN identity; a single SHM ticket could be overwritten. Use an independent Guardian-issued SHM grant, exact SHM category/path, monotonically growing extent, cross-connection/process reference counts, and release only after all references close.
- Integrate WAL `xShmMap`, `xShmLock`, `xShmBarrier`, and `xShmUnmap` semantics. `xShmBarrier` is a memory barrier, not persistent-storage sync.
- The canonical site resolver was reported to require a fixed leaf/single scope, while dynamic/internal categories require bounded Guardian-generated slot IDs and separate Bootstrap/Source/Scratch capabilities. The blanket `category >= 4` refusal may be removed only after each category's authority and lifecycle are implemented.

Use the exact SQLite engine bundled in approved Node v26.13.0. Do not link a second SQLite copy or use undocumented Node/V8 internals. Register/select the VFS before opening the actual Owner database. `Database.loadExtension()` loads into the Database connection on which it is invoked; it does not retroactively switch a database's VFS after opening. If a bootstrap connection is used only for process-local VFS registration, it must not carry app data or serve as the authority connection; prove it shares the exact SQLite DSO instance and open the real file-backed Owner database only after registration. If this violates an accepted contract, do not use it; keep the affected route refused.

### 4.8 U2 final acceptance and closure

After all U2 source work is complete and stable, run the mandatory U2 acceptance once against the exact final source/runtime/kernel/filesystem/provider capability. It must cover:

- complete physical schema/guard catalog and all 39 FK relations/timing;
- real Safe Scratch Inspector and same-engine coherent backup;
- bounds before row/value materialization and effective SQLite profile readback;
- original source/V1 immutability;
- all R3 resource terms/sites for the admitted Owner/Inspector profile;
- all ten R5 categories and separate local/provider evidence;
- actual Owner/Guardian/Worker/Tracer/Broker actor and descriptor/mapping/loader/COW graph;
- journal, cleanup, ambiguous close, quarantine and recovery;
- all mandatory positive and negative routes, no hidden skips;
- protected-file preservation and exact source/runtime receipt binding.

Only this acceptance may close U2. A build, 15 scoped commands, a helper, an inventory, or blanket refusal cannot close U2. If a required provider or kernel authority is still UNKNOWN/UNAVAILABLE, U2 remains OPEN. Continue every independent source task before reporting that blocker.

## 5. U3 — activate only after genuine U2 UNIT CLOSED

Use the approved Owner Decision Register and retained U3 specifications. Do not invent or replace G1–G10 semantics.

Implement the same-connection native Core authority bridge on the exact approved Node-bundled SQLite engine. The approved SQLite extension entry point must receive the actual `sqlite3 *db` for the target connection and bind the native authority to that exact connection. Use the approved DSO-global handshake only if it is proven; otherwise use the accepted direct extension fallback. No guessed Node/V8 internals, second SQLite engine, alternate DB handle or caller-provided authority Boolean.

Bind the native trusted host callbacks:

- `validate_and_load`: load the exact canonical operation plan from authoritative Core/Owner/lease/transaction state;
- `verify_post_state`: verify exact post-state on that same connection and transaction before COMMIT;
- `quarantine`: durably retain ambiguous transaction/resource/recovery obligations.

Reconcile all proposed guards against the Owner Decision Register. Implement the approved physical G1–G10 catalog and actual SQL enforcement. Prevent direct SQL INSERT/UPDATE/DELETE, unapproved DDL, ATTACH, unsafe PRAGMA, SAVEPOINT, alternate loaders, secondary pools and other bypass paths. Use transaction-bound one-use authorization, exact operation plan, statement order, expected row counts, before/after images, FK and catalog enforcement, immutable history and actual application loaders.

Complete the accepted entity relationships among Access, Writer, Invocation, Journal, Permit, Record, Custody, Scope, Session, Stream and Ride where specified. Complete supported `Prepare → Ride → Publish`, D8 enforcement, replay/duplicate-publish semantics, accounting and supported Close paths only.

Keep D9A, Sequence Policy A/B and unresolved Close options out of execution until the Owner Decision Register explicitly authorizes their semantics. Do not invent behavior to make the schedule appear complete.

For every supported operation, qualify the successful application path, direct SQL bypass denial, malformed/conflicting input refusal, rollback at meaningful write boundaries, two independent connections plus an independent observer, replay/no duplicate effect, and deferred FK at actual COMMIT. The SQLite authorizer is a prepare-time filter, not a substitute for row/transaction authority. Do not re-enter SQLite from commit hooks; perform post-state queries before COMMIT.

Run mandatory U3 acceptance once after source stabilization. Close only when every supported app/database route is enforced, all bypasses fail, accounting is complete, same-connection native authority is proven, and receipts bind the final source/runtime identity. Then and only then activate U4.

## 6. U4 — activate only after genuine U3 UNIT CLOSED

U4 is native/file-backed qualification, not a rerun of Pure/fixture tests. Use exact approved runtime and SQLite identities, including Node v26.13.0, SQLite 3.54.0 and the approved SQLite Source ID recorded in the Owner evidence.

Use real disposable SQLite files, two independent Owner processes/contexts, independent connections, and an independent observer. Exercise actual production authority/Core/Repository/Guardian code. Do not use `:memory:` as a substitute for any required file-backed scenario.

Cover:

- concurrent same-identity writers, identical/conflicting duplicate operations and one-winner/one-refusal behavior;
- locking, busy handling, isolation, transaction ordering, BEGIN/COMMIT/ROLLBACK and actual deferred/immediate FK timing;
- replay after success and ambiguous outcomes;
- concurrent inspection/backup while lifecycle operations are active;
- MAIN/WAL/SHM/temp/journal/recovery objects and actual VFS/pool identities;
- ambiguous COMMIT, process stop, reopen, recovery and no lost/duplicated evidence;
- Owner/Guardian/Worker/Tracer/Broker loss and recovery;
- ENOSPC, EDQUOT, EIO, short/partial/zero writes, fdatasync/fsync/directory-sync failures, close ambiguity, unlink failure, WAL/SHM growth, stale sidecars, interrupted cleanup and quarantine;
- exact source and fixture hashes before/after, final rows, DB integrity, WAL/SHM and all-reference resource release.

Use isolated disposable fixtures only. A process kill is not proof of power-loss behavior. Record the actual fault model. Run U4 mandatory acceptance once after implementation stabilizes. Close only when all mandatory scenarios pass and bind the exact final source/runtime/environment identity.

## 7. Final P2.12 closure

P2.12 closes only when U1, U2, U3 and U4 are each `UNIT CLOSED`; every mandatory runner receipt binds the final tested source/runtime/environment; no required test is unexecuted or skipped; protected files and Health V9/V2/Task #8 are unchanged; the approved schema is unchanged; there is no unresolved required accounting obligation, unsupported active mutation path, unverified cleanup authority or ambiguous result; and no Main integration, commit, push, merge, deployment or migration occurred.

Report these separately: `SOURCE COMPLETE`, `BUILD VERIFIED`, `TEST VERIFIED`, `UNIT CLOSED`. Never conflate them.

The official P2.12 completion percentage is based on units genuinely closed, not lines/files or estimated code volume. With U1 closed and U2 still open, official completion remains 25%. U2 closure advances to 50%, U3 to 75%, and U4/final closure to 100%.

## 8. Upstream research and engineering references

Use official source/docs as bounded engineering references. Pin exact commit IDs, verify licenses, record hashes and attribution before adapting any code. Do not copy floating `main`/`master` blindly or add broad frameworks as production dependencies.

- Linux userfaultfd semantics and the distinction between user-mode-only faults and kernel faults: `https://www.kernel.org/doc/html/latest/admin-guide/mm/userfaultfd.html`.
- Linux userfaultfd implementation and selftests: `https://github.com/torvalds/linux/tree/master/tools/testing/selftests/mm` and `https://github.com/torvalds/linux/blob/master/mm/userfaultfd.c`.
- Linux cgroup v2: `https://docs.kernel.org/admin-guide/cgroup-v2.html`.
- OverlayFS identity behavior: `https://docs.kernel.org/filesystems/overlayfs.html`.
- SQLite VFS object: `https://www.sqlite.org/c3ref/vfs.html`.
- SQLite IO methods, including WAL shared-memory methods: `https://www.sqlite.org/c3ref/io_methods.html`.
- Node SQLite extension loading API: `https://nodejs.org/api/sqlite.html`.
- Replit sandbox architecture article: `https://frontier.replit.com/sandbox-engine-microvms-part-1/`.

Replit's published architecture describes remote block storage and copy-on-write disk behavior. It does not itself provide proof of a customer/Agent-accessible authenticated reservation/release API. Do not infer that one exists or does not exist without the actual platform contract. Submit the existing platform question through the Owner's authenticated Replit Support route; record it as NOT SUBMITTED until the Owner actually submits it.

## 9. One delivery, no prompt chain

Deliver one consolidated source/evidence package at each genuine unit transition, preserving the earlier receipts:

- exact baseline and final source identities, branch/HEAD/parent chain and working-tree state;
- complete diffs and changed-file list;
- source-to-requirement-to-receipt crosswalk;
- final schema/guard catalog and physical observation;
- R3 site-by-site disposition and finite maximum-live formula;
- R5 ten-category production caller map, local pool proof and provider status;
- actor/FD/OFD/loader/DSO/VMA/COW graph;
- exact Node/SQLite/compiler/kernel/mount/cgroup identities;
- raw build/test outputs, exit codes, skipped/failed cases and prior failures retained;
- protected inventory comparison;
- one final acceptance receipt for each unit only after that unit's source is stable.

Do not stop with a blocker-only report while independent source work remains. If an external contract/capability is the only remaining blocker, finish all independent local implementation, submit/prepare the exact support request as authorized, preserve the specific UNKNOWN/UNAVAILABLE evidence, and state exactly what external response is needed. Never fabricate it.

## 10. Start

Start from the live A40.5 descendant. Do not send or execute the historical A40.4/A40.5/A40.6 prompts separately. This A40.7 document is the single active Owner instruction. Continue U2 implementation now. Do not activate U3 until U2 is genuinely UNIT CLOSED. Do not activate U4 until U3 is genuinely UNIT CLOSED. Do not ask for a new prompt between units.
