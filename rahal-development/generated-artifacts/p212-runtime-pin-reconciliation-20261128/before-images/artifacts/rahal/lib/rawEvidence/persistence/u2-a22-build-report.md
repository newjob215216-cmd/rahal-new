# P2.12 U2-A22 — source-build report

**Disposition: source components built; R4 NOT COMPLETE.**

`nativeMaterialization=REFUSED`, `capacityStatus=NOT_RESERVED`,
`accounting.complete=false`. No application V2 opening/writing, trigger
installation, U3/U4 activation, or Health work occurred.

## 1. Actual entry and exit Git state

| Item | Entry | Last observed exit |
|---|---|---|
| Branch | `work/p212-unit-1-d8` | unchanged |
| HEAD | `a862475ac3596d7128afd19ebbcd41cb7ceec222` | unchanged |
| Committed tree | `8c3cc52b452b8cbf80d95cdfc37d696bd1a292a8` | unchanged |
| Local `refs/heads/main` | `978ffe9ff76cbf2bde0c049baba7c40f2aabffcf` | unchanged |
| Working tree | clean | ten source/test files added or modified, plus this report |

“Main” in the brief corresponds to local lowercase `main`; a literal uppercase
`Main` ref does not exist. No branch/ref/history mutation was performed.
The committed tree hash is not a hash of the dirty exit working tree.

## 2. A21 hash verification

All twelve files matched the A21 exit hashes at entry. The final check compared
their bytes against that already-verified entry checkpoint: **12/12 unchanged**.
All filenames below are relative to this report's directory.

| File | SHA-256 |
|---|---|
| guardCatalog.node.ts | `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0` |
| guardCatalog.node.test.ts | `0f67137a20565a97fa810c1269257c2825361029d16bb7dcb2ca6743e750c0c4` |
| catalogStage.node.ts | `3c725743af52f076d14df7bb666148a3e5d2ea7454559b422d359eb49e015fa2` |
| catalogStage.node.test.ts | `b6a32853c7e54aaa6922d2aff736e2036b1dfb6a6d043a65559d2f61a0c94dca` |
| guardSpecification.node.ts | `799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89` |
| guardResponsibilities.node.ts | `9868d2f0222763f0707e40c1c4073de372cf6f29c54b49d17430ef5c6a726679` |
| guardSpecification.node.test.ts | `3d73df5267ef98eab85a05aa90f6808a1ff1995a023a061f8bc3a43639a5ac1b` |
| guardAuthority.node.ts | `84f93b0fe622bd8def0da8d17809f2a73ffd4aee68528330d318964fa301ddcd` |
| ordinaryFailurePlan.node.ts | `4b5d2fbd35ac752ce3bb7f5921b34273ddb647fcc351efe5e1c6ab54649acc41` |
| operationalMutationContract.node.ts | `29852664cdc1aea9db9ebe658d2f1c007704e04ed9da0595fb15686ee1afd2bb` |
| operationalGuards.node.ts | `254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309` |
| operationalGuards.node.test.ts | `a644451940603077db97c365208dc798caef9f5e128f59d1722d43bfeaed87f1` |

The A20 fail-closed fallback and the conditional A21 ordinary-failure lane
were not weakened or reclassified as complete G1–G10 enforcement.

## 3. Automatic checkpoint events

The supplied A21 reference was HEAD `511c4e5cf7bcd04ce604646010b5f6c0a1bef41d`,
tree `a8f5be5c96cd7a8328b0942ce25da924f6ba6dd1`.
An intervening platform checkpoint had already advanced the actual entry HEAD
to `a862475ac3596d7128afd19ebbcd41cb7ceec222`. Its subject was
“Implement guard authority and operational guard persistence logic”.
`refs/remotes/gitsafe-backup/main` was observed at that same checkpoint.
No additional HEAD/main movement was observed during this source build.
The twelve content checks, rather than the old HEAD assumption, established entry.

## 4. Changed paths and hashes

Prefix: `artifacts/rahal/lib/rawEvidence/persistence/`.
Only this directory was modified. Native build products are listed separately
in section 17 and were not added to Git.

