# P2.12 U2-A26 — Actual owner/guardian integration and runtime identity

**Outcome: partial actual-path implementation and executed focused qualification. Full A26 acceptance is NOT COMPLETE. R4 remains REFUSED.**

This is not another isolated source-owner model. The executed path imports the unchanged `storeOwnership.node.ts`, calls its `inspectV2A24OwnershipFixture`, runs the unchanged A24 launcher and exact retained A24 inspection bundle, and uses a separately manifested native A26 guardian wrapper around the unchanged A24 native main.

Ten focused cases executed successfully as individual commands in the final shell batch. This is not comprehensive U2 qualification. Several required abnormal cases remain unexecuted. No application observation or application database opening was admitted.

Receipt names below refer to `native-artifacts/a26/` beside this report's source. In the delivered ZIP those receipts are under `evidence/`, new source is under `sources/`, and this report is at the archive root. Large retained Node/SQLite/system images are referenced by hash, not duplicated.

## 1. Actual entry/exit Git state

Entry was reconciled before source changes:

| Item | Observed entry |
|---|---|
| Branch | `work/p212-unit-1-d8` |
| HEAD | `d44c6f9b8e97498da5de0f252e901aeeb83c3786` |
| HEAD tree | `ae20f64e2eddcf1e3de4106d669675df3004b7ec` |
| Main | `978ffe9ff76cbf2bde0c049baba7c40f2aabffcf` |
| Working tree | Clean |

This differs from the old A25 HEAD; it was not treated as unchanged. `entry.json` records the actual entry. `exit-verification.json` records the exact observed exit branch, HEAD, tree, Main, working tree, retained hashes and new source hashes. Platform checkpoints are not manual Git mutations.

Only new A26 source/report files were added under the allowed persistence directory. Native products, intermediate versions and receipts stayed in its existing ignored `native-artifacts/a26/` structure. No manual commit, push, merge, reset, rebase, cherry-pick, branch/remote change, workflow operation, deployment, application database access, production trigger installation or Health task mutation occurred.

## 2. Exact A24/A25 source and artifact hashes

A25 ZIP SHA-256:
`f4b1b3fca092ff0fc3f44011c21e19ac58f72f54069e81f6ce570c65d507bce4`.
Its CRC and all **52 manifested payloads** verified; the ZIP has 53 entries including its manifest. All eight delivered A25 source/report files and current manifested A25 evidence were preserved.

A24 ZIP SHA-256:
`1e98e93e8e11c7b2ee63064815a2f3ff680f3fdcf12392ffc0da5faa1c059cfb`.
Its CRC and 76 manifested payloads verified; it has 77 entries. All 14 recorded current A24 source hashes remain unchanged.

| Retained artifact | SHA-256 |
|---|---|
| Approved Node v26.13.0 | `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b` |
| Pinned libatomic | `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621` |
| Exact A24 inspection bundle | `c6e02d19bfed369a44992fbb55b19ddb08420e203a5259162e09ae4a5634539b` |
| Retained A24 guardian | `e12ab39fcacfabb4a29c0208389f2b5989982f2859fc08fefc0428ce7ef835a8` |
| Retained A24 support | `0b6dc15cb547c137181a665e49e467d032b2d2a09f81ce90fdf0f8316bb7174d` |
| Retained A24 lease helper | `a4c275f9b14a848f58be5b86dff6ba5a39c0fe1acd0e1bee4b2b6720dbd7ed9f` |
| Retained capture extension | `ad6acb28775cd81e7c6bff52c07d5153b7a5022ac36abccdca66303b9ec32bba` |
| New A26 guardian wrapper | `b709784849f8ffe8be5a1d65cafd990991a07382661d5d84f07ba7176edb78de` |

The new wrapper is **not** mislabeled as the original guardian binary. `build/manifest.json` retains both identities and every current runtime input pin. `entry.json` and `exit-verification.json` enumerate the exact retained source/artifact hashes, rather than a count-only claim.

Twelve retained A21 sources, 15 historical A23 sources and 13 retained A23 products/receipts were verified. Historical A23 bytes were compared against their retained Git reference, not incorrectly compared with intentional later A24 edits. Node and SQLite were not rebuilt or patched.

