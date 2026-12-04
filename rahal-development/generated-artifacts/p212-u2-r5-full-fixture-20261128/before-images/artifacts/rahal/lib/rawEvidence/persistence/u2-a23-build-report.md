# P2.12 U2-A23 — source build and focused disposable qualification

**Disposition: substantive source components built and selected boundaries proved; R4 NOT COMPLETE.**

`nativeMaterialization=REFUSED`, `capacityStatus=NOT_RESERVED`, `accounting.complete=false`.
The A22 unconditional admission gate remains. No application V2 database was opened,
no application observation was created, and no application opening/writing was enabled.
This is not U2 closure. Health V9 and Health Task #8 were not worked on or completed.

Paths below are relative to `artifacts/rahal/lib/rawEvidence/persistence/` unless stated otherwise.
The downloadable complete edition embeds the full final command outputs and JSON receipts,
including mappings, process information, stderr and native control-channel output.

## 1. Actual entry/exit baseline

| Item | Observed entry | Last observed exit |
|---|---|---|
| Branch | work/p212-unit-1-d8 | unchanged |
| HEAD | 9319512e24423b22be47e2661d9db67eeff3fa00 | unchanged |
| Committed tree | 8f16c958ba59ab122c95e53cce32ff10dae6b9e3 | unchanged |
| Local main | 978ffe9ff76cbf2bde0c049baba7c40f2aabffcf | unchanged |
| Working tree | clean at entry | source changes listed in section 4 and this report |

The supplied A22 reference was HEAD `a862475ac3596d7128afd19ebbcd41cb7ceec222`,
tree `8c3cc52b452b8cbf80d95cdfc37d696bd1a292a8`. Its successor checkpoint was
already present at entry. Independent source hashes, not commit-message descriptions,
established that this was the exact A22 source starting point.
The committed tree identifier is not a hash of the dirty exit working tree.

## 2. A21 and A22 hash verification

All ten supplied A22 hashes matched the clean entry. They were also independently
rechecked against `git show 9319512...:<path>` after implementation.
Five of these files are deliberately modified at exit; their current hashes are in section 4.

| A22 entry file | Verified entry SHA-256 |
|---|---|
| a22Inspection.node.test.ts | 5c45795be4a36620f2af115e32f72af67e76a281f70a5d71f286439bd7465094 |
| catalogBinary.node.ts | e6c6102478f6b459e648365b6dbe353ba2bd23272a7bd15c3cfb4b05494c48d9 |
| catalogCapture.node.c | 408f9eb00227d8d753623315dd156f8709af7bb87bb9ca3dd111768aefa65297 |
| catalogCapture.node.h | e307a981d90dd6e660899a9be6236a1fa66b5121c343416834b81dbef1419668 |
| inspectionLauncher.node.c | c3fc79a8772fd152236d3c996f5f734ceb2057ade004c6ec47998a9b44b5b96a |
| inspectionMemory.node.ts | 55fc274e2145e3999bafb3f2c9f69c2ac02fe21700793a743d2e36b956732f62 |
| inspectionPins.node.ts | d6341399064f3ecf178c7d79f13d8fd77c856638b5437f10da09f8bb5f257500 |
| inspectionSupervisorBounded.node.ts | 90e0143c708e77df216db3a89a6b890f437496abb572cd1199135d785b9712a6 |
| inspectionWorker.node.ts | 07bccbee6754229898bf71c6018c20666b315ec6eae39ae4a92f7c432fcaebd1 |
| storeOwnership.node.ts | 32d00f55116327c66b19d8e03d910c3b206a17e2c4e518dd3bee6ff9c53815c2 |

All twelve A21 files matched their retained hashes at exit as well as entry:

| A21 file | Unchanged SHA-256 |
|---|---|
| guardCatalog.node.ts | 47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0 |
| guardCatalog.node.test.ts | 0f67137a20565a97fa810c1269257c2825361029d16bb7dcb2ca6743e750c0c4 |
| catalogStage.node.ts | 3c725743af52f076d14df7bb666148a3e5d2ea7454559b422d359eb49e015fa2 |
| catalogStage.node.test.ts | b6a32853c7e54aaa6922d2aff736e2036b1dfb6a6d043a65559d2f61a0c94dca |
| guardSpecification.node.ts | 799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89 |
| guardResponsibilities.node.ts | 9868d2f0222763f0707e40c1c4073de372cf6f29c54b49d17430ef5c6a726679 |
| guardSpecification.node.test.ts | 3d73df5267ef98eab85a05aa90f6808a1ff1995a023a061f8bc3a43639a5ac1b |
| guardAuthority.node.ts | 84f93b0fe622bd8def0da8d17809f2a73ffd4aee68528330d318964fa301ddcd |
| ordinaryFailurePlan.node.ts | 4b5d2fbd35ac752ce3bb7f5921b34273ddb647fcc351efe5e1c6ab54649acc41 |
| operationalMutationContract.node.ts | 29852664cdc1aea9db9ebe658d2f1c007704e04ed9da0595fb15686ee1afd2bb |
| operationalGuards.node.ts | 254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309 |
| operationalGuards.node.test.ts | a644451940603077db97c365208dc798caef9f5e128f59d1722d43bfeaed87f1 |

