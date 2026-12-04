# Catalog Reader source-bound payload accounting

## Disposition

Implemented one resource-proof slice, connected through the existing
`resourceProof34(catalogSources)` entrypoint. It adds a hash-bound payload
section, not another ledger, reservation mechanism or admission authority.
Without supplied, validated source inputs the new section is `null`.
**Whole-engine accounting remains incomplete; U2 OPEN; U3/U4 NOT ACTIVATED.**

### Authority

| Requirement | Authority / classification | Authorized operation and boundary |
|---|---|---|
| Source-bound Reader accounting and deterministic rejection | Current Owner directive, sections 3–8 | Change the smallest resource-proof sources/tests; source-text inspection and pure checks only. |
| Preserve accepted Scratch increment and descendants | Current directive, section 2 | Reconcile newer commit rather than restore historical state. Both accepted source hashes must remain identical. |
| No limit/native/provider changes or Git writes | Current directive, sections 5, 9–12 | Existing C and TS limits, admission, runtime pins, R39, B03, Scratch, schemas and protected source remain unchanged. |
| Skills/mirrors | Current directive, section 1; `replit.md` | All eight canonical skills read in full; all eight mirrors byte-equal. Hashes/matches in `skills.json`. |
| Calculations below | Current source facts, not Owner approval or physical measurement | No hash, test or payload subtotal grants allocation/admission/Oracle/provider authority. |

## Entry reconciliation and ending Git identity

The requested historical HEAD was `f215ec5188258c34e93a05d71023b3861fdac8b5`.
At entry the live HEAD was its direct child below. The child's actual diff
contains exactly the accepted two-file R4 increment: 91 additions, three
deletions. Both worktree file hashes match the reviewed delivery. They were
already committed at entry and the worktree was clean, rather than those two
files still being unstaged. This compatible descendant was preserved; no
attempt was made to recreate the historical worktree or index.

| Identity | Entry = ending |
|---|---|
| Branch | `chore/dev-workspace-auth-hardening` |
| HEAD | `1d8931a5ceabbffa608f5724e4d5f4b1e84cc1ad` |
| Parent | `f215ec5188258c34e93a05d71023b3861fdac8b5` |
| Commit tree | `963ce8ab8c26e5d0150311ad22e8e3d0fb75ab5c` |
| Index SHA-256 | `a3e11de706f9433e6805900acd6d2334be32588cce40c964cc87f03102c7ad4d` |
| Index-entry flags SHA-256 | `597bf4e96d7800003fd7438fb9ebeb0f673c92ef73c07f9939fab97981a4a725` |
| Staged diff | Empty |

All refs recorded at entry remain unchanged. These are local/cached ref
observations; no remote query or synchronization claim is made.
`before.json` and `preservation.json` contain the complete observations.
The historical index fingerprint is not substituted for the actual new one.

### Accepted R4 files: identical at entry and ending

Prefix for these and subsequent source paths:
`artifacts/rahal/lib/rawEvidence/persistence/`

| Protected path | SHA-256 at both boundaries |
|---|---|
| `storeOwnership.node.ts` | `b1a24ab686a31d92e8e5c8e1fc2b08b4a1052cb6976ac7276b7889530cfd817e` |
| `integratedInspectionLifecycle.node.test.ts` | `32b8f09130f3eb7777f567dfefb5689d39efdde259c0032038296cc3b6928fe3` |

## Changed source

| Path | Change | Before SHA-256 | After SHA-256 |
|---|---|---|---|
| `resourceProofA34.node.ts` | Modified; 7 additions / 3 removals | `01a3c41f24a0d4b0eaeb6e0fcbe7e8e990af595bfa2d409c3020942ba6da6248` | `8107f3b7e7b44088c12a6a82e99cd7f6e8ff501666516523feb83350d14ee5b1` |
| `resourceCatalogProofA34.node.ts` | Added; 157 lines | Absent | `5b94e5c61adac72ceea1a41674b885f64a796b4d667a6b7c89346ffcc4574192` |
| `resourceCatalogProofA34.node.test.ts` | Added; 149 lines | Absent | `c34d949f8d52fbdfd4f68b404a92e82930b1c1893fc597a9f27716ac9b1636f3` |

