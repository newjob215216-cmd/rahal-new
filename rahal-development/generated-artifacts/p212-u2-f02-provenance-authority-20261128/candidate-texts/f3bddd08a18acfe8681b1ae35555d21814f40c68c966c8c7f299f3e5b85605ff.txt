# RAHAL P2.12 — A39.1 Implementation-First Master Directive

**Owner-authorized Replit execution directive**  
**Mode:** implementation-first, source-building, one bounded final acceptance pass per unit  
**Execution boundary:** Replit workspace only  
**Sequence:** U2 → U2 acceptance and closure → U3 → U3 acceptance and closure → U4 → U4 acceptance and closure → P2.12 final closure  
**No plan-only response. No test treadmill. No fabricated closure.**

---

## 0. Owner mandate and the actual objective

The Owner is directing Replit to stop spending the remaining execution window on repeated micro-probes, repeated diagnostic-only work, and repeated reruns of already-passing focused cases.

The next work must change production source and deliver the missing engineering mechanisms. Build the actual implementation in coherent source waves. Do not replace the required implementation with another report, checklist, proposed design, harness-only improvement, or another list of tests.

The desired outcome remains the complete P2.12 gate closure. U2, U3, and U4 must all close under their existing contracts. This directive does not authorize weakening, redefining, deleting, skipping, mocking, or administratively waiving a closure requirement.

The working principle is:

> Build first. Compile once each coherent module group is stable. Run one final source-bound acceptance round for the active unit. Fix only genuine failures. Do not keep rerunning successful tests to create activity.

The Owner expressly requires all previously identified difficult areas to remain in scope and to receive implementation work, including Runtime, Mapping, R3, R5, Owner, Guardian, Worker, Tracer, Broker, Safe Scratch Inspector, lifecycle, recovery, catalog, transaction, and final execution.

Replit is authorized to make code-only changes inside the existing approved P2.12 scope. It is not authorized to make Git history changes, deploy, migrate, restart production services, access live databases, change Replit project configuration, alter platform security policy, or exceed the existing boundary.

## 1. Current baseline and mandatory reconciliation

The last reported A38.1 checkpoint is:

- Branch: `chore/dev-workspace-auth-hardening`
- Preserved HEAD: `a7928c5808299898fe308ddf5925ef358bef295c`
- Source identity: `15e09462dbf0468bb808cb6778276e414febd17648150112de29dcc548be3289`
- Current source entries: 226
- Changed/new files reported in A38.1: 17
- A38.1 archive payload verification: 1,164 payloads verified; deterministic archive constructions matched
- Protected files: 4,256
- Health pins: 113
- Historical files: 8,293
- Retained A37/A361 evidence files: 878

These values are the last recorded checkpoint, not permission to assume the live workspace is still byte-identical. Start by independently inspecting the live workspace, HEAD, branch, working tree, source manifest, protected inventory, Health pins, historical inventory, A37/A361 retained payloads, and the A38.1 package. Preserve any legitimate descendant of the recorded HEAD. Do not reset to the recorded HEAD merely because it is listed here.

If the current workspace is a legitimate descendant, bind all new evidence to the actual current source identity and exact runtime. If it is not, stop only the conflicting operation, preserve the state, and document the precise discrepancy. Never overwrite an unknown descendant.

A38.1 final status was explicitly:

- U1 CLOSED
- U2 OPEN
- U3 NOT_ACTIVATED
- U4 NOT_ACTIVATED
- P2.12 OPEN
- U2 source incomplete
- BUILD VERIFIED for affected sources only
- full TEST VERIFIED false
- UNIT CLOSED false
- application admission CLOSED
- native materialization REFUSED
- capacity NOT_RESERVED
- accounting incomplete

Do not rewrite that historical checkpoint or treat it as an acceptance receipt.

## 2. Work mode: eliminate the test treadmill without eliminating required proof

The previous A36.1–A38.1 rounds already contain extensive focused cases. Do not rerun the same successful isolated cases merely because a new directive exists.

Use this execution policy:

1. Read the existing source, prior receipts, existing failures, A38 matrices, and current runtime pins once at the beginning.
2. Implement the complete source changes for the active workstream before expanding test coverage.
3. Compile/type-check each coherent source group after the group is stable. Do not repeatedly compile unchanged files.
4. Preserve all prior outputs. Do not rewrite old receipts or remove failed attempts.
5. Add a new regression only for a newly implemented behaviour or a defect that the existing suite does not cover.
6. Run the active unit's full required acceptance suite once against the final source identity after implementation stabilizes.
7. If that final run fails, repair the root cause. Rerun only the failed affected target while developing, then rerun the final acceptance suite once for the new final source identity.
8. Do not report a test count as a substitute for source delivery, a bounded resource design, or closure evidence.
9. Do not disable, skip, mock, weaken, or silently change any mandatory test. Do not use a pass-shaped mock, HMAC shortcut, caller boolean, empty fixture, `:memory:` substitute, or diagnostic-only actor in place of the required actual path.

This is not permission to close a unit without its required acceptance. P2.12 closure remains evidence-gated. The change is that the engineering effort must now be spent on implementation rather than repeated small test loops.

## 3. Global immutability and security boundaries

Preserve every accepted P2.12 contract, H1–H20 roadmap item, A36.1/A37.1/A38.1 decision, D8/D9A/Sequence A/B decision, historical receipt, Health V9, Health V2, Task #8, Phase 1, Phase 2, and all prior evidence.