These checks establish source preservation, not execution of the A21 tests.

## 3. Automatic checkpoint events

The normal checkpoint between the supplied A22 reference and observed entry was
accepted. No additional HEAD movement was observed during this run.
No manual commit, push, merge, reset, rebase, cherry-pick, branch/remotes change,
or deployment was performed. No checkpoint was treated as a reason to stop work.

## 4. Exact changed paths and SHA-256

All changes are under the permitted persistence directory. This table covers
every changed source/configuration path, excluding this report's self-hash.
The complete edition includes a separately generated delivery manifest with the report hash.

| Path | Exit SHA-256 |
|---|---|
| boundedComparator.node.ts | b8635a7fb45171ed22de93705fba0e7b05b2b35e545e8e9944560dc5cd53a394 |
| boundedObservation.node.ts | 380e5b5b6ec05cc7061538af84e11052b583de78289f81b3cf3581add7923fac |
| boundedSqlTokens.node.ts | 22654e2723b5ec47c0fa7b3e332bbf97a9b736687ccbc93c19c8dd7cf8c9b68b |
| catalogCapture.node.c | 3b5a1482bc98587217e2ee3101a1eb6b317e3e6aef39aad29db1c28901d5ac68 |
| inspectionA23Pins.node.ts | d7032608b0beb72acba0077894fa41191e6ff44d4ad69c85573fbaa01f55384c |
| inspectionAddressSpace.node.c | 5bdd3336009844e446cd9328efe8fe2c8492c7f863c89ac8520c95817b5dce05 |
| inspectionAddressSpace.node.ts | 04dae0e958995192b4c989aa0a5bfa4799f8164b822f7bec0611287c93852817 |
| inspectionBudget.node.ts | 560cb2d138df6cf0f4256e472d8d6242948b6733452e018f06ff69e19b86894b |
| inspectionFocused.node.ts | 511717f7c8ff95819b20463ddd7dd36e92c228c8efbd4963267c95dc74000930 |
| inspectionLauncher.node.c | 4868d997a7f3809811ec1a65c8996fe49f5a45ea37af55ea7be593237821165f |
| inspectionMemory.node.ts | caf856b5ccae78dc2d11c194c0443555844c0e8b267212da3bd7a74f099ca31a |
| inspectionWorker.node.ts | 3222306b0e3d7e6f68f170f76403b1f671ff8af49c922029ff8236e45c19d1ab |
| native-artifacts/.gitignore | 240a3e0d37d2e86b614063f5347eb02d4f99ca6c254de6b82871ff8d95532a7d |
| storeOwnership.node.ts | 396bf5e5053776b38dae42a9c4dd85c2021f795949b6f999747e55ee84e7ea9e |

The new native-artifacts ignore rule keeps binary products, receipts and rendered delivery
files out of Git. They remain under the workspace, not solely in temporary storage.
`u2-a23-build-report.md` is the additional report path.

## 5. RLIMIT_AS implementation and exact readbacks

`inspectionAddressSpace.node.c:31–45` measures `/proc/self/statm`, obtains the old
limit, computes `baseline + 268435456` with overflow checks, rejects a stricter
inherited ceiling, calls `setrlimit(RLIMIT_AS)` with equal finite soft/hard values,
and requires an exact `getrlimit()` readback. Reinstallation is refused.

`inspectionAddressSpace.node.ts:42–56` verifies the actual executable through
`/proc/self/exe`, the pinned support library, actual cgroup membership and mappings.
The dedicated worker verifies its cgroup directory descriptor against the filesystem
and reads effective settings before calling the limiter. Only afterward does it
construct SQLite connections or load the capture extension.

The final address case recorded baseline **10,067,415,040**, soft = hard =
**10,335,850,496**, and post-install VAS **10,067,415,040** bytes.
It mapped the exact remaining **268,435,456** bytes, rejected one extra **4,096-byte**
page with `ENOMEM=12`, recovered, rejected over-limit `mremap` and malloc-backed
requests with `ENOMEM=12`, and remained alive. No partial observation was accepted.

