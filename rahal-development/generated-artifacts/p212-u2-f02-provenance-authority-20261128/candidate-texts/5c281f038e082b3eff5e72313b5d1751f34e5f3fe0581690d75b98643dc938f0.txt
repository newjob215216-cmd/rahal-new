# RAHAL P2.12 — A37.1 Master Replit-Only Sequential Execution and Closure Directive

**Owner-authorized engineering execution directive · Full implementation and mandatory qualification · U2 → U3 → U4 · No scope dilution**

**Target execution environment:** the current RAHAL Replit workspace only. A nested, isolated full-system Ubuntu 24.04 VM may be created and run from inside Replit if the current workspace actually supports it. Do not require the Owner to move the project to another cloud, IDE, machine, or service.

**Baseline package:** `A361-complete-source-and-evidence.zip` (exact uploaded archive SHA-256 `092ed7167d900509a8d0b59a7a49afbbdf67e4fb6b5a43aa7800aff19ecd5d63`).

**Historical execution directive:** `RAHAL_P2.12_A36.1_MASTER_SEQUENTIAL_EXECUTION_AND_CLOSURE.md` (SHA-256 `e9f510d062fbb1fc88bd78e05a2aeedcf42b33c95a177e14ff4ddeb05c7719b0`). It is included in the handoff package. A37.1 supplements and operationalizes it for a Replit-only qualification path. It does not erase, weaken, or replace any frozen A36.1/P2.12 requirement.

**Last evidenced checkpoint, not an assumption about the current live workspace:** branch `chore/dev-workspace-auth-hardening`; HEAD `a7b5c0c679135e95d30f1d6ecaa8991b99f7d56c`; parent `1ded02c89945ea1431decef20cf2bf5e7e061970`; source identity `1aba97d6b2041c4976e069bd6e5f483caaaf519f75ea27516ba69f19ccd5e015`; 206 source entries; 17 changed/new files.

**Last evidenced P2.12 status:** `U1=CLOSED`; `U2=OPEN`; `U3=NOT_ACTIVATED`; `U4=NOT_ACTIVATED`. `applicationAdmission=CLOSED`; `nativeMaterialization=REFUSED`; `capacityStatus=NOT_RESERVED`; `accounting.complete=false`.

**Execution rule:** execute real engineering work, not another planning-only report. Work only in the currently active unit. Do not begin U3 before U2 is genuinely `UNIT CLOSED`. Do not begin U4 before U3 is genuinely `UNIT CLOSED`. The single-prompt format does not override LOCKSTEP.

---

## 0. Owner authority, purpose, and non-negotiable acceptance rules

This directive authorizes substantial, evidence-bound completion work for the remaining P2.12 units in the order `U2 → U3 → U4`, entirely from the current Replit workspace and any isolated test VM launched from it.

The Owner remains the final decision-maker. The agent must make ordinary engineering decisions within already accepted contracts. Do not ask the Owner to repeat a decision already recorded in accepted source, the Owner Decision Register, A36.1, D8, D9A, or Sequence Policy A/B. Do not treat an agent suggestion, package README, upstream issue comment, compiler workaround, green subtest, generated matrix, or build report as a new Owner decision.

The goal is to complete the approved implementation and prove it. It is not to produce the appearance of completion.

Use the following completion labels separately:

1. `SOURCE COMPLETE` — every authorized implementation item in that unit is implemented and source-reviewed.
2. `BUILD VERIFIED` — every affected source, native module, binding and binary builds under the exact recorded toolchain; build receipts bind exact source and environment identities.
3. `TEST VERIFIED` — the full mandatory acceptance suite for that unit has run on the exact declared runtime and fixture environment, with no mandatory skips.
4. `UNIT CLOSED` — all Owner-approved unit closure conditions have passed with evidence tied to one final source identity.

Never infer one label from another. `BUILD VERIFIED` does not mean `TEST VERIFIED`. `TEST VERIFIED` does not mean `UNIT CLOSED` until all explicit requirements and evidence bindings are satisfied.

### 0.1 Deadline and execution efficiency

The deadline authorizes:

- Parallel implementation lanes inside the currently active unit when dependencies are independent.
- A bounded, deterministic research and capability preflight before selecting tools.
- Reuse of earlier receipts only when the exact source, runtime, compiler, kernel, environment, fixture and command bindings still match.
- Running focused compile/type/parse/regression checks as source changes, then running the full mandatory suite after that unit's source stabilizes.
- Continuing independent tasks when a separate lane is blocked.

The deadline does not authorize skipping the acceptance suite, changing an Owner decision, converting an unknown into zero, weakening a guard, using mocks as a substitute for native evidence, bypassing a security boundary, or starting a later unit early.

Do not promise that a unit will close merely because this directive is long or because time is short. Close it only when its evidence says it is closed.

### 0.2 Absolute project boundaries

Do not perform any of these actions:

- Commit, push, merge, rebase, amend, cherry-pick, reset, revert, clean, force-checkout, rewrite history, change remotes, change Git configuration, or promote to Main.
- Change Git history or destroy the current branch/checkpoint.
- Run migrations, deploy, restart the API, change live configuration, access production data, open or modify a live application database, or access Health databases.
- Change Health V9, Health V2, Task #8, Phase 1, Phase 2, accepted production schemas/contracts, prior evidence receipts, D8/D9A/Sequence A/B decisions, or protected source/evidence.
- Access, print, copy, or expose credentials, tokens, private keys, secrets or personal data.
- Disable seccomp, Yama, ptrace restrictions, LSM, AppArmor, SELinux, cgroups, sandbox controls, container controls or Replit security policy. Do not escalate privileges or add capabilities. Do not `chmod`/`chown` `/dev/kvm`, procfs, sysfs, mount points or system paths to force a probe to pass.
- Run destructive filesystem suites against the Replit workspace, its backing project volume, or any non-disposable block device.
- Install a package, kernel module, extension or native binary into the application runtime merely for qualification convenience.
- Replace an approved path with a mocked, fake, in-memory, HMAC-only, caller-boolean, weak-map, timestamp, log-line, or count-only substitute.

All tests must use disposable source copies, disposable databases and bounded test filesystems. Production/runtime entry points remain fail-closed. `applicationAdmission=CLOSED`, `nativeMaterialization=REFUSED`, `capacityStatus=NOT_RESERVED`, and `accounting.complete=false` remain until the exact corresponding evidence authorizes a status transition under the accepted contract.

### 0.3 Protected RAHAL principles

Preserve:

- “Other apps know the rider. RAHAL knows the motorcycle.”
- “Simple on the surface. Deep underneath.”
- AI explains; Core decides. Evidence proves; History remembers; Catalog defines; Algorithms calculate.
- Permanent motorcycle identity independent of rider/account; ownership epochs/transfers; immutable, provenance-aware history; privacy by default.
- Health deterministic and independent of subscription.
- Subscription → Effective Commercial State → Entitlement → Capability Access. Subscription never changes motorcycle identity, factual truth, provenance, verification authority, Health meaning or historic authority.
- RAHAL is not a marketplace.

Do not alter product behavior or scope while closing this engineering gate.

---

## 1. Live baseline reconciliation — start here, do not restart from A35

The A361 archive is a historical checkpoint, not permission to overwrite a newer legitimate descendant.

Before making any modification:

1. Read the live branch, HEAD, HEAD parent, ancestry to A361/A35, working-tree status, staged status and changed-path list.
2. Recompute the live source identity from actual source bytes using the canonical P2.12 identity routine. Do not accept the printed identity without recomputation.
3. Verify the uploaded A361 ZIP SHA-256 against `092ed7167d900509a8d0b59a7a49afbbdf67e4fb6b5a43aa7800aff19ecd5d63`.
4. Verify the embedded A35 ZIP against SHA-256 `8872d6c41f32226ebb46ad2bc2b71ea2e7b0655ed6c67670906a47b2b92b1856`.
5. Reconcile the A361 206-entry source manifest and its 17 changed/new files against actual workspace bytes. Verify all manifest sizes and hashes.
6. Reconcile all 4,256 protected outside-boundary files, 113 Health pins and 8,293 historical files from the A361 evidence, including actual bytes where the contract requires them.
7. Confirm the A361 HEAD `a7b5c0c679135e95d30f1d6ecaa8991b99f7d56c` is in the live ancestry or produce an exact source/path crosswalk if further descendants exist.
8. Preserve any newer legitimate work. Never reset to A361 or A35 to make evidence match.
9. Preserve prior reports and receipts byte-for-byte. New evidence gets new immutable filenames and new hashes.
10. Record the precise live baseline and all deviations before continuing.

If a live source change invalidates a prior receipt, mark only that receipt stale. Do not discard it or silently rebind it to new source bytes.

### 1.1 A361 checkpoint facts that must be independently confirmed

The A361 archive records:

