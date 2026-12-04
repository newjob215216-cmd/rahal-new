# P2.12 U2-A27 — implementation and qualification report

**Disposition: implemented and partially qualified; A27 is NOT fully complete.**
Sixteen current case receipts pass the stricter actor-outcome classification.
The reader-contention case failed execution and recovered safely; it is not a
PASS. The separate five-filesystem mapping experiment completed, but does not
qualify the multithreaded runtime bridge. All admission gates remain closed.
Only factory-issued disposable synthetic stores were opened. Health Task #8
was not completed, changed or used as the completion target.

All code references below are relative to
`artifacts/rahal/lib/rawEvidence/persistence/`. Evidence references are relative
to its ignored `native-artifacts/a27/` directory. No successful A26 case was
rerun as A26: new executions exercise the changed early-Guardian integration.

## 1. Exact A26 entry reconciliation and A27 source hashes

Observed branch: `work/p212-unit-1-d8`.
HEAD: `d3776bc1792781bdc1904df2335ad5224d05f470`.
Tree: `e83d21899b21fe4ba4e75bc033879ee1955ee674`.
Main: `978ffe9ff76cbf2bde0c049baba7c40f2aabffcf`.
These were unchanged at final inspection. No manual Git mutation was run.
No platform checkpoint identifier was exposed; a platform checkpoint is not
inferred from an unchanged HEAD.

The initial console Git observation was clean. `entry.json` records one
untracked file: the new evidence verifier itself. It was authored during entry
reconciliation, before the complete archive/content verification. Thus the
stronger assertion that *all* file authoring followed full reconciliation
would be false. No substantive integration preceded the successful verifier.

| Retained archive | SHA-256 | Payloads / ZIP entries | Verification |
|---|---|---:|---|
| A26 | `1be3ed4d5b9227f59cf6f7f907ac21ffb7e76622f1120df30e27aebca31dd563` | 171 / 172 | CRC, every manifested byte length and SHA-256, local copies |
| A25 | `f4b1b3fca092ff0fc3f44011c21e19ac58f72f54069e81f6ce570c65d507bce4` | 52 / 53 | CRC, every manifested payload |
| A24 | `1e98e93e8e11c7b2ee63064815a2f3ff680f3fdcf12392ffc0da5faa1c059cfb` | 76 / 77 | CRC, every manifested payload |

Entry verification also checked 233 retained files/products/dependencies and
4,270 protected paths. The verifier checks retained A21 current sources,
preserved A23 products and historical A23 source hashes against the retained
reference, A24/A25/A26 payloads, and prior exit hashes. This does not relabel
historical A23 sources as current sources.

Current A27 source digests:

| File | SHA-256 |
|---|---|
| `inspectionActualA27.node.ts` | `55f36f8c68f224f3304b4edcbf7eaf41c4376b2dde2d1d109b2fa3a0fb874535` |
| `inspectionBrokerA27.node.h` | `cda963144fc93a37dd8f3ffdcecdaadaf29b84f967c77b9c0889c41e860662a9` |
| `inspectionBuildA27.node.mjs` | `ac7debd8445e3bb79b3ea918ca85ecee17569129ba862ca882896c29c91f953e` |
| `inspectionEvidenceA27.node.py` | `7d797803d67d63cbd7dffd049ab5f31eb6c1d5894affb8d8c4d1b163dc7ed17c` |
| `inspectionGuardianA27.node.c` | `2b132e69cfad8f32aeb6f671712aa451377f7f647a9b30e019ed6b3bd7ccc3df` |
| `inspectionLeaseA27.node.c` | `c7554b2d68acff1528368049f539a7ef146dad523dc7fff7c7eaf272ba409db2` |
| `inspectionMappingA27.node.c` | `8a48c30659450e0cc8d33f319c5411a91efbd9c8f7600a0c99beec232e6ceb0a` |
| `inspectionMappingRunA27.node.py` | `cbaee8434b95ba8e112b9d701de9d4fc52dbc1f3c9b5493e96db012455f08b0f` |
| `inspectionRunA27.node.py` | `7102d3a5e8746eae26436fb32b775c671a82a359451ad0bda612b20248480372` |