RLIMIT_AS limits process virtual address space, not RSS. Existing V8 reservations
belong to the measured baseline; committing already reserved pages is not necessarily
new VAS growth. Cgroup containment remains independently necessary.

## 6. Worker baseline and maximum address-space values

| Final case | Worker PID | Baseline VAS | Soft = hard ceiling |
|---|---:|---:|---:|
| address | 2279 | 10067415040 | 10335850496 |
| binary | 2295 | 10066898944 | 10335334400 |
| native | 2311 | 10067447808 | 10335883264 |
| parser | 2479 | 10067251200 | 10335686656 |
| storage | 2345 | 10067447808 | 10335883264 |
| lease | 2361 | 10067447808 | 10335883264 |

For these successful selected commands, post-install VAS equaled the reported baseline.
The full mappings, mapping digest and `/proc/self/status` are embedded in each receipt.
These are measured bootstrap baselines, not post-allocation admission proofs.

The deliberate OOM fixture reserves a 1-GiB anonymous mapping **before** installation,
then touches those existing mappings under both controls. It is a separate negative
fixture, not an inspection allocation allowance. The worker is killed before it can
emit its normal JSON receipt; no worker VAS readback is invented for that case.
The 256-MiB headroom was never increased.

## 7. Cgroup configuration and execution receipts

The native launcher creates a fresh child cgroup with `memory.max=536870912`,
`memory.swap.max=0`, `memory.oom.group=1`, and `pids.max=16`.
The swap/OOM settings are mandatory: unavailable or ineffective settings refuse
before Node exec. The child writes its own PID into the group, checks placement,
then `fexecve`s the sealed pinned Node inode. Supervisor and launcher remain outside.
Sixteen accommodates the observed seven-thread bootstrap and the lease fixture's
short-lived helper processes; it is not a claim that one PID would work.

Before creating the child, the launcher checks ancestor memory headroom for
512 MiB child plus a conservative 256 MiB supervisor reserve. This is a non-atomic
availability check, **not** a supervisor allocation limit or accounting reservation.

The parent confirms the live PID membership independently and requires final
native receipts containing kernel events, peak, exit status, emptiness and removal.
All non-OOM cases had zero `oom`, `oom_kill`, and `oom_group_kill`.
The OOM case recorded `oom=1`, `oom_kill=2`, `oom_group_kill=1`, peak **536870912**,
empty=1 and removed=1; launcher exit **127**, no stdout. The test command exited
zero only because it verified this expected **REFUSED** containment result.
An OOM kill is never inspection success.

## 8. SQLite parser/schema-limit source evidence

