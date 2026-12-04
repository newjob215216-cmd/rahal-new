# RAHAL P2.12 — A38.1 Master Replit-Only Sequential Closure Directive

**Owner-authorized execution directive · Complete remaining U2, U3 and U4 work · Runtime, Mapping, R3 and R5 are mandatory closure requirements · Strict LOCKSTEP · No false PASS**

**Directive identity:** `RAHAL-P212-A38.1`  
**Execution mode:** implementation, qualification, evidence and automatic sequential progression  
**Permitted environment:** current Replit workspace, and only those bounded, isolated test environments that can be created from within that workspace without changing protected Replit configuration or weakening security controls  
**Current accepted checkpoint:** A37.1  
**Required sequence:** `U2 → U2 UNIT CLOSED → U3 → U3 UNIT CLOSED → U4 → U4 UNIT CLOSED → P2.12 CLOSED`

---

## 0. Executive order and outcome

You are directed to execute the remaining P2.12 engineering work, not to write another plan and stop. Your task is to complete all remaining implementation, prove it with source-bound tests, close U2, then automatically continue into U3, close U3, then automatically continue into U4 and close U4. Finish with the complete P2.12 closure evidence package.

This is one sequential authorization. Do not ask the Owner to re-authorize the ordinary technical steps already settled by the accepted contracts, Owner Decision Register, A36.1, A37.1 and this directive. Use engineering judgment to select the safest supported implementation and testing route. Do not ask the Owner to choose between low-level technical alternatives where the existing contract already determines the answer.

The four U2 areas explicitly emphasized by the Owner are mandatory and may not be postponed, converted to documentary-only acceptance, or silently downgraded:

1. **Runtime closure**
2. **Mapping and exact backing-identity closure**
3. **R3 preventive whole-engine memory admission**
4. **R5 preventive whole-engine storage reservation and release**

These four requirements are not the whole U2 scope. Every other open or partial U2 requirement must also close. After U2 is genuinely closed, every U3 and U4 requirement must also close. The desired result is the complete P2.12 gate, not a successful source build, a VM boot, a focused test report, or a polished checkpoint.

The Owner's deadline authorizes efficient execution and parallel work inside the active unit. It does not alter the evidence threshold, authorize unsafe shortcuts, or allow cross-unit work out of order.

### 0.1 Mandatory status vocabulary

For every unit and every requirement, use these statuses distinctly:

- `SOURCE COMPLETE` — every required implementation and integration source change is complete for the approved scope.
- `BUILD VERIFIED` — the exact affected source set builds under the pinned environment and its output is bound to the current source identity.
- `TEST VERIFIED` — the complete mandatory acceptance suite for that unit passes against the exact final source and environment.
- `UNIT CLOSED` — all requirements, tests, evidence bindings, preservation checks and Owner-approved gates for that unit are satisfied.

Never infer one status from another. A build does not prove source completeness. Focused tests do not prove the mandatory suite. A mandatory suite does not by itself close the unit if a requirement or evidence binding remains unresolved.

### 0.2 Automatic progression rule

Proceed without another Owner prompt as follows:

1. Complete U2. Run the final U2 acceptance suite after the final U2 source change. Produce and independently verify the U2 closure receipt. Only if every U2.1–U2.11 gate is closed, record `U2=UNIT CLOSED`.
2. Immediately activate U3. Do not stop to request permission. Complete the final approved guard catalog, same-connection native trusted authority, actual G1–G10 enforcement, real repository loaders and all mandatory U3 tests. Only if every U3 gate is closed, record `U3=UNIT CLOSED`.
3. Immediately activate U4. Complete the actual file-backed native qualification and every mandatory U4 test. Only if every U4 gate is closed, record `U4=UNIT CLOSED`.
4. Verify the full P2.12 aggregate closure conditions and deliver the final evidence package.

This automatic progression is conditional on genuine closure. If U2 is not closed, do not start U3. If U3 is not closed, do not start U4. Do not manufacture a closure receipt to satisfy the requested sequence.

### 0.3 If a hard platform boundary is encountered

Do not stop all productive work at the first failed probe. Continue every independent, safe, permitted task in the active unit. Try the documented alternative investigation paths in this directive. Preserve every failed attempt and its raw output. Do not retry the same blocked syscall or unsupported package installation indefinitely.

If a mandatory proof is impossible from the accessible Replit environment, identify the exact missing primitive or provider-level evidence, demonstrate that the accepted alternatives were evaluated, and keep the affected gate open. Do not invent a substitute contract or downgrade Runtime, Mapping, R3 or R5 to a narrative assurance. Do not activate the next unit while the predecessor remains open.

---

## 1. Live baseline reconciliation and A37.1 evidence

### 1.1 Historical checkpoint facts

A37.1 delivered the following recorded state:

- Branch: `chore/dev-workspace-auth-hardening`
- Preserved HEAD: `f43ebd0d60c6932ea0ff706464f51e291e93276a`
- A37.1 current source identity: `87aa4f5c4370b590ceeb118645e9c8a70ad070bd4a991d3a3b24c19d3f6bfc4e`
- Current source manifest: 215 entries
- A361 source baseline: 206 entries
- A37.1 changed/new source files: 16
- A37.1 ZIP SHA-256: `34a7c52fbff2870b370afa528f946bf355506c96b477ea2577bf5c336eec1ee5`
- A37.1 master directive SHA-256: `5c281f038e082b3eff5e72313b5d1751f34e5f3fe0581690d75b98643dc938f0`
- Protected outside-boundary files rehashed: 4,256
- Protected project pins: 113
- Historical evidence files rehashed: 8,293
- A361 generated payloads preserved: 391

These values are historical anchors. They are not permission to reset the workspace to A37.1.

### 1.2 Start with the live workspace

Before making any source change:

1. Record current branch, HEAD, parent chain, working-tree state and all untracked files.
2. Verify that the live HEAD is A37.1 itself or a legitimate descendant. If it is a later descendant, preserve it and identify its delta. Never reset or overwrite it with an older archive.
3. Reconcile the A37.1 215-entry source manifest, changed-file manifest, protected-file manifest, 113 pins, historical evidence, A361 package and all retained receipts.
4. Independently verify SHA-256 and byte counts. Verify archive paths, file counts and nested archive hashes. Do not rely on a self-reported `PASS` field.
5. Identify any changes made after the A37.1 checkpoint. Review their exact diffs and evidence before accepting them as descendants.
6. Establish a new A38.1 baseline receipt that binds current HEAD, parent, source manifest, source identity, worktree state, toolchain and protected manifests.

If any discrepancy exists, do not erase it. Classify it as expected descendant work, missing file, unexpected mutation, changed evidence, or unexplained divergence. Preserve the original and current evidence. Stop only the operation that depends on an unresolved baseline discrepancy; do not run destructive reconciliation.

### 1.3 A37.1's actual closure state

The following status is the required starting hypothesis to re-verify, not a status to copy blindly:

| Requirement | A37.1 status | Required A38.1 result |
|---|---|---|
| U2.1 physical catalog / retained Owner path | `PARTIAL` | `CLOSED` |
| U2.2 U2/U3 phase distinction | `SOURCE_PRESERVED` | `CLOSED` |
| U2.3 Safe Scratch Inspector | `OPEN` | `CLOSED` |
| U2.4 actual all-actor lifecycle | `OPEN` | `CLOSED` |
| U2.5 Runtime / descriptor / Mapping / COW identity | `OPEN` | `CLOSED` |
| U2.6 R3 whole-engine memory | `OPEN` | `CLOSED` |
| U2.7 R5 whole-engine physical storage | `OPEN` | `CLOSED` |
| U2.8 V1 and unknown/truncated immutability | `PARTIAL` | `CLOSED` |
| U2.9 mandatory integrated acceptance | `OPEN` | `CLOSED` |
| U2.10 final receipt bindings | `CHECKPOINT_BOUND_ONLY` | `CLOSED` |
| U2.11 preservation | `VERIFIED_FOR_CHECKPOINT` | `CLOSED` for final source identity |

A37.1 focused checks included registry, ambiguous-close, unlink, reader-boundary and catalog/backup/native checks. These remain useful regression tests. They are not the final all-actor U2 acceptance suite, and earlier successful runs must be rerun after the final A38.1 code change.

### 1.4 Key source areas to inspect first

At minimum, review the current live descendants of:

- `artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/mappingEvidenceA33.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionMappingA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchProgressA34.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/authorityA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts`
- the complete U2/U3/U4 test, evidence and runner inventory under `scripts/p212/`.

Review exact current source, not only the file names. Confirm all source hashes before and after any isolated test that claims not to mutate them.

---

## 2. Non-negotiable RAHAL and execution boundaries

### 2.1 Project invariants

Preserve the approved architecture and Owner decisions:

- Other apps know the rider. RAHAL knows the motorcycle.
- Simple on the surface. Deep underneath.
- AI explains; Core decides. Evidence proves; History remembers; Catalog defines; Algorithms calculate.
- Motorcycle identity, ownership epochs, provenance, history and Health meaning remain independent of subscription and user convenience.
- Subscription → Effective Commercial State → Entitlement → Capability Access.
- Subscription may control capacity and allowed operations, never motorcycle identity, factual truth, provenance, verification authority, Health meaning or historic authority.
- The Owner Decision Register is authoritative. Replit suggestions and upstream examples are evidence to consider, not Owner decisions.

### 2.2 Absolutely prohibited operations

Do not:

- commit, push, merge, rebase, amend, cherry-pick, reset, revert, clean, force-checkout, change remotes, rewrite history, or promote anything to Main;
- change `.replit`, `replit.nix`, `flake.nix`, package-manager configuration, project workflows, secrets, integrations, deployment settings or environment policy;
- use the Replit Dependencies UI or system installer if it mutates project configuration or restarts a workflow;
- restart API/workflows or terminate unrelated services;
- run migrations, deploy, write to production, access live databases or credentials, or invoke production application write paths;
- weaken, disable, bypass or override seccomp, Yama, ptrace, LSM, AppArmor, SELinux, cgroup, namespace or other host security controls;
- escalate privileges, use `sudo` to obtain a prohibited capability, patch the host kernel, mount privileged filesystems, use `/dev/kvm` without ordinary existing permission, or create an unapproved privileged helper;
- treat `:memory:` SQLite as a replacement for a mandatory file-backed test;
- remove, skip, quarantine, downgrade or rewrite mandatory tests/assertions to make the suite pass;
- fabricate syscall events, resource budgets, actor identities, capacity figures, guest evidence, hashes, or signatures;
- interpret `UNKNOWN`, `UNAVAILABLE`, `REFUSED`, `NOT_TESTED`, `ENOSYS`, `EPERM`, exit 77 or missing data as zero, false, safe, or PASS;
- change a prior Owner semantic decision or infer undefined D9A, Sequence, FK timing, close semantics or guard behavior.

Use only disposable, bounded fixtures in paths explicitly created by the test runner. Every test must have a resource cap and a cleanup/recovery record. Never fill the Replit project volume to force ENOSPC.

### 2.3 Admission remains fail-closed

Until the relevant accepted gates are closed, preserve:

- `applicationAdmission=CLOSED`
- `nativeMaterialization=REFUSED`
- `capacityStatus=NOT_RESERVED`
- `accounting.complete=false`
- trusted Core issuer disabled unless and until its exact same-connection proof is accepted

Do not change these values by editing a report or generating a receipt. They change only through the approved runtime path after the associated proof is complete.

---

## 3. Research and selected engineering resources

Use the following sources as engineering references, not as substitutes for RAHAL-specific proof. Re-check each upstream project's license, maintenance activity, current compatibility, security advisories, relevant issues/PRs and exact source revision before executing or adopting anything. Do not use floating `main`, `master`, latest tags or an unpinned package as evidence. Retain commit IDs and SHA-256 for every file actually used.

### 3.1 Current Replit architecture

**Replit Frontier — Inside Replit's New Sandbox Engine, Part 1: The Path to MicroVMs**  
https://frontier.replit.com/sandbox-engine-microvms-part-1/

This article describes Replit's KVM-backed sandbox architecture, nested virtualization as an intended capability for development environments that launch their own VMs, role-specific process containers and restrictions, and a remote block-storage backend using vhost-user virtio-blk with Copy-on-Write behavior.

Engineering consequences:

1. Replit's platform architecture makes a nested VM a credible route to test, but does not prove that this workspace's process has access to `/dev/kvm`, the necessary device nodes, ptrace, mount privileges or every capability. Probe the exact process context.
2. A37.1 observed no `/dev/kvm` and no installed QEMU system emulator. Re-test from the live workspace. Do not assume the old result is permanent and do not assume the platform-level feature is available to the project role.
3. A guest filesystem's quota and ENOSPC behavior are distinct from the Replit outer remote block-storage quota, COW allocation and physical release. A guest disk-full test cannot independently close outer R5.
4. Do not infer Replit provider quota, remote block count, COW reserve, backend allocation, flush semantics or physical reclamation from `df`, `du`, `statx`, `fallocate` inside the guest, or the article's architecture description.

### 3.2 QEMU full-system testing

Official documentation:

- System emulation: https://www.qemu.org/docs/master/system/
- TCG emulation: https://www.qemu.org/docs/master/about/emulation.html
- Security and least privilege: https://www.qemu.org/docs/master/system/security.html

Use QEMU only if it can be used without changing Replit configuration or host security. Check KVM first; otherwise evaluate a TCG system emulator. TCG can emulate guest CPU instructions in software and is slower. Confirm that the binary actually includes the required system target and TCG accelerator; a `qemu` user-mode binary or an x86-only utility is not a full-system VM.

QEMU must run unprivileged, with only the guest disk, kernel, initrd and required output directory accessible. Use no guest networking unless a specific reproducible test requires it. Do not treat QEMU TCG itself as a security boundary. Apply available process resource limits and namespaces without weakening the existing host policy. The QEMU security documentation explicitly distinguishes its virtualization use case from other TCG/non-virtualization uses; do not rely on QEMU to isolate arbitrary hostile code from the host.

### 3.3 Pinned open-source projects already reviewed in A37.1

These exact commits were recorded in the A37.1 repository review. They are starting points for review, not an endorsement to import or execute them. Reconfirm each immutable source and license before use.

| Project | Reviewed commit | Potential use | Critical limitation |
|---|---|---|---|
| QEMU | `8f66cb79044c370e3813c56ceb7a75a5ca2d0a0e` | Full-system TCG/KVM test VM | Not installed or executed in A37.1; a guest cannot prove Replit outer backing capacity |
| CRIU | `39bdd16e0bcce9fbcfe56b56d8e4073cb06ce7fc` | Process-tree seize/freeze and `/proc` inventory techniques | CRIU is not itself proof of RAHAL's all-actor lineage |
| Linux Test Project | `3b962a950b3f37153a45bf1240d07d73ab07676e` | Kernel syscall conformance tests, including `kcmp` | A37.1's README retrieval failed; privileged tests not executed |
| xfstests | `d07dca72d2455f4ba8c660ad4c008541ccccb707` | Filesystem fault and consistency tests on disposable guest block devices | Destructive tests must never run on the Replit project volume |
| libfiu | `ad7e719abca02b872620354b1e8fdd5f46847e2c` | User-space error-path injection in test-only builds | Does not simulate actual power loss, kernel failure or remote storage loss |
| CrashMonkey / Ace | `27ca57f8cf2760d5d4855e03b8d01f8e5de1628c` | Filesystem crash-consistency workload/replay concepts | Requires VM/kernel-module and cow_ram-style support; kernel compatibility is unqualified |

For each project, complete the review items A37.1 did not complete: relevant release and security history, open and closed issues, pull requests, current compatibility, dependencies, license obligations and the exact files required. If only an idea is used, cite it in the design record and implement RAHAL-owned code. If code is copied or linked, document exact files, hashes, notices, license compatibility, build flags and review. Do not import a large framework simply to claim that an upstream test ran.

### 3.4 Additional authoritative references

**Linux process and tracing**

- `ptrace(2)`: https://man7.org/linux/man-pages/man2/ptrace.2.html
- `kcmp(2)`: https://man7.org/linux/man-pages/man2/kcmp.2.html
- `pidfd_getfd(2)`: https://man7.org/linux/man-pages/man2/pidfd_getfd.2.html
- `/proc/PID/maps`: https://man7.org/linux/man-pages/man5/proc_pid_maps.5.html
- CRIU seize implementation: https://github.com/checkpoint-restore/criu/blob/39bdd16e0bcce9fbcfe56b56d8e4073cb06ce7fc/criu/seize.c
- Linux OverlayFS: https://docs.kernel.org/filesystems/overlayfs.html
- `statx(2)`: https://man7.org/linux/man-pages/man2/statx.2.html

**SQLite**

- Run-time limits: https://www.sqlite.org/c3ref/limit.html
- Hard heap limit: https://www.sqlite.org/c3ref/hard_heap_limit64.html
- Memory allocator and statistics: https://www.sqlite.org/malloc.html
- `sqlite3_status64`: https://www.sqlite.org/c3ref/status.html
- `sqlite3_db_status`: https://www.sqlite.org/c3ref/c_dbstatus_options.html
- Authorizer: https://www.sqlite.org/c3ref/set_authorizer.html
- Commit/rollback hooks: https://www.sqlite.org/c3ref/commit_hook.html
- Defensive configuration: https://www.sqlite.org/c3ref/c_dbconfig_defensive.html
- `trusted_schema`: https://www.sqlite.org/pragma.html#pragma_trusted_schema

**Node.js**

- Pinned qualification docs: https://nodejs.org/docs/v26.13.0/api/sqlite.html
- `node:sqlite` API: https://nodejs.org/api/sqlite.html
- Node-API: https://nodejs.org/api/n-api.html

**Resource accounting and storage**

- cgroup v2: https://docs.kernel.org/admin-guide/cgroup-v2.html
- `fallocate(2)`: https://man7.org/linux/man-pages/man2/fallocate.2.html
- Btrfs quota groups: https://btrfs.readthedocs.io/en/latest/Qgroups.html
- Btrfs qgroup command: https://btrfs.readthedocs.io/en/latest/btrfs-qgroup.html
- XFS quota: https://docs.kernel.org/admin-guide/xfs.html

### 3.5 Research discipline

For each selected technique, write a one-page applicability decision answering:

1. Which exact U2/U3/U4 requirement does this help prove?
2. Which kernel, runtime, filesystem, QEMU and library versions does it assume?
3. What does it prove, and what does it explicitly not prove?
4. Can it run inside this Replit role without privileged operations, project config changes, workflow restart, host policy change or a live application path?
5. Does it run on a disposable bounded fixture?
6. What is the license and source commit?
7. What raw output and source binding will be retained?

A test framework result is not the RAHAL acceptance result. The RAHAL suite must exercise the real RAHAL actors, real registry and file-backed SQLite path, with the actual policy, limits and failure ordering.

---

## 4. Environment capability investigation and test-environment decision

### 4.1 Read-only host preflight

Run a bounded, non-mutating preflight for:

- kernel release, architecture, build identity where available, cgroup and namespace state;
- `/dev/kvm` existence, device type, owner, mode and a permission-respecting open attempt;
- `qemu-system-x86_64` and the actual binary's system target and accelerator list;
- `nix` availability and whether an ephemeral `nix shell` can run without changing repository configuration;
- CPU count, memory limits, `memory.current`, `memory.max`, `memory.peak`, swap, pids limits and actual process limits;
- available scratch directory, filesystem type, mount ID, `statfs`/`statx` information, quota visibility and maximum safe test-image budget;
- seccomp mode/filter count, `NoNewPrivs`, relevant capability sets and ptrace scope, without changing them;
- whether the current user can trace an owned child launched before exec and all controlled descendants;
- `pidfd_open`, `pidfd_getfd`, `kcmp`, `PTRACE_GET_SYSCALL_INFO`, `/proc/PID/fdinfo`, `maps`, `map_files`, `statx` and mount-identity probes.