- Branch `chore/dev-workspace-auth-hardening`.
- HEAD `a7b5c0c679135e95d30f1d6ecaa8991b99f7d56c`.
- Parent `1ded02c89945ea1431decef20cf2bf5e7e061970`.
- Source identity `1aba97d6b2041c4976e069bd6e5f483caaaf519f75ea27516ba69f19ccd5e015`.
- 206 source entries and 17 changed/new files.
- Focused disposable physical catalog counts: 9 tables, 46 explicit indexes, 8 PK autoindexes, 39 FK relationships, 0 physical operational triggers in the U2 phase.
- Nine catalog/backup/native/auxiliary cases, five unlink-helper cases and four tracer-emitter cases passed. These are focused checks, not the full unit acceptance suite.
- `BUILD VERIFIED` for affected sources only. `SOURCE COMPLETE=false`, `TEST VERIFIED=false`, `UNIT CLOSED=false`.
- Preserved checkpoint evidence: 4,256 outside-boundary files, 113 Health pins and 8,293 historical files.

The full machine-readable gap register is in `generated-artifacts/p212-a361/final/report.json`, `report.md`, `requirements-to-evidence.csv/json`, `matrices.json`, `r3-maximum-live.csv`, `r4-actors.csv`, `r5-physical-obligations.csv`, `guard-phase-and-proposals.json`, `source-manifest.json`, all raw receipts and the A361 source diffs. Read them, not merely the summary above.

---

## 2. Independent engineering research — inspect and use selectively

This section is a research map, not permission to import code blindly. Read the exact upstream documentation and source revision relevant to the selected method. Record repository URL, resolved commit SHA or release tag, license, relevant files, exact lines/functions, toolchain/runtime compatibility, adaptation delta, threat model, and test evidence. Use pinned commits, not floating `main`/`master`, for any source used in the evidence chain.

### 2.1 Chosen Replit-only test-environment strategy

Replit's published sandbox architecture describes a KVM-backed microVM for each sandbox, with nested virtualization available for development environments that launch their own VMs. It also describes role-specific containers inside the guest with distinct seccomp/device/capability permissions. Therefore nested VM testing is a technically credible first option, but the article does not establish that this particular project process can open `/dev/kvm` or run QEMU. Probe the current workspace before assuming access.

Selected platform source:

- Replit Frontier, “Inside Replit’s New Sandbox Engine, Part 1 — The Path to MicroVMs”: https://frontier.replit.com/sandbox-engine-microvms-part-1/

**Preferred environment:** an isolated, full-system Ubuntu 24.04 LTS guest VM launched from the Replit workspace. This is a test guest, not a request to move the project out of Replit.

**Acceleration order:**

1. Use QEMU system emulation with KVM only if `/dev/kvm` exists, is already accessible to the current process, a non-mutating open succeeds, QEMU reports KVM available, and the guest can start without changing any host/container security policy.
2. Otherwise evaluate QEMU system emulation with TCG software translation. QEMU documents TCG as a system-emulation accelerator on Linux and other POSIX platforms. It can be slower; measure available CPU, RAM, disk, and run-time limits before selecting it.
3. Do not substitute `qemu-user`, Docker, a chroot, a container, a systemd-nspawn container, or a mocked kernel for a full-system VM when the requirement is a guest Linux kernel.
4. If neither full-system path is safe and viable inside the current Replit project, document the exact denied capability and stop that evidence lane as `NOT_AVAILABLE_IN_REPLIT`. Do not change host policy or pretend a container is a VM.

Official QEMU introduction: https://www.qemu.org/docs/master/system/introduction.html

Use a signed/checksummed official Ubuntu 24.04 LTS server image. Resolve the exact point release, image URL, SHA-256 and signature from Canonical at execution time. Preserve the image and checksum in the evidence package. Prefer a normal Ubuntu Server image with required tracing/build tools; a minimal cloud image is acceptable only if all necessary packages can be added and the final guest state is fully manifested.

The VM must be disposable and isolated. Use no live project database. Disable inbound network services. Network access is only for fetching pinned source/images/packages through approved egress; do not inject secrets. Put the guest disk and snapshots under a bounded disposable directory, never in the project source tree.

**Crucial distinction:** a guest filesystem is not proof of the physical capacity, quota or CoW allocation of the Replit remote backing volume. Replit's article explicitly describes remote block storage and copy-on-write disk forks. Record the complete host path and every storage layer. A test that proves ext4/XFS behavior inside a guest proves the guest filesystem behavior; it does not by itself prove the remote Replit backing store's physical reservation. If that outer guarantee is not observable and enforceable, preserve `capacityStatus=NOT_RESERVED`.

### 2.2 Runtime and process-observation references

Use the following primary sources as targeted design references:

- CRIU: https://github.com/checkpoint-restore/criu and https://criu.org/Checkpoint/Restore
  - Reuse the process-tree/task, descriptor-table, `/proc` map, FD-info and ptrace sequencing ideas where suitable.
  - CRIU is a checkpoint/restore system, not a ready-made RAHAL identity proof. Its privilege and kernel assumptions must be checked. Do not import the whole project or assume it runs under the current Replit security profile.
- Linux `ptrace(2)`: https://man7.org/linux/man-pages/man2/ptrace.2.html
  - `PTRACE_SEIZE` does not stop the target. Use `PTRACE_INTERRUPT` and consume/wait for the corresponding stop before treating the tracee as stopped. Enable the required fork/vfork/clone/exec event options before the events that must be captured.
- Linux `pidfd_getfd(2)`: https://man7.org/linux/man-pages/man2/pidfd_getfd.2.html
  - It duplicates a target descriptor referring to the same open file description, subject to permission checks. It does not alone discover all processes that share a table.
- Linux `kcmp(2)`: https://man7.org/linux/man-pages/man2/kcmp.2.html
  - Use `KCMP_FILES`, `KCMP_VM` and `KCMP_FILE` when supported and permissioned. Treat `ENOSYS`, `EPERM`, incomplete coverage or a race as an unresolved proof, not evidence that objects are different.
- Linux `statx(2)`: https://man7.org/linux/man-pages/man2/statx.2.html
  - Record device, inode and mount identity only when the corresponding result mask is present. Record mount identity against `/proc/self/mountinfo`. A pathname or `readlink()` string is not backing-object proof.

### 2.3 Selected test projects and exactly how to use them

1. **Linux Test Project (LTP)** — https://github.com/linux-test-project/ltp
   - Use a selected, pinned subset for syscall/kernel conformance relevant to ptrace, pidfd, kcmp, statx, fallocate, mmap, pkey_mprotect and file operations, based on the exact guest kernel.
   - Record which tests require root or capabilities. Do not gain privileges to run them. LTP is a kernel behavior baseline, not RAHAL end-to-end proof.
2. **xfstests** — https://github.com/kdave/xfstests (kernel.org mirror)
   - Use only the relevant selected filesystem tests on a dedicated disposable guest block device or test filesystem.
   - Never point xfstests at the Replit project volume or any non-disposable host path. Many tests are destructive and require a dedicated scratch device.
   - It validates filesystem behavior, not the correctness of the RAHAL copy/registry state machine.
3. **libfiu** — https://github.com/albertito/libfiu
   - Consider it for deterministic user-space fault injection at named RAHAL test-only failure points. Its core API marks failure points in code and a separate control API turns them on/off. It is a test harness option, not a production runtime dependency.
   - If integration changes production source, isolate it behind an explicit test-only build flag and prove the production build contains no active injection path. Prefer RAHAL-owned, typed test hooks if they achieve the same coverage with less code.
   - User-space fault injection is not physical power-loss proof and not a substitute for an actual file-backed filesystem test.
4. **CrashMonkey / Ace** — https://github.com/utsaslab/crashmonkey
   - Review as an optional advanced filesystem crash-testing reference. It uses block-level tracing/snapshot techniques and may depend on kernel modules and a compatible guest kernel. Its published environment/kernel age and module requirements may not match this qualification target.
   - Do not make it a mandatory dependency. Use only if the exact pinned version builds and runs safely in the disposable guest. Otherwise retain it as a documented comparison, not an acceptance shortcut.
5. **QEMU** — https://www.qemu.org/docs/master/system/introduction.html
   - Use system emulation, a guest kernel, a dedicated test disk, QMP/monitor control and recorded snapshots for VM-level crash experiments. Distinguish process termination inside the guest from abruptly stopping the guest VM and from real power-loss behavior of the host's remote block layer.
6. **SQLite official source and documentation** — https://sqlite.org/src and https://www.sqlite.org/
   - Treat SQLite Fossil source ID/manifest as canonical. A GitHub mirror is a convenient source viewer only; verify its manifest UUID against the official source.
   - Use the Online Backup API: https://www.sqlite.org/backup.html
   - Use the authorizer documentation: https://sqlite.org/c3ref/set_authorizer.html
   - Use commit/rollback hooks documentation: https://www.sqlite.org/c3ref/commit_hook.html
   - The authorizer is invoked while SQL is compiled/prepared, not as a substitute for transaction-level row authority. Commit/rollback hooks have non-reentrant restrictions; a non-zero commit hook converts commit to rollback. Do not run SQL from inside these callbacks.
