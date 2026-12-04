# RAHAL P2.12 — A36 Master Sequential Execution & Closure Directive

**Owner directive · Source implementation first · Sequential U2 → U3 → U4 · No scope dilution**

**Target:** Replit implementation agent  
**Baseline evidence:** A35 complete source-and-evidence package  
**Current state:** U1 CLOSED · U2 OPEN · U3 NOT ACTIVATED · U4 NOT ACTIVATED  
**Execution rule:** Build continuously, solve blockers, and proceed automatically only when the preceding unit has genuinely reached UNIT CLOSED.

---

## 0. Owner authority and purpose

This is one master execution directive for the remaining P2.12 work. It authorizes substantial source implementation across the approved workstream, in the fixed order:

`U2 → U3 → U4`

Do not return another plan and stop. Do not ask the Owner to repeat an existing decision. Do not treat a Replit recommendation, agent suggestion, compiler workaround, environment limitation, or attractive test result as an Owner decision.

The Owner is the decision authority. Replit's reports are evidence to inspect. The implementation agent must make engineering decisions within the frozen P2.12 contract, select the smallest sound implementation, and continue independent work when one lane is blocked.

The goal is fast, complete implementation without weakening motorcycle-data identity, evidence provenance, SQL enforcement, storage integrity, resource admission, or the fail-closed boundaries.

### 0.1 What may be deferred

The Owner wants the large integrated acceptance suite run after the source implementation for a unit is stable. Follow that workflow by building in bounded increments, running only the necessary changed-source compile/type/parse/regression checks during implementation, and avoiding unchanged broad suites.

However, a unit may not advance from SOURCE COMPLETE to TEST VERIFIED or UNIT CLOSED without its mandatory acceptance evidence. Therefore:

- Finish the U2 source implementation first, then run the mandatory U2 acceptance suite and close U2 before beginning U3 implementation.
- Finish the U3 source implementation, then run its mandatory enforcement suite and close U3 before beginning U4 qualification.
- U4 is itself native/file-backed qualification. It cannot be declared closed without actually running its required scenarios.
- After all units close, run the final cross-unit regression/evidence reconciliation against one final source identity.

Do not start U3 source work while U2 is OPEN. Do not start U4 while U3 is OPEN. A one-prompt workflow does not override LOCKSTEP.

### 0.2 Completion labels are distinct

Use only these labels and do not conflate them:

1. `SOURCE COMPLETE` — all authorized implementation files for that unit are implemented and source-reviewed.
2. `BUILD VERIFIED` — exact affected sources compile/typecheck/link under the declared toolchain, with source and build hashes bound.
3. `TEST VERIFIED` — all mandatory unit tests and scenario receipts pass on the declared runtime/source identity, with no mandatory skips.
4. `UNIT CLOSED` — the Owner's unit closure conditions are satisfied and every condition is bound to evidence.

A compiled binary, a source assertion, a mocked policy test, a manifest, a generated matrix, or a successful isolated subtest is not proof that an entire unit is closed.

---

### 0.3 Final SQLite API and qualification-runtime security boundary

The final Owner-approved Frozen Specification pins the qualification target to Node.js v26.13.0/Linux x64 and SQLite 3.54.0. The approved public `node:sqlite` names are `Database` and `Statement`. `DatabaseSync` and `StatementSync` are deprecated aliases beginning in Node v26.11.0. Use `Database` and `Statement` in new implementation and qualification code. If an older LOCKSTEP note or historical file uses the deprecated names, preserve it as historical text but do not let it override the final Owner-approved runtime amendment.

Node.js v26.13.1 was released on 11 November 2026 as a security release and updates its bundled SQLite to 3.54.1. Preserve v26.13.0/SQLite 3.54.0 as the frozen qualification baseline for this P2.12 sequence. Do not silently substitute v26.13.1 or SQLite 3.54.1. This qualification pin is not a production-runtime security approval. Record the security delta as a separate Owner decision and plan a separately approved runtime update/requalification before production selection. Do not deploy v26.13.0 merely because it is the pinned qualification runtime.

### 0.4 Deadline execution rule

Use parallel implementation lanes inside the currently active unit where dependencies are independent. Reuse existing build/evidence receipts only when all source, header, runtime, environment and artifact bindings still match. Avoid repeating unchanged broad suites merely to report activity. Prioritize high-leverage integration and remove duplicate diagnostic work. The deadline changes execution efficiency, not correctness criteria. It does not authorize cross-unit implementation that violates LOCKSTEP, skipped mandatory acceptance, or conversion of UNKNOWN/REFUSED into PASS.

## 1. Current A35 baseline — preserve and extend, do not restart

The supplied A35 package records:

- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `1ded02c89945ea1431decef20cf2bf5e7e061970`
- Parent: `d443f9bdea3b012bf9f64b0f771ef391ea49a60a`
- Full diff base: `d443f9bdea3b012bf9f64b0f771ef391ea49a60a`
- A34 starting source identity: `6a5cec4a8f6ca6fee6cef3a07dc58184c3b920445eca038d22c67e6b7c2d8a5c`
- A35 final source identity: `1739915822f53bedfb7229b2d5987b9de5a4f93698d13a5a46c3118dea2d5539`
- Source entries: `196`
- A35 package contains the complete source snapshot, all changed-file payloads, `complete-source.diff`, `a35-only.diff`, the source crosswalk, build receipts, R3/R4/R5/catalog/copy matrices, raw outputs, historical preservation evidence, and external-runner preparation artifacts.

A35 reported affected-source `BUILD VERIFIED`, not U2 closure. It reported 113/113 protected Health hashes unchanged and 878/878 historical evidence files unchanged. The implementation remains uncommitted. The package reported the two independently built ZIPs byte-identical and all packaged source/payload hashes verified.

### 1.1 Mandatory live-baseline procedure

Before modifying anything:

1. Read the current branch, HEAD, parent ancestry, working-tree status, staged status, and current source-set identity from the live workspace.
2. Recompute the source identity from actual source bytes. Do not trust only the prior receipt.
3. Confirm whether the live workspace still contains A35 HEAD or a legitimate descendant. If HEAD has advanced, preserve the newer state and build a parent/identity crosswalk. Never reset to A35.
4. Reconcile the A35 196-entry manifest and every historical receipt with the current files. Retain old receipts unchanged.
5. Recompute protected-file hashes before any implementation. At minimum preserve Health V9, Health V2, Task #8, Phase 1, Phase 2, accepted schema/source, D8 decisions, D9A decisions, Sequence A/B decisions, and all previously protected modules.
6. Do not re-run unchanged prior work merely to generate fresh numbers. Re-run only when the relevant source, runtime, environment, or receipt binding has changed.

If the current source identity differs, this is not an automatic failure. Reconcile the exact changed paths and continue from the real current baseline. Never rewrite history to make a receipt fit.

### 1.2 A35 facts that must remain visible

A35 has made real source progress, but the following are still unresolved:

- `mappingClassification = UNKNOWN`.
- The `map_files` `O_PATH|O_CLOEXEC` open returned `EPERM`. A separate readlink returned the expected path, but readlink is display evidence only.
- The Replit host reported Linux `6.18.64`. The evidence did not bind the running custom kernel image to the upstream source tree or establish whether a relevant backport is present.
- Expected physical catalog counts are 9 tables, 46 explicit indexes, 8 primary-key autoindexes, and 39 foreign keys. Actual observed counts remain `null`; the physical same-engine fixture was not opened.
- R3 has 184 maximum-live phase rows, but global counts, dynamic maxima, allocator overhead, and complete peak overlap remain unknown. Unknowns are `null`, not zero.
- R4 has 15 actor/image roles, but actual pre-exec lineage, backing, FD/OFD transfer, immutable backing, private COW/relocation, and all actor lifetimes are not qualified.
- R5 has 10 physical obligation terms, but filesystem quota, CoW, directory/registry metadata, overlapping unreleased capacity, and complete preventive reservation remain unknown.
- A35 copy instrumentation covers the selected paths it explicitly lists. The reachable-copy matrix marks alternative vector/kernel-copy/mapping paths as refused or not qualified. Actual Owner/Guardian actor execution and full lifecycle qualification remain deferred.
- The physical catalog, real Owner/Guardian lifecycle, external VM readiness, and integrated acceptance suite were not run.

