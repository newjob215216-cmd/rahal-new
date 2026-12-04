# OWNER DIRECTIVE — RAHAL P2.12 A35
## U2 Integration Build Wave — Runtime Backing Identity, Durable Copy Coverage, Catalog and Resource Enforcement

**Mode: SOURCE IMPLEMENTATION FIRST. The integrated U2 acceptance suite remains deferred until the implementation reaches a stable final source identity.**

**Gate order remains U1 CLOSED → U2 CLOSED → U3 CLOSED → U4 CLOSED.**

The Project Owner makes engineering decisions. Replit reports are evidence, not authority. Continue implementation. Do not return a plan and stop. Do not ask the Owner to choose technical details already determined by the accepted specification.

---

## 1. Accepted A34 checkpoint and preservation

The latest supplied A34 report records:

- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `d443f9bdea3b012bf9f64b0f771ef391ea49a60a`
- Parent: `4afc5d155d7ef31a778b8229f0e37162ff39d848`
- Starting source identity: `06f0f0f69ca1da0c31d85d7b04bce33feaef08be9ab28fad71701d2c4027eec2` (181 entries)
- Final A34 source identity: `6a5cec4a8f6ca6fee6cef3a07dc58184c3b920445eca038d22c67e6b7c2d8a5c` (196 entries)
- A34 build receipt source identity: `b3fe4ae7c13fa6dc22a585ec6554432a735f8c0ebbfb4b93bf496eea9a8adaab` (196 entries)
- The two files changed after the recorded build: `scripts/p212/external-build-a34.py` and `scripts/p212/package-checkpoint-a34.py`.
- 12 tracked modifications and 16 untracked files were reported.
- Health preservation: 113/113 unchanged.

First re-read the actual live branch, HEAD, ancestry, worktree and hashes. Do not reset or force the workspace to A34's old HEAD. Preserve all changes, build outputs, historical receipts, the approved runtime and library, the recovered specification fixture and every protected Health hash.

Do not commit, push, merge, rebase, amend, reset, revert, clean, cherry-pick, change remotes, deploy, migrate, restart the API, inspect credentials, open any live/application database, or enable application writes. Do not alter Health V9, Health V2, Task #8, Phase 1/2 protections, D8/D9A, Sequence A/B, accepted schemas or unrelated RAHAL behavior.

Required gate values remain:

- U1 = CLOSED
- U2 = OPEN until every mandatory requirement passes
- U3 = NOT ACTIVATED
- U4 = NOT ACTIVATED
- `applicationAdmission = CLOSED`
- `nativeMaterialization = REFUSED`
- `capacityStatus = NOT_RESERVED`
- `accounting.complete = false`

Use `GIT_OPTIONAL_LOCKS=0` for read-only Git inspection. Never override a workspace lock denial.

## 2. Correct the A34 evidence binding before extending the code

A34 reports a build receipt bound to `b3fe4ae7...` and a final source identity of `6a5cec4a...`. It says only two tooling files changed after the build and all implementation/test files retained their compiled hashes. This is plausible but the final receipt must prove it, not merely state it.

Create an explicit source crosswalk with one row per all 196 paths containing:

- final relative path and final SHA-256
- A34 build-manifest SHA-256, where present
- whether the path is executable implementation, test, diagnostic, packaging/tooling, documentation, generated artifact or unrelated
- whether it was an input to a successful build/type/parse command
- exact command/receipt ID and produced artifact hash, where relevant
- whether the file changed after that command

For every post-build change, inspect the full diff and classify semantic impact. Re-run only the affected parser/build/packaging checks. Do not repeat successful unchanged native/TypeScript builds. Generate a new append-only final checkpoint receipt bound to the exact final 196-entry source identity. Do not copy the old build identity into a new receipt or rewrite historical receipts.

A34's supplied Markdown has blank placeholders under “Full source-derived matrices”, “Complete unified diff” and “Full changed source files”. The next delivery MUST include a real downloadable ZIP containing every changed source file and the full diff. A report that says “Open full diff” without including the diff is insufficient for review.

The ZIP must contain:

1. Exact complete unified diff from the A34 starting HEAD to the final working tree, including untracked files as `/dev/null` additions.
2. Full contents of every changed and added source/test/tooling file.
3. Changed-file SHA-256 CSV and a complete 196-entry source manifest.
4. Build command log, compiler/typechecker versions, every build output hash and the source-input crosswalk.
5. Mapping forensic receipt and its source hash.
6. R3, R4, R5, copy-lifecycle, catalog and filesystem matrices as actual populated CSV/JSON/Markdown files.
7. Explicit failed, refused, not-run and deferred records. No omitted fields disguised as empty success.