7. **Node.js exact-version source and docs**
   - Read the exact v26.13.0 source, not only a current documentation page: https://github.com/nodejs/node/tree/v26.13.0/src
   - Pinned SQLite API documentation: https://nodejs.org/docs/v26.13.0/api/sqlite.html
   - N-API stability reference: https://nodejs.org/api/n-api.html
   - N-API ABI stability does not turn private V8 internals, internal `node:sqlite` object layouts, or undocumented C++ interfaces into stable public APIs.

### 2.4 Research rules

For each upstream repository:

- Inspect README, LICENSE, build instructions, release/tag history, relevant source files, issues and pull requests that directly address the relevant behavior.
- Pin an exact commit hash or release tag. Record retrieval date, license and SHA-256 of any imported file.
- Explain why the tool is technically applicable to the precise RAHAL gap and what it cannot prove.
- Do not copy a full library when a narrow tested technique is sufficient.
- Do not vendor code with incompatible licensing or unclear provenance.
- Do not let upstream issue comments override official documentation, source behavior, or accepted P2.12 decisions.
- Keep all research clones and source archives outside the application tree and outside the final source identity unless the code is formally adopted, reviewed, licensed and tested.
- If network access is blocked, record that; do not invent repository inspection or claim that a source was studied.

Create `generated-artifacts/p212-a37/research/repository-review.csv` and `.json`, containing URL, resolved commit/tag, license, files reviewed, technique adopted/rejected, exact RAHAL gap mapped, version compatibility, limitations and evidence.

---

## 3. Replit capability preflight and environment decision

Perform a read-only preflight before attempting any nested VM or runtime-tracing action. This preflight must not alter the host/container security posture.

Capture, with command, exit code, stdout, stderr and timestamp:

- `uname -a`, `uname -m`, `/proc/version`, `/proc/cmdline` (redact unrelated secrets if any).
- QEMU system binary version and supported accelerators, if installed.
- `/dev/kvm` existence, device metadata and whether the current user can open it without changing permissions.
- Current process effective capabilities, seccomp status, no-new-privileges, namespace IDs, ptrace scope and relevant procfs visibility.
- `/proc/self/mountinfo`, `/proc/mounts`, `statx` results for the actual workspace, actual Scratch candidate, `/tmp`, and each test path.
- cgroup v2 mount, controllers, limits and current process membership; read only.
- Available disk bytes, inodes, file quota information exposed to the process, memory limits, CPU quota, and process/FD limits.
- Whether the QEMU guest image and dedicated disk can fit within an explicitly bounded scratch allocation without approaching the project-volume limit.
- Network/registry reachability for official Ubuntu, QEMU, pinned GitHub and Canonical checksum/signature resources.

Never reveal credentials or environment secrets while collecting this evidence.

### 3.1 Environment selection gate

Produce one explicit result:

- `REPLIT_NESTED_KVM_AVAILABLE` — full-system VM starts with KVM and meets all required isolation/resource checks.
- `REPLIT_QEMU_TCG_AVAILABLE` — full-system VM starts under TCG and meets all resource/runtime checks.
- `REPLIT_FULL_VM_UNAVAILABLE` — neither is possible without prohibited privilege changes or unbounded resource risk.

If a guest is available:

1. Verify the Ubuntu 24.04 image checksum/signature from Canonical.
2. Create a bounded, disposable guest disk. Prefer an explicitly sized raw block file/device only when its host-side allocation behavior is measured; otherwise use a bounded format and document its sparse/COW semantics.
3. Boot a real Ubuntu kernel and record guest kernel config/version, filesystem, mount options, block topology and available capabilities.
4. Install only the necessary pinned test tools, compiler and tracing utilities. Preserve package versions and image manifest.
5. Copy the exact reconciled RAHAL source snapshot and frozen Node runtime into the guest, verifying every source/runtime hash after transfer.
6. Run RAHAL Owner, Guardian, Worker, tracer, broker and recovery processes inside the guest for the qualified test scenarios. Do not merely run an unrelated synthetic process tree and claim RAHAL actor closure.
7. Ensure all required test evidence is copied back to the Replit project as immutable receipts and independently hash-verified.

If a guest is unavailable, continue safe source implementation and all tests possible in Replit. Mark guest-dependent evidence honestly as `NOT_AVAILABLE_IN_REPLIT`; do not report the dependent gate closed.

### 3.2 What the guest VM can and cannot prove

The guest can prove the behavior of the actual RAHAL process tree, Node runtime, SQLite engine, guest kernel, guest filesystem, and guest virtual block device executed inside that VM. It does not automatically prove:

- That the Replit outer host exposes identical ptrace, kcmp, procfs or mount permissions.
- That the Replit project process has access to `/dev/kvm` simply because Replit supports nested virtualization at the platform level.
- That a guest ext4/XFS quota proves the capacity or reservation of Replit's outer remote block-storage service.
- That a guest disk image backed by remote copy-on-write storage has a guaranteed physical allocation outside the guest.
- That process `SIGKILL` is equivalent to power loss or whole-VM failure.

Separate the host, guest, guest virtual disk, filesystem quota and remote backing-storage identities in every R4/R5 receipt.

---

# PART I — U2: FINISH IMPLEMENTATION AND CLOSE

## 4. U2 objective and exact remaining gap list

U2 must establish the pre-enforcement catalog and Safe Scratch Inspector, complete actual Owner/Guardian lifecycle, close runtime/mapping proof, establish preventive memory and disk bounds, preserve legacy compatibility, and pass all mandatory acceptance scenarios.

The A361 report leaves these conditions open or partial:

| Requirement | A361 status | Exact remaining work |
|---|---|---|
| U2.1 physical catalog | PARTIAL | Counts and full disposable main/backup definitions match; retained real Owner path not qualified. |
| U2.2 U2/U3 phase distinction | SOURCE_PRESERVED | Keep U2 physical operational trigger inventory empty; prove the actual fixture/Owner path has no U3 enforcement installed. |
| U2.3 Safe Scratch Inspector | OPEN | Same-engine backup and native reader passed in isolation; actual retained Owner pipeline, MAIN/WAL/SHM fence, limits and source immutability remain incomplete. |
| U2.4 actual actor lifecycle | OPEN | Five helper tests passed; actor death, ENOSPC, interruption, close, cleanup, recovery and all supported copy routes remain incomplete. |
| U2.5 native runtime/mapping | OPEN | `kcmp` returned ENOSYS; `map_files` open returned EPERM; actual all-actor sharers, backing identity, COW and VMA lifetime are unqualified. |
| U2.6 preventive R3 memory | OPEN | 184 rows still include unknown maxima, instance counts, allocator overhead and overlap. |
| U2.7 preventive R5 disk | OPEN | The diagnostic fixture path is recorded, but quota/CoW/metadata/full physical reservation and isolated ENOSPC proof remain incomplete. |
| U2.8 V1/incompatible immutability | PARTIAL | Negative catalog fixture refusal exists; final integrated V1/incompatible immutability suite has not run. |
| U2.9 mandatory acceptance | OPEN | Focused checks only; full mandatory suite not run. |
| U2.10 receipt bindings | CHECKPOINT_BOUND_ONLY | Checkpoint-bound receipts exist; no final closure suite at one final source identity. |
| U2.11 preservation | VERIFIED_FOR_CHECKPOINT | Recompute against the live workspace and final U2 source identity. |

Do not delete, collapse or rename these requirements. Add subrequirements if needed, with an exact crosswalk.

## 5. U2 Workstream A — complete actual physical catalog and Safe Scratch Inspector

### 5.1 Physical catalog

Maintain the frozen expected catalog:

- 9 tables.
- 46 explicit indexes.
- 8 primary-key autoindexes, counted separately from explicit indexes.
- 39 foreign-key relationships.
- 0 U3 operational physical triggers in the U2 phase.
- Existing logical image layouts `42/47/22` and schema object limit `64`.

Do not count 155 composite-FK component rows as 155 relationships. The relationship count is 39. Preserve the corrected counting rule and prove it with an assertion that distinguishes FK rows/columns from FK constraints.

Build a deterministic manifest containing exact:

- Object names, object types and canonical ordering.
- Table CREATE SQL, columns/order/types/nullability/collation/defaults/PKs.
- STRICT/WITHOUT ROWID attributes where present.
- Generated/hidden columns and their expressions.
- CHECK constraints and exact SQL.
- Explicit index SQL, uniqueness, partial predicates, expressions, columns, collation and direction.
- PK autoindexes and their origin.
- FK parent/child columns, target, ON UPDATE/DELETE actions, MATCH and deferrability/initial timing.
- Trigger inventory, which must be empty of U3 operational triggers for U2.
- Per-object digest and full-catalog digest.

Use same-engine, file-backed SQLite 3.54.0 observation. Complement `sqlite_schema` with `table_xinfo`, `index_list`, `index_xinfo`, `foreign_key_list`, `foreign_key_check`, `integrity_check` and exact CREATE SQL parsing. Verify actual deferred FK behavior by performing transaction experiments and observing `COMMIT`. Do not infer deferrability from `foreign_key_list` alone. Do not confuse `integrity_check` with FK validation. Read back each pragma output; unknown/typo PRAGMAs can be ignored by SQLite.