| Path | State | SHA-256 |
|---|---|---|
| a22Inspection.node.test.ts | added | `5c45795be4a36620f2af115e32f72af67e76a281f70a5d71f286439bd7465094` |
| catalogBinary.node.ts | added | `e6c6102478f6b459e648365b6dbe353ba2bd23272a7bd15c3cfb4b05494c48d9` |
| catalogCapture.node.c | added | `408f9eb00227d8d753623315dd156f8709af7bb87bb9ca3dd111768aefa65297` |
| catalogCapture.node.h | added | `e307a981d90dd6e660899a9be6236a1fa66b5121c343416834b81dbef1419668` |
| inspectionLauncher.node.c | added | `c3fc79a8772fd152236d3c996f5f734ceb2057ade004c6ec47998a9b44b5b96a` |
| inspectionMemory.node.ts | added | `55fc274e2145e3999bafb3f2c9f69c2ac02fe21700793a743d2e36b956732f62` |
| inspectionPins.node.ts | added | `d6341399064f3ecf178c7d79f13d8fd77c856638b5437f10da09f8bb5f257500` |
| inspectionSupervisorBounded.node.ts | added | `90e0143c708e77df216db3a89a6b890f437496abb572cd1199135d785b9712a6` |
| inspectionWorker.node.ts | added | `07bccbee6754229898bf71c6018c20666b315ec6eae39ae4a92f7c432fcaebd1` |
| storeOwnership.node.ts | modified | `32d00f55116327c66b19d8e03d910c3b206a17e2c4e518dd3bee6ff9c53815c2` |
| u2-a22-build-report.md | added | delivered separately with its post-write digest; a document cannot contain its own digest |

`storeOwnership.node.ts` adds a fixture-only supervised route and an optional
explicit cleanup-success callback to the existing staging helper.
Existing A16 callers do not supply that callback and retain their behavior.
The old A16 fixture route remains available; it is not the A22 safe-inspection path.

## 5. Native extension source and binary provenance

The exact executable and support library were hash-verified before native
compilation. An in-memory, no-extension identity probe on that executable returned:

| Item | Verified value |
|---|---|
| Node/platform | `v26.13.0`, Linux x64 |
| Executable SHA-256 | `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b` |
| Support-library SHA-256 | `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621` |
| SQLite | `3.54.0` |
| Source ID | `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3` |
| Sorted compile-options JSON SHA-256 | `152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139` |
| Pinned source archive SHA-256 | `263f639ecfa7a17b49438d76cdbf9aff73179e3c7cb789da69b900718427fa2e` |
| sqlite3ext.h SHA-256 | `48963abfefb41ac329ef9d706acb5eadba952a99a748285c9ded6b5e0942721b` |
| sqlite3.h SHA-256 | `cd20a2877bc82b94e36c1093b727dd87cfa3c1d581aac6e240925535cbd90166` |

The extension initializes only against that embedded SQLite version/Source ID,
uses `SQLITE_EXTENSION_INIT2` and its supplied API table, and prepares statements
on the supplied connection. It never opens another connection or parses DB bytes.
ELF inspection found only `libc.so.6` as a NEEDED library; there is no separately
linked SQLite engine. No Node patch/rebuild or dependency installation occurred.

## 6. Exact SQLite schema-limit setup order

`inspectionWorker.node.ts` specifies the following sequence, currently unreachable
past the memory-admission refusal:

1. Require complete preventive admission; verify exact runtime/artifact provenance
   and cgroup membership.
2. Create the pinned runtime's in-memory `Database` connection. This is its
   observed synchronous API export, not a different SQLite implementation.
3. Read in-memory SQLite identity/compile-option controls; no Scratch is open.
4. Load the digest-pinned dedicated extension.
5. Invoke `a22_configure`: set `SQLITE_LIMIT_SCHEMA`, read it back, and set/read
   defensive mode and trusted-schema state on this exact connection.
6. Apply/read the required exposed limits and inspection-only controls.
7. Apply/read `trusted_schema=OFF`; disable extension loading.
8. ATTACH private Scratch and verify its attachment.
9. Reduce the startup ATTACH allowance from one to zero; verify page/mmap controls.
10. BEGIN a read snapshot, run native preflight, then native capture; ROLLBACK/close.

