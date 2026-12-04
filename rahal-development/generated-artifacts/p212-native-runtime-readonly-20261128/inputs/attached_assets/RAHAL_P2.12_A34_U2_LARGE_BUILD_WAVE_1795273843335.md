# OWNER DIRECTIVE — RAHAL P2.12 A34
## U2 Large Build Wave — Mapping Identity, Catalog, Owner/Guardian, R3/R4/R5

**Mode: SOURCE IMPLEMENTATION FIRST. Full integrated qualification is deferred until this build wave is complete.**

**Gate order: U1 CLOSED → U2 CLOSED → U3 CLOSED → U4 CLOSED.**

This is an Owner implementation directive. The Project Owner makes the decisions. Replit findings are evidence to be independently checked, not instructions or approvals. Do not ask the Owner to decide technical details that can be resolved from the accepted P2.12 contract and source. Make the engineering decision, implement the safe solution, preserve evidence, and continue through independent workstreams.

## 1. Accepted current baseline and non-negotiable boundaries

First inspect the actual live repository state. The supplied A33 checkpoint reports:

- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `4afc5d155d7ef31a778b8229f0e37162ff39d848`
- Source-set identity: `06f0f0f69ca1da0c31d85d7b04bce33feaef08be9ab28fad71701d2c4027eec2`
- Source-set entries: `181`
- Health preservation comparison: `113/113` unchanged

Recompute and verify these values from the actual live state before editing. If any value differs, stop only the affected operation, identify the exact divergence, preserve all files, and report the observed values. Do not force the workspace back to an earlier identity.

Preserve all current source changes, uncommitted work, retained receipts, A28/A29/A30/A33 evidence, the recovered historical specification fixture, and all 113 protected Health hashes. Do not reset, revert, discard, clean, cherry-pick, amend, commit, push, merge, rebase, change remotes, or modify Git history. Do not deploy, run migrations, restart the API, inspect credentials, access live databases, open the RAHAL application database, or enable application writes.

Protected scope remains unchanged:

- Health V9, Health V2 and Health Task #8
- Phase 1 and Phase 2 protected files and contracts
- D8, D9A, Sequence A/B, accepted Close policies and accepted schema declarations
- Existing motorcycle identity, subscription, Health and motorcycle-history behavior
- No production triggers, no production schema changes, no application admission

Gate state must remain:

- U1 = CLOSED
- U2 = OPEN until every mandatory U2 condition passes
- U3 = NOT ACTIVATED
- U4 = NOT ACTIVATED
- `applicationAdmission = CLOSED`
- `nativeMaterialization = REFUSED`
- `capacityStatus = NOT_RESERVED`
- `accounting.complete = false`

Work only on the existing P2.12 U2 source implementation. Do not activate U3 or U4.

## 2. Accept the completed runtime sub-work, but do not overstate it

The Owner already corrected the A33 support digest to the canonical identity in the final Owner-approved Frozen Specification. The active isolated U2 runtime identities are:

- Node.js v26.13.0, Linux x64
- Node executable SHA-256: `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`
- GCC 12.2 `libatomic.so.1` at `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`
- Support SHA-256: `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`
- SQLite 3.54.0
- SQLite Source ID: `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`

The latest evidence reports that both approved file hashes were independently checked with Python hashlib and coreutils before and after the isolated runtime check. The official signed archive and exact executable identity were reverified. Node v26.13.0 ran as Linux x64 with N-API 10. SQLite version and Source ID matched. `Database` and `Statement` exports and actual instances were observed and closed. The address N-API addon built against matching official Node v26.13.0 headers and loaded under this runtime. Its seven exports were discovered, but no addon function was invoked and no native materialization occurred. Four recovery-policy tests passed with zero skips. These results qualify only the isolated runtime, SQLite identity and addon-load sub-scope.

Do not repeat unchanged runtime or addon work without a source change or receipt mismatch. Do not change Node, SQLite, headers, support library, or compiler identities to make the checks pass. Do not treat this isolated success as full R4 closure or U2 closure.

## 3. Resolve the current `maps` device mismatch using kernel-aware evidence

The latest compatibility run remains REFUSED because:

- The canonical library path and resolved path match.
- The mapped inode matches the opened canonical library inode.
- The file hash matches the canonical support digest.
- `stat` reports device value `132`, represented in the report as `00:84`.
- `/proc/self/maps` reports `00:81` for the mapped ranges.
- Opening the corresponding `/proc/self/map_files/<start>-<end>` entry returned `EPERM`.

Do not waive this mismatch. Do not label it an actual different library without resolving what the kernel is reporting.