Run the final reader against the actual retained Owner/Inspector pipeline, not just a helper process. The database must be a disposable RAHAL-generated fixture and must use the pinned engine. Never open application or Health databases.

### 5.2 Safe Scratch Inspector

Complete the retained Owner path with these properties:

1. A trusted Inspection Lease fences source mutation during the observation/backup window.
2. Source identity is bound to file descriptor and mount/device/inode identity, not merely pathname.
3. MAIN/WAL/SHM consistency is handled according to the exact SQLite version and connection lifecycle.
4. Coherent snapshot is created using SQLite Online Backup API or the frozen accepted native equivalent. Never `cp` a live SQLite database pathname and call it a coherent backup.
5. Backup destination is private, new, bounded and inaccessible to untrusted writers.
6. Page count and size limits are checked before full materialization.
7. Same-engine reader verifies effective connection limits after setting them. Do not assign a JavaScript property and assume the native SQLite limit changed; A361 already found that `limits.schema` assignment was not a native SQLite limit API.
8. Raw wire cap is checked before wire-buffer allocation. Then row/cell bounds are checked before UTF-8 decode, row construction, unbounded arrays, `.all()` or equivalent materialization.
9. Use bounded statement iteration only after byte bounds are proven; an iterator alone does not establish pre-allocation bounds.
10. Return exact `V2PhysicalObservation`, exact catalog comparison and explicit unknowns.
11. Close statements/databases, reconcile registry and Guardian state, sync required directories and prove the Scratch object is physically released only after all holders are gone.
12. Record before/after identities showing the original MAIN/WAL/SHM files were not checkpointed, truncated, replaced, deleted or otherwise modified unexpectedly.

### 5.3 Inspector tests

Run tests for:

- MAIN only; MAIN+WAL; MAIN+WAL+SHM; missing, malformed or unexpected sidecars.
- Concurrent source writer while lease/backup runs; exact lock/fence behavior.
- Backup interrupted at each step; retry/restart/cleanup and no source mutation.
- Altered, missing, unexpected and duplicate catalog objects.
- Missing and extra triggers; U2 must reject any unexpected operational U3 trigger.
- Column order, hidden/generated expressions, checks, index details, FK actions and actual commit-time deferred behavior.
- Schema limit readback from the actual engine and a limit-plus-one rejection.
- Wire, row and cell max, max-plus-one, invalid UTF-8 and overlong field inputs, verified before decode/materialization.
- V1 and incompatible DB refusal with byte-for-byte before/after identity.
- Reopen and inspection after process restart, Worker loss, Guardian loss, partial backup and cleanup failure.

## 6. U2 Workstream B — actual Owner/Guardian/Worker/tracer lifecycle

A361's five helper checks are useful but do not constitute the required actor lifecycle. The 12-stage reachable-copy matrix marks real actor qualification `OPEN`. Close it by executing the real retained application actor path in the isolated qualification environment.

### 6.1 Preserve the accepted copy state machine

Preserve all existing states and transitions in source, including registered intent, partial copy, verification, uncertain close, cleaning and quarantine. Do not reorder durability/cleanup steps unless the accepted contract explicitly permits it. A partial file must be registered before a cleanup path can target it. A cleanup failure retains its durable intent and ownership record. Do not release registry/accounting capacity until physical absence, zero live holders and durable parent-directory state have been proved.

Keep ABI V1 receipts immutable. Unsupported/incompatible V1 data must refuse without rewrite, conversion, normalization, truncation or deletion. ABI V2 copy-progress evidence must remain versioned and must not retroactively mutate V1.

### 6.2 Qualify every reachable supported route

Reconcile the 12-stage matrix against actual call sites and the exact Node/libuv/native implementation. At minimum examine:

1. Scratch root creation and registration.
2. File creation and registration before copy.
3. `posix_fallocate`/`fallocate` reservation and failure semantics.
4. Source reads and partial/short read handling.
5. `write`, `pwrite`, `pwrite64` via the actual Node/libuv/native path, including short writes and `EINTR`.
6. Sequential writes and shared offset handling.
7. `writev`/`pwritev` routes; either prove the full lifecycle or explicitly reject them before use.
8. `copy_file_range`, `sendfile`, `splice` and other kernel-copy paths; either prove actual interception and byte accounting or refuse them before a copy can start.
9. `mmap`/`mmap64`, `mremap`, `munmap`, `mprotect`, `pkey_mprotect`, `ftruncate`, direct allocation and writable alias routes; prove or refuse before an unsupported mapping/allocation can exist.
10. Registry save, unlink/rmdir, rename, link and metadata paths.
11. File sync, directory sync, identity/digest verification and `COPY_VERIFIED` transition.
12. Any direct syscall or alternate writer route that can bypass the selected API; close it or fail closed.

Do not label a route “covered” just because a wrapper exists. Trace the actual application path from the Node call through libuv/native syscall entry and exit into the correct Guardian/registry transition.

### 6.3 Mandatory all-actor failure matrix

Run positive and injected failure cases with real Owner, Guardian, Worker, tracer, broker, supervisor and recovery helper processes. Include:

- Owner normal start/finish.
- Guardian normal start/finish.
- Worker normal copy, worker restart, worker `SIGKILL` at every meaningful copy stage.
- Owner death while Guardian is live; Guardian death while Owner is live; both deaths; broker/supervisor/tracer loss; recovery helper restart.
- Process death before create, after create but before registration, after registration, during reservation, during read, after each write chunk, after sync, before/after directory sync, before/after verification, during close, after unlink and before journal update.
- `ENOSPC`, `EDQUOT`, `EINTR`, `EIO`, short read, short write, failed `fdatasync`, failed `fsync(file)`, failed `fsync(parent directory)`, close error, unlink error, `rmdir` error, rename error, registry/journal partial write and reopen failure.
- Abrupt stop and recovery of each actor, repeat recovery, double cleanup, cleanup of already-absent files, and quarantine of ambiguous ownership.
- Open file descriptors retained after unlink; duplicated descriptors; inherited descriptors; FDs passed via `SCM_RIGHTS`; stale aliases; and all discovered process/thread sharers.
- Verify that `CLEANED` is not recorded while any holder remains and that untrusted readers cannot open a partially copied file.

Use bounded fault injection. A test-only library such as libfiu may be considered, but never use preload to alter the production runtime. Prefer explicit, named, test-only injection points in the narrowest RAHAL wrapper if already compatible with the source contract. The production build must prove those hooks are absent or disabled.

### 6.4 Durability order

Test the actual durability sequence, not just mocked return values. A file sync does not automatically make its parent directory entry durable. The receipt must identify:

- Exact file FD/object identity.
- `fdatasync`/`fsync` order and results.
- Parent directory FD and `fsync` result after create/rename/unlink operations where required.
- Journal write/sync and registry order.
- Physical file absence and block/metadata release evidence.
- Recovery decision and immutable evidence result.

A successful `unlink()` does not prove all open descriptors are closed or physical blocks are released. Preserve quarantine when evidence is incomplete.

## 7. U2 Workstream C — close R4 runtime, descriptor, mapping and backing identity

A361 records `kcmp=ENOSYS` and `map_files` open `EPERM`. These are blockers, not passes. `readlink()` showing an expected path is not backing identity. The tracer's four emitter tests are only a focused check.

### 7.1 Run the actual process tree from before exec

Run actual RAHAL processes inside the isolated Ubuntu guest where available. The tracer must attach before the first relevant `exec` or be the direct trusted launcher so no descriptor/mapping creation can occur before tracing starts.

Track all relevant actors and runtime images:

- Owner, Guardian, Worker, tracer, broker, supervisor, recovery helper.
- Node executable and actual `PT_INTERP` loader.
- All loaded native addons and their dependencies, including libc, libstdc++, libgcc_s, libatomic and every other observed DSO.
- Actual SQLite engine image and source identity.
- Threads, child processes, helpers and any sidecar process.

Bind executable and library paths to opened descriptors and exact device/inode/mount/build IDs and SHA-256 where possible. Record `/proc/<pid>/exe`, maps, map_files metadata, fdinfo, mountinfo and statx masks. Hash before and after each controlled runtime batch.

### 7.2 Required event coverage

Trace entry and successful exit, result, PID/TID, timestamp/sequence, resource identity and relevant flags for at least:

- `fork`, `vfork`, `clone`, `clone3`, exec family, exit and wait events; include `CLONE_VM`, `CLONE_FILES`, ptrace options, thread/task IDs, and process ancestry.
- `open`, `openat`, `openat2`, `creat`, close, close_range, dup, dup2, dup3, fcntl duplication/status changes, `fcntl(F_SETFL)`, `pidfd_open`, `pidfd_getfd`.
- `sendmsg`/`recvmsg` and SCM_RIGHTS descriptor transfer; any helper IPC that transfers FDs.
- `mmap`, `mmap2` where applicable, `mremap`, `munmap`, `mprotect`, `pkey_mprotect`, `msync`, `madvise` relevant to the memory mapping policy, and file truncation/allocation paths.
- `memfd_create`, `ftruncate`, `fallocate`, `posix_fallocate` wrapper path, direct I/O and any discovered route capable of creating writable aliases.
- Any io_uring or asynchronous path that can issue a file/mapping operation; if present, trace its setup, submission, completion and resource ownership or explicitly refuse it.

