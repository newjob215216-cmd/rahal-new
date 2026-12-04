# RAHAL P2.12 U2 — connected native custody and supported lifecycle construction

## Status and delivery scope

This delivery contains actual production source, not just diagnostics: **24 changed files: 16 production and 8 maintained test/control files; 7 files added.** The complete source snapshot has **4,874 eligible files**, up from the entry's 4,867. `CHANGED_FILES.json`, complete changed files, immutable before-images, exact source hashes, incremental/cumulative diffs and independent byte-reconstruction results are included.

**U1 CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED. Application admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED; physical/resource accounting incomplete.** No formal gate record changed. Neither local fixture success nor a typed native ABI is operational authority.

### Exact live baseline

| Field | Preserved identity |
|---|---|
| Branch | `chore/dev-workspace-auth-hardening` |
| Entry/final HEAD | `b8260ec48027ad7460ed4f5bd57b034719c18ff9` |
| Parent | `496f787d6dafecbd7cff581f396ab7b5dbbe4bee` |
| HEAD tree | `b6bc4425af0f3e0c6228da2b0c6042a605ea2005` |
| Index SHA-256 | `ab23a7192b8e15e84a38c0dfac6c1df6b6db7c2709f407a0f559a1ba4bbbe9e3` |
| Cumulative diff base | `b67ce9af78cfbdd0c2965334c04129eee22c10cf` |

All 4,867 entry files matched the accepted source package exactly. The live HEAD is a legitimate newer checkpoint whose parent is the accepted delivery HEAD. No archived source was restored. The accepted archive remains exactly **96,061,253 bytes**, SHA-256 `89e3934ed759674bb2a72beb60c914d863b05b6dfd280042ea484067949b23aa`.

## Production corrections

### 1. Actual native Host/Core custody

`connectionHostA29.node.c` now:

- Refuses a null authorizer/effect context without dereferencing it.
- Captures the supplier table once and uses the pinned callbacks; verifies that the actual table did not change.
- Retains original connection and operation capabilities separately from mutable supplier views. Acquisition, authentication, effect and retirement cannot silently retarget their source, actor, role, session, engine, original request, transaction or reservation.
- Treats a rejected recursive callback as sticky uncertainty. Swallowing that rejection cannot make the outer effect succeed.
- Retains partial/uncertain acquisition and operation retirement instead of clearing/reusing a context or capability.

The actual production callbacks/callers were changed. No JavaScript authority installer, SQLite private-pointer unwrap, new issuer or positive Core factory was added.

`trustedCoreSupplier.node.h` retains the existing public structures/signatures and adds proper C++ C linkage plus a supplier-side strong-definition macro. A weak consumer declaration must not silently turn a real C++ implementation into a weak or mangled symbol.

### 2. Actual same-engine Reader/Backup boundary

`nativeResourceContract.node.h` is the standalone public ABI; its **ABI 439 fields and callback prototypes are unchanged**. A separate implementation can now compile against it without importing private Reader/Guardian globals or initialization code.

`nativeResourceBoundary.node.h` retains the original binding and immutable callback table, checks source/engine/role identity across callbacks, poisons swallowed recursive authentication/effects and dispatches quarantine through the pinned callback rather than a substituted one. Unknown bindings are not “repaired” and retried.

`catalogReaderA28.node.c` includes the additional known binding-copy payload in its existing initial native resource effect. That fixed payload is not silently free, and it is not presented as a bound on SQLite/V8/allocator or process-global memory.

### 3. Actual Backup statement, stepping, finishing and terminal ownership

`productionBackupA426.node.h` now brackets prepare, step, finalize, Backup stepping, finish and terminal verification with actual busy/ownership state:

- Reentry cannot replace an owned statement or retire a connection while evaluation is still active.
- Prepare/step call the existing native effect adapter before the supported SQLite effect.
- The actual last `sqlite3_step` result is retained. SQLite's documented finalize return of the previous evaluation error is not falsely classified as an independent cleanup failure.
- An unexpected finalization/retirement failure remains uncertainty.
- Each statement/Backup handle is consumed once. Owned destination `close(BUSY)` retains the original pointer and unknown result; it is not retried or converted to deferred `close_v2` success.
- The borrowed original remains borrowed and charged. Local copy/finish/close is not Original or global resource release.
- Terminal verification requires a nonzero exact namespace tuple. A native callback that swallows recursive retirement verification still poisons the outer result. Immutable local state and callback identity are checked before/after the witness.

Production SQL definitions, retained schema and U3 mutation/token semantics were not changed.

### 4. Actual ten-category storage mutation boundary