Every probe must report exact syscall, arguments, PID/TID, return value, errno, kernel/runtime version and timestamp. Never infer the reason for `ENOSYS` without evidence. It may mean unavailable syscall, architecture mismatch, emulation gap or a security filter returning that value. Do not bypass a filter to distinguish these cases.

### 4.2 VM decision order

Use this order:

1. **Existing KVM access**, only if `/dev/kvm` is present and ordinary permissions allow it. Do not change ownership or mode.
2. **Existing QEMU system TCG**, if the correct system-emulation binary and TCG target are already present.
3. **Ephemeral Nix environment**, only if `nix` already works and an immutable, pinned nixpkgs revision can be used in a temporary shell without changing `flake.nix`, `flake.lock`, `replit.nix`, `.replit`, package manifests or workflows. Do not run a floating unpinned package alias as qualification evidence.
4. **Private `/tmp` source build**, only if network, compiler, dependencies, disk and memory budgets are already available. Pin QEMU to a release/commit, verify source and dependency hashes/signatures, build only the required system target with TCG, install only under a fresh private temp path, run unprivileged, and remove only that exact temp tree after preserving its receipt. Do not modify project dependency files.
5. If none is possible, report the precise blocker and continue all U2 work that can be completed safely in the current workspace. Do not claim that a VM exists or that TCG boot was tested.

Do not run apt, apk, yum, dnf, Replit Dependencies or another package manager if it changes project configuration, restarts a workflow or needs prohibited privilege.

### 4.3 Guest image and bounded disk

If a VM can be started safely:

- Use a verified official Ubuntu 24.04 image or a pinned minimal kernel/rootfs accepted for the exact test purpose.
- Verify the image using the official publisher's signed checksum manifest and signing-key identity. Record URL, retrieval time, key fingerprint, signature-validation output, image SHA-256 and image size.
- Pin QEMU version, build options, accelerator, guest architecture, machine type, CPU model, memory, vCPU count, kernel, initrd, guest image and boot command.
- Use a bounded virtual disk. Do not create a sparse multi-gigabyte file and assume that its logical size proves reservation. Before creating the disk, prove the available outer budget is safe. If the outer cap is unknown, do not allocate a large guest image.
- Disable guest networking by default. If network access is needed only to fetch verified sources, use a short-lived bounded fetch phase, preserve the downloaded bytes and hashes, then run tests without network.
- Restrict QEMU to only the disposable image, required kernel/firmware and a dedicated output directory. Use unprivileged execution and available process/cgroup limits.
- Preserve guest image and kernel hashes, QEMU binary hash, QEMU command line, host and guest identity, guest package manifest, mount graph, quotas and raw boot logs.

### 4.4 Host and guest evidence must remain separate

Maintain separate evidence domains:

- Replit outer host and process-container evidence;
- test guest kernel and process-tracing evidence;
- guest virtual block-device and filesystem quota evidence;
- Replit remote backing-storage, quota, COW and physical allocation evidence.

A guest result can prove behavior within that guest. It cannot establish that the Replit outer host exposes the same ptrace or mapping permissions. It cannot establish the Replit remote block-storage service's capacity, reservation, flush or physical reclamation unless independently exposed and measured by an authoritative interface.

Never use guest-only evidence to close a requirement explicitly about the outer Replit storage layer.

---

# PART I — U2: CLOSE EVERY REMAINING REQUIREMENT

## 5. U2.1 — physical catalog, exact schema and retained Owner path

### 5.1 Exact catalog requirements

The previous disposable catalog observed:

- 9 tables;
- 46 explicit indexes;
- 8 primary-key autoindexes;
- 39 foreign-key relationships;
- 0 U3 operational triggers during U2.

Recompute from the current source and exact approved schema. These values are expected reconciliation values, not hard-coded pass criteria if the approved source catalog changes under a legitimate Owner decision. Do not count each row of a composite foreign key as a separate relationship. Report both relationship count and constituent column count.

For all physical objects, record exact SQL and normalized definition, columns, order, collation, uniqueness, partial/index expressions, generated/hidden columns, CHECK constraints, primary keys, FK groups, ON UPDATE/DELETE actions, MATCH mode, deferrability, initial timing and trigger definitions. Use same-engine native inspection on the exact Node-bundled SQLite library pinned for qualification.

### 5.2 Retained Owner path integration

The catalog work is not complete until the actual accepted Owner path is tested end-to-end. Do not prove only a disposable helper that resembles it.

Trace the exact route from real Owner authorization through the actual retained Inspector, lease, Guardian, backup, reader and cleanup/recovery operations. Bind the path to the exact database file and its `MAIN`, `WAL` and `SHM` identity. Confirm the source DB is not mutated by inspection. Prove that the snapshot was obtained through the approved SQLite Online Backup API on the same engine, not by copying a live pathname while writes may continue.

### 5.3 U2 phase boundary

At the end of U2 qualification:

- the actual U2 fixture and Owner path must have zero U3 operational triggers;
- no DML/COMMIT authority or G1–G10 enforcement may be installed prematurely;
- unexpected triggers or guard installations must fail the U2 phase check;
- all future U3 proposals must remain clearly separated from installed U2 schema state.

### 5.4 Required catalog tests

Test exact baseline, missing/extra table, index, autoindex, FK, unexpected trigger, changed column order, changed collation, wrong FK action, wrong FK timing, generated/hidden mismatch, malformed schema and same-engine backup mismatch. Test that the diagnostic itself detects composite FK groups correctly. Preserve all deliberately corrupted disposable fixtures and their hashes.

---

## 6. U2.2–U2.4 — actual Owner / Guardian / Worker / Tracer / Broker / Controller lifecycle

### 6.1 Use the real state machine

Start from the accepted Owner copy state machine and current production source. Do not replace it with a separate helper-only implementation for acceptance. The 18 Registry tests, ambiguous-close regression and five unlink-helper tests from A37.1 are regression tests only. Extend them into an all-actor lifecycle suite that calls the actual retained entry points and observes the real actor processes and files.

Actors to account for, where present in the accepted source:

- Owner;
- Guardian;
- Worker;
- Tracer;
- Broker;
- controller/supervisor;
- recovery actor;
- filesystem/kernel operations that complete an asynchronous or deferred action.

Produce an actor inventory crosswalk from the actual live source. Do not add a fictitious actor to make the table look complete, and do not omit a real process/thread because it is difficult to trace.

### 6.2 Exercise all reachable supported paths

At minimum, test:

1. normal registration and initial intent durability;
2. copy start, partial data, completion and source identity verification;
3. exact byte count, zero-byte file and boundary-size file;
4. short write, interrupted write, failed write and `ENOSPC`;
5. `fdatasync` failure, file `fsync` failure and parent-directory `fsync` failure;
6. close success, close with ambiguous outcome, FD reuse attempt and prevention;
7. unlink success, unlink `ENOENT`, unlink error and delayed deletion;
8. parent-directory sync failure and retry/quarantine state;
9. journal and registry write before/after each durable phase;
10. Owner death before, during and after copy;
11. Guardian death before, during and after intent/cleanup;
12. Worker death during copy, after sync and before durable completion receipt;
13. Tracer death/detach and loss of observation;
14. Broker/controller death and supervision takeover;
15. interrupted recovery, repeated recovery, stale root, replaced root, symlink substitution and inode/mount mismatch;
16. restart with pending intent, incomplete receipt, malformed/truncated registry and unknown version;
17. cleanup with open descriptors in another controlled actor;
18. complete release after every actor has relinquished ownership and all durability requirements have passed.

Inject only in disposable test builds using narrow, source-owned wrappers or failpoint callbacks. Test-only hooks must be compiled out of production builds and their build flags must be explicit. libfiu may be evaluated for user-space injection, but do not import it just to add a dependency. Do not claim user-space injected `EIO` proves actual device power-loss or remote storage errors.

### 6.3 Failure injection matrix

For every reachable syscall or state transition, inject and record applicable outcomes:

- `EINTR`;
- partial write;
- zero-byte write;
- `ENOSPC`;
- `EDQUOT`;
- `EIO`;
- `ENOMEM`;
- `EBADF`;
- permission refusal;
- unexpected `ENOENT`;
- ambiguous `close` outcome;
- process `SIGKILL` between operation and durable receipt;
- controller timeout or actor communication loss.

For every injected failure, test both direct return handling and restart recovery. Confirm no failed operation is silently converted to success. Preserve the raw syscall return/errno, journal state, registry state, file identity, FD inventory, actor PID/TID and final release state.

### 6.4 Durability ordering

Verify the exact source-enforced order for every copy and cleanup path. At a minimum, prove that:

- an intent cannot be considered durable before required file and directory syncs;
- a completed copy is not released before its source and destination identity, bytes and durability receipt are proven;
- unlink is not considered durable before parent-directory sync;
- an ambiguous close is never treated as a confirmed close or retried against a potentially reused numeric FD;
- a quarantine/journal state survives the crashes the protocol claims to survive;
- release of capacity occurs only after file names, descriptors, mappings, in-flight writes, journals and recovery references are all accounted for.

Do not infer physical space release from `unlink()` alone. Reconcile open descriptors, hard links, mappings, snapshots/COW references and provider-level storage accounting.

### 6.5 Required all-actor result

For each actor and scenario, record:

- actor identity, PID/TID, parent and lifecycle epoch;
- source operation and source hash;
- operation entry and successful/failed exit evidence;
- file descriptor number plus descriptor/open-file-description lineage;
- file, mount and mapping identity;
- durable intent/journal state before and after;
- injected failure, if any;
- process exit or recovery event;
- observed bytes and physical release evidence where relevant;
- final state and whether all required resources were released.

A helper regression is not an all-actor lifecycle test. Every row must point to an actual executed test and raw receipt.

---

## 7. U2.5 — Runtime closure, descriptor lineage, Mapping and backing identity