Pair syscalls using task identity and a unique per-entry sequence. Do not pair by PID alone; handle restarts, signals, clone inheritance, exec, exit and tid reuse. Retain both raw events and parsed event tables. Every entry must be paired with one actual exit or an explicit termination/interruption reason.

### 7.3 Prove sharing and VMA identity

For each relevant FD and VMA:

1. Identify creation syscall and exact returned descriptor.
2. Follow every inheritance/duplication/transfer path, including process-shared FD tables and `SCM_RIGHTS`.
3. Use `kcmp` as an independent cross-check only if the kernel exposes it and permission allows it.
4. Use `pidfd_getfd` where permitted to inspect the target's descriptor; do not claim it finds every sharer by itself.
5. Capture `mmap` entry with exact FD identity and flags, then successful return address/length and resulting VMA identity.
6. Follow all `mremap`, `munmap`, `mprotect`, `pkey_mprotect`, fork/CLONE_VM and exec transitions until every VMA/FD holder is gone.
7. Prove that no read-only Scratch mapping can later become writable. A path that can change permissions or create writable aliases must be refused unless the accepted contract's complete lifecycle is proven.
8. Record backing identity using causal syscall evidence plus fd/mount/inode evidence. A pathname string alone is insufficient.
9. Account for private COW semantics. If the mapping can privately modify pages, the mapping's private memory lifetime and source backing must be distinguished. If the required page-level COW or relocated backing cannot be proved with available observation, mark that mapping unqualified and refuse it.
10. Do not infer `not shared` from `kcmp=ENOSYS`, `EPERM`, missing `/proc` data, incomplete trace or absence of a sampled event.

If a `map_files` open is still denied inside the guest, do not force permissions. Evaluate whether the accepted causal method can establish exact VMA-to-FD association through complete trace coverage. If it cannot, keep `mappingClassification=UNKNOWN` and U2 open.

### 7.4 Environment source-binding rule

Record both the outer Replit workspace environment and the inner VM environment. The qualified actor trace must bind to the actual guest kernel, Node executable, loader, native modules, SQLite source ID and test fixture. Do not combine a tracer result from one environment with an application result from another and call it one proof.

## 8. U2 Workstream D — preventive whole-engine R3 memory admission

The 184-row A361 `r3-maximum-live.csv` is a gap register. Complete all rows. No unknown may silently become zero.

For every source allocation/capacity site and every phase, derive and record:

- Exact source file/function/line and allocation site.
- Raw payload bytes maximum.
- Maximum simultaneous instance count and its enforcing source path.
- Maximum total payload.
- Allocator metadata/fragmentation/rounding overhead, with source or allocator-specific bound.
- Start and end lifetime, including retained-after-error/close/owner-death cases.
- Overlap relationships; assume coexistence unless mutual exclusion is proved by code and tests.
- Release event and proof that actual memory/allocator resources are released.
- Peak contribution to the phase-wide total.
- Preventive enforcement point before allocation, decoding, row construction or native call.
- Receipt and test proving maximum and maximum-plus-one behavior.

Cover at least Owner, Guardian, tracer, every traced task, Worker, broker/recovery, Node/V8 heap, native heap, allocator metadata, external Buffers/ArrayBuffers, SQLite parser/VDBE/pager/page cache/mappings, catalog/schema objects, row/cell/wire representations, comparison/projection/serialization copies, copy buffers, registry/receipt/journal/recovery, runtime diagnostics and process termination.

### 8.1 Admission mechanics

- Derive bounded input sizes before allocation. Enforce the raw wire cap before the initial wire buffer allocation.
- Enforce cell and row caps before UTF-8 decode, JS string creation, row object construction and aggregate arrays.
- Avoid `.all()`, unbounded `collect`, whole-file `readFile`, or a hidden materialization step on the accepted inspection path.
- Bound actor/process/connection/statement counts before creating them.
- Bound native buffers, SQLite page cache, backup page size, and all per-actor copies with actual native readback.
- Use one conservative peak formula with all overlap and metadata terms accounted.
- Use cgroup v2 and runtime telemetry as secondary hard containment and corroboration, not as a substitute for deriving/enforcing source-level maxima. `memory.max`, `memory.peak`, RSS, RLIMIT_AS and V8 heap limits are not alone a whole-engine proof.
- If allocator metadata cannot be bounded, replace only with an accepted bounded allocator or retain refusal. Do not guess an overhead percentage.
- Any `UNKNOWN` value keeps `accounting.complete=false` and memory admission refused.

### 8.2 Required R3 tests

- Every maximum and maximum-plus-one input, row, cell, wire and allocation count.
- Simultaneous worst-case instances at each phase boundary.
- Overlapping lifetimes where release is delayed by open FD, retained Buffer, SQLite statement, VMA, or uncertain close.
- Owner/Guardian/Worker loss during allocation and recovery.
- Verify rejection before allocation using instrumented allocator/wrapper counters, not after allocating and checking RSS.
- Assert the computed peak is no greater than the approved capacity and all unknown terms are zero only when proven exactly zero by code/contract, never by absence of a test.

## 9. U2 Workstream E — preventive whole-engine R5 disk reservation

Complete the ten physical terms exactly:

`MAIN + WAL + SHM + SQLiteTemp + WorkerFiles + Scratch + Registry + CleanupJournal + RecoveryMetadata + OtherBoundedArtifacts`.

For each term, derive exact maximum size, number of instances, block rounding/allocation unit, inode and directory metadata, quota/project quota, CoW/reflink/overlay behavior, peak overlap, retention after Owner/Guardian/Worker loss, uncertain close/unlink, and physical release evidence.

### 9.1 Bind the actual storage path

Identify the exact canonical Scratch root that the accepted Owner/Guardian path uses. Record:

- Canonical directory path and directory FD.
- Mount namespace and `/proc/self/mountinfo` entry.
- `statx` device/inode/mount ID and returned mask.
- Filesystem type and mount options.
- Quota/project quota and hard limit, if exposed and already enabled.
- Allocation unit, actual `st_blocks`, inode and directory metadata behavior.
- Reflink/CoW/overlay behavior and all parent storage layers.
- Any guest virtual block image, raw/qcow2 backing chain, snapshot and host file allocation.

A fixture root is not the production/actual Scratch root unless the actual code uses that same canonical path and every storage layer is bound. `/tmp` and `/` are not substitutes for the real target path.

### 9.2 Reservation and admission

- Reserve full worst-case capacity before first materialization or copy.
- Bind reservation to all ten terms, including SQLite temp/WAL/SHM and directory/inode metadata.
- Use actual supported filesystem/quota mechanisms and prove effective reservation readback.
- `posix_fallocate` covers only the specified file range; it is not proof for other files, quotas, CoW metadata or all simultaneous obligations.
- If using a guest virtual disk, prove the guest filesystem's hard bounds and separately record the outer Replit backing limit. Do not describe guest quota as physical remote storage reservation.
- Include two or more concurrent operations at worst-case overlap and retained orphan/quarantine cases.
- Prove capacity is not released on unlink alone, close failure, owner loss or ambiguous cleanup.
- Prove release only after all holders are gone, unlink is durable, parent directory sync succeeds, physical absence is observed and registry/journal reconciliation is durable.

### 9.3 Safe ENOSPC qualification

Never fill the project filesystem. Trigger ENOSPC and EDQUOT only inside a disposable, bounded guest block filesystem or a supported, explicitly bounded test quota. Test both data-block exhaustion and inode/metadata exhaustion where relevant.

Inject short writes, partial allocation, failed sync, failed unlink, failed directory sync, interrupted cleanup and crash/reopen. Validate the complete RAHAL state transitions. Preserve `capacityStatus=NOT_RESERVED` unless the actual whole-engine physical guarantee is proven and enforced.

If the Replit remote backing service does not expose enough quota/CoW/physical allocation information to prove the accepted outer-volume requirement, document the exact Replit boundary and keep R5 open. Do not invent provider-level numbers.

## 10. U2 Workstream F — V1 immutability, phase integrity, final receipt binding

- Reconcile all ABI V1 fixtures and receipts; hash them before and after every negative test.
- Refuse V1/incompatible modifications before any write. No conversion or mutation.
- Prove U2 trigger inventory is zero and future U3 proposal inventory is not mistaken for deployed enforcement.
- Keep historical fallback `A20_FAIL_CLOSED_FALLBACK` distinct from final operational guards.
- Bind every changed source, C/header build, TS/JS bundle, runtime, QEMU/guest image, kernel, filesystem, fixture, command, stdout/stderr and result.
- Existing A361 receipts stay immutable. Generate a final source identity and rerun any receipt whose binding is invalidated.

## 11. U2 mandatory acceptance suite and closure gate