The following remain prohibited:

- `git commit`, push, merge, rebase, amend, cherry-pick, reset, revert, clean, forced checkout, remote changes, reflog/history rewriting, or any other Git-history mutation.
- Main promotion or branch promotion.
- Deployment, production release, database migration, live database access, production credentials, API/workflow restart, or application write-path activation.
- Replit project configuration edits, workflow restarts, package-manager installation that changes project configuration, system package installation, `sudo`, privilege escalation, or security-policy disabling.
- Seccomp, Yama, ptrace, cgroup, kernel, or mount-policy bypasses. A capability denial is a real boundary, not a reason to weaken the environment.
- New SQLite engine instances, opening a second SQLite database for authority, independent SQLite libraries, guessed Node/V8 offsets, undocumented Node internals, raw object-memory extraction, pointer guessing, or an unsafe ABI shortcut.
- Rewriting V1 records or receipts, changing historical facts, relaxing catalog expectations, weakening FK timing, or inventing undefined D9A/Sequence semantics.
- Using subscription state, an application Boolean, JavaScript WeakMap membership, an arbitrary token, an HMAC-only result, or a user-supplied value as proof of Core authority.

The application admission gate remains CLOSED until the approved evidence and owner gates permit a later transition. Implementing code does not itself open admission.

## 4. A38.1 changes that must be preserved and built upon

Do not redo these changes unless source inspection proves a defect:

- 11 native SQLite connection limits installed and read back before private scratch attachment.
- Connection-profile drift refusal rather than silent restoration.
- Guardian copy-progress persistence of transferred-descriptor close uncertainty.
- Refusal to acknowledge progress or release after uncertain close.
- SCM_RIGHTS receive handling with close-on-exec, control-message padding accounting, and cleanup of visible received descriptors on malformed/truncated messages.
- Cleanup close failure remains EIO and never becomes confirmed release.
- Reader boundary/type handling, catalog/backup/native-reader improvements, and the retained Registry/Unlink/copy-progress regressions.

A38.1 did not prove a whole-engine heap cap, full descriptor lineage, a complete VMA/COW graph, whole-engine R3 admission, physical outer-storage R5 reservation, all-actor lifecycle closure, or mandatory integrated U2 acceptance. Do not relabel these as solved.

## 5. U2 — implementation wave: close the actual source gaps

U2 stays the active unit until every U2 requirement is accepted and closed. Workstreams may run in parallel only inside U2.

### 5.1 U2.5 Runtime and Mapping — implement causal lineage instead of another probe-only harness

The environment previously returned `kcmp=ENOSYS` and `open(map_files)=EPERM`. A38.1 also did not boot a guest VM. Do not make another identical probe-only round the main work.

Implement a controlled child-process supervisor that establishes observation before the target program executes. Prefer an owned-child `fork`/`PTRACE_TRACEME`/parent-wait handshake or another supported owned-child path. Use only permissions the process already has. Never escalate.

The supervisor must maintain a complete, fail-closed process/thread lineage for every Owner, Guardian, Worker, Tracer, Broker, SQLite, and helper process that can hold a relevant descriptor or mapping.

Implement a state machine for:

- process creation and adoption, fork, vfork, clone, clone3, CLONE_THREAD, CLONE_VM, CLONE_FILES, exec, exit, and re-parent/loss events;
- per-thread syscall entry/exit pairing, restart and interrupted-syscall handling, event messages, and signal delivery;
- descriptor-producing operations including open/openat/openat2, socket, accept, memfd, eventfd, pipe, dup/dup2/dup3, fcntl duplication, close, close_range, and process descriptor duplication where permitted;
- descriptor transfer over Unix sockets, including sendmsg/recvmsg and SCM_RIGHTS; preserve the existing Guardian/Broker path as the canonical controlled transfer path;
- descriptor inheritance across process creation, shared file tables, CLOEXEC state, and exact actor ownership;
- mmap/mmap2, mremap, munmap, mprotect, pkey_mprotect, madvise, and relevant file-backed mapping changes;
- VMA start/end, protection, sharing mode, offset, backing descriptor lineage, device/inode/mount identity, and lifecycle through unmap or process exit;
- the actual loaded Node executable, interpreter, shared libraries, N-API modules, SQLite extension image, and dependent ELF objects.

Use `PTRACE_O_TRACEFORK`, `PTRACE_O_TRACEVFORK`, `PTRACE_O_TRACECLONE`, `PTRACE_O_TRACEEXEC`, `PTRACE_O_TRACEEXIT`, `PTRACE_O_TRACESYSGOOD`, and the relevant supported syscall-info facilities after verifying they exist in the retained kernel. Trace all threads, not merely the thread-group leader. `ptrace` attachment is per thread. A child must be held before exec until the tracer is ready.

For descriptor identity, maintain a causal descriptor graph. A descriptor lineage node is created only after a successful syscall exit. A duplicate, inherited descriptor, or SCM_RIGHTS transfer receives a derived lineage edge only when the corresponding syscall/event is observed. Record the exact actor, thread, syscall entry, syscall exit, returned FD, flags, and identity snapshot. Keep the existing Broker as the controlled SCM_RIGHTS boundary.

