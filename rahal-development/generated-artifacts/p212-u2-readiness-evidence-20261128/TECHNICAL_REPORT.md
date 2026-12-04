# Bounded Worker Readiness Evidence — source/change delivery

## Result and authority

**SOURCE_CHANGED / PURE_UNIT_TESTED / SCOPED_TYPECHECKED.**
The Worker readiness **serialized-output allocation gap is closed at source
and pure-test level**, using approved design B: a fixed-capacity direct UTF-8
serializer. No Worker, supervisor, database, native addon or qualification
runtime was launched. No claim of a physical or whole-Worker memory maximum.

| Requirement | Actual authority | Permitted operation / unresolved boundary |
|---|---|---|
| Bound readiness before an unbounded serialized allocation | Current uploaded `Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-A2_1795825026049.txt`, §§3–7 | Fixed 65,536-byte serializer, no whole-message JSON string/chunks; unsupported data explicitly refused |
| Preserve message and integrated callers | §§4–6, 10 | Retain literal A28/A29 transform target and Worker ordering; no receiver/protocol/Guardian changes |
| Preserve accepted accounting | §§2, 8 | Add `processWorker.readinessEvidence`; current identities plus exact historical projection, without rewriting prior model values |
| Verification and first failures | §§9–11 | Pure tests, static TypeScript, diff and canonical manifest; original failure receipts preserved and triaged |
| No broader closure | §§12–13; recovered Owner Decision Register, 9 November 2026, distinction between approval/implementation/qualification | No Git writes, actors, Native Qualification, provider operations, Main promotion or gate closure |

All eight canonical skills were loaded in full and every GitHub mirror was
byte-identical: owner-authority, baseline-and-git-integrity, gate-slicer,
independent-verification, ci-test-orchestration, test-failure-triage,
p212-u2-sqlite-native and rahal-dev-loop. They governed authority, preservation,
connected implementation and bounded verification; all available, none changed.
`skills.json` contains exact hashes.

## Live baseline reconciliation

The live entry was a **clean legitimate descendant**, not the historical two
unstaged-file state. Its direct parent is the stated prior HEAD. Its two-file
increment is exactly +409/-6 and its entire 4,762-file inventory equals the
previous accepted delivery. In particular the prior proof/test hashes are
252cfa... and bece87..., not restored earlier versions.
No prior ZIP was overlaid and no commit was created in this operation.

| Git identity | Entry = ending |
|---|---|
| Workspace | `/home/runner/workspace` |
| Branch | `chore/dev-workspace-auth-hardening` |
| HEAD | `feb19205c0510dbdbfd3cbad26a7a1f0d47148d2` |
| Parent | `0e6a41c169fd290f19815cfa0f05b51e9757c8ed` |
| Committed tree | `181d37f90fc85e5fc78b8fcf425b53d89f7e84e1` |
| Index SHA-256 | `8ee9503e2df5bd40ec5be949734c8fdc2f279e2514f71d1ffcd5e31451e07da1` |
| Index flags SHA-256 | `52772a2aac1c9e97aa3cff259aee63e71d3e8ca4902153ce05a7b0cb46243bea` |
| Staged diff | Empty |
| Recorded refs | All unchanged |

`before.json`/`preservation.json` contain exact timestamps and refs.
These are local/cached observations, not a fresh GitHub synchronization audit.
No remote session, fetch or push occurred. Main workspace UI identity is not
inferred from Git naming; the designated workspace was retained.

## Exact changed-source inventory

Prefix: `artifacts/rahal/lib/rawEvidence/persistence/`.

| Path | Status | Diff | Before SHA-256 | After SHA-256 |
|---|---|---|---|---|
| `inspectionProcessA24.node.ts` | Modified | +2/-0 | `09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95` | `efe102b6df2aa05d3858646d2b249a8fe8c9c1273cc8df94bfa557fbe97bb489` |
| `resourceCatalogProofA34.node.ts` | Modified | +71/-1 | `252cfa395f2b4d740f3c8945adae75b28d55988ff7b07f3bd1868e25f2a75692` | `e0414fd12655bc0faf72f696b1dcde8e44397ee36894f9ecedd49ddfe4a32cc9` |
| `resourceCatalogProofA34.node.test.ts` | Modified | +183/-5 | `bece87653d1d562e6ffbf593d2179e919bdce3efe43b5d2fc3d2ffde6390727f` | `e60e2b2b44ba28517b8cc9a6b813932a8a0309066ccedbc8f643fe172fadb6ce` |
| `readinessEvidenceA24.node.ts` | New/untracked | +106/-0 | Absent | `73372d5f2b7cfc51f9302aa55bfa476900ac47150d1f92c4fa5a3f81ec06c926` |