Run the complete acceptance suite after U2 source is stable. No mandatory skips. The suite must include all sections above and at minimum:

1. Exact catalog object/SQL/column/index/FK/trigger definitions and phase distinction.
2. Actual Owner-path Inspector backup, bounded reader, MAIN/WAL/SHM states and source immutability.
3. Full Owner/Guardian/Worker/tracer/broker/supervisor/recovery lifecycle.
4. Every reachable supported copy path and explicit pre-use refusal for unsupported paths.
5. Process, task, FD/OFD, shared descriptor-table and shared-mm census from pre-exec through all exits.
6. Causal VMA-to-backing proof, mapping permission changes, fork/COW, relocation and release.
7. Whole-engine R3 source-derived maxima, overhead, instance and overlap enforcement.
8. Whole-engine R5 reservation, quota/CoW/filesystem metadata, isolated ENOSPC/EDQUOT and physical release.
9. ABI V1/incompatible immutability.
10. All positive, negative, boundary, concurrency, timeout, interruption, actor-loss, cleanup, recovery and restart scenarios.
11. Preservation of protected files and Git boundaries.
12. Final evidence/source/runtime/environment binding and repeatable receipt verification.

U2 can close only when all of these are proven on one final U2 source identity and the exact approved qualification runtime/environment. Report each requirement separately and cite its raw receipt/hash.

If any mandatory environment property is unavailable inside Replit, keep the affected evidence and U2 `OPEN`; continue only independent allowed work. Do not silently substitute another environment.

Only after U2 is genuinely `UNIT CLOSED` may you begin U3.

---

# PART II — U3: COMPLETE SQL ENFORCEMENT AND TRUSTED CORE AUTHORITY

## 12. U3 activation gate

Do not implement U3 while U2 is OPEN. The one-prompt instruction authorizes automatic progression only after a final U2 closure receipt proves all U2 conditions.

The following U2 conditions must still hold at transition: no U3 operational triggers have been installed before U3 starts; all U2 catalog/Inspector and R3/R4/R5 evidence remains intact; `applicationAdmission` and `nativeMaterialization` remain fail-closed until the U3 authority gate is proven.

## 13. U3 Workstream A — final Guard Catalog from approved Owner decisions

A361 records 27 U3 proposal definitions (the historical register has 28 proposals). The operational specification is not complete or accepted; proposals must not be treated as final SQL policy. `A20_FAIL_CLOSED_FALLBACK` is a denial-only compatibility/failure mechanism, not the final operational guard set.

Before installing any physical trigger:

1. Read the full live Owner Decision Register, frozen P2.12 contracts and all D8, D9A, Sequence Policy A/B and Close decisions.
2. Read `guard-phase-and-proposals.json` in full and reconcile all current 27 definitions and all 28 historical proposal classifications.
3. Create a per-definition decision row: `RETAIN`, `REPLACE`, `DROP`, or `DEFER`, with exact accepted Owner decision/source location, reason, semantic invariant and evidence.
4. Resolve table, operation, event, BEFORE/AFTER timing, predicate, SQL body, ordering and T/O values only where Owner-approved semantics define them.
5. Do not invent semantics for D9A, Sequence Policy A/B, deferred Close paths or unsupported schedules.
6. Preserve a typed refusal for every unresolved/unsupported schedule before the first SQL mutation.

Every final guard must bind:

- Stable guard ID/name.
- Exact table and INSERT/UPDATE/DELETE operation.
- BEFORE/AFTER timing and firing sequence.
- Exact SQL body and `WHEN` predicate.
- Old/new row image semantics.
- Invariant and accepted decision reference.
- Canonical DDL text/hash and full catalog hash.
- Direct-SQL bypass test.
- Success/refusal behavior and rollback expectations.

No trigger may be installed merely to satisfy a count. G1–G10 must each correspond to the accepted definition, not a guessed replacement.

## 14. U3 Workstream B — solve the trusted native same-connection authority bridge

This is the highest-risk U3 gate. Treat it as a native architecture problem, not a TypeScript method stub.

### 14.1 Existing source facts to verify

A361/A36.1 records:

- `authorityA28.node.c` contains the same-engine SQLite extension foundation, `SQLITE_INNOCUOUS` function, connection owner context, authorizer, commit/rollback hooks and explicit prepare/finish phases.
- `rahal28_bind_trusted_host()` currently has no caller.
- `connectionHostA29.node.c` provides N-API object/statement wrapper identity but deliberately returns `TRUSTED_CORE_CAPABILITY_ISSUER_DISABLED` from its prepare path and does not unwrap the private Node SQLite connection handle.
- `privateConnectionA29.node.ts` still refuses the Store connection/DML/COMMIT admission.

Read the full source and the exact Node v26.13.0 implementation and verify these facts independently against the live baseline.

### 14.2 Required investigation

Compare at least these candidate designs:

A. Existing public `node:sqlite` `Database.loadExtension()` bootstrap, with the extension receiving the exact `sqlite3*` handle through SQLite's documented extension entrypoint.

B. A single native module/library that exposes the Node-API module and SQLite extension entrypoint, while preserving a verifiable connection-specific registration path without extracting Node's private connection pointer.

C. A native trusted host/core implementation executing all authority derivation inside the extension/native layer, with a documented public Node-API surface that never accepts caller-supplied authorization proof.

D. Other public, documented, supported Node-API/SQLite mechanisms identified in exact v26.13.0 source and official documentation.

For each design, produce a threat-model table covering:

- Exact same `sqlite3*` connection and same SQLite engine source ID.
- How the actual Core issuer is bound to that connection.
- How another Database object/connection/thread/process cannot swap or replay the binding.
- How the capability is derived from authoritative persisted state.
- How statement/transaction sequencing is enforced.
- How extension loading is restricted and then disabled.
- How raw SQL, DDL, ATTACH, unsafe PRAGMA and direct DML bypass are refused.
- How connection close, auto-rollback, rollback, process death and ambiguous COMMIT are handled.
- How every resource/accounting obligation is complete before first SQL mutation.

### 14.3 Strict native security constraints

Never use:

- Guessed V8 object offsets/layouts or Node private symbols.
- Hidden exports or undocumented Node internals.
- Direct extraction or reinterpretation of the private SQLite pointer from a JS Database object.
- A second SQLite engine or second connection pretending to be the protected connection.
- A process-global authorized Boolean.
- A JavaScript Boolean, caller snapshot, user SQL token, JSON projection, WeakMap planning snapshot, arbitrary `External`, timestamp or log line as proof of trusted authority.
- An extension path supplied by a user/database or arbitrary writable directory.

The extension is executable native code. For any approved private bootstrap:

1. Validate the exact extension file by SHA-256, canonical path, open FD, device/inode/mount identity, read-only mode/ownership and no symlink replacement.
2. Verify SQLite version/source ID from inside the extension against the frozen 3.54.0 source ID.
3. Restrict `allowExtension:true` to a private bootstrap factory only.
4. Load the exact approved extension; validate its functions, authorizer, hooks and connection state; then immediately disable extension loading.
5. Set and read back `trusted_schema=OFF`, defensive mode and all accepted connection settings.
6. Ensure ordinary, administrative, read-only and test connections default to extension loading disabled.
7. Prove no SQL `load_extension()` or later extension load is possible.

A native extension entrypoint may receive the actual `sqlite3*` handle from SQLite. That fact alone does not prove that JS Core authority has been safely and unforgeably bound to it. The design must close that second boundary.

### 14.4 Required native authority state machine

Implement and test:

- Connection create/destroy; private owner context and trusted host registration.
- Begin operation and independently load bounded authoritative plan.
- Current Access/Writer/Recovery capability, scope, session, stream, ride, exact original writer epoch, permit/record custody, invocation/journal head.
- Exact ordered transitions and before/after images.
- Prepare/statement entry/prepare/seal/bind/execute/consume.
- Connection-specific SQLite authorizer with exact allow-list on every protected connection.
- Journal append and approved Ledger projection with exact physical guard mechanism.
- Complete resource/capacity/accounting before first SQL mutation.
- Exact post-state validation before COMMIT.
- Commit/rollback hooks respecting SQLite non-reentrancy.
- Commit result, timeout, connection close, auto rollback, process death, ambiguous result and quarantine/recovery.
- One-use capability expiry and transaction-local context cleanup on every terminal path.

No caller-supplied SQL may create or mutate P2.12 authoritative rows outside the private operation path.

### 14.5 Authorizer and hooks limitations

Respect documented SQLite semantics:

- `sqlite3_set_authorizer()` is invoked during prepare/compile on a particular connection. It is not a row-level runtime authorization engine or a standalone transaction state machine.
- One authorizer per connection; callback rules and reentrancy limits must be respected.
- Commit/rollback callbacks are not reentrant. Do not run SQL or prepare/step a statement from inside them.
- A non-zero commit-hook return converts COMMIT into rollback.
- Rollback callbacks have limits, including auto-rollback paths on connection close; recover authoritative state outside the callback.

### 14.6 U3 native bridge acceptance decision