For mappings, associate each successful mmap with the exact FD lineage and syscall arguments observed at entry, then verify the resulting address range in the target's `/proc/<pid>/maps` and `/proc/<pid>/smaps`. Pin the backing file descriptor during proof. Read `fstat` and `statx` from that pinned descriptor, including device/inode and mount identity where supported. Record MAP_PRIVATE/MAP_SHARED and all subsequent VMA transformations. `readlink` text or a pathname alone is never backing-identity proof.

This causal method is the primary alternative when `kcmp` is unavailable. It is valid only when the entire process/thread creation chain is controlled from before exec and every descriptor/mapping mutation route is either traced or explicitly refused. If there is an unobserved actor, an untraced thread, an inherited descriptor without a known parent edge, an unhandled syscall route, or an unprovable VMA association, report UNKNOWN and refuse admission. Do not claim that metadata equality is equivalent to a kernel open-file-description comparison.

Do not attempt to bypass `map_files` restrictions. A successful causal mmap trace plus a pinned backing descriptor and VMA verification may provide a supported alternative. If the kernel/filesystem combination still cannot prove a required identity, retain the refusal and state exactly which fact is unavailable.

Cover at least these bypass/uncertainty routes in source logic: `pidfd_getfd`, `SCM_RIGHTS`, `io_uring` registered files, `close_range`, `exec` CLOEXEC transitions, `fork` inherited references, CLONE_FILES sharing, CLONE_VM sharing, writable mmap, remap/protection transitions, and process/task escape. For any route that cannot be traced completely, refuse the relevant operation before materialization.

Deliver a production-capable implementation, not just a CSV inventory. Keep the trace receipt compact but complete enough to reconstruct the descriptor/mapping lineage graph for the full actor set.

### 5.2 U2.6 R3 — implement preventive whole-engine memory admission

R3 must no longer be treated as a list of SQLite limits or a measured static payload. Build an actual engine-wide resource admission layer.

First, reconcile the 184 existing phase rows and every additional obligation from A38.1. Add new rows for actual current A38/A39 source allocations, including Guardian close-uncertainty retention, registry buffers, SCM_RIGHTS control-message buffers, process/thread state, ptrace event queues, VMA graph state, native authority plans, catalog rows, SQLite value materialization, SQL statements, Node Buffers/strings, file copies, and recovery journals.

For each obligation, record:

- owning subsystem and actor;
- allocation site and release site;
- maximum object size;
- maximum live instance count;
- allocator/arena overhead or a conservative measured/bounded maximum;
- whether SQLite/Node/kernel owns the memory;
- lifetime interval and overlap with other obligations;
- whether it can be charged before allocation;
- whether it can survive an actor crash or ambiguous close;
- source location and exact enforcement point.

Unknown values remain unknown. Do not substitute zero, an average, or a measured typical value for a hard maximum.

Implement a single engine-level reservation ledger. A reservation must be acquired before allocation/materialization, charged against a maximum-live budget, and released only after confirmed release. An ambiguous release retains the charge and quarantines the resource. The admission decision must account for simultaneous overlap, not sum unrelated phases blindly or assume phases never overlap without a source-enforced barrier.

Use cgroup v2 as the preferred aggregate kernel enforcement layer only when the current Replit process has an already-delegated writable subtree and all required controllers are exposed. Do not mount or reconfigure cgroups. If a writable delegated child can be created inside the existing delegation, create the dedicated leaf cgroup before spawning the workload and set/read back the required controls before any actor starts:

- `memory.max` as the hard memory ceiling;
- `memory.swap.max=0` where exposed and permitted;
- `memory.oom.group=1` to avoid partial actor survival where its semantics fit the workload;
- `memory.peak`, `memory.current`, `memory.events`, and available local-event counters for observed accounting;
- `pids.max` and `pids.current` for task bounds.

Place the relevant Node engine and every relevant child actor in the same delegated subtree before they can allocate workload resources. Use a fork/pipe gate or equivalent so a child cannot run before its cgroup placement is confirmed. Do not assume that moving only a Worker into a child cgroup accounts for the parent Node process or a separately running Guardian.

Use cgroup limits as a kernel-enforced ceiling, not as the entire predictive admission proof. The R3 peak formula must still prove that the engine's admitted maximum-live obligations fit below the ceiling with explicit headroom. A cgroup OOM kill is a failure/recovery event, not proof that the application safely admitted the workload. Record `memory.events` changes and quarantine ambiguous in-flight work.

Keep SQLite connection limits as a second layer. Preserve and audit all 11 A38 limits. Apply `sqlite3_limit` and any applicable heap/cache/mmap limits before private scratch attachment and before any value materialization. Explicitly bound `SQLITE_LIMIT_LENGTH`, SQL length, columns, compound SELECT, expression depth, function arguments, variable count, trigger depth, VDBE ops, attached DBs, and related limits in the actual pinned engine. Avoid reading `column_bytes` from an unbounded source before the native preflight; use a query/native VFS/reader design that rejects oversized values before copying them into Node memory.

`sqlite3_hard_heap_limit64` is not, by itself, a whole-process or whole-engine R3 solution. Do not report it as covering Node allocations, mappings, page cache, kernel memory, or every SQLite allocation class. Document exactly what each enforcement mechanism does and does not cover.

If cgroup delegation is not available, implement the application-level reservations and per-process limits that can be proven, but keep R3 OPEN. `RLIMIT_AS` is per process and is not a substitute for an aggregate process-tree ceiling. No hard global maximum may be fabricated.