Keep these conditions open until the exact evidence closes them. Do not turn an unknown into a pass because the new source code compiles.

---

## 2. Immutable project boundaries

Preserve the accepted RAHAL/P2.12 principles and all prior Owner decisions.

### 2.1 Protected scope

Do not modify:

- Health V9 or Health V2, including their protected runtime and source files.
- Health Task #8.
- Phase 1 and Phase 2 accepted source, schemas, contracts, tests, and evidence.
- Existing accepted P2.12 contracts and schemas, including the nine-table V2 catalog, 46 explicit indexes, eight PK autoindexes, 39 foreign keys and their accepted timing, logical image layouts 42/47/22, schema object limit 64, and the approved Node/SQLite runtime identity.
- D8 and D9A decisions, Sequence Policy A/B decisions, historical 28 proposal classifications, and the established Close-scope decisions.
- The existing unconditional `requireA22MemoryAdmission` refusal and every existing fail-closed admission gate unless the exact owning unit's accepted criteria are fully satisfied.

### 2.2 Prohibited actions

Do not:

- Commit, push, merge, rebase, amend, cherry-pick, reset, revert, clean, force checkout, alter remotes, or rewrite Git history.
- Change Main or promote this branch to Main.
- Run migrations, deploy, restart/reconfigure the API, start application write paths, open any live/application/Health database, access credentials/secrets, or alter environment-wide package/runtime configuration.
- Install production triggers or enable application writes during U2.
- Open, copy, inspect, checkpoint, or mutate a real user/application database as a test fixture.
- Use a second or separately linked SQLite engine as a shortcut to the approved Node built-in SQLite connection.
- Use an arbitrary JavaScript boolean, user-supplied snapshot, HMAC-only shortcut, SQL token, caller assertion, mocked callback, or fabricated descriptor as authority.
- Disable seccomp, Yama, ptrace restrictions, namespace controls, sandbox protections, or use privilege escalation/CAP_SYS_PTRACE to manufacture a local pass.
- Set `capacityStatus=RESERVED`, `accounting.complete=true`, `runtimeClosureComplete=true`, or application admission open unless the complete relevant proof exists.
- Weaken, delete, skip, rename, downgrade, or alter accepted tests/assertions merely to obtain a passing run.

### 2.3 Allowed work

You are authorized to modify the P2.12 persistence implementation and its private native components where required by the current unit and accepted contract. You may add isolated test fixtures, private native qualification tools, source-derived matrices, and evidence tooling. Keep changes inside the relevant P2.12 boundary and preserve all prior receipts.

For every new changed file, state why it belongs to the current unit. Do not add broad dependencies or run arbitrary package lifecycle scripts. Inspect build dependencies and run only the exact reviewed native build commands needed by the affected code.

---

## 3. Engineering execution protocol

Operate as the implementation engineer. Build, compile, correct, and advance. Do not return a proposal-only report.

For each defect or blocker:

1. Identify the exact unit and acceptance requirement it blocks.
2. Reproduce the smallest observable failure without touching a live database.
3. Classify it as production-code defect, test-harness defect, runtime/environment restriction, missing accepted contract, or evidence-binding defect.
4. Inspect the real source and the relevant upstream/official reference. Do not infer from a log summary alone.
5. Choose the smallest contract-preserving fix or an equivalent proof mechanism.
6. Identify the exact allowed files and make the source change.
7. Compile/typecheck/parse the affected code and run only the focused regression needed for this implementation increment.
8. Recompute changed-file hashes and source identity. Re-run affected receipts after any source change.
9. Preserve the raw command, exit code, stdout/stderr, compiler warnings, environment fingerprint, dependency hashes, source hashes, and generated artifact hashes.
10. Continue other independent lanes if this lane is blocked.

Do not stop because one host capability is unavailable. Move that lane to a supported isolated VM path while continuing independent source work. Do not claim that an external VM was run unless its actual execution receipt exists.

### 3.1 Evidence binding rules

Every qualification receipt must bind, at minimum:

- Current source-set identity and exact changed source hashes.
- Runtime executable path and SHA-256, `process.version`, architecture, Node ABI/N-API, SQLite version, SQLite source ID, and compile options.
- Actual loaded dynamic-library paths and identities where relevant.
- Compiler/toolchain versions and every input header/library hash for native builds.
- Exact command, working directory, environment allowlist, exit code, raw output hashes, and selected/passed/failed/skipped/cancelled counts.
- Kernel/VM image, filesystem/mount identity, relevant security settings, process IDs/TIDs and event receipts for native tracing.
- Fixture identity and source immutability results for file-backed SQLite cases.

Do not copy a receipt to a new source identity. Reuse an old receipt only when its complete source and runtime binding proves it still applies. Old receipts remain immutable historical evidence.

---

# PART I — U2: COMPLETE IMPLEMENTATION AND CLOSE

## 4. U2 objective

U2 is the schema/catalog and safe-inspection preparation unit. It must establish an exact, complete, bounded, source-preserving inspection of the approved SQLite V2 image, with actual owner/guardian/resource/runtime conditions proven. U2 is not complete merely because the schema declarations or test fixtures exist.

Do not install U3 operational guards in U2.

### 4.1 U2 catalog phase is explicitly pre-enforcement

The current source has `U2_CATALOG_PHASE28` with:

- phase `U2_PRE_ENFORCEMENT_CATALOG`;
- `physicalTriggers: []` at this phase;
- the 28 historical proposals retained as proposals;
- `enforced: false`;
- schema limit 64.

The current `U3_SPECIFICATION_PHASE28` remains `enforced: false` with unresolved T/O values. `requireU3Enforced28()` still refuses.

Preserve this phase distinction. U2 requires a complete, non-null, canonical description of the expected V2 catalog and an explicit phase classification. U2 must not install 27/28 proposed U3 operations as triggers. A20 fail-closed fallback is not the final U3 operational catalog. Do not relabel an empty U2 physical trigger inventory as proof that U3 guards are complete.

## 5. U2 Workstream A — resolve R4 runtime and mapping evidence

### 5.1 Current diagnosis

The A35 environment shows a device mismatch between the file `statx` result and `/proc` mapping display. The `map_files` `readlink` resolves to the expected path, but `openat(..., O_PATH|O_CLOEXEC)` returns `EPERM`. The running custom kernel is not source-bound to the upstream kernel tree. Therefore classification stays `UNKNOWN`.

Do not make either of these unsupported claims:

- “This is definitely a harmless OverlayFS display issue.”
- “This proves a different or malicious backing file.”

OverlayFS can legitimately expose different `st_dev`/inode behavior for non-directory objects depending on upper/lower layers and xino mode, but that documentation describes possible behavior, not the exact live Replit kernel, mount configuration, or mapping in this receipt. Bind the actual `/proc/self/mountinfo`, file mount ID, kernel image/build identity, and mapping event before classifying it.

### 5.2 Preferred engineering solution: causal descriptor-to-VMA proof

Do not let the lack of `map_files` read permission become the only possible way to establish mapping identity. First check the accepted A33 mapping contract. It requires causal evidence connecting the exact file descriptor used by the mapping to the resulting VMA while all possible actors that can race the descriptor or address space remain controlled.