## 3. Complete descriptor-to-mapping identity method

`inspectionIdentityA26.node.c` qualifies the disposable fixture first: open a 4,096-byte file; fstat that descriptor; mmap from it; read the resulting VMA; compare device, inode, offset and extent; retain descriptor and mapping; rename the original; create a same-byte replacement with a different identity; demonstrate the original mapping remains readable; unmap and close; remove both files.

`descriptor-fixture-traced.ndjson` records exact `0:3c` device agreement before and after pathname replacement for that run. The recorded inode is run-scoped, not an oracle for another run. The same-byte replacement is explicitly a different inode.

`inspectionTraceA26.node.c` supplies a syscall-level observer. PTRACE_TRACEME was tested on the disposable child and was available; availability was not assumed. The observer follows fork/vfork/clone/exec and syscall stops. At a file-backed `mmap` entry it opens `/proc/<tid>/fd/<actual-fd-number>`, pins that backing file while the calling thread is stopped, records fstat, mount ID, size, seals, full descriptor hash and ELF PT_LOAD headers, and checks the returned VMA at syscall exit. Extent containment handles merged VMAs; file offset must still match exactly.

Each mapping record includes actual TID, `/proc/<tid>/stat` start identity, FD number at the operation, observer pin lifetime, requested protection/flags/extent/offset, VMA address/protection/offset/device/inode, hash and segment metadata. These are descriptor-operation observations, not later `stat(path)` inference.

**Not complete:** the observer does not globally serialize every thread's FD-table operations; the exact original descriptor's whole open-to-close lifetime is not reconstructed; kernel exec/interpreter mappings and every inherited mapping are not bound. The observer pin is a new open of the actual proc-FD backing, not a claim of shared file-description offset ownership. All these limitations remain explicit.

No PFN or kpagecgroup access was retried. No map_files access was retried. The legacy bundle's diagnostic opens are intercepted and refused in userspace before a kernel open; its normal private calculation/receiver bundle is unchanged. The suppression is qualification instrumentation, not an authority proof.

## 4. Every actual runtime dependency and mapping

The final normal actual-runtime trace contains **203 file-backed mmap records** across **55 scoped descriptor identities**. **34** mappings reconcile exactly; **169** successful mappings remain unmatched. `runtime-closure-manifest.json` preserves all those identities, record references, file extents, hashes, seals, actual mapped device/inode pairs, PT_LOAD headers and explicit unmatched classes.

It also contains raw owner, Supervisor and Worker map snapshots, seven observed exec events and 17 pathname metadata records from actual observed paths. Metadata includes build IDs where available, interpreter declarations, DT_NEEDED entries, hashes and rounded extents. These later metadata records are labeled **not mapping identity proofs**.

Actual late `dlopen` effects are present among the syscall mmap records, including retained native support/capture images and the sealed diagnostic-suppression image. Exact artifacts remain separately identified by hash even though several memfds share the same display name.

**No claim of every runtime mapping being proved:** Guardian/kernel exec mappings, some inherited mappings, dynamically altered FD tables and the observer's own runtime remain unresolved classes. Static DT_NEEDED declarations are not substituted for executed dependency closure.

## 5. Exact device/inode/offset reconciliation

The bridge reproduces the external device mismatch while holding the actual operation's backing descriptor, not merely reopening its original pathname.

The disposable traced fixture already shows a representative Nix libc descriptor device `0:83` versus mapped device `0:81`, with the same inode. Nix rtld-wrapper observations similarly show `0:84` versus `0:81`. Exact per-operation values and offsets are in the raw traces; no cross-run inode equality is inferred.

A separate direct x86-64 kernel `fstat` control, `inspectionKernelStatA26.node.c`, performs its own mmap from the descriptor. `raw-kernel-stat.json` records libc fstat device `0:83`, raw kernel fstat device `0:83`, mapped device `0:81`, inode `80300366`. The command returned **86**, the explicit mismatch result. This is retained **failed identity evidence**, not a passing bridge result. It rejects the suggestion that bypassing only libc fstat would repair this observation.