Total: **313 additions, three deletions across three files**. All changes are
unstaged; the two added files are untracked. `complete.diff` includes the
untracked additions in full using read-only file comparisons, not an alternate
Git index. `before-images/` contains the original modified source.
`source/` contains actual ending source, including unchanged review inputs;
`source-inventory.json` identifies those additional unchanged files.

The first Reader lifetime term in the existing proof now correctly describes
image-static storage and claim reset, rather than suggesting that Reader
destruction frees its row arena. Existing memory/disk arithmetic and refusal
functions were not changed.

## Machine-checkable source model

`resourceCatalogProofA34.node.ts` is an offline submodel called only when
`resourceProof34` receives source texts. It performs no filesystem access,
SQLite operation, native loading, worker launch or GC experiment.

It binds exact SHA-256 values for 12 inspected sources: Reader, Combined,
acquirer, bounded observation, centralized limits, native source policy,
A28/A29 worker transforms, A24 worker process/protocol/supervisor, comparator.
Full bindings and every term are in `payload-model.stdout` as machine-readable
JSON. Each term records its source symbol/hash, expression, scope, payload,
lifetime, overlap, release evidence and unknown overhead/retention quantities.

Native and TypeScript arithmetic is parsed using a deliberately restricted
integer `+`/`-`/parenthesis grammar, never `eval`. A limit conflict reports both
expressions/values and refuses; unrelated/stale source text also refuses.
Loaded `CATALOG_BOUNDS28` must agree with the supplied TS source.
Source hashes require deliberate review when implementation text changes;
recomputing a hash alone is not authority or capacity evidence.

### Limit consistency: no conflict found, no limit changed

| Native expression | TypeScript expression | Source-derived value |
|---|---|---:|
| `ROWMAX = 65536` | `rowBytes:65536` | 65,536 bytes |
| `CELLMAX = 32768` | `cellBytes:32768` | 32,768 bytes |
| `TOTALMAX = (262144-32)` | `bodyBytes:262144-32` | 262,112 bytes |
| Native row guard | `rows` | 8,192 rows |
| Native projection count | `projections` | 86 projections |
| At most one projection frame plus one frame per row | Derived from rows/projections | **8,278 frames**, an upper bound, not a claim it is attainable |
| Existing TS `frames` guard | `CATALOG_BOUNDS28.frames` | 16,384 frames: looser than 8,278, **not an equality** |
| Native body plus JS wire header | `bodyBytes + 32` | 262,144-byte wire cap |

The frame inequality is intentional evidence, not silently described as equal
or "fixed" by changing a source value. `entry-consistency.*` records the initial
mechanical comparison before resource-proof source edits.

### Payload, multiplicity and lifetime

| Allocation / storage | Payload derivation and proven scope | Lifetime / limitations |
|---|---|---|
| `Reader.row`, `reader_arena405` | **65,536 fixed payload bytes**, one reviewed Reader definition per extension image; Combined includes Reader once | Static storage exists before a claim. `begin` does not allocate another Reader. The atomic claim refuses a competing use with `SQLITE_BUSY` before workspace initialization/UDF publication, not before the image-static memory exists. |
| Reader structure excluding row | **UNKNOWN / null** | Pointer/hash-context/ABI layout and other structure bytes were not measured; no `sizeof`/RSS result is fabricated. |
| `send_row28`, `SQLITE_TRANSIENT` | At most 65,536 current-result payload bytes; one active scalar result in the inspected serial path | SQLite's transient copy contract is not an OS release receipt. Actual lifetime overlap with Node's conversion remains **CONSERVATIVE_NOT_MEASURED**. SQLite internal allocations remain unknown. |
| Returned JS row chunk | At most 65,536 logical bytes in one active scalar return | `arena.set` copies it. Cumulative successful body/chunk lengths are capped by `TOTALMAX` and the JS arena/finish counters at 262,112 bytes; the model's `frame.bodyBytes` records that body cap. Historical backing-store retention, allocation granularity and GC remain unknown, not equal to that logical sum. |
| `acquirePrivateRowBody28` arena | **262,144 fixed requested payload bytes**, one `Buffer.allocUnsafeSlow(bodyBytes+32)` per invocation | Header starts at source-derived offset 32; all chunks are checked/copied incrementally. Not a collection of rows and not `.all()`. |
| `arena.subarray(0,at)` | View only, **not a second full payload allocation** | Retains the original whole arena backing store, even for a short wire. |
| `BoundedV2PhysicalObservation.receiver` | One separate `Buffer.allocUnsafeSlow(length)`; exact requested payload is `length = at`, with **262,144 upper bound** | `sink.write` copies the wire; `#finish/#own` retain private bytes and offsets. Not every receive allocates the maximum. |
| Local wire assembly overlap | **Two distinct payload backing stores**, with summed requested-payload ceiling **524,288 bytes** | Source arena remains reachable while the receiver copies and the comparator runs. This is not a maximum-live process/RSS/allocator bound. |
| Observation offsets | `Uint32Array(87)` × `BYTES_PER_ELEMENT` = **348 payload bytes**, per observation | Additional TypedArray/DataView/object metadata, alignment and runtime retention are unknown. |
| `nativeWire28` / return | WeakMap value retains the original wire while observation key is reachable | Comparator observes receiver-owned bytes without another full-wire copy. The wire-only return keeps the arena; losing the observation/key does not prove GC or physical release of its receiver copy. |
| Worker transport | A29 specializes A28, which calls `acquirePrivateRowWire28`; retained worker writes its header then the borrowed wire in bounded chunks | No concatenated replacement full wire is assumed. `A24FrameReceiver` has its own separately scoped payload receiver, capped by the same class limit; this is not silently included in the two **local acquisition** wire stores. |
| A24 transport header | **192 payload bytes per header**, parsed from `A24_HEADER_BYTES` | Sender/receiver headers belong to different actor scopes. Cross-actor/actor-count/global live maxima remain unknown. |
| Comparator expected-text cache, diagnostics, stream/kernel buffers, native stack and other runtime costs | **UNKNOWN** as whole-engine quantities | Existing R33/R34 obligations remain; this slice does not close them or infer zero from native source-policy placeholders/incomplete evidence. |