Keep the package deterministic. Record its SHA-256 and the exact source identity it represents.

## 3. Workstream R4-A — resolve the modern-kernel mapping discrepancy without a waiver

A34 reports Linux `6.18.64`. Its read-only `MAP_PRIVATE` control mapping from the same pinned library descriptor reproduces the device difference: `/proc/self/maps` reports `00:81`, while `statx` on the opened canonical file reports `00:84`. A34 also reports that `readlink` of one `/proc/self/map_files/<range>` entry succeeded and returned the canonical library path.

The discrepancy remains `UNKNOWN`. Do not classify it as the older-kernel OverlayFS presentation limitation. The A34 decision rule explicitly requires the cause to remain UNKNOWN when the running kernel contains the user-file reporting fix. Establish the actual kernel source/backport facts for the reported `6.18.64` build and preserve the result in the receipt.

Important interpretation:

- A successful `readlink` of `map_files` proves the symlink target string. It does not by itself prove the mapped object's file descriptor, device, inode or mount identity.
- Equality of path, inode or SHA-256 alone is not a mapping-identity proof.
- The earlier `EPERM` on opening `map_files` and the later successful `readlink` are different operations. Record them separately; do not merge them into a single permission result.
- `statx` must record the returned `stx_mask`; do not assume every requested field is supported.

Continue the existing forensic implementation with these bounded, non-escalating observations:

1. Capture exact kernel release/build identity, architecture, boot ID if available, user namespace identity, credentials, effective capabilities, seccomp mode/filter count and LSM/Yama availability.
2. Identify the exact filesystem type and mount options for the canonical `libatomic.so.1.2.0` path. Parse the matching `/proc/self/mountinfo` rows correctly, including escaped fields and mount IDs. Determine whether the path passes through OverlayFS or another stackable filesystem. Do not infer filesystem type from `/nix/store` path syntax.
3. Obtain `statx` by pathname and by the pinned descriptor using `AT_EMPTY_PATH`, requesting `STATX_BASIC_STATS | STATX_MNT_ID | STATX_MNT_ID_UNIQUE` where supported. Record `stx_mask`, device major/minor, inode, mount ID, unique mount ID, mode, size and link count. Compare these results with `fstat` and `/proc/self/fdinfo` for the same still-open descriptor.
4. Keep the canonical descriptor open for the full observation. Record descriptor number, open flags, file status and lifetime. Do not close and reopen between identity observations.
5. Record all loader-created mapping ranges and the disposable same-descriptor control mapping ranges from `/proc/self/maps`, with address, permissions, offset, major/minor, inode and path.
6. Make one bounded, non-escalating `openat(O_PATH | O_CLOEXEC)` attempt on the exact `map_files` range entry, if permitted by the accepted environment. If it succeeds, record `fstat` and descriptor-based `statx` on that returned object while it remains open. If it fails, preserve exact errno and do not retry with capabilities or another identity.
7. Keep the prior `readlink` result as a separate path observation. Never treat it as equivalent to opening the mapped object.
8. Compare loader mapping, same-FD control mapping, map_files-open result, path statx, FD statx, mount IDs and inode/device tuples as separate evidence dimensions.
9. Recheck approved Node and support-library hashes with Python hashlib and `sha256sum` before and after the diagnostic.
10. Bind the receipt to the exact source hash of the probe and the exact runtime/library identities.

Do not modify kernel settings, disable security controls, add capabilities, use privilege escalation, or change the actual qualification command's loader resolution. Do not use `LD_PRELOAD`.

### R4-A forward decision

- If a `map_files` open returns a descriptor and its identity can be compared to the pinned input FD, record the exact relationship and explain which kernel object each identity describes. This may resolve the mismatch without changing any product code.
- If `map_files` open returns `EPERM`, preserve it as an environment limitation. The successful readlink remains path-only evidence.
- If mount/device mapping still cannot be reconciled, keep backing identity UNKNOWN and native runtime closure incomplete. Do not invent a presentation-limit classification.
- Do not block independent implementation on this finding. Continue the code work below.

## 4. Workstream R4-B — complete source-level mapping and descriptor lifecycle accounting