The U2 cap is 64 objects in the per-Schema hash inventory: 63 retained user rows
plus the internal schema table. This is not a parser-allocation bound.
Pinned `sqlite3.c:148550–148569` checks accumulated table/index/trigger hashes
after processing a definition. A17's initial exact/one-over evidence is retained;
the A22 focused source reproduces cap 4 with three versus four user tables.

## 7. Native preflight implementation

`catalogCapture.node.c` implements connection-private, one-shot state and a fixed
86-query registry: trusted-schema control, schema rows, nine table xinfo/FK/index
triples, 54 index-xinfo projections, metadata and two header controls.

Pass 1 uses prepare/step/column APIs only. It checks each projection's width and
exact row count, stopping on the first extra row; counts every cell; validates
per-column storage classes; rejects BLOB, REAL and integers outside the exact
JavaScript safe-integer range; tracks logical bytes and the largest cell; and
uses checked additions before advancing output offsets or counters.
All statements are finalized on success/refusal.

It returns a fixed 48-byte control receipt, not JavaScript catalog rows.
Pass 2 is one-shot, requires successful preflight and the same active transaction,
allocates precisely the encoded byte count, rechecks all totals, and transfers
the result buffer to SQLite with its destructor. Any mismatch produces refusal.
Internal SQLite conversion/parser/allocator costs remain separately unproved;
native result-size arithmetic does not establish those maxima.

## 8. Binary observation format

ABI `RAHAL22/V1`, all wire integers big-endian:

* 32-byte header: eight-byte magic `RAHAL22\0`, u32 version=1,
  u32 projection count=86, u64 complete byte count, u64 row count.
* Each projection: u32 ordered ID, u16 width, u16 reserved zero, u32 row count.
* Each cell: u8 tag, u32 payload byte length, payload.
  NULL is tag 0/length 0; signed integer is tag 1/length 8; UTF-8 is tag 2.
* Integers must fit ±9,007,199,254,740,991. Unsigned counts must be nonnegative
  and exactly representable when consumed by JavaScript.
* No omitted, repeated, unknown or out-of-order projection; no trailing bytes.

Exact encoded size is `32 + 86*12 + cells*5 + logicalPayloadBytes`.
The decoder uses fatal UTF-8 conversion and one row/container construction path,
without a parsed full object followed by normalization into another full object.
It freezes retained rows/arrays/containers. It is private behind the admission
gate, not a currently permitted materializer.

The worker's outer frame is a 128-byte header plus exactly that binary:
`A22OUT1\0`, length, SHA-256, 48-byte preflight receipt, closed=1, reserved zeros.
The supervisor checks lengths/digest before decoding. Buffer-size arithmetic
uses checked BigInt bounds. Header-only validation is explicitly not validation
of a complete observation.

## 9. Maximum-live memory formula

`inspectionMemory.node.ts` records:

`peakMemory = max(peakA, peakB, peakC, peakD, peakE, peakF, peakG, peakH)`

| Phase | Simultaneous components explicitly identified |
|---|---|
| A startup | Node/V8 baseline, loader/environment, allocator metadata, launcher-child stack |
| B extension | retained runtime, extension mapping/state, SQLite connection, control statement/receipt |
| C attach | retained B, schema inventory, next-definition parser, pager/cache/WAL/SHM, controls |
| D preflight | retained C, statement/VDBE, UTF-8 cell conversion, native counters, fixed receipt |
| E capture | retained D, native encoded allocation, SQLite result, Node copy/retention, IPC |
| F construction | retained binary, UTF-16 strings, row/container graph, decoder state, supervisor/runtime structures |
| G comparison | retained graph, current second validation snapshot, FK grouping, Sets/Maps/coverage workspace, receive Buffer |
| H teardown | retained result, destruction work, IPC/receipts, source-hash copy buffer, final cgroup evidence |

The pinned V8 probe returned `14.6.202.34-node.40`, 64-bit pointers and
`v8_enable_pointer_compression=0`.
Pinned `string-inl.h:1353–1373` defines sequential string data size as the
corresponding object header plus payload, then `OBJECT_POINTER_ALIGN`.
UTF-16 payload is at most twice UTF-8 input bytes; this alone is not the string's
total allocation cost or a bound on all container/string conversions.