The per-image count is restricted to the reviewed Reader translation unit /
Combined construction, not arbitrary unreviewed build products. No DSO was
built/loaded to establish a physical image count. `destroy` resets the static
Reader and clears its claim after final UDF references; it does not free static
image storage. The source's permanent-load return is explicitly not treated as
memory release on connection close.

### Explicit distinctions

- **PER_INVOCATION_KNOWN:** local wire arena and receiver sites, expressions,
  known backing-store overlap, row/body/frame payload bounds.
- **PER_EXTENSION_IMAGE_KNOWN:** reviewed static Reader row payload/count.
- **GLOBAL_MAXIMUM_UNKNOWN:** loaded images, actors, invocations and
  cross-actor live multiplicity are `null`.
- **ALLOCATOR_OVERHEAD_UNKNOWN:** Reader remainder, allocator/object backing,
  SQLite internal memory and kernel/IPC costs are `null`.
- **RUNTIME_RETENTION_UNKNOWN:** V8/Buffer/WeakMap reachability and physical
  reclamation are not equated; no immediate GC/OS return is inferred.

## Tests, negative controls and diagnostics

All exact commands, source hashes, exit codes and unabridged stdout/stderr are
retained in the corresponding JSON/stdout/stderr files.

| Check | Result / scope |
|---|---|
| Initial source consistency | Exit 0; C/TS row/cell/body/rows/projections agree; frame inequality retained. |
| First focused source iteration | Exit 0; **35 tests passed**. Kept unchanged. |
| Final focused source iteration | Exit 0; **36 tests passed**, 0 failed/0 skipped: 31 new payload checks plus five directly selected existing R33 resource regressions. |
| Why a second focused iteration | Added Combined source binding/cardinality evidence and corresponding test coverage; current input hashes changed. This was not a retry of an unchanged batch. |
| Scoped TypeScript | **TS 5.9.3**, strict/noEmit; **zero diagnostics** over four selected roots and 202 checked inputs, with existing API-package ambient-type context. No full API/mobile typecheck. |
| Payload model / A22 refusal witness | Exit 0; prints source-bound model, `wholeEngineMaximum:null`, `accountingComplete:false`, and actual `A22_MAXIMUM_LIVE_UNPROVED` exception from unchanged admission code. |
| Ordinary workspace `git diff --check` | Exit 0; `workspace-diff-check.*`. Additional static inspection found no trailing whitespace and proper final newlines in all three changed/added source files. |
| Canonical scoped manifest | `workspace-source-manifest.json`, 19 files; creation and verification exit 0, **EXACT SCOPED MATCH**, added/removed/changed all 0. |
| Native build / qualification / SQLite | **NOT RUN**, no native source change, load, DB open, actor launch, retained Node 26 execution or native qualification. |