This is a mandatory full closure gate. Do not let a VM boot or a subset of ptrace events be reported as Runtime/Mapping closure.

### 7.1 Diagnose the existing blockers without bypassing them

A37.1 reported:

- owned-child ptrace seize/syscall-stop probes available for a subset;
- `kcmp` returned `ENOSYS`;
- opening `/proc/PID/map_files/...` returned `EPERM`;
- earlier path-display/readlink evidence was insufficient to bind the actual backing object;
- initial inherited FD inventory and `SCM_RIGHTS` transfer lineage remained unresolved;
- `runtimeTraceA28` emitted `interpreterBackingBound=false` and `runtimeClosureComplete=false`;
- private COW and all-actor mapping closure were not proven.

Re-run a small read-only probe once in the live process context, preserving exact results. Determine only what the evidence supports. `ENOSYS` does not prove that a syscall is absent from the host kernel; it may be filtered or unavailable to that execution context. `EPERM` does not authorize bypassing the restriction. Do not change seccomp, Yama, ptrace scope, capabilities, namespaces or LSM policy.

### 7.2 Start before exec and own the full actor tree

The acceptance tracer must start the exact qualification root under control before its first `execve` and capture every process and thread that can own, share, receive or mutate a relevant file descriptor or mapping.

Use supported ptrace options and syscall-stop mechanisms, including where available:

- `PTRACE_SEIZE` and `PTRACE_INTERRUPT`;
- `PTRACE_O_TRACESYSGOOD`;
- `PTRACE_O_TRACECLONE`;
- `PTRACE_O_TRACEFORK`;
- `PTRACE_O_TRACEVFORK`;
- `PTRACE_O_TRACEEXEC`;
- `PTRACE_O_TRACEEXIT`;
- `PTRACE_O_EXITKILL` for the owned disposable test tree;
- `PTRACE_GET_SYSCALL_INFO`.

Track per-TID syscall entry/exit pairing, task epochs, syscall restart, signals, stop types, event ordering, `exec`, exit and reparenting. Never pair events solely by a PID and syscall name. Prove no relevant child escapes the traced tree. If a child cannot be attached or a task is lost, record the observation gap and keep the required closure open.

The tracer itself must be accounted for as an actor and resource consumer in R3. Its output/log buffers must have enforced limits and bounded overflow behavior. If the tracer reaches its event cap, buffer cap or task cap, fail closed instead of truncating silently.

### 7.3 Complete descriptor lineage

Inventory inherited descriptors before the root executes. Track all successful descriptor creation, inheritance, duplication, transfer, closure and unsharing, including where relevant:

- `open`, `openat`, `openat2`, `creat`, `memfd_create`;
- `close`, `close_range` including `CLOSE_RANGE_UNSHARE`;
- `dup`, `dup2`, `dup3`;
- `fcntl` descriptor duplication and relevant flag changes;
- `fork`, `vfork`, `clone`, `clone3` with `CLONE_FILES` and related flags;
- `execve`/`execveat` and close-on-exec behavior;
- `pidfd_open` and `pidfd_getfd`;
- `sendmsg`/`recvmsg`, `SCM_RIGHTS`, `MSG_CMSG_CLOEXEC`, `MSG_CTRUNC`, multiple control messages and partial/truncated ancillary data;
- any `io_uring` or asynchronous path that can create, receive, use or close descriptors.

For every descriptor, distinguish a numeric FD from the underlying open file description. Reuse of the same inode or pathname does not prove the same open file description. Track successful syscall exits and kernel-returned descriptor numbers. Pin the exact originating object before a descriptor may be closed or reused.

The current tracer marks SCM_RIGHTS as unresolved. Close this gap by observing both sender and receiver under control, capturing the ancillary payload before `sendmsg`, the successful send result, the successful `recvmsg` result and receiver-assigned FDs, and tying each received FD to the sender's pinned originating open file description. Handle truncation, malformed/unsupported control messages, process death and socket closure. If any transfer cannot be paired unambiguously, the table remains uncertain and the proof remains open.

If an FD or actor predates the tracer and no exact inherited inventory exists, do not infer it from a later `/proc` snapshot. Start the controlled tree before those descriptors are created or retain an explicit unresolved status.

### 7.4 Complete mapping and backing-object lineage

Track all successful memory mapping and permission transitions, including:

- `mmap` and its file FD, offset, length and flags;
- `mremap`, including `MREMAP_DONTUNMAP` and moves/splits;
- `munmap`;
- `mprotect` and `pkey_mprotect`;
- `msync` and relevant `madvise` modes;
- `fork` inheritance and `CLONE_VM` sharing;
- file truncation, hole punching, allocation and backing-object changes that affect mapped ranges;
- `MAP_SHARED`, `MAP_PRIVATE`, anonymous, memfd, deleted/unlinked and shared-memory mappings;
- COW transitions after fork or private writes;
- VMA split/merge, aliasing, protection escalation and any writable mapping route.

Bind syscall entry to the exact source FD and `statx`/`fstat` identity, then bind the successful syscall exit to the returned virtual range and offset. Reconcile the process's actual VMA inventory (`/proc/PID/maps`, `smaps`, `map_files` where allowed), device/inode/offset, permissions, mount ID, file identity and subsequent mutating syscalls.

Do not use `readlink()` text as proof of backing identity. Do not assume `st_dev` and `st_ino` alone prove the ultimate layer on OverlayFS. Inspect mount topology, mount IDs, OverlayFS layers and xino behavior where accessible. If the underlying remote object or layer identity is not exposed, state that exact limitation.

Do not claim a file-backed mapping remains immutable after `MAP_PRIVATE` or fork. Track the original file-backed VMA separately from private COW pages and prove the protection and lineage of every accepted transition. Any route that may turn a read-only scratch mapping writable must be denied or fully traced and qualified under the approved contract.

### 7.5 If `kcmp` is not available

A missing `kcmp` result is not a pass and not automatically a permanent dead-end. Evaluate a complete causal-provenance proof:

1. Trace the source open before the FD is shared.
2. Prove each fork/clone/dup/SCM_RIGHTS/pidfd transfer event and its successful exit.
3. Preserve the exact originating file description through each event.
4. Prove no unobserved descriptor-table sharing, transfer, inheritance or replacement can occur.
5. Prove every relevant actor remained under observation from before the first relevant operation until its last possible use.
6. Corroborate with read-only `/proc`, `fdinfo`, `statx`, `fstat`, mount identity and VMA records where permitted.
7. State the exact causal proof scope and enumerate every unobservable syscall or event class.

`F_OFD_GETLK` may be investigated only as a supplementary diagnostic on a separate disposable file, after the file identity and independent open descriptions are known. Do not lock or mutate RAHAL application files merely to test OFD semantics. OFD locks do not replace complete descriptor lineage or prove a VMA backing path.

If any descriptor path, actor, transfer route or mapping mutation remains unobserved, the causal proof is incomplete. Do not change `UNKNOWN` to `NOT_SHARED` or PASS.

### 7.6 Runtime closure and loaded-code identity

Bind the exact running runtime, not only the `node` pathname:

- executable inode/hash and ELF build identity;
- interpreter (`PT_INTERP`) identity and actual loaded interpreter mapping;
- `AT_BASE` and `AT_ENTRY` where available;
- every mapped shared object, libc, libatomic, SQLite and N-API/native extension;
- resolved loader paths, actual opened descriptors, mapping ranges and file hashes;
- environment variables that affect loading, including `LD_LIBRARY_PATH`;
- process start arguments, environment digest and runtime flags;
- kernel and architecture identity;
- source module execution identity and all module/native extension inputs.

A37's current frozen qualification baseline is Node `v26.13.0` with bundled SQLite `3.54.0`. Do not silently change the qualification baseline during this closure run. Node `v26.13.1` was released on 2026-11-11 as a security release and updates SQLite to `3.54.1`. Record a separate security-delta assessment and identify the production update decision needed, but do not mix a runtime/SQLite update into the current qualification without a separately approved baseline change and complete requalification. Qualification pinning is not production security approval.

### 7.7 Runtime/Mapping closure receipt

The receipt must include:

- exact root, actor tree and all TIDs;
- all syscall classes and event counts;
- task/FD-table/mmspace identity graph;
- inherited FD inventory;
- all descriptor transfer and closure pairings;
- all mmap/mremap/mprotect/pkey/munmap events;
- all VMA records and file identity bindings;
- mount/OverlayFS identity details and known limitations;
- every loaded ELF/DSO/N-API/SQLite object with hash;
- tracer source/build/runtime/kernel identity;
- ptrace option set and probe results;
- raw event stream hash and loss/overflow counters;
- every unsupported syscall, denied permission, escape or unresolved event;
- a machine-checkable `runtimeClosureComplete` and `mappingClassification` derived from the evidence, not hand-edited.

Only a complete, no-gap proof of every relevant actor, descriptor, VMA and backing object can close U2.5. A guest qualification may close guest-scoped behavior but does not erase host-scoped gaps.

---

## 8. U2.6 — R3 preventive whole-engine memory budget and admission

R3 must become a finite, preventive, source-enforced bound across the entire live engine. A list of observed allocations, a cgroup graph, a successful sample run or a post-hoc high-water mark is not sufficient.

### 8.1 Rebuild every source row

Start from all 184 rows in the A37.1 R3 matrix. Reconcile them against the complete current source and all transitive source dependencies. Do not silently delete, merge or mark rows out of scope. Add new rows for every additional A37/A38 allocation, queue, cache, copy, parser, descriptor metadata, registry state, journal, trace buffer, recovery object, temporary database object and error-retention object.

Explicitly investigate A37.1's additional unknowns:

- memory retained by `object_close_uncertain37` and its recovery/error state;
- every retained error or exception path after `closeFiles`;
- every Worker/Owner/Guardian/Tracer/Broker/controller object that can coexist;
- SQLite `sqlite3_column_bytes` and conversion behavior, which may allocate before a post-conversion bound is checked;
- Node Buffers, external ArrayBuffers, V8 old/young generation, N-API allocations, native heaps, SQLite allocations and page caches;
- duplicate copies between native, Node, JSON serialization, IPC and evidence/report layers;
- simultaneous main/WAL/SHM, online-backup, statement and recovery buffers.