`exit-verification.json` adds byte lengths and this report's digest without a
self-referential digest claim. New source changes remain inside the permitted
persistence directory. Native products, failed attempts and receipts remain
under the existing ignored native-artifacts directory.

## 2. Canonical A26 ten-case evidence index reconciliation

`canonical-a26-evidence-index.json` maps each final A26 command to its command
text, exit, outer/inner receipt, Owner bootstrap receipt, optional syscall
trace, Guardian location inside the inner audit, source-before hashes,
executed source-after equality assertion, cgroup removal and exclusive
reacquisition evidence. Each attached file has its own digest and length.

The ten cases are normal, nonzero, timeout, truncated, trailing, Worker OOM,
Supervisor OOM, lost Supervisor, ENOSPC and writer contention.
The current observed old `focused-results.json` actually lists ten cases,
not the five described in the brief. Its preserved digest is
`e6c7b6c6da50145a195ba03c406945344ddf32fb43b7f0ab1a4443feefeaa42f`.
The new index states the discrepancy rather than changing the old index.

An important evidence limit remains: A26 did not retain a separate
source-after digest array. Its retained driver executed
`assert.deepEqual(files.map(hash), before)` before recording source continuity.
The new index explicitly distinguishes this assertion evidence from a
separately recorded after-array. No after-array was fabricated.
Expected refusals are not counted as successful inspections.

## 3. Cold Guardian launch sequence

The retained copier and inspector are unchanged:
`storeOwnership.node.ts:460–575` and its retained A24 bundle.
The new driver selects a new N-API lease wrapper, not a replacement copier.

Actual sequence:

1. The Python observer creates finite root, Owner, broker, auxiliary Guardian,
   recovery and probe leaves and reads back controls.
2. Before executing the native bootstrap, its child enters the broker leaf,
   writes the native image into an empty memfd, seals it with all four seals,
   and establishes finite bootstrap AS/stack/FD limits.
3. The native bootstrap is a subreaper. It forks the real Node Owner, moves
   that child into the Owner leaf before Node exec, and waits for lease handoff.
4. The Owner uses the retained native exclusive flock. The wrapper atomically
   persists a quarantine marker and sends the same lease OFD and root FD.
5. The native parent clamps its own measured limits and re-execs the sealed
   image in the **same PID** into broker mode. It verifies executed-inode
   correspondence, seals, digest, membership and limits.
6. Guardian establishes its independent source baseline before acknowledging
   the Owner. Only then can retained inspection enter source observation.
7. The Owner's actual source `open/open64` calls transfer their exact resulting
   FDs before returning to the unchanged copier.

This is an ancestor/bootstrap equivalent, not the exact literal sequence
“Owner forks a new Guardian.” The initial native scaffold exists before Node;
broker-mode exec follows the Owner's acquisition/handoff. The bootstrap forks
before the small hard-AS clamp so Node does not inherit a 23 MB hard limit.
The retained late A26 Guardian remains an auxiliary process, not the early
source authority. See `inspectionGuardianA27.node.c:187–291`,
`inspectionLeaseA27.node.c:39–66`, and launcher `cold()`.

Residual launch gaps: Work subgroups are still created by the retained late
launcher, not all pre-created at entry; exec failure recovery and unexpected
concurrent-child interoperability are not fully qualified. Do not describe
this as complete acceptance of every cold-launch requirement.

## 4. Actual Guardian cgroup and RLIMIT readbacks before exec

Final normal receipt: `runs/normal/receipt.json` and `command.txt`.
Broker PID 5924, Owner PID 5925.

| Boundary | Actual readback |
|---|---:|
| Cold bootstrap AS soft/hard | 17,179,869,184 bytes, both finite |
| Final broker measured baseline VAS | 2,703,360 bytes |
| Bounded working AS margin | 20,774,912 bytes |
| Broker pre-exec AS soft/hard | 23,478,272 bytes |
| Stack soft/hard | 8,388,608 bytes |
| FD soft/hard | 96 |
| Broker bootstrap memory ceiling | 67,108,864 bytes |
| Measured broker bootstrap charge | 491,520 bytes |
| Derived final broker memory.max | 23,429,120 bytes |
| Broker memory.swap.max / pids.max | 0 / 4 |
| Broker observed peak charge | 1,269,760 bytes |