**Four source paths, +362/-6. All unstaged.**
`complete.diff` includes the full new module, not just Git's three tracked
diffs. Before-images and complete current source bodies are included.
`resourceProofA34.node.ts` is unchanged at
`8107f3b7e7b44088c12a6a82e99cd7f6e8ff501666516523feb83350d14ee5b1`.
New reports/tools are confined to this fresh ignored evidence directory.

The production Process diff is exactly:

```diff
+import { boundedReadinessEvidence24 } from './readinessEvidenceA24.node.ts';
 ...
   const boundary=c.fault==='probes'?n.probe():undefined;
+  const json=boundedReadinessEvidence24;
   const evidence=Buffer.from(json({workerBootstrap,sqliteIdentity,shm,closedStatementsAndDatabase:true,probes,boundary}));
```

The Worker-local alias is deliberately scoped: global `json` still uses the
original BigInt replacer for supervisor configuration/report serialization.
The literal Worker call required by the existing source transforms remains.

## Complete producer / consumer mapping

| Evidence member / consumer | Actual source path and contract |
|---|---|
| workerBootstrap | Process `install(n,'worker')`: role, PID, membership, effective nine-key cgroup record, maps/status strings, native address receipt |
| address | `inspectionAddressSpace.node.ts#A23NativeSupport`: six BigInt receipt fields; values unchanged |
| sqliteIdentity | Process scalar SQL version/source-ID row; ordinary/null-prototype record accepted |
| shm retained A24 | Process fixed-header reconstruction: bytes, device, inode, header hex and WAL frames |
| shm integrated A29/A30 | Existing transform replaces reconstruction with bounded shared-observation JSON parse |
| probes | `inspectionProbesA24.node.ts#runA24WorkerProbes`: protocol/nativeCap/parity/parser DTOs only on `fault=probes` |
| boundary | Conditional `n.probe()`; interface returns a record of BigInt/boolean values, not a class |
| integrated extra fields | `workerTransformA29.node.mjs`: inspectionAdmission29, nativeRowReader29, connectionProfile, extensionSha256 |
| admission DTO | `inspectionAdmissionA29.node.ts#readInspectionAdmission29`: array of limits/controls and ordinary strings/numbers/booleans; NOT a reservation |
| readiness send | Exactly existing 4-byte big-endian length, bytes on fd13, then wait for supervisor ack |
| readiness receive | Process supervisor fixed 65,540-byte destination, same <=65,536 prefix check and `JSON.parse(...toString())` |
| workerEvidence | Same parsed value in `A24_SYNTHETIC_INSPECTION` report; no field selection/truncation added |
| outer artifact/report consumer | `inspectionSupervisorA24.node.ts`: existing bounded stdout/control accumulation, JSON parse and returned report/audit |
| application-side field consumer | `scratchLifecycleA28.node.ts#inspectRetainedScratch28`: nativeRowReader29 and inspectionAdmission29 capacity/accounting checks remain unchanged |

No further maintained `workerEvidence` field consumer was found in the
`artifacts/` source search. Consumers in historical archives were not executed
or changed. Existing external report consumers receive identical JSON values
for supported evidence; wire bytes are tested against the retained replacer.

## Serialization contract and bounds

Selected **design B**, not a preflight followed by JSON.stringify.
`boundedReadinessEvidence24`:

1. Allocates one fixed **65,536-byte** destination and **32 ancestor slots**.
2. Writes JSON punctuation, data and UTF-8 directly. Every write first reserves
   its bytes. No chunk accumulation, concatenation or whole-message string.