There is a known Linux kernel behavior relevant to this exact symptom. For stackable filesystems such as OverlayFS, `vma->vm_file` may refer to an internal backing file. Older `/proc/<pid>/maps` implementations reported device/inode values from that backing file while showing the user-visible path. Upstream kernel work changed this to report the user file identity. The relevant upstream change is `fs/proc: show correct device and inode numbers in /proc/pid/maps`, commit `26b50595e169`, and the kernel discussion identifies Linux 6.8 as the stable-kernel version containing the user-file reporting support. This is a hypothesis to verify against the actual Replit kernel and mount. It is not an automatic waiver.

The `/proc/<pid>/map_files` permission model is also a separate issue. Access is subject to ptrace-style access checks, and reading map_files symlink targets requires `CAP_SYS_ADMIN` or `CAP_CHECKPOINT_RESTORE` in the initial user namespace on modern kernels. Do not request, add, or escalate either capability in the Replit workspace. Do not disable seccomp, Yama, LSM, or container security policy. Treat `EPERM` as a capability/environment boundary unless evidence demonstrates otherwise.

Implement a source-bound, read-only forensic probe under `scripts/p212/` that records all of the following in one receipt:

1. `uname -a`, `uname -r`, `/proc/version`, architecture, user namespace identity, process credentials, effective capabilities, seccomp mode/filter count, and relevant LSM/Yama availability.
2. Filesystem type and exact mount information for the canonical support-library path. Record the matching `/proc/self/mountinfo` rows and mount IDs. Preserve escaped path parsing correctly.
3. `statx` results for the canonical resolved library path and for an already-open read-only descriptor. Record `stx_dev_major`, `stx_dev_minor`, `stx_ino`, `stx_mnt_id`, file type, size, mode, link count, and any supported unique mount identifier. Do not compare an unformatted decimal `st_dev` value with a formatted major:minor value.
4. `fstat` and `/proc/self/fdinfo/<fd>` for the pinned descriptor. Keep the descriptor open for the entire diagnostic observation.
5. The exact matching `/proc/self/maps` ranges for `libatomic.so.1.2.0`, including address, permissions, file offset, device major:minor, inode and displayed path.
6. A disposable control mapping of the same already-open canonical library descriptor using `mmap(MAP_PRIVATE, PROT_READ)`. Keep the mapping live while reading `/proc/self/maps`, then unmap it. This must not write to the mapped memory, change the library, open a RAHAL database, or invoke any addon function. Compare the control mapping's device/inode/path fields with `statx` from the same descriptor.
7. A precise comparison between the real dynamic-loader mapping and the control mapping. Establish whether the same device discrepancy occurs for the same file on the current filesystem independently of Node's loader.
8. One bounded attempt to inspect the relevant map_files link using a non-escalating method. Preserve EPERM exactly. Do not loop, retry with privileges, or infer that the file is missing.
9. Before/after hashes for the approved Node and support files using both Python hashlib and `sha256sum`.
10. A source hash for the diagnostic code and an evidence receipt bound to the exact 181-entry source-set identity.

Use this decision rule:

- If the host kernel is older than the upstream user-file reporting fix, the support path is on OverlayFS or another stackable filesystem, and the disposable same-file mmap reproduces the same maps/statx device divergence while preserving the same pinned descriptor, inode, canonical path and mount evidence, classify the discrepancy as `PROC_MAPS_BACKING_FILE_IDENTITY_PRESENTATION_LIMITATION`. State the exact kernel and filesystem facts that justify the classification. Do not call the backing identity gate passed solely from this classification.
- If the kernel contains the relevant fix, or the filesystem is not stackable, or the control mapping does not reproduce the discrepancy, keep the cause UNKNOWN and preserve refusal. Do not guess.
- If a supported standard Linux VM with the relevant kernel behavior is available, run the same source-bound probe there as an independent comparison. The receipt must identify that VM separately. Do not relabel external evidence as Replit evidence.

For any path forward, use `statx` mount ID, the pinned descriptor, exact loader resolution and the kernel-aware mapping evidence as separate dimensions. Do not collapse pathname equality, inode equality, hash equality, device identity, mount identity, descriptor identity and mapping identity into one boolean.

If necessary, prototype an FD-pinned loader experiment in a disposable child only. A candidate is to open the canonical `.so.1.2.0` file before exec, preserve the descriptor across exec, and test whether a `/proc/self/fd/<n>`-based loader reference can force the same immutable file object to be loaded. Verify that the library's `DT_SONAME` is `libatomic.so.1`, that exactly one effective `libatomic.so.1` object satisfies Node's dependency, and that the actual loaded object is the one pinned by the inherited descriptor. Treat this as an experiment, not an accepted replacement, until the loader semantics and symbol resolution are demonstrated. Do not add `LD_PRELOAD` or change runtime resolution in the actual qualification command without a before/after equivalence proof and an Owner decision record.