The cause is not established. Equal hash, inode, build ID or expected pathname does not repair the device mismatch. Exact memfd mappings are recorded as exact only when device, inode and offset/extent checks all agree.

## 6. Immutable runtime closure manifest

**Complete immutable runtime closure is NOT IMPLEMENTED / NOT QUALIFIED.**

The retained A24 main continues to hash and seal six Supervisor-created artifacts before use, including approved Node, exact bundle, guardian, capture extension, support and libatomic. A26 additionally seals its diagnostic-suppression DSO before loading it in Supervisor/Worker. New Guardian bytes are separately hashed and manifested; original A24 artifacts remain intact.

This does not seal the Node Owner's entire runtime, the A23 support it loads, the Owner's initial lease helper mapping, every ELF interpreter/DSO, source-loaded JavaScript or the native observer. No complete loader allowlist rejecting all undeclared fallback libraries has been implemented. A mode bit or private directory is not called immutable.

The manifest therefore fixes `knownFileCoverageComplete=false` and `immutableRuntimeClosure=false`. ELF PT_LOAD metadata and actual mmap flags distinguish private writable relocation candidates from shared/executable mappings, but **no complete enforced private-COW allowlist or private-dirty attribution exists**. F_SEAL_WRITE is never claimed to prohibit private COW.

## 7. Actual Owner and Guardian resource limits

Final normal-run values, from `normal.json` and its native audit:

| Domain | Measured baseline | Enforced bound |
|---|---:|---:|
| Node Owner charged baseline | 50,970,624 | memory.max 302,628,864 |
| Node Owner VAS | 10,069,798,912 | RLIMIT_AS soft=hard 10,338,234,368 |
| Guardian native VAS at post-fork clamp | 2,818,048 | RLIMIT_AS soft=hard 14,090,240 |
| Guardian charged entry baseline | 262,144 | memory.max 11,534,336 |

Owner memory margin is **251,658,240**:
16 × 8-MiB thread-stack allowance + 80-MiB heap allowance + 12-MiB source/Scratch cache allowance + 4-MiB IPC/copy/hash allowance + 16-MiB kernel allowance.
The Owner uses `--max-old-space-size=64`, FD limit 96, stack limit 8 MiB, pids.max 16 and swap max zero. Its VAS headroom is 268,435,456; exact remaining mmap and one-page-over ENOMEM were executed.

Guardian margin is **11,272,192**:
8,388,608 stack + 6 × 65,536 fixed buffers + 96 × 4,096 FD/control allowance + 1,048,576 IPC + 1,048,576 kernel allowance.
It sets FD limit 96, stack limit 8 MiB, pids.max 4 and swap zero. Its exact VAS limit/readback and exact/over mmap probes execute natively. A pipe gates the Supervisor child until the Guardian has installed/probed its own AS ceiling, avoiding inherited-hard-limit regression.

These numbers were measured from these actual processes, not copied from A25. Other cases' exact baselines/caps vary and remain in their receipts.

**Limits of this qualification:** Owner bootstrap starts under finite 512-MiB/16-PID controls and is tightened after Node startup. Guardian exec initially occurs in the Owner leaf, then its native entry joins the separate Guardian leaf. Thus Guardian pre-main allocation is not cold-populated in its own leaf; its “cold” receipt is a measured native-entry/transfer baseline, not proof of fully independent cold-exec charging. Stack/FD configuration is present, but a complete Guardian thread/FD lifetime readback profile is not established. These conservative allowances are not a complete resource reservation certificate.

## 8. Actual cgroup hierarchy and OOM behavior

The cold-launch observer creates:

```text
finite per-run root, memory.oom.group=0
  owner       finite measured cap, swap=0, pids=16
  guardian    <=32-MiB bootstrap envelope, measured lower cap, swap=0, pids=4, oom.group=0
  rahal-a24-* work aggregate: 805,306,368, swap=0, pids=48, oom.group=1
    supervisor 268,435,456, swap=0, pids=24, oom.group=1
    worker     536,870,912, swap=0, pids=16, oom.group=1
```

