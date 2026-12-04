# P2.12 U2-A24 — implementation and focused qualification report

**Disposition: PARTIAL IMPLEMENTATION AND FOCUSED QUALIFICATION. R4 REFUSED; U2 OPEN.**

This report distinguishes executed evidence from authored source and unresolved proof.
No application observation or application V2 opening was enabled. The unconditional
`requireA22MemoryAdmission` gate is unchanged. All implementation changes are under
`artifacts/rahal/lib/rawEvidence/persistence/`. Health, Main, workflows, frozen schema
sources, approved image layouts and later-unit activation were not changed.

## 1. Actual entry and exit branch, HEAD, tree and working-tree state

| Item | Entry | Exit observation |
|---|---|---|
| Branch | `work/p212-unit-1-d8` | unchanged |
| HEAD | `37e3c9addf38a12d57ef660c63b1acfe60b7fc39` | unchanged |
| HEAD tree | `1e65bdd5bea3690ee60e7d9e6e7d3069a9653f46` | unchanged |
| Local main | `978ffe9ff76cbf2bde0c049baba7c40f2aabffcf` | unchanged |
| Working tree | clean | three existing source files modified; eleven new implementation/build/fixture files and this report |

No manual Git mutation or deployment was performed. The exit tree identifier is
the committed HEAD tree, **not** a claim that uncommitted edits are included in it.
The delivery manifest records exact exit status and current file hashes.

The retained A23 delivery manifest reports an earlier HEAD
`9319512e24423b22be47e2661d9db67eeff3fa00`; it was not assumed to be current.
Its source bytes were reconciled against the actual entry commit. All fifteen
manifested files, two report deliveries, four native products and seven final
receipts matched at entry. The complete A23 archive and report were read.
Twelve A21 retained files and ten historical A22 files were verified, rather than
requiring A23's intentional changes to match obsolete A22 current-file hashes.

## 2. Exact A23 and A24 source hashes

Paths below are relative to the permitted persistence directory. The complete
A23 fifteen-file mapping is retained unchanged in `native-artifacts/a23/delivery-manifest.json`
and reproduced in the A24 evidence manifest/archive. Original A23 source bytes
remain retrievable from the entry commit; relevant originals are included in the archive.

| Intentionally edited existing file | A23/entry SHA-256 | A24 SHA-256 |
|---|---|---|
| boundedObservation.node.ts | `380e5b5b6ec05cc7061538af84e11052b583de78289f81b3cf3581add7923fac` | `437cda087b20fcb3391054b4cfc55a4397c758197ca81cd4e350d69a45a6941a` |
| storeOwnership.node.ts | `396bf5e5053776b38dae42a9c4dd85c2021f795949b6f999747e55ee84e7ea9e` | `2645303dd9173e66d27883b061cd527d4b8af1689fd4b57c4ef4ef008de27231` |
| storeLease.node.c | `83bd2116436e05ce859b1e0f8576ee886f76800c629ca0534150ee53fa8594ff` | `a73901233028c818531a62878c912a6ad43c1327b6d24809d148ff74fb20991f` |

| New file | SHA-256 |
|---|---|
| inspectionBuildA24.node.mjs | `203022b1c449259116639ccf2af18a55e17ec2623804864c72489ee3467281c2` |
| inspectionEnvelopeA24.node.ts | `11d02134265f764b91981add0c881c85994dc4fa66b398bbcb2b2a27f10b16ec` |
| inspectionFixturePolicyA24.node.ts | `e290af9ca386f68a5e654f1e88c5eae79cb9da15246648dcad7c16dd48a1ddeb` |
| inspectionFocusedA24.node.ts | `f70b395f9ffda24a7804aa7ff20a79e08a0032fa1190cd6cd967d66853b2c0cf` |
| inspectionGuardianA24.node.c | `83b2ee2377f596646edfccae102abc0a4af1faa19d10ce9469df4664b6d02db6` |
| inspectionProbesA24.node.ts | `ffa930ba1fdfa9ce127ff347fd076f27611ca4a71e62a077f753f4b1cee93765` |
| inspectionProcessA24.node.ts | `0fb1f0de776b4d09909b4bbf71c55b0ac3e369c8b4029a594dcf918c66dc4566` |
| inspectionProtocolA24.node.ts | `f83fe09d2233d964f95f9110ae92f92526e0dec9e21c1192ad17d0df0a4118f8` |
| inspectionSha256A24.node.h | `f7a4fdcc1b9418e051931d9e7276430243ab5f7efec68a1c0706162555b6ed5e` |
| inspectionSupervisorA24.node.ts | `1c52223f0c5c18b4dd6faddff3a704a420143aa2c02645abf7e6396fc30ceb62` |
| inspectionSupportA24.node.c | `c927988b4d2aa1552daffe38c560c55a9e296166c7b4c6f1338fa12bb0ad6eb7` |