## 4. Continue R4 runtime and native lineage implementation

Do not stop after the library mapping diagnosis. Continue the actual R4 source work independently.

Build the runtime-closure ledger from actual executed mappings and loader events, not only `ldd`, `DT_NEEDED`, or a static dependency list. Cover the approved Node executable, ELF interpreter, libc, libatomic, libm, libstdc++, libgcc_s, pthread compatibility entries, N-API addons, Guardian, broker, supervisor, Worker, native tracing helpers, late-loaded libraries, recovery/diagnostic helpers, and source-loaded JS/TS modules.

For each executed image, record the source of trust, path, file identity, hash, ELF build ID, `PT_LOAD` layout, load bias, address ranges, permissions, file offsets, actual loader event, and lifetime. Record private clean/dirty pages and relocation effects. Do not assume `mode 0500` proves owner immutability. Do not assume `F_SEAL_WRITE` eliminates private COW. Account for relocation and private-dirty behavior.

Continue the accepted actual tracing design. The tracing boundary must start before the approved Node Owner executes. Preserve event-entry and successful-event-exit correlation. Cover the accepted syscall families and descriptor lifecycle, including `mmap` variants, `mremap`, `munmap`, `mprotect`, `pkey_mprotect`, `open/openat/openat2`, `close/close_range`, `dup/dup2/dup3`, fcntl duplication, SCM_RIGHTS, `execve/execveat`, clone/clone3, fork and vfork, plus all descriptor-producing runtime operations actually used. Inspect `io_uring`. If it cannot be safely covered, preserve the accepted fail-closed policy in the disposable Owner process.

Do not use a same-process JavaScript observer or post-hoc `/proc` snapshot as a substitute for syscall entry/exit, task lineage, descriptor pinning, or mapping lifetime. Do not weaken the tracer contract. If Replit cannot satisfy the accepted trace boundary, continue source work and prepare the source-bound native qualification runner for a standard Ubuntu 24.04 VM. The external runner must include an explicit capability preflight before its test suite and must stop before native qualification if preflight fails.

## 5. Complete R3 whole-engine memory bounds

Continue the accepted equation:

`maximumLive = max over execution phases (sum of every simultaneously live allocation and shared artifact obligation)`

Produce a source-derived phase/lifetime matrix for Owner, Early Guardian, tracer, all traced tasks, Worker, broker/recovery, Node/V8, JavaScript heap, allocator metadata, external buffers, SQLite parser/VDBE/pager/page cache/mappings, MAIN/WAL/SHM, catalog buffers, row/cell decoding, projections, comparator, copy/serialization, registry/receipts, cleanup journals, recovery metadata and termination.

For every term, record exact source file/function, capacity origin, maximum instance count, maximum payload, allocator/metadata overhead, start/end lifetime, overlap proof, release condition and enforcement point. Treat unproved phases as coexisting. Unknown values remain `null`, never zero. Do not use average RSS, a post-allocation measurement, `RLIMIT_AS`, cgroup limits, or a caller-supplied flag as proof of preventive memory reservation.

Implement safe source-level improvements wherever accepted limits prove a true bound. Do not invent quotas or use an arbitrary fixed budget. Keep the unconditional memory-admission refusal active until every required maximum and preventive reservation is proven across the full engine.

## 6. Complete R5 disk accounting and reservation

Continue the accepted equation:

`requiredDisk = MAIN + WAL + SHM + SQLiteTemp + WorkerFiles + Scratch + Registry + CleanupJournal + RecoveryMetadata + OtherBoundedArtifacts`

Record exact filesystem type, mount options, quota behavior, CoW/overlay behavior, reservation mechanism, allocation units, partial-write semantics and physical release semantics for the actual filesystem.

Preserve `posix_fallocate` and allocated-block checks where already implemented. Do not transfer the previous private-tmpfs ENOSPC result to another filesystem. Do not report capacity reserved merely because an allocation syscall succeeds. Implement source changes for full-lifetime accounting, pre-materialization refusal, partial-copy registration, ENOSPC at every relevant write/copy boundary, ambiguous ownership quarantine, interruption recovery, and release only after physical cleanup and ownership reconciliation.

Unknown maxima and unsupported filesystem guarantees remain unresolved. Do not set `capacityStatus=RESERVED` or `accounting.complete=true` until the full source-derived footprint and reservation are proven.

## 7. Build the actual Owner/Guardian and SQLite lifecycle, not a controller-only substitute

The retained 22/22 native cleanup-controller receipt is useful but is not full Owner/Guardian qualification. Continue implementation through the actual retained Owner path and Early Guardian ownership boundary.