Worker and Supervisor limits were not increased. Guardian is outside the work group-kill domain.

Actual Worker OOM reached the Worker cap **536,870,912** and nonzero Worker-local oom counters. Actual Supervisor OOM reached **268,435,456** and nonzero Supervisor-local oom counters. The tests assert those intended phases, not just a generic refusal. The same actual Guardian PID survived through native drain, source ACK, deletion and final receipt. The Node Owner then verified source and reacquired the lease.

Actual work-aggregate OOM and independent root OOM were **not executed**. A25 aggregate model evidence was preserved, not reused as an actual-path pass. No destructive root OOM was attempted without a complete Guardian survival design.

## 9. Full per-run resource ledger

**A complete simultaneous resource/charge ledger remains NOT QUALIFIED.**

The normal root ceiling is:

`805,306,368 work + 302,628,864 actual Owner + 33,554,432 Guardian envelope + 16,777,216 root residual = 1,158,266,880 bytes`.

The finite bootstrap root is installed before Owner exec, then tightened to the measured formula. The normal observed root peak is **250,290,176**; Owner peak **108,851,200**; Guardian peak **876,544**; work peak **194,830,336**. These are separate recorded counters, **not additive peaks** and not a proof that an unmeasured residual can never exceed its allowance.

Each receipt retains parent and leaf current/peak/stat/events separately. `file` includes `shmem`; neither those two nor `file_mapped` are added as independent charges. RSS, PSS and VAS are not treated as memcg charge.

Unresolved classes include external shared-file backing/first charge, Guardian pre-entry allocations initially charged to Owner, retained receipt/cache charges, the instrumenting observer outside the candidate root, complete private-dirty attribution and complete FD/control/stack lifetime coverage. The 16-MiB residual and Guardian envelope are finite engineering bounds, not proved admission reservations. `capacityStatus=NOT_RESERVED`, `accounting.complete=false`.

## 10. Actual MAIN/WAL/Scratch source lifecycle

Executed normal path:

1. The unchanged factory issues a disposable binding and stable native lock inode.
2. The retained initializer creates the synthetic nine-table WAL source under its native exclusive lease; its actual child is killed/reaped to retain MAIN/WAL/SHM fixture bytes.
3. `inspectV2A24OwnershipFixture` enters the unchanged retained core, acquires exclusive ownership, validates identities and pins source MAIN/WAL/SHM.
4. Every Scratch extent is reserved through retained native `reserve` before copying. MAIN/WAL are copied through the retained 65,536-byte positional-I/O loop. Source SHM is hashed/observed, not copied as operational state.
5. Copied hashes/source continuity are checked. The actual launcher passes the duplicated native lease to the native Guardian.
6. The exact retained A24 bundle executes the 86 retained U2 projections against Scratch, reconstructs SHM, checks embedded SQLite identity, finalizes statements and closes SQLite before readiness/frame transmission.
7. The bounded retained receiver/comparator returns private `BASELINE_MATCH`. The real native Guardian drains children, obtains source verification ACK, deletes Scratch and removes its work groups.
8. The retained Owner rechecks source identity/hashes, closes source descriptors, releases its native lease and proves actual exclusive reacquisition.

Evidence: `normal.json`, `normal-syscalls.ndjson`, `copy-cache-writeback.json`, `normal-outer.json`. Actual source/guardian/bundle hashes and process PIDs are in the receipt.

**Still missing:** the Guardian is created at retained core line 540, **after** reservation/copy lines 509–538. There is no early independent Guardian lease owner through the entire copy phase. Complete owner-death and pre-copy uncertainty handling cannot be inferred from the successful later lifecycle.

## 11. Scratch page-cache and writeback receipts

The normal syscall observer records **17 paired before/after events** for actual Owner fallocate/positional-write calls. Actual positional-write high-water is **65,536 bytes**. Each post-call record retains FD, resulting size/allocated blocks, device/inode and separate Owner/root memory counters.

Owner sampled maxima include `file=1,732,608`, `shmem=1,703,936`, `file_dirty=4,096`, `file_writeback=0`, `anon=49,799,168`, `kernel=1,437,696`. Those values overlap in category/time and **must not be added**.