The derived memory cap includes measured charge, working margin, 65,536 bytes
for image backing and 2,097,152 bytes of kernel allowance, page-rounded and
checked against the finite cold ceiling. VAS is not reported as RSS or memcg
charge. The cold Python input buffer/shared libraries are not thereby proved
to have first charges in this leaf.

The final native broker SHA-256 is
`936cbfb633cbb912f53bda325644e52f58e4854576c2cf33906a73df9343e8aa`.
The executable memfd has seals 15 and is populated after membership.
The bootstrap and broker-entry logs both contain limit/control readbacks.
This proves the admitted destination image's bounded cold loading, not its
complete interpreter/library closure. Code: `controls()` and `clamp()`.

## 5. Same lease OFD evidence

The wrapper calls the retained `acquire`, whose actual `flock` is exclusive.
It sends that lock FD by SCM_RIGHTS; it does not reopen the lock to simulate
ownership. The source-root descriptor travels in the same bounded packet.
The broker keeps its reference through the operation independently.

In final normal, the Owner's lock FD was 19 and the broker's received FD was 5.
`kcmp(KCMP_FILE)` returned -1, errno 38 (`ENOSYS`). **No successful kcmp
comparison is claimed.** Evidence is the native handoff path plus actual
post-Owner-death contention: the retained unguarded diagnostic helper times
out on the original lock while Guardian remains alive.

The Owner still owns its reference until normal final acknowledgment.
When both processes die the flock auto-releases; only the durable marker
continues to block the A27-supported opener. The report does not claim a
live flock survives the death of all references.

## 6. Independent pinned-source baseline and final verification

Guardian opens and checks the trusted root's MAIN/WAL/SHM independently after
the lease handoff, then hashes/fstats every SCM_RIGHTS source FD received from
the Owner. Each received descriptor must match the native baseline.
It records device, inode, bytes, mode, links, UID, mtime/ctime, nanoseconds,
mount ID and SHA-256; descriptor identity must correspond to the no-follow
directory entry. The bounded fixture currently requires all three files,
private regular single-link files, and a combined maximum of 4 MiB.
It is not a general absent-WAL/absent-SHM product opener.

Final normal additionally retained a 12,856-byte sealed baseline memfd:
seals 15, SHA-256
`2c3db5f599d3fa5e5ad1818bbdb6a9597603f592e6a9f30c353c439aeb9f7a0b`.
Guardian compares final source records to that read-only sealed baseline.
The final records are emitted only after independent rehashing and
directory-entry correspondence checks.

Source-before/final arrays for all current cases are in
`qualification-index.json`. For dead-broker cases the explicit native
recovery's final arrays are separately identified. No Owner boolean alone
authorizes release. Code: header `a27_source/a27_digest`,
Guardian `intact()`, `source_proof()`, `release_proved()`.

## 7. Actual MAIN/WAL/Scratch lifecycle

The unchanged core pins all sources before reservation (`:485–492`), uses
65,536-byte copying buffers, reserves every Scratch extent first
(`:521–527`), then runs the same native positional copy and retained
inspection (`:529–545`). The A27 preload transfers FDs at the actual open
return and exposes phase hooks at actual successful MAIN/WAL positional
writes; it is not another byte copier.

The final normal retained result reports Worker reaped, connection closed,
source preserved and Scratch cleaned. MAIN/WAL images are compared to the
retained baseline. The broker independently verifies source again and
requires empty Work/auxiliary groups, no visible native Owner children and
the registered Scratch directory's deletion before releasing its reference.

Recovery checks stopped actors before deleting only fixed, private,
single-link Scratch filenames under the exact pinned staging root. A fresh
directory OFD is used for recovery enumeration, then directories are fsynced.
The marker is removed/fsynced while the lease remains held. The final close
follows successful source and cleanup proof.

## 8. Owner/Guardian death recovery

| Actual termination phase | Current qualification |
|---|---|
| Owner immediately after Guardian baseline/startup | PASS |
| Owner after all source descriptors pinned | PASS |
| Owner before Scratch reservation | PASS after correcting retained failed attempt |
| Owner during MAIN positional copy | PASS |
| Owner during WAL positional copy | PASS |
| Owner after copy, before late launch | PASS |
| Owner during Worker execution | PASS at retained timeout gate, **before SQLite open** |
| Owner before broker final source verification | PASS; Owner supplemental verification already occurred |
| Owner during late cleanup checks | PASS |
| Guardian during MAIN copy, Owner still holds original lock | PASS |
| Simultaneous Owner/Guardian loss after pinning | PASS |