3. Enforces at most **65,536 visited root/properties/items**, including omitted
   undefined and inherited enumerable candidates. At most 32 nested containers.
4. Uses descriptors rather than invoking getters; detects Proxies before
   reflection, rejects nonstandard prototypes, accessors and callable toJSON.
5. Returns only a view of initialized output bytes after successful completion.
   A failure publishes no view and never reaches any readiness I/O.
6. Existing outer `Buffer.from(view)` then makes a bounded copy. The old
   `A24_READY_BOUND` post-check remains as defense, not the allocation proof.

| Quantity | Source-bound result and scope |
|---|---|
| Accepted serialized UTF-8 | <=65,536 bytes; exactly maximal case tested |
| Serializer destination | One 65,536-byte Buffer in Worker invocation |
| Returned view | 0 additional payload; length <=65,536 |
| Existing caller Buffer.from | <=65,536 bytes, only after serializer success |
| Selected simultaneous Buffer payload | <=131,072 bytes in Worker; not a process maximum |
| Whole-message JSON string allocation | **None: 0 new serialized-string UTF-16 units** |
| JSON.stringify call | **Never** in this serializer; oversized spy confirms zero calls |
| Whole JSON String + output overlap | None; partial primitive text can overlap output |
| Ancestor tracking | One fixed array of 32 references; no Set or unbounded visited graph |
| Visited property/item budget | 65,536 including root; repeats count, cycles refuse |
| Explicit key/chunk arrays | Zero; no Object.keys/entries/ownKeys list |
| Primitive decimal temporary | <=65,535 UTF-16 units, <=131,070 logical UTF-16 bytes; representation unknown |
| Descriptor count | At most four per visit (own data descriptor plus <=3 toJSON chain checks); physical bytes unknown |
| BigInt conversion threshold | Magnitudes checked against ±10^65534 **before** toString |
| Threshold startup scope | Two immutable BigInts per loaded serializer module, not per invocation or across all actors |
| Threshold logical magnitude | Each has exactly 217,700 bits / 27,213 packed magnitude bytes; **not** a V8 allocation-byte measurement |
| V8 enumeration/cache metadata | **UNKNOWN**, explicitly excluded from a physical scratch bound |
| V8 calls/descriptors/strings, native exponentiation/allocator workspace, GC/retention | **UNKNOWN** |

The serializer uses `for...in` without a source-level key list, counting each
enumerated candidate before reading its descriptor. This establishes bounded
JavaScript traversal/work and explicit source-owned scratch, **not** a physical
bound on V8's private enumeration caches. A very wide already-constructed graph
can have unknown engine-private enumeration costs. This remains an explicit
resource unknown, not zero or proof of whole-serializer physical memory.

The eager threshold constants are module-level. The common bundle imports this
module in both Worker and internal supervisor processes, so its startup cost
must remain separately attributed per loaded module/actor. No cross-process
sum or actor-count-one assumption is made. The fixed destination is allocated
only when Worker readiness serialization is called.

The unchanged receiving process may create decoded JSON text with at most
65,536 UTF-16 code units from this valid UTF-8 message, then parse it. That is a
different actor and does not establish its graph/representation overhead.

### Value semantics

- Same fields, key order, arrays and nested ordinary/null-prototype records.
- Same decimal-string replacement for BigInt; large conversion has its own
  pre-conversion magnitude check.
- Undefined own object properties omitted; undefined/sparse array entries null.
- Finite numbers, negative zero, nonfinite values match native JSON behavior.
- Control escapes, quote/backslash handling, all UTF-16 code units, surrogate
  pairs/lone surrogates and multibyte UTF-8 match native JSON.
- Symbol **keys** and non-enumerable fields remain ignored like JSON; serialized
  function/symbol **values** are explicitly refused as required.
- Cycles, excessive depth/traversal, Proxies, unexpected prototypes, accessors
  and toJSON callbacks are explicitly refused, not coerced or silently dropped.
- Oversize still produces `A24_READY_BOUND` and normal Worker/supervisor refusal;
  unsupported cases get explicit A24_READY_* reasons. No partial channel write.

This is the readiness DTO contract, not a promise to serialize arbitrary class
instances or arbitrary callbacks supported by general-purpose JSON.stringify.