Implement and prove the following causal witness if it satisfies the exact accepted contract:

1. Start tracing before the approved Node Owner process executes. Do not attach after application/runtime code has already begun if that leaves an unobserved window.
2. Capture every relevant task/TID and maintain explicit `mm_struct`-equivalence and fdtable-equivalence generations. Include threads and children created through fork, vfork, clone, and clone3. Track `CLONE_VM` and `CLONE_FILES` relationships separately.
3. Stop/control every task that can mutate the relevant fdtable or address space before attempting to pin/resolve a mapping descriptor. A stopped tracee alone is insufficient if another untraced task shares its fdtable or mmspace.
4. Record syscall entry and successful syscall exit as a matched event pair with TID, syscall number, arguments, result, epoch, and monotonic ordering. Missing entry/exit pairs invalidate the affected closure; do not synthesize them from a later `/proc` snapshot.
5. At `mmap` entry, pin the exact descriptor from the controlled target with the approved descriptor mechanism (for example `pidfd_getfd` where permissions allow), and immediately record `fstat` plus `statx` including valid `stx_mask`, inode, device major/minor, mount ID/unique mount ID where supported, mode, size, links, and timestamps. Preserve the pinned descriptor until the mapping proof is complete.
6. Prove that no task sharing the fdtable can replace or close that descriptor between entry and kernel consumption. Use explicit fdtable identity/generation tracking and `kcmp(KCMP_FILES)` or another supported proof where applicable. If this cannot be proven, refuse that mapping.
7. On successful `mmap` exit, bind the returned address/range and requested protection/flags to the pinned file identity, the exact syscall event, the same mmspace generation, and the current fdtable generation. Verify the VMA snapshot and preserve the association across every later mapping event.
8. Handle `mremap` move/resize/fixed replacement, `munmap`, `mprotect`, `pkey_mprotect`, `MAP_FIXED`, `MAP_FIXED_NOREPLACE`, splits, merges, protection transitions, process exec, and address-space replacement. A VMA range alone is not a backing identity.
9. Track MAP_PRIVATE copy-on-write. Distinguish clean shared backing from private-dirty/COW pages and account for relocation/loader writes. A read-only initial mapping does not prove later immutable backing if mprotect or another alias can write.
10. Track descriptor creation/duplication/close/transfer paths: open/openat/openat2, close/close_range, dup/dup2/dup3, fcntl duplication, SCM_RIGHTS, pidfd_getfd, inherited descriptors, and every descriptor-producing operation used by the exact runtime.
11. Preserve map_files `readlink`/`open` attempts as supplemental evidence. EPERM is a recorded permission failure, not a pass and not evidence of a different library. If `map_files` cannot be opened, the causal descriptor witness may substitute only if it is formally shown to prove the same accepted identity invariant. Otherwise keep `UNKNOWN`.
12. Compare the mapping's device/inode display to descriptor identity, but do not use a path string or path+inode alone as a sufficient causal witness.

This route is more useful than repeatedly retrying `map_files` with different privileges. It must be implemented with actual syscall tracing, not synthetic event injection.

### 5.3 Trace environment and external VM

The Replit container has previously denied ptrace with `EPERM`. Do not disable seccomp/Yama or escalate permissions. Run a capability preflight that records:

- kernel release/build, boot ID, architecture and available matching kernel source/image identity;
- `Seccomp`, filter count, `CapEff`, user and PID namespaces, Yama `ptrace_scope`, current tracer state, `no_new_privs`, and exact errno for each permitted self-owned probe;
- PTRACE_SEIZE/PTRACE_INTERRUPT and syscall-stop capability on an owned disposable child;
- `pidfd_open`, `pidfd_getfd`, `kcmp`, `statx` field mask/mount ID, `/proc/<pid>/fdinfo`, and `map_files` read/open permission;
- whether the runner is a full VM or container and its actual filesystem/mount topology.

If the current host cannot supply the required controls, continue code work and use the prepared external Linux VM runner. Use a standard full VM such as a standard `ubuntu-24.04` VM runner only after preflight. Do not use a container-classified `ubuntu-slim` runner as a substitute. Do not assume a VM permits ptrace until the preflight succeeds.

The external receipt must identify the VM image, kernel, filesystem, mount options, source identity, runtime identity, PIDs/TIDs, commands, events and exit codes. Never relabel external evidence as Replit-host evidence.

### 5.4 R4 full runtime closure

Build the executed-image ledger from actual executed mappings and loaded modules, not merely `ldd`, `DT_NEEDED`, file names, or a static allowlist. Include:

- Node executable and interpreter;
- libc, libatomic, libstdc++, libgcc_s and all dynamic dependencies;
- N-API modules and native extension DSOs;
- Owner, Guardian, tracer, broker, Worker, supervisor, helper, diagnostics and recovery executables/libraries;
- source-loaded JS/TS modules relevant to execution;
- late-loaded libraries and helper binaries;
- every private-COW/relocation/lifetime transition relevant to immutable backing.

Preserve `runtimeClosureComplete=false` and the unconditional refusal until actual executed-image and causal mapping closure are complete. Do not substitute an old race-prone observer.

## 6. U2 Workstream B — actual Owner/Guardian copy lifecycle

A35 adds valuable code, but the actual actor lifecycle is still deferred. The reachable-copy inventory has 12 stages and marks every one `realActorQualification=DEFERRED`. Treat those as the next source/integration target.

### 6.1 Preserve existing progress

Keep the A35 implementation unless a source review finds a concrete defect:

- durable scratch root/file registration;
- explicit allocation intent/completion with retained errno;
- `write`, `pwrite`, and `pwrite64` selected interception;
- refusal before side effects for selected Scratch FDs on unsupported vector/kernel-copy/writable-mmap/direct-allocation routes;
- partial-write accounting that advances only by actual bytes written;
- data `fdatasync` and directory `fsync` before the new `COPY_VERIFIED` event;
- ABI-v1 no-loss refusal/quarantine and no rewrite/conversion;
- typed close uncertainty, quarantine, recovery and physical-release state.

Do not treat ABI-v2 copy progress as a disk reservation. Old ABI-v2 records are not retroactive proof that the newer data+directory sync calls occurred.

### 6.2 Complete the full supported call graph

For every `captureBytes` and inspection write/copy path, prove the actual Node → Node SyncCall → libuv → syscall path for the pinned Node build. The A35 evidence identifies a single-buffer explicit-position `writeSync` path as `pwrite`/`pwrite64`, while offset `-1` uses sequential `write`; use the exact extracted approved Node/libuv source, not generic assumptions about every libuv call.

For each reachable stage, implement or explicitly refuse before effects:

- mkdirat/openat root creation and parent identity;
- O_CREAT|O_EXCL file creation and registration;
- posix_fallocate/posix_fallocate64 intent, result and allocated-range evidence;
- MAIN/WAL/SHM source pinning and read boundaries;
- write/pwrite/pwrite64 short-write/EINTR/error/partial progress;
- sequential write handshake and open-file-description identity;
- writev/pwritev/pwritev2/pwritev64v2;
- copy_file_range/sendfile/splice and other kernel copy routes;
- writable mmap/mmap64, later mprotect/pkey_mprotect and direct fallocate;
- fdatasync/fsync failure, close uncertainty, interruption and process death;
- registry temp creation, fsync, no-replace publication, unlink/rmdir and parent-directory fsync;
- quarantine and recovery after Owner, Guardian, Worker, tracer, broker or controller loss.

If the retained production path never calls an alternative syscall, prove that from the real source call graph and keep an explicit refusal on selected Scratch FDs. Do not silently let an alternate route bypass the copy protocol.

### 6.3 Actual state machine and release