Deliver the finite peak formula, maximum-live table, reservation implementation, cgroup binding receipt if available, and explicit proof for every R3 allocation class. R3 may close only if the entire relevant process tree and all admitted allocations have a finite, enforced bound.

### 5.3 U2.7 R5 — implement real filesystem reservation and whole-engine scratch accounting

Implement a single storage reservation manager for the entire scratch root and every file that can be created by the P2.12 engine. The 10 R5 terms remain in scope:

1. MAIN
2. WAL
3. SHM
4. SQLiteTemp
5. WorkerFiles
6. Scratch
7. Registry
8. CleanupJournal
9. RecoveryMetadata
10. OtherBoundedArtifacts

Do not count only the main database. Include maximum file sizes, directory entries, inode/metadata overhead, filesystem allocation granularity, WAL/SHM sidecars, temp files, concurrent copies, backup files, journals, quarantine files, interrupted cleanup, and peak overlap.

At preflight, obtain the real mount/filesystem identity for every target using `statx`, `fstatvfs`/`statvfs`, mountinfo, device identity, and filesystem-specific quota metadata where available. Distinguish a path's logical size from allocated blocks. Check OverlayFS upper/lower identity, mount options, quota configuration, CoW behavior, and whether the process is able to observe the backing filesystem.

Where the actual filesystem supports it, reserve blocks against the actual target file descriptors before writes using `posix_fallocate()` or `fallocate(FALLOC_FL_KEEP_SIZE)`. Where extents may be shared by CoW, inspect whether `FALLOC_FL_UNSHARE_RANGE` is supported and whether it provides the required guarantee on that exact filesystem. Verify allocated block counts and extents after reservation. Do not assume every filesystem implements these operations identically.

Create a native quota/reservation manager with a single aggregate maximum across all 10 categories. It must reserve before file creation or growth, reject writes/truncates that exceed the category or aggregate budget, preserve the reservation across ambiguous close/unlink, and release it only after the final filesystem state and parent-directory durability are confirmed.

Ensure SQLite side-file paths are included. If Node's public `node:sqlite` interface cannot select the necessary VFS through an approved public mechanism, do not pretend an ordinary extension loaded after opening the connection retrofits a custom VFS into that already-open connection. Evaluate the supported choices in this order:

1. A supported Node SQLite open URI/VFS selection path, with the exact Node 26.13.0 source/API verified;
2. A custom SQLite VFS registered before the actual database connection is opened, while still using the exact same pinned SQLite engine and not opening a second database engine;
3. A Guardian-owned scratch-file layer for all non-SQLite files plus explicit SQLite native limits and bounded sidecar policy, while clearly marking any unbounded SQLite filesystem path as unresolved.

Do not build a second SQLite library, a second independent SQLite connection, or a shadow database as a shortcut.

The guest/visible filesystem reservation must be bound to its actual mount and block device. If Replit's underlying remote block storage or provider-side CoW reservation/reclamation is not observable or controllable from the workspace, state that exact gap. A successful guest `fallocate()` does prove a guest-filesystem allocation guarantee for the covered range on supported filesystems; it does not automatically prove an external provider's physical backing, quota, replication, snapshot, or reclamation semantics.

The current Replit architecture article describes remote block I/O through a vhost-user virtio-blk backend and Copy-on-Write disks. Use it as context, not as a proof of this particular workspace's quota or backing allocation. Do not claim outer storage reservation without a platform-supplied contract or an observable, authoritative quota interface.

R5 may close only when every category has a finite upper bound, reservation is acquired before use, all relevant file paths are covered, and release/recovery semantics are proven at the actual required storage layer. If provider-side facts are unavailable in Replit, report the platform boundary precisely and do not call R5 closed.

### 5.4 U2.3 Safe Scratch Inspector — finish the retained Owner path

Integrate the same-engine online backup and native row reader with the actual retained Owner pipeline. Do not use a detached fixture as the only proof.

Implement the retained MAIN/WAL/SHM inspection fence, exact connection profile readback, immutable backup receipt, bounded native row iteration, byte-count/type checks before text/blob copying, directory sync, and recovery after interrupted copy/inspection.

A backup receipt must bind:

- database identity and pinned source file identity;
- main/WAL/SHM state at the inspection boundary;
- SQLite version and source ID;
- connection settings and all 11 A38 limits;
- backup API parameters and completion result;
- output digest, output file identity, size, and sync results;
- Owner lease and inspection lifecycle identity;
- the final source/runtime hashes.

An online backup is not a substitute for proving the entire retained Owner lifecycle or external storage reservation.

### 5.5 U2.4 Owner/Guardian/Worker/Tracer/Broker lifecycle — implement one coherent state machine

Consolidate the real actor lifecycle around one source-defined transition protocol. Do not keep adding isolated helper-only test modules without connecting the actual actors.

The state machine must cover at least:

- Owner creates and journals an inspection/copy intent;
- Guardian validates exact source and destination identity;
- Worker starts only after accepted intent and resource reservation;
- Tracer is attached before the Worker executes relevant code;
- Broker receives only permitted descriptor transfers and records lineage;
- copy progress is monotonic and durable;
- transferred FD closure is explicitly confirmed or remains uncertain;
- acknowledgement occurs only after all required writes and descriptor-close outcomes are known;
- parent directory sync occurs after relevant create/unlink/rename transitions;
- Owner/Guardian/Worker/Tracer/Broker loss transitions into quarantine or a recoverable state;
- restart/recovery re-derives state from immutable journals and filesystem facts, not an in-memory Boolean;
- close, unlink, directory fsync, registry update, journal update, and actor exit ordering is deterministic;
- an ambiguous result never releases capacity or destroys retained identity.

