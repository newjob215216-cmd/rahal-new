# P2.12 U2-A27 — continuation implementation and qualification report

**A27 remains partially qualified, not fully complete. R4 is REFUSED.**
This continuation fixes the measured contention interruption and channel-reset
recovery defects, adds integrated source-refusal tests, and directly verifies
cross-process kernel descriptor duplication in a bounded native control.
It does not qualify the actual multithreaded Node mapping bridge.

This report has exactly the 22 requested sections. Source references are
relative to `artifacts/rahal/lib/rawEvidence/persistence/`. New evidence is
under its ignored `native-artifacts/a27-continuation/` directory, abbreviated
**C/**. Earlier evidence remains unchanged under **A27/**
(`native-artifacts/a27/`) and inside the preserved prior archive. The canonical
outcome list is **C/qualification-index.json**, not the old A27 index.
Health Task #8 is unchanged and is not the completion target.

## 1. Exact A26 entry reconciliation and A27 source hashes

Before this continuation's edits, entry verified the retained A24/A25/A26/A27
archives, CRCs and every manifested payload, 233 retained files and 4,270
protected paths. **C/entry.json** records the clean entry, nine source hashes,
the brief digest and the platform-managed checkpoint:

* Branch: `work/p212-unit-1-d8`.
* HEAD: `0c8fa5f7e7ff23073d7db8f30e53b886635e28c4`.
* Tree: `9a30783a68d2b8905ab924d2eab16a9f7f9aed41`.
* Main: `978ffe9ff76cbf2bde0c049baba7c40f2aabffcf`.
* Brief SHA-256:
  `4724363c1c77f9a69c0241bb495b7f35fb978fced584e8f182946495654213c3`.

Retained archive SHA-256 values:

| Archive | SHA-256 |
|---|---|
| A24 | `1e98e93e8e11c7b2ee63064815a2f3ff680f3fdcf12392ffc0da5faa1c059cfb` |
| A25 | `f4b1b3fca092ff0fc3f44011c21e19ac58f72f54069e81f6ce570c65d507bce4` |
| A26 | `1be3ed4d5b9227f59cf6f7f907ac21ffb7e76622f1120df30e27aebca31dd563` |
| Earlier A27 | `21273421f7dc737c9e8720a5d74513bec9484c364bfbc2d0ae8c309c43ded1b3` |

**C/exit-verification.json** records actual final Git observations and exact
current source hashes/lengths. Entry copies and old builds remain separate.
No manual commit, push, merge, branch change or deployment was performed.

## 2. Canonical A26 ten-case evidence index reconciliation

The unchanged **A27/canonical-a26-evidence-index.json**, copied byte-for-byte
into C/, reconciles all ten actual A26 command records with outer/inner
receipts, bootstrap, available traces, hashes, cleanup and reacquisition.
The prior A26 index is preserved. The brief's five-case description, the
observed retained index and final command stream are not equated.

A26 source-after digest arrays were not separately retained. Its preserved
driver asserted equality with the before array; the index labels this
limitation rather than inventing after values. New unmodified-source cases
retain independent native before/final arrays.

## 3. Cold Guardian launch sequence

The unchanged actual copier remains `storeOwnership.node.ts:460–575`, using
the retained A24 bundle. The earlier A27 native ancestor/subreaper design
remains in `inspectionGuardianA27.node.c` bootstrap/handoff branches:

1. External launcher establishes finite root and actor groups.
2. The sealed bootstrap executable is first populated in the broker group.
3. Native bootstrap applies/readbacks bounds and executes that descriptor.
4. Bootstrap forks the original approved Node Owner.
5. Owner acquires the retained native exclusive flock.
6. Owner durably creates quarantine, then sends the lock/root descriptors.
7. The already-cold native ancestor accepts independent authority.
8. Only after its ACK does retained source inspection proceed.
9. Exact opened source descriptors are transferred before the open hook returns.

This is the retained equivalent ancestor arrangement, not a claim that Owner
literally forks a new Guardian after acquiring the lease. The old late A24
Guardian remains an auxiliary. Work subgroups are still created later, not
all pre-created before source observation. Those ordering differences remain
explicit acceptance limitations.

## 4. Actual Guardian cgroup and RLIMIT readbacks before exec

Each selected case retains `launcher-pre-exec`, `guardian-control`,
`guardian-exec-limits`, `guardian-limits` and `cold-broker-ready` events.
The launcher writes the exact broker image to FD 10 inside the broker leaf,
applies/readbacks seals 15, and executes that image. Native code records
membership, finite memory/PID/swap controls, RLIMIT_AS, stack and FD limits
before re-exec and on entry.

The native clamp derives AS from observed bootstrap VAS plus an explicit
20,774,912-byte margin and reads back hard/soft limits. This is not a claim
that all loader dependencies were cold-charged or immutable; section 13
retains that refusal. See each `runs/*/command.txt` and outer receipt rather
than substituting a single example for all executions.

## 5. Same lease OFD evidence

`inspectionLeaseA27.node.c:65–92` uses the retained native acquisition and
transfers the actual lock/root descriptors through SCM_RIGHTS. Native
`lease-ofd` events retain Owner/Guardian FD numbers, kernel identity and
SCM_RIGHTS provenance. `kcmp(KCMP_FILE)` returned ENOSYS; no equality result
is claimed.

After actual Owner death, guarded probes refuse quarantine and the unchanged
diagnostic exclusive-flock helper times out while Guardian remains alive.
After approved recovery, guarded exclusive acquisition succeeds. After all
references close, kernel flock auto-releases; only the durable cooperative
marker continues to block supported opening.

## 6. Independent pinned-source baseline and final verification

The hook at `inspectionLeaseA27.node.c:120–139` transfers each actual opened
descriptor before returning to the retained copier. Guardian records complete
SHA-256, device/inode, size, ownership, mode, links, timestamps and mount ID,
with no-follow directory-entry correspondence.

`inspectionBrokerA27.node.h:118–135` now separates metadata capture from
full digest verification. Guardian retains full native final hashing and
adds `pinned_metadata_intact()` checks on A27_VERIFY after all three pins.
Root identity, private mode/owner, journal absence and source metadata must
still match the sealed baseline. Metadata checks supplement, not replace,
final hashing.

The baseline is the earlier 12,856-byte sealed memfd plus read-only mapping.
Normal/recoverable receipts have three independent initial and final records
with equal hashes. Deliberate source faults instead retain native
`sourceVerified:false` or the earlier `pinned-source-continuity` refusal,
plus quarantine; they are not reported unchanged.

## 7. Actual MAIN/WAL/Scratch lifecycle

Retained source pinning, extent reservation, positional MAIN/WAL copy,
Scratch inspection, Worker closure and cleanup are unchanged. Native open
and pwrite hooks observe actual stages; no new copier is substituted.
Guardian separately holds originals through Work drain and final verification.

The prior reader failure was measured, not guessed:
**C/attempts/diagnostic-reader/command.txt** recorded successful send,
`recvmsg=-1`, errno 4/EINTR, socket type 5 and channel identity.
`inspectionLeaseA27.node.c:20–51` now uses nonblocking message operations
and poll with one absolute monotonic 15,000-ms deadline across all retries.
EINTR does not discard authority or restart the deadline. Non-transient
failure still permanently refuses that helper session.

Actual reader and writer contention now complete inspection and clean Owner
exit, with unchanged original bytes and independent final verification.
The native wait-unit control separately received 26 signals and timed out
at 30 ms; it is not counted as an integrated Owner-death case.

## 8. Owner/Guardian death recovery

Selected receipts qualify actual signal-9 Owner death at ready, pinned,
before reservation, MAIN copy, WAL copy, after copy, late cleanup,
pre-final verification and Worker-active timeout gate. Guardian survives,
retains the lease, drains/reaps descendants and independently verifies.
Explicit R authorizes attempting recovery; it is not sufficient for release.

Guardian-main-copy termination leaves Owner retaining the lock and refusing
missing authority. Simultaneous pinned loss leaves the marker effective
after kernel flock release. Native explicit recovery checks old process
identities, original root/stage/lock, source continuity and Scratch/process
disposition before removal and reacquisition.

The new stale-continuation test stops Guardian, queues C, kills Owner,
waits for its group to empty, then resumes Guardian. It uncovered
ECONNRESET, previously held as a generic protocol refusal. The receive loop
now routes reset/broken-peer loss through the same independent quarantine
recovery as EOF. Recovery boundedly discards queued test C messages without
treating them as R. The passing receipt must actually contain
`stale-test-continuation`, Owner wait status 9 and successful native recovery.

**Not qualified:** Owner death during a live SQLite statement. The active
Worker test uses the retained timeout gate before SQLite open.

## 9. Durable quarantine behavior

The private marker is atomically written, fsynced, renamed and followed by
directory fsync, outside SQLite schema/content. A27 guarded acquisition checks
it before and after native flock acquisition. Future supported opening must
use this helper or remain refused; historical unguarded helpers are only
diagnostic controls, not silently upgraded supported openers.

Five integrated source-fault cases prove supported refusal while Guardian
holds the lock and after both actors close. The raw diagnostic helper can
then acquire, demonstrating kernel auto-release; the guarded helper still
refuses. Explicit native recovery also refuses the altered source.
Those private synthetic source directories and markers remain retained,
with no live actors or cgroups.

This does not stop hostile same-UID SQLite access or marker removal.
No power-loss crash-consistency qualification is claimed.

## 10. Shared reader and exclusive checkpoint contract

The retained nominal shared reader is checkpoint-capable. The A27 helper
upgrades every lease request to native exclusive ownership before SQLite
construction; it does not introduce a truly non-mutating shared reader.
The checkpoint case proves a diagnostic shared flock is blocked while that
connection holds exclusivity, verifies unchanged bytes during contention,
executes the actual PASSIVE checkpoint, closes that process and then inspects.

| Opener | Present boundary |
|---|---|
| Private initializer | Native exclusive lease before database creation |
| Retained reader/checkpoint | A27 native upgrade to exclusive before SQLite |
| Fixture writer | Same trusted binding, helper and lock inode |
| Retained A24 inspection | Exclusive source lease plus early independent Guardian |
| Worker `:memory:`/attached Scratch | Scratch authority, not a source opener |
| Historical fixture variants | Preserved; not claimed marker-upgraded |
| Application V2 | Opening gate CLOSED; never opened here |

`storeOwnership.node.ts` acquisition precedes source opening; its shared path
and PASSIVE checkpoint are at lines 82–128. Reader and writer contention now
have accepted inspection plus actual clean actor exits, unlike earlier safe
recovery-only attempts. The marker/lease protocol, not journal sampling,
provides cooperative exclusion.

## 11. Actual kernel/filesystem mapping semantics

Earlier actual fixtures remain valid, unchanged evidence: kernel Linux
6.18.64, build `#Replit-Linux SMP @1794910300`; full namespace/mountinfo,
fstatfs, statx AT_EMPTY_PATH/mount ID, fdinfo, maps, syscall and ELF records
are in **A27/mapping/**.

| Fixture | Result |
|---|---|
| Plain tmpfs / sealed memfd | FD and VMA identities matched |
| Workspace Btrfs | `0:7a` FD versus `0:72` VMA |
| Runtime libc overlay | `0:3b` FD versus `0:32` VMA |
| Actual Nix libc overlay | `0:84` FD versus `0:81` VMA |
| Private controlled overlay | Identities matched |

The new cross-process control reproduces runtime libc `0:3b` versus `0:32`
from the actual kernel-duplicated OFD. This strengthens direct causality
without explaining the provider kernel's internal backing representation.
Neither equal bytes/inode nor generic overlay documentation waives the
unresolved exact kernel/storage semantics.

## 12. Descriptor-to-mapping causal proof

`inspectionDescriptorA27.node.c`, actually executed under a 64-MiB / four-PID
group, verifies cross-process `pidfd_getfd` availability. A dedicated
single-threaded child holds the descriptor; gated mmap occurs before any
slot replacement. The parent obtains a kernel duplicate, verifies both
directions of shared file position, fstats/statxs/hashes it, and records
actual mmap arguments, success address and VMA.

The child then replaces that exact FD slot with an equal-byte different file.
A second kernel duplicate has the replacement identity; the original pin and
existing mapping stay original. The replacement is explicitly rejected.
The actual child exits 0 and every descriptor closes. `kcmp` remains ENOSYS.
See **C/descriptor-control.json**.

**This is not integration of pidfd_getfd into the actual Node tracer.**
The Node observer still lacks global shared-FD-table serialization/lifetime
binding. **C/unresolved-runtime-mappings.json** preserves all 203 actual file
mmap rows, including 169 mismatches and 34 apparent matches with the same
race caveat, plus separate exec-internal events. R4 remains REFUSED.

## 13. Complete executed dependency inventory

**NOT ESTABLISHED.** The copied prior runtime inventory is explicitly
historical, not a current closure attestation. Current manifests identify
the new broker/helper and unchanged retained artifacts. Both native controls
are additional executed helpers, with their own unresolved loader/relocation
closure; their executable hashes are not promoted into full closure proof.

Approved Node SHA-256:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
Retained A24 bundle SHA-256:
`c6e02d19bfed369a44992fbb55b19ddb08420e203a5259162e09ae4a5634539b`.
Node/SQLite were not rebuilt or patched.

Still refused: actual late-loaded Owner/Guardian/Supervisor/Worker mappings,
kernel exec/interpreter attribution, immutable helper/recovery/diagnostic
closure, and exact PT_LOAD/private relocation/COW allowlists.
Mode 0500 is not owner-immutability; F_SEAL_WRITE does not prevent private COW.

## 14. Full Owner/Guardian/Worker/Supervisor resource ledger

Each selected outer receipt retains all actor/root current, peak, stat,
local events, PID/swap limits and empty final process lists. The normal
Owner receipt contains measured bootstrap-derived bounds and inner audits.
Those actual per-run numbers, not earlier example peaks, are authoritative.

| Boundary | Limit policy |
|---|---|
| Owner | Retained measured baseline plus bounded working margins |
| Early Guardian | Native measured VAS plus explicit bounded margin |
| Supervisor | memory.max 268,435,456; pids 24; swap 0 |
| Worker | memory.max 536,870,912; pids 16; swap 0 |
| Work aggregate | Ordinary memory.max 805,306,368 |
| Explicit recovery | 67,108,864; pids 4; finite AS/stack/FDs |
| Diagnostic probes | 134,217,728; pids 16; finite AS/stack/FDs |
| Native control helpers | 67,108,864; pids 4; finite AS/stack/FDs |
| Root | Finite derived actor/Work ceiling, read back, pids 96 |

The transport unit peak was 1,019,904 bytes; descriptor control peak
2,863,104 bytes. These are memcg charges, not RSS/PSS/VAS equivalences.
Parent/leaf counters are not summed; shmem is not added to file and
file_mapped is not another charge. Full shared-cache first-charge/private
dirty attribution remains unqualified: accounting.complete is false and
capacity is NOT_RESERVED.

## 15. Aggregate failure evidence

Worker OOM, Supervisor OOM and Work aggregate failure use the actual retained
path with early Guardian outside Work. No refused observation is accepted.
The disposable Work-only aggregate ceiling is lowered to 32,768 after an
actual approved-sized Worker executable is observed at the timeout gate.
This is an injected fault, not a production recommendation.

The canonical cases retain the actual inner local counters, native source
verification, process drain, cleanup and normal Owner return carrying a
resource-refusal result. Leaf limits are unchanged. Top-root OOM was not run.

## 16. Source, journal and path replacement tests

Integrated faults occur at actual pinned-source phase, before Work launch:

| Case | Required and observed outcome |
|---|---|
| MAIN same-byte replacement | Different inode refused; quarantine retained |
| WAL same-byte replacement | Different inode refused; quarantine retained |
| SHM same-byte replacement | Different inode refused; quarantine retained |
| MAIN replaced by symlink | Source refuses; explicit recovery no-follow pin returns ELOOP |
| Rollback journal injected | Independent source continuity refuses; quarantine retained |

Each is an expected negative result, not successful inspection. Guarded
opening refuses before/after actor loss; diagnostic raw flock demonstrates
auto-release; recovery is refused and its test process is killed after a
bounded observation. Marker hash remains unchanged. No damaged fixture is
restored, silently accepted or deleted. No Worker/Supervisor is launched
after these faults.

Hardlinks, unknown Scratch entries, every phase permutation and marker
power-loss scenarios remain unexecuted. Mapping same-byte replacement tests
are separately scoped, not substituted for repository tests.

## 17. All executed and unexecuted tests

The canonical index selects **24 qualified integrated cases** on the same
current broker digest: three completed replacement commands from the
qualified batch plus 21 completed current commands. This is a reconciled
union, **not one executed 24-command batch**. The earlier batch's later
failure is preserved.

* Four successful inspections: normal, checkpoint, reader contention, writer
  contention.
* Ten actual Owner-death/recovery cases, including stale queued continuation.
* Two Guardian/simultaneous-loss recovery cases.
* Three expected resource refusals: Worker, Supervisor, Work aggregate.
* Five expected source refusals with persistent quarantine.

Separately executed controls: absolute-deadline wait under signals and
cross-process kernel descriptor duplication/mmap/FD reuse. Earlier filesystem
fixtures are retained, not relabeled new executions.

Not executed: live-SQL Owner death, all Guardian-death phases, top-root OOM,
remaining source/Scratch/crash permutations, actual Node all-thread mapping
qualification and complete immutable executed closure. Compilation is not
counted as execution.

## 18. Retained failure evidence

All prior A27 successful/failed receipts and ZIP remain unchanged. C/ retains:

* `attempts/diagnostic-reader/`: actual EINTR failure, timeout and explicit
  independent recovery; not successful inspection.
* `final/runs/owner-stale-after-copy/`: actual ECONNRESET generic quarantine
  failure, subsequent explicit safe recovery and empty groups.
* `release/runs/source-main-replacement/`: harness failed to recognize a
  nonzero Owner refusal; uncertain source and marker remain retained.
* `qualified/runs/source-main-symlink/`: harness initially expected a later
  digest-verification refusal, but native no-follow correctly refused earlier.
* Build revisions, command streams and source entry snapshots.

A cleanup script also initially passed a relative recovery path against an
absolute trusted marker path; recovery refused before authority. Repeating
with the actual recorded absolute path produced the expected ELOOP refusal.
Neither attempt is used as a successful integrated test.

Harness corrections preserve actual nonzero Owner status instead of
inventing signal death and persist recovery stderr before assertions.
Negative recovery can refuse before hashing; classification follows the
specific native boundary, not an assumed uniform receipt shape.

## 19. Protected-path verification

Final verification reruns the 4,270-path SHA-256 manifest, all 233 retained
hashes and retained archive CRC/payload checks. **C/exit-verification.json**
contains actual results, current source hashes, Git observations and the
empty A27 cgroup check. Earlier archives/indexes are unchanged.

Code/report changes remain within the permitted persistence directory;
generated evidence stays ignored. Any agent-memory documentation is separate
from application source and is not a Health change. No application database,
schema, triggers, UI, subscription, odometer, AI or Health code was changed.
Health Task #8 remains uncompleted.

## 20. Exact remaining R3/R4/R5 blockers

**R3 OPEN:** strict complete pre-materialization collection/admission,
including every native/JavaScript allocation and original runtime identity,
is not proved. Preserved requireA22MemoryAdmission is not bypassed.

**R4 REFUSED / NOT COMPLETE:** all 203 actual Node file-mapping rows retain
the FD-table race; 169 device mismatches and exec-internal mappings remain
unresolved. Cross-process pidfd duplication is now directly available in a
control, not yet integrated into the actual tracer. Full immutable executed
dependency/loader/private-COW closure and exact storage representation remain
open. The cold ancestor equivalence and later Work creation also remain
explicit ordering deviations.

**R5 OPEN:** no complete first-charge/shared-cache/private-memory attribution,
all-allocation admission, live-SQL termination qualification, complete
resource-pressure/permutation coverage or reserved capacity claim exists.
Current passing cleanup and negative tests do not close these gates.

## 21. Final gate values

| Gate | Value |
|---|---|
| R3 | OPEN |
| R4 | REFUSED / NOT COMPLETE |
| R5 | OPEN |
| U2 | OPEN |
| applicationAdmission | CLOSED |
| nativeMaterialization | REFUSED |
| capacityStatus | NOT_RESERVED |
| accounting.complete | false |
| U3 | NOT ACTIVATED |
| U4 | NOT ACTIVATED |
| U2 schema limit | 64, unchanged |

No triggers or U3 schema limit were installed or derived. D8, D9A, Sequence
A/B, Close policy, nine-table layouts and Health remain protected.

## 22. Next task based on the actual evidence

Integrate the now-demonstrated cross-process kernel descriptor pin into the
actual runtime observer with a proven FD-lifetime/shared-table boundary,
then bind successful mmap operations and exec-internal ELF mappings to those
pins. Preserve the exact unresolved list and R4 refusal until that succeeds.
Separately finish immutable executed dependency/relocation closure and
qualify live-SQL Owner death on the retained path.

Do not repeat contention diagnosis as the next blocker: the captured EINTR
and reset-channel defects now have actual passing regressions. Do not
reinterpret this partial qualification as permission to open application V2.