The final in-process Owner sample still has `file=28,672`, `file_dirty=4,096`, `shmem=0`; logs and retained cache are not fully attributed. Native Scratch deletion and later empty process groups are proved, but **zero file-cache charge or a continuous writeback maximum is not proved**. These are syscall-boundary samples, not a continuous peak envelope.

Native reservation/copy bounds come from unchanged `storeOwnership.node.ts:460–575`, `inspectionAddressSpace.node.c:115–133`, and the actual syscall records. No new test-only source copier was introduced.

## 12. Journal and supported-writer lease evidence

**The journal race is NOT CLOSED.** No repeated absence samples are promoted into proof of absence throughout the interval.

Code-grounded opener audit:

| Path | Present boundary |
|---|---|
| Application `SqliteStore` constructor | Unconditional `requireV2OpeningPrerequisites()` refuses before original SQLite open (`sqlite.node.ts:1339–1377`) |
| Retained fresh initializer | Exclusive native lease before first source create and SQLite constructor (`storeOwnership.node.ts:145–157`) |
| Retained shared reader | Shared native lease before original SQLite constructor (`storeOwnership.node.ts:81–103`) |
| Shared-reader checkpoint | Can run `wal_checkpoint(PASSIVE)` while holding **shared**, not exclusive ownership (`storeOwnership.node.ts:125–136`) |
| Retained inspection paths | Exclusive native lease before source observation; A24 direct-copy core at lines 460–575 |
| Scratch/legacy qualification/test openers | Separate disposable qualification surfaces, not a universally enforced application writer API |

Actual `writer-contention.json` uses the unchanged retained **fresh initializer**, not a fabricated SQL writer. During pending actual inspection it exits with `LEASE_TIMEOUT` before source open/SQLite, while source hashes remain unchanged. After valid release the same initializer crosses the lease boundary and correctly refuses existing-source creation with `EEXIST`. It does **not** perform an approved post-release SQL mutation. A separate actual exclusive reacquisition is also proved.

This is useful supported-initializer contention evidence, not proof that every writer uses exclusive ownership. The shared checkpoint counterexample, complete opener inventory/threat model, during-copy and close-before-release contention, and journal/path mutation cases remain unresolved. Arbitrary same-UID direct SQLite access is not prevented or claimed prevented. No application writer was activated.

## 13. Real ENOSPC evidence

`inspectionIsolateA26.node.c` creates a disposable user+mount namespace with explicit UID/GID mapping, private mount propagation and a **4,194,304-byte tmpfs**. Only this confined filesystem is filled.

The actual retained Owner uses its ordinary fixture/core/reserve path inside that namespace. A qualification interposer acts **at the retained native posix_fallocate call**, after its real free-space preflight: it allocates a real competing file, then calls the real target posix_fallocate. It never substitutes an invented errno.

Final `enospc-command.txt` / `enospc-outer.json`:

| Field | Observed |
|---|---:|
| Competing reserved bytes | 3,325,952 |
| Competing syscall result | 0 |
| Target requested extent | 4,096 |
| Target real syscall result | **28 / ENOSPC** |
| Target size before / after | 0 / 0 |
| Target allocated blocks before / after | 0 / 0 |

The outer runner asserts these values. The actual retained NAPI throws `A23_RESERVE_FAILED`; no copying or Worker inspection is accepted for that failed attempt. Original hashes remain unchanged. Actual exclusive lease reacquisition succeeds. A **separate retry after deleting the competitor** then runs the full retained inspection successfully and deletes Scratch. This successful recovery is not mislabeled as success of the failed reservation.

The final successful ENOSPC command ran **without ptrace** in the private user namespace. Its real syscall receipt is from the hook/native path; complete syscall mapping/cache tracing for that namespace is not claimed. The initial mount-namespace-only `EPERM` attempt is retained as a setup failure.

## 14. Actual abnormal process and Guardian cleanup

Executed final actual-path cases:

| Case | Actual observed classification |
|---|---|
| Normal inspection | Private baseline comparison, native cleanup, source preservation |
| Worker nonzero exit | Expected refusal; actual traced exit evidence retained |
| Worker timeout | Expected refusal; intended `A24_WORKER_TIMEOUT` asserted |
| Truncated IPC | `A24_FRAME_TRUNCATED` asserted |
| Trailing IPC | `A24_RECEIVER_OVERRUN` asserted |
| Worker OOM | Worker-local oom asserted; Guardian survives through final cleanup |
| Supervisor OOM | Supervisor-local oom asserted; Guardian survives through final cleanup |
| Supervisor termination with Worker active | Actual Supervisor SIGKILL status 9 asserted; native descendant drain |
| Fresh-initializer contention | Initializer blocked at actual lease during actual inspection |
| Scratch reservation ENOSPC | Real retained NAPI failure plus separately successful recovery |

Nine cases ran with the syscall observer; confined ENOSPC ran separately without it. Each final command returned zero, source hashes were preserved, the actual lease was reacquired, and its per-run cgroups were removed.

**Not executed / not qualified:** work-aggregate OOM; root OOM; Owner termination; Guardian termination; source MAIN/WAL replacement; journal appearance/change; copy-phase contention; Worker-close-to-release contention; cleanup failure; source revalidation failure; native descriptor-close failure.

These omissions are material. Owner/Guardian death cannot safely be called passed while early Guardian ownership, independent source revalidation, full surviving-owner quarantine and complete failure-ledger behavior remain unqualified.

## 15. Lease retention/release proof

The unchanged native helper duplicates the same flock open-file description (`storeLease.node.c:116–129`). The unchanged launcher transfers that reference to the actual Guardian, not a caller-provided completion boolean.

For executed cases, actual native start/drained/final messages, same Guardian PID, actual wait statuses, child-drain checks, Scratch deletion, group removal and process exit are checked by the unchanged launcher; the retained Owner then performs source revalidation and actual native release. `a24CleanupProved` remains the local WeakSet-branded result/error mechanism, not a public forged object.

A26 hardens its separate wrapper: absent a positive source-verification byte from the retained Owner, Scratch unlink/rmdir is denied, making the unchanged native main retain quarantine rather than deleting and closing the last lease reference. This is **not independent native source verification**. Owner-death behavior of that quarantine branch was **not executed**.

`sourceVerifiedAck` is still based on the pinned Owner's validation path and a byte, not a standalone Guardian source-hash proof. Guardian startup after copying, failures before its startup, Guardian termination and uncertain-close recovery remain unqualified. Successful late-path cleanup does not establish those missing intervals.

## 16. Protected-path verification

All **4,270** checks in:

`sha256sum --check --quiet generated-artifacts/u2-a11-receipts/protected.sha256`

passed at entry and exit. Exact command result and retained-source/archive rechecks are in `exit-verification.json` and `protected-exit.txt`.

The exit verifier also checks all retained A24/A25 files recorded at entry, every current A25 manifested evidence payload, A21 sources, historical A23 sources/products, original archive CRC/hashes, unchanged Main and absence of remaining `rahal-a26-*` cgroups.

Health V9, Health Task #8, Phase 1/2, D8/D9A, Sequence A/B, Close policy, frozen DDL/index/FK/timing/image inputs and the unconditional A22 application admission gate remain unchanged.

## 17. Tests executed, not executed and retained failures

Executed:

- Native sources built with `-std=c11 -O2 -Wall -Wextra -Werror`; no Node/SQLite rebuild.
- Exact-fd fixture, pathname replacement and same-byte different-inode control; syscall tracing capability/fixture control.
- Final nine traced actual-path commands plus the real confined ENOSPC command; `focused-results.json` enumerates executed outcomes.
- Exact/one-page-over Owner and Guardian mmap boundary controls. These are **mmap AS tests**, not a claim that every allocator is exhausted.
- Scoped strict TypeScript 6 check of the actual entry and transitive imports, exit zero; host Node only ran the static compiler/build tooling.
- Archive/hash/protected-path and final delivery CRC/manifest verification.