The registry must preserve durable intent before an operation can create an object or consume capacity, retain partial state on every failure, and only mark completion after exact bytes, digest, object identity, sync and directory persistence checks succeed.

Do not release resource obligations until all required conditions are proven:

- the exact registered object identity is known;
- all Owner/Worker/SQLite statements/database handles are closed;
- all relevant processes are reaped or otherwise proven not to hold descriptors/mappings;
- the Guardian is the sole authorized cleanup owner;
- unlink/rmdir was performed against the registered identity, not a pathname guess;
- the object is physically absent;
- the containing directory has been synced;
- the durable registry/recovery journal records the completed release.

When ownership, close, identity, sync or unlink is uncertain, preserve the obligation and quarantine. Never convert an ambiguous state to success or release.

### 6.4 Real file-backed lifecycle scenarios for the U2 closure batch

Use disposable Scratch fixtures only. Cover at least:

- MAIN only;
- MAIN+WAL;
- MAIN+WAL+SHM;
- missing WAL and missing SHM variants according to the frozen contract;
- failure before copy, during each copy, after partial copy, after registration, after data sync, after directory sync, before first unlink, after first unlink and before final directory removal;
- ENOSPC at each relevant allocation/write/copy stage;
- interrupted `fdatasync`, `fsync`, `close`, unlink, registry update and recovery;
- Owner loss, Guardian loss, Worker loss, tracer loss and broker/controller loss;
- SQLite statement close, database close, checkpoint/sidecar behavior, and verified source immutability;
- ABI-v1 refusal without mutation and ABI-v2 recovery with exact identity evidence.

The previous isolated 22/22 cleanup controller and A35 13 focused source cases do not close this integrated lifecycle.

## 7. U2 Workstream C — R3 whole-engine memory admission

Complete the source-derived `maximumLive` model:

`maximumLive = max_over_execution_phases(sum_of_all_simultaneously_live_allocation_obligations)`

A35's 184-row matrix is a useful inventory, not a completed memory budget. It contains unknown maxima and does not prove all actors/resources are bounded.

For every term, record:

- exact source file/function and allocation site;
- capacity origin (accepted schema, runtime API, fixed array, actual bounded input, or external environment);
- maximum instance count;
- payload bytes and allocator/object/header overhead;
- lifetime start and end;
- which actors/terms overlap and the source proof for exclusivity;
- copy/serialization/decoded representations that coexist;
- release condition and actual enforcement point.

Cover Owner, early Guardian, tracer, all traced tasks, Worker, broker/recovery, Node/V8 heap, native heap and allocator metadata, external Buffers/ArrayBuffers, SQLite parser/VDBE/pager/page cache/mappings, MAIN/WAL/SHM, schema/catalog objects, row and cell representations, projection/comparator copies, copy buffers, serialization, registry/receipt/journal/recovery, diagnostics and process termination.

Rules:

- Unknown values stay `null`, never `0`.
- If mutual exclusion/lifetime release is not proved, assume coexistence.
- `sizeof()` for a static C struct proves only that structure's payload, not whole-process capacity.
- Average RSS or post-allocation measurement is not preventive admission.
- `RLIMIT_AS`, cgroup `memory.max`, and runtime limits are not substitutes for a complete preventive resource reservation.
- A caller completion flag cannot declare accounting complete.
- All limits must be enforced before the allocation/read/decode path they govern.

The A35 report itself says the native receiver does not yet prove arbitrary streaming row/cell contents before the initial fixed wire allocation. Resolve the order of operations: enforce raw wire cap before buffer allocation, then row/cell bounds before UTF-8 decode/row materialization, and never claim a content-specific pre-allocation guarantee that the protocol has not implemented.

Keep memory admission refused until all mandatory maxima, overheads, instances, overlaps and prevention points are derived and enforced.

## 8. U2 Workstream D — R5 whole-engine disk admission

Complete the ten-term physical obligation model:

`requiredDisk = MAIN + WAL + SHM + SQLiteTemp + WorkerFiles + Scratch + Registry + CleanupJournal + RecoveryMetadata + OtherBoundedArtifacts`

For each term, record size bound, maximum instances, block rounding, filesystem allocation unit, quota, CoW/reflink/overlay semantics, directory/inode metadata, lifetime overlap, retention after Owner/Worker/Guardian loss, and physical release proof.

The actual Scratch parent volume must be identified and qualified. A35 only inspected `/tmp` metadata; it did not open the Scratch/SQLite fixture. Its filesystem matrix shows `/tmp` tmpfs and `/` overlay. Do not assume Scratch inherits either without pinning the actual target path/mount.

Preserve `posix_fallocate` and allocated-block checks, but do not call them whole-engine reservation. `posix_fallocate` guarantees subsequent writes in the specified allocated range will not fail solely for lack of disk space; it says nothing about unaccounted files, unrelated allocation sources, quotas, directory metadata, CoW overhead, or simultaneous other obligations.

Implement and prove:

- reservation before first materialization/copy operation;
- real filesystem-specific reservation semantics;
- correct rounded allocation and allocated-block accounting;
- partial copy registered before cleanup can target it;
- ENOSPC cannot be confused with success;
- interruption preserves outstanding obligations;
- quarantine when ownership or cleanup is ambiguous;
- no premature release;
- recovery after interruption and actual physical release proof.

Test ENOSPC on a safe isolated bounded filesystem/quota, never by filling the project filesystem. If exact filesystem capacity guarantees cannot be established, keep `capacityStatus=NOT_RESERVED` and refuse materialization.

## 9. U2 Workstream E — complete physical catalog and Safe Scratch Inspector

### 9.1 Canonical expected catalog

Build a deterministic machine-readable manifest from the frozen source/SQL declaration. It must include exact:

- nine table names and ordering;
- columns and order, declared types, nullability, collations, defaults, primary keys, STRICT/WITHOUT ROWID where applicable;
- generated/hidden columns and their expressions;
- CHECK constraints and named/unnamed constraint text;
- 46 explicit indexes and exact SQL, uniqueness, partial predicates, expressions, collation and order;
- eight PK autoindexes, correctly distinguished from explicit indexes;
- 39 foreign keys, including target columns, ON UPDATE/DELETE actions, MATCH, and deferrability/initial timing;
- physical trigger inventory for the current phase;
- exact logical image layouts 42/47/22 and schema object limit 64.

Do not make a count-only manifest. Compare exact names, SQL, expressions, column positions, actions, timing and physical definitions. Use canonical SQL/token comparison and preserve a digest per object plus a digest of the whole catalog.

### 9.2 Same-engine physical observation

Open only the authorized disposable file-backed qualification fixture using the approved Node built-in `node:sqlite` and SQLite 3.54.0. Do not open any project/application/Health database.

Use the following as complementary evidence, not as a single source of truth:

- `sqlite_schema` exact SQL/object inventory;
- `PRAGMA table_xinfo` for normal, generated and hidden columns;
- `PRAGMA index_list` and `PRAGMA index_xinfo` for explicit/implicit/auxiliary index details;
- `PRAGMA foreign_key_list` plus exact CREATE TABLE SQL parsing for deferrability and initial timing;
- `PRAGMA foreign_key_check` for FK violations;
- `PRAGMA integrity_check` for physical/schema/index consistency;
- actual transaction experiments at COMMIT for deferred-FK behavior.

Do not claim `foreign_key_list` alone proves deferrability; it does not expose all timing semantics. Do not claim `integrity_check` checks FK violations; `foreign_key_check` is a separate check. PRAGMA outputs must be read back and compared; unknown/typo pragmas may be silently ignored by SQLite.

### 9.3 Safe Scratch Inspector

Complete the trusted, bounded inspection path using the exact accepted API/contract. The original LOCKSTEP design selected SQLite's own backup mechanism to produce a coherent Scratch snapshot, then inspect the Scratch file only.