## Ordinary vs conditional fault-path evidence

Ordinary data uses the same serializer with probes/boundary undefined and
therefore omitted, exactly as before. Conditional probe/boundary DTOs are
serialized with their complete fields or refused as a whole. They are never
truncated to fit and their object construction is not moved after the guard.

**Probe graph size/construction/retention and earlier bootstrap/native/SQLite
allocations remain UNKNOWN.** Source preparation of those objects precedes
serialization. No fault probe was run. The normal DTO, conditional sample and
integrated admission DTO were tested without calling any producer.

## Integration, source binding and accepted-model preservation

Existing builders use `bundle:true`, a local resolve directory and the Process
entry/transformed source; the new module is an ordinary static relative import,
with only builtin `node:util`, no package/runtime/config change.
Pure tests ran the actual `integratedWorkerSource29` transformation for **both
a29 and a30**, confirming the retained import, Worker-local alias, ordering and
all injected evidence fields. No builder/native compiler/Worker ran.
Actual rebuilt-bundle runtime qualification remains NOT RUN.

The original twelve accepted source bindings remain **historical projection
bindings**, not claims that the edited Process file still has hash 09f143....
The new readiness submodel verifies both actual current files (efe102... and
73372...), removes **only** the one import and one Worker-local alias, and
independently verifies that the projected bytes exactly recover 09f143....
All other source/binding edits are still refused. Current raw source identities
are in `readinessEvidence.bindings`, manifest, input receipts and source inventory.

This preserves every accepted Reader/Supervisor/Process field and adds
`processWorker.readinessEvidence` as the explicit stronger allocation proof,
with `supersedesLegacyEvidenceAllocation:true` and named superseded legacy
evidence/term paths. Historical post-check descriptions/unknown maxima are not
silently reinterpreted as this new implementation.

After removing only that additive property, the full prior model is deeply
identical; compact JSON SHA-256:
`d635d132c77b0cd28146e3757f947dbb146060aec0cb4983031ba3db93450c4a`.
Both a maintained pure test and independent Python export comparison prove it.
The earlier Reader and Reader+Supervisor golden digests also passed.
This is not a separate admission ledger or a rewrite of old evidence.

## Verification / complete required-criteria mapping

**Final: 119 passed, zero failed/skipped.** Composition:
31 Reader + 23 Supervisor + 32 Process + **28 readiness** + five affected A33.

| Owner test criterion | Maintained coverage |
|---|---|
| 1 normal shape | Ordinary fixture with native BigInts and null-prototype SQLite row, byte/value equality |
| 2–3 exact/one-over maximum | Exactly 65,536-byte JSON string accepted, next byte refused |
| 4–8 escaping/Unicode/surrogates | Controls, quote/backslash, UTF-8, pairs/lone surrogates; exhaustive 65,536 code-unit coverage in bounded batches |
| 9 BigInt | Positive/negative/64/128-bit values, exact largest decimal case and magnitude rejection |
| 10–11 undefined | Omitted object fields, null array entries and holes |
| 12 cycles | Refusal; shared noncyclic objects still accepted |
| 13 excessive depth | Exactly 32 containers accepted, 33 refused; omitted-property visit budget also tested |
| 14 prototypes | Date/Map/boxed/custom/array prototype refusals; null prototype accepted |
| 15 functions/symbols | Serialized values refuse; ignored symbol keys retain JSON semantics |
| 16 no oversized stringify | JSON.stringify spy: zero calls |
| 17 no oversized Buffer | Buffer spies: one allocation of exactly 65,536, zero caller copies on failure |
| 18 conditional treatment | Complete conditional sample equality; construction/lifetime null |
| 19 compatibility | Normal, conditional, injected-admission values and actual a29/a30 source transform witnesses |
| 20 prior model identity | Entire accepted export digest/deep comparison excluding only additive proof |
| 21 A22 refusal | Existing `A22_MAXIMUM_LIVE_UNPROVED`; admission and capacity unchanged |

Additional negative controls cover Proxy/getter/toJSON nonexecution, escaped and
multibyte overflow, exact current-vs-projection hashes and source drift refusal.

### First failures and their disposition