Exact source inspected: pinned Node v26.13.0's
`deps/sqlite/sqlite3.c`, SQLite 3.54.0, Source ID
`2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
The pinned sorted compile-options digest is
`152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139`.
The exact executable/support identities were independently verified before compilation.
No alternate engine or Node rebuild was used.

Material source locations:

- `sqlite3.c:4775–4789`: available limit IDs, including PARSER_DEPTH=12,
  SCHEMA=13 and TRIGGER_STEPS=14.
- `148463–148563`: `sqlite3InitCallback` reparses schema SQL with
  `sqlite3Prepare(db, argv[4], -1, ...)`; schema initialization does not bypass parsing.
  The accumulated schema hash count is checked after a definition is processed.
- `149155–149176`: finite-length prepare checking and the negative-length route.
- `187514–187562`: `sqlite3RunParser` loads SQL_LENGTH and subtracts token lengths,
  returning a size error when exhausted. This covers the internal negative-length
  schema parse, not just application prepare calls.
- `180850–180869`: parser stack allocation uses SQLite allocation and consults
  PARSER_DEPTH; schema count alone does not bound this stack.
- `57788–57807`: PCache1 sets `nMax`, updates group/pinned thresholds and invokes
  eviction. This is not a total SQLite heap ceiling.

The actual ATTACH fixtures accepted stored SQL of **65536** bytes and rejected
**65537**; accepted **48** columns and rejected **49**; accepted **63 user objects**
(64 with internal schema inventory) and rejected a 64th user object.
The full retained catalog also attached successfully, including its largest approved
definition: source text 19921 bytes, stored definition 19920.

Under a deliberately lowered, read-back parser-depth limit **64**, this grammar's
maximum accepted parenthesis nesting was **55**; **56** failed with `Recursion limit`.
This is not represented as a measured maximum for the profile's depth limit 1000.
Every parse ran after RLIMIT_AS installation; refused ATTACH left no scratch attachment.

## 9. SQLite limit readbacks

`catalogCapture.node.c:119–135` adds a direct-only native `a23_limit` function on
the extension's supplied connection, before ATTACH/preflight. It refuses increases
above existing limits, verifies exact readback, and does not expose a second engine.
`a22_configure` retains schema cap 64, defensive mode and trusted-schema readbacks.

| Native ID | Limit | Effective profile value |
|---:|---|---:|
| 0 | LENGTH | 262144 |
| 1 | SQL_LENGTH | 65536 |
| 2 | COLUMN | 48 |
| 3 | EXPR_DEPTH | 1000 |
| 4 | COMPOUND_SELECT | 500 |
| 5 | VDBE_OP | 250000000 |
| 6 | FUNCTION_ARG | 1000 |
| 7 | ATTACHED | 1 before ATTACH |
| 8 | LIKE_PATTERN_LENGTH | 50000 |
| 9 | VARIABLE_NUMBER | 32766 |
| 10 | TRIGGER_DEPTH | 1000 |
| 11 | WORKER_THREADS | 0 |
| 12 | PARSER_DEPTH | 1000 |
| 13 | SCHEMA | 64 |
| 14 | TRIGGER_STEPS | 1000 |

Each was set and read back on the native full-catalog fixture. Reduced parser fixtures
record their overrides separately. Number arguments to native integer-only functions
are bound as BigInt: ordinary Node numeric bindings initially produced FLOAT and
were correctly rejected; no native storage-class validation was relaxed.

Inspection pragmas set/read `trusted_schema=OFF`, `cache_size=-32`,
`query_only=ON`, memory temp storage and mmap zero; `scratch.mmap_size` read back zero
after attachment. The small cache is a pager target, not a proof of all parser,
pinned-page, WAL or allocator memory. No `hard_heap_limit` was used.

## 10. Native maximum output derivation

The unchanged RAHAL22/V1 registry has **86 projections**. The retained A17
cardinality fixture (`sqlite.node.test.ts:212–216`, and the control exclusion at
115–117) has **655 observation rows / 4225 cells PLUS one control row/cell**.
The native registry includes that trusted-schema control: **656 rows / 4226 cells**.

The executed full native fixture returned:

`[encodedBytes, rows, cells, logicalPayloadBytes, largestCell, projections]`

`[113170, 656, 4226, 90976, 19920, 86]`

Therefore `32 + 86*12 + 4226*5 + 90976 = 113170`.
The brief's 113167 calculation uses a control-excluding cell count and a different
logical byte total. It is not the current encoded fixture's size.
Metadata incarnation/policy and saved SQL spelling/comments affect logical bytes;
neither the retained 90978 nor 90975 figure is silently promoted into a universal limit.

At an exact native cap of **113170**, preflight and capture completed. The same
synthetic file at cap **113169** refused before capture: one extra required byte.
The binary digest was `6b8dd69fd5d2f92790236d45f887e94ea55e176affa03c9d5bba675544658e74`.

**A universal admitted binary/outer-frame maximum is not yet derived and wired.**
113170 is the exact executed fixture size, not an all-input maximum. Native total/cell
caps are checked before capture; choosing or proving the supervisor's complete
admitted envelope remains an R4 blocker. The ledger deliberately reports that term null.

## 11. Binary-backed observation design

`boundedObservation.node.ts:47–113` implements `BoundedV2PhysicalObservation`.
A private WeakMap owns the exact Buffer, DataView, digest and 87-entry projection
offset table. Instances and prototypes are frozen. The finishing method uses
JavaScript `#private` syntax, not merely an erased TypeScript private modifier.
There is no public raw Buffer getter or mutable projection array.

Full validation checks ABI/version, exact byte length/digest, 86 IDs in exact order,
widths, exact registry row counts, reserved fields, safe integers, native per-column
storage classes, valid UTF-8, full cell counts and no trailing bytes. A missing,
duplicate or reordered projection cannot obtain the brand.
The comparator explicitly checks the WeakMap brand before accessing methods.

The pure fixture constructor copies once to prevent caller mutation. Its existence
is not native acquisition authority. The native receive primitive can fill one exact
private Buffer directly and hash incrementally, but the complete supervisor outer-frame
protocol is not connected to it yet. No partial Buffer is branded.
The structural observation path and A21 interfaces were retained.

## 12. Streaming comparator implementation

`boundedComparator.node.ts` compares directly against static expected manifests:
schema objects, ordered column attributes, generated flags, SQL/CHECK/FK timing,
grouped FK tuples/actions, index lists, explicit and PK autoindex keys and auxiliaries,
metadata and headers. Unordered identity matching uses fixed seen bitmaps, not observed
Maps/Sets. Observed SQL is compared by streaming token spans, preserving the retained
case-sensitive tokens, quoting, whitespace/comment handling and one terminal semicolon
semantics (`boundedSqlTokens.node.ts`; reference tokenizer `sqlite.node.ts:676–693`).