Integrate the existing copy-progress and SCM_RIGHTS hardening. Do not discard the current real-process broker tests or reduce their coverage. Replace diagnostic-only fake actors with the actual retained actors for the final suite.

### 5.6 U2.1, U2.2, U2.8, U2.9, U2.10, U2.11

Finish the exact physical catalog definitions and all 39 FK relationships, including action, timing, deferrability, and actual COMMIT validation paths through the retained Owner connection.

Preserve the U2 zero-trigger phase boundary. U3 triggers must not be installed in U2.

Preserve V1, unknown, truncated, and historical receipts byte-for-byte. Expand source logic only where necessary to guarantee no mutation/rewrite of immutable records. The final immutability qualification must use the full integrated fixture set.

Bind the final U2 evidence to the exact final source identity, runtime image, Node executable, bundled SQLite source ID, library set, kernel, filesystem/mount identity, and every executed command. Checkpoint-bound receipts cannot be relabeled as unit closure.

Re-hash all protected, Health, historical, A37/A361 retained, and A38 retained inventories at the end.

### 5.7 U2 source completion and single final acceptance

Only after all above U2 source implementation is present:

- run strict affected C builds;
- run the scoped TypeScript check;
- run Python syntax/build checks for delivery tooling;
- run `git diff --check`;
- execute the one complete mandatory U2 acceptance suite against the final source identity, including actual Owner path, actor lifecycle, Runtime/Mapping causal graph, R3, R5, all catalog/FK COMMIT routes, Safe Scratch Inspector, V1 immutability, all failure/recovery routes, and preserved Health/historical inventories.

No test skips are allowed. Any unavailable required capability is recorded as unavailable, not PASS. If any mandatory U2 proof remains open, U2 remains OPEN, and U3 must not be activated.

## 6. U3 — implementation plan to execute immediately after U2 closes

U3 must not be developed while U2 is OPEN. The following instructions are pre-authorized as the next phase once the U2 closure receipt is complete. Replit must transition automatically without waiting for a new prompt.

### 6.1 Preferred same-connection native authority bridge: use the public Node SQLite extension loader

A new supported route exists in the pinned Node SQLite API and must be implemented rather than continuing to guess at Node internals.

The public `Database.loadExtension(path, entryPoint?)` method calls `sqlite3_load_extension()` on that exact `Database` connection. SQLite's documented loadable-extension entry point receives the exact `sqlite3 *db` handle and the `sqlite3_api_routines` table for the engine that loaded it. The existing `authorityA28.node.c` is already written as a SQLite loadable extension and its `sqlite3_authority28_init()` receives that connection handle. The current blockage is the absent trusted host binding, not the absence of a public extension-loading API.

Implement the following candidate bridge as the first U3 source change:

**One canonical shared native object, with both Node-API and SQLite extension entry points.**

- Build one version-pinned Linux shared object with the `.node` extension, containing the Node-API module entry point and the SQLite extension entry point. It must not embed, dynamically link, or open a second SQLite engine.
- Load the object through Node's documented addon loader so the Node-API host functions are available.
- Open the actual `node:sqlite` `Database` with `defensive:true` and the minimum temporary `allowExtension:true` needed for the one approved extension load.
- Verify the canonical artifact path, file identity, exact SHA-256, runtime identity, and pinned SQLite source ID before load.
- Arm a one-use native load handshake. Call `db.loadExtension(canonicalAbsolutePath, 'sqlite3_rahal39_authority_init')` on that exact `Database` object.
- The SQLite entry point receives the exact `sqlite3 *db` and SQLite API table. It must consume the one-use handshake and attach a native per-connection state to that exact pointer. No code may infer the pointer from the JS Database object.
- The N-API side returns an opaque native connection capability only after the SQLite entry point has registered the same shared-object instance and consumed the handshake. The capability contains or references the exact `sqlite3 *` obtained from SQLite's extension callback. It is not a JS Boolean, user token, WeakMap membership check, guessed V8 offset, or raw object-memory extraction.
- Verify at runtime that Node's addon loader and SQLite's Unix VFS extension loader reached the same loaded shared-object instance. On POSIX, repeated `dlopen()` of the same shared object in the same namespace returns the same handle; SQLite's Unix extension loader uses the platform dynamic loader. Do not rely on that statement alone: build a DSO-global nonce/counter handshake and prove that the SQLite entry point sees the Node-API side's exact pending module state. Use the same canonical absolute path and artifact identity for both loads. If the two entry points do not share one DSO instance, extension loading must fail closed.
- Immediately call `db.enableLoadExtension(false)` after successful initialization. If any part of the initialization fails, disable loading if possible, close the unopened/unadmitted connection, invalidate the native pending handshake, and preserve quarantine state.
- Do not call `db.setAuthorizer()` from JavaScript after the native extension installs its authorizer, because that would replace the connection's native authorizer. The native extension must own the authorizer, commit hook, rollback hook, row guard function, and per-connection state.
- The extension must verify `sqlite3_libversion_number()==3054000` and the exact pinned source ID already recorded for Node 26.13.0 / SQLite 3.54.0 before binding.