A34 modified `mappingEvidenceA33.node.ts`, `runtimeTraceA28.node.c`, `runtimeClosureA28.node.ts`, `inspectionBrokerA27.node.h` and `inspectionLeaseA27.node.c`. It reports mmspace/fdtable/epoch evidence and interval tracking for unmap, fixed replacement and protection requests. The actual tracing and complete pre-exec runtime closure remain unproved.

Continue implementation against the accepted tracer contract. Preserve syscall entry/successful-exit correlation, process/task lineage, mmspace identity, fdtable identity, epoch continuity and pinned descriptor identity.

Cover, as actually used by the retained Owner/Worker/Guardian path:

- `open`, `openat`, `openat2`
- `close`, `close_range`
- `dup`, `dup2`, `dup3`, `fcntl` descriptor duplication
- `SCM_RIGHTS` descriptor transfer
- `mmap` and architecture-specific variants, `mremap`, `munmap`, `mprotect`, `pkey_mprotect`
- `execve`, `execveat`, `clone`, `clone3`, `fork`, `vfork`
- pidfd operations and every other descriptor-producing operation actually used
- `io_uring` registration/submission paths; if not safely accounted for, preserve the accepted fail-closed refusal in the disposable Owner process

For every event, correlate syscall-entry arguments to successful-exit results. Do not update state on failed syscalls. Correctly handle FD reuse, `CLOEXEC`, shared versus copied FD tables, shared versus copied mmspaces, partial range unmap, `mremap` moves/resizes, fixed replacement and protection-only changes. Do not confuse a mapping's VMA interval with the backing object identity.

Build interval structures with overflow-safe address arithmetic and deterministic splitting/coalescing. Every mapping record must retain its source descriptor provenance and epoch until the accepted release event. An unknown or missing event must invalidate the affected closure rather than silently retaining stale state.

Extend the executed-image ledger beyond the isolated Node diagnostic. It must model the intended actual Owner path, including interpreter, Node, libatomic, libc, libm, libstdc++, libgcc_s, N-API addon, Guardian, broker, supervisor, Worker, tracer, diagnostics and late-loaded helpers. Each item needs path, source of trust, content hash, ELF build ID, `PT_LOAD` layout, load bias/ranges, permissions, file offsets, loader event, lifetime, relocations and private clean/dirty page status. A static `DT_NEEDED`/`ldd` list is not closure proof.

Keep `runtimeClosureComplete=false` and backing identity refused until every mandatory mapping relationship is proven. Do not silently replace actual tracing with a post-hoc `/proc` observer.

## 5. Workstream Owner/Guardian — finish the durable copy protocol

A34 reports these changes:

- durable allocation and copy intent/completion records
- partial-write and ENOSPC handling
- close uncertainty, quarantine and physical-release states
- private registry ABI version 2
- old registry records refused rather than converted

This is progress, not proof of a complete lifecycle. Review the full A34 diff before extending it. In particular, inspect every transition added to `scratchRegistryA30.node.h`, `inspectionGuardianA27.node.c`, `inspectionLeaseA27.node.c` and the Owner integration. Verify that ABI version 2 does not make any pre-existing unresolved registry or Scratch object disappear from recovery. Never auto-delete or rewrite ABI v1 records. If an ABI v1 record is encountered, preserve it, refuse destructive action and emit a typed incompatibility/quarantine result until its ownership and disposition are established.

The A34 receipt explicitly states that only instrumented `fallocate` and `pwrite` paths currently create new durable events. Other write/mapping paths do not yet have complete copy coverage. Inventory the exact call graph and syscall paths used by the real retained Owner copier, then implement intent/completion instrumentation for every path that the copier can actually take. Do not claim broad copy coverage from two instrumented operations.

At minimum, inspect the use of `write`, `pwrite64`, `writev`, `pwritev`, `pwritev2`, `copy_file_range`, `sendfile`, `splice`, `fallocate`, mmap-backed writes, rename/link/unlink/rmdir, directory creation and metadata changes. Only include operations reachable from the actual source path, but prove the reachability inventory. Unsupported or uninstrumented paths must refuse before use.

For each copy object, implement the accepted durable order:

1. Allocate a unique object identity and register intent before any bytes can be written.
2. Persist the intent and required parent-directory state using the accepted durability protocol.
3. Copy bounded chunks through the instrumented path while recording exact byte progress and errors.
4. Persist completion only after the complete content and metadata have been checked and the required durability operations succeeded.
5. On partial write, ENOSPC, close/checkpoint uncertainty, actor loss or ambiguous persistence, retain the outstanding obligation and quarantine state.
6. Authorize deletion only through the sole Early Guardian after identity, registration, ownership and release conditions are proved.
7. Mark physical release only after the actual registered inode has been removed and required containing-directory state is durable.