Implement:

1. Trusted Inspection Lease that fences source mutation during copy/inspection.
2. Exact source file identity pinning with no symlink/path replacement.
3. MAIN/WAL/SHM handling consistent with SQLite's actual backup/close/checkpoint behavior.
4. A coherent same-engine backup/snapshot, using the Node built-in SQLite backup interface or accepted native SQLite Online Backup API; do not replace it with pathname `cp` of a live DB.
5. Page-count and size observations before full materialization.
6. The exact approved SQLite connection profile and effective readback of all required limits before queries.
7. Source-derived row/cell/wire limits applied before decoding, unbounded arrays, `all()`, or equivalent materialization.
8. Bounded statement iteration only after all preflight bounds are established. An iterator is not itself proof of pre-allocation size bounds.
9. Exact `V2PhysicalObservation` and catalog comparison, with any unknown represented explicitly.
10. Statement/database closure, Guardian cleanup, registry/recovery state, and Scratch physical release.
11. Before/after source identities proving the original MAIN/WAL/SHM inputs were not modified, checkpointed, truncated, deleted or replaced unexpectedly.

The SQLite Online Backup API creates a coherent snapshot of the source database at the backup point; source read locks are only held while reading. Use the actual accepted Node/runtime API and prove the A35 version. Do not claim file-backed lifecycle qualification from `:memory:` tests.

### 9.4 U2 catalog tests

Once U2 source is stable, the mandatory U2 catalog/inspector acceptance suite must include:

- all nine tables and exact column order;
- generated/hidden columns and expressions;
- all CHECK constraints;
- all 46 explicit indexes and eight autoindexes;
- all 39 FKs, their actions and actual timing;
- expected U2-phase trigger inventory and exact guard catalog phase;
- missing, altered, unexpected, wrong-table, wrong-event and wrong-timing trigger/guard cases;
- V1 compatibility and incompatible-source refusal without modifying bytes;
- MAIN-only, MAIN+WAL, MAIN+WAL+SHM and missing-sidecar cases;
- profile settings and effective limits;
- row/cell/wire limits and limit-plus-one refusal;
- source immutability and all cleanup/recovery paths.

## 10. U2 final acceptance and closure gate

U2 may become `UNIT CLOSED` only when every relevant requirement in this section passes on one final U2 source identity and the accepted runtime identity.

Required U2 closure conditions:

1. Exact frozen physical catalog complete and actually observed from a same-engine file-backed fixture.
2. U2 catalog phase and future U3 operational catalog are distinct and non-unknown. No U3 operational trigger installed in U2.
3. Safe Scratch Inspector operates through the actual retained Owner path, with bounded preflight, MAIN/WAL/SHM consistency and original-source immutability.
4. Actual Owner/Guardian/Worker/Tracer lifecycle, failure, copy, ENOSPC, quarantine, interruption, close, unlink and recovery paths qualified.
5. Native runtime/descriptor/mapping/backing identity closure qualified, including relevant actors and private COW/relocation; external VM evidence used where needed.
6. R3 whole-engine preventive maximum-live memory bound and enforcement complete.
7. R5 whole-engine physical disk reservation, filesystem semantics, ENOSPC and release complete.
8. V1 and incompatible source fixtures remain byte-for-byte unchanged after refusals.
9. All mandatory positive, negative, boundary, concurrency, interruption and recovery tests pass. No mandatory skips.
10. Every test/build/evidence receipt binds the exact final U2 source identity and runtime/environment identity.
11. Protected files remain unchanged and no prohibited action occurred.

Then record `U2=SOURCE COMPLETE`, `U2=TEST VERIFIED`, and `U2=UNIT CLOSED` separately. Only then proceed automatically to U3.

---

# PART II — U3: INDEPENDENT SQL ENFORCEMENT AND AUTHORITATIVE LOADERS

## 11. U3 activation precondition

Do not activate U3 until U2 is genuinely `UNIT CLOSED` with a final source-bound acceptance receipt. When that condition is satisfied, continue this directive automatically; do not request another planning cycle.

U3 is operational enforcement, not just a proposed trigger catalog or a TypeScript mutation compiler.

### 11.1 Resolve the final operational Guard Catalog before installing triggers

The current A35 source explicitly distinguishes:

- U2 pre-enforcement catalog: zero physical U3 operational triggers at the U2 phase;
- A20 fail-closed fallback: a denial-only compatibility/failure mechanism, not the final operational guard set;
- U3 operational guard specification: proposal data with `enforced=false` and unresolved T/O values;
- U3 enforced phase: not currently issued.

The A35 resource-catalog matrix reports a 27-definition U3 proposal inventory, with missing acceptance details and deferred topics. Do not install triggers merely to match the proposal count. Before installation, reconcile every proposed definition against the frozen accepted Owner decisions and mark each as retain, replace, drop, or deferred with a reason. Complete the exact final T/O/catalog parameters and SQL bodies only where the semantics are approved.

Do not invent semantics for D9A, Sequence Policy A/B, deferred Close options, or any unsupported event schedule. Preserve typed refusal before the first SQL mutation where semantics or evidence are missing.

The final guard catalog must bind each trigger/guard to:

- stable guard ID/name;
- exact table and operation;
- BEFORE/AFTER timing;
- INSERT/UPDATE/DELETE events;
- exact WHEN predicate and body SQL;
- expected ordering and interactions;
- invariant enforced and accepted decision reference;
- exact DDL hash;
- retain/replace/drop/defer decision and proof;
- success and refusal behavior;
- direct-SQL bypass regression case.

### 11.2 Complete the native SQLite authority path without unsafe Node internals

A35's existing source contains a valuable native foundation:

- `authorityA28.node.c` is a SQLite loadable extension using `SQLITE_INNOCUOUS` for `rahal_v2_authorize_row`, a per-connection owner context, a native authorizer, commit/rollback hooks and explicit prepare/finish phases.
- `qualificationA28.node.test.ts` already sketches loading the extension into the Node built-in SQLite connection and verifies that DDL/fake SQL calls refuse without a trusted host.
- Node `node:sqlite` exposes `Database.loadExtension()` when `allowExtension:true` is supplied at construction, and can disable extension loading with `enableLoadExtension(false)`.
- `rahal28_bind_trusted_host()` currently has no caller in the source.
- `connectionHostA29.node.c` has an N-API object-identity host, but its `prepare()` deliberately returns `TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED`; it explicitly does not unwrap Node's private SQLite handle.
- `privateConnectionA29.node.ts` still refuses to open the Store connection and disables DML/COMMIT admission.

Therefore the missing work is not “add a JavaScript function” or “turn on extension loading.” It is a secure, per-connection bridge from the actual approved Core Access/Writer/Recovery authority into the native SQLite authority state.

#### Required implementation investigation and decision