**Exact unresolved terms:** runtime/native baseline and allocator
overhead/alignment; next-definition SQLite parser/VDBE peaks; SYSTEM_MALLOC,
PCache1/pager/WAL/statement simultaneous maxima; SQLite BLOB→Node Buffer copy
lifetimes/costs; V8 property/array/string/container maxima; strict-comparator
snapshot and temporary workspace. Supervisor receive/hash/IPC buffers also
require inclusion in an approved simultaneous bound; their payload caps alone
are not process admission.

Consequently `maximumBytes=null`, `complete=false`. The admission function always
throws before DB opening/worker spawn. No caller-supplied `complete` flag,
post-allocation measurement, remembered 80 MiB fixture budget, or cgroup cap can
override it. Mutually exclusive phases are not summed as simultaneous peaks.

## 10. cgroup launcher and supervisor architecture

The compiled Linux launcher verifies cgroup-v2 filesystem type, memory/pids
controllers and enabled subtree controls; creates an exclusive nonce-named child
group; sets/reads `memory.max` and `pids.max`; sets/reads swap=0 and oom.group=1
where supported; and starts from an empty group with zero OOM counters.

Only its forked child writes its PID to the group's `cgroup.procs`, verifies
membership, then `fexecve`s inherited fd 3 for the already-hashed Node inode.
The native parent and TypeScript supervisor stay outside. The launcher is also
exec'd through an inherited verified fd. The receipt fd is closed in the worker.

The parent waits/reaps, checks group emptiness, reads final `memory.events` and
`memory.peak`, rejects nonzero/OOM/abnormal exit, kills residual descendants on
failure and removes the group only after confirmed emptiness. Successful receipts
identify the worker/group and cleanup. Missing final evidence is not acceptance.
TypeScript timeout/overflow paths discard output; uncertain teardown retains the
source lease rather than pretending cleanup succeeded.

Current read-only environment inspection found memory/pids controllers delegated
at `/sys/fs/cgroup` and its user/shell ancestors. No A22 child cgroup was created,
and no launcher/worker isolation qualification was executed. Parent-path trust,
immutable build-artifact delivery and full lifecycle qualification must still be
established before any activation; artifact hashes alone do not exclude a
concurrent external file writer.

## 11. SQLite limits and effective readbacks

Source requires all eleven exposed limits: LENGTH, SQL_LENGTH, COLUMN, EXPR_DEPTH,
COMPOUND_SELECT, VDBE_OP, FUNCTION_ARG, ATTACH, LIKE_PATTERN_LENGTH,
VARIABLE_NUMBER and TRIGGER_DEPTH. Requested values must be positive safe
integers, cannot raise the current limit and must read back exactly.
SCHEMA is set/read through the exact embedded API extension before ATTACH.

Inspection-only settings include defensive=1, trusted_schema=0,
read_uncommitted=0, temp_store=MEMORY and query_only=1. Foreign-key enablement,
4096-byte Scratch pages and Scratch mmap_size=0 are checked. The ATTACH allowance
is one during setup and zero afterward. The existing source file/resource
envelope is checked under the source lease before copying.

These are **implemented readback requirements, not executed A22 readback
receipts**. The production Connection Profile and DDL were not modified.
Pinned compile options include SYSTEM_MALLOC and DEFAULT_MEMSTATUS=0.
Pinned SQLite's default PCache selection is at `sqlite3.c:56334–56338` and
`58174`, with PCache1 fetch/allocation behavior around `57849–58005`.
`cache_size` remains a suggested cache target, not all-native-memory admission.
No new path uses `PRAGMA hard_heap_limit`; the historical A15 probe was unchanged.

## 12. Comparator memory analysis

The comparator was inspected and left strict and unchanged.
`sqlite.node.ts:903–1000` builds validation/normalization arrays and objects,
scalar-check closures, distinctness Sets and index-owner Maps.
`compareV2PhysicalCatalog` starts by taking that snapshot at lines 1221–1223;
later comparison/grouping adds more temporary workspace.

An admitted decoder graph plus this snapshot would retain duplicate graph data.
That workspace has **no complete source-backed allocation maximum**.
A borrowed/owned bounded comparator representation is **not implemented**.
The A22 ledger identifies the duplicate and the common admission gate prevents
the decoder or comparator path from running. This is a blocker, not a claim that
the old comparator has become bounded.