If and only if the safe same-connection Core issuer bridge is proven and tested, continue to implement it. If no public, supportable, auditable design meets all accepted constraints, leave `trustedCoreIssuer=DISABLED`, `applicationAdmission=CLOSED`, the U3 authority gate `OPEN/BLOCKED`, and return the exact unresolved boundary and tested failed approaches. Do not make a fake bridge to satisfy the deadline.

This is not permission to stop all U3 work prematurely. Continue other U3 implementation only after U2 is closed and only where it does not depend on or undermine the missing authority boundary. Do not claim U3 closure while the issuer is disabled.

## 15. U3 Workstream C — authoritative repository loaders and accepted operation plans

Reconcile `OPERATION_SUPPORT28` and the live operation registry. A361 records 15 schedules, 14 typed unsupported schedules and one ordinary-failure lane still disabled. Preserve that fact until actual implementation/acceptance proves otherwise.

Complete only accepted supported schedules using actual repository-scoped loaders for:

- Access
- Writer
- Invocation
- Journal
- Permit
- Record
- Custody
- Scope
- Session
- Stream
- Ride

Every supported path must independently load exact persisted source state, original writer epoch, invocation/journal event identity, duplicate/replay identity, complete before/after images, final guard catalog, resource effects and accounting plan. The complete resource plan must be validated before the first SQL mutation.

Unsupported schedules remain typed unsupported. Do not enable a path because the mutation compiler can generate SQL. Do not convert a design proposal into operational support without the exact accepted semantics and authority path.

## 16. U3 Workstream D — implement G1–G10 SQL enforcement and real loaders

After the final operational guard catalog and native authority path are proven, install the accepted physical SQL enforcement on the exact protected tables and events.

Requirements:

- Every G1–G10 invariant installed according to its final approved DDL and exact order/timing.
- All real application/repository loaders route through the private connection and native Core authority.
- No ordinary connection, secondary pool, test helper, migration helper or administrative code bypass.
- DDL, ATTACH, unsafe PRAGMA, unapproved functions, savepoints, direct SQL DML and bypass routes refused before mutation.
- Exact old/new row images, accepted transition ordering, journal/publish/permit/record/custody relation and accounting.
- Prepare → Ride → Publish and D8 enforcement as already accepted.
- Exact replay identity is read-only and does not create duplicate durable evidence.
- Conflicting duplicate never overwrites the canonical state.
- D9A, Sequence Policy A/B, deferred Close and unsupported schedules retain typed refusal until the exact Owner-approved semantics exist.

## 17. U3 mandatory enforcement suite and closure gate

After U3 source stabilizes, run mandatory tests for:

1. Every supported operation through its real repository/application path.
2. Raw direct SQL INSERT/UPDATE/DELETE, DDL, ATTACH, unsafe PRAGMA, savepoint and unapproved function attempts.
3. Missing/altered/extra/duplicate/wrong-table/wrong-event/wrong-order/wrong-timing guard definitions.
4. Wrong Access, Writer, writer epoch, Invocation, Journal, Permit, Record, Custody, Scope, Session, Stream and Ride bindings.
5. Exact duplicate replay versus conflicting duplicate.
6. One-use native capability non-replay, connection swap refusal, cross-connection/thread/process binding refusal.
7. Rollback at every meaningful write/statement boundary.
8. Actual deferred FK behavior at COMMIT.
9. Two independent SQLite file-backed connections and an independent observer for lock/concurrency behavior.
10. Commit hook behavior, rollback behavior, auto-rollback on close, process death and ambiguous COMMIT recovery.
11. Resource/capacity/accounting plan complete before first mutation.
12. All supported/unsupported schedules and every refusal classification.
13. Protected Health/Task #8/Phase 1/Phase 2 data and evidence unchanged.
14. Final guard catalog hash, same-engine SQLite identity and receipts bound to final U3 source identity.

U3 closes only when all accepted supported paths are operational and SQL-enforced, every direct bypass is denied, the real trusted Core issuer is bound to the exact same SQLite connection, accounting is complete, every mandatory test passes and no required guard/schedule remains unresolved.

Only then may you begin U4.

---

# PART III — U4: NATIVE FILE-BACKED QUALIFICATION

## 18. U4 activation gate and exact runtime

Do not start U4 before U3 is `UNIT CLOSED`.

Use the final Owner-approved frozen qualification baseline unless the Owner has separately approved a runtime change:

- Node.js `v26.13.0`, Linux x64.
- Node executable SHA-256 `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
- Canonical GCC 12.2 `libatomic.so.1` path `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1` and SHA-256 `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
- SQLite `3.54.0`, Source ID `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
- Approved `node:sqlite` class names `Database` and `Statement`.

Reverify Node and libatomic hashes before and after each native qualification batch. Keep `LD_LIBRARY_PATH` command-scoped. Do not silently replace Node 26.13.0 with 26.13.1 or SQLite 3.54.1. The pinned qualification target is not automatically an approved production security version; preserve the separate security/update decision.

## 19. U4 real file-backed multi-process test runner

Build a source-bound runner that executes the actual U3 implementation on a disposable, bounded, file-backed SQLite fixture inside the accepted full-system guest if needed.

The runner must verify before executing:

- Final source identity and source manifest.
- Node executable, interpreter, all DSOs/addons, libatomic and SQLite source ID.
- Compiler/linker and native binary hashes.
- Guest kernel, filesystem, mount options, block device and storage bound.
- Ptrace/FD/descriptor/mapping capability required by the scenario.
- Fixture path, mount identity, permissions and absence of unrelated data.
- Guard catalog hash, schema and connection configuration.

Use actual on-disk SQLite files. `:memory:` tests may be auxiliary API checks only, never proof of locking, WAL, fsync, ENOSPC, crash, rename, cleanup, recovery or multi-process semantics.

## 20. U4 mandatory scenario matrix

Run at least:

### 20.1 Concurrency and isolation

- Two independent Owners or independent application processes/connections writing to the same canonical identity.
- Separate reader and writer processes.
- An independent third observer process records locks/waits and verifies outcomes.
- Exact lock behavior and budget; no timing-only assertion without observing the actual wait/resource.
- Duplicate request/replay versus conflicting duplicate, with no duplicate durable event and no overwrite.
- Two databases/connections opened simultaneously, ensuring trusted issuer connection binding cannot be swapped.

### 20.2 Transaction and replay boundaries

- Prepare, statement execution, journal append, projection, publish, acknowledgement, accounting and commit boundaries.
- Crash/interrupt before first write, after each write, before COMMIT, during COMMIT, after durable COMMIT but before acknowledgement and after acknowledgement.
- Ambiguous COMMIT response, process termination, reopen and authoritative recovery.
- Verify exact persisted row images and source identity after each outcome.

### 20.3 MAIN/WAL/SHM and filesystem

- MAIN only; MAIN+WAL; MAIN+WAL+SHM; absent/corrupt/mismatched sidecar cases.
- Reader/writer lock interactions and independent observer.
- Checkpoint, close, reopen and recovery only where allowed by accepted semantics.
- Short writes, partial writes, `EINTR`, `EIO`, ENOSPC, EDQUOT, failed file sync, failed parent-directory sync, close errors, unlink/rename/rmdir failures and journal interruptions.
- Actual bounded filesystem inode and data exhaustion.
- Cleanup and physical release after Owner, Guardian, Worker, tracer, broker and supervisor loss.

### 20.4 Crash semantics — distinguish them precisely

At minimum distinguish:

1. Application-level process kill (for example `SIGKILL` to Owner/Worker).
2. Guest OS abrupt termination / VM power-off via the QEMU supervisor and persistent virtual disk.
3. Host/remote-block-storage power-loss semantics, only if the environment exposes a supported test or provider guarantee.

Do not claim a process kill is a power-loss test. Do not claim a QEMU guest power-off proves physical Replit remote block storage durability unless the storage stack and flush/barrier path are also qualified. Use QEMU snapshots or an equivalent reproducible disposable disk lifecycle and record how guest write-cache/flush semantics are configured. Do not disable write barriers or fsync semantics to make the test pass.

### 20.5 Immutability, cleanup and accounting

- Capture source, fixture and protected-file hashes before and after.
- Prove V1/incompatible fixture byte immutability on refusal.
- Verify all registry/journal/cleanup state.
- Verify no resource capacity release while a holder, link, mapping, file or uncertain outcome remains.
- Verify final physical absence and durable parent state before release.
- Verify recovery is idempotent and exact replay remains read-only.

No mandatory skips. If a scenario requires a kernel/storage capability unavailable in the current Replit environment, record the exact failure and keep that qualification condition open.

## 21. U4 closure gate

U4 closes only when:

- The exact native runner executes the full application/authority code end-to-end under the approved runtime.
- Every required multi-process, file-backed, concurrency, observer, replay, rollback, crash, WAL/SHM, ENOSPC, short-write, sync, close, cleanup and recovery scenario passes.
- Runtime/mapping/FD/backing evidence is from the same exact process tree and environment as the file-backed scenarios.
- No mandatory test is skipped, mocked or replaced with an auxiliary in-memory test.
- Every receipt binds the final U4 source identity, runtime, kernel, filesystem, block/storage identity, fixture and command.
- Protected files and Git boundaries are unchanged.

---

## 22. Final P2.12 closure and release evidence

P2.12 may be reported `CLOSED` only if all of these are true:

1. U1 is `UNIT CLOSED`.
2. U2 is `UNIT CLOSED` with all U2.1–U2.11 requirements closed.
3. U3 is `UNIT CLOSED` with final guard catalog, same-connection native Core authority, authoritative loaders, operational G1–G10 enforcement and full acceptance evidence.
4. U4 is `UNIT CLOSED` with full native/file-backed qualification.
5. All mandatory receipts bind the exact final source-set hash and runtime/environment identity.
6. No mandatory test was skipped, weakened, deleted or replaced with a non-equivalent test.
7. All physical catalog, runtime, mapping, resource, ownership, accounting, filesystem, file-backed, concurrency, transaction and crash-recovery requirements are evidenced.
8. All protected Health V9/V2, Task #8 and Phase 1/2 files match their accepted hashes.
9. No prohibited Git/Main, deployment, migration, API restart, live DB or security-policy action occurred.
10. Final requirement-to-evidence matrix maps every requirement to exact source location, test, command, exit code, raw stdout/stderr, receipt SHA-256, source identity, runtime identity and environment identity.

If one requirement remains open, P2.12 remains open. Provide the exact blocker and do not claim a percent of closure as though it were a formal gate. You may provide a clearly labeled progress estimate, but it cannot replace the unit statuses.

---

## 23. Evidence packaging and reporting requirements

After every substantial checkpoint and every unit closure, create a complete, independently verifiable package under a new immutable path, e.g. `generated-artifacts/p212-a37/`.

Required files:

- `baseline/live-baseline.json` and raw command receipts.
- `research/repository-review.csv/json` and upstream pin/license/source digests.
- `environment/replit-preflight.json`, raw stdout/stderr and capability decision.
- `environment/ubuntu-guest-manifest.json`, verified ISO/cloud image hashes, QEMU command/options, kernel build/config, guest filesystem and block topology.
- `source/source-manifest.json`, source identity, changed files, complete diff and unit-specific diff.
- `evidence/requirements-to-evidence.csv/json`.
- Updated R3/R4/R5 matrices with no unknown hidden or converted to zero.
- Full actor lifecycle and fault-injection matrices.
- Exact catalog/guard catalog manifests and hashes.
- All test plans, selected upstream test references and limitations.
- Every command's stdout, stderr, exit code, duration and environment digest.
- Build and test receipts, raw process traces, SQLite outputs, filesystem/quotas/ENOSPC evidence, recovery results and protected-file checks.
- `report.md` and `report.json` with truthful statuses.
- Final complete source/evidence ZIP with every payload hash verified.
- Two independent package constructions compared byte-for-byte where deterministic packaging is possible.

Never overwrite A35/A361 artifacts or old receipts. Retain failed attempts and corrected attempts, clearly mark superseded diagnostics and identify the final accepted receipt.

The report must state separately:

- `SOURCE COMPLETE` / `BUILD VERIFIED` / `TEST VERIFIED` / `UNIT CLOSED` for each unit.
- `applicationAdmission`, `nativeMaterialization`, `capacityStatus`, `accounting.complete`.
- Exact environment label: host Replit vs nested Ubuntu guest.
- Exact open/blocked conditions and why.
- Any upstream project that was inspected, adopted, rejected or unavailable.
- Any requirement that cannot be proven inside the Replit boundary.

---

## 24. Execution order — begin now

1. Reconcile the current live workspace against A361 and preserve any legitimate descendant.
2. Perform the read-only Replit capability preflight and make the explicit nested KVM / QEMU TCG / unavailable decision.
3. Build the pinned Ubuntu 24.04 full-system test guest inside Replit only if the preflight proves it safe and viable.
4. Review the selected upstream references and pin exact commits/licenses; create the research matrix. Do not import packages without review.
5. Continue U2 source implementation in bounded parallel lanes. Close each A361 gap against the actual retained Owner/Guardian path, not only helpers.
6. Complete U2 source, then run its full mandatory acceptance suite. Do not start U3 until U2 is genuinely `UNIT CLOSED`.
7. After U2 closure, reconcile and implement the final U3 guard catalog and native trusted Core bridge. Continue all permitted U3 work; keep the authority gate closed if the bridge is not safe.
8. Complete U3 source and mandatory enforcement suite. Do not start U4 until U3 is genuinely `UNIT CLOSED`.
9. Run the full U4 file-backed/native qualification suite on the exact runtime/environment.
10. Reconcile all evidence and package final P2.12 closure only when every requirement is proven.

Do not return a plan and stop. Begin with step 1 now. Continue to make source-level progress in the currently active unit and report only evidence-backed status. If a hard platform boundary prevents a required proof, show the raw probe and exact boundary, keep the gate open, and continue all independent permitted tasks without weakening the contract.

---

## 25. Upstream reference index

The following list is included to make review reproducible. Resolve exact tags/commits at execution time and do not trust floating branches as evidence.

| Area | Primary reference | Intended use | Limitation |
|---|---|---|---|
| Replit sandbox + nested virtualization | https://frontier.replit.com/sandbox-engine-microvms-part-1/ | Understand platform microVM, nested-VM, role-container and remote COW architecture | Public platform architecture does not prove this project's current KVM/device/capability access or physical backing reservation |
| QEMU full-system emulation | https://www.qemu.org/docs/master/system/introduction.html | KVM when allowed; TCG full-system fallback; guest OS and block device | QEMU TCG can be slow; VM disk is not the same as the Replit remote backing layer |
| CRIU | https://github.com/checkpoint-restore/criu | Process/task/fd/maps/ptrace census design | Not a RAHAL proof harness; may require unavailable privileges/kernel support |
| Linux ptrace | https://man7.org/linux/man-pages/man2/ptrace.2.html | Pre-exec task tracing, seize/interrupt/event behavior | Requires permission and complete trace coverage; cannot override sandbox policy |
| pidfd_getfd | https://man7.org/linux/man-pages/man2/pidfd_getfd.2.html | Controlled descriptor duplication and observation | Does not discover all sharers by itself |
| kcmp | https://man7.org/linux/man-pages/man2/kcmp.2.html | Independent same-FD/FD-table/mm checks where supported | ENOSYS/EPERM is unresolved, not negative proof |
| statx | https://man7.org/linux/man-pages/man2/statx.2.html | Mount/device/inode identity with mask checks | Pathnames and missing masks are not backing proof |
| Linux Test Project | https://github.com/linux-test-project/ltp | Selected syscall conformance tests on the exact guest kernel | Kernel tests do not prove RAHAL end-to-end lifecycle; some tests need privilege, never escalate |
| xfstests | https://github.com/kdave/xfstests | Selected filesystem tests on a disposable guest block device | Destructive; never run against project/backing volume |
| libfiu | https://github.com/albertito/libfiu | Deterministic user-space failure injection | Does not simulate physical power loss or prove kernel/FS durability |
| CrashMonkey/Ace | https://github.com/utsaslab/crashmonkey | Optional filesystem crash testing research | Kernel module and kernel compatibility burden; not mandatory and not a substitute for RAHAL tests |
| SQLite Online Backup API | https://www.sqlite.org/backup.html | Coherent live SQLite backup | Must still integrate into the actual retained Owner pipeline and bound lifecycle |
| SQLite authorizer | https://sqlite.org/c3ref/set_authorizer.html | Connection-level prepare-time SQL action filtering | Not row-level/transaction authority by itself |
| SQLite commit/rollback hooks | https://www.sqlite.org/c3ref/commit_hook.html | Commit conversion, rollback notifications | Non-reentrant; no SQL from hooks; account for connection-close auto rollback |
| SQLite source | https://sqlite.org/src | Canonical SQLite source, source ID and manifest | GitHub mirrors must be checked against Fossil manifest/source ID |
| Node v26.13.0 source | https://github.com/nodejs/node/tree/v26.13.0/src | Verify exact built-in SQLite implementation and extension bridge | Do not use private internal pointers or unstable V8 layouts |
| Node v26.13.0 SQLite docs | https://nodejs.org/docs/v26.13.0/api/sqlite.html | Frozen public Node SQLite API | Qualification baseline only, not a production security approval |
| Linux cgroup v2 | https://docs.kernel.org/admin-guide/cgroup-v2.html | Secondary resource containment and peak telemetry | Does not replace source-derived preventive R3 accounting |
| fsync | https://man7.org/linux/man-pages/man2/fsync.2.html | File and directory durability | Must sync parent directory where namespace durability requires it |

---

**Final instruction:** execute the approved P2.12 work through the current Replit environment, use a nested full Ubuntu VM only when the preflight proves it is safe and available, preserve every accepted boundary, and close U2 → U3 → U4 only with the mandatory evidence. No false PASS. No skipped gate. No Main action. No production action.