### 8.2 Required fields per resource

For every resource, record:

- source file, function, source line/range and source hash;
- allocation class and allocator;
- maximum payload per instance;
- maximum metadata/allocator overhead per instance;
- maximum instance count, derived from enforced code/actor admission;
- actor/process/connection scope;
- lifetime start, end and every state transition that releases it;
- all phases in which it can coexist with other resources;
- whether the size is a hard code-enforced maximum or only an observed value;
- pre-allocation admission check and the code path that refuses over-limit input;
- release proof and restart/death behavior;
- test IDs for max, max+1, concurrency, error and delayed-release boundaries.

`UNKNOWN`, blank, missing, unmeasured, estimated, sample-derived or assumed values must remain explicitly unknown. A missing maximum is not zero. A source comment is not an enforced maximum.

### 8.3 Derive the whole-engine peak

Produce a phase-aware upper-bound calculation. At minimum, derive:

`R3_peak = fixed_runtime_and_engine_base + max_over_all_reachable_phase_overlaps(sum(resource_max_i × maximum_live_instances_i + proven_metadata_max_i))`

The exact calculation may be more detailed, but it must include all simultaneous actor/process/connection lifetimes and all shared/duplicated allocations. Do not assume two lifetimes are mutually exclusive unless source-enforced synchronization proves they cannot overlap. Show the proof for every exclusion from a peak phase.

For each resource, distinguish:

- maximum live bytes;
- reserved but not-yet-materialized capacity;
- transient copy/serialization bytes;
- allocator overhead;
- memory mapped but not resident;
- resident dirty/private COW pages;
- shared pages and page-cache memory;
- external Node/native memory;
- SQLite heap and page-cache pools;
- kernel/task/FD/VMA bookkeeping;
- diagnostic/tracer memory.

A process `rss` sample is not the whole-engine bound. A cgroup high-water mark is useful corroboration but is not a substitute for the source-derived bound.

### 8.4 Preventive admission controls

Implement enforceable controls before allocation/materialization:

- hard maximums on rows, cells, SQL length, BLOB/text length, JSON input, registry bytes, trace events, IPC frames, queue depth and concurrent work;
- fixed or bounded pools wherever possible;
- concurrency admission before spawning another actor or opening another connection;
- a reservation/accounting object that atomically accounts for all active and pending obligations;
- denial before allocation if the requested obligation would exceed the remaining capacity;
- bounded streaming for large input rather than whole-object copies;
- guaranteed release only after descriptors, mappings, actors, temp files and recovery state have been relinquished.

No Boolean or JS-only flag may be the sole proof of an allocation reservation. The authoritative counter must be owned by the accepted Core/native path and tied to the actual resource lifecycle.

### 8.5 SQLite and Node memory controls

Investigate and use only verified controls that apply to the exact SQLite connection and build:

1. Set `sqlite3_limit()` values on the exact connection before preparing the relevant statements and before untrusted data can be read. Read every limit back. At minimum review `SQLITE_LIMIT_LENGTH`, `SQLITE_LIMIT_SQL_LENGTH`, `SQLITE_LIMIT_COLUMN`, `SQLITE_LIMIT_EXPR_DEPTH`, `SQLITE_LIMIT_COMPOUND_SELECT`, `SQLITE_LIMIT_VDBE_OP`, `SQLITE_LIMIT_FUNCTION_ARG`, `SQLITE_LIMIT_ATTACHED`, `SQLITE_LIMIT_VARIABLE_NUMBER` and trigger depth as applicable.
2. `SQLITE_LIMIT_LENGTH` bounds string/BLOB values and encoded row size, but it is not proof of the whole process memory bound.
3. Investigate `sqlite3_hard_heap_limit64()` only after proving memory-status accounting is enabled and no alternate `SQLITE_CONFIG_PCACHE2` or separately allocated `SQLITE_CONFIG_PAGECACHE` pool bypasses the heap limiter. Read the hard limit back. If those preconditions cannot be proven, do not treat the hard limit as enforced.
4. Record `sqlite3_status64()` global allocator metrics and `sqlite3_db_status()` per-connection metrics including cache, schema, statement and lookaside use. These are measurements and corroboration, not preventive caps by themselves.
5. Keep `SQLITE_DBCONFIG_DEFENSIVE` enabled and `SQLITE_DBCONFIG_TRUSTED_SCHEMA` disabled where required by the approved security design. Read back settings.
6. Do not call `sqlite3_column_bytes()` after an unbounded conversion and then claim the check prevented allocation. Determine the SQLite storage class before conversion, use the pre-set connection limits and, for BLOBs where appropriate, use bounded incremental blob reads. Do not materialize a large complete value just to reject it afterward.
7. For Node, account separately for V8 heap, Buffers/ArrayBuffers, N-API and native allocations, Worker memory and external memory. `--max-old-space-size` does not cap all native/external memory. Worker `resourceLimits` do not cap other processes or external SQLite pools.
8. If cgroup v2 is available, record `memory.max`, `memory.current`, `memory.peak`, `memory.swap.max`, `pids.max` and all descendants. Use limits only where ordinary permission and existing policy allow. Do not create or rewrite a host cgroup to evade Replit controls.
9. Use `RLIMIT_AS`, `RLIMIT_DATA`, `RLIMIT_NOFILE`, `RLIMIT_FSIZE`, `RLIMIT_NPROC` or other limits only where compatible with the accepted runtime and exact source contract. Read them back and test their real behavior. Do not treat a resource limit that is inherited by only one of several actors as a whole-engine limit.

### 8.6 Mandatory R3 tests

- every resource at exact maximum and maximum-plus-one;
- all maximum concurrency combinations proven reachable by source;
- the maximum phase overlap;
- delayed close/release and retained errors;
- Owner/Guardian/Worker/Tracer death at each point with resources still accounted;
- `ENOMEM` or equivalent bounded-allocation refusal before partial materialization;
- failed/short read and failed serialization;
- SQLite giant BLOB/text, invalid type and conversion boundaries;
- SQLite hard-limit conditions enabled/disabled in a disposable diagnostic build to prove the guard fails closed when its prerequisites do not hold;
- verify exact peak accounting against runtime telemetry without using telemetry to replace the source-derived maximum;
- confirm no resource is released twice or forgotten after recovery.

### 8.7 R3 closure conditions

R3 closes only when every row has finite source-backed maximums, enforced instance limits, bounded overhead, phase overlap, refusal-before-allocation and tested release semantics; the whole-engine peak is finite; preventive admission enforces it before materialization; and all mandatory R3 tests pass against the final source. If a single required maximum or overhead remains unknown, R3 remains OPEN.

---

## 9. U2.7 — R5 preventive whole-engine storage reservation, quota and physical release

R5 must prove both logical whole-engine capacity and the physical storage boundary the approved contract requires. It is not enough to test that a directory exists, `statx` returns a mount ID, `fallocate` succeeds for a small file, or a guest filesystem returns `ENOSPC`.

### 9.1 Reconcile all ten storage obligations

Use the A37.1 10-term R5 inventory and reconcile each source obligation:

1. `MAIN`
2. `WAL`
3. `SHM`
4. `SQLiteTemp`
5. `WorkerFiles`
6. `Scratch`
7. `Registry`
8. `CleanupJournal`
9. `RecoveryMetadata`
10. `OtherBoundedArtifacts`

For each, derive maximum size, maximum instance count, metadata overhead, lifetime, overlap, snapshots/COW references, deletion behavior and whether it shares a quota domain with another obligation. Include database page growth, journal/WAL checkpoints, backup temporary space, rename overlap, retained descriptors and recovery artifacts.

### 9.2 Identify the exact storage layers

For every relevant path and open descriptor, capture:

- absolute path and canonicalization result;
- opened FD identity, `statx` mask, device, inode, mount ID and unique mount ID if supported;
- filesystem type, mount source/options, mount namespace and mount graph;
- `statfs`/`fstatvfs` total/free/available blocks and inodes;
- `st_blocks`, FIEMAP/extent information where accessible;
- user/group/project quota and hard/soft limit, enforcement state and remaining quota;
- OverlayFS lower/upper/work directories and COW behavior if the path is on OverlayFS;
- Btrfs qgroup referenced/exclusive limits, parent groups, quota enablement, rescan/inconsistent status and metadata accounting gaps if Btrfs is involved;
- XFS project quota details if XFS is involved;
- remote block-volume or Replit provider identity, logical/physical capacity, outstanding reservation, COW/shared blocks, metadata overhead and release telemetry if an authoritative provider interface exposes them.

Do not assume the workspace filesystem type. Do not assume that the guest disk filesystem equals the Replit outer storage. Do not infer quota enforcement from a quota display if the relevant quota feature is disabled or inconsistent.

### 9.3 Reservation semantics

Derive a finite R5 upper bound from the ten terms and all simultaneous phases. The reservation must be enforceable before creating or materializing the obligations. It must account for:

- peak live file bytes;
- WAL and rollback/journal growth;
- backup/snapshot copies;
- simultaneous source and destination copies;
- temporary and worker output;
- registry/journal/recovery records;
- directory, inode, checksum and filesystem metadata;
- block allocation units and worst-case rounding;
- COW/snapshot sharing and unsharing;
- delayed physical reclamation after unlink;
- file descriptors, mappings, hard links and open unlinked files;
- reserved headroom mandated by the accepted contract, with the exact reason and source of any headroom value.

`posix_fallocate()` or `fallocate()` guarantees only the requested range on the filesystem that services that call, subject to the documented semantics. It does not automatically prove remote provider capacity, all quotas, CoW reservations, metadata overhead or another mount's capacity. Record exactly what it proves.

If Btrfs qgroups are used, prove quota is enabled and consistent. Distinguish referenced from exclusive bytes. Do not assume exclusive bytes equal reclaimable capacity. If OverlayFS or remote COW is present, identify the upper allocation layer and the provider reservation semantics. If any layer cannot be observed, do not state that the entire storage obligation is reserved.