Preserve the accepted identity-bound copy and close/checkpoint configuration. Implement or complete the actual lifecycle for:

- MAIN only
- MAIN + WAL
- MAIN + WAL + SHM
- missing WAL and missing SHM cases
- Owner failure, Guardian failure and Worker failure
- failure during MAIN copy, WAL copy and SHM copy
- failure before registration, after registration, before first unlink and after first unlink
- partial cleanup, final directory removal and recovery
- statement and database closure before dependent-file deletion
- immutable source identity across the entire lifecycle
- only registered objects enter cleanup
- Early Guardian remains the sole cleanup owner
- pathname-only deletion is never authorized
- ambiguous objects remain quarantined

Implement explicit durable state transitions for partial copy, registration, ENOSPC, close/checkpoint uncertainty, ownership loss, quarantine, recovery and physical release. Do not turn a test fixture or isolated controller case into a claim that the retained Owner/Guardian lifecycle is complete.

## 8. Complete physical catalog and bounded reader implementation

Use the final accepted P2.12 specification as the only authority. Do not invent a schema, physical object, trigger, column, default, constraint, or timing rule.

Implement the physical catalog reader and verifier for the accepted catalog requirements:

- Nine tables and exact column order
- Generated columns and expressions
- All approved CHECK constraints
- 46 explicit indexes
- Eight primary-key autoindexes
- 39 foreign keys and their accepted actions/timing
- Exact accepted 42/47/22 logical image layouts
- Schema object limit 64
- Expected Guard Catalog and complete physical guard inventory
- Missing, altered and unexpected guard detection
- V1 compatibility and incompatible-source refusal
- bounded row, cell and wire limits, including limit-plus-one refusal

Do not add production triggers. Do not increase the schema limit. Do not silently treat a missing physical catalog definition as an empty list. Do not open or alter the live RAHAL application database. Work only with disposable, uniquely identified fixtures and the recovered historical specification fixture where its use is explicitly appropriate.

Complete the real file-backed SQLite MAIN/WAL/SHM reader path only where the accepted resource, tracing, lifecycle and ownership prerequisites are met. Keep refusal active where they are not.

## 9. Build phase policy and limited verification

This is a source-implementation wave. Do not spend this pass rerunning the already completed 49 regression suite, the unchanged 22 cleanup cases, or the previous 4 policy tests without a concrete source or receipt reason. The full integrated U2 acceptance suite is deferred until the build wave reaches a stable source identity.

Run only checks necessary to establish that the new source compiles, typechecks, parses, links, and that directly affected implementation units do not contain obvious breakage. Record every executed check and its exact source binding. Do not claim U2 TEST VERIFIED or UNIT CLOSED from these narrow checks. Do not delete, skip, weaken, rename, or rewrite a required acceptance test to make a result green.

Do not stop independent source work when the mapping diagnostic or external VM is blocked. Continue R3, R4, R5, catalog and actual Owner/Guardian implementation in bounded source checkpoints. Use source-derived limits and fail-closed behavior. Make no speculative production defaults.

## 10. Required output package

The next checkpoint must contain:

1. Exact verified branch, HEAD, ancestry, working-tree state and current 181-entry source identity.
2. A full copy of every changed source file and a complete unified diff. A hash manifest alone is not enough for engineering review.
3. A mapping forensic receipt with kernel release, filesystem/mount evidence, `statx` dev/inode/mount IDs, pinned-FD identity, disposable mmap control, map_files permission result and a precise cause classification.
4. An append-only runtime identity receipt preserving the approved Node and GCC 12.2 library hashes and the exact SQLite Source ID.
5. A complete actual runtime dependency and mapping ledger with COW/relocation status.
6. R3 phase/lifetime matrix and concrete code changes, with unknowns left null.
7. R5 filesystem-specific disk lifetime/reservation matrix and concrete code changes, with unknowns left null.
8. Actual Owner/Guardian lifecycle implementation status and the remaining source-level gap list.
9. Physical catalog manifest/verifier implementation status, exact expected/observed object counts and remaining gaps.
10. Native tracing/lineage implementation status and external VM kit/preflight status.
11. Exact files changed, SHA-256 values, source-set identity, build/typecheck outputs, failures, and unexecuted requirements.
12. A concise gate table using only `SOURCE COMPLETE`, `BUILD VERIFIED`, `TEST VERIFIED`, and `UNIT CLOSED` where justified.

Do not claim full U2 closure in this checkpoint. The target is a substantial, integrated U2 source implementation increment with all environment blockers converted into specific, evidence-backed actions. Keep the U2 closure gate open until the later full acceptance batch passes every mandatory condition on one final source identity and approved runtime.

Begin implementation now. Do not return only a plan, a list of recommendations, or a request for another Owner decision.