The comparator performs bounded rescans for random cell lookup and unordered groups;
it does not claim literally one visit per observed byte. It creates no full row graph,
normalization copy or observed token array. Its fixed typed payload is **712 bytes**:
172 difference bytes, three 64-byte bitmaps and 348 observation-offset bytes.
The offset table is the observation's existing table, not an additional second copy.
JS wrapper/closure/allocator overhead is not claimed to equal 712 bytes; worker VAS
enforcement covers it. Static expected strings are built before the measured baseline.

The immutable receipt contains stage, digest, BASELINE_MATCH/INCOMPATIBLE, 344 hex
characters encoding 86 u16 difference masks, exact counts and
`operationallyAccepted=false`. Guard-stage differences are explicitly classified.
Diagnostics do not control acceptance. Focused checks cover positive native and
synthetic results, changed SQL refusal, trigger-stage classification, unbranded
objects, wrong storage classes, caller-buffer mutation, malformed header/budget,
and representative streaming quotes/comments.

**Explicit compatibility counterexample:** the old structural adapter searches the
whole generated declaration for `NOT NULL`. The generated `purged_discovery_marker`
contains `IS NOT NULL` inside CASE but has no column NOT NULL constraint.
SQLite reports notnull=0, hidden=3. The new manifest reads declaration constraints
before GENERATED ALWAYS and requires exactly that physical flag, rather than inheriting
the old false positive. No DDL or old adapter was changed. Full cross-adapter parity
and the interpretation of that known mismatch remain explicit blockers before activation.
Exhaustive token/comparator mutation parity was not executed.

## 13. Supervisor and IPC memory bounds

**Incomplete.** `inspectionSupervisorBounded.node.ts` was preserved at its A22 hash.
Behind its still-unconditional gate it retains the old full-frame receive/structural
decode/comparison route. It is not falsely described as converted to the new representation.

The new direct receive primitive has bounded reads and one private payload Buffer,
but lacks the integrated strict outer-header state machine, universal maximum,
EOF/reordering/oversize closure proof, and enforced supervisor-wide allocation ceiling.
The focused harness uses fixed 2-MiB stdout, 16-KiB stderr and 16-KiB native-control
buffers, deadline and overflow refusal. Its buffers and bounded fixture JSON are not
the production binary protocol or a complete supervisor memory proof.
No whole-frame buffer concatenation or JSON fixture receipt is called an accounting grant.

## 14. Complete maximum-live formula

**The full cross-process formula is NOT COMPLETE.** The new ledger records the
enforced terms and explicit unknowns rather than manufacturing a finite total.
For measured worker baseline B and fixed H=268435456:

`worker process VAS in phases B–K <= B + H` (kernel-enforced, finite soft=hard).

This global bound includes mappings, SQLite, native output, Node buffers, runtime,
allocator overhead/alignment and later code mappings. It does not assert that
new resident allocations equal VAS growth. Separate worker cgroup enforcement is
configured at 536870912 bytes with swap zero, including kernel-charged resources.

| Phase | Simultaneously live worker state accounted under that ceiling |
|---|---|
| A bootstrap | pinned runtime, static expected manifests and source/module bootstrap; baseline recorded before limit |
| B installation | A plus mapping/status/hash controls, N-API wrapper and fixed native limiter state |
| C extension | baseline/runtime plus loaded extension mappings and its connection-private state |
| D connection | preceding live runtime plus in-memory DB, pager/cache/connection structures |
| E ATTACH | D plus Scratch pager/WAL/SHM, schema, parser stack and prepare/VDBE state |
| F preflight | E plus one active catalog statement/row, fixed totals, 48-byte native receipt |
| G capture | schema/pager/runtime plus active statement and complete native output; result ownership and Node Buffer may overlap |
| H transfer | G teardown/Node binary and header/pipe state; supervisor receive ownership is a separate domain |
| I validation | owned binary, digest/UTF-8 validation and 348-byte offset table; fixture path additionally retains its input |
| J comparison | owned binary, existing offsets, fixed bitmaps/two token cursors and bounded runtime wrappers |
| K teardown | remaining buffers/native cleanup until actual exit; source verification and disk cleanup still held by owner |

Not all rows are added as independent copies: many objects persist across phases.
The worker's existing VAS is included once in B. Its cgroup ceiling is not added to
VAS as if interchangeable. Native/SQLite-to-Node ownership transfer may overlap
buffers inside the worker; the focused fixture adapter also holds input plus one copy.

The outstanding cross-domain expression is:

`peak = (worker VAS ceiling, worker cgroup charge enforcement, supervisor-owned
allocation ceiling UNKNOWN, admitted binary/IPC maximum UNKNOWN, disk reservation,
fixed comparator workspace)`.

These are different domains, not a meaningful single byte sum. A22's old ledger
and unconditional refusal remain; the A23 ledger does not replace them with permission.
The prior 80-MiB probe was not used as a budget.

## 15. Scratch resource reservation and lease lifecycle

`storeOwnership.node.ts:429–550` adds a factory-binding-only reserved path under
the existing exclusive native lease. It checks source identities/journal absence,
pins all present MAIN/WAL/SHM read-only no-follow descriptors before copying,
checks device/inode/type/link count/size/timestamps, computes BigInt totals,
and reserves all target extents before copying the first byte.

`posix_fallocate` plus fstat extent and allocated-block verification is implemented
in `inspectionAddressSpace.node.c:114–127`. Unsupported/failed reservation refuses.
The source MAIN/WAL are copied exactly from pinned descriptors, with bounded
positional I/O and source digest/continuity checks. Source SHM is verified, not copied.
Scratch gets a zeroed reserved SHM extent. Its conservative size uses minimum
512-byte SQLite pages plus 24-byte WAL frame headers and 32-KiB index regions.
Actual SQLite SHM reconstruction through the successful new inspector is not yet qualified.

The executed uncheckpointed-WAL fixture recorded:
MAIN 4096, WAL 828152, source SHM 32768, source total 865016;
reserved Scratch total 865016 bytes.
Source hashes stayed unchanged; output/source descriptors closed; Scratch deletion
was confirmed; then the lease was released and a separate exclusive owner reacquired it.
The seed process was deliberately killed before inspection to retain WAL; it was reaped.
The original source was never opened by SQLite by the inspector and no Backup route was used.

This proves the **pre-spawn refusal** lifecycle only. The retained gate refused before
an inspector worker or connection existed. Successful native connection closure before
lease release, abnormal-worker quarantine, lost-supervisor recovery, all source-path
replacement failures, ENOSPC, and post-worker SHM reconstruction remain unexecuted.
No claimed success in those cases is inferred from a diagnostic or caller boolean.

## 16. Artifact immutability

Focused parent code opens verified descriptors and constructs sealed memfds for
the exact Node executable, launcher, capture extension, address helper and lease helper.
Native copying uses bounded pread/write, before/after inode/size/time checks,
mode 0500 and WRITE/GROW/SHRINK/SEAL seals. SHA-256 is checked on input and sealed output.
The launcher executes its inherited Node descriptor; extension/helper loads use inherited
sealed descriptors, not mutable extension paths.

The reused lease API still loads its helper from the exclusive 0700 artifact directory,
with unchanged pinned bytes checked before and after the lease test. Its sealed copy
does not mean the A16 loader itself was converted to memfd.
The support library is the verified fixed Nix store object.

| Native product | SHA-256 |
|---|---|
| inspectionAddressSpace.node | b507b81877be563b49a83f65f4869baa7dc0e2253a116f23cd1fb8d0b87a9459 |
| catalogCapture.so | ad6acb28775cd81e7c6bff52c07d5153b7a5022ac36abccdca66303b9ec32bba |
| inspectionLauncher | 7c3709188d97d405293a39bfb6e6a9b18fc32f1ff86f726aabcbd9904d6dc068 |
| storeLease.node | 17ad5e432c60ff3043962748401cc783c5d9d1f7f8e707e1d44cef277abf8a0d |

Original A22 pins remain historical and unchanged; A23 pins bind only the new products.
Node and SQLite were not rebuilt or patched. The compiled products and rendered report
are in the ignored workspace artifact directory. The pinned runtime restored under
`/tmp/rahal-a22-build` is still temporary. Complete immutable worker-entry/dependency
packaging, bootstrap trust and all-path revalidation through teardown remain open;
source-mode TS loading is not passed off as immutable delivery of the whole worker.

## 17. Focused test commands and complete receipts

Seven **separate selected command cases**, not the comprehensive U2 suite, completed.
For each name `address`, `binary`, `native`, `parser`, `storage`, `lease`, `oom`,
the exact expanded command is:

```sh
LD_LIBRARY_PATH=/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib /tmp/rahal-a22-build/node-v26.13.0-linux-x64/bin/node --experimental-strip-types artifacts/rahal/lib/rawEvidence/persistence/inspectionFocused.node.ts NAME
```

Replace NAME with that case's literal name. The complete edition expands every
command separately and embeds both command output and the full native/worker receipt.
Each test command exited **0**. All inspection dispositions remained **REFUSED**.
The expected OOM launcher's exit was **127**, not zero.