### 9.4 Safe guest ENOSPC and EDQUOT

If a guest environment exists and sufficient outer capacity has first been proven:

- create one dedicated, bounded, disposable guest block device with a source-derived size cap;
- verify the virtual image's real allocated blocks, not only its logical size;
- create a guest filesystem with a hard enforced quota or fixed-size device;
- execute RAHAL's actual Owner/Guardian/Registry/SQLite code against that file-backed test volume;
- trigger `ENOSPC` and `EDQUOT` at each supported write/allocation phase;
- verify short-write, sync, journal, quarantine, close and recovery behavior;
- restart the guest or kill the test processes at the required crash boundaries;
- verify consistency, immutability, exact resource release and no unbounded expansion;
- remove the disposable guest disk only after its evidence and exact file identities have been saved.

Never induce ENOSPC by filling the Replit project volume. Never create an arbitrarily large VM disk when outer capacity is unknown. If outer capacity cannot be proven before guest image allocation, use only safe bounded diagnostics and keep the outer R5 gate open.

### 9.5 Prove physical release

A logical unlink is not physical release. Test release after:

- all FDs closed;
- all mappings removed;
- all hard links removed;
- parent directory synced;
- journals and registry references resolved;
- snapshots/COW references reconciled;
- delayed filesystem cleanup completed;
- provider-level release observed if the accepted contract requires external physical release.

Distinguish `unlink completed`, `directory entry durable`, `filesystem blocks reclaimable`, `quota counters reduced`, and `remote provider capacity returned`. Do not collapse these into one status.

### 9.6 R5 closure decision

R5 may close only when all ten terms have finite hard maximums and instance counts, all quota/metadata/COW domains are bound, preventive reservation is enforceable before materialization, bounded `ENOSPC`/`EDQUOT` behavior passes, release/recovery is proven, and the evidence satisfies the accepted R5 contract.

If Replit's remote block-storage service does not expose an authoritative capacity/quota/reservation/reclamation interface sufficient for the accepted outer-storage requirement, record the exact inaccessible layer and keep R5 OPEN. Do not substitute guest evidence. Do not invent a provider number. Do not modify the accepted R5 definition to make the accessible evidence appear sufficient.

---

## 10. U2.8–U2.11 — immutability, receipt binding, preservation and final acceptance

### 10.1 V1 and unknown-version immutability

Extend A37.1 focused immutability cases into the final integrated suite. Test:

- V1 receipts and their bytes remain unchanged;
- unknown versions are refused without rewrite;
- truncated, malformed and conflicting registry payloads are quarantined or refused according to the accepted contract;
- no migration, normalization or partial overwrite silently mutates historical bytes;
- retries cannot turn a refused legacy artifact into a newly accepted artifact;
- every refusal preserves the original data and produces a durable, source-bound reason.

### 10.2 Final receipt binding

The final U2 acceptance receipt must bind:

- final source identity and full source manifest;
- branch, HEAD and parent chain;
- compiler, linker, build scripts and flags;
- Node executable, bundled SQLite source ID and all native dependencies;
- kernel, architecture, seccomp/ptrace environment and capabilities;
- guest image, kernel, QEMU binary/config if used;
- filesystem, mount, quota, COW and storage identities;
- fixtures, fixture manifests and pre/post hashes;
- exact commands, exit codes, raw stdout/stderr and timestamps;
- test inventory, test count, all skipped/blocked tests and reasons;
- all failure injections and recovery results;
- R3/R4/R5 matrices and machine-readable derived state;
- protected and historical preservation receipts.

A receipt from an earlier source identity is historical evidence only. Reuse only when the source/runtime/environment binding is proven identical and the relevant contract allows reuse. Otherwise rerun.

### 10.3 Preservation

Re-hash the complete protected outside-boundary inventory, all 113 pins, all historical evidence, A361 and A37.1 generated payloads. Compare with the immediately reconciled baseline and preserve all receipts, including failures. No missing file may be declared preserved by reference to a previous checkpoint if it is not rechecked at the final source boundary.

### 10.4 Mandatory U2 acceptance suite

After all U2 source changes stop, run one final, complete, source-bound suite. It must include:

1. exact catalog and retained Owner path;
2. Safe Scratch Inspector main/WAL/SHM and same-engine backup;
3. actual all-actor lifecycle and every reachable supported copy/cleanup route;
4. Owner/Guardian/Worker/Tracer/Broker/controller loss, interruption, restart and recovery;
5. short write, zero write, EINTR, EIO, ENOSPC, EDQUOT, ENOMEM, sync failure, close ambiguity, unlink and directory-sync failures;
6. descriptor lineage, SCM_RIGHTS, task sharing, mapping, COW and exact backing identity;
7. full loaded runtime/interpreter/native dependency closure;
8. whole-engine R3 formula, finite max, enforced admission and concurrency tests;
9. whole-engine R5 reservation, quota/COW/metadata, isolated ENOSPC/EDQUOT and physical release proof;
10. V1/unknown/truncated immutability;
11. U2/U3 phase separation with zero U3 operational triggers;
12. final preservation and final receipt/hash verification.

No mandatory tests may be deferred beyond U2 closure. No mandatory test may be replaced with a mocked actor, synthetic proof flag, `:memory:` database, helper-only test or documentation assertion.

### 10.5 U2 closure gate

U2 closes only if all U2.1 through U2.11 requirements are closed; Runtime and Mapping are proven; R3 and R5 are finite, preventive and source-enforced; every mandatory test passes; final receipts bind one exact source and environment; preservation is verified; no required unknown remains; and all existing fail-closed boundaries are respected.

If a requirement is not proven, set it `OPEN` or `BLOCKED` with the exact missing evidence. Do not mark `UNIT CLOSED`.

Only after the U2 closure receipt has been independently validated may U3 start.

---

# PART II — U3: FINAL GUARD CATALOG, TRUSTED NATIVE AUTHORITY AND G1–G10

## 11. U3 activation gate and baseline

Do not touch U3 implementation until U2 has a genuine final `UNIT CLOSED` receipt. On activation, record the U2 closure receipt hash, final source identity, catalog identity and phase-transition receipt. Verify that no U3 operational triggers were installed during U2.

Immediately after that verification, continue U3 in this same execution. Do not ask the Owner to send another prompt.

### 11.1 U3 source baseline to reconcile

Review actual current descendants of:

- `authorityA28.node.c` and `.h`;
- `connectionHostA29.node.c`;
- `privateConnectionA29.node.ts`;
- `guardAuthority.node.ts`;
- `guardCatalog.node.ts` and tests;
- `guardResponsibilities.node.ts`;
- `guardSpecification.node.ts` and tests;
- `operationLoaderA28.node.ts`;
- `operationRegistryA29.node.ts`;
- `operationBoundaryA29.node.ts`;
- `mutationCompilerA28.node.ts`;
- `operationalMutationContract.node.ts`;
- the real repository loaders and every call site that can reach the Store connection.

Verify current source, tests and package versions. Do not rely on A361 source excerpts if later descendants changed the implementation.

### 11.2 Current known architectural gap

The previous source evidence established:

- `authorityA28.node.c` has an SQLite loadable-extension base, native authorizer, commit/rollback hooks, per-connection context and a `SQLITE_INNOCUOUS` function.
- `rahal28_bind_trusted_host()` had no production caller.
- `connectionHostA29.node.c` had a Node-API object-identity host but `prepare()` deliberately returned `TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED`.
- `privateConnectionA29.node.ts` retained the Store connection but refused DML/COMMIT.

This is not an active trusted Core authority bridge. A stub, a function name, a JS wrapper or a successful addon build is not proof.

---

## 12. U3.1 — final Guard Catalog using Owner-approved semantics

### 12.1 Reconcile the proposal inventory

A361 recorded 27 U3 proposal definitions, while the historical Owner register includes 28 proposal records. Reconcile every record, including any alias, duplicate, compatibility fallback, superseded proposal or historical proposal that does not map one-to-one to a current source definition.

For every proposal, record:

- historical identifier and exact source/catalog definition;
- current owner decision reference and exact wording;
- `RETAIN`, `REPLACE`, `DROP`, `DEFER` or `DENY_ONLY_COMPATIBILITY` state as supported by the Owner Register;
- the final guard identifier, SQL condition, table/column/event, timing and transaction boundary;
- the actual loader/operation path that invokes it;
- whether any semantics remain unresolved;
- tests that prove expected allow and deny behavior.

Do not resolve a missing policy by guessing. Do not assume the historical fallback `A20_FAIL_CLOSED_FALLBACK` is the final operational guard set. A denial-only compatibility fallback is not a substitute for the final G1–G10 design.

### 12.2 Final catalog consistency

Derive one immutable approved guard catalog from the reconciled Owner decisions. Validate:

- no unapproved guard is active;
- no required approved guard is absent;
- no duplicate/conflicting guard definitions exist;
- SQL object names, operations, table aliases, columns, constraints and ordering are exact;
- trigger phases and deferred/immediate behavior match the approved contract;
- all foreign-key actions and transaction semantics are independently tested;
- catalog hash and generated SQL are deterministic;
- the physical installed schema matches the final catalog exactly.

Where the Owner Register or accepted P2.12 contract is incomplete on a material semantic choice, keep that specific guard blocked and continue independent U3 work. Do not ask the Owner to choose an implementation detail already established in the register. Request a decision only if an actual policy meaning is absent and cannot be derived from any approved source.

---

## 13. U3.2 — trusted Core authority on the exact same SQLite connection

This is a critical architecture gate. Solve it as a native authority and connection-identity problem. Do not produce a JavaScript-only approximation.

### 13.1 Supported API investigation

Study the pinned Node `node:sqlite` APIs and SQLite extension mechanisms. For the frozen qualification Node v26.13.0, public class names are `Database` and `Statement`; `DatabaseSync` and `StatementSync` are deprecated aliases. Keep all code and tests on the accepted pinned runtime unless a separate Owner-approved security/update decision changes the qualification baseline.