1. Inspect the full `authorityA28.node.c`, `connectionHostA29.node.c`, `privateConnectionA29.node.ts`, `qualificationA28.node.test.ts`, `inspectionFocused.node.ts`, `inspectionWorker.node.ts`, and actual Node v26.13.0 SQLite source.
2. Preserve the same-engine requirement. The extension must receive the exact `sqlite3*` from the Node connection that performs the protected transaction. Do not link or load another SQLite engine.
3. Do not use guessed V8 offsets, private Node symbols, `Database` object layout assumptions, hidden exports, raw pointer extraction, or second SQLite handles.
4. Prefer the existing `node:sqlite` extension-loading path only inside a private trusted connection bootstrap. Validate the extension file by exact SHA-256, read-only ownership/mode, canonical path, descriptor identity and no-symlink checks. Use a fixed entry point. Verify `sqlite3_libversion_number()` and `sqlite3_sourceid()` from inside the extension against the approved 3.54.0 source ID.
5. If `allowExtension:true` is required to load the approved module, scope it to the private bootstrap connection factory only. Load the exact extension, verify its function/authorizer/commit/rollback setup, immediately call `enableLoadExtension(false)`, set `PRAGMA trusted_schema=OFF`, keep defensive mode enabled, and prove no subsequent extension loads or SQL `load_extension()` calls are possible. All ordinary/open/read-only connections must default to extension loading disabled.
6. Treat a native extension as executable native code, not harmless SQL configuration. Only a build-produced, source-bound, read-only artifact with a verified hash may be loaded. Never load a database/user-provided extension path.
7. Implement the missing `Rahal28TrustedHost` callbacks in trusted native code or a formally proven private native bridge. The host must independently derive/validate the actual current persisted state, capability, scope, session, stream, ride, original writer epoch, permit/record custody, invocation/journal head, resource reservation and final catalog. It must verify exact post-state and quarantine ambiguous commit outcomes.
8. The host binding must be connection-specific and non-replayable. It must not be a process-global “authorized” boolean. It must not accept a JavaScript boolean, caller snapshot, user-supplied SQL token, arbitrary `External`, JSON projection, or `WeakMap` planning snapshot as proof.
9. The native `rahal28_bind_trusted_host()` path may be completed only if the actual Core issuer can be connected without creating a public grant endpoint. Prove the connection binding cannot be swapped across two open DB handles, threads, processes or transactions.
10. Reuse the A29 N-API wrapper only for properties it actually proves (exact wrapper object identity, exact statement wrapper identity, private transaction sequencing). Do not overstate this as identity of the hidden `sqlite3*` connection.
11. If a safe same-connection trusted-host bridge cannot be implemented within the accepted contract, leave the U3 authority gate closed and return the precise unresolved native boundary. Do not ship a JS-only function or second SQLite engine as a substitute.

#### Required native authority behavior

Complete and source-review the whole state machine:

- connection creation and destruction;
- private owner context registration;
- trusted host binding;
- begin operation and independently load a bounded plan;
- validate actual access/writer/recovery capability and writer epoch;
- bind exact ordered transitions and before/after images;
- statement entry/prepare/seal/bind/execute/consume;
- exact SQL authorizer allow-list on every protected connection;
- append Journal and apply the approved Ledger projection with the correct physical guard mechanism;
- prove post-state before COMMIT;
- enforce commit/rollback hook behavior;
- handle commit result, timeout, process death, rollback, ambiguous outcome and quarantine;
- expire one-use capability and all transaction-local state after every terminal path.

No caller-supplied SQL may directly create or mutate accepted P2.12 rows outside the private operation path. DDL, ATTACH, unsafe PRAGMA, savepoints, unapproved functions and unsupported operations must be denied before mutation.

### 11.3 Complete authoritative loaders and operation plans

A35 source shows `OPERATION_SUPPORT28` has 15 schedules, 14 typed unsupported schedules, and one ordinary-failure lane that is still disabled. `operationBoundaryA29` still reports missing final physical guard catalog, trusted Core issuer, complete all-dimension accounting, original evidence binding and complete resource-effect plan.

Complete only accepted supported schedules:

- actual repository-scoped loaders for Access, Writer, Invocation, Journal, Permit, Record, Custody, Scope, Session, Stream and Ride;
- exact original writer epoch and current transaction binding;
- exact invocation/journal event identity and duplicate/replay reconciliation;
- exact relational plan and complete before/after images;
- resource and accounting plan that is complete before first SQL mutation;
- private operation issuance only from the actual Core operation path;
- explicit unsupported refusal for every unimplemented/unclear schedule.

Do not change an unsupported schedule to supported because a compiler can produce SQL. Do not enable any path whose final physical guard, issuer, row identity, resource proof, or accounting is unresolved.

### 11.4 U3 enforcement scope

Implement the accepted G1–G10 set as actual SQL enforcement. For each approved invariant:

- physical guard installed on the exact table/events/timing;
- exact `WHEN` behavior and old/new row image comparisons;
- operation/Journal/Permit/Record/Invocation relationship enforced;
- direct SQL bypass refused;
- missing/altered/duplicate/unexpected guard causes typed refusal;
- every connection is opened through the private authority path with enforcement installed before the first statement;
- no secondary pool, test helper, administrative path, or alternate DB handle bypasses the authority.

Implement the accepted transaction sequences, including Prepare → Ride → Publish, D8 enforcement, exact replay/duplicate publish behavior, accounting and supported Close paths. Maintain separate typed refusals for D9A, Sequence Policy A/B, deferred Close choices and unsupported events until the Owner-approved semantics exist.

### 11.5 U3 tests and closure

Once U3 source is stable, the mandatory suite must cover:

- every supported operation through the actual application/Repository path;
- direct SQL INSERT/UPDATE/DELETE/DDL/ATTACH/unsafe PRAGMA attempts rejected;
- missing, altered, extra, wrong-order and wrong-timing guards rejected;
- incomplete/mismatched Access, Writer, epoch, Invocation, Journal, Permit, Record or Custody refused;
- replay with exact event identity is read-only; conflicting duplicate never overwrites;
- rollback at every meaningful write boundary;
- transaction-local one-use capability cannot be reused or substituted;
- deferred FK behavior tested at actual COMMIT, not inferred from `foreign_key_list`;
- two independent SQLite connections and a separate observer for lock/concurrency outcomes;
- accounting and resource reservation exactness, with no missing dimension;
- close, ambiguous commit, restart and quarantine behavior;
- no changes to Health/Task #8/protected phases.

Close U3 only when every accepted supported path is operationally enforced in SQL and through the application, every direct bypass is denied, accounting is complete, and no required schedule or guard remains unresolved.

---

# PART III — U4: NATIVE FILE-BACKED QUALIFICATION

## 12. U4 activation precondition

Start U4 only after U3 is genuinely UNIT CLOSED. U4 is not a collection of unit tests around stubs. It proves the accepted implementation on real disposable SQLite files, real processes/connections and the pinned runtime.

### 12.1 Runtime identity

Use only the approved private qualification runtime:

- Node.js `v26.13.0`, Linux x64;
- executable SHA-256 `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`;
- canonical GCC 12.2 `libatomic.so.1` SHA-256 `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`;
- SQLite `3.54.0` and Source ID `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.

Reverify both Node and libatomic identities before and after each native qualification batch. Keep `LD_LIBRARY_PATH` command-scoped. Do not upgrade Node or SQLite inside this qualification without a separate Owner decision and full requalification.

### 12.2 Native/file-backed test runner

Build a source-bound runner that can execute in a supported full Linux VM when Replit's container lacks required ptrace/filesystem capabilities. The runner must preflight capabilities before running the suite and refuse if the source hash, runtime, compiler, filesystem, ptrace/descriptor access, or fixture identity is wrong.

Run only in an isolated disposable workspace/filesystem. Create real SQLite files with MAIN/WAL/SHM where specified. Use two independent processes/connections for concurrency. Preserve all source files and never use any live application database.

### 12.3 U4 scenario matrix

At minimum, exercise:

- Two independent owners/connections writing concurrently to the same canonical identity.
- Reader/writer contention and observed blocking behavior with an independent observer.
- Exact duplicate request/replay vs conflicting duplicate; no duplicate durable evidence or overwrite.
- Prepare, write, Journal, publish, acknowledgement and accounting transaction boundaries.
- Every controlled crash/interruption boundary before, during and after COMMIT.
- Ambiguous COMMIT response, process termination, reopen and authoritative recovery.
- Owner/Guardian/Worker/tracer/broker loss and recovery.
- MAIN/WAL/SHM states and missing-sidecar controls.
- ENOSPC, partial write, short write, sync errors, close errors, cleanup interruption, quarantine and recovery.
- Source and fixture hash before/after, physical registry state, MAIN/WAL/SHM state and exact final row/evidence image.
- The accepted V2 schema/catalog, physical guard catalog, FK deferrability and actual COMMIT behavior.
- Runtime backing/FD/mapping closure in the same VM that runs the real scenario.

Do not use `:memory:` as proof of file-backed crash, WAL, sync, rename, fsync, ENOSPC, recovery or multi-process locking semantics. In-memory cases may only be auxiliary API/logic checks.

### 12.4 U4 closure

U4 may close only when:

- the exact native runner operates end-to-end on the approved runtime;
- all required file-backed and multi-process scenarios pass;
- concurrency and independent-observer evidence is complete;
- COMMIT ambiguity and crash/recovery outcomes are proven, with no duplicate or lost evidence;
- MAIN/WAL/SHM, cleanup and resource-release evidence is complete;
- no mandatory tests are skipped;
- all receipts bind the final U4 source identity and runtime/environment identity;
- all protected files remain unchanged.

---

## 13. P2.12 final closure gate

P2.12 may be reported CLOSED only when all are true:

1. U1 = UNIT CLOSED.
2. U2 = UNIT CLOSED.
3. U3 = UNIT CLOSED.
4. U4 = UNIT CLOSED.
5. All mandatory runner receipts bind the exact final source-set hash and exact runtime identity.
6. No mandatory test was skipped, weakened, deleted or replaced with a non-equivalent test.
7. Every physical catalog, runtime, mapping, resource, ownership, accounting, file-backed and concurrency condition is evidenced.
8. All protected Health V9/V2, Task #8 and Phase 1/2 files match their accepted hashes.
9. No Main changes, commits, pushes, merges, migrations, deployments, API restarts or live database access occurred.
10. A final requirement-to-evidence matrix identifies the receipt, file path, source hash, command and result for every closure condition.

A source-only checkpoint is not final P2.12 closure. A successful Replit build is not U2/U3/U4 closure. The external VM can supply required environment evidence, but it does not waive any functional acceptance condition.

---

## 14. Blocker playbook — keep building without weakening the contract

### Mapping/backing identity or `map_files` EPERM

- Record the exact errno and calling process/security context.
- Do not retry with privilege escalation or relax seccomp/Yama.
- Prioritize the causal syscall-entry → pinned descriptor → successful syscall-exit → VMA-range proof if it exactly satisfies the accepted invariant.
- Prove all fdtable/mmspace sharers are controlled. If not, classify UNKNOWN.
- Run external VM preflight and the same source-bound runner where needed.
- Do not accept path, inode, or map_files readlink alone.

### Ptrace denied

- Diagnose seccomp, Yama, namespaces, capabilities, dumpability and process relationships using non-mutating evidence.
- A `PTRACE_TRACEME` probe with the process already traced is not equivalent to a successful external tracer.
- Do not turn an environment EPERM into a tracer pass or silently weaken pre-exec coverage.
- Move the exact runner to a real full VM and perform a capability preflight.

### OverlayFS or statx discrepancy

- Read actual mountinfo for the pinned file and mapped object, including mount IDs and filesystem type/options.
- Query statx requested/returned masks, device major/minor, inode, mount ID and available unique mount ID.
- OverlayFS documentation permits non-uniform device/inode presentation depending on layer/xino configuration. This is a hypothesis to verify, not a waiver.
- If causal descriptor evidence proves the mapping to the pinned backing object and all races are closed, document why this is equivalent under the accepted contract. Otherwise remain UNKNOWN.

### SQLite extension/native-host bridge

- Reuse the existing same-engine extension and its actual `qualificationA28` scaffold.
- Test extension loading only on a disposable `:memory:` or private file fixture under exact Node v26.13.0/SQLite 3.54.0.
- Immediately disable extension loading after the fixed trusted module loads.
- Keep `trusted_schema=OFF`, defensive mode, and the exact private connection authorizer.
- Do not load any user-controlled path. Do not add a second SQLite engine.
- Complete the native Core trusted host binding. If no safe bridge from the real Core capability issuer to the exact `sqlite3*` connection can be proven, leave U3 fail-closed. Do not pretend the extension load itself completes authorization.

### Resource maxima remain unknown

- Continue deriving per-source lifetime and instance count.
- Do not invent a budget or use `null → 0` coercion.
- Keep memory admission and materialization refused until the proof is complete.

### Filesystem reservation/ENOSPC

- Inspect the exact Scratch mount and quota/CoW semantics.
- Test only on a private bounded fixture.
- `posix_fallocate` covers only the requested range. It does not reserve all sidecars, worker files, registry metadata, temp files, quotas, CoW or directory metadata.
- `fsync(file)` and `fsync(parent directory)` are distinct. Preserve the directory sync after name creation/rename/unlink.
- If the actual filesystem does not give a provable preventive reservation, retain NOT_RESERVED.

### Test harness defect

- Demonstrate the test harness defect independently from production code.
- Correct the harness without weakening assertions or changing expected behavior.
- Re-run the exact affected tests on final changed source.

### Production implementation defect

- Fix the narrow production path in the current unit.
- Add a focused regression case.
- Rebuild the actual native/TS sources.
- Preserve old receipts and generate new source-bound receipts.

### Missing contract or unsupported event

- Do not invent operation semantics, guard effects, accounting rules or recovery outcomes.
- Preserve typed refusal before first mutation.
- Continue other independent U2/U3/U4 work that does not rely on that missing semantics.
- Return the precise missing Owner decision only if the frozen records genuinely do not decide it.

---

## 15. External engineering references — use as design references, not as permission to import code blindly

These references were reviewed for this directive. Prefer Linux kernel/man-pages, SQLite documentation, the pinned Node release and CRIU upstream implementation over forum summaries. Do not copy implementation code wholesale, add a runtime dependency, or treat community discussion as qualification evidence. Every API must be checked against the exact approved runtime and filesystem in the actual target environment.

### Linux process, descriptor and mapping observation

- CRIU checkpoint/restore architecture (upstream GitHub): https://github.com/checkpoint-restore/criu/blob/criu-dev/Documentation/under-the-hood/checkpointrestore.md and https://criu.org/Checkpoint/Restore  
  CRIU recursively discovers task trees, seizes/stops tasks, and collects `/proc` FD/fdinfo and mapping state. Use it as an architecture/reference implementation for task-tree and shared-resource accounting. Do not add CRIU as a runtime dependency, import it wholesale, or assume Replit grants its capabilities.
- Linux `ptrace(2)`: https://man7.org/linux/man-pages/man2/ptrace.2.html  
  Ptrace attachment and syscall observation are per-thread. `PTRACE_SEIZE` does not stop a task by itself; `PTRACE_INTERRUPT`, wait handling, clone/fork/vfork/exec event options and per-TID coverage are required. `EPERM` has several possible causes and is an environment observation, not a pass.
- Linux `pidfd_getfd(2)`: https://man7.org/linux/man-pages/man2/pidfd_getfd.2.html  
  It duplicates the target descriptor's open file description and shares file status flags/offset. It is subject to ptrace access checks. Preserve the duplicate until the causal mapping proof completes.
- Linux `kcmp(2)`: https://man7.org/linux/man-pages/man2/kcmp.2.html  
  `KCMP_FILES` compares shared FD tables, `KCMP_VM` compares shared address spaces, and `KCMP_FILE` compares open file descriptions. These calls have ptrace access checks and should be evaluated while relevant tasks are controlled.
- `/proc/<pid>/map_files`: https://man7.org/linux/man-pages/man5/proc_pid_map_files.5.html  
  It exposes links for mapped ranges, but access permission is governed by ptrace access checks. A successful readlink is a path observation, not sufficient backing-identity proof.
- `statx(2)`: https://man7.org/linux/man-pages/man2/statx.2.html  
  Validate `stx_mask` for every returned field. `STATX_MNT_ID` and `STATX_MNT_ID_UNIQUE` have distinct semantics; record supported mount identifiers and correlate them with the exact mountinfo snapshot.
- Linux OverlayFS: https://docs.kernel.org/filesystems/overlayfs.html  
  Overlay objects can report non-uniform `st_dev`/`st_ino` depending on upper/lower layers and xino configuration. This is an explanation candidate only; it does not waive the need to prove the exact mounted object and mapping relationship in the running Replit image.

### SQLite snapshot, catalog and enforcement

- SQLite Online Backup API: https://www.sqlite.org/backup.html and https://www.sqlite.org/c3ref/backup_finish.html  
  A completed backup yields a consistent destination snapshot. During incremental backup the source is locked only for each backup step, not for the whole operation; external source changes may cause the backup to restart. Preserve the accepted lease/fencing contract and do not replace the API with a raw pathname copy of a live database.
- SQLite PRAGMA inventory: https://www.sqlite.org/pragma.html  
  Use `table_xinfo` for generated/hidden columns and `index_xinfo` for index key and auxiliary columns. Unknown PRAGMAs may be silently ignored, so require exact returned-value readback. `foreign_key_check` and `integrity_check` cover different conditions.
- SQLite Foreign Key Support: https://www.sqlite.org/foreignkeys.html  
  Deferred foreign keys are checked at COMMIT; immediate constraints are checked at statement completion. Test actual COMMIT behavior. `foreign_key_list` alone does not prove deferrability or initial timing.
- SQLite authorizer: https://www.sqlite.org/c3ref/set_authorizer.html  
  `sqlite3_set_authorizer()` is connection-specific and runs while SQL is prepared/compiled. It is useful for deny-by-default SQL action filtering, but it does not by itself prove row-level transition semantics, transaction state, or commit outcome.
- SQLite commit/rollback hooks: https://www.sqlite.org/c3ref/commit_hook.html  
  Hooks are not reentrant; do not run SQL on the same connection from a hook. A nonzero commit-hook result converts COMMIT into ROLLBACK. A connection close does not guarantee a rollback-hook callback for every automatic rollback scenario. Keep the authority state machine explicit outside the callback.
- SQLite trusted schema: https://www.sqlite.org/pragma.html#pragmas_that_control_database_file  
  `trusted_schema=OFF` restricts unsafe functions/virtual tables in schema code. Use only where compatible with the approved schema and `SQLITE_INNOCUOUS` functions.
- SQLite defensive configuration: https://www.sqlite.org/c3ref/c_dbconfig_defensive.html  
  Defensive mode blocks dangerous SQL features such as `writable_schema`, `journal_mode=OFF`, and direct shadow-table writes. It is a security layer, not a replacement for the private authority and guard catalog.
- Node `node:sqlite` v26.13.0 API documentation: https://nodejs.org/docs/v26.13.0/api/sqlite.html  
  Use the final Owner-approved `Database` and `Statement` names. `DatabaseSync` and `StatementSync` are deprecated aliases. `allowExtension:true` is required at connection construction before `loadExtension()`, and `enableLoadExtension(false)` disables extension loading afterward. Verify exact behavior under the pinned runtime. Extension loading executes native code and must be restricted to a fixed, trusted, source-bound bootstrap artifact.
- Node v26.13.0 release information: https://nodejs.org/en/blog/release/v26.13.0  
  The official release page records the LTS release and the official archive/header checksums. Use it to verify runtime artifacts, not as a substitute for the Owner-pinned executable hash or current runtime receipt.
- Node v26.13.1 security release: https://nodejs.org/en/blog/release/v26.13.1/  
  This release is a security update and includes SQLite 3.54.1. It is a separate runtime-requalification decision, not an automatic replacement of the frozen P2.12 qualification pin.

### Filesystem durability and capacity

- Linux `fsync(2)`: https://man7.org/linux/man-pages/man2/fsync.2.html  
  File data/metadata sync does not necessarily persist the containing directory entry. Sync the relevant parent directory after create, rename and unlink operations when the protocol requires durable namespace changes.
- `posix_fallocate(3)`: https://man7.org/linux/man-pages/man3/posix_fallocate.3.html  
  Success guarantees writes in the requested file range will not fail solely for lack of disk space. It does not reserve all engine artifacts, quota, directory metadata, CoW layers, or unrelated concurrent allocations. Handle `EOPNOTSUPP`, `ENOSPC`, `EINTR` and exact filesystem semantics explicitly.
- `renameat2(2)`: https://man7.org/linux/man-pages/man2/renameat2.2.html  
  `RENAME_NOREPLACE` prevents replacing an existing destination where the filesystem supports it. Probe support on the exact Scratch filesystem and fail closed if required atomic no-replace publication is unavailable.
- libuv filesystem API: https://docs.libuv.org/en/v1.x/fs.html  
  Use the exact Node/libuv source in the pinned distribution to confirm the actual single-buffer and vector write paths. Do not generalize across argument combinations.

These references inform implementation; they do not authorize any change to the frozen RAHAL contract.

---

## 16. Required delivery after each unit and at final completion

After each checkpoint, return a complete package, not only a narrative or empty file placeholders.

Required files:

1. Exact current source manifest and source-set identity.
2. All changed source files, including every new/untracked file.
3. Full unified diff from the unit's starting HEAD and an incremental diff for that unit.
4. Source crosswalk from the prior checkpoint.
5. Populated R3, R4, R5, catalog, guard and copy-path matrices; no blank placeholders.
6. Build receipts with full commands, input/header/library hashes, outputs, warnings and artifact hashes.
7. Focused regression and unit acceptance results; final integrated suite receipts at the required stage.
8. Runtime, kernel, filesystem, VM, mapping and native tracing evidence.
9. Protected Health/Task #8/Phase 1/2/historical evidence comparison results.
10. A requirement-to-evidence matrix naming every condition, receipt, source hash, exact result and remaining gap.
11. A ZIP archive with deterministic ordering/modes/timestamps and a separate verified archive-content manifest. If two independent ZIP constructions are used, they must be byte-identical.
12. Explicit final statuses: `SOURCE COMPLETE`, `BUILD VERIFIED`, `TEST VERIFIED`, `UNIT CLOSED`, `U1`, `U2`, `U3`, `U4`, `applicationAdmission`, `nativeMaterialization`, `capacityStatus`, and `accounting.complete`.

The full diff and source files must be populated in the archive. Do not return an HTML report whose “Open full diff” sections are empty. Do not claim “all source files included” without verifying each file path and SHA-256 against the final manifest.

## 17. Begin execution now

Start with the live source/HEAD check and A35 archive reconciliation. Then execute the U2 workstreams in parallel where dependencies permit:

- complete causal mapping/descriptor proof and prepare the external VM path;
- complete actual Owner/Guardian copy instrumentation and lifecycle state;
- finish R3 memory accounting and enforcement;
- finish R5 disk reservation and ENOSPC behavior;
- complete the physical catalog and actual Safe Scratch Inspector;
- integrate and close U2 through its mandatory acceptance suite.

After and only after U2 UNIT CLOSED, continue U3 implementation and closure. After and only after U3 UNIT CLOSED, continue U4 file-backed native qualification and closure. Then produce final P2.12 closure reconciliation.

If one lane is blocked by the current host, continue all independent lanes and use the preflighted full VM for the blocked native work. Never weaken the accepted contract, invent missing semantics, or report a gate closed to satisfy a deadline.

The Owner authorizes continuous implementation within the boundaries above. Execute; do not merely plan.