The broker is the actual native subreaper ancestor. On Owner loss it waits for
the actual Owner (signal 9 in intentional kill cases), kills/drains the known
Work and auxiliary groups, reaps adopted descendants, requires `ECHILD`, and
independently verifies source. It retains lease and marker while requesting
explicit observer recovery. Supported guarded probes refuse; raw retained
diagnostic lease probes time out. After approved recovery, reacquisition
succeeds. Every successful current case records empty groups and removal.

Guardian loss makes the Owner's native exchange fail. The death-test Owner
stays alive, retains its original lock, refuses acceptance, and is then
explicitly terminated by the observer before native recovery.
Not qualified: kill during a live SQLite statement, every Guardian-death
phase, arbitrary unknown descendants or all failure permutations.

## 9. Durable quarantine behavior

The private marker is created before source authority is acknowledged:
exclusive temporary file, complete bounded record, file fsync, atomic rename
and root-directory fsync. It contains process start identities, root/staging/
lock identities, native baseline and source records. A27 acquisition checks
for it both before and after obtaining the native flock.

Simultaneous-loss testing demonstrates refusal after automatic flock release.
Explicit native recovery requires the recorded Owner and broker lifetimes to
be gone, the exact private marker/root/lock/staging identities, exclusive flock,
empty Work/auxiliary groups, source correspondence/digests, and safe Scratch
cleanup. A stale or uncertain marker is not a success receipt.

Scope limit: this is the A27-selected fixture helper and its supported paths.
The retained old helper deliberately used for diagnostic contention does not
understand the marker. Application V2 opening remains refused; universal
future-opener coverage is not claimed. Arbitrary same-UID direct SQLite access
is outside this cooperative boundary. Fsync/process-death tests do not prove
power-loss persistence on physical storage.

## 10. Shared reader and exclusive checkpoint contract

The retained reader is checkpoint-capable and not truly non-mutating.
The A27 wrapper conservatively upgrades *every* native lease request,
including nominal shared requests, to EXCLUSIVE **before** the unchanged
reader constructs SQLite. It does not pretend to implement a new read-only
shared connection.

The `checkpoint` case held the actual retained reader connection, demonstrated
that a diagnostic original shared-flock request timed out, verified unchanged
MAIN/WAL/SHM hashes during that failed attempt, ran the actual retained
PASSIVE checkpoint, waited for that reader's process to close, and then
successfully inspected under exclusive ownership.

Opener inventory:

| Retained path | Lease/qualification boundary |
|---|---|
| Private fresh initializer `prepareFixture` | Native lease before fresh-file/SQLite creation; exclusive |
| `openSharedReader` and its checkpoint | A27 helper upgrades to exclusive before SQLite; checkpoint case passed |
| Generic exclusive fixture worker | Same private binding/helper/lock inode |
| A24 source inspection | Exclusive original lease plus early broker and unchanged late auxiliary |
| A24 Worker `:memory:` and attached Scratch | Separate Scratch ownership, not a source repository opener |
| A22/A23 historical fixture variants | Preserved; not claimed as marker-upgraded by A27 |
| Application V2 | Gate remains closed; not opened by this work |

**Reader contention is FAILED_EXECUTION_RECOVERED.** Three attempts produced
safe refusals/recovery, not a valid combined inspection. Earlier failures
occurred after copy; the diagnostic attempt exposed `A27_COLD_BROKER_REFUSED`
in the nested Owner error and Owner exit status 256. Exact cause of the
concurrent-child/transport interaction is unresolved.
The writer-contention case was authored but not executed after the batch
stopped. Therefore the requested complete opener/checkpoint/concurrency
qualification is not complete.

## 11. Actual kernel/filesystem mapping semantics