Investigate these supported mechanisms in the exact version:

- public Node `Database.loadExtension()` and the SQLite extension entry point;
- extension initialization callback receiving the actual `sqlite3*` for the exact connection;
- native `sqlite3_set_authorizer`, `sqlite3_create_function_v2`, commit/rollback hooks and database configuration on that same handle;
- Node-API stable ABI (`node_api.h`) rather than private V8/Node internals;
- public `Database.setAuthorizer()`, defensive settings and trusted-schema controls;
- all authoritative Store connection constructors, clones, wrappers and loaders.

The SQLite extension init callback can be attached to the database connection that loads the extension. Prove that the callback receives and configures the exact connection that the actual Store uses. An independent connection with the same filename, schema or engine version is not the same connection.

### 13.2 Candidate architecture analysis

Evaluate at least these candidate paths with source/API evidence:

**Candidate A — extend the exact `node:sqlite` Store connection.**

Use only documented public `Database` operations to load a pinned, hash-verified native extension on the already-created Store connection. In the extension entry point, install the native authorizer, defensive database settings, trusted-schema controls, and any required native hooks on the exact `sqlite3*` passed by SQLite. Prove the callback runs on the one Store connection, and prove no second connection is created.

This may solve installation of connection-specific SQL controls. It does not automatically solve secure identity of the Core caller. A SQL function callable by arbitrary code is not a trusted Core capability merely because it lives in a native extension.

**Candidate B — a documented Node-API native host that owns the exact connection.**

Investigate whether the whole Store connection can be created and owned by a stable Node-API addon that exposes opaque typed operations to Core, without creating a second SQLite connection or changing the accepted Store identity contract. It must use the same pinned SQLite engine/source ID and must become the sole authoritative connection if this path is contract-compatible.

Do not use private `Database` internal properties, guessed V8 layouts, Node internal headers, C++ symbols, private symbols, raw object-memory scans, pointer arithmetic, `napi_unwrap` on a built-in object that is not a documented N-API wrapper, or assumptions about ABI internals.

**Candidate C — exact-connection extension-to-native issuer handshake.**

Determine whether a secure supported handshake can bind the extension's `sqlite3*` to an opaque native host capability with unforgeable connection identity and Core call provenance. The proof must show that untrusted SQL, arbitrary JavaScript, another connection and a forged value cannot invoke the issuer. A SQL UDF alone is insufficient because SQL callers on the connection may invoke it. A string token, random token, Boolean, WeakMap, closure secret or HMAC-only claim is not enough unless the accepted contract explicitly permits it and its threat model is proven.

Do not decide that a candidate works based on a stub. Prototype it in an isolated file-backed fixture and capture same-connection identity from the extension callback, exact native caller identity, wrong-connection refusal and arbitrary-SQL bypass attempts.

### 13.3 Prohibited bridges

Never use:

- private V8 layouts or offsets;
- private Node C++ internals or unsupported exported symbols;
- guessed `sqlite3*` extraction from the `Database` JavaScript object;
- memory scanning, pointer arithmetic or undocumented native fields;
- a second SQLite engine or shadow Store connection to pretend it is the same connection;
- JavaScript Boolean authority;
- WeakMap membership as the sole native authority proof;
- caller-supplied identity strings, tokens or HMAC signatures as the only trust boundary;
- an unrestricted extension SQL function that self-issues capabilities;
- `trusted_schema=ON` to make a guard pass;
- a mocked native callback, fabricated `sqlite3*`, or test-only connection used as production evidence.

### 13.4 Authorizer and hook limitations

Do not overstate SQLite mechanisms:

- `sqlite3_set_authorizer` and Node `Database.setAuthorizer()` are invoked while SQL statements are prepared/compiled. They are not a general row-level or transaction-time trusted-principal mechanism.
- Authorizer callback behavior must be non-reentrant and must not try to run SQL on the connection during prepare.
- SQLite commit hooks are non-reentrant. The callback must not execute SQL. A nonzero result converts COMMIT into ROLLBACK.
- Rollback hooks are not guaranteed for every automatic rollback caused by connection close.
- `trusted_schema=OFF` limits use of non-innocuous functions in schema contexts. It does not authenticate the Core caller.
- Defensive mode blocks specific dangerous database features but is not a substitute for G1–G10.
- Foreign-key checks and deferred constraints must be validated at the actual required transaction boundary; a static foreign-key list does not prove timing.

### 13.5 Native issuer acceptance

The native trusted authority bridge is proven only if:

1. the actual Store connection identity is established;
2. native control binds to that exact same connection;
3. only the trusted Core path can issue or use the accepted authority capability;
4. another JS caller, SQL statement, connection, worker, extension, replayed/stale object or forged parameter cannot impersonate Core;
5. every loader and operation path uses that exact authority boundary;
6. connection close, error, rollback, re-open and replacement invalidate stale authority safely;
7. actual file-backed tests prove the accepted state transition and all negative bypasses;
8. runtime, source, module and SQLite engine versions are bound to the receipt.

If no public, supported and auditable design can meet the accepted constraints, retain `trustedCoreIssuer=DISABLED`, keep the U3 authority gate open and report the exact failed candidates and supporting evidence. Do not fake a bridge for the deadline. Continue independent U3 tasks that do not depend on the blocked authority path, but do not claim U3 closure and do not start U4.

---

## 14. U3.3 — actual loaders, operation plans and G1–G10 enforcement

### 14.1 Real path inventory

Inventory every supported path that can mutate or authorize Store data. Include every actual repository loader, worker entry point, operation registry, mutation compiler, fallback, retry path, repair/recovery path and direct SQL caller. Start from source imports/call graph and prove the deployed/runtime module load path.

A loader is not authoritative because its filename or type says so. Prove it is the path called by the actual application and that every supported mutation reaches the accepted native authority gate before any unauthorized SQL or state transition.

### 14.2 G1–G10 implementation

Implement the final Owner-approved G1–G10 guard set using the exact approved semantics. For each guard, specify:

- guard ID and Owner decision;
- table/row/operation/event;
- predicate and immutable facts used;
- trigger type and timing;
- before/after/constraint semantics where approved;
- transaction and savepoint behavior;
- error/failure code and fail-closed outcome;
- loader/operation route;
- native issuer requirement;
- test IDs, positive case, negative case and bypass tests.

Do not infer an undefined semantic. Do not silently convert an approval-time decision into a COMMIT-time check or vice versa. Use actual SQLite triggers where required and not a JS preflight as a substitute for SQL enforcement.

### 14.3 Mandatory U3 enforcement tests

Run the exact final source on a disposable file-backed SQLite database. Include:

1. permitted operation through each actual supported loader;
2. denied operation through each unauthorized path;
3. direct DML bypass;
4. raw SQL and prepared-statement bypass;
5. unregistered or stale operation ID;
6. forged, missing, replayed or wrong-connection authority;
7. authority revocation, expiry or connection replacement where the contract specifies it;
8. wrong transaction boundary and deferred/immediate FK behavior;
9. nested transaction/savepoint and rollback behavior;
10. multi-row, bulk and conflicting writes;
11. trigger disable/drop/replace attempt, schema mutation and attachment attempt;
12. extension disable/unload or unexpected load failure;
13. arbitrary JS access and SQL function invocation attempts against the native issuer;
14. commit-hook failure and rollback behavior, without SQL inside the hook;
15. automatic close/rollback and connection loss behavior;
16. no mutation when authorization fails;
17. exact installed catalog equality to the approved final guard catalog;
18. no direct Store connection path that bypasses Core authority.

Reconcile all mandatory tests against the P2.12 acceptance register. A focused guard unit test is not the complete U3 enforcement suite.

### 14.4 U3 closure gate

U3 closes only when:

- final Guard Catalog is fully reconciled to the Owner Register;
- same-connection native trusted Core authority is enabled and proven;
- all G1–G10 are physically installed with approved semantics;
- every real repository loader and supported operation path is covered;
- all direct SQL/native/JS bypass attempts are denied;
- all mandatory U3 tests pass against the final source;
- U3 catalog/schema/trigger receipts and source hashes are final;
- resource accounting remains complete and the earlier U2 closures remain valid for the same source descendants;
- no required guard or semantic decision remains unresolved.

Only after the U3 closure receipt is complete and independently rechecked may U4 start.

---

# PART III — U4: FILE-BACKED NATIVE QUALIFICATION AND CRASH/RECOVERY

## 15. U4 activation and runtime pin

Do not start U4 before U3 is `UNIT CLOSED`. Upon valid U3 closure, record its receipt and continue automatically.

Use the exact accepted qualification runtime unless a separate Owner-approved baseline update has occurred. The current frozen baseline is Node `v26.13.0` with bundled SQLite `3.54.0`. Record the security delta for Node `v26.13.1` separately; do not silently switch runtimes mid-qualification. If the Owner-approved source/runtime baseline changes, re-run all affected tests and bind a new final identity.

## 16. U4 actual file-backed runner

Build a source-bound native qualification runner that executes the actual U3 implementation against disposable, bounded, file-backed SQLite fixtures. It must use the actual repository loaders, native authority, G1–G10 triggers and real transaction paths.

The runner must:

- use a real on-disk SQLite file, not `:memory:`;
- use the exact supported Node runtime and same bundled SQLite source ID;
- instantiate at least two genuinely independent Owner/worker connections and, where required, separate processes;
- verify independent connection and open-file-description identity;
- capture PID/TID, database identity, WAL/SHM paths, mount identity and source/fixture hashes;
- use an independent observer process that is not the mutation actor;
- have deterministic synchronization barriers for race, lock, crash and replay boundaries;
- preserve full SQL, transaction state, return codes, SQLite extended error codes, file hashes and process exit records;
- have finite maximum test duration, memory, CPU, output bytes and disk allocation;
- be reproducible from a clean fixture without touching a live Store DB.

## 17. U4 mandatory scenario matrix

### 17.1 Concurrency and locking