Not executed: the material cases in section 14; complete immutable closure; all-mapping identity acceptance; complete dirty/writeback bound; Guardian pre-main own-leaf charging; full original-FD lifetime replay; full journal/writer ownership protocol; comprehensive U2; R5; production or application activation.

Retained failures:

1. The initial reused broad A23 allocator probe reported `A23_PROBE_BOUNDARY_NOT_PROVED` in the actual Owner. It is not called a behavioral pass. A26 subsequently added the narrower explicit mmap exact/over control, without claiming malloc/mremap qualification.
2. Descriptor device mismatches in the fixture's loader and actual runtime remained refused.
3. Direct raw-kernel-stat control returned mismatch exit 86.
4. Mount-namespace-only ENOSPC setup returned EPERM; the successfully executed later setup also created the disposable user namespace.

Earlier successful scopes and their source/build snapshots are retained under `bounded-path-stage/`, `before-final-gate-tests/` and explicitly named intermediate receipts. Final receipt hashes identify the actual later code. Separate runs are not summed into a fabricated comprehensive result, and authored-but-unexecuted tests are not counted.

## 18. Exact remaining R3/R4/R5 blockers

**R3 — OPEN:** unchanged accepted-final guard inventory/dispositions, authority/connection/event schedule, successful-operation rules beyond the narrow admitted-Invocation ordinary-failure lane, replay/ambiguous-COMMIT rules, approved alternatives/non-materialization and U3 prefix acquisition remain unresolved.

The A25 U3 contract and full 28-proposal matrix remain unchanged: **3 conditional, 10 permanent-denial, 15 unresolved-surface** records. None became an approved physical trigger. T/O/schema limit remain unchosen; no candidate U3 ABI was implemented. `RAHAL22/V1`, U2 schema limit 64, `A20_FAIL_CLOSED_FALLBACK`, `U3_OPERATIONAL_GUARD_SPECIFICATION` and `U3_ENFORCED` remain separate and unchanged.

**R4 — REFUSED:** 169 unmatched normal-run mmap records; kernel exec/interpreter and inherited mapping classes; no complete immutable dependency/fallback/COW closure; source-loaded Owner/support/lease images not fully immutable; incomplete Guardian cold-entry charge domain; incomplete simultaneous resource/dirty/FD ledger; Guardian starts after copy; no independent surviving Guardian source-hash verification; no fully qualified Owner/Guardian death/cleanup-failure/source-replacement graph; journal/supported-writer protocol incomplete; actual work aggregate OOM not executed.

**R5 — OPEN:** whole-stack native/disk/authority/lease qualification and accepted final profiles remain missing. Focused actual-path results do not close it.

## 19. Final gate values

| Gate | Final value |
|---|---|
| R4 | REFUSED / NOT COMPLETE |
| U2 | OPEN |
| applicationAdmission | CLOSED |
| nativeMaterialization | REFUSED |
| capacityStatus | NOT_RESERVED |
| accounting.complete | false |
| R3 | OPEN |
| R5 | OPEN |
| U3 | NOT ACTIVATED |
| U4 | NOT ACTIVATED |
| Full A26 acceptance | NOT COMPLETE |

No mission or Health-task completion is claimed. No production trigger, application opening, U3 installation or U4 activation occurred.

## 20. The next task based on actual evidence

Continue the **actual** retained owner integration:

1. Establish a cold-launch Guardian lease broker **before** source observation/reservation/copy, with independent pinned-source verification, native quarantine and surviving-owner behavior. Preserve the retained Owner's existing copy/calculation path.
2. Provide an enforced exact immutable runtime closure, including ELF interpreter and late loads, or obtain an accepted backing-identity mechanism that actually reconciles the observed device mismatch. Hash/path equality is not a remedy.
3. Resolve the shared-checkpoint/exclusive-writer contract and approved same-UID threat model, then execute journal/source replacement, copy/close-phase contention and the missing failure cases.
4. Qualify aggregate work failure with the surviving Guardian and a complete simultaneous charge/cache/FD ledger before any R4/R5 claim.

Keep application admission closed, R4 refused and U3/U4 inactive while any of these boundaries remains unproved.