The proposed path calls the formal `U2_PRE_ENFORCEMENT` comparison and checks its
typed status, not diagnostic prose. U3 operational acceptance remains separate.
All existing table/column/generated/CHECK/index/autoindex/FK/timing/header and
malformed-observation validation is preserved.

## 13. Scratch lease lifecycle

The new fixture-issued ownership route uses the existing native exclusive lease,
binding validation, source identity reader and bounded chunked byte capture.
MAIN and WAL are copied byte-for-byte into private staging; SHM is hashed and
identity-checked, not reused as a live lock/index. SQLite may reconstruct SHM only
inside private Scratch. Unexpected rollback journals use the existing refusal.

The route never opens the original in SQLite and never calls Backup.
It holds the lease across copying, supervision, result/source verification,
connection-closure proof, Scratch deletion and final source verification.
Cleanup is an explicit callback after verified directory deletion, not a guess
based on exception type or diagnostic text. Only then can release occur.
Unconfirmed child/native activity, continuity or cleanup leaves the lease held.

The old A16 fixture route still contains its historical Backup behavior; it is
not silently presented as having become the approved A22 route.

## 14. Output acceptance protocol

The source integrates fixed artifact/embedded identity checks, native ABI,
pre-exec placement, final no-OOM/zero-exit/empty-group receipt, bounded complete
frame, preflight/declared lengths, digest, full projection decoding, formal strict
U2 comparison, close-before-output and held-lease source/cleanup checks.

The worker emits nothing until every prepared statement and its SQLite connection
have closed. Any error—including close failure—omits the frame. Supervisor
overflow, signal, timeout, partial frame or missing receipt discards the result.
The ownership wrapper cannot return a result until Scratch cleanup and source
invariance succeed.

**No observation is currently accepted:** preventive memory admission refuses
first. The full seventeen-condition runtime protocol has not been qualified.
No success is inferred from worker death, OOM, or a diagnostic message.

## 15. Regression tests authored

`a22Inspection.node.test.ts` contains **11 test definitions**:

* fixed-oracle runtime/support/extension/launcher/lease digest and embedded
  SQLite Source ID/compile-option mismatch rejection;
* missing/invalid budget and explicit incomplete-ledger refusal;
* startup ordering and source-level pre-exec cgroup-placement/control assertions;
* OOM/signal/nonzero/missing or incomplete cleanup-receipt rejection;
* malformed/truncated/oversized/digest-corrupted binary and outer frame checks;
* native fixed projection/table/index cardinality parity;
* source-held lease, WAL/SHM capture, no Backup/open and close/cleanup ordering;
* refusal before any worker or lease callback starts;
* native exact/one-over schema limit, no accepted partial ATTACH;
* native row/cell/byte/cell-size exact and one-under bounds, BLOB/REAL/unsafe-int
  rejection, one-shot capture and refusal after preflight failure;
* disposable crash-WAL lifecycle: MAIN/WAL/SHM identities/hashes after refusal
  and a second inspection demonstrating cleanup/release.

Native and lease tests are explicit registration functions requiring supplied
disposable artifacts and fixture policy/bounds; they are not silently claimed
to run on ordinary module import. Source-order and fabricated-receipt tests do
not qualify the operating-system behavior. A positive complete typed-observation
or bounded-comparator execution cannot be claimed while the production gate
correctly refuses; those remain verification gaps.

## 16. Tests not executed

**All eleven new tests: NOT EXECUTED.** No comprehensive U2 suite, large matrix,
native extension load/inspection, launcher/cgroup execution, crash-WAL fixture,
positive typed-observation construction, OOM fixture or A16 regression run was
executed. No existing application database was opened.

Executed work was limited to the pinned in-memory runtime identity probe,
native compilation/ELF inspection, scoped TypeScript checking, static parity/pin
checks, Git whitespace/state checks and protected-file hashing. Compilation and
static success are not a runtime regression PASS receipt.

## 17. Native compilation receipt

Compiler: `gcc (GCC) 16.2.0`. All three final commands exited zero:

```sh
P=artifacts/rahal/lib/rawEvidence/persistence
B=/tmp/rahal-a22-build
cc -std=c11 -O2 -Wall -Wextra -Werror -fPIC -shared \
  -I "$B/node-v26.13.0/deps/sqlite" "$P/catalogCapture.node.c" \
  -o "$B/catalogCapture.so"
cc -std=c11 -O2 -Wall -Wextra -Werror \
  "$P/inspectionLauncher.node.c" -o "$B/inspectionLauncher"
cc -std=c11 -O2 -Wall -Wextra -Werror -fPIC -shared \
  -I "$B/node-v26.13.0-linux-x64/include/node" "$P/storeLease.node.c" \
  -o "$B/storeLease.node"
```

| Temporary build product | SHA-256 |
|---|---|
| catalogCapture.so | `dbf650d94d4d1f2a08513ef6ab249b16b9011b621243d7089b0c33ae9d4bfb71` |
| inspectionLauncher | `307d5cf2b60223741ecd05479c4d3fac18f842c915890b8f3373186d660da45f` |
| storeLease.node | `17ad5e432c60ff3043962748401cc783c5d9d1f7f8e707e1d44cef277abf8a0d` |

Native sources were not executed. Build products and restored runtime/source
under `/tmp` are temporary, not committed deployment assets. Future rebuilding
must reverify the pinned inputs and outputs, not self-approve a new digest.
The existing lease C source was reused unchanged.

## 18. Scoped TypeScript and static-check results

Package-local TypeScript **6.0.3**, seven explicit new/modified roots plus their
resolved dependencies: **zero diagnostics**, exit zero. Options were strict,
noEmit, skipLibCheck, ES2023, module Preserve, Bundler resolution,
allowImportingTsExtensions, and the mobile package's Node type roots.

Static Python checks exited zero for all 86 projections, nine table count
triples, 54 ordered index row counts, native source/header/binary pins, no
independent SQLite reader and no new heap-limit PRAGMA. Count parity used the
retained A17 projection ledger, not an application DB inspection.
`git diff --check` exited zero. The final TypeScript check was repeated after the
last TypeScript edits; C binaries still match their unchanged source pins.

## 19. Protected-path verification

`sha256sum --check --quiet generated-artifacts/u2-a11-receipts/protected.sha256`
exited zero for **4,270 paths**. All twelve A21 files were separately verified.
The nine-table DDL, 46 indexes, eight autoindexes, 39 FKs/timings, public 42/47/22
layouts, prohibited implementation files, Health V9 and unrelated task were
unchanged. Main, workflows, schema/migrations and production were not modified.

## 20. R4 source status

Built: fixed same-engine native preflight/capture, binary ABI/decoder,
incomplete-memory ledger with hard refusal, isolated launcher/supervisor/worker
source, trusted lease integration, explicit cleanup signalling and regression
test source. The extension, launcher and reused native helper compile.

**R4 remains NOT COMPLETE.** In particular, completion criteria for bounded
complete JavaScript construction, explicit bounded comparator workspace and a
fully source-derived maximum-live formula are not met. The cgroup/acceptance
lifecycle is authored but unqualified. No capacity grant or materialization
permission is created by this build.

## 21. Remaining R3/R5 blockers

R3 event plans and Core authority remain open as specified in the brief.
The A21 conditional lane was not promoted to complete operational enforcement.
R5 reservation/accounting authority and approved enforceable resource budgets
remain unresolved; inspector containment is not a repository accounting grant.
No R3/R5 implementation, production trigger or later-unit activation occurred.

## 22. A23 implementation recommendation

First close the representation/admission gaps rather than running a large
qualification matrix against this refusal-only source:

1. Define an owned immutable comparator input that preserves every existing
   validation but avoids a second complete snapshot; derive all workspace limits.
2. Derive pinned-V8 container/string/allocation and Buffer-copy simultaneous
   maxima, including supervisor-owned buffers and allocator/alignment costs.
3. Resolve the pre-ATTACH next-definition parser/native pager/cache bound or
   retain refusal. A cgroup kill is not a substitute.
4. Establish immutable artifact/worker-source delivery and a trusted delegated
   cgroup factory, then an explicitly approved and reservable inspection budget.
5. Only after those source gates close, authorize focused disposable native,
   cgroup and lease tests with real receipts. Keep the comprehensive U2 package,
   application opening/writing, U3/U4 and triggers disabled until separately
   authorized and their own blockers close.