| Case | Proven selected behavior | memory.peak |
|---|---|---:|
| address | exact VAS allowance, +one-page refusal, mmap/mremap/malloc ENOMEM and liveness | 47460352 |
| binary | immutable/private ownership, storage/digest/header/budget checks, positive/negative streaming and guard classification | 55062528 |
| native | full retained catalog, all limit readbacks, exact 113170 cap, 113169 refusal, source invariance | 49840128 |
| parser | actual 65536/65537 SQL, 48/49 columns, 63/64 user objects; lowered-depth maximum/one-over | see embedded final receipt |
| storage | 8192-byte allocated extent, exact copied digest, sealed mutation refusal | 48467968 |
| lease | pinned/reserved uncheckpointed WAL copy; source invariance; cleanup; exclusive reacquisition | 103247872 |
| oom | actual kernel OOM event; supervisor survival; no stdout; group cleanup; REFUSED | 536870912 |

Earlier attempts were not silently counted as passes: strip-only parameter-property
syntax was removed; live membership was initially checked too early and now has a
bounded 2-ms retry; integer-only native calls initially rejected numeric FLOAT bindings;
write-only Scratch initially caused EBADF during verification; a parser assertion
needed the actual `Recursion limit` message; the old nullability oracle rejected the
native baseline. Those issues were corrected without increasing resource budgets.
A mistyped support-library path exited 127 before Node started and was not a test pass.
The first scoped typecheck lacked the Node type-root and exited 2.
Available earlier failure records are retained separately; they are not overwritten
into successful receipts. They are not a complete transcript of every exploratory invocation.

<!-- A23_COMPLETE_RECEIPTS -->

## 18. Tests not executed

- Comprehensive U2, U3, U4, A20/A21/A22 suites and existing broad fixture suites.
- Any application V2 opening/writing/observation, production operation or trigger installation.
- Successful full new supervisor-to-native-to-binary-to-comparator inspection under one lease.
- Connection closure before lease release on that successful full path.
- Full outer-frame missing/truncated/oversize/reordering/EOF/duplicate-frame matrix.
- A universal accepted-output maximum or the full supervisor allocation ceiling.
- Exhaustive strictness/tokenizer parity and all malformed/mutation combinations.
- Parser nesting maximum at the profile limit 1000; the executed boundary used 64.
- All-path source replacement/journal races, ENOSPC reservation failure, supervisor death,
  abnormal worker cleanup/quarantine and cross-process lease retention.
- Full SHM reconstruction in the new reserved pipeline.

The final parser case used actual profile SQL/column limits. Earlier 128-byte SQL
and 6-column exploratory boundaries were superseded, not mislabelled as profile proofs.
No unexecuted check is inferred from compilation, source inspection, summed receipts
or the fact that a process died.

## 19. Native compilation receipts

Compiler: GCC 16.2.0, C11, `-O2 -Wall -Wextra -Werror`.
The helper, extension and unchanged lease helper were recompiled into an ignored
verification subdirectory and compared byte-for-byte to the qualified products.
The launcher was rebuilt after making swap/OOM settings mandatory; its new hash was
deliberately recorded before the final selected probes.

```sh
P=artifacts/rahal/lib/rawEvidence/persistence
B=/tmp/rahal-a22-build
O=$P/native-artifacts/a23
V=$O/compile-verification
cc -std=c11 -O2 -Wall -Wextra -Werror -fPIC -shared -I "$B/node-v26.13.0-linux-x64/include/node" "$P/inspectionAddressSpace.node.c" -o "$V/inspectionAddressSpace.node"
cmp "$V/inspectionAddressSpace.node" "$O/inspectionAddressSpace.node"
cc -std=c11 -O2 -Wall -Wextra -Werror -fPIC -shared -I "$B/node-v26.13.0/deps/sqlite" "$P/catalogCapture.node.c" -o "$V/catalogCapture.so"
cmp "$V/catalogCapture.so" "$O/catalogCapture.so"
cc -std=c11 -O2 -Wall -Wextra -Werror "$P/inspectionLauncher.node.c" -o "$O/inspectionLauncher"
cc -std=c11 -O2 -Wall -Wextra -Werror -fPIC -shared -I "$B/node-v26.13.0-linux-x64/include/node" "$P/storeLease.node.c" -o "$V/storeLease.node"
cmp "$V/storeLease.node" "$O/storeLease.node"
```

All commands exited zero. No `sqlite3.c` was compiled and no `-lsqlite3` was linked.
`readelf -d` showed only libc as the extension's NEEDED dependency.
The extension uses the API supplied by the pinned embedded engine.