If the dual-entrypoint same-DSO handshake cannot be proven in the actual Node 26.13.0 Linux runtime, use the direct fallback: compile the trusted Core host implementation and `authorityA28` into the same SQLite loadable extension object. The extension initializer itself receives the exact db pointer and binds the native host table. Do not revert to Node internal symbols or an independent SQLite library.

The existing A28 native authority is not complete merely because it installs an authorizer. Implement the missing `Rahal28TrustedHost` callbacks in native code:

- `validate_and_load`: independently load the canonical transaction plan from the authoritative persisted/core state using the same SQLite connection and the actual accepted Owner/lease/capability state. Do not accept a plan, row image, grant, resource digest, or accounting Boolean from a JavaScript caller as proof.
- `verify_post_state`: validate exact post-state on the same connection and transaction context before COMMIT.
- `quarantine`: preserve unresolved transaction, descriptor, capacity, and recovery obligations in durable state; do not release on ambiguity.

The N-API API may orchestrate the calls, but every privileged decision and exact SQLite connection operation must be enforced by the native connection-specific host and authority. Keep the native capability private to `PrivateConnectionA39` and never return the Database or Statement object to an external caller.

### 6.2 Implement the final guard catalog and G1–G10

After the connection authority is bound, reconcile all 27 current guard proposals (including their prior history) against exact Owner decisions. Record retain/replace/drop/defer with source and decision provenance. No guard semantics may be guessed.

Install only the approved physical guards on the approved catalog. Keep every guard name, table, event, phase, actor, transaction rule, and history relationship traceable to the accepted catalog.

Implement G1–G10 in production source using the exact approved transaction/identity semantics. Enforce:

- direct DML denial unless an active native operation plan authorizes the exact transition;
- one-use, transaction-bound, digest-bound authorization;
- strict statement ordering and expected-row counts;
- exact pre-state and post-state verification;
- FK and catalog consistency at the actual required transaction boundary;
- no direct SQL, ATTACH, unsafe PRAGMA, DDL, SAVEPOINT, or bypass route beyond the accepted contract;
- immutable history and V1 no-rewrite guarantees;
- fail-closed commit/rollback/close behavior, including ambiguous outcomes.

Remember: SQLite authorizer is a prepare-time connection-level action filter. It is not by itself row-level or transaction-level authority. SQLite commit hooks cannot re-enter SQLite with SQL. Perform the post-state verification before COMMIT; the commit hook only approves or vetoes the pre-established native phase. A nonzero commit-hook result causes SQLite to roll back. Rollback and close paths must retain unresolved resource/capacity obligations.

Reconcile every actual repository loader and write path. No unreviewed loader may retain an alternate route around the authority connection.

### 6.3 U3 final acceptance and closure

After the U3 source is complete, run one final U3 acceptance round against the final source/runtime identity. It must cover all G1–G10, every approved table/trigger, exact same-connection native handle, all real loaders, direct SQL bypass denial, transaction sequencing, immutable history, owner/lease revocation, rollback, ambiguous commit, connection close, and recovery.

Only after the final source-bound U3 requirements pass may U3 be marked UNIT CLOSED and U4 activated.

## 7. U4 — implementation plan to execute immediately after U3 closes

U4 must not be activated before U3 is closed. Once U3 closure is accepted, transition automatically to U4 without waiting for a new prompt.

Build the actual native/file-backed qualification runner. No `:memory:` substitute for any mandatory file-backed path.

### 7.1 Two independent owners and real file-backed SQLite

Use two independent Owner processes/contexts and two independent native SQLite connections against the actual disposable file-backed database/fixture. Preserve the exact pinned Node and SQLite versions. Include MAIN, WAL, SHM, temp files, and the real filesystem identity in every receipt.

### 7.2 Concurrency, isolation, and replay

Implement:

- concurrent writers competing on the same canonical identity;
- conflicting and identical duplicate operations;
- exact one-winner/one-refusal behavior where required;
- locking, busy handling, ordering, and isolation boundaries;
- transaction begin/commit/rollback with actual deferred/immediate FK timing;
- replay after a completed operation and replay after ambiguous outcomes;
- concurrent inspection/backup while lifecycle operations are active;
- independent observer reads that do not share application connection state.

### 7.3 Crash and recovery semantics

Add deterministic fault points at every durability boundary:

- before/after intent journal write;
- before/after file allocation and partial write;
- before/after `fdatasync`/`fsync`;
- before/after directory sync;
- before/after rename/unlink;
- before/after registry update;
- before COMMIT, during COMMIT, immediately after COMMIT returns, and before the durable receipt is written;
- during close, descriptor transfer, Worker loss, Guardian loss, Owner loss, Tracer loss, and recovery startup.

Use a disposable file-backed filesystem area only. Never crash or corrupt the live project filesystem, Replit host, production database, or user data.

Use libfiu or equivalent deterministic fault injection only in the qualification harness, not in production code paths. Use CrashMonkey/Ace as a design reference for crash-boundary enumeration. A process kill is not power-loss evidence. Label the exact failure model. Do not claim power-loss qualification unless the harness actually controls and observes the storage/device failure model.

### 7.4 MAIN/WAL/SHM and physical cleanup

Verify database integrity and expected rows after every allowed recovery state. Verify no acknowledged operation is lost, no in-flight operation becomes partially visible, no V1/historical record changes, no file remains outside the ownership registry, and no quota/reservation remains charged after confirmed release.