Observed kernel: Linux `6.18.64`,
build `#Replit-Linux SMP @1794910300`.
Outer namespace and isolated fixture namespace are separately recorded in
`mapping/outer.json` and `mapping/command.txt`; fixture namespace was
`mnt:[4026532827]`. Full mountinfo, native fstatfs, statx `AT_EMPTY_PATH`,
mount IDs, fdinfo, maps, actual mmap arguments/results and ELF PT_LOAD records
are retained.

| Fixture | fstatfs magic | FD device | VMA device | Result |
|---|---|---|---|---|
| Plain private tmpfs | `1021994` | `0:75` | `0:75` | matched |
| Workspace Btrfs | `9123683e` | `0:7a` | `0:72` | mismatch reproduced |
| Actual runtime `/usr/lib` libc, overlayfs | `794c7630` | `0:3b` | `0:32` | mismatch reproduced |
| Actual Nix libc, overlayfs | `794c7630` | `0:84` | `0:81` | mismatch reproduced |
| Sealed memfd | `1021994` | `0:1` | `0:1` | matched |
| Private controlled overlay | `794c7630` | `0:86` | `0:86` | matched |

This is evidence of actual descriptor-to-mmap behavior, not an explanation
derived from device equality. Generic “all overlayfs mappings differ” is
refuted by the controlled overlay result; “only overlayfs differs” is refuted
by the Btrfs result. Upstream v6.18 `file.c` and `task_mmu.c` references were
retained for comparison, but are not established as the exact Replit kernel
implementation. The exact kernel/storage representation of the existing Nix
discrepancy remains unresolved. Equal inode or bytes is not substituted.

## 12. Descriptor-to-mapping causal proof

The new controlled fixture is a dedicated native single-threaded FD owner.
It verifies one task, has no uncontrolled CLONE_FILES participants, records
the actual FD identity immediately around the direct mmap syscall, and records
the successful address and covering VMA. The retained A26 syscall observer
also traced this execution. This is a bounded causal control, not a model of
the Node Owner.

Renaming and same-byte replacement were executed on tmpfs, workspace and the
private overlay. The original mapping stayed bound to its original object;
the equal-byte replacement had another inode and was explicitly rejected as
the original. Sealed memfd writes failed with EPERM. A memfd has no normal
renameable pathname; no rename test is invented for it.
Provider-owned original Nix/libc files were not renamed or replaced.

Self `pidfd_getfd` actually succeeded in the fixture (result FD 5).
This does not establish a cross-process, cross-thread, race-free bridge for
the actual Node runtime. The existing observer still does not globally
serialize its shared FD table.

`unresolved-runtime-mappings.json` preserves every actual A26 mapping record:
203 file mmap records, 169 identity mismatches and 34 apparent matches.
All 203 retain the FD-table binding caveat; exec-internal events are separately
unresolved. No PFN/map_files retry or mismatch waiver was used. R4 stays refused.

## 13. Complete executed dependency inventory

**Complete executed closure: NOT ESTABLISHED.**
`runtime-inventory.json` contains the exact prior executed pinned-FD inventory,
sequence references and digests, the retained resolved dependency list, current
artifacts, and the new controlled fixture's observed mappings and ELF records.
It distinguishes executed prior evidence from candidate/static files.

The controlled native maps also expose the Replit rtld loader; it must not be
omitted simply because it is absent from a short DT_NEEDED list.
Uncovered areas include new Owner/helper/Guardian late loads, actual
interpreter/exec-internal coverage, diagnostic/probe/recovery helpers and exact
private writable relocation allowlists.

Approved Node SHA-256 remains
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
Retained A24 bundle SHA-256 remains
`c6e02d19bfed369a44992fbb55b19ddb08420e203a5259162e09ae4a5634539b`.
Node and SQLite were not rebuilt or patched. Existing support was reused.
The broker's sealed image does not make its loader/dependencies immutable.
Mode 0500 does not establish owner-immutability; F_SEAL_WRITE does not prevent
private COW. Mutable helper/recovery paths remain a closure blocker.

## 14. Full Owner/Guardian/Worker/Supervisor resource ledger

Final normal observed ledger:

| Actor/boundary | memory.max | Observed peak charge | Other bounds |
|---|---:|---:|---|
| Owner | 300,732,416 | 104,980,480 | pids 16; swap 0; FDs 96; stack 8 MiB |
| Early broker | 23,429,120 | 1,269,760 | pids 4; swap 0; AS 23,478,272 |
| Retained late auxiliary Guardian | 11,534,336 | 524,288 | pids 4; swap 0 |
| Supervisor | 268,435,456 | per-case inner audit | pids 24; swap 0; retained AS policy |
| Worker | 536,870,912 | per-case inner audit | pids 16; swap 0; retained AS policy |
| Work aggregate, ordinary ceiling | 805,306,368 | per-case inner audit | retained finite group |
| Explicit recovery leaf | 67,108,864 | 0 in normal | pids 4; finite AS/stack/FDs |
| Diagnostic probe leaf | 134,217,728 | 0 in normal | pids 16; finite AS/stack/FDs |
| Per-run root | 1,424,805,888 | outer receipt | pids 96; swap 0 |

Owner measured baseline VAS was 10,069,848,064, with 268,435,456 headroom,
yielding AS soft/hard 10,338,283,520. These are virtual address limits,
not resident-byte claims. Root/actor maxima are ceilings, not reserved capacity.

Every case retains memory.current, peak, stat, local events and procs.
Parent and leaf charges are not summed. `shmem` is not added to `file`;
`file_mapped` is not another independent charge. There is no claimed complete
RSS/PSS/first-charge ledger for Python, shared cache, all native relocations
and diagnostics. Therefore `accounting.complete = false`.

## 15. Aggregate failure evidence

Worker-local OOM and Supervisor-local OOM both reached the actual retained
path, refused inspection, independently verified source and cleaned safely.
Existing leaf memory limits were not increased.

The `work-aggregate` case was executed only after early Guardian survival
under actual Owner death had passed. Once an actual approved-sized Node
executable was active in the Worker group, the observer lowered **only that
disposable Work parent** ceiling to 32,768 bytes. This deliberately induces
aggregate failure; it is not a proposed production limit.

The retained aggregate local counters were:
`max 35`, `oom 1813`, `oom_kill 0`, `oom_group_kill 1`.
The early Guardian remained outside Work, source verified independently, no
inspection was accepted, and cleanup completed. The individual leaf maxima
remained Worker 536,870,912 and Supervisor 268,435,456.
Top-root OOM was not executed.

## 16. Source, journal and path replacement tests

Native baseline/final source continuity, no-follow descriptor pinning,
directory-entry correspondence and failed-probe source-hash equality executed.
Guardian final checks require journal absence. The ownership protocol, rather
than repeated absence samples, is the cooperative exclusion mechanism.

Actual rename/same-byte replacement tests in this work are the controlled
mapping fixtures, not integrated source-repository replacement tests.
Integrated MAIN/WAL/SHM replacement, journal-injection races, hardlink/symlink
fault permutations, unknown Scratch entries and marker power-loss scenarios
were not executed. Retained A26 artifact fault evidence is not relabeled as
these new source tests. Full adversarial source/path qualification remains open.

## 17. All executed and unexecuted tests

`qualification-index.json` is the canonical A27 outcome list, derived from
actual actor events, not command names or recovery exit alone:

* **16 passing current cases:** normal; checkpoint; Worker OOM; Supervisor OOM;
  Work aggregate OOM; Owner-ready; Owner-pinned; Owner-before-reserve;
  Owner-MAIN-copy; Owner-WAL-copy; Owner-after-copy; Owner-late-cleanup;
  Owner-pre-final-verify; Owner-worker; Guardian-MAIN-copy; both-pinned.
* **Failed current case:** reader-after-copy. Three attempts were retained.
  Safe recovery is established, successful combined inspection is not.
* **Separate completed experiment:** native mapping controls on five filesystem
  classes/sources, including controlled overlay and original runtime files.
* **Unexecuted:** writer-after-copy, live-SQL-statement death, full
  Guardian-death permutation matrix, top-root OOM, integrated source
  replacement/journal faults, complete multithreaded mmap attribution and
  immutable dependency closure.

Builds used host tooling only for compilation; behavior used the exact
approved Node 26.13.0. Native compilation used
`-std=c11 -O2 -Wall -Wextra -Werror`. No compile is counted as a runtime PASS.
Some earlier successful cases used preserved prior A27 broker revisions;
per-case image hashes are in the index. They are not falsely presented as
one execution batch against one final binary.