The first run had **118/119 passing**, only the maintained historical binding
assertion failed. The first scoped TypeScript run had **11 TS18046 diagnostics,
all in the new test helper**, zero production diagnostics.
Original `tests.*` / `types.*` logs and input bindings remain unmodified.

`FIRST_FAILURE_TRIAGE.md` documents confirmed test/type-integration causes,
not a race or production serializer failure. Repairs preserved strong assertions:
validate BOTH the current and historical-projection digests, and use the
actual readiness metadata's exported type after a runtime presence assertion.
No `any` casts, ts-ignore, swallowed diagnostics or unsupported-success
allowance were used to repair those helper errors.
The serializer/Process hashes did not change between checks.

| Check | Current-input result / evidence |
|---|---|
| Focused pure tests | 119/119, exit 0, `final-tests.*` |
| Scoped TypeScript | 5.9.3, five roots including changed Process, 232 input hashes, zero diagnostics; `final-types.*` |
| Model export / A22 | Exit 0; full JSON and refusal, `model.*` |
| `git diff --check` | Exit 0, `diff-check.*` |
| New untracked file whitespace | Separately checked with all changed paths; `static-summary.json` |
| Canonical manifest | **22-file EXACT SCOPED MATCH**, zero add/remove/change; `manifest-{create,verify}.*` |
| Preservation | 4,759 other baseline files and 1,350 historical evidence files byte-identical |
| Native/runtime/provider/U2 acceptance | NOT RUN / NOT AUTHORIZED |

Tooling Node **v22.23.5**:
`/nix/store/anjmzx10vyy8vsxjp6xvqpxvahklsaa1-nodejs-slim-22.23.5/bin/node`,
SHA-256 `ca9d9938774ef6c79f7343700964f77a0d4ff5e3108f0ba279d35b0b9a644d84`.
Strict/noEmit uses the previously verified package ambient context/options.
Existing mock-only SQLite/dlopen refusal and child API refusal remained active.
Test isolation explicitly disabled. All five Node check receipts, including
the failed first checks, record **childAttempts=0, sqliteImports=0,
nativeAttempts=0**. Module-format performance warnings were preserved; no
configuration changes were made to silence them.

## Preservation and remaining boundaries

No skills, mirrors, workflows, lockfile, packages, runtime pins, protocol,
outer supervisor, envelope/probes, worker transforms, native code, SQLite limits,
A22/R39, Scratch lifecycle, B03, Guard SQL, schema/migrations, A403/A402/A418,
D9A/E/S/W, Health V9/V2, Task #8, Phase 1/2 or U3/U4 changed.

No reset/restore/clean/stage/commit/fetch/push/ref rewrite, deployment,
migration, provider/R2/database action, workflow dispatch, API restart or Main
promotion occurred. The only application-facing change is the authorized
Worker-local readiness serialization call path and its new bundled module.

Remaining source/runtime/resource dependencies:

| Boundary | Exact remaining unknown / consequence |
|---|---|
| readiness serializer + runtime | V8 enumeration caches/descriptor/call-frame representation, intrinsic BigInt workspace, allocator and prior temporary retention remain unknown |
| Process bootstrap/evidence inputs | Earlier maps/status strings, native receipt objects, raw input graph construction/retention not bounded by serialized output |
| `inspectionProbesA24.node.ts#runA24WorkerProbes`, native `probe()` | Conditional construction/allocation graph and lifecycle unproved; no execution |
| SQLite capture / binding / row Reader | Native/SQLite/backing/whole-engine overlap and actual runtime trust remain unqualified |
| `inspectionMemory.node.ts#requireA22MemoryAdmission` | Whole maximum unproved: **A22 still refuses** |
| R39/B03/provider lifecycle | Actual authenticated reservation/release/capacity provenance still missing |
| Guard/Scratch/Oracle/physical catalog | Governing source/physical/runtime acceptance still incomplete |

**U2 OPEN; U3/U4 NOT ACTIVATED; B03 incomplete; R4/R5 not CLOSED.**
Application admission CLOSED, native materialization REFUSED, capacity
NOT_RESERVED, accounting incomplete, maximum engine/Worker memory null and
physical release NOT_PROVED.