`localStorageA40.node.h` now snapshots the **existing** issuer, namespace/epoch/generation, journal context/FDs/reservations, callback, metadata permission and pinned parent identity around actual create/release operations.

Journal sequence and phase can legitimately advance; the underlying authority cannot change. Checks occur after callbacks and before the next `openat`, allocation, hole punch/unlink, subsequent journal callback or successful return. Cleanup also checks the unchanged object, source plan and original obligation after the reference authority.

Retargeting quarantines the **original issuer's** hold; a substituted issuer is not used for acknowledgement or cleanup. The substituted durable callback is not invoked. Root uncertainty is retained. The snapshot also binds **all ten source plans**, so mutating a plan cannot merely quarantine one object while leaving a changed future-admission policy usable. The original `R40Local` and `R40LocalObject` definitions are unchanged, so the frozen journal representation embedding them is not enlarged.

The actual shared production creator/destructor was changed; no dummy producer was added for WorkerFiles or Other. Registry remains the accepted partition of the same paired control journals, not a second file/reservation.

### 5. Exact non-destructive Guardian terminal preparation

`guardianTerminalContract.node.h` provides a standalone native ABI. The query grew, so it explicitly uses **ABI 440 and query size** rather than interpreting the old 439 layout.

`guardianTerminalBoundary.node.h` now includes:

- Five current/prior directory-custody observations: Scratch/local, borrowed Source, metadata root, bootstrap storage and bootstrap payload.
- An exact process-local hash of the **existing** R39, bootstrap, metadata, Source, lifecycle, retained recovery/refusal, service, SHM, launch, pool and namespace control images.
- Before/after comparisons that catch equal-count mutation as well as recursive/factory/supplier-table corruption.

The hash is an immutable local observation, **not independent kernel identity, a persisted format, a new retainer ledger or a global release certificate**. No root/journal/refusal hold is forgiven. `guardianHoldersA428.node.h` uses the public unchanged holder/flag types.

### 6. Actual mapping and observer history

`mappingEvidenceA33.node.ts` retains failed mmap entries/exits even with zero length, invalid FD/offset or no successful pin. Success still requires exact causal descriptor association. Duplicate kernel pins preserve the first backing and the conflicting observation rather than overwriting history. A private fork cannot reuse an MM identity already present in actor, operation or invalidation history.

Device/inode disagreement remains explicitly separate and unresolved; no normalization or byte-hash equality substitutes for backing identity. Exit is not physical release.

`runtimeObserverBudget.node.ts` poisons the shared logical family when recursive work is attempted, even if the caller swallows the rejection. These are bounded logical controls, **not authenticated native R39 reservations**.

### 7. Resource/model connections

Current native/model bindings were updated in `resourceCatalogProofA34.node.ts`, `catalogAllocationProof.node.ts` and `runtimeAllocationProof.node.ts`. Historical arithmetic pins were not overwritten.

- **130 semantic IDs unchanged.**
- **28 resource terms unchanged.**
- Populated current groups: **39 runtime, 22 catalog, 26 payload inputs, 12 current native dependencies**.
- Two new real native contract dependencies are bound explicitly. The native primary source fact table has 45 current facts; it is not claimed to be the entire compiler dependency closure or an approved allocation inventory.
- `CURRENT_BUILD_INPUTS.json` records the actual complete compiler dependency files and their hashes for the delivered candidates and ABI controls.
- `BOUNDED_NATIVE_IMAGE_FACTS.json` records actual named fixed globals per loaded image and compiler stack-usage files. Host slots are 16, Reader row payload 65,536 bytes and local object slots 64. These facts are not multiplied into an invented process/actor maximum or charged as a second ledger.

`PRODUCER_PREVENTION_MATRIX.json` distinguishes conditional native R39 boundaries from source/logical-only controls for **every** existing ID. It does not label all 130 sites physically admitted or all actor-global joins complete.

## Verification performed

Only affected local paths were built/tested. No application, Guardian, Owner or positive inspection session was launched.