Exercise ENOSPC, EIO, short write, partial write, failed sync, failed close, failed unlink, directory-sync error, sidecar growth, stale SHM/WAL, and interrupted cleanup. All faults must target disposable file-backed fixtures.

### 7.5 U4 final acceptance and closure

Run the one final full U4 acceptance suite after the implementation wave stabilizes. Include independent observer evidence, actual native extension hash, exact runtime and SQLite source ID, file-backed database hashes, mount/filesystem identity, actor lineage, reservation receipts, crash boundaries, WAL/SHM state, and post-recovery state.

Only after U4 acceptance passes may U4 be marked UNIT CLOSED and P2.12 enter final closure review.

## 8. Upstream source research — use code as engineering references, not unpinned dependencies

The following upstreams are selected for specific engineering use. Do not import them wholesale into RAHAL production or add runtime dependencies merely because they are available. For any source inspection, fetch a tagged release or exact commit SHA into a temporary research directory, record repository URL, commit, license, file path, hash, and the exact RAHAL requirement it informs.

1. **CRIU — process, descriptor, memory-map lifecycle reference**  
   https://github.com/checkpoint-restore/criu  
   Use its process-tree collection, per-thread ptrace control, `/proc` FD/FDINFO and VMA collection, shared-resource lineage, and COW treatment as implementation references. Do not copy its privileged parasite-injection or process-restoration machinery into RAHAL. RAHAL needs controlled observation of its own children, not a general process migration tool.

2. **Linux Test Project (LTP) — syscall behavior reference**  
   https://github.com/linux-test-project/ltp  
   Use relevant syscall cases for ptrace, clone/fork, descriptor, mapping, sync, and filesystem behavior. The project is a broad Linux test suite, not a substitute for RAHAL's own actor contracts.

3. **xfstests — filesystem and quota behavior reference**  
   https://git.kernel.org/pub/scm/fs/xfs/xfstests-dev.git/  
   Use upstream xfstests, not an arbitrary fork, for filesystem-specific allocation, quota, ENOSPC, CoW, and recovery scenarios. Full xfstests may require filesystem administration and a disposable test device; do not run privileged or destructive cases in the live Replit workspace.

4. **CrashMonkey/Ace — crash-consistency reference**  
   https://github.com/utsaslab/crashmonkey  
   Use its bounded crash-state enumeration and recovery-check design. A process-kill test is not automatically a power-loss test. Only run against a disposable loopback/device/filesystem that is fully isolated and supported by the current permissions.

5. **libfiu — targeted user-space fault injection**  
   https://github.com/albertito/libfiu  
   Use named deterministic failure points for read/write/fsync/fdatasync/close and allocation failures in the isolated test harness. Its POSIX preload functions can simulate many failures but do not reproduce every kernel/filesystem/device failure. Do not use LD_PRELOAD as a production authority mechanism.

6. **QEMU — full-machine emulator reference**  
   https://gitlab.com/qemu-project/qemu  
   TCG is full-system emulation when the correct system emulator and machine/device model are built. Do not treat QEMU user-mode emulation or a package name as a booted Linux guest. A38.1 found no installed system emulator and no `/dev/kvm`; do not spend the critical implementation window repeating the same unavailable installer path. Use only a pre-existing usable emulator or a source build in temporary storage if its complete build closure is already available without project configuration changes or privilege escalation.

7. **Node.js 26.13.0 SQLite API and source**  
   https://nodejs.org/docs/v26.13.0/api/sqlite.html  
   https://github.com/nodejs/node/tree/v26.13.0/src  
   Use only documented APIs for the same-connection bridge. The Node `Database.loadExtension()` method is the key public API to evaluate; it calls `sqlite3_load_extension()` for the existing connection. Do not use private Node/V8 internals.

8. **SQLite loadable extensions and authorizer**  
   https://www.sqlite.org/loadext.html  
   https://www.sqlite.org/c3ref/set_authorizer.html  
   Use the documented extension entry-point contract, including the supplied `sqlite3 *db` and API routine table. The authorizer is compile/prepare-time and connection-scoped; it does not by itself establish transaction or row authority.

9. **Linux cgroup v2 resource control**  
   https://docs.kernel.org/admin-guide/cgroup-v2.html  
   Use only already-delegated writable controls. `memory.max`, `memory.peak`, `memory.events`, `memory.oom.group`, `memory.swap.max`, and `pids.max` have distinct semantics. Do not mount, reconfigure, or escape the existing hierarchy.

10. **Linux ptrace, statx, fallocate**  
    https://www.man7.org/linux/man-pages/man2/ptrace.2.html  
    https://man7.org/linux/man-pages/man2/statx.2.html  
    https://www.man7.org/linux/man-pages/man2/fallocate.2.html  
    Use these for owned-child tracing, inode/mount identity, and actual file-space reservation semantics. `fallocate` guarantees only the allocation provided by the filesystem layer on which it succeeds; it is not proof of an external cloud provider's physical storage contract.

11. **Replit sandbox engine / storage architecture**  
    https://frontier.replit.com/sandbox-engine-microvms-part-1/  
    Use this to understand that Replit documents MicroVMs, a vhost-user virtio-block backend, remote block I/O, and copy-on-write storage. It does not expose a per-workspace authoritative outer-volume quota or reclamation receipt by itself. Do not infer the exact backing/physical quota of this specific workspace from a public architecture article.