## 18. Retained failure evidence

Preserved artifacts include:

* `attempt-build-formatting.txt`: initial strict compiler refusal.
* `first-normal-attempt/`: unresolved cleanup refusal, retained build and
  explicit independent recovery.
* `second-normal-attempt/`: live task-children ENOENT diagnostics and recovery.
  The kernel lacks the expected proc children files; a bounded native PPid
  scan now supplements actual empty cgroups and death-recovery ECHILD.
* `before-reserve-first/`: an outer cleanup assertion found leftover zero-byte
  Scratch despite the earlier native cleanup receipt. This is a failed test,
  not a pass. Fresh directory-OFD enumeration and a required deleted-Scratch
  FD check corrected the path; the subsequent case passed.
* `reader-contention-first-failure/`, `reader-contention-second-failure/`,
  current reader receipt and `reader-after-copy-owner-failure.json`:
  unresolved concurrent-child/lease-transport refusals, with recovery receipts.
* `revisions/`: immutable-by-manifest retained build copies from rebuilds.
  These are preserved files, not a claim of filesystem owner-immutability.

The third reader command originally returned zero after recovery. This was a
harness classification defect: no Owner-result event, Owner wait status 256.
The canonical index overrides it as FAILED_EXECUTION_RECOVERED. The harness
now requires actual Owner-result plus clean Owner exit for normal/expected
refusal/contending bodies, and explicit signal-9 evidence for death cases.
The new classification was applied to existing receipts without rerunning or
inventing outcomes. Original receipts were not overwritten to hide the issue.

## 19. Protected-path verification

Entry checked all 4,270 paths with the retained SHA-256 manifest.
Final verification repeats the exact command and checks all 233 retained
file hashes against entry. `exit-verification.json` records final hashes,
Git observations, and the command exit. No protected source, schema, test,
application database, Health V9, Phase 1/2, D8/D9A, Sequence A/B, Close policy,
or admission implementation was edited.

All current A27 test cgroups were removed. Failed disposable receipt/staging
artifacts remain under ignored evidence. The retained earlier zero-byte
Scratch failure artifact is intentional evidence, not an active actor.
No deployment, trigger installation or application workflow change occurred.

## 20. Exact remaining R3/R4/R5 blockers

**R3 OPEN:** generalize and qualify the early broker's unexpected concurrent
child/transport behavior; finish true supported-opener coverage and explicit
recovery scope; execute live-SQL death and integrated source/journal/path
fault cases; retain fail-closed handling for unknown descendants and absent
WAL/SHM configurations. The reader failure prevents complete acceptance.

**R4 REFUSED / NOT COMPLETE:** bind all actual multithreaded FD-table operations
to mmap, resolve the exact runtime FS/kernel identity semantics without a
device waiver, bind exec/interpreter mappings, include actual late loads and
diagnostics, remove mutable closure assumptions, and derive exact private-COW
allowlists. The exact outstanding mapping rows are retained in JSON.

**R5 OPEN:** complete actor/first-charge/private-dirty/diagnostic accounting,
resource/admission proofs and the still-unexecuted negative matrix. Aggregate
OOM survival does not establish native pre-materialization admission or
reserved capacity. No final U3 limit was derived.

## 21. Final gate values

| Gate | Final value |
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

No triggers were installed. No nine-table DDL, indexes, foreign keys, timing,
logical image layout or `requireA22MemoryAdmission` implementation changed.

## 22. Next task based on the actual evidence

First resolve the **actual concurrent fixture-child/native lease-channel
failure**, using the retained failed Owner cause, exact FD lifetimes,
IPC/socket identities and broker phases. Demonstrate one reader and then one
writer contention case that produces either the intended complete inspection
or the exact expected bounded refusal, with clean actor exit and independent
source/Scratch proof. A recovery-only zero exit must remain a failure.

Then qualify cross-process descriptor duplication and complete shared-FD-table
serialization on the actual runtime, preserving the existing 203-row refusal
inventory until that proof exists. Close immutable closure and remaining
source-fault/resource tests only on their own evidence.

Do not activate application admission or mark Health Task #8 complete for
this work. This report records a substantial implemented A27 increment with
explicit blockers, not full A27 acceptance.