| Check | Result and scope |
|---|---|
| Guardian strict native build | PASS: C11, O2, Wall/Wextra/Werror, GNU TLS, link `-z defs`; candidate never launched. All recorded inputs remain current. |
| Native Host strict build | PASS; permitted N-API imports remain imports; no governed supplier linked or module positively activated. Inputs remain current. |
| Reader final strict shared build | PASS, `-z defs`, on final Backup source. |
| Owned SQLite fixture final build | PASS; explicit test entry only, not production authorization. |
| Strict affected TypeScript | PASS, **0 diagnostics**, final current source inputs. |
| Populated source/model consumer | PASS, 130/28 stable; 39/22/26 populated inputs, 12 native dependencies; missing/stale bindings refuse. No inventory/physical approval. |
| Native Core controls | PASS: malformed/null/reentry, immutable original custody and retirement mutation; no SQLite open or issuer installed. |
| Terminal controls | PASS: 15 declared controls, including ignored recursive rejection, equal-count control/recovery mutation, obsolete ABI and non-mutating snapshots. No global release. |
| Resource callback controls | PASS: 8 declared controls; specific supplier errors preserved, pinned quarantine, sticky reentry and role repair refusal. No engine opened. |
| Storage authority continuity | PASS: 12 actual MAIN producer/destructor controls on owned files. Original data/obligations retained for pre-destruction failures; post-close scope mutation cannot claim release. Unit policy/journal callbacks are not operational authority. |
| Changed supported lifecycle suite | PASS: **10/10**, final fixture. Includes actual retained-schema partial catalog cursor, SQLite step/finalize error semantics, swallowed SQL reentry, real two-handle copy with exact catalog, independently witnessed WAL checkpoint BUSY, actual interruption, non-retried destination BUSY close and recursive terminal refusal. |
| Maintained mapping cases | PASS: four relevant negative/lifetime cases plus the separately corrected missing-lineage case. Backing mismatch remains unresolved. |
| C++ supplier ABI | PASS compile-only: strong unmangled C symbols for refusing test implementations; wrong C prototype refused at compile as expected. No test object linked into production candidates. |
| Diff whitespace | PASS. Complete incremental/cumulative byte reconstruction is additionally verified during packaging. |

The owned Backup close counter temporarily copies the test extension's public dispatch table solely to forward/count the original engine's real close function. It does not install a production supplier or establish native engine authority. Source/destination use the same actual SQLite API; no alternate engine is loaded.

Local tooling is **Node 22.23.5**, GCC/G++ **16.2.0**, Linux **6.18.65**; exact binary/runtime/dependency identities are recorded. Compiling against retained frozen public headers is **not** executing or qualifying the frozen official runtime.

No historical 86-query batch, unchanged accepted application suite, allocator/pre-init study, device/UFFD reprobe, hosted CI or integrated unit acceptance was repeated.

### Failed attempts preserved

`FAILED_ATTEMPTS.json` and raw stdout/stderr/receipts retain:

- Focused test build issues: one misleading indentation, a fixture name colliding with an included Guardian global, missing SQLite include path for the C++ ABI control, and missing N-API test stubs.
- A resource-control expectation that incorrectly flattened the supplier's specific SQLite error into AUTH; corrected to require the actual specific error and retained uncertainty.
- A maintained mapping fixture expecting a downstream COW message despite lacking owned FD lineage; corrected to require the precise missing-lineage refusal and zero trusted mappings.
- An evidence comparator initially comparing comments as if they changed ABI; complete declaration tokens match.
- A packaging locator expecting the old terminal guard prefix; updated to include its actual sticky-uncertainty check. No production correction or repeated test batch was needed.
- A metadata receipt filename collision with retained earlier symbol output. Earlier output was not overwritten; current metadata uses a distinct `closure-` prefix.
- A runner path-construction failure before any subprocess/test executed. Its observed exception is explicitly labelled a **transcribed runner observation**, not a fabricated raw subprocess receipt.
- A final storage-control invocation missing its owned-directory argument; it refused at `argc` before filesystem effects. The corrected invocation is preserved separately.
- Expected wrong-signature compile failure, separately classified as an intended negative control.

Passing corrected receipts do not erase earlier failures.

## Eleven residuals: exact remaining work

The full source-bound A/B/C rows are in `RESIDUAL_DEPENDENCY_MATRIX.json`, with matching phase, resource, category and actual-caller matrices. No row is marked CLOSED.