The A23 streaming comparator, tokenizer, native capture source, AS helper source,
A23 pins, A22 admission implementation and A23 evidence products were not edited.
The changed binary observation adds a private incremental sink, not a raw-byte
getter or structural production observation. The native lease addition is compiled
only with `RAHAL_A24`; it duplicates the existing flock open-file description.

## 3. Runtime executable and support-library provenance, paths and hashes

The historical `/tmp/rahal-a22-build/node-v26.13.0-linux-x64/bin/node` was absent.
The exact executable was recovered from the official
`https://nodejs.org/dist/v26.13.0/node-v26.13.0-linux-x64.tar.xz`,
whose SHA-256 is
`d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997`.
The release SHASUMS and extracted member hash were checked. This is **new,
documented recovery provenance**, not recovery of A23's original download history.
Node and SQLite were not rebuilt.

All A24 native driver commands used this retained executable:

`artifacts/rahal/lib/rawEvidence/persistence/native-artifacts/a24/runtime/approved-node`

* Node v26.13.0 Linux x64, 150,319,296 bytes.
* SHA-256 `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
* ELF build ID `eef1c3e7695be7db0509b7c8842fb218a7d67656`.
* Support: `native-artifacts/a24/runtime/libatomic.so.1`, 47,528 bytes,
  SHA-256 `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