Keep exact write ordering, `fsync`/`fdatasync`, directory durability, short-write handling, EINTR retry boundaries and ambiguous-outcome semantics tied to the accepted contract. Do not assume that a successful `write` or `fallocate` alone means a durable copy or a reserved capacity.

Continue source implementation for actual:

- MAIN only
- MAIN + WAL
- MAIN + WAL + SHM
- missing WAL / missing SHM
- Owner, Early Guardian and Worker failure
- failure during each file's copy
- before and after registration
- before first unlink, after first unlink, partial cleanup and final directory removal
- statement/database close and SQLite checkpoint/close uncertainty
- recovery after process interruption
- original source immutability and registered-inode-only cleanup

The integrated lifecycle suite remains deferred. Use source checks and direct compilation only where necessary. Do not report full Owner/Guardian lifecycle qualification.

## 6. Workstream R3 — complete preventive whole-engine memory design

A34 added `resourceProofA34.node.ts`, modified `inspectionMemory.node.ts`, and reports compiler-measured static native payloads. The mandatory dynamic/allocator maxima and preventive admission remain unproved.

Continue the source-derived equation:

`maximumLive = max over execution phases (sum of every simultaneously live allocation and shared artifact obligation)`

Build a populated machine-readable matrix for each execution phase and each allocation term, including:

- Owner, Early Guardian, tracer, all traced tasks, Worker, broker/recovery and termination
- Node/V8 runtime, JavaScript heap and allocator metadata
- ArrayBuffers, Buffers, decoded strings and retained input/output objects
- SQLite parser, VDBE, pager, page cache, temporary structures and mappings
- MAIN/WAL/SHM observations and catalog buffers
- row/cell decoding, projections, comparator and serialization
- copy buffers, progress records, registry, receipts, cleanup journals and recovery metadata

Each matrix row must include exact source file/function, allocation origin, capacity source, maximum instance count, maximum bytes per instance, allocator/metadata overhead, lifetime start/end, overlap proof, release condition, peak phase and preventive enforcement point. Distinguish compiler-measured static `sizeof` from dynamically allocated object counts and true allocator ceilings.

Use accepted schema/row/cell/wire limits only where the code actually enforces them before allocation. Do not infer a bound from an intended constant if an input path can bypass it. Use raw byte lengths for encoded payload limits; do not substitute JavaScript UTF-16 character counts for UTF-8 wire bytes. Audit every receiver/decoder path, including the A34 fix for the 32,769-byte cell accepted against the 32,768-byte cap. Ensure all routes reject over-limit input before decoding or receiver allocation.

For unbounded V8/allocator/SQLite or unknown concurrency maxima, retain `null`. Assume coexistence unless exclusivity is proven from source and runtime contract. Do not use average RSS, `RLIMIT_AS`, cgroup limits, post-allocation measurements or an arbitrary heap quota as preventive reservation.

Implement safe improvements supported by the actual accepted bounds. Preserve the unconditional memory-admission refusal until the full maximum-live proof and preventive reservation are complete.

## 7. Workstream R5 — cover the full physical disk footprint and all actual write boundaries

A34 reports partial `fallocate`/`pwrite` events and better copy state, but explicitly leaves filesystem quota/CoW/metadata and complete disk reservation unproved.

Continue the accepted equation:

`requiredDisk = MAIN + WAL + SHM + SQLiteTemp + WorkerFiles + Scratch + Registry + CleanupJournal + RecoveryMetadata + OtherBoundedArtifacts`

Populate the R5 matrix with source/function, path/volume, maximum size, allocation unit/fragmentation overhead, simultaneous lifetime, CoW/overlay/quota effects, reservation primitive, physical allocation evidence, release condition and enforcement point.

For the actual filesystem, record filesystem type, mount IDs/options, quota availability, CoW/overlay semantics, project/user quota and the exact supported reservation primitive. A tmpfs `ENOSPC` result is not evidence for another filesystem. `posix_fallocate` success is not by itself proof that all future writes, metadata, WAL growth, sidecars and recovery artifacts are reserved.