<!-- A23_COMPILATION_RECEIPT -->

## 20. Scoped TypeScript/static-check results

TypeScript **6.0.3**, strict no-emit check, ES2022, ES modules/bundler resolution,
allowImportingTsExtensions, skipLibCheck, explicit Node type root
`node_modules/.pnpm/@types+node@25.9.5/node_modules/@types`.
The ten explicit entry files were address wrapper/pins, bounded observation,
comparator/tokenizer, budget, focused runner, original worker/memory and ownership.
Their imported source dependencies were checked as part of that scope.

Final result: **exit 0, zero diagnostics**.
`git diff --check` also exited zero. These are scoped results, not a mobile app
or API-wide typecheck and not behavioral qualification.
No app workflow restart or UI verification was necessary for these Node-only
private fixture modules; no application preview change was claimed.

<!-- A23_STATIC_RECEIPT -->

## 21. Protected-path verification

`sha256sum --check --quiet generated-artifacts/u2-a11-receipts/protected.sha256`
exited **0** for **4270 paths**.
All twelve A21 hashes were separately checked against retained values.
Changed tracked and nonignored untracked paths were checked to remain strictly
inside the permitted persistence directory.

No model.ts, store.ts, namespace.ts, repository.ts, lifecycle.ts, recovery.ts,
qualification.node.test.ts, transport.ts or jsonParser.ts change occurred.
Nine-table DDL, 46 explicit indexes, eight autoindexes, 39 FKs/timing and 42/47/22
images were not modified. D8, D9A, Sequence A/B, Close policy, Phase 1/2, main and
Health were not changed. No project task completion was invoked for Health Task #8.

## 22. R4 source status

**NOT COMPLETE / REFUSED.**

Implemented: native equal finite RLIMIT_AS, actual kernel probes, strengthened
cgroup launcher, direct native limit API, private immutable binary type, bounded
streaming comparator, reserved/pinned lease-held capture and explicit partial-domain ledger.

Still missing: conversion of the retained supervisor/worker pipeline to that new
representation and limiter, exact integrated admitted IPC maximum and protocol,
supervisor-wide memory admission, immutable whole-worker delivery, full successful
lease/SHM/closure path and strictness parity completion.
The existing unconditional `requireA22MemoryAdmission` is preserved.
Neither a fixture comparison nor any caller-supplied flag can override it.
The complete maximum-live ledger requested by A23 is therefore not delivered as a
closed proof; its unknown domains remain deliberately explicit.

## 23. R4 focused qualification status

**SELECTED BOUNDARIES VERIFIED; OVERALL R4 QUALIFICATION NOT COMPLETE.**

The seven final commands establish the narrowly stated kernel, engine, binary,
copy/reservation and refusal-lifecycle results. They are not an executed combined
U2 qualification run. A correct OOM refusal is a negative-test outcome only.
No full native inspection result was accepted for application use.
The missing conditions in section 18 prevent a successful R4 gate decision.

## 24. Remaining R3/R5 blockers

R3 event plans/Core authority and the retained guard-authority boundaries remain
open as established before this work. R5 enforceable repository reservation,
capacity/accounting authority and all-path settlement are not granted by the
256-MiB process headroom, 512-MiB cgroup or successful disk fallocate.
`capacityStatus=NOT_RESERVED` and `accounting.complete=false` remain accurate.
No R3/R5 completion, production enforcement, later-unit activation or redesign of
the retained Invocation/Journal/Projection authority was introduced.

## 25. A24 implementation recommendation

Continue this implementation rather than restart it:

1. Replace the **internal** A22 supervisor full-graph path with a strict fixed-header
   receiver owning one exact private payload Buffer. Derive and enforce a complete
   admitted maximum, including metadata/SQL variation; reject every bad frame/EOF state.
2. Enforce and qualify a supervisor-owned allocation ceiling separately from the child.
   Close the complete cross-process simultaneous-live ledger without treating a
   headroom check, RLIMIT_AS or cgroup kill as an accounting grant.
3. Deliver an immutable worker entry/dependency artifact and retain verified ownership
   through teardown. Wire the proven limiter and reserved owner path to the new receiver.
4. Resolve the explicit generated-nullability counterexample without changing frozen
   DDL or hiding disagreement; qualify strict physical/token/comparator parity.
5. Run only the next approved focused missing cases: successful reserved-WAL/SHM
   reconstruction/connection close before release, maximum-output framing, malformed
   IPC, resource refusal and abnormal/lost-supervisor lease cleanup.

Keep R4 refused until those source and focused conditions are actually satisfied.
Do not enable application opening/writing, claim U2 closure, execute U3/U4 or use
P2.12 progress to complete Health Task #8.