Test:

- two independent owners writing the same canonical identity;
- two different identities;
- same identity with exact duplicate operation;
- same identity with conflicting payload;
- owner A paused before write while owner B attempts write;
- lock wait, busy timeout, retry and rollback;
- one actor dying while the other holds or waits for a lock;
- observer verifies lock ownership and resulting authoritative row;
- no lost update, duplicate authority, split-brain result or false success.

Use independent PIDs and independent connections. A single connection with two JS calls is not a two-owner concurrency test. Do not use a timing-only race as evidence; synchronize and observe the actual lock/transaction boundary.

### 17.2 Transaction, replay and idempotency

Test:

- BEGIN/COMMIT and BEGIN/ROLLBACK;
- nested savepoint, rollback-to-savepoint and release;
- failure before mutation, during mutation, before COMMIT, during COMMIT and after COMMIT;
- ambiguous COMMIT outcome and recovery through an independent reader;
- exact replay and conflicting duplicate;
- stale idempotency key and wrong canonical identity;
- deferred and immediate foreign-key timing;
- all accepted transaction boundaries for G1–G10.

Do not infer an operation succeeded from the caller's last log line. Determine the database state from an independent connection after the actor exits.

### 17.3 MAIN / WAL / SHM and filesystem behavior

Test in the accepted journaling mode:

- main DB and WAL/SHM identity before and after writes;
- checkpoint and close behavior;
- database reopen after actor death;
- WAL growth and maximum bound;
- backup during a controlled transaction;
- file replacement, rename, unlink and directory sync failures;
- stale or orphan sidecar files;
- immutable fixture checks and exact catalog state after recovery.

The backup and inspector must not mutate the source DB or rely on copying a live database pathname without a consistency mechanism.

### 17.4 Failure injection and actor death

Inject, in a disposable test environment:

- short/zero/EINTR/EIO writes;
- ENOSPC/EDQUOT;
- `fdatasync`/`fsync`/directory `fsync` failures;
- close ambiguity;
- unlink/recovery journal failure;
- owner, guardian, worker, broker, controller and tracer `SIGKILL` at each accepted crash point;
- guest-level abrupt restart/power-off only where the environment is proven and the test is safely bounded.

After every failure, independently reopen and inspect the database, run `PRAGMA integrity_check` and `PRAGMA foreign_key_check`, verify G1–G10 state, verify immutable history and confirm resource release or retained quarantine as specified.

### 17.5 Crash semantics must be labeled precisely

Distinguish:

1. application/worker process termination;
2. all relevant processes killed while the guest kernel remains alive;
3. guest OS abrupt termination or QEMU virtual power-off with a persistent virtual disk;
4. host kernel or hypervisor failure;
5. Replit remote block-storage service failure or physical power loss.

A process kill is not power loss. A QEMU guest reset is not Replit remote-storage power loss. A guest `fsync` test does not prove external provider flush semantics. Do not describe a lower-level scenario as a stronger one.

Record guest write-cache configuration, block device flush/barrier behavior, QEMU cache mode, durable command completion and storage identity. Do not disable fsync, write barriers or flushes to make tests pass.

### 17.6 U4 final acceptance

Every mandatory scenario must pass against the exact final source, runtime, engine, kernel and file-backed fixture. No `:memory:` substitute, skipped race, mock database, Boolean success stub, single-process shortcut or post-hoc hand-edited result is acceptable.

U4 closes only when every required concurrency, transaction, replay, crash, recovery, integrity, foreign-key, immutability, lifecycle and storage case passes, and every receipt binds the exact final source and environment.

---

## 18. Final P2.12 closure

The P2.12 gate closes only if all conditions are simultaneously true:

1. U1 remains `UNIT CLOSED` with its accepted evidence preserved.
2. U2 is `UNIT CLOSED`; U2.1–U2.11 are all closed, including full Runtime, Mapping, preventive R3 and preventive R5.
3. U3 is `UNIT CLOSED`; final approved Guard Catalog, exact same-connection trusted Core native authority, authoritative real loaders and G1–G10 enforcement are proven.
4. U4 is `UNIT CLOSED`; all file-backed native multi-process, concurrency, crash/recovery and storage acceptance tests pass.
5. All protected source and historical evidence remains unchanged except for the expressly permitted new P2.12 work and its generated evidence.
6. No mandatory test is skipped or deferred.
7. No unknown, unresolved, refused or unavailable mandatory requirement is represented as PASS.
8. Every unit closure receipt is bound to the correct final source identity and execution environment.
9. Aggregate `applicationAdmission`, `nativeMaterialization`, `capacityStatus` and `accounting.complete` reflect the actual proven runtime state, not a manual report edit.
10. No prohibited Git, Main, production, migration, deployment, configuration or security operation occurred.

If any item is false, report `P2.12=OPEN`, list the blockers and preserve the exact last valid closure receipt. Do not label P2.12 closed.

---

## 19. Evidence package and delivery contract

At every meaningful checkpoint, and especially at final closure, deliver:

### 19.1 Source and diffs

- complete current source archive;
- full current source manifest with path, byte count and SHA-256;
- changed/new/deleted file list;
- full cumulative diff from the accepted A37.1 descendant base;
- incremental A38.1 diff;
- build scripts, flags and native binary manifests;
- branch, HEAD, parent chain and clean/dirty state;
- no commit or remote action.

### 19.2 Evidence and raw results

- requirements-to-evidence matrix for every U2/U3/U4 criterion;
- R3 resource inventory, maximum/overlap matrix and formula;
- R4 task/FD/mapping/runtime identity graph and raw trace;
- R5 physical obligations, quotas, reservation, COW and release evidence;
- actor lifecycle and failure-injection matrix;
- catalog and guard-phase manifests;
- all test commands, exit codes, stdout, stderr and timestamps;
- full test list including failures and blocked/unavailable tests;
- guest manifest, QEMU binary/build/config, signed image verification and block layout if used;
- source/runtime/kernel/filesystem/storage/fixture receipt bindings;
- protected preservation receipts and all historical artifacts.

### 19.3 Archive integrity

Construct the final ZIP at least twice from the same stable source/evidence inputs using deterministic ordering and metadata. Verify the two archives are byte-identical. Independently verify every payload byte count and SHA-256 against the embedded manifest. Include the A37.1 package as a historical immutable artifact and ensure all its required descendants are still represented.

### 19.4 Human-readable final report

The report must state:

- exact unit statuses and all sub-requirement statuses;
- which code changed and why;
- exact tests executed, passed, failed, blocked and not run;
- what each upstream project contributed and what was not adopted;
- precise limits of host versus guest evidence;
- final Runtime/Mapping/R3/R5 findings;
- whether external Replit remote storage reservation/release was actually proven;
- all deviations, failures and unresolved conditions;
- final source identity and archive hash;
- explicit statement that no prohibited action occurred.

No sales language. No generic “all checks passed” without the exact matrix. No false closure.

---

## 20. Execution schedule inside this single directive

Execute in the following efficient order:

### Phase A — Baseline and capability facts

1. Reconcile the live A37.1 descendant and verify all protected evidence.
2. Run the read-only host/guest capability preflight.
3. Decide whether KVM, existing QEMU TCG, ephemeral pinned Nix, private `/tmp` source build, or no VM is genuinely available.
4. Record host versus guest versus remote-storage proof boundaries.

### Phase B — U2 implementation and closure

5. Complete the exact retained catalog and Safe Scratch Inspector path.
6. Complete all actual Owner/Guardian/Worker/Tracer/Broker/controller lifecycle paths.
7. Complete Runtime, descriptor lineage, SCM_RIGHTS, mapping, COW and loaded-code closure.
8. Derive and enforce whole-engine R3.
9. Derive and enforce whole-engine R5, including outer provider capacity where required.
10. Complete immutability, phase, recovery and preservation requirements.
11. Run the entire final U2 mandatory suite after the last source change.
12. Independently validate every U2 closure receipt. If any U2 gate remains open, continue resolving it and do not activate U3.

### Phase C — U3 implementation and closure

13. After U2 closure only, reconcile all proposals to the Owner Register.
14. Resolve and implement a supported exact same-connection trusted Core native authority bridge.
15. Implement actual authoritative loaders and G1–G10 SQL enforcement.
16. Run the full U3 negative/bypass/transaction/loader suite.
17. Independently validate U3 closure. If any U3 gate remains open, continue resolving it and do not activate U4.

### Phase D — U4 qualification and P2.12 closure

18. After U3 closure only, execute the full real file-backed multi-process/native runner.
19. Complete concurrency, transaction, replay, WAL/SHM, failure, crash and recovery scenarios.
20. Run integrity, foreign-key, immutable-history, resource-release and evidence-binding verification.
21. Independently validate U4 closure and the aggregate P2.12 closure criteria.
22. Package and deliver all final artifacts.

Parallelize independent work only within the currently active phase. Do not let parallelism create early cross-unit implementation or install U3 triggers during U2.

---

## 21. Immediate execution instruction

Begin now with Phase A. Do not return a planning-only answer. Do not stop after environment inspection. Implement the next safe U2 source change, build it, test it, preserve the raw evidence, and continue the U2 workstreams until the final U2 suite is ready. Then run the suite and close U2 only if all evidence passes.

After a valid U2 closure receipt, continue automatically into U3. After a valid U3 closure receipt, continue automatically into U4. The Owner does not need to send another prompt between units.

Use the A37.1 source archive and A37.1 directive as immutable historical context. Reconcile the live workspace independently and preserve any legitimate newer descendant. Use the selected upstream repositories and official references in Section 3 as research resources, with pinned commits, compatibility checks and licensing review. Do not import code without review. Do not change the runtime baseline, project configuration, Replit workflows, host security policy or production state.

**The required outcome is complete evidence-backed closure of U2, U3, U4 and the P2.12 aggregate gate. Runtime, Mapping, R3 and R5 are mandatory. Every other open requirement is mandatory too. No skipped tests. No invented capacity. No false PASS. No early unit activation. No Main or production action.**