### Upstream adoption and licence gate

- No unpinned `main`, `master`, or moving branch may be used as a dependency.
- Use `git ls-remote`/tags or the GitHub repository metadata to resolve exact commits, then pin the commit in the research receipt.
- Review the exact license for every file copied or adapted. If compatibility is unclear, do not copy the code; translate the relevant design pattern and retain attribution in the research record.
- Do not add CRIU, LTP, xfstests, CrashMonkey, or QEMU as production dependencies.
- libfiu belongs in the test harness only unless a separate Owner decision approves otherwise.
- Keep fetched source in a temporary research directory. Do not modify the application lockfile or project configuration to install tools.

## 9. Exact implementation order and automatic phase transition

Execute without asking the Owner to select technical alternatives already determined by this directive:

1. Reconcile live workspace and preserve current legitimate descendant.
2. Implement U2 Runtime/Mapping supervisor and causal lineage.
3. Implement U2 R3 aggregate resource reservations and hard enforcement where delegated.
4. Implement U2 R5 filesystem reservation and quota-backed scratch manager; identify the outer provider boundary exactly.
5. Integrate actual Owner/Guardian/Worker/Tracer/Broker/Safe Scratch Inspector lifecycle and recovery.
6. Finish catalog, all FK COMMIT routes, phase separation, V1 immutability, and evidence bindings.
7. Run the one final U2 acceptance round. If all mandatory conditions pass, record U2 UNIT CLOSED. Otherwise U2 stays OPEN and continue only with the specific failed source gates; do not activate U3.
8. Immediately after U2 UNIT CLOSED, activate U3 and implement the shared-DSO same-connection authority bridge, Core native host, final guard catalog, G1–G10, loaders, and bypass prevention.
9. Run the one final U3 acceptance round. If all mandatory conditions pass, record U3 UNIT CLOSED. Otherwise U3 stays OPEN and U4 remains inactive.
10. Immediately after U3 UNIT CLOSED, activate U4 and implement real file-backed concurrency, transaction/replay, MAIN/WAL/SHM, fault, crash/recovery, and cleanup qualification.
11. Run the one final U4 acceptance round. If all mandatory conditions pass, record U4 UNIT CLOSED.
12. Perform the final P2.12 source/runtime/evidence/preservation review and record P2.12 CLOSED only if every closure rule is satisfied.

The automatic transition is authorized only after the predecessor is genuinely UNIT CLOSED. It is not permission to start U3/U4 while the prior unit is OPEN.

## 10. Required source delivery — not another planning report

At the end of each implementation wave, deliver the actual complete source files and changes. The delivery must include:

- all changed/new complete source files;
- complete cumulative diff from A38.1 and incremental diff for the current wave;
- exact changed-file list and source byte manifest;
- current HEAD/parent/branch and source identity;
- build/type-check output for the final source;
- the compact final acceptance results for the active unit only;
- raw failure output and earlier failed attempts retained unchanged;
- completed requirement-to-source/evidence crosswalk;
- completed R3 maximum-live/reservation schedule and R5 physical reservation schedule;
- Runtime descriptor/VMA lineage graph and native runtime/dependency manifest;
- Owner/Guardian/Worker/Tracer/Broker lifecycle matrix;
- exact Node executable hash, Node version, SQLite version/source ID, extension/Node-API object hash, kernel, filesystem, mount, and relevant cgroup identity;
- protected/Health/historical/A37/A361/A38 preservation re-hash;
- a deterministic evidence ZIP with full SHA-256 manifest and two identical independently constructed copies.

Do not stop after writing a plan, after compiling one helper, after a narrow test pass, or after a partial checkpoint. Continue to the next allowed implementation step within the currently active unit.

## 11. Final reporting vocabulary

Use only these exact labels:

- `SOURCE COMPLETE` — every required source implementation for the unit is present and reviewed.
- `BUILD VERIFIED` — required build/type checks pass for the stated source identity.
- `TEST VERIFIED` — required acceptance suite passes against that exact final source/runtime identity.
- `UNIT CLOSED` — all source, build, acceptance, resource, preservation, and evidence gates for that unit are complete.
- `OPEN` — any required item remains unresolved.
- `NOT ACTIVATED` — a later unit has not started because its predecessor is still open.
- `UNAVAILABLE` — the environment genuinely does not expose the capability; not PASS.
- `UNKNOWN` — proof is incomplete; not zero and not PASS.

Do not report the number of focused cases as a percent complete. Do not use “nearly closed” to imply closure. Do not convert an unresolved Replit platform boundary into a source PASS.

## 12. Start now

Begin with the live A38.1 descendant reconciliation, then implement the Runtime/Mapping causal supervisor as the first U2 source wave. Work through U2 R3, U2 R5, lifecycle, Safe Scratch Inspector, catalog, and final acceptance. After U2 actually closes, move directly to U3 using the Node public loadable-extension connection bridge described above. After U3 actually closes, move directly to U4.

The Owner does not want another plan-only answer, another repeated probe-only round, or a test-count report. The next deliverable must contain implementation source that advances the actual open gates.

Do not weaken a safety or closure requirement to meet the deadline. If the Replit platform does not expose a required external storage, cgroup, or kernel capability, identify the exact inaccessible fact and keep that gate open while completing every source change that is genuinely possible inside Replit.