| Group | Remaining input / implementation / physical boundary |
|---|---|
| R3 whole engine | Genuine native R39 actor/role/scope backends and source-bound finite whole-engine profile, including pre-host loader/FD/VM, hidden allocators and return/recovery retainers. Logical bounds are not those backends. |
| Owner native | Actual governed `rahal29_governed_supplier` implementation/link input and approved source/image/runtime/Core/actor/session/role/engine provenance. Missing source is not “implemented” by its declaration. |
| SQLite supplier | Actual `rahal439_resource_binding` backend, exact frozen same-engine/original association and genuine finite native R39 role hold/trust record. Test callbacks cannot supply it. |
| SQLite pre-init | Documented supported actual-engine handoff if global prevention is required. No hidden symbol, second engine, vendor patch or shutdown workaround. Supported local ownership/cleanup paths have been exercised. |
| Runtime/Mapping/COW | Governed ABI-440 independent native terminal implementation and real post-reap actor/OFD/MM/COW/backing evidence. Existing local table/hash checks cannot supply it. |
| Provider | Actual authenticated Replit reserve/release/lookup contract, canonical signed bytes/algorithms/trust roots, identities, dimensions, lease/retrieval/lifetime guarantees. No real request or receipt supplied. |
| Root/bootstrap settlement | Exact Owner-approved durable final-settlement schema, custody, ordering and crash/replay compatibility. Final writer/replayer/destructors remain deferred source contingent on that decision. See the single decision record. |
| Ten categories | Genuine native/provider/metadata activation and category-specific physical acceptance for existing producers. WorkerFiles/Other stay denied until a legitimate canonical producer exists; none is invented. |
| Physical Catalog | Positive trusted Inspector/Owner, approved operational Guard Oracle and independent frozen-runtime physical catalog acceptance. Owned partial cursor/copy is not that acceptance. |
| Anonymous/mount identity | Actual same-object kernel device/inode/mount proof and qualified backing supplier. Disagreement remains refused; no unsupported retries. |
| Final U2 | All prerequisite authority/physical evidence, stable-source mandatory integrated U2 acceptance and independent review. U3/U4 remain inactive. |

Repository audit inspected all **4,874 eligible source files** and actual compiler dependency inputs. It found declarations/callers and isolated test definitions, **no production implementations** of the three governed factories and no installing trust/provenance record. This is a bounded repository/build-input finding, not a claim about unavailable external machines/services.

## Explicit answers

**1. Is every locally implementable production source task complete?**

All independent corrections and non-destructive surrounding work identified and safely executable from the supplied repository/contracts in this pass were implemented and checked. **Unconditional “every local source task complete” is NOT certified.** Genuine supplier backends/actor-global joins and the final root writer/replayer/destructors still require source integration after their specific authority/interface/protocol inputs exist. They are listed as deferred implementation, not disguised as physical-only or “external only.”

**2. Which residuals contain no remaining local code work?**

The inspected supported ownership/lifecycle, immutable callback/native ABI, bounded source-history and current model-binding portions now have no additional independently actionable fix identified. The known unsupported public pre-init route and exact kernel backing mismatch have no permitted software workaround. Provider wire binding cannot be implemented correctly without its real contract. This does **not** certify entire R3, Owner, supplier, root settlement or final U2 groups complete; those retain the deferred code explicitly named above.

**3. Which residuals require a real external supplier or approved authority?**

R29 Core, exact-engine R439 resource and ABI-440 independent terminal suppliers; native actor/role/profile authority; the authenticated provider contract/trust provenance; operational Guard Oracle approval; and the root final-settlement Owner decision. Each exact source boundary and missing input is populated in the eleven-row matrix.

**4. Which physical qualifications remain unavailable?**

Actual frozen-runtime positive Owner/Guardian/Inspector chain; whole-engine maximum-live prevention; kernel-backed exact FD/OFD/MM/DSO/COW identity/lifetime; same-object device/mount resolution; provider-backed reservation/release; full metadata/root/bootstrap/control settlement; and independently accepted physical catalog/ten-category evidence. No UFFD/pre-init retry or positive qualification was run.

**5. What exact U2 acceptance evidence remains?**

Governed supplier source/image/role/Core/engine provenance and real native reservations; finite whole-engine source-bound limits/overlap/release evidence; actual authenticated provider receipts and replay/lookup guarantees; approved root settlement representation with crash/replay/destruction proof; genuine independent all-holder/kernel/backing evidence; trusted Inspector/Owner and approved operational Guard Oracle with physical catalog/category evidence; then the mandatory integrated U2 acceptance on stable exact inputs and independent acceptance review. These prerequisites are unresolved, so integrated acceptance was **not falsely attempted/reported PASS**.

## Preservation

`PRESERVATION.json` binds the before/after source snapshots, unchanged refs/history/index/staged bytes and preserved accepted archive. All **4,850 existing entry files outside the 17 modified existing paths** retain identical bytes and modes; 7 new source/test files were added.

No Git writes, commits, pushes, merges, remote fetches, application/API restarts, configuration changes, migrations, deployments, hosted CI, live databases, R2/provider calls, positive production inspection or Guardian/Owner launch occurred. Health V9/V2, protected historical source/evidence, Task #8, Main/Production boundaries, runtime pins, SQL and frozen journal layouts remain unchanged.