* Support source: `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1.2.0`.
* Controlled native worker verification: SQLite 3.54.0; source ID
  `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.

`receipts/entry-runtime.json` contains metadata, before/after identity, ELF and
dependency observations. `build/manifest.json` adds resolved dependency paths,
hashes, sizes and ownership. The host Node was used only for static build/typecheck,
never as a replacement native qualification runtime.

## 4. Immutable worker manifest

`inspectionBuildA24.node.mjs` builds a single CJS entry/dependency bundle using
the installed esbuild 0.27.3. The manifest records 24 input paths, including
native non-system header dependencies, seven artifacts, seven Node builtins and
ten resolved dependency files. Builtins are `node:crypto`, `node:fs`,
`node:child_process`, `node:sqlite`, `node:assert/strict`, `node:os`, `node:path`.
There are no mutable workspace imports in the executed worker bundle.

| Product | SHA-256 |
|---|---|
| build/worker.cjs | `c6e02d19bfed369a44992fbb55b19ddb08420e203a5259162e09ae4a5634539b` |
| build/guardian | `e12ab39fcacfabb4a29c0208389f2b5989982f2859fc08fefc0428ce7ef835a8` |
| build/support.node | `0b6dc15cb547c137181a665e49e467d032b2d2a09f81ce90fdf0f8316bb7174d` |
| build/lease.node | `a4c275f9b14a848f58be5b86dff6ba5a39c0fe1acd0e1bee4b2b6720dbd7ed9f` |
| retained A23 capture extension | `ad6acb28775cd81e7c6bff52c07d5153b7a5022ac36abccdca66303b9ec32bba` |

The coordinator opens regular artifacts no-follow and checks size/hash plus
descriptor identity before/after reading. The native guardian executes from
a sealed verified copy. Its inner bootstrap enters the supervisor cgroup
**before** first-writing sealed copies of Node, bundle, guardian, capture
extension, support module and libatomic. Every copy is SHA-256 checked and sealed
against write/grow/shrink/further-seal modification. Those descriptors survive
through execution. Worker/bootstrap use `/proc/self/fd`, not workspace TS paths.
Inputs, runtime artifacts and resolved libraries are revalidated after execution.

Actual in-place bundle mutation was refused before executing the changed bundle.
Actual pathname replacement left the original pinned bundle as the executed
code; post-execution artifact revalidation refused the changed pathname. Both
fault fixtures restore only their ignored test product, not Git/source history.

This qualifies the fixture worker bundle boundary. It is not proof that every
system mapping is newly charged within the run, nor an application trust root.

## 5. Universal output-size derivation

The inner ABI remains `RAHAL22/V1`, 86 projections, 656 rows, 4,226 cells for U2.
All derived envelope sums/products use checked unsigned-64 BigInt arithmetic.

| Term | Bytes |
|---|---:|
| Inner header + 86 projection headers + 4,226 cell headers + fixed retained scalar payloads | 56,176 |
| 55 variable table/explicit-index SQL fields × SQL_LENGTH 65,536 | 3,604,480 |
| Incarnation/policy fields × individual LENGTH ceiling 262,144 | 524,288 |
| Conservative independent-field ceiling | 4,184,944 |
| Whole `a22_capture()` SQLite result-BLOB LENGTH limit | 262,144 |
| **Attainable U2 native payload maximum: minimum of the above** | **262,144** |
| Fixed outer header, including digest/identity | 192 |
| **Maximum U2 outer frame** | **262,336** |

The independent maxima are not claimed simultaneously attainable in a metadata
row. The stronger complete-result BLOB limit is decisive. An early A24 envelope
omitted that final-result constraint; the final implementation and receipts
correct it. Disposable native fixtures use stored SQL whitespace only:
262,144 bytes measured, captured and compared successfully; 262,145 measured
with native capacity deliberately raised to 262,145, but SQLite refused the
result BLOB. Independently, the outer receiver rejects 262,145 before allocation.

The native 113,170 versus synthetic 113,225 discrepancy is explained by the 55
stored table/explicit-index SQL strings omitting their source trailing semicolon.
The cross-adapter test verifies every such SQL field and exactly 55 bytes of
delta after matching metadata. The current ownership fixture has different
metadata and measures 113,169 versus its matched synthetic 113,224. None of
these fixture lengths is used as a universal maximum.

**All-stage proof is incomplete.** U3 is explicitly refused, never assigned U2
cardinalities. The current SCHEMA=64 profile already contains 63 named U2 objects
plus the implicit schema object. The retained, incomplete operational draft has
28 guards, which would imply at least 92 objects, not 64; it is not a finalized
or installed U3 inventory. No schema limit was increased and no trigger installed.

## 6. Exact IPC protocol and malformed-frame results

The fixed 192-byte header is big-endian:

| Offset | Meaning |
|---|---|
| 0–7 | `RAH24F1` plus NUL |
| 8–11 / 12–15 | version 1 / flags 0 |
| 16–23 | sequence 0; exactly one frame |
| 24–27 / 28–31 | U2 stage code 1 / 86 projections |
| 32–39 / 40–47 | rows 656 / cells 4,226 |
| 48–55 / 56–63 | payload length / required ceiling 262,144 |
| 64–95 | SHA-256 digest |
| 96–103 | exact worker PID |
| 104–135 | private run nonce, 32 bytes |
| 136–191 | reserved zeros |

Identity, counts, size, flags and reserved fields are checked before allocating
the one exact private payload Buffer. Reads/chunks are bounded to 65,536 bytes;
hashing is incremental. The binary root validates inner projections, cells,
storage classes, UTF-8, integer range, totals and exact end. No receiver
`Buffer.concat`, observed chunk array, catalog JSON frame or second observed
structural graph is used.

Executed refusals cover each material header field, reserved endpoints,
oversize/undersize lengths, missing/header-truncated/payload-truncated frames,
duplicate/reordered/trailing data, digest mismatch, oversized input chunk,
repeated EOF, writes after EOF, unsigned arithmetic overflow and unsupported U3.
Native truncated and trailing-output cases also passed through real processes.

Independent channels: worker stderr 16,384 bytes; worker readiness metadata
65,536 bytes plus four-byte prefix; outer diagnostic stdout 2,097,152 bytes;
outer stderr 65,536 bytes; guardian control 262,144 bytes. Diagnostics and
child-supplied booleans cannot substitute for native drain, process exit,
source verification, private observation ownership or comparison.

## 7. Worker, supervisor and aggregate memory limits

| Boundary | Effective setting |
|---|---|
| Worker AS | measured bootstrap baseline + 268,435,456; equal finite soft/hard |
| Supervisor AS | measured bootstrap baseline + 268,435,456; equal finite soft/hard |
| Worker memory.max / swap / pids | 536,870,912 / 0 / 16 |
| Supervisor memory.max / swap / pids | 268,435,456 / 0 / 24 |
| Aggregate memory.max / swap / pids | 805,306,368 / 0 / 48 |
| OOM handling | memory.oom.group=1; independent leaf and hierarchical events |

All directories are checked as cgroup v2; controls and exact memberships are
read back before SQLite. Only dedicated subprocess limits are changed.
The Replit Agent's main process limits are not changed.

Probes receipt: supervisor baseline 1,458,647,040, ceiling 1,727,082,496;
worker baseline 1,459,044,352, ceiling 1,727,479,808 bytes. These baselines are
run-specific. Exact remaining mmap and one extra 4,096-byte page, plus mremap
and malloc ENOMEM recovery, passed for both roles.

The first native attempt found inherited hard AS prevented the worker from
installing its separately measured ceiling. Final order forks the gated child
before clamping the supervisor, clamps supervisor, then sends its start byte;
the worker installs its own ceiling before any SQLite connection. Cgroups are
already enforced during bootstrap. The failed attempt is retained.

Real worker and supervisor OOM tests hit respective peaks 536,870,912 and
268,435,456 bytes, produced no accepted result, and passed native cleanup.
OOM fixtures explicitly reserve virtual test space before AS installation and
touch it afterward; they are not ordinary inspection allocation behavior.
Aggregate controls were read back on real runs; a separate forced
aggregate-only 805,306,368-byte crossing was **not executed**.

## 8. Full /proc and cgroup memory reconciliation

Receipts contain both process status, smaps_rollup, maps, relevant per-mapping
smaps, membership and group memory.current/peak/stat/events/events.local.
Native final receipts retain both leaves and aggregate after drain.

Final normal sample, bytes except RSS columns in KiB:

| Metric | Worker | Supervisor |
|---|---:|---:|
| VmRSS KiB | 66,072 | 63,328 |
| RssAnon KiB | 18,796 | 17,196 |
| RssFile KiB | 1,868 | 1,872 |
| RssShmem KiB | 45,408 | 44,260 |
| cgroup memory.current | 21,254,144 | 170,164,224 |
| memory.stat anon | 19,247,104 | 17,637,376 |
| memory.stat file / shmem | 323,584 / 323,584 | 150,618,112 / 150,618,112 |
| final observed memory.peak | 21,295,104 | 172,826,624 |

Aggregate peak was 191,942,656 bytes. Counter reads are sequential, not an
atomic cross-file identity; anon/file/kernel snapshots need not sum exactly to
the earlier memory.current value.

The six freshly sealed artifact sizes rounded to pages sum to 150,618,112,
matching the supervisor shmem/file counter. Its bootstrap writes those pages
inside that group; worker mappings share them. Worker RSS therefore includes
roughly 45 MiB that is not an additional worker charge. Counting both processes'
RSS as distinct allocations, or comparing worker RSS directly to worker
memory.peak, is wrong. A23's approximately 52,164 KiB shmem observation was
consistent with executable mappings created outside the worker; it was not
proof of a missing 52 MiB anonymous allocation.

**Every-page attribution is not proved.** A present executable-page sample
returns a redacted PFN; `/proc/kpagecgroup` returns EACCES. Shared system
libraries, preexisting source/file-cache pages and outside-run ownership are
not fully attributable from RSS and aggregate counters. The evidence does
not turn a single sample or the matching memfd sum into a universal page-owner
proof. Consequently the requested full reconciliation remains incomplete.

## 9. Complete simultaneous-live memory ledger

**Status: incomplete qualification, not an accepted complete ledger.**

| Live term | Bound/control or recorded inventory | Remaining qualification |
|---|---|---|
| Worker VAS | B_worker + 268,435,456, hard AS | executed exact/over |
| Worker charged resident/kernel state | memory.max 536,870,912; no swap | real OOM executed |
| Supervisor VAS | B_supervisor + 268,435,456, hard AS | executed exact/over |
| Supervisor charged resident/kernel state | memory.max 268,435,456; no swap | real OOM executed |
| Combined descendant charge | aggregate 805,306,368 | controls observed; aggregate-only stress not executed |
| Immutable six-artifact memfds | 150,618,112 page-rounded bytes, supervisor first-write | system mapping attribution still incomplete |
| Native capture / SQLite result / Node transfer | E=262,144; conservatively allow 3E during ownership transfer | contained in worker hard controls, not a separate capacity grant |
| Worker payload plus supervisor payload overlap | E + E, at most 524,288 | charged under their enforced groups |
| Receiver | header 192 + exact E; bounded 65,536-byte stream chunk | no second complete receiver graph |
| Projection index/comparator typed payload | 87×4 + 86×2 + 3×64 = 712 bytes | JS object/runtime overhead belongs to measured baseline/headroom |
| Pager/parser/WAL/SHM | unchanged SQLite limits; mmap=0; cache_size=-32; reconstructed 32,768-byte SHM | charged page ownership not universally established |
| Pipes/readiness/diagnostics | independently bounded user buffers in section 6; kernel pipe/socket state in cgroup stats | exact simultaneous kernel-buffer ownership not fully proved |
| Source copier and Scratch | pinned file inventory; preallocated MAIN/WAL/SHM, 65,536-byte copy chunk | owner/guardian outside-run ledger incomplete |
| Outside-run controller/guardian, original runtime file cache, system DSOs | observed ancestor root memory.max 8,589,934,592; nearer parent max=unlimited | not a dedicated simultaneous per-run proof or every-page attribution |

The 8 GiB ancestor contains the 768 MiB descendant aggregate; these are
**nested**, not additive allowances. VAS headroom, RSS, memcg charge and disk
reservation are different measurements. They are not added into a fabricated
single total. Static expected manifests are bootstrap data, not observed-row
caches. The pure cross-adapter fixture deliberately constructs graphs only in
the probe path; ordinary acquisition never does.

## 10. Successful Scratch/WAL/SHM inspection evidence

Factory-issued disposable ownership bindings only. The normal receipt proves:

1. Existing exclusive native flock acquired; source MAIN/WAL/SHM and journal
   state checked; every present descriptor pinned and identity checked.
2. MAIN/WAL/SHM extents reserved with retained native posix_fallocate support
   before any copy byte. MAIN and WAL copied from pinned descriptors.
3. Source continuity and all source digests verified. Source SHM **not copied**.
4. Guardian retains a duplicate of the same flock open-file description.
5. Only Scratch is attached by the approved SQLite engine after controls.
6. Preallocated empty Scratch SHM reconstructed: 32,768 bytes, WAL-index header
   version 3,007,000, isInit=1, and 201 WAL frames in the recorded normal fixture.
7. All 86 native projections transferred through the strict binary receiver;
   nominal comparison `BASELINE_MATCH`, all 86 difference words zero.
8. Worker DB closes and is reaped; guardian proves descendants drained.
9. Owner rechecks original source identity/digests and ACKs **before** guardian
   deletes Scratch. Root owner checks again before final unlock.
10. Scratch deleted, groups removed, descriptors closed, lease released;
    original three file digests unchanged; exclusive reacquisition succeeds.

The SHA/result receipts establish a synthetic baseline, not application admission.

## 11. Statement and connection closure evidence

Native capture finalizes its per-projection statements. Each JS control/attach/
capture statement has a `finally` close. Worker rolls back, calls DB.close, and
only then emits readiness and its binary frame. An exception at close prevents
success. This ordering is in the hash-pinned immutable bundle.

Supervisor requires worker exit code zero, no signal, exact stdout EOF,
complete receiver validation and matching comparison. Native guardian independently
waits for the supervisor, kills/drains remaining descendants and requires
`waitpid(...)=ECHILD`, empty cgroup.procs and native final control evidence.
No child-provided “closed” flag alone releases the owner lease.

No separate syscall/SQLite finalizer instrumentation was added; the direct
evidence is immutable code ordering, successful close calls, process reaping
and native descriptor/cgroup teardown, not an invented per-statement audit count.

## 12. Lease retention and release evidence

`RAHAL_A24` adds `F_DUPFD_CLOEXEC` on the already validated flock descriptor.
Guardian's reference survives dedicated-supervisor death; the original owner
also retains its reference. Supervisor and worker do not receive that lease fd.
Guardian fd9 closes only after descendant drain, Scratch cleanup, group cleanup
attempt and closure of its artifact/control/Scratch descriptors. The original
owner then verifies source, closes pinned source descriptors and releases last.

Control is a private native descriptor, unreachable as a writable control pipe
from the worker/supervisor. Coordinator checks guardian PID, real exit, native
no-children/drain, deletion and group removal, and independently checks Scratch
absence. Cleanup eligibility is privately branded in a WeakSet; callers cannot
construct it by setting boolean fields. Unknown cleanup quarantines rather than
asserting safety.

Normal and all nine negative driver receipts verified exclusive reacquisition.
The lost-supervisor receipt includes a natively reaped descendant PID/status.
The negative nonzero case additionally ran a successful fresh bounded supervisor
against the same disposable owner before exclusive reacquisition. This proves
recovery by a **new** supervisor, not resurrection of the terminated one.

Active-phase contention timing, source-replacement/journal races, and owner-
coordinator death are not established by post-cleanup reacquisition alone.

## 13. Abnormal and lost-supervisor test results

| Driver case | Executed outcome | Cleanup/source result |
|---|---|---|
| normal | synthetic match | source unchanged, deleted/drained, reacquired |
| probes | synthetic match plus internal probes | same |
| nonzero | expected refusal, then successful fresh supervisor | same |
| timeout | expected refusal | same |
| truncated | expected refusal | same |
| trailing | expected refusal | same |
| oom | real worker OOM, expected refusal | same |
| supervisor-oom | real supervisor OOM, expected refusal | same |
| lost-supervisor | SIGKILL while worker active, expected refusal | native descendant reaped; same |
| artifact-mutation | changed pinned source bytes refused | same |
| artifact-replacement | original pinned code ran; changed path refused | same |

These are eleven driver cases, with an additional recovery invocation in
nonzero. Command exit 0 for a negative case means its refusal/cleanup assertions
passed, **not** that the inspection was accepted.

Not executed: source path replacement during lease, journal appearance/change
during lease, real Scratch ENOSPC, active-phase exclusive contention sampling,
separate aggregate-only OOM, and owner-coordinator loss. They remain explicit
qualification gaps; historical checks are not promoted to A24 passes.

## 14. Comparator parity results

Unchanged A23 streaming comparator; unchanged old structural comparator.
Native synthetic rows feed a **probe-only** structural adapter without
normalizing away differences. Old comparator reports exactly
`COLUMN_ATTRIBUTES:invocation_evidence`; new comparator reports all-zero mask.

All 1,218 physical column fields are separately checked against old declaration
expectations. Exactly one exception:
`invocation_evidence.purged_discovery_marker.notnull`, old expected 1, SQLite 0.
SQLite hidden=3 remains required. The embedded `IS NOT NULL` inside generated
CASE is not a column NOT NULL constraint. Frozen DDL was not changed.
The other categories use the complete retained structural comparison over
4,226 native cells; SQL spellings retain their actual raw strings.

Every projection has a representative negative mutation: masks 1 control,
2 schema SQL/type, 8 column attributes, 16 FK attributes, 32 index list,
64 index xinfo, 128 metadata/identity. Empty projections are intentionally
malformed registry mutations and rejected before comparison, with no fabricated
difference mask. The receipt records every projection, classification and mask.
No unexplained additional physical-column differences appeared.

## 15. Parser profile boundary results

All fifteen unchanged SQLite profile limits are installed/read back. Actual
PARSER_DEPTH=1000, not the A23 reduced value 64. Under the enforced worker
limits, largest accepted nesting for the retained CHECK-parenthesis grammar
was **991**; first rejected nesting **992**:
`malformed database schema (t) - Recursion limit`.

The probe brackets 0..2000, binary-searches, and repeats both adjacent boundary
cases. Rejected ATTACH leaves no attached Scratch database. A disposable seeder
uses writable_schema to install deep definitions without being limited by its
own parsing; the inspected connection remains defensive and bounded.
This is an exact boundary for that grammar, not proof of all possible SQL
grammars or a comprehensive hostile-schema campaign.

## 16. Protected-path verification

All 4,270 protected-path SHA-256 checks passed at entry and final verification.
Frozen schema/index/FK/image sources and the twelve retained A21 files remain
unchanged. Historical A22 and original A23 source bytes are verified against
their recorded revisions rather than silently reinterpreted as current files.

The evidence receipt records comparison paths, expected/actual hashes and Git
state. `git diff --check` passed. No Main, Health V9, Health task, Phase 1/2,
application workflow or database was changed.

## 17. Tests executed, tests not executed and retained failures

Executed: C compilation with `-std=c11 -O2 -Wall -Wextra -Werror`;
immutable esbuild build; strict no-emit TypeScript 6.0.3 check including both
focused drivers; eleven disposable A24 driver cases; exact native result-BLOB
boundary; header/EOF matrix; both AS exact/over probes; independent real leaf
OOMs; actual parser-depth boundary; all-projection mutations; generated-column
reconciliation; artifact mutation/replacement; final protected-path verification.

Commands use retained approved-node plus its retained libatomic directory.
`receipts/command-*.txt`, individual JSON receipts, build/static logs,
entry/exit reconciliation and the worker manifest are delivered.

Retained failures: initial C warning-as-error compilation diagnostics; inherited
hard AS refusal; early comparator expected-label typo; parser probe integer
binding mismatch; and parser diagnostic spelling assertion (`Recursion limit`,
not the guessed word “parser”). These were authoring/integration failures, not
passes. Final executed results use corrected source. Early passing conservative-
envelope probes are not substituted for the final native cap proof.

Not executed: the qualification gaps listed in section 13, complete per-page
charge ownership, complete outside-run simultaneous ledger, U3 native stage,
all hostile grammar classes, comprehensive U2/R5 qualification, application/UI
tests or production workload tests. No application workflow restart or preview
was needed or performed for this isolated native path.

## 18. Exact remaining R4, R3 and R5 blockers

**R4 is not complete.**

* Every-page ownership and the outside-run owner/guardian/source-cache/system-
  library simultaneous ledger are not proved. PFNs are redacted and kernel
  charge lookup is denied. Do not infer them from the memfd result.
* An owner-approved U3 inspection-stage contract is missing. The unchanged
  SCHEMA profile conflicts with even the current draft inventory; final
  inventory/cardinalities are not established. U3 stays explicitly refused.
* Source replacement, journal appearance/change, actual Scratch ENOSPC,
  active-phase lease contention and aggregate-only stress remain unqualified.
* Full abnormal lifecycle/permission-loss/owner-loss coverage and a complete
  cross-process accounting review cannot be inferred from selected successes.

**R3 remains separate:** retained event plans, Core authority and guard-authority
boundaries remain open. This work did not implement or verify them.

**R5 remains separate:** enforceable repository reservation, capacity/accounting
authority and all-path settlement remain open as recorded by A23. Broader native
qualification is also unexecuted. Engineering memory/Scratch isolation is not
repository/product reservation.

## 19. Final gate values

```
R4 = REFUSED / NOT COMPLETE
U2 = OPEN
applicationAdmission = CLOSED
nativeMaterialization = REFUSED
capacityStatus = NOT_RESERVED
accounting.complete = false
U3 = NOT ACTIVATED
U4 = NOT ACTIVATED
```

The successful fixture qualifier is separate from the unchanged application/A22
entry path. No successful test grants a stored version, credential, repository
reservation, application opener or writer. Health Task #8 is not completed by
this report or this work.

## 20. The next engineering task based on actual evidence

Resolve the remaining proof boundary rather than rerunning the passing suite:
establish an approved method to account for system/shared/outside-run pages and
the owner/guardian concurrently, or explicitly keep R4 refused when this cannot
be proved under current permissions. Finalize required U3 inspection scope and
its schema/cardinality contract without silently changing SCHEMA=64.

Independently author and execute isolated source/journal replacement, genuinely
confined Scratch ENOSPC and active lease-contention cases, plus aggregate-only
boundary qualification. Retain the current good U2 payload/AS/parser/immutability
receipts as selected evidence. Do not start comprehensive U2 qualification or
claim R3/R5 closure until their separate prerequisites and R4 proof are met.