Implement source-level preflight refusal and full partial-copy accounting. Every actual copy/write path from Section 5 must update the disk obligation ledger or be rejected. Preserve outstanding obligations through short writes, ENOSPC, interruption, quarantine and recovery. Physical release is not recorded until identity-bound deletion and directory durability are complete.

Never set `capacityStatus=RESERVED` or `accounting.complete=true` while any term, quota behavior or release condition is unknown.

## 8. Physical catalog and bounded-reader implementation

A34 compiles the native catalog reader and improves JavaScript cell/row/wire limits. Its report still gives all observed physical catalog counts as `null` and records no end-to-end file-backed catalog observation.

Continue implementation strictly from the recovered and Owner-approved frozen P2.12 specification. Do not invent schema definitions, triggers, defaults, column order, FK timing or CHECK expressions.

Implement the complete expected catalog manifest and verifier for:

- 9 tables and exact columns/order/types/defaults/generated columns/expressions
- all accepted CHECK constraints
- 46 explicit indexes
- 8 primary-key autoindexes
- 39 foreign keys, actions and individually accepted timing
- exact 42/47/22 logical image layouts
- schema object limit 64
- exact expected Guard Catalog and physical trigger inventory
- missing, altered and unexpected objects
- V1 compatibility and incompatible-source refusal
- maximum rows/cells/wire size and limit-plus-one rejection

Do not rely only on object counts. Validate identities and definitions. Use exact source-derived expectations; distinguish semantic DDL checks from formatting differences without weakening accepted invariants. SQLite's `foreign_key_list` output alone must not be treated as proof of deferrability if the relevant timing is not exposed there. Preserve accepted per-FK timing from the frozen specification and use the authoritative source needed to verify it.

Do not install production triggers, change schema, increase the object limit, or open a live application database. Use only disposable uniquely identified file-backed fixtures when prerequisites and existing authorization permit. Until physical counts are actually observed from the real disposable catalog path, keep observed counts `null` and the catalog gate open.

## 9. Targeted verification policy — integrated suite remains deferred

Do not rerun unchanged A20/49 regression, 22 cleanup-controller, 4 recovery-policy or other previous successful suites without a source change or receipt mismatch. Do not run the full integrated U2 acceptance suite in this build wave.

Run only checks necessary to prove:

- every changed native translation unit compiles with strict warnings
- every changed TypeScript unit typechecks
- every changed Python/JS tooling file parses
- focused state-machine assertions cover only newly added/changed logic
- the source manifest and full diff package are complete and deterministic
- all generated artifacts bind to the exact source input hashes

Do not modify, skip, delete, weaken, rename or replace existing acceptance tests. Do not report `TEST VERIFIED` for U2 or `UNIT CLOSED` from focused build checks.

## 10. Required A35 status and delivery

Deliver a complete A35 checkpoint ZIP with all source files, the full unified diff and populated matrices. Do not provide placeholders or links that only exist inside Replit. Make the archive downloadable in the Replit response.

The report must state:

1. Branch, HEAD, parent, starting A34 identity, final identity and all source entries.
2. Exact crosswalk from A34's `b3fe...` build receipt to the final `6a5...` source identity.
3. All changed file paths/hashes and all full source diffs.
4. Exact mapping forensic observations, including filesystem/mount, kernel fix state, descriptor-based statx, `map_files` readlink and open/fstat results.
5. Mapping classification. If not fully resolved, state `UNKNOWN` and the exact remaining proof.
6. Runtime closure and native tracer source implementation status.
7. Full reachable copy/write path inventory and durable state coverage.
8. Registry ABI v1/v2 compatibility and no-loss/refusal behavior.
9. Populated R3 maximum-live matrix and exact remaining null terms.
10. Populated R5 physical disk matrix and exact remaining null terms.
11. Owner/Guardian lifecycle source implementation and every remaining integration gap.
12. Catalog expected manifest, physical observed counts and verifier coverage.
13. Exact build/type/parse commands, exit codes, warnings, generated artifact hashes, failed/refused/not-run cases.
14. Health preservation result and protected gate values.

Use only these completion labels where justified: `SOURCE COMPLETE`, `BUILD VERIFIED`, `TEST VERIFIED`, `UNIT CLOSED`.

Final gate values must remain U1=CLOSED, U2=OPEN, U3=NOT ACTIVATED, U4=NOT ACTIVATED, application admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED and accounting incomplete unless independently proven otherwise.

Begin implementation now. Continue all independent source work. Do not stop after the mapping issue, after producing matrices, or after writing another plan.