The required test coverage maps to:
1–3 ROWMAX/CELLMAX/TOTALMAX; 4–5 static cardinality and competing-claim source
guard; 6 row/frame relation; 7–8 arena/receiver derivations; 9 overlap;
10–12 unknown global/allocator/V8 quantities; 13 stale hash; 14 changed C;
15 changed TS; 16 continued refusal. Additional tests cover source bindings,
transport, transient-copy conservatism and missing source input.

**17 negative-control cases** are asserted as expected refusals within the
passing tests: 12 individual input-file mutations, one extra stale-acquirer
case, changed native ROWMAX, changed TS rowBytes, altered competing-claim return,
and missing source input. These mutate in-memory test strings, never live
source files. Conflicts are rejected with both values retained in the error;
stale hashes and missing input cannot produce a validated model.
Passing rejection assertions are not physical-allocation or GC witnesses.

No maintained check failed. One **ignored evidence-harness context defect** was
identified on review: its original tooling environment allowlist had also been
applied to the first diff/manifest commands. Their zero-exit receipts and initial
manifest are preserved, but not used as final canonical-context evidence.
`EVIDENCE_CONTEXT_CORRECTION.md` records the diagnosis before fresh workspace
checks. The collector was corrected to inherit the ordinary workspace context
for Git/canonical manifest commands, preserving write guards. Only that
bookkeeping was rechecked; maintained tests were not rerun for it.

Tool runtime: Node **v22.23.5** at
`/nix/store/anjmzx10vyy8vsxjp6xvqpxvahklsaa1-nodejs-slim-22.23.5/bin/node`,
SHA-256 `ca9d9938774ef6c79f7343700964f77a0d4ff5e3108f0ba279d35b0b9a644d84`.
Existing mock-only preload refuses SQLite/native-addon execution; these tests
read source and execute the pure proof only. Module-format performance
warnings are preserved; no package/configuration change was made to hide them.

## Preservation and remaining dependencies

- Other **4,759 baseline source files** remained byte-identical; all 12 bound
  implementation/build/transport source inputs remained unchanged.
- **488 historical artifact files** in the four preceding delivery/review
  directories were independently rehashed unchanged. Older historical output
  outside this explicit set was not written by this work.
- Skills, mirrors, workflows, runtime pins, Native Reader, Worker transforms,
  CATALOG_BOUNDS28, R39, Scratch, A403/A402/A418, Guard SQL, schema/migrations,
  B03, Health V9/V2, protected Phase 1/2, D9A/E/S/W and U3/U4 source were not
  changed. No `.all()` path was added.
- No Git writes, staging, commits, push/fetch, ref rewrite, workflow dispatch,
  deployment, migration, provider/R2/database operation, service restart or
  Main promotion occurred. All new application-source changes are unstaged.
  New evidence is confined to a fresh already-ignored directory.

| Remaining dependency | Source / consequence |
|---|---|
| Whole-engine memory/admission | `inspectionMemory.node.ts#requireA22MemoryAdmission`, R33/R34 obligations and `sourcePolicyA40.node.h`: unknown actor/image multiplicity, all-path overlap, metadata, native/SQLite/V8/kernel allocation and physical release remain. Admission **still refuses**; no global maximum-live capacity is proven. |
| Whole-volume RESOURCE-U2-R5 / B03 | `resourceProofA34.node.ts#requireDiskReservation35` and unchanged native/provider paths: capacity, CoW/quota/metadata/release authority not established by payload arithmetic. No authenticated provider capacity or release is invented. |
| Production Trusted Scratch handoff | Existing application-opening gates in `sqlite.node.ts` / `privateConnectionA29.node.ts` remain. Accepted R4 cleanup increment is preserved but does not supply the complete admitted provider. |
| Physical Guard/Inspector acceptance | Native/runtime/real SQLite/filesystem qualification and remaining Guard authority are outside this source-only work. No physical R4/R5 acceptance is inferred from source checks. |

This completes only the source-bound Catalog Reader payload submodel and its
fail-closed validation. **R4 is not CLOSED, R5 physical acceptance is not
claimed, B03 is not complete, U2 remains OPEN, U3/U4 remain inactive.**
